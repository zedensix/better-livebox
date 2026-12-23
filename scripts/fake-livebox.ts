#!/usr/bin/env bun
/**
 * A pretend Livebox with made-up devices, to develop and take screenshots without a router.
 * It accepts any password, keeps the changes made to it in memory, and answers what the app calls.
 *
 *   bun scripts/fake-livebox.ts     # http://127.0.0.1:3490, or FAKE_LIVEBOX_PORT
 */

type Values = Record<string, any>;

const PORT = Number(process.env.FAKE_LIVEBOX_PORT ?? 3490);
const hoursAgo = (hours: number) =>
	new Date(Date.now() - hours * 3_600_000).toISOString();

const access = (ssid: string) => ({
	SSID: ssid,
	Security: { ModeEnabled: "WPA2-WPA3-Personal", KeyPassPhrase: "demo-demo" },
});
const radios = {
	rad2g0: {
		OperatingFrequencyBand: "2.4GHz",
		Channel: 6,
		AutoChannelEnable: true,
		PossibleChannels: "1,2,3,4,5,6,7,8,9,10,11,12,13",
	},
	rad5g0: {
		OperatingFrequencyBand: "5GHz",
		Channel: 36,
		AutoChannelEnable: false,
		PossibleChannels: "36,40,44,48,52,56,60,64",
	},
	rad6g0: {
		OperatingFrequencyBand: "6GHz",
		Channel: 37,
		AutoChannelEnable: true,
		PossibleChannels: "5,21,37,53,69,85",
	},
};

const state = {
	wifi: {
		Enable: true,
		Status: true,
		ConfigurationMode: true,
		SchedulingEnabled: false,
		WPSMode: "Registrar",
	} as Values,
	guest: { Enable: true, Status: "Enabled" } as Values,
	home: {
		base: {
			vap2g0priv0: { Enable: true, LLIntf: { rad2g0: {} } },
			vap5g0priv0: { Enable: true, LLIntf: { rad5g0: {} } },
			vap6g0priv0: { Enable: true, LLIntf: { rad6g0: {} } },
		},
		wlanradio: radios,
		wlanvap: {
			vap2g0priv0: access("Maison"),
			vap5g0priv0: access("Maison"),
			vap6g0priv0: access("Maison"),
		},
	} as Values,
	visitors: {
		base: { vap2g0guest0: { Enable: true, LLIntf: { rad2g0: {} } } },
		wlanradio: { rad2g0: radios.rad2g0 },
		wlanvap: { vap2g0guest0: access("Maison-Invités") },
	} as Values,
	lan: {
		Address: "192.168.1.1",
		Netmask: "255.255.255.0",
		DHCPEnable: true,
		DHCPMinAddress: "192.168.1.10",
		DHCPMaxAddress: "192.168.1.150",
		LeaseTime: 86_400,
	} as Values,
	firewall: { ipv4: "Medium", ipv6: "Medium" },
	ping: { enableIPv4: false, enableIPv6: false } as Values,
	upnp: true,
	dmz: {} as Values,
	rules: {} as Values,
	schedules: {} as Values,
	leases: [
		{ MACAddress: "02:00:00:00:00:03", IPAddress: "192.168.1.20" },
		{ MACAddress: "02:00:00:00:00:04", IPAddress: "192.168.1.21" },
	] as Values[],
};

const rule = (
	id: string,
	origin: string,
	port: string,
	target: string,
	address: string,
	protocol = "6",
) => {
	state.rules[`${origin}_${id}`] = {
		Id: `${origin}_${id}`,
		Origin: origin,
		Description: id,
		Status: "Enabled",
		SourceInterface: "data",
		Protocol: protocol,
		ExternalPort: port,
		InternalPort: target,
		SourcePrefix: "",
		DestinationIPAddress: address,
		Enable: true,
	};
};
rule("Web", "webui", "443", "8443", "192.168.1.20");
rule("WireGuard", "webui", "51820", "51820", "192.168.1.20", "17");
rule("Minecraft", "webui", "25565", "25565", "192.168.1.21");
rule("PS5", "upnp", "9308", "9308", "192.168.1.27", "17");

// Name, type, Wi-Fi band and signal (none when wired), hours since it was last seen (0 when connected).
const DEVICES: [string, string, string?, number?, number?][] = [
	["PC du bureau", "Desktop"],
	["Pixel de Camille", "Mobile Android", "6GHz", -42],
	["NAS", "NAS"],
	["Serveur maison", "Computer"],
	["MacBook de Louis", "Laptop", "5GHz", -48],
	["iPhone de Louis", "Mobile iOS", "5GHz", -57],
	["iPad du salon", "Tablet", "5GHz", -55],
	["TV du salon", "Smart TV", "5GHz", -52],
	["Chromecast", "Chromecast", "5GHz", -63],
	["PS5", "PlayStation"],
	["Enceinte cuisine", "Speaker", "2.4GHz", -66],
	["Imprimante", "Printer", "2.4GHz", -68],
	["Aspirateur", "Domestic Robot", "2.4GHz", -74],
	["Caméra entrée", "Camera", "2.4GHz", -78],
	["Thermostat", "Smart Home", "2.4GHz", -59],
	["Prise lampe", "Smart Home", "2.4GHz", -71],
	["Montre de Camille", "Smart Watch", "2.4GHz", -64],
	["Décodeur TV", "Set-top Box"],
	["Téléphone d'un ami", "Mobile Android", "5GHz", -60, 26],
	["Ancien portable", "Laptop", "5GHz", -70, 310],
];
const devices = DEVICES.map(([name, type, band, signal, away], index) => {
	const mac = `02:00:00:00:00:${(index + 1).toString(16).padStart(2, "0").toUpperCase()}`;
	return {
		Key: mac,
		PhysAddress: mac,
		UniqueID: `demo-${index}`,
		Name: name,
		DeviceType: type,
		Active: !away,
		IPAddress: `192.168.1.${18 + index}`,
		IPAddressSource: "DHCP",
		InterfaceName: band ? `vap${band[0]}g0priv0` : "eth1",
		FirstSeen: hoursAgo(5000 + index * 37),
		LastConnection: hoursAgo(away ?? 0),
		LastChanged: hoursAgo(away ?? index),
		Names: [{ Name: name, Source: "webui" }],
		DeviceTypes: [type],
		...(band
			? { OperatingFrequencyBand: band, SignalStrength: signal }
			: {}),
	};
});

const wan = {
	WanState: "up",
	LinkType: "ethernet",
	LinkState: "up",
	GponState: "O5_Operation",
	Protocol: "dhcp",
	ConnectionState: "Bound",
	LastConnectionError: "None",
	IPAddress: "203.0.113.42",
	RemoteGateway: "203.0.113.1",
	DNSServers: "192.0.2.53,192.0.2.54",
	IPv6Address: "2001:db8:42::1",
	IPv6DelegatedPrefix: "2001:db8:42::/56",
	MACAddress: "02:00:00:00:00:FF",
};

// Services that put their answer in `data` rather than in `status`.
class InData {
	constructor(readonly data: unknown) {}
}

const handlers: Record<string, (parameters: Values) => unknown> = {
	"Time.getTime": () => new InData({ time: new Date().toUTCString() }),
	"DeviceInfo.get": () => ({
		Manufacturer: "Demo",
		ProductClass: "Livebox W7",
		ModelName: "FakeLivebox",
		SerialNumber: "DEMO000000",
		SoftwareVersion: "demo-1.0",
		HardwareVersion: "demo",
		UpTime: 1_054_320,
		DeviceStatus: "Up",
		ExternalIPAddress: wan.IPAddress,
	}),
	"DeviceInfo.MemoryStatus.get": () => ({
		Total: 1_967_596,
		Free: 1_260_680,
		Buffered: 51_540,
		Cached: 159_792,
	}),
	"NMC.getWANStatus": () => new InData(wan),
	"NMC.getLANIP": () => state.lan,
	"NMC.Reboot.get": () => ({ WatchdogRebootCounter: 0 }),
	"NMC.reboot": () => true,
	"NMC.Wifi.get": () => state.wifi,
	"NMC.Wifi.set": (values) => Boolean(Object.assign(state.wifi, values)),
	"NMC.Wifi.startPairing": () => true,
	"NMC.Wifi.startAutoChannelSelection": () => true,
	"PowerManagement.setProfiles": () => ({}),
	"NMC.Guest.get": () => state.guest,
	"NMC.Guest.set": (values) => Boolean(Object.assign(state.guest, values)),
	"NMC.WlanTimer.setActivationTimer": () => true,
	"NeMo.Intf.lan.getMIBs": () => state.home,
	"NeMo.Intf.guest.getMIBs": () => state.visitors,
	"NeMo.Intf.lan.setWLANConfig": ({ mibs }) => {
		for (const network of [state.home, state.visitors]) {
			for (const part of ["wlanvap", "wlanradio"]) {
				for (const [name, values] of Object.entries(mibs[part] ?? {})) {
					if (network[part][name]) Object.assign(network[part][name], values);
				}
			}
		}
		return true;
	},
	"NetMaster.LAN.default.Bridge.lan.setIPv4": ({
		PrefixLength: _prefix,
		...values
	}) => Boolean(Object.assign(state.lan, values)),
	"DHCPv4.Server.Pool.default.get": () => ({
		Enable: state.lan.DHCPEnable,
		MinAddress: state.lan.DHCPMinAddress,
		MaxAddress: state.lan.DHCPMaxAddress,
		LeaseNumberOfEntries: devices.length,
	}),
	"DHCPv4.Server.Pool.default.getStaticLeases": () => state.leases,
	"DHCPv4.Server.Pool.default.addStaticLease": (lease) =>
		Boolean(state.leases.push(lease)),
	"DHCPv4.Server.Pool.default.deleteStaticLease": ({ MACAddress }) => {
		state.leases = state.leases.filter(
			(lease) => lease.MACAddress !== MACAddress,
		);
		return true;
	},
	"Firewall.getPortForwarding": () => state.rules,
	"Firewall.setPortForwarding": (values) => {
		const id = `webui_${values.id}`;
		state.rules[id] = {
			Id: id,
			Origin: "webui",
			Description: values.description,
			Status: "Enabled",
			SourceInterface: "data",
			Protocol: values.protocol,
			ExternalPort: values.externalPort,
			InternalPort: values.internalPort,
			SourcePrefix: values.sourcePrefix,
			DestinationIPAddress: values.destinationIPAddress,
			Enable: values.enable,
		};
		return id;
	},
	"Firewall.deletePortForwarding": ({ id }) => delete state.rules[id],
	"Firewall.commit": () => true,
	"Firewall.getDMZ": () => state.dmz,
	"Firewall.setDMZ": (values) => {
		state.dmz = {
			webui: {
				SourceInterface: "data",
				DestinationIPAddress: values.destinationIPAddress,
				SourcePrefix: "",
				Status: "Enabled",
				Enable: true,
			},
		};
		return true;
	},
	"Firewall.deleteDMZ": () => {
		state.dmz = {};
		return true;
	},
	"Firewall.getFirewallLevel": () => state.firewall.ipv4,
	"Firewall.setFirewallLevel": ({ level }) => {
		state.firewall.ipv4 = level;
		return true;
	},
	"Firewall.getFirewallIPv6Level": () => state.firewall.ipv6,
	"Firewall.setFirewallIPv6Level": ({ level }) => {
		state.firewall.ipv6 = level;
		return true;
	},
	"Firewall.getRespondToPing": () => state.ping,
	"Firewall.setRespondToPing": ({ service_enable }) =>
		Boolean(Object.assign(state.ping, service_enable)),
	"UPnP-IGD.get": () => ({ Enable: state.upnp }),
	"UPnP-IGD.set": ({ Enable }) => {
		state.upnp = Enable;
		return true;
	},
	"Scheduler.getSchedule": ({ ID }) =>
		new InData({ scheduleInfo: state.schedules[ID] }),
	"Scheduler.addSchedule": ({ info }) => {
		state.schedules[info.ID] = { ...info, value: info.override || info.def };
		return true;
	},
	"Scheduler.overrideSchedule": ({ ID, override }) =>
		Boolean(Object.assign(state.schedules[ID], { override, value: override })),
	"Devices.get": () => [
		...devices,
		...Object.entries(state.home.wlanvap as Values).map(([Key, network]) => ({
			Key,
			SSID: network.SSID,
		})),
	],
};

function answer(service: string, method: string, parameters: Values): object {
	if (method === "createContext") return { status: 0, data: { contextID: "demo" } };
	const name = service.replace(/^sysbus\./, "");
	const device = devices.find((entry) => name === `Devices.Device.${entry.Key}`);
	const handler = handlers[`${name}.${method}`];
	if (device && method === "setName") {
		device.Name = parameters.name;
		return { status: true };
	}
	if (device && method === "setType") {
		device.DeviceType = parameters.type;
		return { status: true };
	}
	if (device) return { status: device };
	if (!handler) {
		console.warn(`Not handled: ${name}.${method}`, parameters);
		return {
			status: null,
			errors: [
				{
					error: 196618,
					description: "Object or parameter not found",
					info: name,
				},
			],
		};
	}
	const result = handler(parameters);
	return result instanceof InData
		? { status: true, data: result.data }
		: { status: result };
}

Bun.serve({
	port: PORT,
	hostname: "127.0.0.1",
	fetch: async (request) => {
		if (request.method !== "POST") return new Response("Fake Livebox");
		const { service, method, parameters } = (await request.json()) as Values;
		return Response.json(answer(service, method, parameters ?? {}), {
			headers: { "set-cookie": "demo/sessid=demo; path=/" },
		});
	},
});
console.log(`Fake Livebox on http://127.0.0.1:${PORT}, any password works`);
