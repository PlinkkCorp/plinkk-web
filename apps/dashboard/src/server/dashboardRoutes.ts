import type { FastifyInstance } from "fastify";
import { dashboardAdminRoutes } from "./dashboard/admin/index";
import dashboardUserSessionsRoutes from "./dashboard/user/sessions";
import dashboardUserInboxRoutes from "./dashboard/user/inbox";
import { dashboardStatsRoutes } from "./dashboard/stats";
import { dashboardCosmeticsRoutes } from "./dashboard/cosmetics";
import { dashboardAccountRoutes } from "./dashboard/account";
import { dashboardThemesRoutes } from "./dashboard/themes";

import { dashboardRedirectsRoutes } from "./dashboard/redirects";
import { dashboardLeadsRoutes } from "./dashboard/leads";
import { dashboardPartnershipRoutes } from "./dashboard/partnership";
import { dashboardQrCodesRoutes } from "./dashboard/qrcodes";

export function dashboardRoutes(fastify: FastifyInstance) {
  fastify.register(dashboardAdminRoutes, { prefix: "/admin" });
  fastify.register(dashboardUserSessionsRoutes, { prefix: "/sessions" });
  fastify.register(dashboardUserInboxRoutes, { prefix: "/inbox" });
  fastify.register(dashboardStatsRoutes, { prefix: "/stats" });
  fastify.register(dashboardCosmeticsRoutes, { prefix: "/cosmetics" });
  fastify.register(dashboardAccountRoutes, { prefix: "/account" });
  fastify.register(dashboardThemesRoutes, { prefix: "/themes" });

  fastify.register(dashboardRedirectsRoutes, { prefix: "/redirects" });
  fastify.register(dashboardLeadsRoutes, { prefix: "/leads" });
  fastify.register(dashboardPartnershipRoutes, { prefix: "/partnership" });
  fastify.register(dashboardQrCodesRoutes, { prefix: "/qrcodes" });

  // GET /, /qrcode/edit, /partners, /premium, /premium/configure are served by SvelteKit

  fastify.get("/settings", async function (_request, reply) {
    return reply.redirect("/account");
  });

  fastify.get("/appearance", async function (_request, reply) {
    return reply.redirect("/cosmetics");
  });
}
