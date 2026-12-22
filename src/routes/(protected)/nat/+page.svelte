<script lang="ts">
  import { enhance } from "$app/forms";
  import { ArrowRightLeftIcon, PenIcon, PlusIcon, ShieldAlertIcon, TrashIcon } from "@lucide/svelte";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import { Badge } from "@zedensix/ui/badge";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";
  import { PROTOCOLS, protocolOf } from "#lib/nat.ts";

  let { data } = $props();

  let adding = $state(false);
  let settingDmz = $state(false);
  let editing = $state(false);
  let editedId = $state<string>();
  const edited = $derived(data.rules.find((rule) => rule.Id === editedId));

  setPageTitle("Redirection de ports", "/network", [
    { label: "Nouvelle règle", icon: PlusIcon, onSelect: () => (adding = true), primary: true },
  ]);

  const deviceOptions = $derived.by(() => {
    const options = data.devices.map((device) => ({ value: device.ip, label: device.name, description: device.ip }));
    const current = edited?.DestinationIPAddress;
    return current && !options.some((option) => option.value === current)
      ? [...options, { value: current, label: current, description: "Appareil inconnu" }]
      : options;
  });

  const ruleFields: FormField[] = $derived([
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
    { name: "internalPort", label: "Port interne", placeholder: "443", required: true },
    {
      name: "destinationIPAddress",
      type: "select",
      label: "Appareil",
      options: deviceOptions,
      searchable: true,
      required: true,
      span: "full",
    },
    {
      name: "sourcePrefix",
      label: "Source autorisée",
      description: "Une IP ou un préfixe ; vide pour tout internet.",
      span: "full",
    },
    { name: "enabled", type: "switch", label: "Activée", span: "full" },
  ]);

  const dmzFields: FormField[] = $derived([
    {
      name: "destinationIPAddress",
      type: "select",
      label: "Appareil",
      description: "Toutes les connexions entrantes non sollicitées iront vers lui : il sera exposé à internet.",
      options: deviceOptions,
      searchable: true,
      required: true,
    },
  ]);

  const deviceName = (ip: string) => data.devices.find((device) => device.ip === ip)?.name ?? ip;
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Règles</Card.Title>
    <Card.Description>Les ports de la Livebox redirigés vers un appareil du réseau local.</Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
    {#each data.rules as rule (rule.Id)}
      <div class="flex items-center gap-3 rounded-lg border p-3">
        <ArrowRightLeftIcon class="text-muted-foreground size-5 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="flex items-center gap-2 font-medium">
            <span class="truncate">{rule.Description}</span>
            {#if !rule.Enable}<Badge variant="secondary">Désactivée</Badge>{/if}
          </span>
          <span class="text-muted-foreground text-sm">
            {PROTOCOLS[rule.Protocol] ?? rule.Protocol} {rule.ExternalPort} → {deviceName(rule.DestinationIPAddress)}:{rule.InternalPort}
          </span>
          {#if rule.SourcePrefix}
            <span class="text-muted-foreground text-xs">Depuis {rule.SourcePrefix} seulement</span>
          {/if}
        </div>
        {#if rule.Origin === "webui"}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Modifier {rule.Description}"
            onclick={() => {
              editedId = rule.Id;
              editing = true;
            }}
          >
            <PenIcon />
          </Button>
          <form
            method="POST"
            action="?/delete"
            use:enhance={enhanceToast({ loading: "Suppression", success: "Règle supprimée." })}
          >
            <input type="hidden" name="id" value={rule.Id} />
            <Button type="submit" variant="ghost" size="icon" aria-label="Supprimer {rule.Description}">
              <TrashIcon />
            </Button>
          </form>
        {:else}
          <Badge variant="outline">{rule.Origin}</Badge>
        {/if}
      </div>
    {:else}
      <div class="md:col-span-2 2xl:col-span-3">
        <EmptyState icon={ArrowRightLeftIcon} title="Aucune redirection" subtitle="Aucun port n'est ouvert vers le réseau local.">
          <Button onclick={() => (adding = true)}><PlusIcon />Nouvelle règle</Button>
        </EmptyState>
      </div>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title class="flex items-center gap-2">
      <ShieldAlertIcon class="size-5" />
      DMZ
    </Card.Title>
    <Card.Description>
      {#if data.dmz}
        Tout le trafic entrant non sollicité va vers {deviceName(data.dmz.DestinationIPAddress)} ({data.dmz.DestinationIPAddress}).
      {:else}
        Aucun hôte DMZ : les connexions entrantes non redirigées sont bloquées.
      {/if}
    </Card.Description>
  </Card.Header>
  <Card.Content class="flex flex-wrap gap-2">
    <Button variant="outline" onclick={() => (settingDmz = true)}>
      {data.dmz ? "Changer l'hôte DMZ" : "Définir un hôte DMZ"}
    </Button>
    {#if data.dmz}
      <form
        method="POST"
        action="?/deleteDmz"
        use:enhance={enhanceToast({ loading: "Désactivation", success: "DMZ désactivée." })}
      >
        <Button type="submit" variant="destructive">Désactiver la DMZ</Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={adding} title="Nouvelle règle" wide>
  <Form
    fields={ruleFields}
    action="?/add"
    columns={2}
    values={{ protocol: "tcp", enabled: true }}
    messages={{ submit: "Ajouter", loading: "Ajout de la règle", success: "Règle ajoutée." }}
    onsuccess={() => {
      adding = false;
    }}
  />
</ResponsiveSheet>

<Card.Root>
  <Card.Header>
    <Card.Title>UPnP</Card.Title>
    <Card.Description>Les consoles et les logiciels de votre réseau ouvrent eux-mêmes les ports dont ils ont besoin.</Card.Description>
  </Card.Header>
  <Card.Content>
    <Form
      fields={[{ name: "enabled", type: "switch", label: "Autoriser l'ouverture automatique de ports" }]}
      action="?/upnp"
      values={{ enabled: data.upnp }}
      messages={{ submit: "Enregistrer", loading: "Mise à jour d'UPnP", success: "UPnP mis à jour." }}
    />
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title="Modifier la règle" wide>
  {#if edited}
    <Form
      fields={ruleFields}
      action="?/edit&id={encodeURIComponent(edited.Id)}"
      columns={2}
      values={{
        description: edited.Description,
        protocol: protocolOf(edited.Protocol),
        externalPort: edited.ExternalPort,
        internalPort: edited.InternalPort,
        destinationIPAddress: edited.DestinationIPAddress,
        sourcePrefix: edited.SourcePrefix,
        enabled: edited.Enable,
      }}
      messages={{ submit: "Enregistrer", loading: "Modification de la règle", success: "Règle modifiée." }}
      onsuccess={() => {
        editing = false;
      }}
    />
  {/if}
</ResponsiveSheet>

<ResponsiveSheet bind:open={settingDmz} title="Hôte DMZ">
  <Form
    fields={dmzFields}
    action="?/setDmz"
    values={{ destinationIPAddress: data.dmz?.DestinationIPAddress ?? "" }}
    messages={{ submit: "Enregistrer", loading: "Mise à jour de la DMZ", success: "DMZ mise à jour." }}
    onsuccess={() => {
      settingDmz = false;
    }}
  />
</ResponsiveSheet>
