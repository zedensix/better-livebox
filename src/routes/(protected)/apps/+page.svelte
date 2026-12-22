<script lang="ts">
  import { page } from "$app/state";
  import { enhance } from "$app/forms";
  import { BotIcon, KeyRoundIcon, PlusIcon, TrashIcon, TriangleAlertIcon } from "@lucide/svelte";
  import CopyField from "@zedensix/ui/blocks/copy-field";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import { Badge } from "@zedensix/ui/badge";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";

  let { data } = $props();

  let creating = $state(false);
  let created = $state<{ name: string; clientId: string; clientSecret: string } | null>(null);

  setPageTitle("Applications", undefined, [
    { label: "Nouvelle application", icon: PlusIcon, onSelect: () => (creating = true), primary: true },
  ]);

  const fields: FormField[] = [
    { name: "name", label: "Nom", placeholder: "LocalAssistant", required: true },
    {
      name: "scopes",
      type: "checkboxes",
      label: "Accès",
      options: [
        { value: "livebox:read", label: "Lecture", description: "État, appareils et réglages" },
        { value: "livebox:write", label: "Écriture", description: "Wi-Fi, ports, DHCP, pare-feu, appareils" },
      ],
    },
  ];

  const date = (at: number | null) =>
    at ? new Date(at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "jamais";

  const SCOPE_LABELS: Record<string, string> = { "livebox:read": "Lecture", "livebox:write": "Écriture" };
</script>

{#if !data.serviceAvailable}
  <Card.Root class="border-destructive/40">
    <Card.Content class="text-destructive flex gap-2 text-sm">
      <TriangleAlertIcon class="size-4 shrink-0" />
      ADMIN_PASSWORD n'est pas défini : l'API et le serveur MCP ne peuvent pas joindre la Livebox
      tant qu'il ne l'est pas.
    </Card.Content>
  </Card.Root>
{/if}

<Card.Root>
  <Card.Header>
    <Card.Title>Applications</Card.Title>
    <Card.Description>
      Identifiants OAuth 2 (client_credentials) pour l'API REST et le serveur MCP. Jeton sur
      <code class="text-xs">{page.url.origin}/oauth/token</code>, endpoints décrits dans la
      <a class="underline" href="/api/docs">documentation de l'API</a>.
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3">
    {#each data.apps as app (app.id)}
      <div class="flex flex-wrap items-center gap-3 rounded-lg border p-3">
        <KeyRoundIcon class="text-muted-foreground size-5" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="font-medium">{app.name}</span>
          <code class="text-muted-foreground truncate text-xs">{app.clientId}</code>
          <span class="text-muted-foreground text-xs">
            Créée le {date(app.createdAt)} · dernière utilisation : {date(app.lastUsedAt)}
          </span>
        </div>
        <div class="flex gap-1">
          {#each app.scopes as scope (scope)}
            <Badge variant="secondary">{SCOPE_LABELS[scope]}</Badge>
          {/each}
        </div>
        <form
          method="POST"
          action="?/deleteApp"
          use:enhance={enhanceToast({ loading: "Suppression", success: "Application supprimée." })}
        >
          <input type="hidden" name="id" value={app.id} />
          <Button type="submit" variant="ghost" size="icon" aria-label="Supprimer {app.name}">
            <TrashIcon />
          </Button>
        </form>
      </div>
    {:else}
      <EmptyState icon={KeyRoundIcon} title="Aucune application" subtitle="Créez-en une pour obtenir un client id et un secret.">
        <Button onclick={() => (creating = true)}><PlusIcon />Nouvelle application</Button>
      </EmptyState>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>Assistants connectés</Card.Title>
    <Card.Description>
      Applications IA connectées au serveur MCP <code class="text-xs">{page.url.origin}/mcp</code>
      après votre accord.
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-3">
    {#each data.clients as client (client.clientId)}
      <div class="flex flex-wrap items-center gap-3 rounded-lg border p-3">
        <BotIcon class="text-muted-foreground size-5" />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <span class="font-medium">{client.clientName}</span>
          <span class="text-muted-foreground truncate text-xs">{new URL(client.clientId).host}</span>
          <span class="text-muted-foreground text-xs">
            Connecté le {date(client.createdAt)} · dernière utilisation : {date(client.lastUsedAt)}
          </span>
        </div>
        <form
          method="POST"
          action="?/revokeClient"
          use:enhance={enhanceToast({ loading: "Révocation", success: "Accès retiré." })}
        >
          <input type="hidden" name="clientId" value={client.clientId} />
          <Button type="submit" variant="outline" size="sm">Retirer l'accès</Button>
        </form>
      </div>
    {:else}
      <p class="text-muted-foreground text-sm">Aucun assistant connecté.</p>
    {/each}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={creating} title="Nouvelle application">
  <Form
    {fields}
    action="?/create"
    values={{ scopes: ["livebox:read"] }}
    messages={{ submit: "Créer", loading: "Création", success: "Application créée." }}
    onsuccess={(result) => {
      created = result?.created as typeof created;
      creating = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet
  bind:open={() => created !== null, (open) => { if (!open) created = null; }}
  title="Identifiants de {created?.name}"
  description="Le secret ne sera plus affiché : copiez-le maintenant."
>
  {#if created}
    <div class="grid gap-4">
      <CopyField label="Client ID" value={created.clientId} />
      <CopyField label="Client secret" value={created.clientSecret} />
      <Button onclick={() => (created = null)}>J'ai copié le secret</Button>
    </div>
  {/if}
</ResponsiveSheet>
