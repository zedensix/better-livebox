import { fail } from "@sveltejs/kit";
import { parseScopes } from "#lib/oauth.ts";
import { signedInUser } from "#lib/server/auth/guard.ts";
import {
	createApp,
	deleteApp,
	listApps,
	listConnectedClients,
	revokeClient,
} from "#lib/server/oauth/store.ts";
import { serviceAvailable } from "#lib/server/service-client.ts";

export const load = () => ({
	apps: listApps(),
	clients: listConnectedClients(),
	serviceAvailable: serviceAvailable(),
});

export const actions = {
	create: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const form = await request.formData();
		const name = String(form.get("name") ?? "").trim();
		const scopes = parseScopes(form.getAll("scopes").map(String).join(" "));
		const errors: Record<string, string[]> = {};
		if (!name || name.length > 64)
			errors.name = ["Donnez-lui un nom (64 caractères au plus)."];
		if (scopes.length === 0) errors.scopes = ["Choisissez au moins un accès."];
		if (Object.keys(errors).length) return fail(400, { errors });
		const { app, clientSecret } = createApp(name, scopes);
		return {
			created: { name: app.name, clientId: app.clientId, clientSecret },
		};
	},
	deleteApp: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const id = String((await request.formData()).get("id") ?? "");
		deleteApp(id);
		return { deleted: true };
	},
	revokeClient: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const clientId = String((await request.formData()).get("clientId") ?? "");
		revokeClient(clientId);
		return { revoked: true };
	},
};
