import "dotenv/config";
import fastifyStatic from "@fastify/static";
import fastifyView from "@fastify/view";
import Fastify from "fastify";
import path from "path";
import ejs from "ejs";
import { readFileSync } from "fs";
// Prisma client
import { prisma } from "@plinkk/prisma";
import type { Prisma } from "@plinkk/prisma";

import fastifyCookie from "@fastify/cookie";
import fastifyFormbody from "@fastify/formbody";
import fastifyMultipart from "@fastify/multipart";
import fastifyCors from "@fastify/cors";
import fastifySecureSession from "@fastify/secure-session";
import { redirectRoutes } from "./server/redirectRoutes";
import { staticPagesRoutes } from "./server/staticPagesRoutes";
import { plinkkFrontUserRoutes } from "./server/plinkkFrontUserRoutes";
import { partnersRoutes } from "./server/partnersRoutes";
import { patchNotesRoutes } from "./server/patchNotesRoutes";
import { trackingRoutes } from "./server/trackingRoutes";
import fastifyRateLimit from "@fastify/rate-limit";
import fastifyCompress from "@fastify/compress";
import fastifyHttpProxy from "@fastify/http-proxy";
import { AppError } from "@plinkk/shared";
import { apiBugReportsRoutes } from "@plinkk/shared";
import fastifyHelmet from "@fastify/helmet";

const fastify = Fastify({
  logger: true,
  trustProxy: true,
});

fastify.register(fastifyHelmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "https://accounts.google.com",
        "https://cdn.tailwindcss.com",
        "https://cdn.jsdelivr.net",
        "https://cdn.plinkk.fr",
        "https://cdn.jsdelivr.net/npm",
      ],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://cdn.jsdelivr.net",
        "https://fonts.googleapis.com",
      ],
      fontSrc: ["'self'", "https://cdn.jsdelivr.net", "https://fonts.gstatic.com"],
      connectSrc: ["'self'"],
      frameSrc: ["'self'", "https://accounts.google.com"],
      frameAncestors: ["'self'", "https://plinkk.fr", "https://dash.plinkk.fr"],
      imgSrc: [
        "'self'",
        "data:",
        "https://cdn.plinkk.fr",
        "https://lh3.googleusercontent.com",
        "https://s3.marvideo.fr",
      ],
      objectSrc: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: {
    policy: "strict-origin-when-cross-origin",
  },
});
const PORT = Number(process.env.PORT) || 3002;

fastify.register(fastifyRateLimit, {
  max: 500,
  timeWindow: "2 minutes",
});

fastify.register(fastifyCompress);

// Proxy vers analytics retiré (Umami/analytics supprimés)

const sharedViewsRoot = path.join(__dirname, "..", "..", "..", "packages", "shared", "views");
fastify.register(fastifyView, {
  engine: { ejs },
  root: path.join(__dirname, "views"),
  options: {
    views: [
      path.join(__dirname, "views"),
      sharedViewsRoot,
    ],
  },
});

fastify.register(fastifyStatic, {
  root: path.join(__dirname, "public"),
  prefix: "/public/",
});

fastify.register(fastifyFormbody);

fastify.register(fastifyMultipart, {
  limits: { fileSize: 2 * 1024 * 1024 },
  attachFieldsToBody: false,
});

fastify.register(fastifyCookie);

// Configuration adaptée à l'environnement
// En production, partager les cookies entre dash.plinkk.fr et plinkk.fr
const isProduction = process.env.FRONTEND_URL?.includes("plinkk.fr") ?? false;
const cookieConfig = isProduction
  ? {
      path: "/",
      domain: ".plinkk.fr",
      secure: true,
      httpOnly: true,
      sameSite: "lax" as const,
    }
  : {
      path: "/",
      httpOnly: true,
    };

fastify.register(fastifySecureSession, {
  sessionName: "session",
  cookieName: "plinkk-backend",
  key: readFileSync(path.join(__dirname, "secret-key")),
  expiry: 24 * 60 * 60,
  cookie: cookieConfig,
});

const corsConfig = isProduction
  ? {
      origin: ["https://dash.plinkk.fr", "https://plinkk.fr"],
      credentials: true,
    }
  : {
      origin: true, // Permet toutes les origines en dev
      credentials: true,
    };

fastify.register(fastifyCors, corsConfig);

import onRequestHook from "./hooks/onRequestHook";

fastify.addHook("onRequest", onRequestHook);

redirectRoutes(fastify);
staticPagesRoutes(fastify);
plinkkFrontUserRoutes(fastify);
partnersRoutes(fastify);
patchNotesRoutes(fastify);
trackingRoutes(fastify);

fastify.register(apiBugReportsRoutes, { prefix: "/api/me/bug-reports" });

// ─── Funnel Event Tracking ──────────────────────────────────────────────────
const ALLOWED_EVENTS = ['landing_visit', 'signup', 'premium_view', 'config_view', 'purchase', 'cancel'];

fastify.post("/api/track", async (request, reply) => {
  const body = request.body as { event?: string; meta?: Record<string, unknown> } | undefined;
  const event = body?.event;
  if (!event || !ALLOWED_EVENTS.includes(event)) {
    return reply.code(400).send({ error: "invalid_event" });
  }

  // Session-based fingerprint
  const sessionData = request.session.get("data");
  const userId = (typeof sessionData === "object" ? sessionData?.id : sessionData) as string | undefined;

  // Generate or reuse a tracking session ID via cookie
  let trackingId = (request.cookies as Record<string, string>)?.["plinkk_tid"];
  if (!trackingId) {
    trackingId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    reply.setCookie("plinkk_tid", trackingId, {
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
      httpOnly: true,
      sameSite: "lax",
    });
  }

  try {
    await prisma.funnelEvent.create({
      data: {
        event,
        sessionId: trackingId,
        userId: userId || null,
        ip: request.ip,
        userAgent: request.headers["user-agent"] || null,
        referrer: request.headers.referer || null,
        meta: (body?.meta as Prisma.InputJsonObject) || null,
      },
    });
  } catch (e) {
    // Silently fail — tracking should never break the page
    request.log.error(e, "Failed to save funnel event");
  }

  return reply.send({ ok: true });
});

fastify.setNotFoundHandler(async (request, reply) => {
  if (request.raw.url?.startsWith("/api")) {
    return reply.code(404).send({ error: "Not Found" });
  }
  const sessionData = request.session.get("data");
  const userId = (typeof sessionData === "object" ? sessionData?.id : sessionData) as string | undefined;

  const user = userId ? await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true }
  }) : null;

  return reply.code(404).view("erreurs/404.ejs", {
    user: user,
    currentUser: user,
    dashboardUrl: process.env.DASHBOARD_URL,
  });
});

fastify.addHook('onSend', async (request, reply, payload) => {
  if (request.raw.url?.startsWith("/api")) return payload;

  const statusCode = reply.statusCode;
  if ([401, 403, 410, 429, 503, 504].includes(statusCode)) {
    const contentType = reply.getHeader('content-type');
    if (contentType && typeof contentType === 'string' && contentType.includes('application/json')) {
      // Remplacer par la vue d'erreur
      const sessionData = request.session.get("data");
      const userId = (typeof sessionData === "object" ? sessionData?.id : sessionData) as string | undefined;
      const user = userId ? await prisma.user.findUnique({
        where: { id: userId },
        include: { role: true }
      }) : null;

      const viewData = {
        user: user,
        currentUser: user,
        dashboardUrl: process.env.DASHBOARD_URL,
      };
      const html = await fastify.view(`erreurs/${statusCode}.ejs`, viewData);
      reply.header('content-type', 'text/html');
      return html;
    }
  }
  return payload;
});

fastify.setErrorHandler(async (error, request, reply) => {
  const statusCode = error instanceof AppError ? error.statusCode : 500;
  request.log.error(
    {
      err: error,
      method: request.method,
      url: request.url,
      statusCode,
    },
    "Request failed"
  );

  if (error instanceof AppError) {
    if (request.raw.url?.startsWith("/api")) {
      return reply.code(error.statusCode).send({
        error: error.code.toLowerCase(),
        message: error.message
      });
    }
    const sessionData = request.session.get("data");
    const userId = (typeof sessionData === "object" ? sessionData?.id : sessionData) as string | undefined;
    const user = userId ? await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true }
    }) : null;

    const template = error.statusCode === 404 ? "erreurs/404.ejs" : "erreurs/500.ejs";
    return reply.code(error.statusCode).view(template, {
      message: error.message,
      user: user,
      currentUser: user,
      dashboardUrl: process.env.DASHBOARD_URL,
    });
  }

  if (request.raw.url?.startsWith("/api")) {
    return reply.code(500).send({ error: "internal_server_error" });
  }
  const sessionData = request.session.get("data");
  const userId = (typeof sessionData === "object" ? sessionData?.id : sessionData) as string | undefined;
  const user = userId ? await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true }
  }) : null;

  return reply.code(500).view("erreurs/500.ejs", {
    message: error && typeof error === 'object' && 'message' in error ? (error).message ?? "" : "",
    user: user,
    currentUser: user,
    dashboardUrl: process.env.DASHBOARD_URL,
  });
});

fastify.listen({ port: PORT, host: "0.0.0.0" }, function (err, address) {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
  console.info(`Server is now listening on ${address}`);
});
