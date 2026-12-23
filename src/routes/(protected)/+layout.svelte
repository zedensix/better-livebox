<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import BottomNav from "@zedensix/ui/blocks/bottom-nav";
  import NavCards from "@zedensix/ui/blocks/nav-cards";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import InstallPrompt from "@zedensix/ui/blocks/install-prompt";
  import * as Sidebar from "@zedensix/ui/sidebar";
  import AppSidebar from "#lib/components/app-sidebar.svelte";
  import SiteHeader from "#lib/components/site-header.svelte";
  import { bottomNav, isBottomNavActive, moreTabs, settingsTabs } from "#lib/nav.ts";

  let { children, data } = $props();

  // The bottom bar's m.more() opens a drawer instead of a page.
  let moreOpen = $state(false);
  beforeNavigate((navigation) => {
    if (navigation.type === "link" && navigation.to?.url.pathname === "/more" && innerWidth < 768) {
      navigation.cancel();
      moreOpen = true;
    }
  });
  afterNavigate(() => {
    moreOpen = false;
  });
</script>

<Sidebar.Provider
  style="--sidebar-width: calc(var(--spacing) * 72); --header-height: calc(var(--spacing) * 14);"
>
  <AppSidebar variant="inset" deviceInfo={data.deviceInfo} />
  <Sidebar.Inset>
    <SiteHeader />
    <div class="@container/main flex flex-1 flex-col gap-4 p-4 pb-32 md:gap-6 md:p-6">
      {@render children()}
    </div>
  </Sidebar.Inset>
</Sidebar.Provider>
<BottomNav items={bottomNav} isActive={isBottomNavActive} label="Navigation" />
<ResponsiveSheet bind:open={moreOpen} title={m.more()}>
  <div class="grid gap-4 pb-4">
    <NavCards tabs={moreTabs} />
    <NavCards tabs={settingsTabs} />
  </div>
</ResponsiveSheet>
<InstallPrompt
  appName="Better Livebox"
  storageKey="better-livebox-install-prompt"
  messages={{
    description: m.add_better_livebox_to_your_home_screen(),
    appleShare: m.tap_safaris_share_button(),
    appleAdd: m.choose_add_to_home_screen(),
    menuOpen: m.open_the_browsers_menu(),
    menuInstall: m.choose_install_app(),
    gotIt: m.got_it(),
    install: m.install(),
    notNow: m.not_now(),
  }}
>
  {#snippet brand()}
    <img src="/icon-192.png" alt="" class="size-14 rounded-2xl" />
  {/snippet}
</InstallPrompt>
