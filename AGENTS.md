# YAE Backend Agent Guide

## Project purpose

YAE Backend is a Bun + TypeScript 7 HTTP API built with Elysia for the YAE ecosystem. It handles Discord OAuth and session authentication via Better Auth, Stripe one-time payments and subscriptions, PostgreSQL persistence via Drizzle ORM, and Redis/in-memory rate limiting.

## Exact commands

Run all commands from the repository root using `bun` (do not use `npm`, `yarn`, or `pnpm`):

| Task | Command | Notes |
| --- | --- | --- |
| Install dependencies | `bun install` | CI uses `bun install --frozen-lockfile` |
| Dev server | `bun run dev` | Watch mode on port `3001` (`NODE_ENV=development`) |
| Production server | `bun run start` | Runs `src/app.ts` (`NODE_ENV=production`) |
| Format check / fix | `bun fmt --no-script --check` / `bun fmt --no-script` | Bun built-in formatter (`bunfig.toml`) |
| Lint check / fix | `bun lint --no-script` / `bun lint --no-script --fix` | Bun built-in linter (`bunfig.toml`) |
| Type check | `bun check --no-script` | Bun built-in TypeScript check (`tsconfig.json`) |
| Lint + format + type check | `bun run check` or `bun run typecheck` | Both invoke `bun lint --fix && bun fmt && bun check` |
| Run tests | `bun test` | Runs `bun:test` suite (`__test__/rate-limit.test.ts`); no coverage by default |
| Generate migrations | `bun run db:gen` | `bunx drizzle-kit generate` into `drizzle/` |
| Apply migrations | `bun run db:migrate` | Uses `.env.development.local` |
| View migration errors | `bun run db:migrate_view_error` | Runs `src/lib/migrate.ts` with `.env.development.local` |
| Push dev schema | `bun run db:push` | Dev sync only; not a substitute for migrations |
| Stripe local webhook | `bun run local:webhook` | Forwards to `localhost:3001/api/auth/stripe/webhook` |
| Build compiled binary | `bun build --compile --minify-whitespace --minify-syntax --outfile server src/cluster.ts` | Used by `Dockerfile` |

## Folder structure

```text
src/
├── app.ts                    # Elysia app composition and server entry point
├── cluster.ts                # Multi-worker cluster entry point for compiled builds
├── database/
│   ├── client.ts             # Drizzle + postgres.js client (transaction pooler, prepare: false)
│   ├── schema.ts             # Aggregate Drizzle table exports
│   └── schema/               # Table definitions (auth/, payments/, test_users.ts)
├── lib/                      # Shared singletons/helpers (auth.ts, env.ts, migrate.ts, stripe.ts)
├── modules/                  # Feature modules (payments/, users/)
├── plugins/                  # Reusable Elysia plugins (betterAuth.ts, cors.ts, logger.ts, mem-check.ts, openapi.ts, rate-limit/)
└── types/                    # Global TypeScript declarations (env.d.ts, lua.d.ts)
__test__/                     # Bun test files (rate-limit.test.ts)
drizzle/                      # Generated SQL migrations and snapshots
```

Where new code belongs:
- Feature routes and business logic: `src/modules/<feature>/`
- Reusable Elysia middleware/plugins: `src/plugins/`
- Database schemas and client setup: `src/database/schema/` and `src/database/schema.ts`
- Shared SDK clients or utilities: `src/lib/`
- Type augmentations (such as `Bun.Env` or asset imports): `src/types/`

## Code conventions

- **Formatting & style**: Tabs for indentation, single quotes, no semicolons, 100-char print width, sorted imports (`bunfig.toml`).
- **Path aliases**: Use `@/*` for `src/*` imports (`tsconfig.json`), e.g. `src/modules/payments/index.ts`. *(Note: `src/app.ts` currently uses a relative import `./modules/payments`.)*
- **Strict TypeScript**: `strict: true` and `noUncheckedIndexedAccess: true` (`tsconfig.json`). Avoid `any`, `@ts-ignore`, or unsafe casts; e.g., `src/plugins/rate-limit/rate-limit.ts` validates `unknown` Redis `EVAL` replies explicitly.
- **Module pattern**: Organize features under `src/modules/<feature>/` with `index.ts` (routes/plugin) and optional `model.ts` (TypeBox schemas) and `service.ts` (business logic) when needed. Examples: `src/modules/payments/index.ts` + `src/modules/payments/service.ts` (uses `service.ts`, inline `t` body schema), and `src/modules/users/index.ts` (inline `createInsertSchema` + `t.Omit`, no `service.ts` or `model.ts`).
- **Plugins & composition**: Export named Elysia plugin instances and compose them explicitly in `src/app.ts`. Declare plugin dependencies with `.use()` and use `.as('global')` for cross-cutting hooks (`src/plugins/cors.ts`, `src/plugins/logger.ts`, `src/plugins/rate-limit/rate-limit.ts`). *(Note: `AGENTS.md` prefers named plugins for deduplication, as in `src/plugins/betterAuth.ts`, `src/plugins/logger.ts`, and `src/plugins/rate-limit/rate-limit.ts`, though `src/plugins/cors.ts`, `src/plugins/mem-check.ts`, `src/plugins/openapi.ts`, and `src/modules/users/index.ts` omit `name`.)*
- **Validation**: Use Elysia `t` schemas inline (`src/modules/payments/index.ts`) and `drizzle-typebox` (`createInsertSchema`) when mirroring Drizzle tables (`src/modules/users/index.ts`).
- **Error handling**: Use `status()` for expected HTTP failures (e.g. `status(401)` in `src/plugins/betterAuth.ts`, `status(404)` / `status(502)` in `src/modules/payments/index.ts`, `status(429)` in `src/plugins/rate-limit/rate-limit.ts`). Throw errors only for unexpected failures.
- **Authentication**: Protect routes with the `{ auth: true }` macro from `yaeAuthPlugin` (`src/plugins/betterAuth.ts`), which derives `user` and `session` and returns `401` when unauthenticated (used in `src/app.ts` and `src/modules/payments/index.ts`).
- **Database**: `src/database/client.ts` uses `postgres` with `prepare: false` for Supabase transaction-mode pooling. Export schemas from `src/database/schema/` and re-export in `src/database/schema.ts` when shared or used by Better Auth.
- **Environment**: Document variables in `.env.example` and declare Bun-used variables in `src/types/env.d.ts` (`FRONTEND_URL`, `BACKEND_URL`, `PORT`, `DATABASE_URL`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, optional `REDIS_URL`). *(Note: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `BETTER_AUTH_API_KEY` appear in `.env.example` and `render.yaml` but are not in `src/types/env.d.ts`.)*

## Git Commit Convention

Always follow Conventional Commits with a leading Gitmoji in this exact spacing format:

`<gitmoji> <type> ( <scope> ) : <description>`

### Rules
- **Format:** Single leading emoji + space + lowercase type + space + `( <scope> )` (with inner and outer spaces) + ` : ` (space before and after colon) + concise imperative lowercase description (no trailing period).
- **Allowed Types & Gitmojis:**
  - `🚀 feat`: New feature
  - `🐛 fix`: Bug fix
  - `♻️ refactor`: Code restructuring without behavior change
  - `⚡ perf`: Performance improvement
  - `🧪 test`: Adding or updating tests
  - `📝 docs`: Documentation or `.env.example` updates
  - `⚙️ chore`: Tooling, config, dependencies, or CI/CD
  - `🎨 style`: Formatting or lint fixes only
  - `🔒️ security`: Security hardening or auth/rate-limit fixes
- **Scope:** Short kebab-case module/feature name inside padded parentheses (e.g., `( rate-limit )`, `( auth )`, `( logger )`, `( deps )`).
- **Examples:**
  - `🚀 feat ( rate-limit ) : add Elysia rate-limit plugin with Bun Redis fallback`
  - `🐛 fix ( auth ) : handle expired session cookie gracefully`
  - `🧪 test ( rate-limit ) : cover fail-open behavior on Redis error`
  - `⚙️ chore ( deps ) : remove unused Upstash packages`

## Testing conventions

- Use `bun:test` (`describe`, `expect`, `test`).
- Existing tests live in `__test__/` (see `__test__/rate-limit.test.ts`), exercising Elysia routes in-memory via `app.handle(new Request(...))` without opening a port or requiring external DB/Redis services.

## Boundaries

Do not do the following without explicit user approval:
- Run database migrations or schema pushes (`db:migrate`, `db:push`) against a real/shared database.
- Edit generated files (`drizzle/` SQL migrations/snapshots, `bun.lock`) by hand.
- Add or remove dependencies (`bun add` / `bun remove`) or introduce `npm`/`yarn`/`pnpm` lockfiles.
- Read, modify, print secrets from, or commit `.env` or `.env.*.local` files.
- Commit or push changes unless explicitly instructed.

## Done checklist (CI parity)

Before finishing any change, run and verify all checks matching `.github/workflows/pull_request.yaml` and `.husky/pre-commit`:

1. `bun fmt --no-script --check` (or `bun run check` to auto-format/lint first)
2. `bun lint --no-script`
3. `bun check --no-script`
4. `bun test`
