import type { GuestWifiStatus, WifiStatus } from "#lib/server/api/types.ts";
import { TTL_MEDIUM } from "./base";
import { LiveboxDevicesClient } from "./devices";

export abstract class LiveboxWifiClient extends LiveboxDevicesClient {
	async getWifiStatus(): Promise<WifiStatus> {
		return this.cachedCall<WifiStatus>(TTL_MEDIUM, {
			service: "NMC.Wifi",
			method: "get",
		});
	}

	async setWifiEnabled(enabled: boolean, temporary = false) {
		this.invalidateEntry({ service: "NMC.Wifi", method: "get" });
		return this.call({
			service: "NMC.Wifi",
			method: "setEnable",
			parameters: { value: enabled, temporary },
		});
	}

	async toggleWifi(temporary = false) {
		this.invalidateEntry({ service: "NMC.Wifi", method: "get" });
		return this.call({
			service: "NMC.Wifi",
			method: "toggleEnable",
			parameters: { temporary },
		});
	}

	async getGuestWifiStatus(): Promise<GuestWifiStatus> {
		return this.cachedCall<GuestWifiStatus>(TTL_MEDIUM, {
			service: "NMC.Guest",
			method: "get",
		});
	}

	async setGuestWifiEnabled(enabled: boolean) {
		this.invalidateEntry({ service: "NMC.Guest", method: "get" });
		return this.call({
			service: "NMC.Guest",
			method: "set",
			parameters: { Enable: enabled },
		});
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
