<script lang="ts">
  import { setPageTitle } from "@zedensix/ui/page-title";
  import SectionLinks from "#lib/components/section-links.svelte";
  import { moreTabs, settingsTabs } from "#lib/nav.ts";

  setPageTitle("Plus");
</script>

<SectionLinks tabs={[...moreTabs, ...settingsTabs]} />
