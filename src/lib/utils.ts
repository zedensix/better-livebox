import * as m from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
/** Livebox memory figures are in kilobytes. */
export function formatKilobytes(kilobytes: number): string {
	const units = ["kilobyte", "megabyte", "gigabyte"];
	let value = kilobytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit += 1;
	}
	return value.toLocaleString(getLocale(), {
		style: "unit",
		unit: units[unit],
		maximumFractionDigits: 1,
	});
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
	if (days > 0) parts.push(m.uptime_days({ days }));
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
