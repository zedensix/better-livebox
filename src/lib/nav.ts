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

export type NavSectionType = {
	title: string;
	items: SectionTab[];
};

export const networkTabs: SectionTab[] = [
	{
		href: "/wan",
		label: "Internet",
		description: "Connexion, adresses publiques et serveurs DNS",
		icon: GlobeIcon,
	},
	{
		href: "/nat",
		label: "Redirection de ports",
		description: "Règles NAT et hôte DMZ",
		icon: ArrowRightLeftIcon,
	},
	{
		href: "/dhcp",
		label: "DHCP",
		description: "Plage d'adresses et baux statiques",
		icon: PlugIcon,
	},
	{
		href: "/firewall",
		label: "Pare-feu",
		description: "Niveau de protection et réponse au ping",
		icon: ShieldIcon,
	},
];

export const moreTabs: SectionTab[] = [
	{
		href: "/speedtest",
		label: "Test de débit",
		description: "Mesurer le débit entre ce navigateur et la Livebox",
		icon: ActivityIcon,
	},
	{
		href: "/diag",
		label: "Diagnostics",
		description: "Lancer et lire les autodiagnostics",
		icon: ClipboardListIcon,
	},
	{
		href: "/apps",
		label: "Applications",
		description: "Clients OAuth et accès à l'API",
		icon: KeyRoundIcon,
	},
	{
		href: "/api/docs",
		label: "Documentation API",
		description: "Les endpoints REST et leur schéma OpenAPI",
		icon: BookOpenIcon,
	},
];

export const settingsTabs: SectionTab[] = [
	{
		href: "/settings/account",
		label: "Compte",
		description: "Thème, mot de passe et passkeys",
		icon: UserRoundIcon,
	},
	{
		href: "/settings/sign-in",
		label: "Connexion",
		description: "Méthodes de connexion et fournisseurs SSO",
		icon: LogInIcon,
	},
	{
		href: "/settings/email",
		label: "E-mail",
		description: "Serveur SMTP pour les liens et codes de connexion",
		icon: MailIcon,
	},
	{
		href: "/settings/livebox",
		label: "Livebox",
		description: "Adresse et mot de passe administrateur de la Livebox",
		icon: RouterIcon,
	},
];

export const sections: NavSectionType[] = [
	{
		title: "Navigation principale",
		items: [
			{
				href: "/",
				label: "Tableau de bord",
				description: "",
				icon: LayoutDashboardIcon,
			},
			{
				href: "/devices",
				label: "Appareils",
				description: "",
				icon: MonitorSpeakerIcon,
			},
			{ href: "/wifi", label: "Réseau Wi-Fi", description: "", icon: WifiIcon },
			...moreTabs.slice(0, 2),
		],
	},
	{ title: "Réseau", items: networkTabs },
	{ title: "Intégrations", items: moreTabs.slice(2) },
	{ title: "Réglages", items: settingsTabs },
];

export const bottomNav: NavItem[] = [
	{ href: "/", label: "Accueil", icon: LayoutDashboardIcon },
	{ href: "/devices", label: "Appareils", icon: MonitorSpeakerIcon },
	{ href: "/wifi", label: "Wi-Fi", icon: WifiIcon },
	{ href: "/network", label: "Réseau", icon: NetworkIcon },
	{ href: "/more", label: "Plus", icon: EllipsisIcon },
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
