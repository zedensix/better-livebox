<script lang="ts">
  import { setPageTitle } from "@zedensix/ui/page-title";
  import * as Card from "@zedensix/ui/card";
  import { Badge } from "@zedensix/ui/badge";
  import { WifiIcon, WifiOffIcon } from "@lucide/svelte";

  setPageTitle("Réseau Wi-Fi");

  const { data } = $props();

  function getStatusColor(enabled: boolean): "default" | "secondary" {
    return enabled ? "default" : "secondary";
  }

  function getStatusText(enabled: boolean): string {
    return enabled ? "Activé" : "Désactivé";
  }

  function getModeText(mode: string): string {
    const modes: Record<string, string> = {
      Enrollee: "Inscrit",
      Idle: "Inactif",
      NoBackhaul: "Pas de liaison montante",
      None: "Aucun",
      Disabled: "Désactivé",
    };
    return modes[mode] || mode;
  }
</script>

<div class="space-y-6">
  <div>
    <h1 class="text-3xl font-bold mb-2">Réseau Wi-Fi</h1>
    <p class="text-muted-foreground">
      Configuration et statut de votre réseau Wi-Fi
    </p>
  </div>

  <div class="grid gap-6 md:grid-cols-2">
    <!-- Statut Principal -->
    <Card.Root>
      <Card.Header>
        <Card.Title class="flex items-center gap-2">
          {#if data.wifiStatus.Status}
            <WifiIcon class="h-5 w-5 text-green-500" />
          {:else}
            <WifiOffIcon class="h-5 w-5 text-red-500" />
          {/if}
          Statut Principal
        </Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Wi-Fi</span>
          <Badge variant={getStatusColor(data.wifiStatus.Enable)}>
            {getStatusText(data.wifiStatus.Enable)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Statut</span>
          <Badge variant={getStatusColor(data.wifiStatus.Status)}>
            {getStatusText(data.wifiStatus.Status)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Wi-Fi Local</span>
          <Badge variant={getStatusColor(!data.wifiStatus.DisableLocalWiFi)}>
            {getStatusText(!data.wifiStatus.DisableLocalWiFi)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">État actuel</span>
          <span class="text-sm font-medium"
            >{getModeText(data.wifiStatus.CurrentState)}</span
          >
        </div>
      </Card.Content>
    </Card.Root>

    <!-- Configuration -->
    <Card.Root>
      <Card.Header>
        <Card.Title>Configuration</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Mode configuration</span>
          <Badge variant={getStatusColor(data.wifiStatus.ConfigurationMode)}>
            {getStatusText(data.wifiStatus.ConfigurationMode)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">WPS</span>
          <Badge variant={getStatusColor(data.wifiStatus.WPSEnable)}>
            {getStatusText(data.wifiStatus.WPSEnable)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Mode WPS</span>
          <span class="text-sm font-medium"
            >{getModeText(data.wifiStatus.WPSMode)}</span
          >
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Statut d'appairage</span>
          <span class="text-sm font-medium"
            >{getModeText(data.wifiStatus.PairingStatus)}</span
          >
        </div>
      </Card.Content>
    </Card.Root>

    <!-- Planification -->
    <Card.Root>
      <Card.Header>
        <Card.Title>Planification</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Planificateur</span>
          <Badge variant={getStatusColor(data.wifiStatus.Scheduler)}>
            {getStatusText(data.wifiStatus.Scheduler)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground"
            >Planification activée</span
          >
          <Badge variant={getStatusColor(data.wifiStatus.SchedulingEnabled)}>
            {getStatusText(data.wifiStatus.SchedulingEnabled)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Remplacement</span>
          <Badge variant={getStatusColor(data.wifiStatus.SchedulingOverride)}>
            {getStatusText(data.wifiStatus.SchedulingOverride)}
          </Badge>
        </div>
        {#if data.wifiStatus.SchedulingActivationTimeSlots}
          <div class="space-y-1">
            <span class="text-sm text-muted-foreground">Créneaux horaires</span>
            <p class="text-sm font-medium">
              {data.wifiStatus.SchedulingActivationTimeSlots}
            </p>
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <!-- Fonctionnalités avancées -->
    <Card.Root>
      <Card.Header>
        <Card.Title>Fonctionnalités avancées</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Autorisation 6GHz</span>
          <Badge
            variant={getStatusColor(
              data.wifiStatus.RegulatoryAuthorization6GHz,
            )}
          >
            {getStatusText(data.wifiStatus.RegulatoryAuthorization6GHz)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">VAPs activés</span>
          <Badge variant={getStatusColor(data.wifiStatus.VAPsEnabled)}>
            {getStatusText(data.wifiStatus.VAPsEnabled)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Sélection auto canal</span
          >
          <Badge
            variant={getStatusColor(
              data.wifiStatus.TriggerAutoChannelSelection,
            )}
          >
            {getStatusText(data.wifiStatus.TriggerAutoChannelSelection)}
          </Badge>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground"
            >Liaison montante actuelle</span
          >
          <span class="text-sm font-medium"
            >{getModeText(data.wifiStatus.CurrentBackhaul)}</span
          >
        </div>
        <div class="flex justify-between items-center">
          <span class="text-sm text-muted-foreground">Mode Add-On</span>
          <span class="text-sm font-medium"
            >{getModeText(data.wifiStatus.AddOnModeState)}</span
          >
        </div>
      </Card.Content>
    </Card.Root>
  </div>
</div>
