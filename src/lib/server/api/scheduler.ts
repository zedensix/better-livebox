import type { DeviceSchedule } from "#lib/server/api/types.ts";
import { TTL_MEDIUM } from "./base";
import { LiveboxFirewallClient } from "./firewall";

export abstract class LiveboxSchedulerClient extends LiveboxFirewallClient {
	async getDeviceSchedule(macAddress: string): Promise<DeviceSchedule> {
		return this.cachedCall<DeviceSchedule>(TTL_MEDIUM, {
			service: "Scheduler",
			method: "getSchedule",
			parameters: { type: "ToD", ID: macAddress },
		});
	}

	async setDeviceNetworkAccess(macAddress: string, enabled: boolean) {
		this.invalidateEntry({
			service: "Scheduler",
			method: "getSchedule",
			parameters: { type: "ToD", ID: macAddress },
		});
		return this.call({
			service: "Scheduler",
			method: "overrideSchedule",
			parameters: {
				type: "ToD",
				ID: macAddress,
				override: enabled ? "Enable" : "Disable",
			},
		});
	}
}
