<script lang="ts">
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
    <p>Mise à jour des informations en cours</p>
    <Spinner />
  {:else}
    <p>Dernière mise à jour: {lastUpdate.toLocaleString()}.</p>
    <button onclick={() => handleUpdate()} class="underline">
      Mettre à jour
    </button>
  {/if}
</div>
