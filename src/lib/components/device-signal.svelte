<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import type { Device } from "#lib/server/api/types.ts";
  import { cn } from "@zedensix/ui/utils";
  import {
    EthernetPortIcon,
    EyeIcon,
    PenIcon,
    WifiHighIcon,
    WifiIcon,
    WifiLowIcon,
    WifiOffIcon,
  } from "@lucide/svelte";
  import * as Tooltip from "@zedensix/ui/tooltip";

  type Props = {
    device: Device;
  };

  const { device }: Props = $props();
</script>

<Tooltip.Provider>
  <Tooltip.Root>
    <Tooltip.Trigger>
      <div
        class={cn(
          "border flex items-center justify-center gap-2 rounded-xl p-2",
          device.Active
            ? device.InterfaceName &&
              device.InterfaceName.toLowerCase().startsWith("eth")
              ? "bg-blue-100 dark:bg-blue-500/15"
              : device.AvgSignalStrengthByChain > -50
                ? "bg-green-200 dark:bg-green-500/20"
                : device.AvgSignalStrengthByChain > -70
                  ? "bg-green-100 dark:bg-green-500/15"
                  : "bg-orange-100 dark:bg-orange-500/15"
            : "bg-red-100 dark:bg-red-500/15"
        )}
      >
        {#if device.Active}
          {#if device.InterfaceName && device.InterfaceName.toLowerCase().startsWith("eth")}
            <EthernetPortIcon class="w-6 h-6 text-blue-500" />
          {:else if device.AvgSignalStrengthByChain > -50}
            <WifiIcon class="w-6 h-6 text-green-500" />
          {:else if device.AvgSignalStrengthByChain > -70}
            <WifiHighIcon class="w-6 h-6 text-green-700" />
          {:else}
            <WifiLowIcon class="w-6 h-6 text-orange-500" />
          {/if}
        {:else}
          <WifiOffIcon class="w-6 h-6 text-red-500" />
        {/if}
      </div>
    </Tooltip.Trigger>
    <Tooltip.Content>
      {#if device.Active}
        {#if device.InterfaceName && device.InterfaceName.toLowerCase().startsWith("eth")}
          {m.connected_over_ethernet()}
        {:else if device.AvgSignalStrengthByChain > -50}
          {m.connected_signal_excellent({ signal: device.AvgSignalStrengthByChain })}
          {#if device.OperatingFrequencyBand}
            <span class="text-center text-xs font-medium">
              - {device.OperatingFrequencyBand}
            </span>
          {/if}
        {:else if device.AvgSignalStrengthByChain > -70}
          {m.connected_signal_fair({ signal: device.AvgSignalStrengthByChain })}
          {#if device.OperatingFrequencyBand}
            <span class="text-center text-xs font-medium">
              - {device.OperatingFrequencyBand}
            </span>
          {/if}
        {:else}
          {m.connected_signal_weak({ signal: device.AvgSignalStrengthByChain })}
          {#if device.OperatingFrequencyBand}
            <span class="text-center text-xs font-medium">
              - {device.OperatingFrequencyBand}
            </span>
          {/if}
        {/if}
      {:else}
        {m.disconnected()}
      {/if}
    </Tooltip.Content>
  </Tooltip.Root>
</Tooltip.Provider>
