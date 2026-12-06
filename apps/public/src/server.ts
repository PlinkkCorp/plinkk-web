import "dotenv/config";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import type { FastifyRequest } from "fastify";
import path from "path";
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
import crypto from "crypto";
import Redis from "ioredis";

const fastify = Fastify({
  logger: true,
  trustProxy: true,
});

const isProduction = process.env.FRONTEND_URL?.includes("plinkk.fr") ?? false;

fastify.register(fastifyHelmet, {
  // Disable helmet's CSP handling — we'll set a per-request CSP header below
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  xFrameOptions: false,
  hsts: (isProduction) ? {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  } : false,
  referrerPolicy: {
    policy: "strict-origin-when-cross-origin",
  },
});

// Generate a per-request nonce and set a CSP header that includes it.
fastify.addHook('onRequest', async (request, reply) => {
  try {
    const nonce = crypto.randomBytes(16).toString('base64');
    (request as any).cspNonce = nonce;
    if (!(reply as any).locals) (reply as any).locals = {};
    (reply as any).locals.cspNonce = nonce;
  } catch (err) {
    const fallback = 'fallback';
    (request as any).cspNonce = fallback;
    if (!(reply as any).locals) (reply as any).locals = {};
    (reply as any).locals.cspNonce = fallback;
  }
});

fastify.addHook('onSend', async (request, reply, payload) => {
  const nonce = (request as FastifyRequest & { cspNonce?: string }).cspNonce || '';
  // Build CSP header string (keep same sources as before, add nonce and hashes)
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "'unsafe-eval'",
    "https://accounts.google.com",
    "https://cdn.tailwindcss.com",
    "https://cdn.jsdelivr.net",
    "https://cdn.plinkk.fr",
    "https://cdnjs.cloudflare.com",
    "https://unpkg.com",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
  ].filter(Boolean).join(' ');

  const styleSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://cdn.jsdelivr.net",
    "https://fonts.googleapis.com",
    "https://unpkg.com",
  ].filter(Boolean).join(' ');

  const fontSrc = "'self' https://cdn.jsdelivr.net https://fonts.gstatic.com";
  const connectSrc = "'self' https://unpkg.com";
  const frameSrc = "*";
  const frameAncestors = "*";
  const imgSrc = "'self' data: https://cdn.plinkk.fr https://cdn.jsdelivr.net https://lh3.googleusercontent.com https://s3.marvideo.fr https://unpkg.com https://cdn.discordapp.com https://www.vistemo.xyz http://127.0.0.1:3001 http://127.0.0.1:3002";

  const csp = `default-src 'self'; script-src ${scriptSrc} 'unsafe-inline'; script-src-attr 'unsafe-inline'; style-src ${styleSrc}; font-src ${fontSrc}; connect-src ${connectSrc}; frame-src ${frameSrc}; frame-ancestors ${frameAncestors}; img-src ${imgSrc}; object-src 'none';`;

  reply.header('Content-Security-Policy', csp);
  return payload;
});
const PORT = Number(process.env.PORT) || 3002;

const redisUrl = process.env.REDIS_URL;
const rateLimitOptions: any = {
  max: 500,
  timeWindow: "2 minutes",
};

if (redisUrl) {
  const redis = new Redis(redisUrl);
  rateLimitOptions.redis = redis;
}

fastify.register(fastifyRateLimit, rateLimitOptions);

fastify.register(fastifyCompress);

// Proxy vers analytics retiré (Umami/analytics supprimés)

fastify.register(fastifyStatic, {
  root: [
    path.join(__dirname, "public"),
    path.join(__dirname, "..", "public"),
  ],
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
      secure: false,
      sameSite: "lax" as const,
    };

let sessionKeyEnv = process.env.SESSION_SECRET_KEY;
if (!sessionKeyEnv || sessionKeyEnv.length < 32) {
  fastify.log.warn(`SESSION_SECRET_KEY is ${!sessionKeyEnv ? 'missing' : 'too short (' + sessionKeyEnv.length + ' chars)'}. Using fallback 32-byte key.`);
  sessionKeyEnv = (sessionKeyEnv || "a").padEnd(32, "a").slice(0, 32);
}
const sessionKey = Buffer.from(sessionKeyEnv);

fastify.register(fastifySecureSession, {
  sessionName: "session",
  cookieName: "plinkk-backend",
  key: sessionKey,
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
  return reply.code(404).send({ error: "Not Found" });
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
    return reply.code(error.statusCode).send({
      error: error.code.toLowerCase(),
      message: error.message
    });
  }

  return reply.code(500).send({
    error: "internal_server_error",
    message: error && typeof error === 'object' && 'message' in error ? (error).message ?? "" : "",
  });
});

fastify.listen({ port: PORT, host: "0.0.0.0" }, function (err, address) {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
  console.info(`Server is now listening on ${address}`);
});
