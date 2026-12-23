<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { page } from "$app/state";
  import { KeyRoundIcon, TriangleAlertIcon } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import { Button } from "@zedensix/ui/button";
  import { setPageTitle } from "@zedensix/ui/page-title";

  let { data } = $props();

  setPageTitle(m.authorize_an_application());

  const SCOPE_LABELS: Record<string, string> = {
    "livebox:read": m.read_the_liveboxs_status_and_settings(),
    "livebox:write": m.change_the_liveboxs_settings_wi_fi_ports(),
  };
</script>

<AuthShell
  heading={data.client ? m.authorize_question({ name: data.client.name }) : m.cant_authorize()}
  subheading={data.client ? data.client.host : undefined}
>
  {#snippet brand()}
    {#if data.client?.logo}
      <img src={data.client.logo} alt="" class="size-12 rounded-2xl" />
    {:else}
      <div class="bg-primary text-primary-foreground glow grid size-12 place-items-center rounded-2xl">
        <KeyRoundIcon class="size-6" />
      </div>
    {/if}
  {/snippet}
  {#if data.problem}
    <p class="text-destructive flex gap-2 text-sm">
      <TriangleAlertIcon class="size-4 shrink-0" />
      {data.problem}
    </p>
  {:else}
    <div class="grid gap-4">
      <p class="text-muted-foreground text-sm">{m.this_application_will_be_able_to()}</p>
      <ul class="grid list-disc gap-1 ps-5 text-sm">
        {#each data.scopes as scope (scope)}
          <li>{SCOPE_LABELS[scope]}</li>
        {/each}
      </ul>
      <p class="text-muted-foreground text-sm">
        {m.access_ends_after_30_days_without_use()}
      </p>
      <form method="POST" class="grid gap-2 sm:grid-cols-2">
        <Button type="submit" formaction="{page.url.search}&/deny" variant="outline" class="h-11">{m.deny()}</Button>
        <Button type="submit" formaction="{page.url.search}&/approve" class="h-11">{m.allow()}</Button>
      </form>
    </div>
  {/if}
</AuthShell>
