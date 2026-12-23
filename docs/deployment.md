# Deployment

Better Livebox is one process and one SQLite file. It has to reach the Livebox,
so run it at home rather than on a rented server.

## Docker

The [getting started](getting-started.md) guide has the Compose file. The
container runs as an unprivileged user, applies database migrations
when it starts, and answers on `/healthz` for health checks.

## Without Docker

[Bun](https://bun.sh) compiles the app into a single executable:

```bash
bun install
bun run build
AUTH_SECRET=... ORIGIN=http://192.168.1.20:3000 BODY_SIZE_LIMIT=2M ./build/server
```

Start it from the folder of the repo: it reads its migrations from there. Build
it on the kind of machine that will run it.

## HTTPS

Browsers only allow passkeys over HTTPS, and AI assistants only accept an MCP
server over HTTPS. Put a reverse proxy in front, with [Caddy](https://caddyserver.com)
for instance:

```text
livebox.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Then set `ORIGIN=https://livebox.example.com` and restart. The proxy must pass
the original `Host` header, which Caddy does by itself.

> Whoever gets in controls your network. If you open it to the internet, use a
> strong password or passkeys, or keep it behind a VPN.

## Updating

```bash
docker compose pull
docker compose up -d
```

`latest` is the last release, `canary` the last change merged. To run your own
changes instead, clone the repo, copy `.example.env` to `.env`, fill it in, and
run `docker compose up -d --build`.

## Backups

Everything is in the SQLite file: your account, the settings and the connected
applications. Stop the app, then copy the volume:

```bash
docker compose stop app
docker compose cp app:/data ./backup
docker compose start app
```

Keep `AUTH_SECRET` with the backup: without it, the stored passwords can't be
read. The Livebox's own settings live in the Livebox, not here.
