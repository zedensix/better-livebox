<script lang="ts">
  import { Button } from "@zedensix/ui/button";
  import { setPageTitle } from "@zedensix/ui/page-title";

  setPageTitle("Diagnostics");

  let { data } = $props();
</script>

<div class="p-4">
  <Button class="w-full mb-3">Lancer les diagnostics</Button>
  <pre class="bg-muted overflow-x-auto rounded-lg p-4 text-xs">{JSON.stringify(data.diag, null, 2)}</pre>
</div>
