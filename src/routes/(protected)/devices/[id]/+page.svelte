<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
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

  setPageTitle(() => data.device.Name || m.unnamed_device(), "/devices", [
    { label: m.edit(), icon: PenIcon, onSelect: () => (editing = true) },
  ]);

  const reserveFields: FormField[] = [
    {
      name: "ipAddress",
      label: m.fixed_address(),
      description: m.the_dhcp_server_will_always_give_this(),
      required: true,
    },
  ];

  const portFields: FormField[] = [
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
    { name: "internalPort", label: m.device_port(), placeholder: "443", required: true },
    { name: "enabled", type: "switch", label: m.enabled(), span: "full" },
  ];

  const fields: FormField[] = [
    { name: "name", label: m.device_name(), required: true, maxlength: 64 },
    {
      name: "type",
      type: "select",
      label: m.device_type(),
      description: m.picks_the_icon_shown_for_this_device(),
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
      {data.device.Name || m.unnamed_device()}
    </h2>
  </div>
  <DeviceSignal device={data.device} />
</div>

<div class="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
  <Card.Root>
    <Card.Header>
      <Card.Title>{m.internet_access()}</Card.Title>
      <Card.Description>
        {#if data.blocked === null}
          {m.the_livebox_doesnt_say_whether_this_device()}
        {:else if data.blocked}
          {m.blocked_this_device_has_no_internet_access()}
        {:else}
          {m.allowed()}
        {/if}
      </Card.Description>
    </Card.Header>
    <Card.Content>
      {#if data.blocked}
        <form method="POST" action="?/setAccess" use:enhance={enhanceToast({ loading: m.unblocking(), success: m.device_unblocked() })}>
          <input type="hidden" name="allowed" value="true" />
          <Button type="submit" variant="outline"><CircleCheckIcon />{m.unblock()}</Button>
        </form>
      {:else}
        <ConfirmAction
          action="?/setAccess"
          label={m.block()}
          icon={BanIcon}
          title={m.block_this_device()}
          description={m.it_loses_internet_access_until_you_unblock()}
          loading={m.blocking()}
          success={m.device_blocked()}
        />
      {/if}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>{m.fixed_ip_address()}</Card.Title>
      <Card.Description>
        {#if data.reservedIp}
          {m.address_reserved_for_device({ address: data.reservedIp })}
        {:else}
          {data.device.IPAddress ? m.address_from_dhcp({ address: data.device.IPAddress }) : m.address_from_dhcp_unknown()}
        {/if}
      </Card.Description>
    </Card.Header>
    <Card.Content>
      {#if data.reservedIp}
        <form method="POST" action="?/releaseIp" use:enhance={enhanceToast({ loading: m.releasing(), success: m.reservation_removed() })}>
          <Button type="submit" variant="outline"><PinOffIcon />{m.remove_the_reservation()}</Button>
        </form>
      {:else}
        <Button variant="outline" onclick={() => (reserving = true)}><PinIcon />{m.fix_the_ip_address()}</Button>
      {/if}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>{m.open_ports()}</Card.Title>
      <Card.Description>{m.the_internet_ports_forwarded_to_this_device()}</Card.Description>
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
        <p class="text-muted-foreground text-sm">{m.no_port_open_to_this_device()}</p>
      {/each}
      <Button variant="outline" class="justify-self-start" disabled={!data.device.IPAddress} onclick={() => (openingPort = true)}>
        <ArrowRightLeftIcon />{m.open_a_port()}
      </Button>
    </Card.Content>
  </Card.Root>
</div>

<ResponsiveSheet bind:open={reserving} title={m.fix_the_ip_address()}>
  <Form
    fields={reserveFields}
    action="?/reserveIp"
    values={{ ipAddress: data.device.IPAddress ?? "" }}
    messages={{ submit: m.reserve(), loading: m.reserving(), success: m.address_reserved_done() }}
    onsuccess={() => {
      reserving = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={openingPort} title={m.open_a_port()} wide>
  <Form
    fields={portFields}
    action="?/openPort"
    columns={2}
    values={{ protocol: "tcp", enabled: true }}
    messages={{ submit: m.open(), loading: m.opening_the_port(), success: m.port_opened() }}
    onsuccess={() => {
      openingPort = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet bind:open={editing} title={m.edit_the_device()}>
  <Form
    {fields}
    action="?/updateDevice"
    values={{ name: data.device.Name, type: data.device.DeviceType }}
    messages={{ submit: m.save(), loading: m.updating_the_device(), success: m.device_updated() }}
    onsuccess={async () => {
      editing = false;
      await refreshAll();
    }}
  />
</ResponsiveSheet>

<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
  <!-- Basic Information -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">{m.general()}</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">{m.status()}</dt>
        <dd class="font-medium">
          {#if data.device.Active}
            <span class="text-green-600">{m.connected()}</span>
          {:else}
            <span class="text-gray-400">{m.disconnected_dot()}</span>
          {/if}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">{m.device_type()}</dt>
        <dd class="font-medium">{data.device.DeviceType}</dd>
      </div>
      {#if data.device.Manufacturer}
        <div>
          <dt class="text-sm text-muted-foreground">{m.manufacturer()}</dt>
          <dd class="font-medium">{data.device.Manufacturer}</dd>
        </div>
      {/if}
      {#if data.device.ModelName}
        <div>
          <dt class="text-sm text-muted-foreground">{m.model()}</dt>
          <dd class="font-medium">{data.device.ModelName}</dd>
        </div>
      {/if}
    </dl>
  </div>

  <!-- Network Information -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">{m.network_information()}</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">{m.ip_address()}</dt>
        <dd class="font-mono text-sm">{data.device.IPAddress}</dd>
      </div>
      {#if data.device.PhysAddress}
        <div>
          <dt class="text-sm text-muted-foreground">{m.mac_address()}</dt>
          <dd class="font-mono text-sm">{data.device.PhysAddress}</dd>
        </div>
      {/if}
      <div>
        <dt class="text-sm text-muted-foreground">{m.ip_source()}</dt>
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
      <h2 class="text-lg font-semibold mb-3">{m.wi_fi_connection()}</h2>
      <dl class="space-y-2">
        <div>
          <dt class="text-sm text-muted-foreground">
            {m.current_frequency_band()}
          </dt>
          <dd class="font-medium">{data.device.OperatingFrequencyBand}</dd>
        </div>
        {#if data.device.SSWSta}
          <div>
            <dt class="text-sm text-muted-foreground">{m.supported_frequencies()}</dt>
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
              <dt class="text-sm text-muted-foreground">{m.supported_standards()}</dt>
              <dd class="font-medium">
                {data.device.SSWSta.SupportedStandards}
              </dd>
            </div>
          {/if}
        {/if}
        {#if data.device.OperatingStandard}
          <div>
            <dt class="text-sm text-muted-foreground">{m.current_standard()}</dt>
            <dd class="font-medium">
              WiFi {data.device.OperatingStandard.toUpperCase()}
            </dd>
          </div>
        {/if}
        {#if data.device.SignalStrength}
          <div>
            <dt class="text-sm text-muted-foreground">{m.signal_strength()}</dt>
            <dd class="font-medium">{data.device.SignalStrength} dBm</dd>
          </div>
        {/if}
        {#if data.device.LinkBandwidth}
          <div>
            <dt class="text-sm text-muted-foreground">{m.bandwidth()}</dt>
            <dd class="font-medium">{data.device.LinkBandwidth}</dd>
          </div>
        {/if}
        {#if data.device.SecurityModeEnabled}
          <div>
            <dt class="text-sm text-muted-foreground">{m.security()}</dt>
            <dd class="font-medium">{data.device.SecurityModeEnabled}</dd>
          </div>
        {/if}
      </dl>
    </div>
  {/if}

  <!-- Connection Details -->
  <div class="p-4 rounded-lg border bg-card">
    <h2 class="text-lg font-semibold mb-3">{m.connection_history()}</h2>
    <dl class="space-y-2">
      <div>
        <dt class="text-sm text-muted-foreground">{m.first_seen()}</dt>
        <dd class="font-medium">
          {new Date(data.device.FirstSeen).toLocaleString(getLocale())}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">{m.last_seen()}</dt>
        <dd class="font-medium">
          {new Date(data.device.LastConnection).toLocaleString(getLocale())}
        </dd>
      </div>
      <div>
        <dt class="text-sm text-muted-foreground">{m.last_change()}</dt>
        <dd class="font-medium">
          {new Date(data.device.LastChanged).toLocaleString(getLocale())}
        </dd>
      </div>
    </dl>
  </div>

  <!-- Speed Information (if available) -->
  {#if data.device.LastDataDownlinkRate || data.device.LastDataUplinkRate}
    <div class="p-4 rounded-lg border bg-card">
      <h2 class="text-lg font-semibold mb-3">{m.connection_speed()}</h2>
      <dl class="space-y-2">
        {#if data.device.LastDataDownlinkRate}
          <div>
            <dt class="text-sm text-muted-foreground">{m.download()}</dt>
            <dd class="font-medium">
              {(data.device.LastDataDownlinkRate / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.LastDataUplinkRate}
          <div>
            <dt class="text-sm text-muted-foreground">{m.upload()}</dt>
            <dd class="font-medium">
              {(data.device.LastDataUplinkRate / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.MaxDownlinkRateReached}
          <div>
            <dt class="text-sm text-muted-foreground">
              {m.highest_download_reached()}
            </dt>
            <dd class="font-medium">
              {(data.device.MaxDownlinkRateReached / 1000).toFixed(1)} Mbps
            </dd>
          </div>
        {/if}
        {#if data.device.MaxUplinkRateReached}
          <div>
            <dt class="text-sm text-muted-foreground">{m.highest_upload_reached()}</dt>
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
      <h2 class="text-lg font-semibold mb-3">{m.technical_details()}</h2>
      <dl class="space-y-2">
        {#if data.device.VendorClassID}
          <div>
            <dt class="text-sm text-muted-foreground">{m.vendor_class()}</dt>
            <dd class="font-mono text-sm">{data.device.VendorClassID}</dd>
          </div>
        {/if}
        {#if data.device.DHCPOption55}
          <div>
            <dt class="text-sm text-muted-foreground">{m.dhcp_options()}</dt>
            <dd class="font-mono text-sm">{data.device.DHCPOption55}</dd>
          </div>
        {/if}
        {#if data.device.Layer2Interface}
          <div>
            <dt class="text-sm text-muted-foreground">{m.layer_2_interface()}</dt>
            <dd class="font-mono text-sm">{data.device.Layer2Interface}</dd>
          </div>
        {/if}
        <div>
          <dt class="text-sm text-muted-foreground">{m.unique_id()}</dt>
          <dd class="font-mono text-xs break-all">{data.device.UniqueID}</dd>
        </div>
      </dl>
    </div>
  {/if}
</div>
