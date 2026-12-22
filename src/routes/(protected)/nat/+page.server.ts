import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals }) => {
	const [rules, dmz, devices, upnp] = await Promise.all([
		locals.api.getPortForwarding(),
		locals.api.getDMZ(),
		locals.api.listDevices(),
		locals.api.getUpnp(),
	]);
	return {
		rules: Object.values(rules),
		upnp: upnp.Enable,
		dmz: Object.values(dmz)[0] ?? null,
		devices: devices
			.filter((device) => device.IPAddress)
			.map((device) => ({ name: device.Name, ip: device.IPAddress })),
	};
};

export const actions = {
	add: ({ locals, request }) =>
		runOperation(locals, "add_port_forwarding", request, {
			booleans: ["enabled"],
		}),
	edit: ({ locals, request, url }) =>
		runOperation(locals, "update_port_forwarding", request, {
			booleans: ["enabled"],
			values: { id: url.searchParams.get("id") },
		}),
	upnp: ({ locals, request }) =>
		runOperation(locals, "set_upnp", request, { booleans: ["enabled"] }),
	delete: ({ locals, request }) =>
		runOperation(locals, "delete_port_forwarding", request),
	setDmz: ({ locals, request }) => runOperation(locals, "set_dmz", request),
	deleteDmz: ({ locals, request }) =>
		runOperation(locals, "delete_dmz", request),
};
