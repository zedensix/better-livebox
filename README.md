# Better Livebox

A modern web UI for managing your Orange Livebox router — built as a self-hosted alternative to the stock firmware interface. The interface is in French.

This is an independent project, not affiliated with Orange.

> [!WARNING]
> Some router changes haven't been tried on a real Livebox yet: port forwarding, UPnP, DMZ, the DHCP range, static leases, the firewall level, the ping answer, Wi-Fi settings, device blocking and the restart. Single sign-on and sign-in by email haven't been tested against a real provider or SMTP server either. Check the result on the router after using them.

## Features

- **Dashboard**: active device count, WiFi status, RAM usage, LAN address at a glance
- **Devices**: full device list with last-connection sort, SSID mapping, per-device detail, internet access blocking, and a network map view
- **WiFi**: enable/disable, name, password and channel per band, guest network with a timer, WPS pairing, auto channel selection
- **Internet**: link type, connection state, public IPv4/IPv6, delegated prefix, gateways and DNS servers
- **Port forwarding**: add, edit and delete NAT rules, turn UPnP on or off, set or remove the DMZ host
- **DHCP**: server on or off, address range and lease time, static leases (IP reservations)
- **Firewall**: IPv4/IPv6 protection level and ping answer
- **Diagnostics**: checks the internet link, DNS, latency, Wi-Fi, DHCP, exposure and router health, with advice
- **Restart**: from the Livebox settings page
- **Speed test**: in-browser connection speed test
- **REST API + OpenAPI**: documented endpoints at `/api/docs`, spec at `/api/openapi.json`
- **MCP server**: `/mcp`, for Claude and other AI apps
- **Installable**: a PWA with a phone layout (bottom tab bar) and dark mode

## Stack

- [SvelteKit](https://svelte.dev/docs/kit) 3 + Svelte 5 (runes)
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Bun](https://bun.sh/) — runtime and package manager
- [Biome](https://biomejs.dev/) — linting and formatting
- [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) — typed Livebox API client
- [@zedensix/ui](https://www.npmjs.com/package/@zedensix/ui) — components, theme and charts

## Getting Started

```bash
bun install
bun run dev
```

Set `AUTH_SECRET` (`openssl rand -base64 32`) in `.env`, then open [http://localhost:5173](http://localhost:5173). A fresh instance asks for the 6-digit setup code printed in the server log, then creates the admin account and asks for the Livebox admin password, which it checks against the router and stores encrypted.

The Livebox address defaults to `http://192.168.1.1` and can be changed during setup or on the Livebox settings page.

## Docker

```bash
echo "AUTH_SECRET=$(openssl rand -base64 32)" > .env
docker compose up -d --build
docker compose logs app
```

Open `http://<your host>:3000` and enter the setup code from the logs. On plain HTTP, also set `ORIGIN` in `.env` to that URL. `PORT` changes the published port, and the data lives in the `data` volume.

## Production without Docker

```bash
bun run build
bun run start
```

The app uses [@sveltejs/adapter-bun](https://svelte.dev/docs/kit/adapter-bun), which compiles it into a single standalone executable (`build/server`). Deploy it on any machine on your LAN (a Raspberry Pi works well). Set `BODY_SIZE_LIMIT=2M`: the speed test uploads 1 MB at a time, above the server's 512 KB default.

## Environment Variables

| Variable         | Default                      | Description                                                                                                                                                                         |
| ---------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_SECRET`    | —                            | Required. Signs sessions and encrypts the stored secrets (Livebox password, SMTP password, SSO client secrets). At least 32 characters; changing it makes those secrets unreadable. |
| `ORIGIN`         | —                            | The public URL, like `https://livebox.example.com`. Needed on plain HTTP without a proxy, where the server would otherwise assume https (SSO redirects, passkeys).                  |
| `ADMIN_PASSWORD` | —                            | Livebox admin password. Overrides the one entered during setup.                                                                                                                     |
| `LIVEBOX_URL`    | `http://192.168.1.1`         | Livebox address. Overrides the one entered during setup.                                                                                                                            |
| `DATA_PATH`      | `data/better-livebox.sqlite` | SQLite file holding the account, settings, OAuth applications and grants. The Docker image keeps it in the `/data` volume.                                                          |

## Signing in

There is one account, the admin, created at setup. The **Sign-in** settings page chooses how it signs in:

- email and password, and passkeys (added from the Account page);
- a link or a 6-digit code by email, once an SMTP server is set on the Email page;
- any OpenID Connect provider (Pangolin, Authentik, Keycloak, Google…), added by its discovery URL. It signs into the account with the same email and never creates one.

A method can't be turned off while it's the last way you can still sign in.

## API and MCP

Both act on the router with the Livebox password stored at setup (or `ADMIN_PASSWORD`).

### REST API

Create an application on the **Applications** page: you get a client id and a client secret (shown once) with read and/or write access. Exchange them for a one-hour access token with the OAuth 2 `client_credentials` grant, sending them with HTTP Basic or in the form body:

```bash
curl -u "$CLIENT_ID:$CLIENT_SECRET" -d grant_type=client_credentials http://livebox.local:3000/oauth/token
curl -H "Authorization: Bearer $TOKEN" http://livebox.local:3000/api/v1/devices
```

Every endpoint is documented at `/api/docs`, from the OpenAPI 3.1 spec at `/api/openapi.json`. Deleting an application revokes its tokens.

### MCP

Add `https://<your host>/mcp` as a custom connector in Claude (or any MCP client). The client signs in with OAuth (authorization code + PKCE, identified by its client metadata document), and you approve it on a consent page. AI clients only accept MCP servers over HTTPS, so put the app behind a TLS proxy for this. Connected assistants are listed on the **Applications** page, where you can revoke them.

The tools are the same operations as the REST API. Restarting is available to applications with write access and marked destructive, so clients can ask first; factory reset is deliberately not exposed. Wi-Fi passwords can be set but are never returned.

## Development

```bash
bun run check        # type-check
bun run lint         # Biome check
bun run lint:fix     # Biome fix + format
```

Livebox calls go through a shared in-process cache (30 s / 1 min / 5 min TTL tiers), so most page loads are served without hitting the router.

## License

[MIT](LICENSE)
