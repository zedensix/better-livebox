import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals }) => {
	const [wifi, guest, networks, guestNetworks] = await Promise.all([
		locals.api.getWifiStatus(),
		locals.api.getGuestWifiStatus(),
		locals.api.getWifiNetworks(),
		locals.api.getWifiNetworks("guest"),
	]);
	return { wifi, guest, networks, guestNetworks };
};

export const actions = {
	toggle: ({ locals, request }) =>
		runOperation(locals, "set_wifi", request, { booleans: ["enabled"] }),
	network: ({ locals, request, url }) =>
		runOperation(locals, "set_wifi_network", request, {
			values: { id: url.searchParams.get("id") ?? undefined },
		}),
	guest: ({ locals, request }) =>
		runOperation(locals, "set_guest_wifi", request, { booleans: ["enabled"] }),
	wps: ({ locals, request }) =>
		runOperation(locals, "start_wps_pairing", request),
	channels: ({ locals, request }) =>
		runOperation(locals, "optimize_wifi_channels", request),
};
