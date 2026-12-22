export const PROTOCOLS: Record<string, string> = {
	"6": "TCP",
	"17": "UDP",
	"6,17": "TCP/UDP",
};

export const protocolOf = (numbers: string): "tcp" | "udp" | "both" =>
	numbers === "6" ? "tcp" : numbers === "17" ? "udp" : "both";
