import type {
	GuestWifiStatus,
	WifiNetwork,
	WifiStatus,
	WlanMibs,
} from "#lib/server/api/types.ts";
import { TTL_MEDIUM } from "./base";
import { LiveboxDevicesClient } from "./devices";

const wlanMibs = (zone: "lan" | "guest") => ({
	service: `NeMo.Intf.${zone}`,
	method: "getMIBs",
	parameters: { mibs: "base wlanradio wlanvap" },
});

export abstract class LiveboxWifiClient extends LiveboxDevicesClient {
	async getWifiStatus(): Promise<WifiStatus> {
		return this.cachedCall<WifiStatus>(TTL_MEDIUM, {
			service: "NMC.Wifi",
			method: "get",
		});
	}

	// The power profile overrides NMC.Wifi, so both have to agree.
	async setWifiEnabled(enabled: boolean) {
		await this.call({
			service: "PowerManagement",
			method: "setProfiles",
			parameters: { profiles: [{ profile: "WiFi", enable: enabled }] },
		});
		await this.call({
			service: "NMC.Wifi",
			method: "set",
			parameters: { Enable: enabled, Status: enabled },
		});
		this.forgetWifi();
	}

	async getWifiNetworks(zone: "lan" | "guest" = "lan"): Promise<WifiNetwork[]> {
		const mibs = await this.cachedCall<WlanMibs>(TTL_MEDIUM, wlanMibs(zone));
		return Object.entries(mibs.wlanvap).flatMap(([id, network]) => {
			const radio = Object.keys(mibs.base[id]?.LLIntf ?? {})[0];
			const settings = radio ? mibs.wlanradio[radio] : undefined;
			// priv1 and up carry the repeaters' links, not a network people join.
			if (!radio || !settings || /priv[1-9]/.test(id)) return [];
			return [
				{
					id,
					radio,
					band: settings.OperatingFrequencyBand ?? id,
					ssid: network.SSID,
					enabled: mibs.base[id]?.Enable ?? false,
					security: network.Security?.ModeEnabled ?? null,
					channel: settings.Channel,
					autoChannel: settings.AutoChannelEnable,
					possibleChannels: (settings.PossibleChannels ?? "")
						.split(",")
						.map(Number)
						.filter((channel) => channel > 0),
				},
			];
		});
	}

	/** Sends only what changes: a new name or password makes every device join again. */
	async setWifiNetworks(
		networks: WifiNetwork[],
		change: { ssid?: string; password?: string; channel?: number | "auto" },
	) {
		const wlanvap: Record<string, object> = {};
		const wlanradio: Record<string, object> = {};
		for (const network of networks) {
			const renamed = change.ssid && change.ssid !== network.ssid;
			if (renamed || change.password) {
				wlanvap[network.id] = {
					...(renamed ? { SSID: change.ssid } : {}),
					...(change.password
						? { Security: { KeyPassPhrase: change.password } }
						: {}),
				};
			}
			if (change.channel === "auto" && !network.autoChannel) {
				wlanradio[network.radio] = { AutoChannelEnable: true };
			} else if (
				typeof change.channel === "number" &&
				(network.autoChannel || change.channel !== network.channel)
			) {
				wlanradio[network.radio] = {
					AutoChannelEnable: false,
					Channel: change.channel,
				};
			}
		}
		const changed = [wlanvap, wlanradio].some(
			(part) => Object.keys(part).length > 0,
		);
		if (!changed) return;
		await this.call({
			service: "NeMo.Intf.lan",
			method: "setWLANConfig",
			parameters: {
				mibs: {
					penable: {},
					...(Object.keys(wlanvap).length ? { wlanvap } : {}),
					...(Object.keys(wlanradio).length ? { wlanradio } : {}),
				},
			},
		});
		this.forgetWifi();
	}

	/** Must be false as soon as the bands have different names. */
	async setSameNameOnEveryBand(same: boolean) {
		await this.call({
			service: "NMC.Wifi",
			method: "set",
			parameters: { ConfigurationMode: same },
		});
		this.forgetWifi();
	}

	private forgetWifi() {
		this.invalidateEntry({ service: "NMC.Wifi", method: "get" });
		this.invalidateEntry({ service: "NMC.Guest", method: "get" });
		this.invalidateEntry(wlanMibs("lan"));
		this.invalidateEntry(wlanMibs("guest"));
	}

	async getGuestWifiStatus(): Promise<GuestWifiStatus> {
		return this.cachedCall<GuestWifiStatus>(TTL_MEDIUM, {
			service: "NMC.Guest",
			method: "get",
		});
	}

	async setGuestWifiEnabled(enabled: boolean) {
		await this.call({
			service: "NMC.Guest",
			method: "set",
			parameters: { Enable: enabled },
		});
		this.forgetWifi();
	}

	/** Turns the guest network off by itself after `hours`; 0 keeps it on. */
	async setGuestWifiTimer(hours: number) {
		await this.call({
			service: "NMC.WlanTimer",
			method: "setActivationTimer",
			parameters: { InterfaceName: "guest", Timeout: hours },
		});
		this.forgetWifi();
	}

	async startWpsPairing(clientPin?: string) {
		return this.call({
			service: "NMC.Wifi",
			method: "startPairing",
			parameters: clientPin ? { clientPIN: clientPin } : {},
		});
	}

	async stopWpsPairing() {
		return this.call({ service: "NMC.Wifi", method: "stopPairing" });
	}

	async startAutoChannelSelection() {
		return this.call({
			service: "NMC.Wifi",
			method: "startAutoChannelSelection",
		});
	}
}
