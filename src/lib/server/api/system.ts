import type { NMCConfig, RebootInfo } from "#lib/server/api/types.ts";
import { TTL_MEDIUM } from "./base";
import { LiveboxNetworkClient } from "./network";

export abstract class LiveboxSystemClient extends LiveboxNetworkClient {
	async getNmcStatus(): Promise<NMCConfig> {
		return this.cachedCall<NMCConfig>(TTL_MEDIUM, {
			service: "NMC",
			method: "get",
		});
	}

	async getRebootInfo(): Promise<RebootInfo> {
		return this.cachedCall<RebootInfo>(TTL_MEDIUM, {
			service: "NMC.Reboot",
			method: "get",
		});
	}

	async reboot(reason = "User requested") {
		this.clearCache();
		return this.call({
			service: "NMC",
			method: "reboot",
			parameters: { reason },
		});
	}

	async factoryReset(reason = "User requested") {
		this.clearCache();
		return this.call({
			service: "NMC",
			method: "reset",
			parameters: { reason },
		});
	}
}
