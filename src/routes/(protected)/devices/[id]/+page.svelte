<script lang="ts">
  import { enhance } from "$app/forms";
  import { refreshAll } from "$app/navigation";
  import { ArrowRightLeftIcon, BanIcon, CircleCheckIcon, PenIcon, PinIcon, PinOffIcon } from "@lucide/svelte";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import { Button } from "@zedensix/ui/button";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import * as Card from "@zedensix/ui/card";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";
  import ConfirmAction from "#lib/components/confirm-action.svelte";
  import DeviceIcon, { DEVICE_TYPE_ICONS } from "#lib/components/device-icon.svelte";
  import DeviceSignal from "#lib/components/device-signal.svelte";
  import LastUpdate from "#lib/components/last-update.svelte";
  import { DEVICE_TYPES } from "#lib/constants/device-types.ts";
  import { PROTOCOLS } from "#lib/nat.ts";

  let { data } = $props();

  let editing = $state(false);
  let reserving = $state(false);
  let openingPort = $state(false);

  setPageTitle(() => data.device.Name || "Appareil sans nom", "/devices", [
    { label: "Modifier", icon: PenIcon, onSelect: () => (editing = true) },
  ]);

  const reserveFields: FormField[] = [
    {
      name: "ipAddress",
      label: "Adresse fixe",
      description: "Le serveur DHCP donnera toujours cette adresse à cet appareil.",
      required: true,
    },
  ];

  const portFields: FormField[] = [
    { name: "description", label: "Nom", placeholder: "Serveur web", required: true, span: "full" },
    {
      name: "protocol",
      type: "segmented",
      label: "Protocole",
      options: [
        { value: "tcp", label: "TCP" },
        { value: "udp", label: "UDP" },
        { value: "both", label: "Les deux" },
      ],
      span: "full",
    },
    { name: "externalPort", label: "Port externe", placeholder: "443", required: true },
    { name: "internalPort", label: "Port de l'appareil", placeholder: "443", required: true },
    { name: "enabled", type: "switch", label: "Activée", span: "full" },
  ];

  const fields: FormField[] = [
    { name: "name", label: "Nom de l'appareil", required: true, maxlength: 64 },
    {
      name: "type",
      type: "select",
      label: "Type d'appareil",
      description: "Choisit l'icône affichée pour cet appareil.",
      options: DEVICE_TYPES.map((type) => ({ value: type, label: type, icon: DEVICE_TYPE_ICONS[type] })),
      searchable: true,
    },
  ];
</script>

<LastUpdate />

<div class="flex w-full flex-wrap items-center justify-between gap-2">
  <div class="flex min-w-0 items-center gap-2">
    <DeviceIcon device={data.device} />
    <h2 class="truncate text-2xl font-bold">
      {#if data.device.SSID}
        {data.device.SSID} -
      {/if}
      {data.device.Name || "Appareil sans nom"}
    </h2>
  </div>
  <DeviceSignal device={data.device} />
</div>

<div class="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
  <Card.Root>
    <Card.Header>
      <Card.Title>Accès à internet</Card.Title>
      <Card.Description>
        {#if data.blocked === null}
          La Livebox ne dit pas si cet appareil est bloqué.
        {:else if data.blocked}
          Bloqué : cet appareil n'a plus accès à internet.
        {:else}
          Autorisé.
        {/if}
      </Card.Description>
    </Card.Header>
    <Card.Content>
      {#if data.blocked}
        <form method="POST" action="?/setAccess" use:enhance={enhanceToast({ loading: "Déblocage", success: "Appareil débloqué." })}>
          <input type="hidden" name="allowed" value="true" />
          <Button type="submit" variant="outline"><CircleCheckIcon />Débloquer</Button>
        </form>
      {:else}
        <ConfirmAction
          action="?/setAccess"
          label="Bloquer"
          icon={BanIcon}
          title="Bloquer cet appareil ?"
          description="Il perd l'accès à internet jusqu'à ce que vous le débloquiez. Ne bloquez pas l'appareil que vous utilisez."
          loading="Blocage"
          success="Appareil bloqué."
        />
      {/if}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Adresse IP fixe</Card.Title>
      <Card.Description>
        {#if data.reservedIp}
          Réservée : cet appareil reçoit toujours {data.reservedIp}.
        {:else}
          Attribuée par le DHCP{data.device.IPAddress ? ` (actuellement ${data.device.IPAddress})` : ""}, elle peut changer.
        {/if}
      </Card.Description>
    </Card.Header>
    <Card.Content>
      {#if data.reservedIp}
        <form method="POST" action="?/releaseIp" use:enhance={enhanceToast({ loading: "Libération", success: "Réservation retirée." })}>
          <Button type="submit" variant="outline"><PinOffIcon />Retirer la réservation</Button>
        </form>
      {:else}
        <Button variant="outline" onclick={() => (reserving = true)}><PinIcon />Fixer l'adresse IP</Button>
      {/if}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Ports ouverts</Card.Title>
      <Card.Description>Les ports d'internet redirigés vers cet appareil.</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-3">
      {#each data.rules as rule (rule.Id)}
        <div class="flex items-center gap-3 text-sm">
          <ArrowRightLeftIcon class="text-muted-foreground size-4 shrink-0" />
          <span class="min-w-0 flex-1 truncate">
            {rule.Description} · {PROTOCOLS[rule.Protocol] ?? rule.Protocol} {rule.ExternalPort} → {rule.InternalPort}
          </span>
        </div>
      {:else}
        <p class="text-muted-foreground text-sm">Aucun port ouvert vers cet appareil.</p>
      {/each}
      <Button variant="outline" class="justify-self-start" disabled={!data.device.IPAddress} onclick={() => (openingPort = true)}>
        <ArrowRightLeftIcon />Ouvrir un port
      </Button>
    </Card.Content>
  </Card.Root>
</div>

<ResponsiveSheet bind:open={reserving} title="Fixer l'adresse IP">
  <Form
    fields={reserveFields}
    action="?/reserveIp"
    values={{ ipAddress: data.device.IPAddress ?? "" }}
    messages={{ submit: "Réserver", loading: "Réservation", success: "Adresse réservée." }}
    onsuccess={() => {
      reserving = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={openingPort} title="Ouvrir un port" wide>
  <Form
    fields={portFields}
    action="?/openPort"
    columns={2}
    values={{ protocol: "tcp", enabled: true }}
    messages={{ submit: "Ouvrir", loading: "Ouverture du port", success: "Port ouvert." }}
    onsuccess={() => {
      openingPort = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={editing} title="Modifier l'appareil">
  <Form
    {fields}
    action="?/updateDevice"
    values={{ name: data.device.Name, type: data.device.DeviceType }}
    messages={{ submit: "Enregistrer", loading: "Mise à jour de l'appareil", success: "Appareil mis à jour." }}
    onsuccess={async () => {
      editing = false;
      await refreshAll();
    }}
  />
</ResponsiveSheet>

<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
  <!-- Basic Information -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">Informations générales</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">Statut</dt>
        <dd class="font-medium">
          {#if data.device.Active}
            <span class="text-green-600">● Connecté</span>
          {:else}
            <span class="text-gray-400">○ Déconnecté</span>
          {/if}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">Type d'appareil</dt>
        <dd class="font-medium">{data.device.DeviceType}</dd>
      </div>
      {#if data.device.Manufacturer}
        <div>
          <dt class="text-sm text-muted-foreground">Fabricant</dt>
          <dd class="font-medium">{data.device.Manufacturer}</dd>
        </div>
      {/if}
      {#if data.device.ModelName}
        <div>
          <dt class="text-sm text-muted-foreground">Modèle</dt>
          <dd class="font-medium">{data.device.ModelName}</dd>
        </div>
      {/if}
    </dl>
  </div>

  <!-- Network Information -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">Informations réseau</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">Adresse IP</dt>
        <dd class="font-mono text-sm">{data.device.IPAddress}</dd>
      </div>
      {#if data.device.PhysAddress}
        <div>
          <dt class="text-sm text-muted-foreground">Adresse MAC</dt>
          <dd class="font-mono text-sm">{data.device.PhysAddress}</dd>
        </div>
      {/if}
      <div>
        <dt class="text-sm text-muted-foreground">Source IP</dt>
        <dd class="font-medium">{data.device.IPAddressSource}</dd>
      </div>
      {#if data.device.InterfaceName}
        <div>
          <dt class="text-sm text-muted-foreground">Interface</dt>
          <dd class="font-medium">{data.device.InterfaceName}</dd>
        </div>
      {/if}
    </dl>
  </div>

  <!-- WiFi Information (if wireless) -->
  {#if data.device.OperatingFrequencyBand}
    <div class="p-4 rounded-lg border bg-card">
      <h2 class="text-lg font-semibold mb-3">Connexion WiFi</h2>
      <dl class="space-y-2">
        <div>
          <dt class="text-sm text-muted-foreground">
            Bande de fréquence actuelle
          </dt>
          <dd class="font-medium">{data.device.OperatingFrequencyBand}</dd>
        </div>
        {#if data.device.SSWSta}
          <div>
            <dt class="text-sm text-muted-foreground">Fréquences supportées</dt>
            <dd class="font-medium flex gap-2 flex-wrap">
              {#if data.device.SSWSta.Supports24GHz}
                <span
                  class="px-2 py-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300 rounded"
                  >2.4 GHz</span
                >
              {/if}
              {#if data.device.SSWSta.Supports5GHz}
                <span
                  class="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300 rounded"
                  >5 GHz</span
                >
              {/if}
              {#if data.device.SSWSta.Supports6GHz}
                <span
                  class="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded"
                  >6 GHz</span
                >
              {/if}
            </dd>
          </div>
          {#if data.device.SSWSta.SupportedStandards}
            <div>
              <dt class="text-sm text-muted-foreground">Standards supportés</dt>
              <dd class="font-medium">
                {data.device.SSWSta.SupportedStandards}
              </dd>
            </div>
          {/if}
        {/if}
        {#if data.device.OperatingStandard}
          <div>
            <dt class="text-sm text-muted-foreground">Standard actuel</dt>
            <dd class="font-medium">
              WiFi {data.device.OperatingStandard.toUpperCase()}
            </dd>
          </div>
        {/if}
        {#if data.device.SignalStrength}
          <div>
            <dt class="text-sm text-muted-foreground">Force du signal</dt>
            <dd class="font-medium">{data.device.SignalStrength} dBm</dd>
          </div>
        {/if}
        {#if data.device.LinkBandwidth}
          <div>
            <dt class="text-sm text-muted-foreground">Bande passante</dt>
            <dd class="font-medium">{data.device.LinkBandwidth}</dd>
          </div>
        {/if}
        {#if data.device.SecurityModeEnabled}
          <div>
            <dt class="text-sm text-muted-foreground">Sécurité</dt>
            <dd class="font-medium">{data.device.SecurityModeEnabled}</dd>
          </div>
        {/if}
      </dl>
    </div>
  {/if}

  <!-- Connection Details -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">Historique de connexion</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">Première connexion</dt>
        <dd class="font-medium">
          {new Date(data.device.FirstSeen).toLocaleString("fr-FR")}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">Dernière connexion</dt>
        <dd class="font-medium">
          {new Date(data.device.LastConnection).toLocaleString("fr-FR")}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">Dernière modification</dt>
        <dd class="font-medium">
          {new Date(data.device.LastChanged).toLocaleString("fr-FR")}
        </dd>
      </div>
    </dl>
  </div>

  <!-- Speed Information (if available) -->
  {#if data.device.LastDataDownlinkRate || data.device.LastDataUplinkRate}
    <div class="p-4 rounded-lg border bg-card">
      <h2 class="text-lg font-semibold mb-3">Vitesse de connexion</h2>
      <dl class="space-y-2">
        {#if data.device.LastDataDownlinkRate}
          <div>
            <dt class="text-sm text-muted-foreground">Téléchargement</dt>
            <dd class="font-medium">
              {(data.device.LastDataDownlinkRate / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.LastDataUplinkRate}
          <div>
            <dt class="text-sm text-muted-foreground">Envoi</dt>
            <dd class="font-medium">
              {(data.device.LastDataUplinkRate / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.MaxDownlinkRateReached}
          <div>
            <dt class="text-sm text-muted-foreground">
              Max. téléchargement atteint
            </dt>
            <dd class="font-medium">
              {(data.device.MaxDownlinkRateReached / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.MaxUplinkRateReached}
          <div>
            <dt class="text-sm text-muted-foreground">Max. envoi atteint</dt>
            <dd class="font-medium">
              {(data.device.MaxUplinkRateReached / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
      </dl>
    </div>
  {/if}

  <!-- Technical Details -->
  {#if data.device.VendorClassID || data.device.DHCPOption55}
    <div class="p-4 rounded-lg border bg-card">
      <h2 class="text-lg font-semibold mb-3">Détails techniques</h2>
      <dl class="space-y-2">
        {#if data.device.VendorClassID}
          <div>
            <dt class="text-sm text-muted-foreground">Classe vendeur</dt>
            <dd class="font-mono text-sm">{data.device.VendorClassID}</dd>
          </div>
        {/if}
        {#if data.device.DHCPOption55}
          <div>
            <dt class="text-sm text-muted-foreground">Options DHCP</dt>
            <dd class="font-mono text-sm">{data.device.DHCPOption55}</dd>
          </div>
        {/if}
        {#if data.device.Layer2Interface}
          <div>
            <dt class="text-sm text-muted-foreground">Interface Layer 2</dt>
            <dd class="font-mono text-sm">{data.device.Layer2Interface}</dd>
          </div>
        {/if}
        <div>
          <dt class="text-sm text-muted-foreground">ID unique</dt>
          <dd class="font-mono text-xs break-all">{data.device.UniqueID}</dd>
        </div>
      </dl>
    </div>
  {/if}
</div>
