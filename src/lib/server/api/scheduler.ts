import type { DeviceSchedule } from "#lib/server/api/types.ts";
import { TTL_MEDIUM } from "./base";
import { LiveboxFirewallClient } from "./firewall";

const schedule = (macAddress: string) => ({
	service: "Scheduler",
	method: "getSchedule",
	parameters: { type: "ToD", ID: macAddress },
});

export abstract class LiveboxSchedulerClient extends LiveboxFirewallClient {
	/** A device's internet schedule, or undefined when it never had one. */
	async getDeviceSchedule(
		macAddress: string,
	): Promise<DeviceSchedule | undefined> {
		const data = await this.cachedCall<
			{ scheduleInfo?: DeviceSchedule } | undefined
		>(TTL_MEDIUM, schedule(macAddress), "data");
		return data?.scheduleInfo;
	}

	async isDeviceBlocked(macAddress: string): Promise<boolean> {
		const current = await this.getDeviceSchedule(macAddress);
		return current?.override === "Disable" && current.value === "Disable";
	}

	async setDeviceNetworkAccess(macAddress: string, allowed: boolean) {
		this.invalidateEntry(schedule(macAddress));
		if (await this.getDeviceSchedule(macAddress)) {
			await this.call({
				service: "Scheduler",
				method: "overrideSchedule",
				parameters: {
					type: "ToD",
					ID: macAddress,
					override: allowed ? "Enable" : "Disable",
				},
			});
		} else if (!allowed) {
			await this.call({
				service: "Scheduler",
				method: "addSchedule",
				parameters: {
					type: "ToD",
					info: {
						ID: macAddress,
						base: "Weekly",
						def: "Enable",
						schedule: [],
						enable: true,
						override: "Disable",
					},
				},
			});
		}
		this.invalidateEntry(schedule(macAddress));
	}
}
