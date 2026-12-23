<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { ClockIcon, GlobeIcon, NetworkIcon, ServerIcon } from "@lucide/svelte";
  import CopyField from "@zedensix/ui/blocks/copy-field";
  import StatCard from "@zedensix/ui/blocks/stat-card";
  import * as Card from "@zedensix/ui/card";
  import StatusBadge from "@zedensix/ui/components/status-badge";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { formatUptime } from "#lib/utils.ts";

  let { data } = $props();

  setPageTitle("Internet", "/network");

  const up = $derived(data.wan.WanState === "up");
  const dns = $derived(data.wan.DNSServers.split(",").filter(Boolean));
  const dnsIPv4 = $derived(dns.filter((server) => !server.includes(":")));
  const dnsIPv6 = $derived(dns.filter((server) => server.includes(":")));
</script>

{#snippet field(label: string, value: string)}
  <div class="grid gap-1.5">
    <span class="text-muted-foreground text-sm">{label}</span>
    <CopyField {label} {value} messages={{ loading: m.copying(), success: m.copied(), error: m.couldnt_copy_select_the_text_instead() }} />
  </div>
{/snippet}

<div class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
  <StatCard label={m.connection()} value={up ? m.wan_connected() : m.wan_down()} icon={GlobeIcon} tone={up ? "positive" : "warning"} />
  <StatCard label={m.link()} value={data.wan.LinkType.toUpperCase()} hint={data.wan.Protocol.toUpperCase()} icon={NetworkIcon} />
  <StatCard label={m.livebox_up_for()} value={formatUptime(data.device.UpTime)} icon={ClockIcon} />
  <StatCard label={m.dns_servers()} value={dns.length} icon={ServerIcon} />
</div>

<div class="grid gap-4 lg:grid-cols-2">
  <Card.Root>
    <Card.Header>
      <Card.Title class="flex items-center gap-2">
        IPv4
        <StatusBadge
          status={data.wan.ConnectionState}
          tones={{ Bound: "positive" }}
          labels={{ Bound: m.address_assigned() }}
        />
      </Card.Title>
      <Card.Description>{m.last_error({ error: data.wan.LastConnectionError })}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-4">
      {@render field(m.public_address(), data.wan.IPAddress)}
      {@render field(m.gateway(), data.wan.RemoteGateway)}
      {#each dnsIPv4 as server, index (server)}
        {@render field(m.dns_server_number({ number: index + 1 }), server)}
      {/each}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title class="flex items-center gap-2">
        IPv6
        <StatusBadge
          status={data.wan.ConnectionStateIPv6}
          tones={{ Bound: "positive" }}
          labels={{ Bound: m.address_assigned() }}
        />
      </Card.Title>
      <Card.Description>{m.last_error({ error: data.wan.LastConnectionErrorIPv6 })}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-4">
      {@render field(m.public_address(), data.wan.IPv6Address)}
      {@render field(m.delegated_prefix(), data.wan.IPv6DelegatedPrefix)}
      {@render field(m.gateway(), data.wan.RemoteGatewayIPv6)}
      {#each dnsIPv6 as server, index (server)}
        {@render field(m.dns_server_number({ number: index + 1 }), server)}
      {/each}
    </Card.Content>
  </Card.Root>
</div>
