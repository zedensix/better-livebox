<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import SectionLinks from "#lib/components/section-links.svelte";
  import { moreTabs, settingsTabs } from "#lib/nav.ts";

  setPageTitle(m.more());
</script>

<SectionLinks tabs={[...moreTabs, ...settingsTabs]} />
