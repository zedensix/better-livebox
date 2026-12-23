import {
	ActivityIcon,
	ArrowRightLeftIcon,
	BookOpenIcon,
	ClipboardListIcon,
	EllipsisIcon,
	GlobeIcon,
	KeyRoundIcon,
	LayoutDashboardIcon,
	LogInIcon,
	MailIcon,
	MonitorSpeakerIcon,
	NetworkIcon,
	PlugIcon,
	RouterIcon,
	ShieldIcon,
	UserRoundIcon,
	WifiIcon,
} from "@lucide/svelte";
import type { NavItem } from "@zedensix/ui/blocks/bottom-nav";
import type { SectionTab } from "@zedensix/ui/blocks/nav-cards";
import * as m from "#lib/paraglide/messages.js";

export type NavSectionType = {
	title: string;
	items: SectionTab[];
};

export const networkTabs: SectionTab[] = [
	{
		href: "/wan",
		label: "Internet",
		get description() {
			return m.connection_public_addresses_and_dns_servers();
		},
		icon: GlobeIcon,
	},
	{
		href: "/nat",
		get label() {
			return m.port_forwarding();
		},
		get description() {
			return m.nat_rules_upnp_and_dmz_host();
		},
		icon: ArrowRightLeftIcon,
	},
	{
		href: "/dhcp",
		label: "DHCP",
		get description() {
			return m.address_range_and_static_leases();
		},
		icon: PlugIcon,
	},
	{
		href: "/firewall",
		get label() {
			return m.firewall();
		},
		get description() {
			return m.protection_level_and_answer_to_ping();
		},
		icon: ShieldIcon,
	},
];

export const moreTabs: SectionTab[] = [
	{
		href: "/speedtest",
		get label() {
			return m.speed_test();
		},
		get description() {
			return m.measure_the_speed_between_this_browser_and();
		},
		icon: ActivityIcon,
	},
	{
		href: "/diag",
		label: "Diagnostics",
		get description() {
			return m.check_the_internet_the_wi_fi_and();
		},
		icon: ClipboardListIcon,
	},
	{
		href: "/apps",
		label: "Applications",
		get description() {
			return m.oauth_clients_and_api_access();
		},
		icon: KeyRoundIcon,
	},
	{
		href: "/api/docs",
		get label() {
			return m.api_reference();
		},
		get description() {
			return m.the_rest_endpoints_and_their_openapi_schema();
		},
		icon: BookOpenIcon,
	},
];

export const settingsTabs: SectionTab[] = [
	{
		href: "/settings/account",
		get label() {
			return m.account();
		},
		get description() {
			return m.theme_language_password_and_passkeys();
		},
		icon: UserRoundIcon,
	},
	{
		href: "/settings/sign-in",
		get label() {
			return m.sign_in_title();
		},
		get description() {
			return m.sign_in_methods_and_sso_providers();
		},
		icon: LogInIcon,
	},
	{
		href: "/settings/email",
		get label() {
			return m.email();
		},
		get description() {
			return m.smtp_server_for_sign_in_links_and();
		},
		icon: MailIcon,
	},
	{
		href: "/settings/livebox",
		label: "Livebox",
		get description() {
			return m.administrator_access_and_restart();
		},
		icon: RouterIcon,
	},
];

export const sections: NavSectionType[] = [
	{
		get title() {
			return m.main_navigation();
		},
		items: [
			{
				href: "/",
				get label() {
					return m.dashboard();
				},
				description: "",
				icon: LayoutDashboardIcon,
			},
			{
				href: "/devices",
				get label() {
					return m.devices();
				},
				description: "",
				icon: MonitorSpeakerIcon,
			},
			{
				href: "/wifi",
				get label() {
					return m.wi_fi_network();
				},
				description: "",
				icon: WifiIcon,
			},
			...moreTabs.slice(0, 2),
		],
	},
	{
		get title() {
			return m.network();
		},
		items: networkTabs,
	},
	{
		get title() {
			return m.integrations();
		},
		items: moreTabs.slice(2),
	},
	{
		get title() {
			return m.settings();
		},
		items: settingsTabs,
	},
];

export const bottomNav: NavItem[] = [
	{
		href: "/",
		get label() {
			return m.home();
		},
		icon: LayoutDashboardIcon,
	},
	{
		href: "/devices",
		get label() {
			return m.devices();
		},
		icon: MonitorSpeakerIcon,
	},
	{ href: "/wifi", label: "Wi-Fi", icon: WifiIcon },
	{
		href: "/network",
		get label() {
			return m.network();
		},
		icon: NetworkIcon,
	},
	{
		href: "/more",
		get label() {
			return m.more();
		},
		icon: EllipsisIcon,
	},
];

const networkPaths = networkTabs.map((tab) => tab.href);
const morePaths = [...moreTabs, ...settingsTabs].map((tab) => tab.href);

const under = (pathname: string, href: string) =>
	pathname === href || pathname.startsWith(`${href}/`);

export function isBottomNavActive(pathname: string, href: string): boolean {
	if (href === "/") return pathname === "/";
	if (href === "/network")
		return [href, ...networkPaths].some((path) => under(pathname, path));
	if (href === "/more")
		return [href, "/settings", ...morePaths].some((path) =>
			under(pathname, path),
		);
	return under(pathname, href);
}
