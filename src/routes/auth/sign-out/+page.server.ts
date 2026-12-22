import { redirect } from "@sveltejs/kit";
import { getAuth } from "#lib/server/auth/auth.ts";

export const actions = {
	default: async ({ request }) => {
		await getAuth().api.signOut({ headers: request.headers });
		throw redirect(303, "/auth/sign-in");
	},
};
