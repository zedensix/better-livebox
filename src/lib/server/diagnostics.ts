import { Resolver } from "node:dns/promises";
import { connect } from "node:net";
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
		title: "Liaison Orange",
		run: async (client) => {
			const wan = await client.getWanDetails();
			if (isUp(wan.WanState)) {
				return { status: "ok", detail: `Connectée en ${wan.LinkType}.` };
			}
			return isUp(wan.LinkState)
				? {
						status: "error",
						detail: `La ligne est là, mais la session ne s'ouvre pas (${wan.LastConnectionError || wan.ConnectionState}).`,
						advice:
							"Redémarrez la Livebox ; si ça persiste, appelez Orange au 3900.",
					}
				: {
						status: "error",
						detail: "Aucun signal sur la ligne.",
						advice:
							"Vérifiez le câble fibre ou ADSL, puis les pannes signalées par Orange.",
					};
		},
	},
	{
		id: "ipv4",
		group: "Internet",
		title: "Adresse IPv4 publique",
		run: async (client) => {
			const { IPAddress } = await client.getWanDetails();
			return IPAddress
				? { status: "ok", detail: IPAddress }
				: { status: "error", detail: "Aucune adresse IPv4." };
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
						detail: "Aucune adresse IPv6.",
						advice: "Internet marche quand même, en IPv4 seulement.",
					};
		},
	},
	{
		id: "dns",
		group: "Internet",
		title: "DNS de la Livebox",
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
					detail: `${Address} ne résout pas www.orange.fr.`,
					advice:
						"Les sites ne s'ouvrent pas par leur nom : redémarrez la Livebox, ou réglez un autre DNS sur vos appareils.",
				};
			}
			return {
				status: "ok",
				detail: `Répond en ${Math.round(performance.now() - start)} ms.`,
			};
		},
	},
	{
		id: "latency",
		group: "Internet",
		title: "Accès à internet",
		run: async () => {
			const time = await Promise.any(PUBLIC_HOSTS.map(connectionTime)).catch(
				() => null,
			);
			if (time === null) {
				return {
					status: "error",
					detail: "Aucun serveur public ne répond depuis Better Livebox.",
				};
			}
			return time > 100
				? {
						status: "warning",
						detail: `Connexion en ${time} ms, c'est lent.`,
						advice: "Un gros téléchargement sature peut-être la ligne.",
					}
				: { status: "ok", detail: `Connexion en ${time} ms.` };
		},
	},
	{
		id: "wifi",
		group: "Réseau local",
		title: "Wi-Fi",
		run: async (client) => {
			const wifi = await client.getWifiStatus();
			if (!wifi.Enable) {
				return {
					status: "warning",
					detail: "Le Wi-Fi est coupé.",
					advice: "Réactivez-le depuis la page Wi-Fi.",
				};
			}
			return wifi.Status
				? { status: "ok", detail: "Activé et en service." }
				: {
						status: "error",
						detail: "Activé, mais il n'émet pas.",
						advice: "Coupez puis réactivez le Wi-Fi, ou redémarrez la Livebox.",
					};
		},
	},
	{
		id: "dhcp",
		group: "Réseau local",
		title: "Adresses DHCP",
		run: async (client) => {
			const pool = await client.getDHCPServerPool();
			if (!pool.Enable) {
				return {
					status: "warning",
					detail: "Le serveur DHCP est coupé.",
					advice:
						"Normal si un autre appareil, comme un Pi-hole, distribue les adresses.",
				};
			}
			const size =
				ipv4ToNumber(pool.MaxAddress) - ipv4ToNumber(pool.MinAddress) + 1;
			const detail = `${pool.LeaseNumberOfEntries} baux pour ${size} adresses.`;
			return pool.LeaseNumberOfEntries >= size * 0.9
				? {
						status: "warning",
						detail,
						advice: "Agrandissez la plage sur la page DHCP.",
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "firewall",
		group: "Sécurité",
		title: "Pare-feu",
		run: async (client) => {
			const [ipv4, ipv6] = await Promise.all([
				client.getFirewallLevel(),
				client.getFirewallIPv6Level(),
			]);
			const names = {
				Low: "faible",
				Medium: "moyen",
				High: "élevé",
				Custom: "personnalisé",
			};
			const detail = `IPv4 ${names[ipv4] ?? ipv4}, IPv6 ${names[ipv6] ?? ipv6}.`;
			return ipv4 === "Low" || ipv6 === "Low"
				? {
						status: "warning",
						detail,
						advice: "Passez au niveau moyen, le réglage d'origine.",
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "exposure",
		group: "Sécurité",
		title: "Ouverture sur internet",
		run: async (client) => {
			const [rules, dmz, upnp] = await Promise.all([
				client.getPortForwarding(),
				client.getDMZ(),
				client.getUpnp(),
			]);
			const host = Object.values(dmz).find((rule) => rule.Enable);
			const open = Object.values(rules).filter((rule) => rule.Enable).length;
			const detail = `${open} ${open > 1 ? "redirections actives" : "redirection active"}, UPnP ${upnp.Enable ? "activé" : "coupé"}.`;
			return host
				? {
						status: "warning",
						detail: `${host.DestinationIPAddress} est en DMZ, entièrement exposé. ${detail}`,
						advice: "Retirez la DMZ et ne redirigez que les ports nécessaires.",
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "uptime",
		group: "Livebox",
		title: "Stabilité",
		run: async (client) => {
			const [{ UpTime }, reboots] = await Promise.all([
				client.getDeviceInfo(),
				client.getRebootInfo(),
			]);
			const detail = `Allumée depuis ${formatUptime(UpTime)}, ${reboots.WatchdogRebootCounter} redémarrage(s) sur plantage au total.`;
			return UpTime < 3600
				? {
						status: "warning",
						detail,
						advice:
							"Elle vient de redémarrer : si ce n'est pas vous, surveillez l'alimentation.",
					}
				: { status: "ok", detail };
		},
	},
	{
		id: "memory",
		group: "Livebox",
		title: "Mémoire",
		run: async (client) => {
			const memory = await client.getMemoryStatus();
			const free = memory.Free + memory.Buffered + memory.Cached;
			const used = Math.round((1 - free / memory.Total) * 100);
			return used > 90
				? {
						status: "warning",
						detail: `${used} % utilisée.`,
						advice: "Un redémarrage la libère.",
					}
				: { status: "ok", detail: `${used} % utilisée.` };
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
					detail: `Vérification impossible : ${error instanceof Error ? error.message : String(error)}`,
				};
			}
		}),
	);
}
