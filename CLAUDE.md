# Better Livebox

## Conventions

- UI comes from `@zedensix/ui`: search the `zedensix-ui` MCP server before writing a component, import from the package subpaths (`@zedensix/ui/button`, `@zedensix/ui/blocks/<name>`, `@zedensix/ui/components/<name>`), never copy one into the app. A missing or broken component is fixed in `~/Dev/ui` and released.
- Page titles, back links and header actions go through `setPageTitle` from `@zedensix/ui/page-title`. Phones get the bottom tab bar, desktop the sidebar; both read the destinations in `#lib/nav.ts`.
- Every Livebox capability the API or MCP exposes is one entry in the operation registry (`#lib/server/operations.ts`): it generates the REST routes under `/api/v1`, the OpenAPI spec and the MCP tools. Pages that change the router run the same operations through `runOperation`, so validation and behaviour stay identical everywhere.
- The database schema lives in one Drizzle schema (better-auth's tables included). A schema change is a new migration from `bun run db:generate`, committed with it; committed migrations are never edited. The server applies pending ones from `init` at boot.
- Text people read is a Paraglide message in `messages/`, English and French, called when it is shown (a getter or a function at module level): a message read at import freezes the server in one language.
- Kit 3: imports use `#lib/...` with an extension, env vars are declared in `src/env.ts` and read from `$app/env/private`.

## Gates

prek runs the hooks on commit and push (`mise run verify` runs them all over the repo); `bun run build` on top. The backlog lives in `TODO.md`, nowhere else.
