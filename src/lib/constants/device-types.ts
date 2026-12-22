export const DEVICE_TYPES = [
	"Mobile Android",
	"Mobile iOS",
	"Mobile",
	"Laptop",
	"Desktop",
	"Tablet",
	"TV",
	"Smart TV",
	"Console",
	"Camera",
	"Domestic Robot",
	"HOME_SWITCH",
	"Set-top Box",
	"Nas",
	"Computer",
	"Phone",
	"Speaker",
	"Printer",
	"IoT",
	"Smart Home",
	"Router",
	"Access Point",
	"Switch",
	"NAS",
	"Media Player",
	"Chromecast",
	"Apple TV",
	"Fire TV",
	"Gaming Console",
	"PlayStation",
	"Xbox",
	"Nintendo",
	"Watch",
	"Smart Watch",
	"Other",
] as const;

export type DeviceType = (typeof DEVICE_TYPES)[number];

// Types the Livebox gives when it doesn't know better: categorizing may replace them.
export const GENERIC_DEVICE_TYPES = new Set([
	"",
	"Computer",
	"Mobile",
	"Phone",
	"Other",
]);

// Lowercase, accentless word starts (a trailing space asks for the whole word), tried in this
// order: the first type with a hit wins, so the specific ones (watch, tablet) come before
// the broad ones (android, galaxy).
const KEYWORDS: Partial<Record<DeviceType, string[]>> = {
	"Smart Watch": ["watch", "sm r", "fitbit", "garmin"],
	"Apple TV": ["apple tv", "appletv"],
	Chromecast: ["chromecast"],
	"Fire TV": ["fire tv", "firetv"],
	PlayStation: ["playstation", "ps4", "ps5"],
	Xbox: ["xbox"],
	Nintendo: ["nintendo"],
	"Set-top Box": ["decodeur", "set top", "settop", "tv box", "shield"],
	TV: ["tv", "tele ", "television", "bravia", "webos", "tizen", "roku"],
	Tablet: ["ipad", "tablet", "galaxy tab", "sm t", "sm x", "kindle"],
	"Mobile iOS": ["iphone"],
	Laptop: [
		"macbook",
		"laptop",
		"thinkpad",
		"zenbook",
		"vivobook",
		"ideapad",
		"elitebook",
		"latitude",
		"chromebook",
		"xps",
	],
	Desktop: [
		"imac",
		"mac mini",
		"macmini",
		"mac studio",
		"desktop",
		"workstation",
	],
	"Mobile Android": [
		"android",
		"pixel",
		"galaxy",
		"sm ",
		"oneplus",
		"xiaomi",
		"redmi",
		"poco",
		"huawei",
		"oppo",
		"honor",
		"motorola",
	],
	Mobile: ["telephone", "phone", "mobile", "portable "],
	Printer: [
		"printer",
		"imprimante",
		"epson",
		"canon",
		"brother",
		"laserjet",
		"deskjet",
		"officejet",
	],
	Camera: [
		"camera",
		"webcam",
		"ipcam",
		"arlo",
		"doorbell",
		"sonnette",
		"babyphone",
	],
	Speaker: [
		"speaker",
		"enceinte",
		"sonos",
		"homepod",
		"echo",
		"nest mini",
		"nest audio",
		"google home",
	],
	"Domestic Robot": [
		"robot",
		"aspirateur",
		"roomba",
		"roborock",
		"dreame",
		"ecovacs",
		"deebot",
		"vacuum",
		"tondeuse",
		"mower",
	],
	Nas: [
		"nas",
		"synology",
		"diskstation",
		"qnap",
		"truenas",
		"unraid",
		"homelab",
		"server",
		"serveur",
		"proxmox",
		"raspberry",
	],
	"Access Point": ["repeteur", "repeater", "extender", "access point", "borne"],
	Router: ["router", "routeur"],
	Switch: ["switch"],
	"Smart Home": [
		"hue",
		"bridge",
		"tado",
		"netatmo",
		"nest",
		"shelly",
		"tapo",
		"meross",
		"sonoff",
		"tuya",
		"esp ",
		"thermostat",
		"prise",
		"plug",
		"ampoule",
		"bulb",
	],
};

function words(text: string): string {
	return ` ${text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")} `;
}

// Guesses a type from what the device says about itself, its name first.
export function guessDeviceType(device: {
	Name?: string;
	ModelName?: string;
	VendorClassID?: string;
}): DeviceType | undefined {
	for (const text of [device.Name, device.ModelName, device.VendorClassID]) {
		if (!text) continue;
		const haystack = words(text);
		for (const [type, keywords] of Object.entries(KEYWORDS)) {
			if (keywords.some((keyword) => haystack.includes(` ${keyword}`)))
				return type as DeviceType;
		}
	}
	return undefined;
}
