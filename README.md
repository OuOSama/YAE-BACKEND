<div align="center">

# 🌸 YAE Backend

**Next-gen VTuber AI character platform and orchestrator for everything and anything in YAE Ecosystem seamlessly**

_powered by Bun & Elysia.js_

[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-blue?style=flat-square)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.5.0-000?style=flat-square)](https://bun.sh)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

---

## ☁️ One-Click Deploy

Deploy your own instance of **YAE BACKEND** directly to Render:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/OuOSama/YAE-BACKEND)

---

## 🏃 Quick Start

```bash
# 1️⃣  Install & configure
bun install && cp .env.example .env

# 2️⃣  Database setup
bun run db:migrate

# 3️⃣  Run development server
bun run dev
```

🎉 Server running at `http://localhost:3001` (or `PORT` if set)

---

## 🎯 Commands

### Package Scripts (`package.json`)

| Command                        | Purpose                                                           |
| ------------------------------ | ----------------------------------------------------------------- |
| `bun run dev`                  | Start development server with watch mode (`NODE_ENV=development`) |
| `bun run start`                | Start production server (`NODE_ENV=production`)                   |
| `bun run check`                | Run `bun lint --fix && bun fmt && bun check`                      |
| `bun run typecheck`            | Run TypeScript type check (`bun check`)                           |
| `bun run db:gen`               | Generate Drizzle SQL migrations                                   |
| `bun run db:migrate`           | Apply migrations using `.env.development.local`                   |
| `bun run db:migrate_view_error`| Run `src/lib/migrate.ts` directly to inspect migration errors     |
| `bun run db:push`              | Push schema to dev database without migration history             |
| `bun run local:webhook`        | Forward Stripe webhooks to `localhost:3001/api/auth/stripe/webhook` |

### Bun Built-in Commands

| Command                    | Purpose                                                           |
| -------------------------- | ----------------------------------------------------------------- |
| `bun test`                 | Run test suite (does **not** enable coverage by default; pass `--coverage` if needed) |
| `bun fmt --no-script`      | Format code with Bun's built-in formatter                         |
| `bun lint --no-script`     | Lint code with Bun's built-in linter                              |
| `bun check --no-script`    | Run Bun's built-in TypeScript type check                          |
| `bun build --compile --minify-whitespace --minify-syntax --outfile server src/cluster.ts` | Build compiled cluster binary for production/Docker |

---

## 🏛️ Architecture

```text
📦 src/
├── app.ts                    # Application composition & server entry point
├── cluster.ts                # Multi-worker cluster entry point
├── database/
│   ├── client.ts             # Drizzle + postgres.js client (transaction pooler)
│   ├── schema.ts             # Aggregate Drizzle table exports
│   └── schema/               # Drizzle schemas (auth/, payments/, test_users.ts)
├── lib/
│   ├── auth.ts               # Better Auth config (Discord OAuth, Stripe, Drizzle)
│   ├── env.ts                # Environment helpers (isDev)
│   ├── migrate.ts            # Standalone Drizzle migration runner
│   └── stripe.ts             # Stripe SDK client
├── modules/
│   ├── payments/             # Checkout routes & Stripe webhook event service
│   └── users/                # User management routes
├── plugins/
│   ├── betterAuth.ts         # Better Auth handler mount & auth macro
│   ├── cors.ts               # CORS configuration
│   ├── logger.ts             # Logixlysia structured logger
│   ├── mem-check.ts          # Dev-only /mem endpoint & periodic GC monitor
│   ├── openapi.ts            # Dev-only OpenAPI documentation
│   └── rate-limit/           # Global rate limiter (Redis Lua + in-memory fallback)
└── types/
    ├── env.d.ts              # Bun.Env type augmentations
    └── lua.d.ts              # *.lua text import declaration
```

**Module convention** (see [AGENTS.md](AGENTS.md)):

- `index.ts` — Routes & plugin composition
- `model.ts` — TypeBox validation schemas (when needed)
- `service.ts` — Business logic (when needed)

### Endpoints

| Method | Path                       | Description                                                      | Auth Required |
| ------ | -------------------------- | ---------------------------------------------------------------- | ------------- |
| `GET`  | `/`                        | Root health greeting                                             | No            |
| `GET`  | `/user`                    | Return authenticated user profile                                | Yes           |
| `POST` | `/sign-up`                 | Create test user (`test_users`) with TypeBox validation          | No            |
| `POST` | `/api/payments/checkout`   | Create Stripe one-time checkout session for an active product    | Yes           |
| `ALL`  | `/api/auth/*`              | Better Auth handler (Discord OAuth, sessions, Stripe webhooks)   | Varies        |
| `GET`  | `/mem`                     | Trigger GC and report memory usage (`NODE_ENV !== 'production'`) | No            |
| `GET`  | `/openapi`                 | OpenAPI documentation UI & spec (`NODE_ENV !== 'production'`)    | No            |

---

## 🛠️ Tech Stack

| Layer      | Technology      | Version    | Purpose                                  |
| ---------- | --------------- | ---------- | ---------------------------------------- |
| Runtime    | **Bun**         | `1.5.0`    | TypeScript runtime, bundler, test runner |
| Framework  | **Elysia.js**   | `^1.4.34`  | Type-safe HTTP framework with macros     |
| Database   | **PostgreSQL**  | Unpinned   | Persistent storage (via `postgres ^4.3.0`) |
| ORM        | **Drizzle**     | `^0.45.4`  | Type-safe queries & migrations           |
| Auth       | **better-auth** | `^1.7.32`  | Discord OAuth, sessions & Stripe plugin  |
| Payments   | **Stripe**      | `^23.4.0`  | Checkout sessions & webhook handling     |
| Validation | **TypeBox**     | via Elysia & `drizzle-typebox ^0.3.3` | Runtime schema validation |
| Logging    | **Logixlysia**  | `^6.20.2`  | Structured request & application logging |

---

## 🔧 Environment Setup

```env
PORT                    =   3001                                            

BETTER_AUTH_SECRET      =   your-better-auth-secret                         
BETTER_AUTH_URL         =   http://localhost:3001                           
BETTER_AUTH_API_KEY     =   https://dash.better-auth.com/onboarding

# Connect to Postgres via the shared transaction-mode pooler (IPv4-only)
DATABASE_URL            =   "postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres"

# Discord OAuth Client ID & OAuth Client Secret (https://discord.com/developers/home)
DISCORD_CLIENT_ID       =   your-discord-client-id                          
DISCORD_CLIENT_SECRET   =   your-discord-client-secret                     

FRONTEND_URL            =   http://localhost:3000                           
BACKEND_URL             =   http://localhost:3001                           

# Payments (Stripe)
STRIPE_SECRET_KEY       =   sk_test_your-stripe-secret-key                  
STRIPE_WEBHOOK_SECRET   =   whsec_your-stripe-webhook-secret               

# Rate limiting (optional; falls back to in-memory rate limiting when omitted)
REDIS_URL               =   "rediss://default:your-password@your-redis-host:6379"
```

---

## 📚 Learn More

| Resource        | Link                                            |
| --------------- | ----------------------------------------------- |
| **Development** | [AGENTS.md](AGENTS.md) — Patterns & conventions |
| **Framework**   | [Elysia Docs](https://elysiajs.com)             |
| **Database**    | [Drizzle Docs](https://orm.drizzle.team)        |
| **Auth**        | [better-auth](https://www.better-auth.com)      |

<div align="center">

### 🚀 Ready to build something amazing?

Start with `bun run dev` and dive into [AGENTS.md](AGENTS.md)

**[MIT License](LICENSE)**

</div>
