<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import "./layout.css";
  import DocumentTitle from "@zedensix/ui/blocks/document-title";
  import TopLoadingBar from "@zedensix/ui/blocks/top-loading-bar";
  import { providePageTitle } from "@zedensix/ui/page-title";
  import { Toaster } from "@zedensix/ui/sonner";
  import * as Tooltip from "@zedensix/ui/tooltip";
  import { ModeWatcher } from "mode-watcher";

  let { children } = $props();

  providePageTitle();
</script>

<ModeWatcher />
<DocumentTitle appName="Better Livebox" />
<TopLoadingBar label={m.loading_the_page()} />
<Toaster />
<Tooltip.Provider>
  {@render children()}
</Tooltip.Provider>
