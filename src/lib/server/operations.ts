import { z } from "zod";
import {
	GENERIC_DEVICE_TYPES,
	guessDeviceType,
} from "#lib/constants/device-types.ts";
import type { Scope } from "#lib/oauth.ts";
import type { LiveboxClient } from "#lib/server/api/index.ts";

// One list of operations feeds the REST API (/api/v1), its OpenAPI spec and the MCP tools.

export type Operation = {
	name: string;
	method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	path: string;
	summary: string;
	description: string;
	scope: Scope;
	destructive?: boolean;
	input: z.ZodObject;
	run: (client: LiveboxClient, input: never) => Promise<unknown>;
};

const mac = z
	.string()
	.regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/)
	.describe("MAC address, like AA:BB:CC:DD:EE:FF");
const ipv4 = z.ipv4().describe("IPv4 address on the LAN");
const port = z
	.string()
	.regex(/^\d{1,5}(-\d{1,5})?$/)
	.describe("A port, or a range like 8000-8010");
const level = z.enum(["Low", "Medium", "High", "Custom"]);

function op<Input extends z.ZodObject>(
	definition: Omit<Operation, "input" | "run"> & {
		input: Input;
		run: (client: LiveboxClient, input: z.infer<Input>) => Promise<unknown>;
	},
): Operation {
	return definition as Operation;
}

const findRule = async (client: LiveboxClient, id: string) => {
	const rule = (await client.getPortForwarding())[id];
	if (!rule) throw new OperationError(404, `No port forwarding rule ${id}.`);
	return rule;
};

export class OperationError extends Error {
	constructor(
		readonly status: number,
		message: string,
	) {
		super(message);
	}
}

export const operations: Operation[] = [
	op({
		name: "get_overview",
		method: "GET",
		path: "/overview",
		summary: "Router overview",
		description:
			"Model, firmware, uptime, memory, internet link state and Wi-Fi state of the Livebox.",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => {
			const [device, memory, wan, wifi] = await Promise.all([
				client.getDeviceInfo(),
				client.getMemoryStatus(),
				client.getWanDetails(),
				client.getWifiStatus(),
			]);
			return {
				model: device.ProductClass,
				firmware: device.SoftwareVersion,
				uptimeSeconds: device.UpTime,
				status: device.DeviceStatus,
				memory,
				wan: { state: wan.WanState, link: wan.LinkType, ipv4: wan.IPAddress },
				wifi,
			};
		},
	}),
	op({
		name: "list_devices",
		method: "GET",
		path: "/devices",
		summary: "List devices",
		description:
			"Every device the Livebox knows, most recently connected first, with its name, type, IP, MAC, interface and whether it is active.",
		scope: "livebox:read",
		input: z.object({
			active: z
				.enum(["true", "false"])
				.optional()
				.describe("Only devices currently connected (true) or not (false)"),
		}),
		run: async (client, { active }) => {
			const devices = await client.listDevices();
			return devices
				.filter((device) =>
					active === undefined ? true : String(device.Active) === active,
				)
				.map((device) => ({
					mac: device.PhysAddress,
					name: device.Name,
					type: device.DeviceType,
					ipv4: device.IPAddress,
					interface: device.InterfaceName,
					active: device.Active,
					lastConnection: device.LastConnection,
				}));
		},
	}),
	op({
		name: "get_device",
		method: "GET",
		path: "/devices/{mac}",
		summary: "Get a device",
		description: "Everything the Livebox knows about one device.",
		scope: "livebox:read",
		input: z.object({ mac }),
		run: (client, { mac }) => client.getDevice(mac),
	}),
	op({
		name: "update_device",
		method: "PATCH",
		path: "/devices/{mac}",
		summary: "Rename a device or change its type",
		description: "Sets the name and/or type the Livebox shows for a device.",
		scope: "livebox:write",
		input: z.object({
			mac,
			name: z.string().min(1).max(64).optional(),
			type: z
				.string()
				.min(1)
				.max(64)
				.optional()
				.describe("Device type, like Computer, Phone, TV"),
		}),
		run: (client, { mac, name, type }) =>
			client.updateDevice(mac, { deviceName: name, deviceType: type }),
	}),
	op({
		name: "categorize_devices",
		method: "POST",
		path: "/devices/categorize",
		summary: "Guess the type of every device",
		description:
			"Gives a type to each device whose type is empty or generic (Computer, Mobile, Phone, Other) when its name or model gives it away, like MacBook for Laptop or SM-R860 for Smart Watch. Types someone picked are left alone. Returns the devices it changed.",
		scope: "livebox:write",
		input: z.object({}),
		run: async (client) => {
			const changes = (await client.listDevices()).flatMap((device) => {
				const type = guessDeviceType(device);
				return type &&
					type !== device.DeviceType &&
					GENERIC_DEVICE_TYPES.has(device.DeviceType ?? "")
					? [
							{
								mac: device.Key,
								name: device.Name,
								from: device.DeviceType,
								to: type,
							},
						]
					: [];
			});
			for (const change of changes) {
				await client.updateDevice(change.mac, { deviceType: change.to });
			}
			return changes;
		},
	}),
	op({
		name: "get_wifi",
		method: "GET",
		path: "/wifi",
		summary: "Wi-Fi state",
		description: "Whether the main and guest Wi-Fi networks are enabled.",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => {
			const [wifi, guest] = await Promise.all([
				client.getWifiStatus(),
				client.getGuestWifiStatus(),
			]);
			return { wifi, guest };
		},
	}),
	op({
		name: "set_wifi",
		method: "PUT",
		path: "/wifi",
		summary: "Turn the Wi-Fi on or off",
		description:
			"Turns the main Wi-Fi on or off. Turning it off disconnects every wireless device, including possibly the caller.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({ enabled: z.boolean() }),
		run: (client, { enabled }) => client.setWifiEnabled(enabled),
	}),
	op({
		name: "set_guest_wifi",
		method: "PUT",
		path: "/wifi/guest",
		summary: "Turn the guest Wi-Fi on or off",
		description: "Turns the guest Wi-Fi network on or off.",
		scope: "livebox:write",
		input: z.object({ enabled: z.boolean() }),
		run: (client, { enabled }) => client.setGuestWifiEnabled(enabled),
	}),
	op({
		name: "get_wan",
		method: "GET",
		path: "/wan",
		summary: "Internet connection",
		description:
			"Link type and state, public IPv4 and IPv6 addresses, delegated prefix, gateways and DNS servers.",
		scope: "livebox:read",
		input: z.object({}),
		run: (client) => client.getWanDetails(),
	}),
	op({
		name: "list_port_forwarding",
		method: "GET",
		path: "/nat/rules",
		summary: "List port forwarding rules",
		description:
			"Every NAT port forwarding rule, keyed by id, with its protocol (6 TCP, 17 UDP), ports and destination.",
		scope: "livebox:read",
		input: z.object({}),
		run: (client) => client.getPortForwarding(),
	}),
	op({
		name: "add_port_forwarding",
		method: "POST",
		path: "/nat/rules",
		summary: "Add a port forwarding rule",
		description:
			"Forwards an external port to a LAN device. The description becomes the rule's id; reusing one replaces that rule.",
		scope: "livebox:write",
		input: z.object({
			description: z
				.string()
				.min(1)
				.max(64)
				.regex(/^[\w .-]+$/),
			protocol: z.enum(["tcp", "udp", "both"]),
			externalPort: port,
			internalPort: port,
			destinationIPAddress: ipv4,
			sourcePrefix: z
				.string()
				.optional()
				.describe("Only allow this source IP or prefix; empty for any"),
			enabled: z.boolean().default(true),
		}),
		run: async (client, rule) => ({ id: await client.setPortForwarding(rule) }),
	}),
	op({
		name: "delete_port_forwarding",
		method: "DELETE",
		path: "/nat/rules/{id}",
		summary: "Delete a port forwarding rule",
		description: "Removes a NAT port forwarding rule by its id.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({ id: z.string().min(1) }),
		run: async (client, { id }) => {
			const rule = await findRule(client, id);
			return client.deletePortForwarding(id, rule.DestinationIPAddress);
		},
	}),
	op({
		name: "get_dmz",
		method: "GET",
		path: "/nat/dmz",
		summary: "DMZ host",
		description: "The DMZ host, if one is set (an empty object otherwise).",
		scope: "livebox:read",
		input: z.object({}),
		run: (client) => client.getDMZ(),
	}),
	op({
		name: "set_dmz",
		method: "PUT",
		path: "/nat/dmz",
		summary: "Set the DMZ host",
		description:
			"Sends every unsolicited inbound connection to one LAN device. That device is fully exposed to the internet.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({ destinationIPAddress: ipv4 }),
		run: (client, { destinationIPAddress }) =>
			client.setDMZ(destinationIPAddress),
	}),
	op({
		name: "delete_dmz",
		method: "DELETE",
		path: "/nat/dmz",
		summary: "Remove the DMZ host",
		description: "Turns the DMZ off.",
		scope: "livebox:write",
		input: z.object({}),
		run: (client) => client.deleteDMZ(),
	}),
	op({
		name: "get_dhcp",
		method: "GET",
		path: "/dhcp",
		summary: "DHCP configuration",
		description:
			"LAN address, DHCP range, lease time, static leases and the current leases.",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => {
			const [lan, staticLeases] = await Promise.all([
				client.getLANConfig(),
				client.getStaticLeases(),
			]);
			return { lan, staticLeases };
		},
	}),
	op({
		name: "add_static_lease",
		method: "POST",
		path: "/dhcp/static-leases",
		summary: "Reserve an IP for a device",
		description:
			"Makes the DHCP server always hand the same IPv4 address to a MAC address.",
		scope: "livebox:write",
		input: z.object({ mac, ipAddress: ipv4 }),
		run: (client, { mac, ipAddress }) => client.addStaticLease(mac, ipAddress),
	}),
	op({
		name: "delete_static_lease",
		method: "DELETE",
		path: "/dhcp/static-leases/{mac}",
		summary: "Remove an IP reservation",
		description: "Deletes the static DHCP lease of a MAC address.",
		scope: "livebox:write",
		input: z.object({ mac }),
		run: (client, { mac }) => client.deleteStaticLease(mac),
	}),
	op({
		name: "get_firewall",
		method: "GET",
		path: "/firewall",
		summary: "Firewall settings",
		description:
			"IPv4 and IPv6 firewall levels and whether the Livebox answers ping from the internet.",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => {
			const [ipv4Level, ipv6Level, ping] = await Promise.all([
				client.getFirewallLevel(),
				client.getFirewallIPv6Level(),
				client.getRespondToPing(),
			]);
			return { ipv4Level, ipv6Level, respondToPing: ping };
		},
	}),
	op({
		name: "set_firewall",
		method: "PUT",
		path: "/firewall",
		summary: "Change firewall settings",
		description:
			"Sets the IPv4 and/or IPv6 firewall level and/or the ping answer. Fields left out stay as they are.",
		scope: "livebox:write",
		input: z.object({
			ipv4Level: level.optional(),
			ipv6Level: level.optional(),
			respondToPingIPv4: z.boolean().optional(),
			respondToPingIPv6: z.boolean().optional(),
		}),
		run: async (client, input) => {
			if (input.ipv4Level) await client.setFirewallLevel(input.ipv4Level);
			if (input.ipv6Level) await client.setFirewallLevel(input.ipv6Level, true);
			if (
				input.respondToPingIPv4 !== undefined ||
				input.respondToPingIPv6 !== undefined
			) {
				const ping = await client.getRespondToPing();
				await client.setRespondToPing({
					enableIPv4: input.respondToPingIPv4 ?? ping.enableIPv4,
					enableIPv6: input.respondToPingIPv6 ?? ping.enableIPv6,
				});
			}
			return { success: true };
		},
	}),
	op({
		name: "get_diagnostics",
		method: "GET",
		path: "/diagnostics",
		summary: "Diagnostics state",
		description: "The state and results of the Livebox's last autodiagnostic.",
		scope: "livebox:read",
		input: z.object({}),
		run: (client) => client.getDiagnosticInfo(),
	}),
];

const pattern = (path: string) =>
	new RegExp(`^${path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`);

export function matchOperation(
	method: string,
	path: string,
): { operation: Operation; params: Record<string, string> } | null {
	for (const operation of operations) {
		if (operation.method !== method) continue;
		const match = pattern(operation.path).exec(path);
		if (match) {
			const params = Object.fromEntries(
				Object.entries(match.groups ?? {}).map(([key, value]) => [
					key,
					decodeURIComponent(value),
				]),
			);
			return { operation, params };
		}
	}
	return null;
}

export const pathParams = (path: string) =>
	[...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string);
