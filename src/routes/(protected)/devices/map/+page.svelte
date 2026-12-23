<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { WifiIcon } from "@lucide/svelte";
  import LastUpdate from "#lib/components/last-update.svelte";
  import DeviceIcon from "#lib/components/device-icon.svelte";
  import type { Device } from "#lib/server/api/types.ts";

  setPageTitle(m.device_map(), "/devices");

  const { data } = $props();

  function getSignalQuality(signalStrength: number): {
    ring: number;
    label: string;
    color: string;
  } {
    if (signalStrength >= -50) {
      return { ring: 0, label: m.signal_excellent(), color: "bg-green-500" };
    }
    if (signalStrength >= -60) {
      return { ring: 1, label: m.signal_good(), color: "bg-blue-500" };
    }
    if (signalStrength >= -70) {
      return { ring: 2, label: m.signal_fair(), color: "bg-yellow-500" };
    }
    return { ring: 3, label: m.signal_weak(), color: "bg-red-500" };
  }

  // Radius in % of the map, and how many icons fit side by side on a phone.
  const RINGS = [
    { radius: 15, capacity: 8 },
    { radius: 25, capacity: 14 },
    { radius: 35, capacity: 20 },
    { radius: 45, capacity: 26 },
  ];

  /** One ring per signal quality; a full ring spills onto the next one out. */
  function placeDevices(devices: Device[]) {
    const rings: Device[][] = RINGS.map(() => []);
    for (const device of devices.toSorted((a, b) => b.SignalStrength! - a.SignalStrength!)) {
      const wanted = getSignalQuality(device.SignalStrength!).ring;
      const free = rings.findIndex((ring, index) => index >= wanted && ring.length < RINGS[index]!.capacity);
      rings[free === -1 ? RINGS.length - 1 : free]!.push(device);
    }
    return rings.flatMap((ring, index) =>
      ring.map((device, position) => {
        const angle = (position / ring.length) * 2 * Math.PI + index * 0.7;
        const radius = RINGS[index]!.radius;
        return { device, x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
      }),
    );
  }

  const placed = $derived(placeDevices(data.wifiDevices));
</script>

<LastUpdate />

<!-- Signal strength legend -->
<div class="flex gap-6 mb-8 p-4 bg-card border rounded-xl flex-wrap">
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-green-500"></div>
    <span class="text-sm font-medium">{m.excellent_30_to_50_dbm()}</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-blue-500"></div>
    <span class="text-sm font-medium">{m.good_50_to_60_dbm()}</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-yellow-500"></div>
    <span class="text-sm font-medium">{m.fair_60_to_70_dbm()}</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-red-500"></div>
    <span class="text-sm font-medium">{m.weak_range()}</span>
  </div>
</div>

{#if data.wifiDevices.length === 0}
  <div class="p-12 text-center border-2 border-dashed rounded-2xl bg-card">
    <div
      class="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-8 h-8 text-muted-foreground"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M5 12.55a11 11 0 0 1 14.08 0" />
        <path d="M1.42 9a16 16 0 0 1 21.16 0" />
        <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
        <line x1="12" x2="12.01" y1="20" y2="20" />
      </svg>
    </div>
    <p class="text-lg font-medium text-muted-foreground">
      {m.no_wi_fi_device_connected()}
    </p>
  </div>
{:else}
  <div class="bg-card relative aspect-square w-full overflow-hidden rounded-2xl border-2 shadow-lg md:aspect-auto md:h-[75vh] md:min-h-144">
    <svg class="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {#each RINGS as { radius } (radius)}
        <circle cx="50" cy="50" r={radius} class="stroke-primary/20 fill-none stroke-2" vector-effect="non-scaling-stroke" />
      {/each}
      {#each placed as { device, x, y } (device.Key)}
        <line
          x1="50"
          y1="50"
          x2={x}
          y2={y}
          class="stroke-current opacity-30"
          stroke-dasharray="4,4"
          vector-effect="non-scaling-stroke"
        />
      {/each}
    </svg>

    <div
      class="bg-primary text-primary-foreground absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full shadow-lg md:size-20"
      role="img"
      aria-label="Livebox"
    >
      <WifiIcon class="size-6 md:size-10" />
    </div>

    {#each placed as { device, x, y } (device.Key)}
      {@const quality = getSignalQuality(device.SignalStrength!)}
      <a
        href="/devices/{device.Key}"
        aria-label={m.device_signal({ name: device.Name || m.unnamed_device(), quality: quality.label })}
        class="group absolute -translate-1/2 hover:z-50 focus-visible:z-50"
        style="left: {x}%; top: {y}%;"
      >
        <div
          class="flex size-8 items-center justify-center rounded-full p-1.5 text-white shadow-lg transition-transform hover:scale-110 md:size-12 md:p-2.5 {quality.color}"
        >
          <DeviceIcon {device} class="size-full text-white" />
        </div>
        <div
          class="bg-popover text-popover-foreground absolute left-1/2 hidden min-w-max -translate-x-1/2 rounded-lg border p-3 shadow-xl group-hover:block group-focus-visible:block {y >
          50
            ? 'bottom-full mb-2'
            : 'top-full mt-2'}"
        >
          <p class="mb-1 text-sm font-semibold">{device.Name || m.unnamed_device()}</p>
          <p class="text-muted-foreground mb-2 text-xs">{device.DeviceType}</p>
          <p class="text-xs">{device.SignalStrength} dBm ({quality.label})</p>
          <p class="text-muted-foreground text-xs">{device.OperatingFrequencyBand}</p>
        </div>
      </a>
    {/each}
  </div>

  <!-- Device list below map -->
  <div class="mt-8">
    <h2 class="text-xl font-semibold mb-4">
      {m.wifi_devices_count({ count: data.wifiDevices.length })}
    </h2>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4">
      {#each data.wifiDevices as device}
        {@const quality = getSignalQuality(device.SignalStrength!)}

        <a
          href="/devices/{device.Key}"
          class="p-4 border rounded-lg hover:border-primary transition-colors bg-card"
        >
          <div class="flex items-start gap-3">
            <div
              class="w-10 h-10 rounded-full {quality.color} p-2 text-white flex items-center justify-center shrink-0"
            >
              <DeviceIcon {device} class="w-6 h-6 text-white" />
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold truncate">
                {device.Name || m.unnamed_device()}
              </h3>
              <p class="text-sm text-muted-foreground">
                {device.DeviceType}
              </p>
              <div class="flex items-center gap-2 mt-1">
                <div class="w-2 h-2 rounded-full {quality.color}"></div>
                <span class="text-xs">{device.SignalStrength} dBm</span>
                <span class="text-xs text-muted-foreground"
                  >• {device.OperatingFrequencyBand}</span
                >
              </div>
            </div>
          </div>
        </a>
      {/each}
    </div>
  </div>
{/if}
