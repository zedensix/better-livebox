FROM docker.io/oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock* ./

RUN bun install --frozen-lockfile --ignore-scripts

COPY . .

RUN bun run build

# No Bun, no node_modules: @sveltejs/adapter-bun compiles the app (Bun
# runtime embedded) into the single self-contained /app/build/server binary.
FROM docker.io/library/debian:bookworm-slim AS runner

RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates wget \
	&& rm -rf /var/lib/apt/lists/* \
	&& useradd --system --create-home --uid 10001 app \
	&& mkdir -p /data \
	&& chown app:app /data

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder --chown=app:app /app/build ./build
# Read from the working directory at boot: the server applies pending migrations itself.
COPY --from=builder --chown=app:app /app/drizzle ./drizzle

USER 10001

# OAuth applications and grants for the API and the MCP server.
VOLUME /data
ENV DATA_PATH=/data/better-livebox.sqlite

EXPOSE 3000

ARG APP_VERSION=""
ENV APP_VERSION=$APP_VERSION
ENV HOST=0.0.0.0
ENV BODY_SIZE_LIMIT=2M
ENV PORT=3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
	CMD ["sh", "-c", "wget -qO- \"http://127.0.0.1:${PORT}/healthz\" >/dev/null || exit 1"]

CMD ["./build/server"]
