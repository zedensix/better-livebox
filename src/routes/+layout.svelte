<script lang="ts">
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
<TopLoadingBar label="Chargement de la page" />
<Toaster />
<Tooltip.Provider>
  {@render children()}
</Tooltip.Provider>
