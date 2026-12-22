<script lang="ts">
  import { enhance } from "$app/forms";
  import { ClockIcon, NetworkIcon, PenIcon, PinIcon, PlusIcon, RouterIcon, TrashIcon } from "@lucide/svelte";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import StatCard from "@zedensix/ui/blocks/stat-card";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";
  import { formatUptime } from "#lib/utils.ts";

  let { data } = $props();

  let adding = $state(false);
  let editing = $state(false);

  setPageTitle("DHCP", "/network", [
    { label: "Réserver une adresse", icon: PlusIcon, onSelect: () => (adding = true), primary: true },
    { label: "Régler le DHCP", icon: PenIcon, onSelect: () => (editing = true) },
  ]);

  const serverFields: FormField[] = [
    {
      name: "enabled",
      type: "switch",
      label: "Serveur DHCP",
      description: "Coupé, les nouveaux appareils n'ont plus d'adresse, sauf si un autre serveur en donne.",
      span: "full",
    },
    { name: "minAddress", label: "Première adresse", required: true },
    { name: "maxAddress", label: "Dernière adresse", required: true },
    { name: "leaseHours", type: "number", label: "Durée des baux (heures)", min: "1", max: "720", span: "full" },
  ];

  const fields: FormField[] = $derived([
    {
      name: "mac",
      type: "select",
      label: "Appareil",
      options: data.devices.map((device) => ({
        value: device.mac,
        label: device.name,
        description: `${device.mac}${device.ip ? ` · ${device.ip}` : ""}`,
      })),
      searchable: true,
      required: true,
    },
    {
      name: "ipAddress",
      label: "Adresse réservée",
      placeholder: data.lan.DHCPMinAddress,
      description: `Dans le réseau ${data.lan.Address}/${data.lan.Netmask}.`,
      required: true,
    },
  ]);

  const deviceName = (mac: string) =>
    data.devices.find((device) => device.mac === mac.toUpperCase())?.name ?? "Appareil inconnu";
</script>

<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  <StatCard label="Adresse de la Livebox" value={data.lan.Address} hint={data.lan.Netmask} icon={RouterIcon} />
  <StatCard
    label="Serveur DHCP"
    value={data.lan.DHCPEnable ? "Actif" : "Inactif"}
    tone={data.lan.DHCPEnable ? "positive" : "warning"}
    icon={NetworkIcon}
  />
  <StatCard label="Plage" value={data.lan.DHCPMinAddress} hint="jusqu'à {data.lan.DHCPMaxAddress}" icon={NetworkIcon} />
  <StatCard label="Durée des baux" value={formatUptime(data.lan.LeaseTime)} icon={ClockIcon} />
</div>

<Card.Root>
  <Card.Header>
    <Card.Title>Baux statiques</Card.Title>
    <Card.Description>Ces appareils reçoivent toujours la même adresse.</Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
    {#each data.staticLeases as lease (lease.MACAddress)}
      <div class="flex items-center gap-3 rounded-lg border p-3">
        <PinIcon class="text-muted-foreground size-5 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="truncate font-medium">{deviceName(lease.MACAddress)}</span>
          <span class="text-muted-foreground text-sm">{lease.IPAddress} · {lease.MACAddress.toUpperCase()}</span>
        </div>
        <form
          method="POST"
          action="?/delete"
          use:enhance={enhanceToast({ loading: "Suppression", success: "Réservation supprimée." })}
        >
          <input type="hidden" name="mac" value={lease.MACAddress.toUpperCase()} />
          <Button type="submit" variant="ghost" size="icon" aria-label="Supprimer la réservation">
            <TrashIcon />
          </Button>
        </form>
      </div>
    {:else}
      <div class="md:col-span-2 2xl:col-span-3">
        <EmptyState icon={PinIcon} title="Aucune réservation" subtitle="Toutes les adresses sont attribuées dynamiquement.">
          <Button onclick={() => (adding = true)}><PlusIcon />Réserver une adresse</Button>
        </EmptyState>
      </div>
    {/each}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title="Régler le DHCP" wide>
  <Form
    fields={serverFields}
    action="?/save"
    columns={2}
    values={{
      enabled: data.lan.DHCPEnable,
      minAddress: data.lan.DHCPMinAddress,
      maxAddress: data.lan.DHCPMaxAddress,
      leaseHours: String(Math.max(1, Math.round(data.lan.LeaseTime / 3600))),
    }}
    messages={{ submit: "Enregistrer", loading: "Mise à jour du DHCP", success: "DHCP mis à jour." }}
    onsuccess={() => {
      editing = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={adding} title="Réserver une adresse">
  <Form
    {fields}
    action="?/add"
    messages={{ submit: "Réserver", loading: "Réservation", success: "Adresse réservée." }}
    onsuccess={() => {
      adding = false;
    }}
  />
</ResponsiveSheet>
