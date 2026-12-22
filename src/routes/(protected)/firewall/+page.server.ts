import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals }) => {
	const [ipv4Level, ipv6Level, ping] = await Promise.all([
		locals.api.getFirewallLevel(),
		locals.api.getFirewallIPv6Level(),
		locals.api.getRespondToPing(),
	]);
	return { ipv4Level, ipv6Level, ping };
};

export const actions = {
	save: ({ locals, request }) =>
		runOperation(locals, "set_firewall", request, {
			booleans: ["respondToPingIPv4", "respondToPingIPv6"],
		}),
};
