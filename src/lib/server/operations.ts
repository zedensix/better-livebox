import { z } from "zod";
import {
	GENERIC_DEVICE_TYPES,
	guessDeviceType,
} from "#lib/constants/device-types.ts";
import { protocolOf } from "#lib/nat.ts";
import type { Scope } from "#lib/oauth.ts";
import type { LiveboxClient } from "#lib/server/api/index.ts";
import type { PortForwardingRule } from "#lib/server/api/types.ts";
import { runDiagnostics } from "#lib/server/diagnostics.ts";
import { ipv4ToNumber } from "#lib/utils.ts";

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
const ssid = z
	.string()
	.min(1)
	.refine((value) => Buffer.byteLength(value) <= 32, "32 octets au plus.")
	.describe("Network name, 32 bytes at most");
const wifiPassword = z
	.string()
	.regex(/^[\x20-\x7e]{8,63}$/, "De 8 à 63 caractères sans accent.")
	.describe("8 to 63 plain ASCII characters");
const ruleName = /^[\w .-]+$/;
const ruleFields = {
	protocol: z.enum(["tcp", "udp", "both"]),
	externalPort: port,
	internalPort: port,
	destinationIPAddress: ipv4,
	sourcePrefix: z
		.string()
		.optional()
		.describe("Only allow this source IP or prefix; empty for any"),
};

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

const toRuleInput = (rule: PortForwardingRule) => ({
	description: rule.Description,
	protocol: protocolOf(rule.Protocol),
	externalPort: rule.ExternalPort,
	internalPort: rule.InternalPort,
	destinationIPAddress: rule.DestinationIPAddress,
	sourcePrefix: rule.SourcePrefix,
	enabled: rule.Enable,
});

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
		description:
			"Everything the Livebox knows about one device, and whether its internet access is blocked.",
		scope: "livebox:read",
		input: z.object({ mac }),
		run: async (client, { mac }) => {
			const [device, blocked] = await Promise.all([
				client.getDevice(mac),
				client.isDeviceBlocked(mac.toUpperCase()),
			]);
			return { ...device, blocked };
		},
	}),
	op({
		name: "set_device_access",
		method: "PUT",
		path: "/devices/{mac}/access",
		summary: "Block or allow a device",
		description:
			"Cuts a device's internet access (allowed: false) or gives it back (allowed: true). Blocking the device the caller runs on cuts the caller off.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({ mac, allowed: z.boolean() }),
		run: (client, { mac, allowed }) =>
			client.setDeviceNetworkAccess(mac.toUpperCase(), allowed),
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
		description:
			"Whether the main and guest Wi-Fi are enabled, and each network's id, band, name, security and channel. Passwords are never returned.",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => {
			const [wifi, guest, networks, guestNetworks] = await Promise.all([
				client.getWifiStatus(),
				client.getGuestWifiStatus(),
				client.getWifiNetworks(),
				client.getWifiNetworks("guest"),
			]);
			return { wifi, guest, networks, guestNetworks };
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
		summary: "Change the guest Wi-Fi",
		description:
			"Turns the guest Wi-Fi on or off, and can set how long it stays on, its name and its password. Fields left out stay as they are.",
		scope: "livebox:write",
		input: z.object({
			enabled: z.boolean().optional(),
			hours: z.coerce
				.number()
				.int()
				.min(0)
				.max(168)
				.optional()
				.describe("Turn off by itself after this many hours; 0 for never"),
			ssid: ssid.optional(),
			password: wifiPassword.optional(),
		}),
		run: async (client, { enabled, hours, ssid, password }) => {
			if (ssid || password) {
				await client.setWifiNetworks(await client.getWifiNetworks("guest"), {
					ssid,
					password,
				});
			}
			if (enabled !== undefined) await client.setGuestWifiEnabled(enabled);
			if (hours !== undefined && enabled !== false) {
				await client.setGuestWifiTimer(hours);
			}
		},
	}),
	op({
		name: "set_wifi_network",
		method: "PATCH",
		path: "/wifi/network",
		summary: "Change the Wi-Fi name, password or channel",
		description:
			"Changes the main Wi-Fi. Without an id, the name and password apply to every band. A new name or password disconnects every wireless device until it joins again, including possibly the caller: confirm with the user first.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({
			id: z
				.string()
				.optional()
				.describe("One band's network id from get_wifi; needed for channel"),
			ssid: ssid.optional(),
			password: wifiPassword.optional(),
			channel: z
				.string()
				.regex(/^(auto|\d{1,3})$/)
				.optional()
				.describe("auto, or one of the network's possibleChannels"),
		}),
		run: async (client, { id, ssid, password, channel }) => {
			const networks = await client.getWifiNetworks();
			const targets = id
				? networks.filter((network) => network.id === id)
				: networks;
			if (!targets.length) {
				throw new OperationError(404, `No Wi-Fi network ${id ?? ""}.`);
			}
			if (!ssid && !password && !channel) {
				throw new OperationError(400, "Nothing to change.");
			}
			if (channel && !id) {
				throw new OperationError(400, "A channel needs a network id.");
			}
			const possible = targets[0]?.possibleChannels ?? [];
			if (
				channel &&
				channel !== "auto" &&
				possible.length &&
				!possible.includes(Number(channel))
			) {
				throw new OperationError(
					400,
					`Le canal ${channel} n'est pas possible ici : ${possible.join(", ")}.`,
				);
			}
			const sameName = (names: string[]) => new Set(names).size === 1;
			const before = sameName(networks.map((network) => network.ssid));
			const after = sameName(
				networks.map((network) =>
					ssid && targets.includes(network) ? ssid : network.ssid,
				),
			);
			if (before !== after) await client.setSameNameOnEveryBand(after);
			await client.setWifiNetworks(targets, {
				ssid,
				password,
				channel:
					channel === "auto" ? "auto" : channel ? Number(channel) : undefined,
			});
		},
	}),
	op({
		name: "start_wps_pairing",
		method: "POST",
		path: "/wifi/wps",
		summary: "Start WPS pairing",
		description:
			"Lets a device join the Wi-Fi without the password for about two minutes, like the button on the Livebox.",
		scope: "livebox:write",
		input: z.object({}),
		run: (client) => client.startWpsPairing(),
	}),
	op({
		name: "optimize_wifi_channels",
		method: "POST",
		path: "/wifi/channels/optimize",
		summary: "Pick the best Wi-Fi channels",
		description:
			"Makes the Livebox scan and move to the least crowded channels. The Wi-Fi can drop for a few seconds.",
		scope: "livebox:write",
		input: z.object({}),
		run: (client) => client.startAutoChannelSelection(),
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
			description: z.string().min(1).max(64).regex(ruleName),
			...ruleFields,
			enabled: z.boolean().default(true),
		}),
		run: async (client, rule) => ({ id: await client.setPortForwarding(rule) }),
	}),
	op({
		name: "update_port_forwarding",
		method: "PUT",
		path: "/nat/rules/{id}",
		summary: "Edit a port forwarding rule",
		description:
			"Replaces a rule: send every field, an omitted sourcePrefix means any source. Set enabled to false to keep a rule without applying it. Renaming a rule changes its id. Only rules made by hand (Origin webui) can be edited.",
		scope: "livebox:write",
		input: z.object({
			id: z.string().min(1),
			description: z.string().min(1).max(64),
			...ruleFields,
			enabled: z.boolean(),
		}),
		run: async (client, { id, ...rule }) => {
			const current = await findRule(client, id);
			if (current.Origin !== "webui") {
				throw new OperationError(
					409,
					`La règle ${id} appartient à ${current.Origin} : elle ne se modifie pas ici.`,
				);
			}
			if (rule.description === current.Description) {
				return {
					id: await client.setPortForwarding(rule, id.replace(/^webui_/, "")),
				};
			}
			if (!ruleName.test(rule.description)) {
				throw new OperationError(
					400,
					"Le nom d'une règle prend des lettres sans accent, des chiffres, des espaces, des points et des tirets.",
				);
			}
			const rules = Object.values(await client.getPortForwarding());
			if (rules.some((other) => other.Description === rule.description)) {
				throw new OperationError(
					409,
					`Une règle ${rule.description} existe déjà.`,
				);
			}
			await client.deletePortForwarding(id, current.DestinationIPAddress);
			try {
				return { id: await client.setPortForwarding(rule) };
			} catch (error) {
				await client.setPortForwarding(
					toRuleInput(current),
					id.replace(/^webui_/, ""),
				);
				throw error;
			}
		},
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
		name: "get_upnp",
		method: "GET",
		path: "/nat/upnp",
		summary: "UPnP state",
		description:
			"Whether devices on the LAN may open ports on the Livebox by themselves (UPnP).",
		scope: "livebox:read",
		input: z.object({}),
		run: async (client) => ({ enabled: (await client.getUpnp()).Enable }),
	}),
	op({
		name: "set_upnp",
		method: "PUT",
		path: "/nat/upnp",
		summary: "Turn UPnP on or off",
		description:
			"Lets devices on the LAN open ports by themselves, or stops them. Turning it off can break game consoles and calls.",
		scope: "livebox:write",
		input: z.object({ enabled: z.boolean() }),
		run: (client, { enabled }) => client.setUpnp(enabled),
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
		name: "set_dhcp",
		method: "PUT",
		path: "/dhcp",
		summary: "Change the DHCP server",
		description:
			"Turns the DHCP server on or off and sets the range of addresses it hands out. Without DHCP, new devices get no address unless another server gives one. The Livebox's own address doesn't change.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({
			enabled: z.boolean(),
			minAddress: ipv4,
			maxAddress: ipv4,
			leaseHours: z.coerce.number().int().min(1).max(720).optional(),
		}),
		run: async (client, { enabled, minAddress, maxAddress, leaseHours }) => {
			const lan = await client.getLANConfig();
			const mask = ipv4ToNumber(lan.Netmask);
			const router = ipv4ToNumber(lan.Address);
			const [first, last] = [minAddress, maxAddress].map(ipv4ToNumber) as [
				number,
				number,
			];
			const network = (router & mask) >>> 0;
			const broadcast = (network | ~mask) >>> 0;
			if (first <= network || last >= broadcast || first > last) {
				throw new OperationError(
					400,
					`La plage doit être croissante et rester dans ${lan.Address}/${lan.Netmask}.`,
				);
			}
			if (router >= first && router <= last) {
				throw new OperationError(
					400,
					`La plage ne peut pas contenir la Livebox elle-même (${lan.Address}).`,
				);
			}
			await client.setLanConfig({
				address: lan.Address,
				netmask: lan.Netmask,
				dhcpEnabled: enabled,
				dhcpMinAddress: minAddress,
				dhcpMaxAddress: maxAddress,
				leaseTime: leaseHours ? leaseHours * 3600 : lan.LeaseTime,
			});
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
	op({
		name: "run_diagnostics",
		method: "GET",
		path: "/diagnostics/checks",
		summary: "Check the network",
		description:
			"Checks the internet link, addresses, DNS, latency, Wi-Fi, DHCP, exposure to the internet and the router's health, each with a status (ok, warning, error, unknown), a detail and advice in French. Start here when something doesn't work.",
		scope: "livebox:read",
		input: z.object({}),
		run: runDiagnostics,
	}),
	op({
		name: "reboot",
		method: "POST",
		path: "/reboot",
		summary: "Restart the Livebox",
		description:
			"Restarts the router: internet, Wi-Fi, phone and TV are cut for several minutes, the caller included. Always confirm with the user first.",
		scope: "livebox:write",
		destructive: true,
		input: z.object({}),
		run: (client) => client.reboot(),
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
