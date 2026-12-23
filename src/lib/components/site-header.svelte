<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { ArrowLeftIcon } from "@lucide/svelte";
  import IconButton from "@zedensix/ui/blocks/icon-button";
  import { Button } from "@zedensix/ui/button";
  import { usePageTitle } from "@zedensix/ui/page-title";
  import { Separator } from "@zedensix/ui/separator";
  import * as Sidebar from "@zedensix/ui/sidebar";

  const title = usePageTitle();
</script>

<header
  class="h-(--header-height) bg-background/80 sticky top-0 z-30 flex shrink-0 items-center gap-2 border-b pt-(--safe-top) backdrop-blur md:static md:pt-0"
>
  <div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
    <Sidebar.Trigger class="-ms-1 hidden md:inline-flex" />
    <Separator
      orientation="vertical"
      class="mx-2 hidden data-[orientation=vertical]:h-4 md:block"
    />
    {#if title.backHref}
      <IconButton label={m.back()} icon={ArrowLeftIcon} href={title.backHref} variant="ghost" />
    {/if}
    <h1 class="truncate text-lg font-semibold md:text-base">{title.current}</h1>
    <div class="ms-auto flex items-center gap-2">
      {#each title.actions as action (action.label)}
        <Button
          variant={action.primary ? "default" : "outline"}
          size="sm"
          href={action.href}
          onclick={action.onSelect}
        >
          <action.icon />
          <span class="hidden sm:inline">{action.label}</span>
        </Button>
      {/each}
    </div>
  </div>
</header>
