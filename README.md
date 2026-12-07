# Plinkk

**Open-source Link-in-Bio platform built for speed, clarity, and data ownership.**

Plinkk is a full-stack TypeScript monorepo powered by **Bun**, **SvelteKit (Svelte 5)**, **Tailwind CSS v4**, and **Prisma**. It provides a fast public landing & profile platform alongside a creator dashboard for managing pages, custom themes, real-time analytics, QR codes, and redirects.

---

## Design System

Plinkk uses a **Crisp Swiss Dual-Theme** design system (Light & Neutral Zinc Dark) designed around high legibility, 60-30-10 color balance, and restrained geometry:

- **Light Mode**: Porcelain `#FFFFFF` / `#F7F7F8` surfaces, `#111113` / `#52525B` ink, `#E4E4E7` hairline borders, and `#2563EB` Swiss Cobalt accents.
- **Dark Mode**: Neutral Zinc `#09090B` / `#111114` / `#16161A` surfaces, `#FAFAFA` / `#A1A1AA` ink, `#27272D` borders, and `#3B82F6` / `#60A5FA` accents.
- **Theme Persistence**: Synchronous anti-FOUC initialization in `app.html` (`localStorage['plinkk-theme']` with `prefers-color-scheme` fallback) and accessible light/dark toggles across both apps.
- **Typography & Geometry**: `Plus Jakarta Sans` for headings, `Inter` (`tabular-nums`) for UI and metrics, crisp `6px` (`rounded-md`) controls and `8px` (`rounded-lg`) cards.

---

## Key Features

- **Creator Pages & Multi-Page Support** — Manage multiple Link-in-Bio pages from a single account with live preview and customizable themes.
- **Real-Time Analytics** — Track page views, per-link clicks, redirects, and QR code scans with configurable time windows.
- **QR Codes & Redirects** — Built-in QR code generation and short-link redirections.
- **Authentication & Security** — Email/password, OAuth2 (GitHub, Discord, Google), TOTP 2FA, magic links, rate limiting, and granular RBAC.
- **Billing & Quotas** — Stripe subscriptions (monthly / lifetime), add-ons, and role-based quotas (`maxPlinkks`, `maxThemes`).
- **Transactional Emails** — Resend integration, reusable HTML templates, alias forwarding, and quota management.
- **Administration** — Staff console with role management, bug reports, audit logs, system announcements, and maintenance mode.

---

## Monorepo Architecture

Managed with **Bun workspaces**:

```text
plinkk/
├── apps/
│   ├── public/               # Public marketing site, directory & user Plinkk pages (SvelteKit)
│   └── dashboard/            # Creator dashboard, auth flows & admin panel (SvelteKit)
├── packages/
│   ├── prisma/               # Shared Prisma 7 schema, migrations, RBAC permissions & client
│   └── shared/               # Shared Svelte components (PricingPage, ErrorPage) & theme CSS
├── scripts/                  # Database seeding & maintenance utilities
├── DockerfileDash            # Production container for apps/dashboard
└── DockerfilePublic          # Production container for apps/public
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Runtime & Package Manager** | Bun `1.3.10`, TypeScript |
| **Frontend & SSR** | SvelteKit, Svelte 5, `@sveltejs/adapter-node`, `@kotbo/ui` |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`, `@tailwindcss/forms`, `@tailwindcss/typography`) |
| **Database & ORM** | Prisma `7.5`, PostgreSQL (`@prisma/adapter-pg`) |
| **Auth & Security** | OAuth2 (GitHub, Discord, Google), TOTP 2FA, `@fastify/secure-session`, Zod |
| **External Services** | Resend (email), Stripe (payments), AWS S3 (uploads), Discord Webhooks |

---

## Quickstart

### Prerequisites

- [Bun](https://bun.sh) `1.3.10+`
- PostgreSQL `14+`
- Git

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/00Phonix00/plinkk.git
cd plinkk

# 2. Install dependencies (automatically runs prisma generate)
bun install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your database and service credentials

# 4. Run database migrations and seed permissions
bun run prisma:init
bun run seed-permissions

# 5. (Optional) Promote an admin account
bun run set-admin

# 6. Start both apps in development mode
bun run launch-all
```

---

## Scripts

### Development & Build

```bash
bun run launch-all        # Run dashboard and public apps concurrently
bun run dev:public        # Start apps/public dev server
bun run dev:dashboard     # Start apps/dashboard dev server
bun run check             # Build shared packages and run svelte-check on both apps
bun run build             # Production build for packages/prisma, packages/shared, dashboard, and public
bun run build:public      # Build apps/public only
bun run build:dashboard   # Build apps/dashboard only
```

### Database & Administration

```bash
bun run prisma:init           # Apply Prisma migrations (deploy)
bun run prisma:migratedev     # Create & apply migrations in development
bun run prisma:generate       # Regenerate the Prisma client
bun run prisma:studio         # Open Prisma Studio
bun run seed-permissions      # Seed RBAC roles and permissions
bun run seed-email-templates  # Seed system email templates
bun run set-admin             # Grant admin role to a user
bun run migrate:plinkks       # Run Plinkk data migration script
bun run delete_inactive       # Clean up long-inactive accounts
```

---

## Environment Variables

Create a `.env` file at the repository root (see `.env.example` for the full list):

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/plinkk"

# App URLs
PUBLIC_DASHBOARD_URL="http://localhost:5174"
DASHBOARD_URL="http://localhost:5174"
FRONTEND_URL="http://localhost:5173"

# Sessions
SESSION_SECRET="your-session-secret"

# Optional OAuth2 Providers
GITHUB_OAUTH2_ID=""
GITHUB_OAUTH2_SECRET=""
DISCORD_OAUTH2_ID=""
DISCORD_OAUTH2_SECRET=""
GOOGLE_OAUTH2_ID=""
GOOGLE_OAUTH2_SECRET=""

# Optional External Services
RESEND_API_KEY=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_REGION="eu-west-3"
AWS_S3_BUCKET=""
DISCORD_WEBHOOK_URL=""
```

---

## Docker

Dedicated Dockerfiles are provided for each application:

```bash
# Build
docker build -f DockerfilePublic -t plinkk-public .
docker build -f DockerfileDash -t plinkk-dashboard .

# Run
docker run -p 3002:3002 --env-file .env plinkk-public
docker run -p 3001:3001 --env-file .env plinkk-dashboard
```

---

## License & Credits

Originally developed by **Plinkk Corporation** (`Klaynight-dev`, `Marvideo2009`).
See [LICENSE](LICENSE) for full licensing terms (Plinkk Community License / PCL).
