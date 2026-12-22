import { API_PATH, MCP_PATH, protectedResource } from "#lib/oauth.ts";

export const GET = ({ url, params }) =>
	Response.json(
		protectedResource(
			url.origin,
			`/${params.rest}` === API_PATH ? API_PATH : MCP_PATH,
		),
		{ headers: { "access-control-allow-origin": "*" } },
	);
