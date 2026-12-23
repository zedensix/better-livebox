# Contributing

Bug reports, fixes and support for other Livebox models are all welcome. For a
new feature, open an issue first so we can agree on it before you write it.

## Prerequisites

[mise](https://mise.jdx.dev) installs the pinned versions of Bun and prek.
Without it, install the Bun version named in `package.json`.

## Setup

```bash
git clone https://github.com/zedensix/better-livebox.git
cd better-livebox
mise install
bun install
cp .example.env .env
openssl rand -base64 32
```

Paste the secret after `AUTH_SECRET=` in `.env`, then start the app:

```bash
bun run dev
```

Open <http://localhost:5173> and enter the setup code printed in the terminal.

## Working without a Livebox

A fake one with made-up devices answers like the real router and remembers your
changes until you stop it. It accepts any password.

```bash
bun run fake-livebox
```

Point the app at it in `.env`, then restart the dev server:

```bash
LIVEBOX_URL=http://127.0.0.1:3490
ADMIN_PASSWORD=demo
```

It says in its terminal when the app calls something it doesn't know: teach it
the answer in the same change.

A change to what is sent to the router should also be tried on a real one. Say in
the pull request which model you used, or that you couldn't.

## Commands

```bash
bun run dev           # Dev server
bun run build         # Production build, a single executable
bun run check         # Type check
bun run lint:fix      # Lint and format
mise run verify       # Every hook over the whole repo, as in CI
bun run db:generate   # New migration after a schema change
bun run fake-livebox  # The pretend router
bun run screenshots   # Retake the pictures in the docs
```

## Conventions

- **One operation, three doors.** Everything the app can do to the router is an
  entry in the operation registry, which generates the REST route, the OpenAPI
  spec and the MCP tool. Pages run the same operations, so validation is written
  once.
- **Components come from
  [@zedensix/ui](https://www.npmjs.com/package/@zedensix/ui).** A missing or
  broken one is fixed there, not copied here.
- **Migrations are append-only.** A schema change comes with a newly generated
  migration; one that is already committed is never edited.
- **No text in the code.** Every sentence people read is a message in
  `messages/`, in English and French, compiled by Paraglide. Call it when it is
  shown, not when a module loads: the server answers in both languages.
- **Never commit a router's raw answers.** They hold public addresses, serial
  numbers, MAC addresses and device names.

## Docs and screenshots

The guides in `docs/` are published on
[zedensix.com](https://zedensix.com/better-livebox/docs), whose menu comes from
`docs/config.json`: add a new guide there too.

After a visible change, retake the screenshots. The script runs the built app in
front of the fake Livebox:

```bash
bunx playwright-core install chromium
bun run build
bun run screenshots
```

Set `CHROMIUM_PATH` to use a Chromium you already have.

## Pull requests

Installing the dependencies sets up the git hooks: linters run on commit, the
type check on push. Commit messages follow
[Conventional Commits](https://www.conventionalcommits.org). CI runs the same
hooks, builds the app and starts it.

The title of the pull request becomes the commit on `main`, so it follows the
same convention.

## Releases

Every merge publishes a canary image.
[releaser](https://github.com/zedensix/releaser) keeps a release pull request
open with the next version and its changelog: merging it publishes that version
as `latest`.
