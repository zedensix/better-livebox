<script lang="ts">
  import { invalidate } from "$app/navigation";
  import { RefreshCwIcon } from "@lucide/svelte";
  import * as Card from "@zedensix/ui/card";
  import StatusBadge from "@zedensix/ui/components/status-badge";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { Skeleton } from "@zedensix/ui/skeleton";

  let { data } = $props();

  setPageTitle("Diagnostics", "/more", [
    { label: "Relancer", icon: RefreshCwIcon, onSelect: () => invalidate("app:diagnostics"), primary: true },
  ]);

  type Checks = Awaited<typeof data.checks>;

  const TONES = { ok: "positive", warning: "warning", error: "negative", unknown: "neutral" } as const;
  const LABELS = { ok: "OK", warning: "À vérifier", error: "Problème", unknown: "Inconnu" };

  const count = (checks: Checks, status: Checks[number]["status"]) =>
    checks.filter((check) => check.status === status).length;

  function summary(checks: Checks) {
    const errors = count(checks, "error");
    const warnings = count(checks, "warning");
    const unknown = count(checks, "unknown");
    if (errors) return errors > 1 ? `${errors} problèmes détectés` : "1 problème détecté";
    if (warnings) return warnings > 1 ? `${warnings} points à vérifier` : "1 point à vérifier";
    if (unknown) return "Certaines vérifications n'ont pas abouti";
    return "Tout fonctionne";
  }

  const byGroup = (checks: Checks) => [...Map.groupBy(checks, (check) => check.group)];
</script>

{#await data.checks}
  <h2 class="text-2xl font-bold" aria-live="polite">Vérification en cours</h2>
  <div class="grid gap-4 md:grid-cols-2">
    {#each { length: 4 }}
      <Skeleton class="h-56 w-full rounded-xl" />
    {/each}
  </div>
{:then checks}
  <div aria-live="polite">
    <h2 class="text-2xl font-bold">{summary(checks)}</h2>
    <p class="text-muted-foreground text-sm">{count(checks, "ok")} vérifications sur {checks.length} sont bonnes.</p>
  </div>
  <div class="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-4">
    {#each byGroup(checks) as [group, items] (group)}
      <Card.Root>
        <Card.Header>
          <Card.Title>{group}</Card.Title>
        </Card.Header>
        <Card.Content class="grid gap-4">
          {#each items as check (check.id)}
            <div class="flex items-start justify-between gap-3">
              <div class="grid min-w-0 gap-0.5">
                <span class="font-medium">{check.title}</span>
                <span class="text-muted-foreground text-sm break-words">{check.detail}</span>
                {#if check.advice}<span class="text-sm">{check.advice}</span>{/if}
              </div>
              <StatusBadge status={check.status} tones={TONES} labels={LABELS} class="shrink-0" />
            </div>
          {/each}
        </Card.Content>
      </Card.Root>
    {/each}
  </div>
{/await}
