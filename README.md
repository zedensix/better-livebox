# Better Livebox

**The interface your Orange Livebox should have shipped with.** Self-hosted,
fast, at home on a phone, and open to your scripts and AI assistants.

[![CI](https://github.com/zedensix/better-livebox/actions/workflows/ci.yaml/badge.svg)](https://github.com/zedensix/better-livebox/actions/workflows/ci.yaml)
[![Docker Hub](https://img.shields.io/docker/v/zedensix/better-livebox?sort=semver&label=docker)](https://hub.docker.com/r/zedensix/better-livebox)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

[Docs](https://zedensix.com/better-livebox/docs) ·
[Getting started](docs/getting-started.md) · [Showcase](docs/showcase.md) ·
[Contributing](CONTRIBUTING.md)

[![The Wi-Fi map on a desktop, the diagnostics on a phone](docs/images/banner.webp)](docs/showcase.md)

**[See every screen →](docs/showcase.md)**, light and dark.

> An independent project, not affiliated with Orange. In English and French,
> following your browser. It is developed against a Livebox W7; other models may
> answer differently.

## Features

### Your network at a glance

- **[Devices](docs/managing-the-livebox.md#devices)**: everything connected,
  searchable, with its signal and history, plus a Wi-Fi map sorted by signal
- **[Block a device](docs/managing-the-livebox.md#block-a-device)**: cut its
  internet access in one click, give it back in another
- **[Diagnostics](docs/diagnostics.md)**: eleven checks from the Orange link to
  the router's memory, each with advice when something is wrong
- **Speed test**: between your browser and the machine running Better Livebox

### The settings that matter

- **[Wi-Fi](docs/managing-the-livebox.md#wi-fi)**: name, password and channel
  per band, WPS, and a guest network that can turn itself off
- **[Port forwarding](docs/managing-the-livebox.md#port-forwarding)**: add, edit
  and delete rules, UPnP and DMZ
- **[DHCP](docs/managing-the-livebox.md#dhcp)**: address range, lease time and
  fixed addresses
- **[Firewall](docs/managing-the-livebox.md#firewall)**: IPv4 and IPv6 levels,
  answer to ping

### Open to everything else

- **[MCP server](docs/mcp.md)**: ask your AI assistant why the Wi-Fi is slow, or
  to open a port
- **[REST API](docs/api.md)**: the same operations, documented with OpenAPI,
  behind scoped OAuth tokens

### Signing in, your way

- **[Password, passkeys, email links and codes, or any OpenID Connect provider](docs/authentication.md)**,
  each one switchable
- Secrets are encrypted at rest, and Wi-Fi passwords are never shown back

## Run it

Create a `compose.yaml`:

```yaml
services:
  app:
    image: zedensix/better-livebox:latest
    restart: unless-stopped
    ports:
      - 3000:3000
    environment:
      AUTH_SECRET: paste-your-secret-here
      ORIGIN: http://192.168.1.20:3000
    volumes:
      - data:/data

volumes:
  data:
```

```bash
docker compose up -d
docker compose logs app
```

`AUTH_SECRET` comes from `openssl rand -base64 32`, and `ORIGIN` is the address
you will open, with your machine's own IP. The log prints a 6-digit setup code:
enter it, create your account, and give the Livebox's admin
password. [Getting started](docs/getting-started.md) goes through it step by
step, and [Deployment](docs/deployment.md) covers HTTPS, backups and running
without Docker.

## How it's built

[SvelteKit](https://svelte.dev/docs/kit) and Svelte 5, compiled by
[Bun](https://bun.sh) into a single executable, with SQLite through
[Drizzle](https://orm.drizzle.team), [Better Auth](https://better-auth.com) and
[@zedensix/ui](https://www.npmjs.com/package/@zedensix/ui).

## Contributing

You don't need a Livebox to work on it: the repo comes with a fake one. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
