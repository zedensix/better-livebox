<script lang="ts">
  import { setPageTitle } from "@zedensix/ui/page-title";
  import SectionLinks from "#lib/components/section-links.svelte";
  import { networkTabs } from "#lib/nav.ts";

  setPageTitle("Réseau");
</script>

<SectionLinks tabs={networkTabs} />
