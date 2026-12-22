import type { Device, MemoryStatus } from "#lib/server/api/types.ts";
import { LiveboxBaseClient, TTL_LONG, TTL_SHORT } from "./base";
import type { DeviceInfo } from "./model";

export abstract class LiveboxDevicesClient extends LiveboxBaseClient {
	async getDeviceInfo(): Promise<DeviceInfo> {
		return this.cachedCall<DeviceInfo>(TTL_LONG, {
			service: "DeviceInfo",
			method: "get",
		});
	}

	async getMemoryStatus(): Promise<MemoryStatus> {
		return this.cachedCall<MemoryStatus>(TTL_SHORT, {
			service: "DeviceInfo.MemoryStatus",
			method: "get",
		});
	}

	private async getRawDevices(): Promise<Device[]> {
		return this.cachedCall<Device[]>(TTL_SHORT, {
			service: "Devices",
			method: "get",
		});
	}

	async listDevices(): Promise<Device[]> {
		let devices = await this.getRawDevices();

		devices.sort((a, b) => {
			const dateA = new Date(a.LastConnection || 0).getTime();
			const dateB = new Date(b.LastConnection || 0).getTime();
			return dateB - dateA;
		});

		const networks = devices.filter((d) => d.SSID);

		devices = devices.map((device) => {
			if (device.InterfaceName) {
				const matchingNetwork = networks.find(
					(n) => n.Key === device.InterfaceName,
				);
				if (matchingNetwork?.SSID) {
					this.logger.debug(
						`Mapping device "${device.Name}" interface from "${device.InterfaceName}" to SSID "${matchingNetwork.SSID}"`,
					);
					return { ...device, InterfaceName: matchingNetwork.SSID };
				}
			}
			return device;
		});

		return devices.filter((d) => !d.SSID && d.InterfaceName);
	}

	async listNetworks(): Promise<Device[]> {
		const devices = await this.getRawDevices();
		devices.sort((a, b) => {
			const dateA = new Date(a.LastConnection || 0).getTime();
			const dateB = new Date(b.LastConnection || 0).getTime();
			return dateB - dateA;
		});
		return devices.filter((d) => d.SSID);
	}

	async getRouters(): Promise<Device[]> {
		const devices = await this.getRawDevices();
		devices.sort((a, b) => {
			const dateA = new Date(a.LastConnection || 0).getTime();
			const dateB = new Date(b.LastConnection || 0).getTime();
			return dateB - dateA;
		});
		const routers = devices.filter((d) => !d.InterfaceName);
		if (routers.length > 0) {
			this.logger.debug(
				"Router response structure:",
				JSON.stringify(routers[0], null, 2),
			);
		}
		return routers;
	}

	async findDevices(expression?: Record<string, unknown>): Promise<Device[]> {
		return this.call<Device[]>({
			service: "Devices",
			method: "find",
			parameters: { expression },
		});
	}

	async getDevice(macAddress: string): Promise<Device> {
		const device = await this.cachedCall<Device>(TTL_SHORT, {
			service: `Devices.Device.${macAddress}`,
			method: "get",
		});

		const routers = await this.getRouters();
		const matchingRouter = routers.find((r) => r.Key === device.InterfaceName);
		if (matchingRouter?.SSID) {
			this.logger.debug(
				`Mapping device "${device.Name}" interface from "${device.InterfaceName}" to SSID "${matchingRouter.SSID}"`,
			);
			return { ...device, InterfaceName: matchingRouter.SSID };
		}

		return device;
	}

	async updateDevice(
		macAddress: string,
		update: { deviceName?: string; deviceType?: string },
	) {
		if (update.deviceName) {
			await this.call({
				service: `Devices.Device.${macAddress}`,
				method: "setName",
				parameters: { name: update.deviceName },
			});
		}
		if (update.deviceType) {
			await this.call({
				service: `Devices.Device.${macAddress}`,
				method: "setType",
				parameters: { type: update.deviceType },
			});
		}
		this.invalidateEntry({ service: "Devices", method: "get" });
		this.invalidateEntry({
			service: `Devices.Device.${macAddress}`,
			method: "get",
		});
		return { success: true };
	}
}
