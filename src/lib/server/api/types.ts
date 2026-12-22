export interface LiveboxSession {
	contextId: string;
	cookies: string;
}

export interface LiveboxClientOptions {
	baseUrl?: string;
	session?: LiveboxSession;
	/** Called when a call is denied: the session to retry with, or undefined if the current one is still good. */
	renewSession?: (
		deniedContextId: string,
	) => Promise<LiveboxSession | undefined>;
}

export interface DeviceName {
	Name: string;
	Source: string;
}

export interface DeviceService {
	ServiceId: string;
	ServiceType: string;
	ControlURL: string;
	EventSubURL: string;
	SCPDURL: string;
}

export type DiagInfo = {
	DiagExecType: string;
	DiagnosticsState: string;
	Diagnostics: string;
	Results: string;
};

export type Device = {
	Key: string;
	DiscoverySource: string;
	UniqueID: string;
	Name: string;
	OperatingFrequencyBand?: string;
	IPAddress: string;
	IPAddressSource: string;
	InterfaceName?: string;
	AvgSignalStrengthByChain: number;
	DeviceType: string;
	Active: boolean;
	Tags: string;
	FirstSeen: string;
	LastConnection: string;
	LastChanged: string;
	Master: string;
	Type: string;
	Manufacturer: string;
	ManufacturerURL: string;
	ModelDescription: string;
	ModelName: string;
	ModelNumber: string;
	ModelURL: string;
	SerialNumber: string;
	UDN: string;
	UPC: string;
	PresentationURL: string;
	Server: string;
	SSID?: string;
	Index: string;
	Names: DeviceName[];
	DeviceTypes: string[];
	Service: DeviceService[];
	// Additional properties from discovered API
	PhysAddress?: string;
	VendorClassID?: string;
	UserClassID?: string;
	ClientID?: string;
	OUI?: string;
	DHCPOption55?: string;
	Location?: string;
	Layer2Interface?: string;
	MACVendor?: string;
	Owner?: string;
	SignalStrength?: number;
	SignalNoiseRatio?: number;
	LastDataDownlinkRate?: number;
	LastDataUplinkRate?: number;
	EncryptionMode?: string;
	LinkBandwidth?: string;
	SecurityModeEnabled?: string;
	HtCapabilities?: string;
	VhtCapabilities?: string;
	HeCapabilities?: string;
	PairwiseAKM?: string;
	VendorCapabilities?: string;
	SupportedMCS?: string;
	AuthenticationState?: boolean;
	OperatingStandard?: string;
	MaxBandwidthSupported?: string;
	MaxDownlinkRateSupported?: number;
	MaxDownlinkRateReached?: number;
	DownlinkMCS?: number;
	DownlinkBandwidth?: number;
	DownlinkShortGuard?: boolean;
	UplinkMCS?: number;
	UplinkBandwidth?: number;
	UplinkShortGuard?: boolean;
	MaxUplinkRateSupported?: number;
	MaxUplinkRateReached?: number;
	MaxTxSpatialStreamsSupported?: number;
	MaxRxSpatialStreamsSupported?: number;
	SSWSta?: {
		AssociationMACAddress: string;
		SupportedStandards: string;
		Supports24GHz: boolean;
		Supports5GHz: boolean;
		Supports6GHz: boolean;
		ReconnectClass: string;
		FailedSteerCount: number;
		SuccessSteerCount: number;
		AvgSteeringTime: number;
		SupportedUNIIBands: string;
		VendorSpecificElementOUIList: string;
		SupportedRadioStandards: string;
		SupportedMLOModes: string;
		MaxNumberOfAffiliatedSta: number;
	};
};

export interface WifiStatus {
	RegulatoryAuthorization6GHz: boolean;
	EnableTarget: string;
	Enable: boolean;
	DisableLocalWiFi: boolean;
	TempEnable: boolean;
	Status: boolean;
	TargetStatus: boolean;
	ReadOnlyStatus: boolean;
	PairingStatus: string;
	Scheduler: boolean;
	SchedulingOverride: boolean;
	SchedulingEnabled: boolean;
	SchedulingActivationTimeSlots: string;
	ConfigurationMode: boolean;
	EnableRadioWhenCombined: boolean;
	WPSEnable: boolean;
	TriggerAutoChannelSelection: boolean;
	WPSMode: string;
	CurrentState: string;
	VAPsEnabled: boolean;
	CurrentBackhaul: string;
	AddOnModeState: string;
	PINCode: string;
	AllowButtonDisable: boolean;
}

export type MemoryStatus = {
	Total: number;
	Free: number;
	Buffered: number;
	Cached: number;
};

export type LanConfig = {
	Address: string;
	Netmask: string;
	DHCPEnable: boolean;
	DHCPMinAddress: string;
	DHCPMaxAddress: string;
	LeaseTime: number;
};

export interface WSQueryProps {
	service: string;
	method?: string;
	parameters?: Record<string, unknown>;
}

// ============================================
// Discovered API Response Types
// ============================================

export type NMCConfig = {
	WanModeList: string;
	WanMode: string;
	Username: string;
	FactoryResetScheduled: boolean;
	ConnectionError: boolean;
	DefaultsLoaded: boolean;
	ProvisioningState: "reset" | "upgrade" | "restore" | "done";
	OfferType: "Res" | "Pro";
	OfferName: string;
	IPTVMode: "Dedicated" | "Internet";
};

export type RebootInfo = {
	Flush: boolean;
	BootCounter: number;
	WatchdogRebootCounter: number;
	RebootSinceLastUpgrade: number;
	RebootMaxDuration: number;
	ForceRebootDuration: number;
};

export type GuestWifiStatus = {
	Enable: boolean;
	WifiGuestKeyConfig: boolean;
	Status: "Disabled" | "Enabled";
	ActivationTimeout: number;
	StartTime: string;
	ValidTime: string;
};

export type WlanMibs = {
	base: Record<string, { Enable: boolean; LLIntf?: Record<string, unknown> }>;
	wlanradio: Record<
		string,
		{
			OperatingFrequencyBand?: string;
			Channel: number;
			AutoChannelEnable: boolean;
			PossibleChannels?: string;
		}
	>;
	wlanvap: Record<
		string,
		{ SSID: string; Security?: { ModeEnabled?: string } }
	>;
};

export type WifiNetwork = {
	id: string;
	radio: string;
	band: string;
	ssid: string;
	enabled: boolean;
	security: string | null;
	channel: number;
	autoChannel: boolean;
	possibleChannels: number[];
};

export type DeviceSchedule = {
	ID: string;
	name: string;
	enable: boolean;
	base: string;
	def: string;
	stateMode: string;
	override: string;
	temporaryOverride: boolean;
	value: string;
	schedule: unknown[];
	device: string;
	target: string[];
};

export type UpnpConfig = { Enable: boolean; FriendlyName: string };

export type FirewallConfig = {
	ExcludedOriginsPCP: string;
	UpnpPortForwardingStatus: boolean;
	UpnpPortForwardingEnable: boolean;
	ChainNumberOfEntries: number;
	ProtocolForwardingNumberOfEntries: number;
	PinholeNumberOfEntries: number;
	ListNumberOfEntries: number;
};

export type PortForwardingRule = {
	Id: string;
	Origin: string;
	Description: string;
	Status: "Disabled" | "Enabled";
	SourceInterface: string;
	Protocol: string;
	ExternalPort: string;
	InternalPort: string;
	SourcePrefix: string;
	DestinationIPAddress: string;
	DestinationMACAddress: string;
	LeaseDuration: number;
	HairpinNAT: boolean;
	SymmetricSNAT: boolean;
	UPnPV1Compat: boolean;
	Enable: boolean;
};

export type DHCPServerPool = {
	Enable: boolean;
	Authoritative: boolean;
	Name: string;
	Status: "Disabled" | "Enabled";
	Allocation: string;
	PersistentLeases: boolean;
	LeasesOnHold: boolean;
	ARPProtect: boolean;
	Interface: string;
	DSCPMark: number;
	MinAddress: string;
	MaxAddress: string;
	SubnetMask: string;
	IPRouters: string;
	Server: string;
	MinLeaseTime: number;
	LeaseTime: number;
	MaxLeaseTime: number;
	DNSServers: string;
	NTPServers: string;
	DomainName: string;
	Unnumbered: boolean;
	IncludeOption125: boolean;
	Flags: number;
	ServerHostName: string;
	FileName: string;
	LeaseNumberOfEntries: number;
	OptionNumberOfEntries: number;
	RuleNumberOfEntries: number;
	StaticAddressNumberOfEntries: number;
};

export type DHCPServerConfig = {
	Enable: boolean;
	VerifyFirst: boolean;
	TrustClient: boolean;
	RtBehaviour: string;
	AckInform: boolean;
	PoolNumberOfEntries: number;
};

export type NetworkInterface = {
	Name: string;
	Enable: boolean;
	Status: boolean;
	Flags: string;
	Alias: string;
};

export type WanDetails = {
	WanState: string;
	LinkType: string;
	LinkState: string;
	MACAddress: string;
	Protocol: string;
	ConnectionState: string;
	LastConnectionError: string;
	IPAddress: string;
	RemoteGateway: string;
	DNSServers: string;
	IPv6Address: string;
	IPv6DelegatedPrefix: string;
	ConnectionStateIPv6: string;
	LastConnectionErrorIPv6: string;
	RemoteGatewayIPv6: string;
};

export type StaticLease = {
	IPAddress: string;
	MACAddress: string;
	LeasePath: string;
};

export type DMZRule = {
	SourceInterface: string;
	DestinationIPAddress: string;
	SourcePrefix: string;
	Status: string;
	Enable: boolean;
};

export type FirewallLevel = "Low" | "Medium" | "High" | "Custom";

export type PingResponse = { enableIPv4: boolean; enableIPv6: boolean };

export type PortForwardingInput = {
	description: string;
	protocol: "tcp" | "udp" | "both";
	externalPort: string;
	internalPort: string;
	destinationIPAddress: string;
	sourcePrefix?: string;
	enabled: boolean;
};
