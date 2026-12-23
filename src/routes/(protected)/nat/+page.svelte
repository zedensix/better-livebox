<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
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

  setPageTitle(m.port_forwarding(), "/network", [
    { label: m.new_rule(), icon: PlusIcon, onSelect: () => (adding = true), primary: true },
  ]);

  const deviceOptions = $derived.by(() => {
    const options = data.devices.map((device) => ({ value: device.ip, label: device.name, description: device.ip }));
    const current = edited?.DestinationIPAddress;
    return current && !options.some((option) => option.value === current)
      ? [...options, { value: current, label: current, description: m.unknown_device() }]
      : options;
  });

  const ruleFields: FormField[] = $derived([
    { name: "description", label: m.name(), placeholder: m.web_server(), required: true, span: "full" },
    {
      name: "protocol",
      type: "segmented",
      label: m.protocol(),
      options: [
        { value: "tcp", label: "TCP" },
        { value: "udp", label: "UDP" },
        { value: "both", label: m.both() },
      ],
      span: "full",
    },
    { name: "externalPort", label: m.external_port(), placeholder: "443", required: true },
    { name: "internalPort", label: m.internal_port(), placeholder: "443", required: true },
    {
      name: "destinationIPAddress",
      type: "select",
      label: m.device(),
      options: deviceOptions,
      searchable: true,
      required: true,
      span: "full",
    },
    {
      name: "sourcePrefix",
      label: m.allowed_source(),
      description: m.an_ip_or_a_prefix_empty_for(),
      span: "full",
    },
    { name: "enabled", type: "switch", label: m.enabled(), span: "full" },
  ]);

  const dmzFields: FormField[] = $derived([
    {
      name: "destinationIPAddress",
      type: "select",
      label: m.device(),
      description: m.every_unsolicited_incoming_connection_will_go_to(),
      options: deviceOptions,
      searchable: true,
      required: true,
    },
  ]);

  const deviceName = (ip: string) => data.devices.find((device) => device.ip === ip)?.name ?? ip;
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.rules()}</Card.Title>
    <Card.Description>{m.the_liveboxs_ports_forwarded_to_a_device()}</Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
    {#each data.rules as rule (rule.Id)}
      <div class="flex items-center gap-3 rounded-lg border p-3">
        <ArrowRightLeftIcon class="text-muted-foreground size-5 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="flex items-center gap-2 font-medium">
            <span class="truncate">{rule.Description}</span>
            {#if !rule.Enable}<Badge variant="secondary">{m.disabled()}</Badge>{/if}
          </span>
          <span class="text-muted-foreground text-sm">
            {PROTOCOLS[rule.Protocol] ?? rule.Protocol} {rule.ExternalPort} → {deviceName(rule.DestinationIPAddress)}:{rule.InternalPort}
          </span>
          {#if rule.SourcePrefix}
            <span class="text-muted-foreground text-xs">{m.only_from({ source: rule.SourcePrefix })}</span>
          {/if}
        </div>
        {#if rule.Origin === "webui"}
          <Button
            variant="ghost"
            size="icon"
            aria-label={m.edit_named({ name: rule.Description })}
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
            use:enhance={enhanceToast({ loading: m.deleting(), success: m.rule_deleted() })}
          >
            <input type="hidden" name="id" value={rule.Id} />
            <Button type="submit" variant="ghost" size="icon" aria-label={m.delete_named({ name: rule.Description })}>
              <TrashIcon />
            </Button>
          </form>
        {:else}
          <Badge variant="outline">{rule.Origin}</Badge>
        {/if}
      </div>
    {:else}
      <div class="md:col-span-2 2xl:col-span-3">
        <EmptyState icon={ArrowRightLeftIcon} title={m.no_port_forwarding()} subtitle={m.no_port_is_open_to_the_local()}>
          <Button onclick={() => (adding = true)}><PlusIcon />{m.new_rule()}</Button>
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
        {m.dmz_target({ name: deviceName(data.dmz.DestinationIPAddress), address: data.dmz.DestinationIPAddress })}
      {:else}
        {m.no_dmz_host_incoming_connections_that_arent()}
      {/if}
    </Card.Description>
  </Card.Header>
  <Card.Content class="flex flex-wrap gap-2">
    <Button variant="outline" onclick={() => (settingDmz = true)}>
      {data.dmz ? m.change_the_dmz_host() : m.set_a_dmz_host()}
    </Button>
    {#if data.dmz}
      <form
        method="POST"
        action="?/deleteDmz"
        use:enhance={enhanceToast({ loading: m.turning_off(), success: m.dmz_turned_off() })}
      >
        <Button type="submit" variant="destructive">{m.turn_off_the_dmz()}</Button>
      </form>
    {/if}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={adding} title={m.new_rule()} wide>
  <Form
    fields={ruleFields}
    action="?/add"
    columns={2}
    values={{ protocol: "tcp", enabled: true }}
    messages={{ submit: m.add(), loading: m.adding_the_rule(), success: m.rule_added() }}
    onsuccess={() => {
      adding = false;
    }}
  />
</ResponsiveSheet>

<Card.Root>
  <Card.Header>
    <Card.Title>UPnP</Card.Title>
    <Card.Description>{m.consoles_and_software_on_your_network_open()}</Card.Description>
  </Card.Header>
  <Card.Content>
    <Form
      fields={[{ name: "enabled", type: "switch", label: m.let_devices_open_ports_automatically() }]}
      action="?/upnp"
      values={{ enabled: data.upnp }}
      messages={{ submit: m.save(), loading: m.updating_upnp(), success: m.upnp_updated() }}
    />
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title={m.edit_the_rule()} wide>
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
      messages={{ submit: m.save(), loading: m.updating_the_rule(), success: m.rule_updated() }}
      onsuccess={() => {
        editing = false;
      }}
    />
  {/if}
</ResponsiveSheet>

<ResponsiveSheet bind:open={settingDmz} title={m.dmz_host()}>
  <Form
    fields={dmzFields}
    action="?/setDmz"
    values={{ destinationIPAddress: data.dmz?.DestinationIPAddress ?? "" }}
    messages={{ submit: m.save(), loading: m.updating_the_dmz(), success: m.dmz_updated() }}
    onsuccess={() => {
      settingDmz = false;
    }}
  />
</ResponsiveSheet>
