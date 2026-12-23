<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { invalidate } from "$app/navigation";
  import { RefreshCwIcon } from "@lucide/svelte";
  import * as Card from "@zedensix/ui/card";
  import StatusBadge from "@zedensix/ui/components/status-badge";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { Skeleton } from "@zedensix/ui/skeleton";

  let { data } = $props();

  setPageTitle("Diagnostics", "/more", [
    { label: m.run_again(), icon: RefreshCwIcon, onSelect: () => invalidate("app:diagnostics"), primary: true },
  ]);

  type Checks = Awaited<typeof data.checks>;

  const TONES = { ok: "positive", warning: "warning", error: "negative", unknown: "neutral" } as const;
  const LABELS = { ok: "OK", warning: m.to_check(), error: m.problem(), unknown: m.unknown() };

  const count = (checks: Checks, status: Checks[number]["status"]) =>
    checks.filter((check) => check.status === status).length;

  function summary(checks: Checks) {
    const errors = count(checks, "error");
    const warnings = count(checks, "warning");
    const unknown = count(checks, "unknown");
    if (errors) return m.problems_found({ count: errors });
    if (warnings) return m.points_to_check({ count: warnings });
    if (unknown) return m.some_checks_couldnt_run();
    return m.everything_works();
  }

  const byGroup = (checks: Checks) => [...Map.groupBy(checks, (check) => check.group)];
</script>

{#await data.checks}
  <h2 class="text-2xl font-bold" aria-live="polite">{m.checking()}</h2>
  <div class="grid gap-4 md:grid-cols-2">
    {#each { length: 4 }}
      <Skeleton class="h-56 w-full rounded-xl" />
    {/each}
  </div>
{:then checks}
  <div aria-live="polite">
    <h2 class="text-2xl font-bold">{summary(checks)}</h2>
    <p class="text-muted-foreground text-sm">{m.checks_passed({ passed: count(checks, "ok"), total: checks.length })}</p>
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
