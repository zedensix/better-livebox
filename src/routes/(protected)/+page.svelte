<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { Badge } from "@zedensix/ui/badge";
  import * as Card from "@zedensix/ui/card";
  import {
    CircleCheckIcon,
    CircleXIcon,
    MemoryStickIcon,
    MonitorSmartphoneIcon,
    NetworkIcon,
    TrendingDownIcon,
    TrendingUpIcon,
    WifiIcon,
  } from "@lucide/svelte";
  import { cn } from "@zedensix/ui/utils";
  import { formatKilobytes } from "#lib/utils.ts";

  import LastUpdate from "#lib/components/last-update.svelte";

  setPageTitle(m.dashboard());

  let { data } = $props();
</script>

<LastUpdate />
<div
  class="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs @2xl/main:grid-cols-2 grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t"
>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>{m.active_devices()}</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums"
      >
        {Object.keys(data.activeDevices).length}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <MonitorSmartphoneIcon />
          {m.devices_total({ count: data.devices.length })}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {m.devices_connected_share({
          percent: Math.round((Object.keys(data.activeDevices).length / data.devices.length) * 100),
        })}
      </div>
      <a href="/devices" class="text-muted-foreground hover:underline">
        {m.see_every_device()}
      </a>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>{m.wi_fi_status()}</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums flex items-center"
      >
        {#if data.wifiStatus.Enable}
          <CircleCheckIcon class="size-5 text-green-500 inline-block mr-1" />
          {m.on()}
        {:else}
          <CircleXIcon class="size-5 text-red-500 inline-block mr-1" />
          {m.off()}
        {/if}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <WifiIcon />
          {data.wifiStatus.WPSMode ? m.wps_on() : m.wps_off()}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {data.wifiStatus.SchedulingEnabled
          ? m.the_schedule_is_on()
          : m.the_schedule_is_off()}
      </div>
      <a href="/wifi" class="text-muted-foreground hover:underline">
        {m.see_the_wi_fi_settings()}
      </a>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>{m.memory_use()}</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums"
      >
        {formatKilobytes(data.memoryStatus.Total - data.memoryStatus.Free)} / {formatKilobytes(
          data.memoryStatus.Total,
        )}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <MemoryStickIcon />
          {m.memory_used({
            percent: Math.round(
              ((data.memoryStatus.Total - data.memoryStatus.Free) / data.memoryStatus.Total) * 100,
            ),
          })}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {#if (data.memoryStatus.Total - data.memoryStatus.Free) / data.memoryStatus.Total > 0.8}
          <TrendingDownIcon class="size-4 text-red-500" />
          {m.high_memory_use()}
        {:else}
          <TrendingUpIcon class="size-4 text-green-500" />
          {m.low_memory_use()}
        {/if}
      </div>
      <div class="text-muted-foreground">
        {m.memory_free({ size: formatKilobytes(data.memoryStatus.Free) })}
      </div>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>{m.lan_address()}</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums"
      >
        {data.lanConfig.Address}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <NetworkIcon
            class={cn(
              data.lanConfig.DHCPEnable ? "text-green-500" : "text-red-500",
            )}
          />
          {data.lanConfig.DHCPEnable ? m.dhcp_on() : m.dhcp_off()}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {data.lanConfig.Netmask}
      </div>
      <div class="text-muted-foreground">
        {m.dhcp_range({ first: data.lanConfig.DHCPMinAddress, last: data.lanConfig.DHCPMaxAddress })}
      </div>
      <a href="/dhcp" class="text-muted-foreground hover:underline">
        {m.see_the_dhcp_settings()}
      </a>
    </Card.Footer>
  </Card.Root>
</div>
