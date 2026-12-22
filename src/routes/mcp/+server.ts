import { MCP_PATH } from "#lib/oauth.ts";
import { answerMcp } from "#lib/server/mcp.ts";
import { bearerGrant, unauthorized } from "#lib/server/oauth/bearer.ts";

export const POST = ({ request, url }) => {
	const grant = bearerGrant(request);
	return grant ? answerMcp(request, grant) : unauthorized(url.origin, MCP_PATH);
};

export const GET = ({ request, url }) =>
	bearerGrant(request)
		? new Response(null, { status: 405, headers: { allow: "POST" } })
		: unauthorized(url.origin, MCP_PATH);

export const DELETE = GET;
