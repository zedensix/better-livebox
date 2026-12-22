<script lang="ts">
  import NavCards, { type SectionTab } from "@zedensix/ui/blocks/nav-cards";
  import * as Card from "@zedensix/ui/card";

  let { tabs }: { tabs: SectionTab[] } = $props();
</script>

<!-- Nav cards are a phone pattern; desktop reaches these pages from the sidebar, but a direct visit still gets a grid. -->
<NavCards {tabs} />
<div class="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
  {#each tabs as tab (tab.href)}
    <a href={tab.href} class="group">
      <Card.Root class="group-hover:border-primary/40 h-full transition-colors">
        <Card.Header>
          <tab.icon class="text-primary size-6" />
          <Card.Title>{tab.label}</Card.Title>
          <Card.Description>{tab.description}</Card.Description>
        </Card.Header>
      </Card.Root>
    </a>
  {/each}
</div>
