import { authorizationServer } from "#lib/oauth.ts";

export const GET = ({ url }) =>
	Response.json(authorizationServer(url.origin), {
		headers: { "access-control-allow-origin": "*" },
	});
