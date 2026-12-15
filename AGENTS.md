# AGENTS.md

## Project Overview

YAE Backend is a Bun + TypeScript service built with Elysia. It uses PostgreSQL through Drizzle ORM and Better Auth for Discord OAuth and sessions. The codebase is a modular monolith: route modules, database schemas, auth utilities, and cross-cutting plugins are composed in `src/app.ts`.

## Setup and Commands

- Install dependencies: `bun install`
- Copy environment template: `cp .env.example .env`
- Development server with watch mode: `bun run dev`
- Production server: `bun run start`
- Generate a migration: `bun run db:gen`
- Apply migrations: `bun run db:migrate`
- Push schema directly: `bun run db:push`
- Format and lint with fixes: `bun run biome`
- CI-style lint check: `bunx --bun @biomejs/biome ci .`
- Compile the cluster entry point: `bun build --compile --minify-whitespace --minify-syntax --outfile server src/cluster.ts`

The default server port is `3001`, configurable with `PORT`.

There is currently no test suite or test script and no test files. If Bun tests are introduced, use `bun test <path>` for one test file and `bun test` for the full suite.

## Architecture

### Application Composition

`src/app.ts` creates the root Elysia instance and composes plugins in this order:

1. Logger
2. OpenAPI
3. CORS
4. Better Auth
5. Memory check
6. User routes

Add route modules as composable Elysia instances and register them with `.use(...)` in `src/app.ts`.

`src/cluster.ts` is the Docker/compiled entry point. It forks a Bun worker for each available parallelism slot and imports `src/app.ts` in every worker.

### Plugins

Cross-cutting behavior belongs in `src/plugins/`:

- `betterAuth.ts` mounts the Better Auth handler and defines the `auth` macro.
- `cors.ts` uses `FRONTEND_URL` and enables credentials.
- `openapi.ts` enables generated OpenAPI documentation outside production.
- `logger.ts` exposes the shared global logger plugin.
- `mem-check.ts` exposes `/mem` and periodically forces Bun garbage collection.

Routes requiring authentication use `{ auth: true }`. The auth macro returns `401` without a session and exposes `user` and `session` to the handler.

### Database

- `src/database/client.ts` creates the PostgreSQL client and exports `client` and `db`.
- `src/database/schema.ts` is the schema barrel and exports `table`, which Better Auth receives through the Drizzle adapter.
- Table definitions live under `src/database/schema/`.
- Drizzle migrations are stored in `drizzle/`.
- `drizzle.config.ts` uses `src/database/schema.ts` and `./drizzle`.

Startup fails if `DATABASE_URL` is missing. The PostgreSQL client uses `prepare: false` for transaction-pooler compatibility; do not change this without intentionally changing database transport.

### Auth

Better Auth is configured in `src/lib/auth.ts` and mounted by `src/plugins/betterAuth.ts`.

- Discord is the configured social provider.
- The Drizzle adapter uses plural table names and the shared `table` object.
- `BACKEND_URL` and `FRONTEND_URL` configure the auth base URL and trusted origin.

### Modules

`src/modules/users/index.ts` is the current route module example. Follow its pattern of defining a named, composable Elysia plugin. Use `createInsertSchema` with Drizzle tables and TypeBox overrides for request validation where applicable.

## Environment

`src/types/env.d.ts` declares Bun environment variables. Required application configuration includes:

- `DATABASE_URL`
- `BACKEND_URL`
- `FRONTEND_URL`
- `PORT`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`

`.env.example` also documents `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `BETTER_AUTH_API_KEY`. Never commit populated environment files or credentials.

## Repository Conventions

- Use the `@/*` alias for imports from `src/`, such as `@/database/client`, `@/plugins/logger`, and `@/modules/users`.
- Use tabs for indentation and single quotes, matching Biome.
- Name Elysia route/plugin exports consistently with existing code, such as `userManage` and `yaeAuthPlugin`.
- Use the `yae*Plugin` naming pattern for shared Elysia plugins.
- Keep development-only behavior gated by `NODE_ENV`, as OpenAPI is in `src/plugins/openapi.ts`.
- Add or update a table under `src/database/schema/`, export it through `src/database/schema.ts`, then run `bun run db:gen`.
- The pre-commit hook runs lint-staged, which applies Biome fixes to staged TypeScript and JSON files.
- Strictly forbid using any anywhere in the codebase.
- Keep explanations concise and direct. Do not write verbose or unnecessary code comments.
