import { fail, redirect } from "@sveltejs/kit";
import {
	declaresRedirect,
	MCP_PATH,
	parseScopes,
	readAuthorize,
	redirectWith,
	SCOPES,
} from "#lib/oauth.ts";
import * as m from "#lib/paraglide/messages.js";
import { signedInUser } from "#lib/server/auth/guard.ts";
import { createCode, fetchClient } from "#lib/server/oauth/store.ts";

const checked = async (params: URLSearchParams, origin: string) => {
	const request = readAuthorize(params, `${origin}${MCP_PATH}`);
	if (typeof request === "string") return request;
	const client = await fetchClient(request.clientId);
	if (typeof client === "string") return client;
	if (!declaresRedirect(client.redirectUris, request.redirectUri)) {
		return m.the_application_doesnt_declare_this_redirect_address();
	}
	const asked = parseScopes(params.get("scope"));
	return { request, client, scopes: asked.length ? asked : [...SCOPES] };
};

export const load = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(
			303,
			`/auth/sign-in?redirectTo=${encodeURIComponent(url.pathname + url.search)}`,
		);
	}
	const found = await checked(url.searchParams, url.origin);
	if (typeof found === "string")
		return { problem: found, client: null, scopes: [] };
	return {
		problem: "",
		client: {
			name: found.client.name,
			logo: found.client.logo,
			site: found.client.site,
			host: new URL(found.client.clientId).host,
		},
		scopes: found.scopes,
	};
};

export const actions = {
	approve: async ({ locals, url }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const found = await checked(url.searchParams, url.origin);
		if (typeof found === "string") return fail(400, { error: found });
		const code = createCode({
			client: found.client,
			redirectUri: found.request.redirectUri,
			challenge: found.request.challenge,
			scopes: found.scopes,
		});
		throw redirect(
			303,
			redirectWith(found.request.redirectUri, {
				code,
				state: found.request.state,
				iss: url.origin,
			}),
			{ external: true },
		);
	},
	deny: async ({ locals, url }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const found = await checked(url.searchParams, url.origin);
		if (typeof found === "string") return fail(400, { error: found });
		throw redirect(
			303,
			redirectWith(found.request.redirectUri, {
				error: "access_denied",
				state: found.request.state,
				iss: url.origin,
			}),
			{ external: true },
		);
	},
};
