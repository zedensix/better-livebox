<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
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

  setPageTitle(m.wi_fi_network());

  function edit(id?: string) {
    editedId = id;
    editing = true;
  }

  const passwordField: FormField = {
    name: "password",
    type: "password",
    label: m.new_password(),
    description: m.wifi_password_hint(),
    autocomplete: "off",
    maxlength: 63,
  };

  const networkFields: FormField[] = $derived([
    { name: "ssid", label: m.network_name(), required: true, maxlength: 32 },
    passwordField,
    ...(edited
      ? [
          {
            name: "channel",
            type: "select" as const,
            label: m.channel(),
            options: [
              { value: "auto", label: m.automatic() },
              ...edited.possibleChannels.map((channel) => ({ value: String(channel), label: m.channel_number({ channel }) })),
            ],
          },
        ]
      : []),
  ]);

  const guestFields: FormField[] = [
    {
      name: "enabled",
      type: "switch",
      label: m.guest_network(),
      description: m.internet_access_kept_apart_from_your_devices(),
      span: "full",
    },
    { name: "ssid", label: m.network_name(), maxlength: 32 },
    passwordField,
    {
      name: "hours",
      type: "select",
      label: m.turn_off_automatically(),
      options: [
        { value: "0", label: m.never() },
        { value: "2", label: m.after_2_hours() },
        { value: "12", label: m.after_12_hours() },
        { value: "24", label: m.after_24_hours() },
        { value: "72", label: m.after_3_days() },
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
        labels={{ on: m.on(), off: m.turned_off() }}
      />
    </Card.Title>
    <Card.Description>
      {data.wifi.SchedulingEnabled ? m.schedule_active() : m.no_schedule()}
    </Card.Description>
  </Card.Header>
  <Card.Content>
    <div class="flex flex-wrap gap-2">
      {#if data.wifi.Enable}
        <form method="POST" action="?/wps" use:enhance={enhanceToast({ loading: m.starting_pairing(), success: m.press_wps_on_the_device_to_connect() })}>
          <Button type="submit" variant="outline"><LinkIcon />{m.pair_with_wps()}</Button>
        </form>
        <form method="POST" action="?/channels" use:enhance={enhanceToast({ loading: m.looking_for_channels(), success: m.the_livebox_is_picking_the_best_channels() })}>
          <Button type="submit" variant="outline"><RadioTowerIcon />{m.optimize_channels()}</Button>
        </form>
        <ConfirmAction
          action="?/toggle"
          label={m.turn_off_the_wi_fi()}
          icon={WifiOffIcon}
          title={m.turn_off_wifi_question()}
          description={m.every_wireless_device_is_disconnected_if_you()}
          loading={m.turning_off_the_wi_fi()}
          success={m.wi_fi_turned_off()}
        />
      {:else}
        <form method="POST" action="?/toggle" use:enhance={enhanceToast({ loading: m.turning_on_the_wi_fi(), success: m.wi_fi_turned_on() })}>
          <input type="hidden" name="enabled" value="true" />
          <Button type="submit"><WifiIcon />{m.turn_on_the_wi_fi()}</Button>
        </form>
      {/if}
    </div>
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.networks()}</Card.Title>
    <Card.Description>{m.changing_a_name_or_a_password_disconnects()}</Card.Description>
    <Card.Action>
      <Button variant="outline" onclick={() => edit()}><PenIcon />{m.all_bands()}</Button>
    </Card.Action>
  </Card.Header>
  <Card.Content class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
    {#each data.networks as network (network.id)}
      <div class="flex items-center gap-3 rounded-lg border p-3">
        <WifiIcon class="text-muted-foreground size-5 shrink-0" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="truncate font-medium">{network.ssid}</span>
          <span class="text-muted-foreground text-sm">
            {network.band} · {m.on_channel({ channel: network.channel })}{network.autoChannel ? " (auto)" : ""}{network.security ? ` · ${network.security}` : ""}{network.enabled ? "" : ` · ${m.off_suffix()}`}
          </span>
        </div>
        <Button variant="ghost" size="icon" aria-label={m.edit_network({ name: network.ssid, band: network.band })} onclick={() => edit(network.id)}>
          <PenIcon />
        </Button>
      </div>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.guest_wi_fi()}</Card.Title>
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
      messages={{ submit: m.save(), loading: m.updating_the_guest_wi_fi(), success: m.guest_wi_fi_updated() }}
    />
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={editing} title={edited ? m.network_on_band({ name: edited.ssid, band: edited.band }) : m.all_bands()}>
  <Form
    fields={networkFields}
    action={edited ? `?/network&id=${encodeURIComponent(edited.id)}` : "?/network"}
    values={{
      ssid: (edited ?? data.networks[0])?.ssid ?? "",
      ...(edited ? { channel: edited.autoChannel ? "auto" : String(edited.channel) } : {}),
    }}
    messages={{ submit: m.save(), loading: m.updating_the_wi_fi(), success: m.wi_fi_updated() }}
    onsuccess={() => {
      editing = false;
    }}
  />
</ResponsiveSheet>
