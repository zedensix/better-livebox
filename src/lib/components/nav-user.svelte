<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { page } from "$app/state";
  import { EllipsisVerticalIcon, LogOutIcon, UserRoundIcon } from "@lucide/svelte";
  import * as Avatar from "@zedensix/ui/avatar";
  import * as DropdownMenu from "@zedensix/ui/dropdown-menu";
  import * as Sidebar from "@zedensix/ui/sidebar";

  const sidebar = Sidebar.useSidebar();
  const user = $derived(page.data.user);
  const initials = $derived(
    (user?.name ?? "?")
      .split(/\s+/)
      .map((part: string) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  );

  let signOutForm = $state<HTMLFormElement>();
</script>

<form bind:this={signOutForm} method="POST" action="/auth/sign-out" class="hidden"></form>

<Sidebar.Menu>
  <Sidebar.MenuItem>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        {#snippet child({ props })}
          <Sidebar.MenuButton
            {...props}
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <Avatar.Root class="size-8 rounded-lg">
              <Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
            </Avatar.Root>
            <div class="grid flex-1 text-start text-sm leading-tight">
              <span class="truncate font-medium">{user?.name}</span>
              <span class="text-muted-foreground truncate text-xs">{user?.email}</span>
            </div>
            <EllipsisVerticalIcon class="ms-auto size-4" />
          </Sidebar.MenuButton>
        {/snippet}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
        side={sidebar.isMobile ? "bottom" : "right"}
        align="end"
        sideOffset={4}
      >
        <DropdownMenu.Item>
          {#snippet child({ props })}
            <a {...props} href="/settings/account"><UserRoundIcon />{m.account()}</a>
          {/snippet}
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => signOutForm?.requestSubmit()}>
          <LogOutIcon />{m.sign_out_menu()}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  </Sidebar.MenuItem>
</Sidebar.Menu>
