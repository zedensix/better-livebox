import { SCOPES } from "#lib/oauth.ts";
import { checkAccess, type Grant } from "./store.ts";

export function bearerGrant(request: Request): Grant | null {
	const header = request.headers.get("authorization") ?? "";
	return /^Bearer\s+\S+$/i.test(header)
		? checkAccess(header.slice(6).trim())
		: null;
}

export const unauthorized = (origin: string, resourcePath: string) =>
	Response.json(
		{ error: "invalid_token" },
		{
			status: 401,
			headers: {
				"www-authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource${resourcePath}", scope="${SCOPES.join(" ")}"`,
			},
		},
	);
