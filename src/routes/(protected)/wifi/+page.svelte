<script lang="ts">
  import { enhance } from "$app/forms";
  import { LinkIcon, PenIcon, RadioTowerIcon, WifiIcon, WifiOffIcon } from "@lucide/svelte";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import StatusBadge from "@zedensix/ui/components/status-badge";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";
  import ConfirmAction from "#lib/components/confirm-action.svelte";

  let { data } = $props();

  let editing = $state(false);
  let editedId = $state<string>();
  const edited = $derived(data.networks.find((network) => network.id === editedId));

  setPageTitle("Réseau Wi-Fi");

  function edit(id?: string) {
    editedId = id;
    editing = true;
  }

  const passwordField: FormField = {
    name: "password",
    type: "password",
    label: "Nouveau mot de passe",
    description: "De 8 à 63 caractères sans accent. Vide pour garder l'actuel.",
    autocomplete: "off",
    maxlength: 63,
  };

  const networkFields: FormField[] = $derived([
    { name: "ssid", label: "Nom du réseau", required: true, maxlength: 32 },
    passwordField,
    ...(edited
      ? [
          {
            name: "channel",
            type: "select" as const,
            label: "Canal",
            options: [
              { value: "auto", label: "Automatique" },
              ...edited.possibleChannels.map((channel) => ({ value: String(channel), label: `Canal ${channel}` })),
            ],
          },
        ]
      : []),
  ]);

  const guestFields: FormField[] = [
    {
      name: "enabled",
      type: "switch",
      label: "Réseau invité",
      description: "Un accès à internet, séparé de vos appareils.",
      span: "full",
    },
    { name: "ssid", label: "Nom du réseau", maxlength: 32 },
    passwordField,
    {
      name: "hours",
      type: "select",
      label: "Coupure automatique",
      options: [
        { value: "0", label: "Jamais" },
        { value: "2", label: "Après 2 heures" },
        { value: "12", label: "Après 12 heures" },
        { value: "24", label: "Après 24 heures" },
        { value: "72", label: "Après 3 jours" },
      ],
    },
  ];
</script>

<Card.Root>
  <Card.Header>
    <Card.Title class="flex items-center gap-2">
      Wi-Fi
      <StatusBadge
        status={data.wifi.Enable ? "on" : "off"}
        tones={{ on: "positive", off: "neutral" }}
        labels={{ on: "Activé", off: "Coupé" }}
      />
    </Card.Title>
    <Card.Description>
      {data.wifi.SchedulingEnabled ? "La planification horaire est active." : "Aucune planification horaire."}
    </Card.Description>
  </Card.Header>
  <Card.Content>
    <div class="flex flex-wrap gap-2">
      {#if data.wifi.Enable}
        <form method="POST" action="?/wps" use:enhance={enhanceToast({ loading: "Ouverture de l'appairage", success: "Appuyez sur WPS sur l'appareil à connecter." })}>
          <Button type="submit" variant="outline"><LinkIcon />Appairer en WPS</Button>
        </form>
        <form method="POST" action="?/channels" use:enhance={enhanceToast({ loading: "Recherche des canaux", success: "La Livebox choisit les meilleurs canaux." })}>
          <Button type="submit" variant="outline"><RadioTowerIcon />Optimiser les canaux</Button>
        </form>
        <ConfirmAction
          action="?/toggle"
          label="Couper le Wi-Fi"
          icon={WifiOffIcon}
          title="Couper le Wi-Fi ?"
          description="Tous les appareils sans fil sont déconnectés. Si vous êtes en Wi-Fi, il faudra un câble ou le bouton de la Livebox pour le rallumer."
          loading="Coupure du Wi-Fi"
          success="Wi-Fi coupé."
        />
      {:else}
        <form method="POST" action="?/toggle" use:enhance={enhanceToast({ loading: "Activation du Wi-Fi", success: "Wi-Fi activé." })}>
          <input type="hidden" name="enabled" value="true" />
          <Button type="submit"><WifiIcon />Activer le Wi-Fi</Button>
        </form>
      {/if}
    </div>
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>Réseaux</Card.Title>
    <Card.Description>Changer un nom ou un mot de passe déconnecte les appareils concernés.</Card.Description>
    <Card.Action>
      <Button variant="outline" onclick={() => edit()}><PenIcon />Toutes les bandes</Button>
    </Card.Action>
  </Card.Header>
  <Card.Content class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
    {#each data.networks as network (network.id)}
      <div class="flex items-center gap-3 rounded-lg border p-3">
        <WifiIcon class="text-muted-foreground size-5 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="truncate font-medium">{network.ssid}</span>
          <span class="text-muted-foreground text-sm">
            {network.band} · canal {network.channel}{network.autoChannel ? " (auto)" : ""}{network.security ? ` · ${network.security}` : ""}{network.enabled ? "" : " · coupé"}
          </span>
        </div>
        <Button variant="ghost" size="icon" aria-label="Modifier {network.ssid} en {network.band}" onclick={() => edit(network.id)}>
          <PenIcon />
        </Button>
      </div>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>Wi-Fi invité</Card.Title>
  </Card.Header>
  <Card.Content>
    <Form
      fields={guestFields}
      action="?/guest"
      columns={2}
      values={{
        enabled: data.guest.Enable,
        ssid: data.guestNetworks[0]?.ssid ?? "",
        hours: "0",
      }}
      messages={{ submit: "Enregistrer", loading: "Mise à jour du Wi-Fi invité", success: "Wi-Fi invité mis à jour." }}
    />
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title={edited ? `${edited.ssid} en ${edited.band}` : "Toutes les bandes"}>
  <Form
    fields={networkFields}
    action={edited ? `?/network&id=${encodeURIComponent(edited.id)}` : "?/network"}
    values={{
      ssid: (edited ?? data.networks[0])?.ssid ?? "",
      ...(edited ? { channel: edited.autoChannel ? "auto" : String(edited.channel) } : {}),
    }}
    messages={{ submit: "Enregistrer", loading: "Mise à jour du Wi-Fi", success: "Wi-Fi mis à jour." }}
    onsuccess={() => {
      editing = false;
    }}
  />
</ResponsiveSheet>
