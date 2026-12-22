import type {
	DMZRule,
	FirewallConfig,
	FirewallLevel,
	PingResponse,
	PortForwardingInput,
	PortForwardingRule,
	UpnpConfig,
} from "#lib/server/api/types.ts";
import { TTL_LONG } from "./base";
import { LiveboxSystemClient } from "./system";

const PROTOCOLS = { tcp: "6", udp: "17", both: "6,17" } as const;

// Rules created from this app use the stock web UI's origin, so they show up there too.
const ORIGIN = "webui";

export abstract class LiveboxFirewallClient extends LiveboxSystemClient {
	getFirewallConfig(): Promise<FirewallConfig> {
		return this.cachedCall<FirewallConfig>(TTL_LONG, {
			service: "Firewall",
			method: "get",
		});
	}

	getPortForwarding(): Promise<Record<string, PortForwardingRule>> {
		return this.cachedCall<Record<string, PortForwardingRule>>(TTL_LONG, {
			service: "Firewall",
			method: "getPortForwarding",
		});
	}

	/** The Livebox stores the rule as `webui_<id>`; an id already there is replaced. */
	async setPortForwarding(
		rule: PortForwardingInput,
		id = rule.description,
	): Promise<string> {
		const savedId = await this.call<string>({
			service: "Firewall",
			method: "setPortForwarding",
			parameters: {
				id,
				description: rule.description,
				origin: ORIGIN,
				sourceInterface: "data",
				protocol: PROTOCOLS[rule.protocol],
				externalPort: rule.externalPort,
				internalPort: rule.internalPort,
				destinationIPAddress: rule.destinationIPAddress,
				sourcePrefix: rule.sourcePrefix ?? "",
				enable: rule.enabled,
				persistent: true,
			},
		});
		await this.commitFirewall();
		this.invalidateEntry({ service: "Firewall", method: "getPortForwarding" });
		return savedId;
	}

	async deletePortForwarding(id: string, destinationIPAddress: string) {
		this.invalidateEntry({ service: "Firewall", method: "getPortForwarding" });
		const result = await this.call({
			service: "Firewall",
			method: "deletePortForwarding",
			parameters: { id, origin: ORIGIN, destinationIPAddress },
		});
		await this.commitFirewall();
		return result;
	}

	getDMZ(): Promise<Record<string, DMZRule>> {
		return this.cachedCall<Record<string, DMZRule>>(TTL_LONG, {
			service: "Firewall",
			method: "getDMZ",
		});
	}

	async setDMZ(destinationIPAddress: string) {
		this.invalidateEntry({ service: "Firewall", method: "getDMZ" });
		const result = await this.call({
			service: "Firewall",
			method: "setDMZ",
			parameters: {
				id: ORIGIN,
				sourceInterface: "data",
				destinationIPAddress,
				enable: true,
			},
		});
		await this.commitFirewall();
		return result;
	}

	async deleteDMZ() {
		this.invalidateEntry({ service: "Firewall", method: "getDMZ" });
		const result = await this.call({
			service: "Firewall",
			method: "deleteDMZ",
			parameters: { id: ORIGIN },
		});
		await this.commitFirewall();
		return result;
	}

	getFirewallLevel(): Promise<FirewallLevel> {
		return this.cachedCall<FirewallLevel>(TTL_LONG, {
			service: "Firewall",
			method: "getFirewallLevel",
		});
	}

	getFirewallIPv6Level(): Promise<FirewallLevel> {
		return this.cachedCall<FirewallLevel>(TTL_LONG, {
			service: "Firewall",
			method: "getFirewallIPv6Level",
		});
	}

	async setFirewallLevel(level: FirewallLevel, ipv6 = false) {
		const method = ipv6 ? "FirewallIPv6Level" : "FirewallLevel";
		this.invalidateEntry({ service: "Firewall", method: `get${method}` });
		return this.call({
			service: "Firewall",
			method: `set${method}`,
			parameters: { level },
		});
	}

	getRespondToPing(): Promise<PingResponse> {
		return this.cachedCall<PingResponse>(TTL_LONG, {
			service: "Firewall",
			method: "getRespondToPing",
			parameters: { sourceInterface: "data" },
		});
	}

	async setRespondToPing(ping: PingResponse) {
		this.invalidateEntry({
			service: "Firewall",
			method: "getRespondToPing",
			parameters: { sourceInterface: "data" },
		});
		return this.call({
			service: "Firewall",
			method: "setRespondToPing",
			parameters: { sourceInterface: "data", service_enable: ping },
		});
	}

	getUpnp(): Promise<UpnpConfig> {
		return this.cachedCall<UpnpConfig>(TTL_LONG, {
			service: "UPnP-IGD",
			method: "get",
		});
	}

	async setUpnp(enabled: boolean) {
		await this.call({
			service: "UPnP-IGD",
			method: "set",
			parameters: { Enable: enabled },
		});
		this.invalidateEntry({ service: "UPnP-IGD", method: "get" });
	}

	private commitFirewall() {
		return this.call({ service: "Firewall", method: "commit" });
	}
}
