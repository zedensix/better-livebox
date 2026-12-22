export function formatBytes(bytes: number, decimals = 2): string {
	if (bytes === 0) return "0 Bytes";

	const k = 1024;
	const dm = Math.max(decimals, 0);
	const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${sizes[i]}`;
}

export function formatUptime(seconds: number): string {
	let secs = seconds;
	const days = Math.floor(secs / (3600 * 24));
	secs -= days * 3600 * 24;
	const hours = Math.floor(secs / 3600);
	secs -= hours * 3600;
	const minutes = Math.floor(secs / 60);
	secs -= minutes * 60;

	const parts = [];
	if (days > 0) parts.push(`${days}j`);
	if (hours > 0) parts.push(`${hours}h`);
	if (minutes > 0) parts.push(`${minutes}m`);
	if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

	return parts.join(" ");
}

export const ipv4ToNumber = (address: string) =>
	address.split(".").reduce((total, part) => total * 256 + Number(part), 0);

export function formatPercentage(value: number, decimals = 2): string {
	return `${value.toFixed(decimals)}%`;
}

export function parsePercentage(percentage: string): number {
	return Number.parseFloat(percentage.replace("%", ""));
}

export class FetchError extends Error {
	public status?: number;

	constructor(message: string, status?: number) {
		super(message);
		this.name = "FetchError";
		if (status) {
			this.status = status;
		}
	}
}
