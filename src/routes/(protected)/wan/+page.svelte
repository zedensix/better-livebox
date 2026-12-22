<script lang="ts">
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
    <CopyField {label} {value} messages={{ loading: "Copie", success: "Copié.", error: "Copie impossible : sélectionnez le texte." }} />
  </div>
{/snippet}

<div class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
  <StatCard label="Connexion" value={up ? "Connectée" : "Coupée"} icon={GlobeIcon} tone={up ? "positive" : "warning"} />
  <StatCard label="Lien" value={data.wan.LinkType.toUpperCase()} hint={data.wan.Protocol.toUpperCase()} icon={NetworkIcon} />
  <StatCard label="Livebox allumée depuis" value={formatUptime(data.device.UpTime)} icon={ClockIcon} />
  <StatCard label="Serveurs DNS" value={dns.length} icon={ServerIcon} />
</div>

<div class="grid gap-4 lg:grid-cols-2">
  <Card.Root>
    <Card.Header>
      <Card.Title class="flex items-center gap-2">
        IPv4
        <StatusBadge
          status={data.wan.ConnectionState}
          tones={{ Bound: "positive" }}
          labels={{ Bound: "Attribuée" }}
        />
      </Card.Title>
      <Card.Description>Dernière erreur : {data.wan.LastConnectionError}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-4">
      {@render field("Adresse publique", data.wan.IPAddress)}
      {@render field("Passerelle", data.wan.RemoteGateway)}
      {#each dnsIPv4 as server, index (server)}
        {@render field(`Serveur DNS ${index + 1}`, server)}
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
          labels={{ Bound: "Attribuée" }}
        />
      </Card.Title>
      <Card.Description>Dernière erreur : {data.wan.LastConnectionErrorIPv6}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-4">
      {@render field("Adresse publique", data.wan.IPv6Address)}
      {@render field("Préfixe délégué", data.wan.IPv6DelegatedPrefix)}
      {@render field("Passerelle", data.wan.RemoteGatewayIPv6)}
      {#each dnsIPv6 as server, index (server)}
        {@render field(`Serveur DNS ${index + 1}`, server)}
      {/each}
    </Card.Content>
  </Card.Root>
</div>
