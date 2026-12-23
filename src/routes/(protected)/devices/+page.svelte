<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { enhance } from "$app/forms";
  import { refreshAll } from "$app/navigation";
  import { MapIcon, MonitorSpeakerIcon, TriangleAlertIcon, WandSparklesIcon } from "@lucide/svelte";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import { Button } from "@zedensix/ui/button";
  import Input from "@zedensix/ui/components/input";
  import SegmentedControl from "@zedensix/ui/components/segmented-control";
  import Select from "@zedensix/ui/components/select";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { Skeleton } from "@zedensix/ui/skeleton";
  import * as Tabs from "@zedensix/ui/tabs";
  import { enhanceToast } from "@zedensix/ui/toast";
  import DeviceIcon from "#lib/components/device-icon.svelte";
  import DeviceSignal from "#lib/components/device-signal.svelte";
  import LastUpdate from "#lib/components/last-update.svelte";
  import type { Device } from "#lib/server/api/types.ts";

  let categorizeForm = $state<HTMLFormElement>();

  setPageTitle(m.devices(), undefined, [
    { label: m.categorize(), icon: WandSparklesIcon, onSelect: () => categorizeForm?.requestSubmit() },
    { label: m.wi_fi_map(), icon: MapIcon, href: "/devices/map" },
  ]);

  const { data } = $props();

  let query = $state("");
  let connection = $state("all");
  let deviceType = $state("all");

  function filtered(devices: Device[]): Device[] {
    const search = query.trim().toLowerCase();
    return devices.filter(
      (device) =>
        (connection === "all" ||
          (connection === "wifi" ? Boolean(device.OperatingFrequencyBand) : !device.OperatingFrequencyBand)) &&
        (deviceType === "all" || device.DeviceType === deviceType) &&
        (!search ||
          device.Name?.toLowerCase().includes(search) ||
          device.IPAddress?.toLowerCase().includes(search) ||
          device.DeviceType?.toLowerCase().includes(search)),
    );
  }

  function typeOptions(devices: Device[]) {
    const counts = new Map<string, number>();
    for (const device of devices) {
      if (device.DeviceType) counts.set(device.DeviceType, (counts.get(device.DeviceType) ?? 0) + 1);
    }
    return [
      { value: "all", label: m.all_types({ count: devices.length }) },
      ...[...counts].sort().map(([type, count]) => ({ value: type, label: `${type} (${count})` })),
    ];
  }
</script>

{#snippet deviceGrid(devices: Device[])}
  {#if devices.length === 0}
    <EmptyState icon={MonitorSpeakerIcon} title={m.no_devices()} subtitle={m.no_device_matches_these_filters()} />
  {:else}
    <div class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3 min-[2200px]:grid-cols-4">
      {#each devices as device (device.Key)}
        <a
          href="/devices/{device.Key}"
          class="bg-card hover:border-primary/40 active:bg-muted flex items-center gap-4 rounded-xl border p-4 transition-colors"
        >
          <div class="text-muted-foreground shrink-0 rounded-lg border p-2"><DeviceIcon {device} /></div>
          <div class="grid min-w-0 flex-1 gap-0.5">
            <span class="truncate font-semibold">
              {#if device.SSID}{device.SSID} - {/if}{device.Name || m.unnamed_device()}
            </span>
            <span class="text-muted-foreground truncate text-sm">
              {device.IPAddress || m.unknown_ip()} · {device.InterfaceName || m.unknown_router()}
            </span>
            <span class="text-muted-foreground truncate text-xs">
              {m.last_seen_on({ date: new Date(device.LastConnection).toLocaleString(getLocale()) })}
            </span>
          </div>
          <DeviceSignal {device} />
        </a>
      {/each}
    </div>
  {/if}
{/snippet}

{#snippet skeletons()}
  <div class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3 min-[2200px]:grid-cols-4">
    {#each Array.from({ length: 9 }, (_, index) => index) as index (index)}
      <div class="flex items-center gap-4 rounded-xl border p-4">
        <Skeleton class="size-11 rounded-lg" />
        <div class="grid flex-1 gap-2">
          <Skeleton class="h-4 w-2/3" />
          <Skeleton class="h-3 w-1/2" />
          <Skeleton class="h-3 w-1/3" />
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<form
  bind:this={categorizeForm}
  method="POST"
  action="?/categorize"
  class="hidden"
  use:enhance={enhanceToast({
    loading: m.categorizing_devices(),
    success: (data) => {
      const count = (data?.result as unknown[] | undefined)?.length ?? 0;
      return count ? m.devices_categorized({ count }) : m.no_device_to_categorize();
    },
    onSuccess: () => refreshAll(),
  })}
></form>

<LastUpdate />

{#await data.devices}
  <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_20rem_16rem]">
    <Skeleton class="h-11 rounded-xl" />
    <Skeleton class="h-11 rounded-xl" />
    <Skeleton class="h-11 rounded-xl" />
  </div>
  {@render skeletons()}
{:then devices}
  <div class="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_20rem_16rem]">
    <Input type="search" label={m.search()} placeholder={m.name_ip_or_type()} bind:value={query} />
    <SegmentedControl
      label={m.connection()}
      options={[
        { value: "all", label: m.all() },
        { value: "wifi", label: "Wi-Fi" },
        { value: "ethernet", label: "Ethernet" },
      ]}
      bind:value={connection}
    />
    <Select label="Type" options={typeOptions(devices)} bind:value={deviceType} />
  </div>
  {@const active = filtered(devices.filter((device) => device.Active))}
  {@const inactive = filtered(devices.filter((device) => !device.Active))}
  <Tabs.Root value="active" class="w-full">
    <Tabs.List class="w-full">
      <Tabs.Trigger value="active">{m.connected_count({ count: active.length })}</Tabs.Trigger>
      <Tabs.Trigger value="inactive">{m.disconnected_count({ count: inactive.length })}</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="active">{@render deviceGrid(active)}</Tabs.Content>
    <Tabs.Content value="inactive">{@render deviceGrid(inactive)}</Tabs.Content>
  </Tabs.Root>
{:catch}
  <EmptyState icon={TriangleAlertIcon} title={m.the_livebox_didnt_answer()} subtitle={m.try_again_in_a_moment()}>
    <Button href="/devices">{m.try_again()}</Button>
  </EmptyState>
{/await}
