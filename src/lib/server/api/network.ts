import type {
	DHCPServerConfig,
	DHCPServerPool,
	LanConfig,
	NetworkInterface,
	StaticLease,
	WanDetails,
} from "#lib/server/api/types.ts";
import { TTL_LONG, TTL_SHORT } from "./base";
import { LiveboxWifiClient } from "./wifi";

const prefixLength = (netmask: string) =>
	netmask
		.split(".")
		.map((part) => Number(part).toString(2).replaceAll("0", "").length)
		.reduce((total, bits) => total + bits, 0);

export abstract class LiveboxNetworkClient extends LiveboxWifiClient {
	async getWanStatus(): Promise<boolean> {
		return this.cachedCall<boolean>(TTL_SHORT, {
			service: "NMC",
			method: "getWANStatus",
		});
	}

	async getLANConfig(): Promise<LanConfig> {
		return this.cachedCall<LanConfig>(TTL_LONG, {
			service: "NMC",
			method: "getLANIP",
		});
	}

	async setLanConfig(config: {
		address: string;
		netmask: string;
		dhcpEnabled: boolean;
		dhcpMinAddress: string;
		dhcpMaxAddress: string;
		leaseTime?: number;
	}) {
		await this.call({
			service: "NetMaster.LAN.default.Bridge.lan",
			method: "setIPv4",
			parameters: {
				Address: config.address,
				PrefixLength: prefixLength(config.netmask),
				DHCPEnable: config.dhcpEnabled,
				DHCPMinAddress: config.dhcpMinAddress,
				DHCPMaxAddress: config.dhcpMaxAddress,
				LeaseTime: config.leaseTime,
			},
		});
		this.invalidateEntry({ service: "NMC", method: "getLANIP" });
		this.invalidateEntry({
			service: "DHCPv4.Server.Pool.default",
			method: "get",
		});
	}

	async getDHCPServerConfig(): Promise<DHCPServerConfig> {
		return this.cachedCall<DHCPServerConfig>(TTL_LONG, {
			service: "DHCPv4.Server",
			method: "get",
		});
	}

	async getDHCPServerPool(): Promise<DHCPServerPool> {
		return this.cachedCall<DHCPServerPool>(TTL_LONG, {
			service: "DHCPv4.Server.Pool.default",
			method: "get",
		});
	}

	async getLANInterface(): Promise<NetworkInterface> {
		return this.cachedCall<NetworkInterface>(TTL_LONG, {
			service: "NeMo.Intf.lan",
			method: "get",
		});
	}

	async getWANInterface(): Promise<NetworkInterface> {
		return this.cachedCall<NetworkInterface>(TTL_SHORT, {
			service: "NeMo.Intf.data",
			method: "get",
		});
	}

	async getWanDetails(): Promise<WanDetails> {
		const props = { service: "NMC", method: "getWANStatus" };
		const contextId = this.getContextId();
		let details = await this.cachedCall<WanDetails>(TTL_SHORT, props, "data");
		// A dead session still gets an answer, minus the addresses: don't keep that one.
		if (
			details?.IPAddress === undefined &&
			(await this.recoverSession(contextId))
		) {
			this.invalidateEntry(props);
			details = await this.cachedCall<WanDetails>(TTL_SHORT, props, "data");
		}
		if (details?.IPAddress === undefined) {
			this.invalidateEntry(props);
			throw new Error(
				"Permission denied: NMC.getWANStatus answered without addresses",
			);
		}
		return details;
	}

	getStaticLeases(): Promise<StaticLease[]> {
		return this.cachedCall<StaticLease[]>(TTL_LONG, {
			service: "DHCPv4.Server.Pool.default",
			method: "getStaticLeases",
		});
	}

	async addStaticLease(macAddress: string, ipAddress: string) {
		this.invalidateEntry({
			service: "DHCPv4.Server.Pool.default",
			method: "getStaticLeases",
		});
		return this.call({
			service: "DHCPv4.Server.Pool.default",
			method: "addStaticLease",
			parameters: { MACAddress: macAddress, IPAddress: ipAddress },
		});
	}

	async deleteStaticLease(macAddress: string) {
		this.invalidateEntry({
			service: "DHCPv4.Server.Pool.default",
			method: "getStaticLeases",
		});
		return this.call({
			service: "DHCPv4.Server.Pool.default",
			method: "deleteStaticLease",
			parameters: { MACAddress: macAddress },
		});
	}
}
