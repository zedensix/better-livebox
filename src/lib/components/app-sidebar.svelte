<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { CircleDotIcon } from "@lucide/svelte";
  import NavUser from "#lib/components/nav-user.svelte";
  import * as Sidebar from "@zedensix/ui/sidebar";
  import type { ComponentProps } from "svelte";
  import NavSection from "#lib/components/nav-section.svelte";
  import { sections } from "#lib/nav.ts";
  import { CirclePowerIcon } from "@lucide/svelte";
  import { cn } from "@zedensix/ui/utils";
  import { formatUptime } from "#lib/utils.ts";
  import * as Tooltip from "@zedensix/ui/tooltip";
  import type { DeviceInfo } from "#lib/server/api/model.ts";

  type Props = ComponentProps<typeof Sidebar.Root> & {
    deviceInfo: DeviceInfo | null;
  };

  let { deviceInfo, ...restProps }: Props = $props();
</script>

<Sidebar.Root collapsible="offcanvas" {...restProps}>
  <Sidebar.Header>
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton class="data-[slot=sidebar-menu-button]:p-1.5!">
          {#snippet child({ props })}
            <div {...props}>
              <CircleDotIcon class="size-5!" />
              <span
                class="text-base font-semibold flex justify-between items-center w-full"
              >
                {deviceInfo?.ProductClass ?? "Livebox"}
                  <Tooltip.Root>
                    <Tooltip.Trigger>
                      <CirclePowerIcon
                        class={cn(
                          "size-5!",
                          deviceInfo?.DeviceStatus === "Up"
                            ? "text-green-500"
                            : "text-red-500"
                        )}
                      />
                    </Tooltip.Trigger>
                    <Tooltip.Content>
                      {#if deviceInfo?.DeviceStatus === "Up"}
                        {m.online_for({ uptime: formatUptime(deviceInfo?.UpTime ?? 0) })}
                      {:else}
                        {m.offline()}
                      {/if}
                    </Tooltip.Content>
                  </Tooltip.Root>
              </span>
            </div>
          {/snippet}
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Header>
  <Sidebar.Content>
    {#each sections as section (section.title)}
      <NavSection {section} />
    {/each}
  </Sidebar.Content>
  <Sidebar.Footer>
    <NavUser />
  </Sidebar.Footer>
</Sidebar.Root>
