import type { FastifyInstance, FastifyRequest } from "fastify";
import { prisma } from "@plinkk/prisma";

function getBaseUrl(request: FastifyRequest): string {
  const host =
    (request.headers["x-forwarded-host"] as string) ||
    (request.headers.host as string) ||
    "0.0.0.0:3001";
  const proto = (
    (request.headers["x-forwarded-proto"] as string) ||
    (request.protocol as string) ||
    "http"
  ).split(",")[0];
  return `${proto}://${host}`;
}

const BLOCKED_BOTS = [
  "Baiduspider", "360Spider", "Sogouspider", "Yisouspider", "PetalBot",
  "Bytespider", "GPTBot", "OAI-SearchBot", "anthropic-ai", "ClaudeBot",
  "PerplexityBot", "Google-Extended", "Applebot-Extended", "meta-externalagent",
  "DuckAssistBot", "ChatGPT-User", "Gemini-Deep-Research", "GoogleAgent-Mariner",
  "Google-NotebookLM", "CCBot", "Claude-User", "Claude-SearchBot",
  "Perplexity-User", "AI2Bot", "MistralAI-User",
];

const SITEMAP_STATIC_PATHS = [
  "", "about", "contact", "privacy", "terms", "cgv", "cookies", "legal", "users", "dashboard", "docs", "pricing", "partners",
];

export function staticPagesRoutes(fastify: FastifyInstance) {
  fastify.get("/docs/", async (request, reply) => {
    return reply.code(301).redirect("/docs");
  });

  // Redirect /partners/ -> /partners to handle trailing slash
  fastify.get("/partners/", async (request, reply) => {
    return reply.code(301).redirect("/partners");
  });

  fastify.get("/robots.txt", async (request, reply) => {
    const base = getBaseUrl(request);
    const botRules = BLOCKED_BOTS.map((bot) => `User-agent: ${bot}`).join("\n");
    const txt = `${botRules}
Disallow: /

User-agent: *
Allow: /
Sitemap: ${base}/sitemap.xml
`;
    return reply.type("text/plain").send(txt);
  });

  fastify.get("/sitemap.xml", async (request, reply) => {
    const base = getBaseUrl(request);
    const staticUrls = SITEMAP_STATIC_PATHS.map((p) => (p ? `${base}/${p}` : `${base}/`));
    const users = await prisma.user.findMany({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    const userUrls = users.map((u) => `${base}/${encodeURIComponent(u.id)}`);
    const urls = [...staticUrls, ...userUrls];
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      urls.map((loc) => `\n  <url><loc>${loc}</loc></url>`).join("") +
      "\n</urlset>\n";
    return reply.type("application/xml").send(xml);
  });
}
