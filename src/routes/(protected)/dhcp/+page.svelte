<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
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
    { label: m.reserve_an_address(), icon: PlusIcon, onSelect: () => (adding = true), primary: true },
    { label: m.set_up_dhcp(), icon: PenIcon, onSelect: () => (editing = true) },
  ]);

  const serverFields: FormField[] = [
    {
      name: "enabled",
      type: "switch",
      label: m.dhcp_server(),
      description: m.when_off_new_devices_get_no_address(),
      span: "full",
    },
    { name: "minAddress", label: m.first_address(), required: true },
    { name: "maxAddress", label: m.last_address(), required: true },
    { name: "leaseHours", type: "number", label: m.lease_time_hours(), min: "1", max: "720", span: "full" },
  ];

  const fields: FormField[] = $derived([
    {
      name: "mac",
      type: "select",
      label: m.device(),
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
      label: m.reserved_address(),
      placeholder: data.lan.DHCPMinAddress,
      description: m.in_network({ address: data.lan.Address, netmask: data.lan.Netmask }),
      required: true,
    },
  ]);

  const deviceName = (mac: string) =>
    data.devices.find((device) => device.mac === mac.toUpperCase())?.name ?? m.unknown_device();
</script>

<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  <StatCard label={m.livebox_address()} value={data.lan.Address} hint={data.lan.Netmask} icon={RouterIcon} />
  <StatCard
    label={m.dhcp_server()}
    value={data.lan.DHCPEnable ? m.active() : m.inactive()}
    tone={data.lan.DHCPEnable ? "positive" : "warning"}
    icon={NetworkIcon}
  />
  <StatCard label={m.range()} value={data.lan.DHCPMinAddress} hint={m.up_to({ address: data.lan.DHCPMaxAddress })} icon={NetworkIcon} />
  <StatCard label={m.lease_time()} value={formatUptime(data.lan.LeaseTime)} icon={ClockIcon} />
</div>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.static_leases()}</Card.Title>
    <Card.Description>{m.these_devices_always_get_the_same_address()}</Card.Description>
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
          use:enhance={enhanceToast({ loading: m.deleting(), success: m.reservation_deleted() })}
        >
          <input type="hidden" name="mac" value={lease.MACAddress.toUpperCase()} />
          <Button type="submit" variant="ghost" size="icon" aria-label={m.delete_the_reservation()}>
            <TrashIcon />
          </Button>
        </form>
      </div>
    {:else}
      <div class="md:col-span-2 2xl:col-span-3">
        <EmptyState icon={PinIcon} title={m.no_reservations()} subtitle={m.every_address_is_handed_out_dynamically()}>
          <Button onclick={() => (adding = true)}><PlusIcon />{m.reserve_an_address()}</Button>
        </EmptyState>
      </div>
    {/each}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title={m.set_up_dhcp()} wide>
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
    messages={{ submit: m.save(), loading: m.updating_dhcp(), success: m.dhcp_updated() }}
    onsuccess={() => {
      editing = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={adding} title={m.reserve_an_address()}>
  <Form
    {fields}
    action="?/add"
    messages={{ submit: m.reserve(), loading: m.reserving(), success: m.address_reserved_done() }}
    onsuccess={() => {
      adding = false;
    }}
  />
</ResponsiveSheet>
