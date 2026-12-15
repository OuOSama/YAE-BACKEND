<div align="center">

# 🌸 YAE Backend

**Next-gen VTuber AI character platform and orchestrator for everything and anything in YAE Ecosystem seamlessly**

_powered by Bun & Elysia.js_

[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-blue?style=flat-square)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-latest-000?style=flat-square)](https://bun.sh)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

---

## ☁️ One-Click Deploy

Deploy your own instance of **YAE BACKEND** directly to Render:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/OuOSama/YAE-BACKEND)

---

## 🎯 Features

| Feature          | Description                             |
| ---------------- | --------------------------------------- |
| 🧬 **Type-Safe** | Full TypeScript + Drizzle ORM inference |
| 📚 **Auto-Docs** | OpenAPI 3.0 auto-generated              |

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

🎉 Server running at `http://localhost:3001`

---

## 🎮 Commands

| Command              | Purpose                     |
| -------------------- | --------------------------- |
| `bun run dev`        | 🔥 Development (hot-reload) |
| `bun run start`      | ⚙️ Production mode          |
| `bun test`           | 🧪 Run tests with coverage  |
| `bun check`          | ✨ Format & lint            |
| `bun run db:gen`     | 🗄️ Generate migration       |
| `bun run db:migrate` | 🗄️ Apply migrations         |

---

## 🏛️ Architecture

**Modular Monolith** → 3 independent modules:

```
📦 src/
 ├─ 📡 modules/broadcast/ → WebSocket pub/sub
 ├─ 🗄️  database/         → Drizzle ORM schemas
 └─ 🛡️  lib/auth.ts         → Auth utilities
```

**Each module:**

- `index.ts` — Routes & handlers
- `model.ts` — TypeBox validation schemas
- `service.ts` — Business logic

### Endpoints

| Module      | Endpoints |
| ----------- | --------- |
| coming soon |

---

## 🛠️ Tech Stack

| Layer      | Technology      | Version | Purpose                              |
| ---------- | --------------- | ------- | ------------------------------------ |
| Runtime    | **Bun**         | latest  | Fast TypeScript execution & testing  |
| Framework  | **Elysia.js**   | latest  | Type-safe HTTP framework with macros |
| Database   | **PostgreSQL**  | 19+     | Reliable persistent data storage     |
| ORM        | **Drizzle**     | latest  | Type-safe queries with inference     |
| Auth       | **better-auth** | latest  | OAuth + session management           |
| Validation | **TypeBox**     | -       | Runtime schema validation            |
| Linter     | **Biome**       | latest  | Format & lint automation             |

---

## 🔧 Environment Setup

```env
PORT                    =   3001
BETTER_AUTH_SECRET      =   [REPLACE WITH ANYTHING]
BETTER_AUTH_URL         =   http://localhost:3001 # Base URL of your app

# Connect to Postgres via the shared transaction-mode pooler (IPv4-only)
DATABASE_URL            =   "postgresql://postgres.kxoyswlrlxnznnbvpynk:[YOUR-PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres"

DISCORD_CLIENT_ID       =   https://discord.com/developers/home
DISCORD_CLIENT_SECRET   =   https://discord.com/developers/home

FRONTEND_URL            =   http://localhost:3000
BACKEND_URL             =   http://localhost:3001

BETTER_AUTH_API_KEY     =   https://dash.better-auth.com/onboarding
```

---


## 📚 Learn More

| Resource         | Link                                            |
| ---------------- | ----------------------------------------------- |
| **Development**  | [AGENTS.md](AGENTS.md) — Patterns & conventions |
| **Architecture** | [docs/systems/](docs/systems/) — Deep-dives     |
| **Framework**    | [Elysia Docs](https://elysiajs.com)             |
| **Database**     | [Drizzle Docs](https://orm.drizzle.team)        |
| **Auth**         | [better-auth](https://www.better-auth.com)      |

---

Husky enforces automatically on commit.

---

<div align="center">

### 🚀 Ready to build something amazing?

Start with `bun run dev` and dive into [AGENTS.md](AGENTS.md)

**MIT License**

</div>

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/OuOSama/YAE-BACKEND)
