<script lang="ts">
  import { navigating, page } from "$app/state";
  import { isUnder } from "@zedensix/ui/blocks/bottom-nav";
  import * as Sidebar from "@zedensix/ui/sidebar";
  import type { NavSectionType } from "#lib/nav.ts";
  import { cn } from "@zedensix/ui/utils";
  import { LoaderCircleIcon } from "@lucide/svelte";

  type Props = {
    section: NavSectionType;
  };

  let { section }: Props = $props();

  const sidebar = Sidebar.useSidebar();

  let loadingItem: string = $state("");

  async function handleNavigate() {
    loadingItem = navigating.to?.url.pathname || "";

    await navigating.complete;
    loadingItem = "";
    sidebar.setOpenMobile(false);
  }

  $effect(() => {
    if (navigating.to) {
      void handleNavigate();
    }
  });
</script>

<Sidebar.Group class="group-data-[collapsible=icon]:hidden">
  <Sidebar.GroupLabel>{section.title}</Sidebar.GroupLabel>
  <Sidebar.Menu>
    {#each section.items as item (item.href)}
      {@const isActive = isUnder(page.url.pathname, item.href)}
      <Sidebar.MenuItem>
        <Sidebar.MenuButton
          class={cn(
            isActive && "bg-primary/5 text-primary hover:text-primary",
            loadingItem === item.href && "pointer-events-none opacity-50",
          )}
        >
          {#snippet child({ props })}
            <a {...props} href={item.href}>
              <item.icon />
              <span>{item.label}</span>
              {#if loadingItem === item.href}
                <LoaderCircleIcon class="size-4! animate-spin ml-auto" />
              {/if}
            </a>
          {/snippet}
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    {/each}
  </Sidebar.Menu>
</Sidebar.Group>
