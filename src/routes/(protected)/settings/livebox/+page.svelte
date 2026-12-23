<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { PowerIcon, TriangleAlertIcon } from "@lucide/svelte";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import ConfirmAction from "#lib/components/confirm-action.svelte";

  let { data } = $props();

  setPageTitle("Livebox", "/settings");

  const fields: FormField[] = [
    { name: "url", type: "url", label: m.livebox_address(), required: true },
    {
      name: "password",
      type: "password",
      label: m.administrator_password(),
      description: m.checked_with_the_livebox_then_stored_encrypted(),
      autocomplete: "off",
      required: true,
    },
  ];
</script>

{#if data.unreachable}
  <Card.Root class="border-destructive/40">
    <Card.Content class="text-destructive flex gap-2 text-sm">
      <TriangleAlertIcon class="size-4 shrink-0" />
      {m.the_livebox_doesnt_answer_or_refuses_the()}
    </Card.Content>
  </Card.Root>
{/if}

<Card.Root>
  <Card.Header>
    <Card.Title>{m.livebox_access()}</Card.Title>
    <Card.Description>
      {m.better_livebox_signs_in_to_the_livebox()}
    </Card.Description>
  </Card.Header>
  <Card.Content>
    {#if data.pinned}
      <p class="text-muted-foreground text-sm">
        {m.livebox_settings_pinned()}
      </p>
    {:else}
      <Form
        {fields}
        action="?/save"
        values={{ url: data.url }}
        messages={{ submit: m.save(), loading: m.connecting_to_the_livebox(), success: m.livebox_linked() }}
      />
    {/if}
  </Card.Content>
</Card.Root>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.restart_title()}</Card.Title>
    <Card.Description>{m.internet_wi_fi_phone_and_tv_are()}</Card.Description>
  </Card.Header>
  <Card.Content>
    <ConfirmAction
      action="?/reboot"
      label={m.restart()}
      icon={PowerIcon}
      title={m.restart_the_livebox()}
      description={m.the_whole_house_loses_internet_for_a()}
      loading={m.sending_the_request()}
      success={m.the_livebox_is_restarting()}
      disabled={!data.reachable}
    />
  </Card.Content>
</Card.Root>
