<script lang="ts" module>
  import type { Component } from "svelte";
  import type { DeviceType } from "#lib/constants/device-types.ts";
  import AndroidIcon from "#lib/components/icons/android.svelte";
  import AppleIcon from "#lib/components/icons/apple.svelte";

  import {
    AntennaIcon,
    BadgeQuestionMarkIcon,
    BotIcon,
    CameraIcon,
    CastIcon,
    EthernetPortIcon,
    GamepadIcon,
    HouseWifiIcon,
    LaptopIcon,
    MonitorIcon,
    NetworkIcon,
    PlayIcon,
    PrinterIcon,
    RouterIcon,
    ServerIcon,
    SmartphoneIcon,
    SpeakerIcon,
    TabletIcon,
    TvIcon,
    WatchIcon,
    WifiIcon,
  } from "@lucide/svelte";

  export const DEVICE_TYPE_ICONS: Record<DeviceType, Component<{ class?: string }>> = {
    "Mobile Android": AndroidIcon,
    "Mobile iOS": AppleIcon,
    Mobile: SmartphoneIcon,
    Phone: SmartphoneIcon,
    Laptop: LaptopIcon,
    Desktop: MonitorIcon,
    Computer: MonitorIcon,
    Tablet: TabletIcon,
    TV: TvIcon,
    "Smart TV": TvIcon,
    "Fire TV": TvIcon,
    "Apple TV": AppleIcon,
    Console: GamepadIcon,
    "Gaming Console": GamepadIcon,
    PlayStation: GamepadIcon,
    Xbox: GamepadIcon,
    Nintendo: GamepadIcon,
    Camera: CameraIcon,
    Speaker: SpeakerIcon,
    "Domestic Robot": BotIcon,
    HOME_SWITCH: EthernetPortIcon,
    Switch: EthernetPortIcon,
    "Set-top Box": AntennaIcon,
    Nas: ServerIcon,
    NAS: ServerIcon,
    Printer: PrinterIcon,
    Router: RouterIcon,
    "Access Point": WifiIcon,
    IoT: HouseWifiIcon,
    "Smart Home": HouseWifiIcon,
    "Media Player": PlayIcon,
    Chromecast: CastIcon,
    Watch: WatchIcon,
    "Smart Watch": WatchIcon,
    Other: BadgeQuestionMarkIcon,
  };
</script>

<script lang="ts">
  import { guessDeviceType } from "#lib/constants/device-types.ts";
  import type { Device } from "#lib/server/api/types.ts";
  import { cn } from "@zedensix/ui/utils";

  type Props = {
    device: Device;
    class?: string;
  };

  let { device, class: className }: Props = $props();

  let iconClass = $derived(cn("w-6 h-6 text-primary", className));

  function iconFor(device: Device): Component<{ class?: string }> {
    const type = device.DeviceType ?? "";
    const name = device.Name?.toLowerCase() ?? "";
    if (type in DEVICE_TYPE_ICONS) return DEVICE_TYPE_ICONS[type as DeviceType];
    if (type.startsWith("repeteurwifi")) return AntennaIcon;
    if (name === "lan" || name.startsWith("eth")) return EthernetPortIcon;
    if (name === "guest" || name.includes("livebox") || type.toLowerCase().includes("sah ap")) return HouseWifiIcon;
    if (name.startsWith("vap")) return NetworkIcon;
    const guess = guessDeviceType(device);
    return guess ? DEVICE_TYPE_ICONS[guess] : BadgeQuestionMarkIcon;
  }

  let Icon = $derived(iconFor(device));
</script>

<Icon class={iconClass} />
