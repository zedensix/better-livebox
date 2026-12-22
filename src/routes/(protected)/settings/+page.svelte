<script lang="ts">
  import { setPageTitle } from "@zedensix/ui/page-title";
  import SectionLinks from "#lib/components/section-links.svelte";
  import { settingsTabs } from "#lib/nav.ts";

  setPageTitle("Réglages");
</script>

<SectionLinks tabs={settingsTabs} />
