# YAE Backend Agent Guide

## Project overview

- Bun + TypeScript 7 backend using Elysia.
- PostgreSQL with Drizzle ORM.
- Better Auth for Discord OAuth and session-based authentication.
- OpenAPI is enabled outside production.
- CORS, logging, memory checks, authentication, and feature routes are registered as Elysia plugins.

## Working directory and imports

- Run commands from the repository root.
- Use Bun; do not add npm/yarn/pnpm workflows.
- Use the `@/*` alias for source imports, which maps to `src/*`.
- Keep module code under `src/modules/<feature>/`.
- Keep reusable plugins under `src/plugins/`.
- Keep database and environment helpers under `src/database/` and `src/lib/`.

`src/app.ts` is the application composition entry point. `src/cluster.ts` forks one worker per available CPU for the compiled/Docker deployment.

## Common commands

```bash
bun install
bun run dev
bun run start
bun run typecheck
bun run db:gen
bun run db:migrate
bun run db:push
bun run check
bun build --compile --minify-whitespace --minify-syntax --outfile server src/cluster.ts
```

- `bun run dev` starts the watch server on port `3001` by default.
- `bun run check` runs the repository lint and format checks.
- `bun run typecheck` runs TypeScript/Bun type checking.
- `bun build ...` produces the compiled cluster entry point used by Docker.
- Use `bun test` if test files are present or for new focused Bun tests.
- Database migration scripts use `.env.development.local`; inspect environment values before running database commands.

## Code conventions

- Follow the existing tabs and semicolon-free TypeScript style.
- Prefer named exports and named Elysia plugin instances.
- Define routes and schema validation inline where appropriate.
- Use Elysia `t` schemas for request and response validation.
- Generate insert/update schemas with `drizzle-typebox` when they mirror Drizzle tables.
- Chain `.use()` and route calls when preserving Elysia's inferred types.
- Name shared plugins and use stable plugin names when deduplication is required.
- Register parent hooks and plugins before routes that depend on them.
- Independently declared plugins should declare their own dependencies with `.use()`.
- Use `status()` for expected HTTP failures and thrown errors only for unexpected failures.
- Avoid `as any`, `as unknown as`, or unnecessary casts.

## Module structure

For a new feature, follow this layout where it fits the feature:

```text
src/modules/<feature>/
  index.ts   # routes and plugin composition
  model.ts   # TypeBox validation schemas
  service.ts # database-independent business logic
```

Keep handlers small. Move reusable data access and business logic into services, but do not introduce abstractions without a concrete need.

## Plugins and authentication

- Compose plugins in `src/app.ts`.
- Keep plugin behavior scoped and export a named plugin instance.
- Protected routes use the existing `auth: true` macro.
- The auth plugin derives `user` and `session` from the Better Auth session.
- Return an unauthorized status through the macro rather than duplicating session lookup in handlers.
- Mount auth, CORS, logging, OpenAPI, memory, and feature plugins explicitly; do not rely on accidental runtime inheritance for static types.

## Database

- The aggregate Drizzle table export lives in `src/database/schema.ts`.
- Export individual table schemas from feature files and add them to `table` only when auth or shared code needs access.
- The database client uses the transaction pooler and disables prepared statements for this setup.
- Use migrations as the default for persistent schema changes.
- Generate migrations with `bun run db:gen`, then inspect the generated SQL and snapshot before applying it.
- Use `bun run db:push` only for development database synchronization, not as a substitute for reviewed migrations.
- Never place database credentials or auth secrets in source files.

## Environment

The repository uses variables documented in `.env.example`:

- `PORT`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `DATABASE_URL`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `FRONTEND_URL`
- `BACKEND_URL`
- `BETTER_AUTH_API_KEY`

Add new environment variables to `.env.example` and `src/types/env.d.ts` when they are required by Bun code.
Do not read or print secret values in logs or commit `.env` or `.env.*.local` files.

## Validation and change workflow

1. Inspect the affected route, plugin, schema, and tests before editing.
2. Make the smallest complete code change.
3. Preserve Elysia's inferred types and add runtime validation at external boundaries.
4. Add or update Bun tests for new behavior and rejection paths.
5. Run `bun run typecheck`.
6. Run `bun run check`.
7. For route changes, exercise both success and failure responses.
8. For database changes, verify generated migrations and run the smallest relevant database validation.

There is no test suite or test convention in the repository yet. Add tests under a conventional `test/` directory or `*.test.ts` files beside the implementation, using `bun:test`.

## Before finishing

- Summarize the behavior changed and the files affected.
- Report exact validation commands and their outcomes.
- Call out migration requirements or remaining environment configuration.
- Do not commit secrets, generated local configuration, or unrelated changes.
