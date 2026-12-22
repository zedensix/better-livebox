<script lang="ts">
  import { page } from "$app/state";
  import { KeyRoundIcon, TriangleAlertIcon } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import { Button } from "@zedensix/ui/button";
  import { setPageTitle } from "@zedensix/ui/page-title";

  let { data } = $props();

  setPageTitle("Autoriser une application");

  const SCOPE_LABELS: Record<string, string> = {
    "livebox:read": "Lire l'état et les réglages de la Livebox",
    "livebox:write": "Modifier les réglages de la Livebox (Wi-Fi, ports, DHCP, pare-feu)",
  };
</script>

<AuthShell
  heading={data.client ? `Autoriser ${data.client.name} ?` : "Autorisation impossible"}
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
      <p class="text-muted-foreground text-sm">Cette application pourra :</p>
      <ul class="grid list-disc gap-1 ps-5 text-sm">
        {#each data.scopes as scope (scope)}
          <li>{SCOPE_LABELS[scope]}</li>
        {/each}
      </ul>
      <p class="text-muted-foreground text-sm">
        L'accès dure 30 jours sans utilisation. Vous pouvez le retirer à tout moment
        depuis la page Applications.
      </p>
      <form method="POST" class="grid gap-2 sm:grid-cols-2">
        <Button type="submit" formaction="{page.url.search}&/deny" variant="outline" class="h-11">Refuser</Button>
        <Button type="submit" formaction="{page.url.search}&/approve" class="h-11">Autoriser</Button>
      </form>
    </div>
  {/if}
</AuthShell>
