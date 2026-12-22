<script lang="ts">
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { ArrowLeftIcon } from "@lucide/svelte";
  import LastUpdate from "#lib/components/last-update.svelte";
  import DeviceIcon from "#lib/components/device-icon.svelte";
  import type { Device } from "#lib/server/api/types.ts";

  setPageTitle("Carte des appareils");

  const { data } = $props();

  // Signal strength to distance mapping (approximate)
  // Better signal (closer to 0) = closer to router
  function getDistanceFromSignal(signalStrength: number): number {
    // Convert dBm to approximate distance (0-100%)
    // -30 dBm = excellent (10%)
    // -50 dBm = good (30%)
    // -70 dBm = fair (60%)
    // -90 dBm = poor (90%)
    const normalized = Math.min(
      100,
      Math.max(0, ((signalStrength + 30) / -60) * 100),
    );
    return normalized;
  }

  function getSignalQuality(signalStrength: number): {
    label: string;
    color: string;
  } {
    if (signalStrength >= -50) {
      return { label: "Excellent", color: "bg-green-500" };
    }
    if (signalStrength >= -60) {
      return { label: "Bon", color: "bg-blue-500" };
    }
    if (signalStrength >= -70) {
      return { label: "Moyen", color: "bg-yellow-500" };
    }
    return { label: "Faible", color: "bg-red-500" };
  }

  // Position devices in a circle around the router
  function getDevicePosition(device: Device, index: number, total: number) {
    const distance = getDistanceFromSignal(device.SignalStrength!);
    const angle = (index / total) * 2 * Math.PI;

    // Calculate position in percentage (50% = center)
    const x = 50 + (distance / 2) * Math.cos(angle);
    const y = 50 + (distance / 2) * Math.sin(angle);

    return { x, y, distance };
  }
</script>

<LastUpdate />

<a
  href="/devices"
  class="text-sm underline text-gray-600 mb-4 inline-block hover:text-gray-900 transition-colors"
>
  <ArrowLeftIcon class="w-4 h-4 inline-block mr-1" />
  Retour à la liste des appareils
</a>

<!-- Signal strength legend -->
<div class="flex gap-6 mb-8 p-4 bg-card border rounded-xl flex-wrap">
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-green-500"></div>
    <span class="text-sm font-medium">Excellent (-30 à -50 dBm)</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-blue-500"></div>
    <span class="text-sm font-medium">Bon (-50 à -60 dBm)</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-yellow-500"></div>
    <span class="text-sm font-medium">Moyen (-60 à -70 dBm)</span>
  </div>
  <div class="flex items-center gap-2">
    <div class="w-4 h-4 rounded-full bg-red-500"></div>
    <span class="text-sm font-medium">Faible (&lt; -70 dBm)</span>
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
      Aucun appareil WiFi connecté
    </p>
  </div>
{:else}
  <!-- Map container -->
  <div
    class="relative w-full aspect-square max-w-4xl mx-auto overflow-hidden rounded-2xl shadow-lg border-2 bg-card"
  >
    <!-- Concentric circles -->
    <div class="absolute inset-0 flex items-center justify-center">
      {#each [{ size: 95, opacity: 0.2 }, { size: 75, opacity: 0.25 }, { size: 55, opacity: 0.3 }, { size: 35, opacity: 0.35 }] as circle}
        <div
          class="absolute rounded-full border-2 border-primary/30"
          style="width: {circle.size}%; height: {circle.size}%; opacity: {circle.opacity};"
        ></div>
      {/each}
    </div>

    <!-- Router at center -->
    <div
      class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
    >
      <div
        class="bg-primary text-primary-foreground p-5 rounded-full shadow-lg"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-10 h-10"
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
      <p class="text-sm text-center mt-2 font-semibold">Routeur</p>
    </div>

    <!-- Devices positioned by signal strength -->
    {#each data.wifiDevices as device, index}
      {@const position = getDevicePosition(
        device,
        index,
        data.wifiDevices.length,
      )}
      {@const quality = getSignalQuality(device.SignalStrength!)}
      <div
        class="absolute group cursor-pointer z-10 hover:z-50"
        style="left: {position.x}%; top: {position.y}%; transform: translate(-50%, -50%);"
      >
        <!-- Connection line to router -->
        <svg
          class="absolute top-1/2 left-1/2 pointer-events-none -z-10 opacity-30"
          style="width: 200%; height: 200%; overflow: visible;"
        >
          <line
            x1="50%"
            y1="50%"
            x2="{50 - (position.x - 50)}%"
            y2="{50 - (position.y - 50)}%"
            stroke="currentColor"
            stroke-width="1"
            stroke-dasharray="4,4"
          />
        </svg>

        <!-- Device icon -->
        <div
          class="w-12 h-12 rounded-full {quality.color} p-2.5 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-110"
        >
          <DeviceIcon {device} class="w-full h-full text-white" />
        </div>

        <!-- Device info tooltip -->
        <div
          class="absolute left-1/2 -translate-x-1/2 top-full mt-2 hidden group-hover:block z-30 min-w-max"
        >
          <div
            class="bg-popover text-popover-foreground p-3 rounded-lg shadow-xl border"
          >
            <p class="font-semibold text-sm mb-1">
              {device.Name || "Appareil sans nom"}
            </p>
            <p class="text-xs text-muted-foreground mb-2">
              {device.DeviceType}
            </p>
            <div class="flex items-center gap-2 text-xs mb-1">
              <div class="w-2 h-2 rounded-full {quality.color}"></div>
              <span>{device.SignalStrength} dBm ({quality.label})</span>
            </div>
            <p class="text-xs text-muted-foreground">
              {device.OperatingFrequencyBand}
              {#if device.SSWSta}
                {#if device.SSWSta.Supports24GHz && device.SSWSta.Supports5GHz && device.SSWSta.Supports6GHz}
                  (Tri-bande)
                {:else if device.SSWSta.Supports24GHz && device.SSWSta.Supports5GHz}
                  (Bi-bande)
                {/if}
              {/if}
            </p>
          </div>
        </div>
      </div>
    {/each}
  </div>

  <!-- Device list below map -->
  <div class="mt-8">
    <h2 class="text-xl font-semibold mb-4">
      Appareils WiFi ({data.wifiDevices.length})
    </h2>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                {device.Name || "Appareil sans nom"}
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
