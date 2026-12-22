import { parseScopes } from "#lib/oauth.ts";
import {
	clientCredentials,
	exchangeCode,
	refreshGrant,
} from "#lib/server/oauth/store.ts";

const CORS = {
	"access-control-allow-origin": "*",
	"access-control-allow-headers": "content-type, authorization",
	"access-control-allow-methods": "POST, OPTIONS",
};

const answer = (body: object, status = 200) =>
	Response.json(body, {
		status,
		headers: { ...CORS, "cache-control": "no-store" },
	});

const refused = (error: string, description: string, status = 400) =>
	answer({ error, error_description: description }, status);

function basicCredentials(request: Request): [string, string] | null {
	const header = request.headers.get("authorization") ?? "";
	if (!/^Basic\s+/i.test(header)) return null;
	const decoded = atob(header.replace(/^Basic\s+/i, ""));
	const split = decoded.indexOf(":");
	if (split < 0) return null;
	return [
		decodeURIComponent(decoded.slice(0, split)),
		decodeURIComponent(decoded.slice(split + 1)),
	];
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });

export const POST = async ({ request }) => {
	let form: FormData;
	try {
		form = await request.formData();
	} catch {
		return refused("invalid_request", "Expected a form body.");
	}
	const field = (key: string) => String(form.get(key) ?? "");
	const grantType = field("grant_type");

	if (grantType === "client_credentials") {
		let credentials: [string, string] | null;
		try {
			credentials = basicCredentials(request);
		} catch {
			return refused("invalid_client", "Malformed Basic credentials.", 401);
		}
		const [clientId, clientSecret] = credentials ?? [
			field("client_id"),
			field("client_secret"),
		];
		const tokens = clientCredentials(
			clientId,
			clientSecret,
			parseScopes(field("scope")),
		);
		return tokens
			? answer(tokens)
			: refused(
					"invalid_client",
					"Unknown client, wrong secret, or none of the asked scopes is allowed.",
					401,
				);
	}
	if (grantType === "authorization_code") {
		const tokens = await exchangeCode({
			code: field("code"),
			verifier: field("code_verifier"),
			clientId: field("client_id"),
			redirectUri: field("redirect_uri"),
		});
		return tokens
			? answer(tokens)
			: refused(
					"invalid_grant",
					"The code is unknown, used, expired or does not match.",
				);
	}
	if (grantType === "refresh_token") {
		const tokens = refreshGrant(field("refresh_token"), field("client_id"));
		return tokens
			? answer(tokens)
			: refused(
					"invalid_grant",
					"The refresh token is unknown, revoked or expired.",
				);
	}
	return refused(
		"unsupported_grant_type",
		"Use client_credentials, authorization_code or refresh_token.",
	);
};
