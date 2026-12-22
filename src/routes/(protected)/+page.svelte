<script lang="ts">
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
  import { formatBytes } from "#lib/utils.ts";

  import LastUpdate from "#lib/components/last-update.svelte";

  setPageTitle("Tableau de bord");

  let { data } = $props();
</script>

<LastUpdate />
<div
  class="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs @2xl/main:grid-cols-2 grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t"
>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>Appareils Actifs</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums"
      >
        {Object.keys(data.activeDevices).length}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <MonitorSmartphoneIcon />
          {data.devices.length} au total
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {Math.round(
          (Object.keys(data.activeDevices).length / data.devices.length) * 100,
        )}% des appareils sont connectés
      </div>
      <a href="/devices" class="text-muted-foreground hover:underline">
        Voir tous les appareils
      </a>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>Statut Wifi</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums flex items-center"
      >
        {#if data.wifiStatus.Enable}
          <CircleCheckIcon class="size-5 text-green-500 inline-block mr-1" />
          Activé
        {:else}
          <CircleXIcon class="size-5 text-red-500 inline-block mr-1" />
          Désactivé
        {/if}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <WifiIcon />
          WPS : {data.wifiStatus.WPSMode ? "Activé" : "Désactivé"}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {data.wifiStatus.SchedulingEnabled
          ? "La planification horaire est activée"
          : "La planification horaire est désactivée"}
      </div>
      <a href="/wifi" class="text-muted-foreground hover:underline">
        Voir les paramètres Wifi
      </a>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>Utilisation RAM</Card.Description>
      <Card.Title
        class="@[250px]/card:text-3xl text-2xl font-semibold tabular-nums"
      >
        {formatBytes(data.memoryStatus.Total - data.memoryStatus.Free)} / {formatBytes(
          data.memoryStatus.Total,
        )}
      </Card.Title>
      <Card.Action>
        <Badge variant="outline">
          <MemoryStickIcon />
          {Math.round(
            ((data.memoryStatus.Total - data.memoryStatus.Free) /
              data.memoryStatus.Total) *
              100,
          )}% utilisé
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {#if (data.memoryStatus.Total - data.memoryStatus.Free) / data.memoryStatus.Total > 0.8}
          <TrendingDownIcon class="size-4 text-red-500" />
          Haute utilisation de la mémoire
        {:else}
          <TrendingUpIcon class="size-4 text-green-500" />
          Faible utilisation de la mémoire
        {/if}
      </div>
      <div class="text-muted-foreground">
        {formatBytes(data.memoryStatus.Free)} libres
      </div>
    </Card.Footer>
  </Card.Root>
  <Card.Root class="@container/card">
    <Card.Header>
      <Card.Description>Adresse LAN</Card.Description>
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
          {data.lanConfig.DHCPEnable ? "DHCP Activé" : "DHCP Désactivé"}
        </Badge>
      </Card.Action>
    </Card.Header>
    <Card.Footer class="flex-col items-start gap-1.5 text-sm">
      <div class="line-clamp-1 flex gap-2 font-medium">
        {data.lanConfig.Netmask}
      </div>
      <div class="text-muted-foreground">
        Plage DHCP : {data.lanConfig.DHCPMinAddress} - {data.lanConfig
          .DHCPMaxAddress}
      </div>
      <a href="/dhcp" class="text-muted-foreground hover:underline">
        Voir les paramètres DHCP
      </a>
    </Card.Footer>
  </Card.Root>
</div>
