<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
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
    { label: m.new_application(), icon: PlusIcon, onSelect: () => (creating = true), primary: true },
  ]);

  const fields: FormField[] = [
    { name: "name", label: m.name(), placeholder: "LocalAssistant", required: true },
    {
      name: "scopes",
      type: "checkboxes",
      label: m.access(),
      options: [
        { value: "livebox:read", label: m.read(), description: m.status_devices_and_settings() },
        { value: "livebox:write", label: m.write(), description: m.wi_fi_ports_dhcp_firewall_devices() },
      ],
    },
  ];

  const date = (at: number | null) =>
    at ? new Date(at).toLocaleString(getLocale(), { dateStyle: "medium", timeStyle: "short" }) : m.never_lowercase();

  const SCOPE_LABELS: Record<string, string> = { "livebox:read": m.read(), "livebox:write": m.write() };
</script>

{#if !data.serviceAvailable}
  <Card.Root class="border-destructive/40">
    <Card.Content class="text-destructive flex gap-2 text-sm">
      <TriangleAlertIcon class="size-4 shrink-0" />
      {m.admin_password_isnt_set_the_api_and()}
    </Card.Content>
  </Card.Root>
{/if}

<Card.Root>
  <Card.Header>
    <Card.Title>Applications</Card.Title>
    <Card.Description>
      {m.applications_description()}
      <code class="text-xs">{page.url.origin}/oauth/token</code>
      <a class="underline" href="/api/docs">{m.api_documentation()}</a>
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
            {m.created_and_last_used({ created: date(app.createdAt), used: date(app.lastUsedAt) })}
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
          use:enhance={enhanceToast({ loading: m.deleting(), success: m.application_deleted() })}
        >
          <input type="hidden" name="id" value={app.id} />
          <Button type="submit" variant="ghost" size="icon" aria-label={m.delete_named({ name: app.name })}>
            <TrashIcon />
          </Button>
        </form>
      </div>
    {:else}
      <EmptyState icon={KeyRoundIcon} title={m.no_applications()} subtitle={m.create_one_to_get_a_client_id()}>
        <Button onclick={() => (creating = true)}><PlusIcon />{m.new_application()}</Button>
      </EmptyState>
    {/each}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.connected_assistants()}</Card.Title>
    <Card.Description>
      {m.connected_assistants_description()} <code class="text-xs">{page.url.origin}/mcp</code>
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
            {m.connected_and_last_used({ connected: date(client.createdAt), used: date(client.lastUsedAt) })}
          </span>
        </div>
        <form
          method="POST"
          action="?/revokeClient"
          use:enhance={enhanceToast({ loading: m.revoking(), success: m.access_revoked() })}
        >
          <input type="hidden" name="clientId" value={client.clientId} />
          <Button type="submit" variant="outline" size="sm">{m.revoke_access()}</Button>
        </form>
      </div>
    {:else}
      <p class="text-muted-foreground text-sm">{m.no_assistant_connected()}</p>
    {/each}
  </Card.Content>
</Card.Root>

<ResponsiveSheet bind:open={creating} title={m.new_application()}>
  <Form
    {fields}
    action="?/create"
    values={{ scopes: ["livebox:read"] }}
    messages={{ submit: m.create(), loading: m.creating(), success: m.application_created() }}
    onsuccess={(result) => {
      created = result?.created as typeof created;
      creating = false;
    }}
  />
</ResponsiveSheet>

<ResponsiveSheet
  bind:open={() => created !== null, (open) => { if (!open) created = null; }}
  title={m.credentials_of({ name: created?.name ?? "" })}
  description={m.the_secret_wont_be_shown_again_copy()}
>
  {#if created}
    <div class="grid gap-4">
      <CopyField label="Client ID" value={created.clientId} />
      <CopyField label="Client secret" value={created.clientSecret} />
      <Button onclick={() => (created = null)}>{m.i_copied_the_secret()}</Button>
    </div>
  {/if}
</ResponsiveSheet>
