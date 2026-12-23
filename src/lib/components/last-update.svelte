<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { invalidate } from "$app/navigation";
  import { Spinner } from "@zedensix/ui/spinner";
  import { onMount } from "svelte";

  let lastUpdate: Date = $state(new Date());

  const updatekey = "api:data";
  let updating: boolean = $state(false);

  async function handleUpdate() {
    updating = true;
    await invalidate(updatekey);
    lastUpdate = new Date();
    updating = false;
  }

  onMount(() => {
    const interval = setInterval(async () => {
      await handleUpdate();
    }, 31000);

    return () => {
      clearInterval(interval);
    };
  });
</script>

<div class="text-sm text-muted-foreground flex items-center gap-2">
  {#if updating}
    <p>{m.refreshing()}</p>
    <Spinner />
  {:else}
    <p>{m.last_update({ date: lastUpdate.toLocaleString(getLocale()) })}</p>
    <button onclick={() => handleUpdate()} class="underline">
      {m.refresh()}
    </button>
  {/if}
</div>
