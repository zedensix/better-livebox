import { openApiSpec } from "#lib/server/openapi.ts";

export const GET = () =>
	Response.json(openApiSpec(), {
		headers: { "access-control-allow-origin": "*" },
	});
