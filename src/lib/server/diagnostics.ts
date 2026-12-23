import { Resolver } from "node:dns/promises";
import { connect } from "node:net";
import * as m from "#lib/paraglide/messages.js";
import type { LiveboxClient } from "#lib/server/api/index.ts";
import { formatUptime, ipv4ToNumber } from "#lib/utils.ts";

export type CheckStatus = "ok" | "warning" | "error" | "unknown";
type Outcome = { status: CheckStatus; detail: string; advice?: string };
export type Check = Outcome & { id: string; group: string; title: string };

const TIMEOUT = 3000;
const PUBLIC_HOSTS = ["1.1.1.1", "9.9.9.9"];

const isUp = (state: string) => state.toLowerCase() === "up";

function connectionTime(host: string): Promise<number> {
	return new Promise((resolve, reject) => {
		const start = performance.now();
		const socket = connect({ host, port: 443 });
		const timer = setTimeout(() => {
			socket.destroy();
			reject(new Error("timeout"));
		}, TIMEOUT);
		socket.once("connect", () => {
			clearTimeout(timer);
			socket.destroy();
			resolve(Math.round(performance.now() - start));
		});
		socket.once("error", (error) => {
			clearTimeout(timer);
			reject(error);
		});
	});
}

const CHECKS: {
	id: string;
	group: string;
	title: string;
	run: (client: LiveboxClient) => Promise<Outcome>;
}[] = [
	{
		id: "link",
		group: "Internet",
		get title() {
			return m.orange_link();
		},
		run: async (client) => {
			const wan = await client.getWanDetails();
			if (isUp(wan.WanState)) {
				return {
					status: "ok",
					detail: m.connected_with({ link: wan.LinkType }),
				};
			}
			return isUp(wan.LinkState)
				? {
						status: "error",
						detail: m.session_failed({
							error: wan.LastConnectionError || wan.ConnectionState,
						}),
						advice: m.restart_the_livebox_if_it_goes_on(),
					}
				: {
						status: "error",
						detail: m.no_signal_on_the_line(),
						advice: m.check_the_fibre_or_adsl_cable_then(),
					};
		},
	},
	{
		id: "ipv4",
		group: "Internet",
		get title() {
			return m.public_ipv4_address();
		},
		run: async (client) => {
			const { IPAddress } = await client.getWanDetails();
			return IPAddress
				? { status: "ok", detail: IPAddress }
				: { status: "error", detail: m.no_ipv4_address() };
		},
	},
	{
		id: "ipv6",
		group: "Internet",
		title: "IPv6",
		run: async (client) => {
			const { IPv6Address, IPv6DelegatedPrefix } = await client.getWanDetails();
			return IPv6Address || IPv6DelegatedPrefix
				? { status: "ok", detail: IPv6DelegatedPrefix || IPv6Address }
				: {
						status: "warning",
						detail: m.no_ipv6_address(),
						advice: m.the_internet_still_works_over_ipv4_only(),
					};
		},
	},
	{
		id: "dns",
		group: "Internet",
		get title() {
			return m.livebox_dns();
		},
		run: async (client) => {
			const { Address } = await client.getLANConfig();
			const resolver = new Resolver({ timeout: TIMEOUT, tries: 1 });
			resolver.setServers([Address]);
			const start = performance.now();
			try {
				await resolver.resolve4("www.orange.fr");
			} catch {
				return {
					status: "error",
					detail: m.dns_failed({ address: Address, host: "www.orange.fr" }),
					advice: m.sites_dont_open_by_name_restart_the(),
				};
			}
			return {
				status: "ok",
				detail: m.answers_in({ time: Math.round(performance.now() - start) }),
			};
		},
	},
	{
		id: "latency",
		group: "Internet",
		get title() {
			return m.internet_access();
		},
		run: async () => {
			const time = await Promise.any(PUBLIC_HOSTS.map(connectionTime)).catch(
				() => null,
			);
			if (time === null) {
				return {
					status: "error",
					detail: m.no_public_server_answers_from_better_livebox(),
				};
			}
			return time > 100
				? {
						status: "warning",
						detail: m.connects_slowly({ time }),
						advice: m.a_big_download_may_be_filling_the(),
					}
				: { status: "ok", detail: m.connects_in({ time }) };
		},
	},
	{
		id: "wifi",
		get group() {
			return m.local_network();
		},
		title: "Wi-Fi",
		run: async (client) => {
			const wifi = await client.getWifiStatus();
			if (!wifi.Enable) {
				return {
					status: "warning",
					detail: m.the_wi_fi_is_off(),
					advice: m.turn_it_back_on_from_the_wi(),
				};
			}
			return wifi.Status
				? { status: "ok", detail: m.on_and_working() }
				: {
						status: "error",
						detail: m.on_but_not_broadcasting(),
						advice: m.turn_the_wi_fi_off_and_on(),
					};
		},
	},
	{
		id: "dhcp",
		get group() {
			return m.local_network();
		},
		get title() {
			return m.dhcp_addresses();
		},
		run: async (client) => {
			const pool = await client.getDHCPServerPool();
			if (!pool.Enable) {
				return {
					status: "warning",
					detail: m.the_dhcp_server_is_off(),
					advice: m.fine_if_another_device_like_a_pi(),
				};
			}
			const size =
				ipv4ToNumber(pool.MaxAddress) - ipv4ToNumber(pool.MinAddress) + 1;
			const detail = m.leases_used({ leases: pool.LeaseNumberOfEntries, size });
			return pool.LeaseNumberOfEntries >= size * 0.9
				? {
						status: "warning",
						detail,
						advice: m.widen_the_range_on_the_dhcp_page(),
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "firewall",
		get group() {
			return m.security();
		},
		get title() {
			return m.firewall();
		},
		run: async (client) => {
			const [ipv4, ipv6] = await Promise.all([
				client.getFirewallLevel(),
				client.getFirewallIPv6Level(),
			]);
			const names = {
				Low: m.level_low(),
				Medium: m.level_medium(),
				High: m.level_high(),
				Custom: m.level_custom(),
			};
			const detail = m.firewall_levels({
				ipv4: names[ipv4] ?? ipv4,
				ipv6: names[ipv6] ?? ipv6,
			});
			return ipv4 === "Low" || ipv6 === "Low"
				? {
						status: "warning",
						detail,
						advice: m.switch_to_medium_the_default(),
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "exposure",
		get group() {
			return m.security();
		},
		get title() {
			return m.exposure_to_the_internet();
		},
		run: async (client) => {
			const [rules, dmz, upnp] = await Promise.all([
				client.getPortForwarding(),
				client.getDMZ(),
				client.getUpnp(),
			]);
			const host = Object.values(dmz).find((rule) => rule.Enable);
			const open = Object.values(rules).filter((rule) => rule.Enable).length;
			const detail = `${m.active_rules({ count: open })}, ${upnp.Enable ? m.upnp_on() : m.upnp_off()}.`;
			return host
				? {
						status: "warning",
						detail: `${m.exposed_by_dmz({ address: host.DestinationIPAddress })} ${detail}`,
						advice: m.remove_the_dmz_and_forward_only_the(),
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "uptime",
		group: "Livebox",
		get title() {
			return m.stability();
		},
		run: async (client) => {
			const [{ UpTime }, reboots] = await Promise.all([
				client.getDeviceInfo(),
				client.getRebootInfo(),
			]);
			const detail = m.up_since({
				uptime: formatUptime(UpTime),
				count: reboots.WatchdogRebootCounter,
			});
			return UpTime < 3600
				? {
						status: "warning",
						detail,
						advice: m.it_has_just_restarted_if_that_wasnt(),
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "memory",
		group: "Livebox",
		get title() {
			return m.memory();
		},
		run: async (client) => {
			const memory = await client.getMemoryStatus();
			const free = memory.Free + memory.Buffered + memory.Cached;
			const used = Math.round((1 - free / memory.Total) * 100);
			return used > 90
				? {
						status: "warning",
						detail: m.memory_used_percent({ percent: used }),
						advice: m.a_restart_frees_it(),
					}
				: { status: "ok", detail: m.memory_used_percent({ percent: used }) };
		},
	},
];

/** Runs every check on fresh data; one that can't run is reported as unknown. */
export function runDiagnostics(client: LiveboxClient): Promise<Check[]> {
	client.clearCache();
	return Promise.all(
		CHECKS.map(async ({ id, group, title, run }) => {
			try {
				return { id, group, title, ...(await run(client)) };
			} catch (error) {
				return {
					id,
					group,
					title,
					status: "unknown" as const,
					detail: m.check_failed({
						error: error instanceof Error ? error.message : String(error),
					}),
				};
			}
		}),
	);
}
