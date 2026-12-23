<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import SectionLinks from "#lib/components/section-links.svelte";
  import { settingsTabs } from "#lib/nav.ts";

  setPageTitle(m.settings());
</script>

<SectionLinks tabs={settingsTabs} />
