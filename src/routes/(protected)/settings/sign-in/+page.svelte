<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { enhance } from "$app/forms";
  import { CheckIcon, KeySquareIcon, PencilIcon, PlusIcon, PowerIcon, PowerOffIcon, TrashIcon } from "@lucide/svelte";
  import CopyField from "@zedensix/ui/blocks/copy-field";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import SettingSwitch from "@zedensix/ui/blocks/setting-switch";
  import { Badge } from "@zedensix/ui/badge";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Checkbox from "@zedensix/ui/components/checkbox";
  import ConfirmDialog from "@zedensix/ui/components/confirm-dialog";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";

  let { data } = $props();

  type Provider = (typeof data.providers)[number];

  let sheetOpen = $state(false);
  let editing = $state<Provider | undefined>();
  let deleting = $state<Provider | undefined>();
  let errors = $state<Record<string, string[] | undefined>>({});
  let deleteForm = $state<HTMLFormElement>();

  setPageTitle(m.sign_in_title(), "/settings", [
    { label: m.add_a_provider(), icon: PlusIcon, onSelect: () => openProvider(), primary: true },
  ]);

  function openProvider(provider?: Provider) {
    editing = provider;
    errors = {};
    sheetOpen = true;
  }

  const emailHint = (text: string) =>
    data.emailConfigured ? text : m.needs_email_set_up_smtp_first();
</script>

<div class="grid gap-6 xl:grid-cols-[minmax(20rem,32rem)_1fr] xl:items-start">
  <Card.Root>
    <Card.Header>
      <Card.Title>{m.methods()}</Card.Title>
      <Card.Description>
        {m.what_the_sign_in_page_offers_you()}
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <form method="POST" action="?/methods" class="grid gap-4" use:enhance={enhanceToast({ loading: m.saving(), success: m.sign_in_methods_saved() })}>
        <div class="divide-border divide-y">
          <SettingSwitch
            name="passwordSignIn"
            label={m.email_and_password()}
            description={m.the_administrator_accounts_password()}
            checked={data.passwordSignIn}
          />
          <SettingSwitch
            name="passkeySignIn"
            label="Passkeys"
            description={m.face_id_touch_id_windows_hello_or()}
            checked={data.passkeySignIn}
          />
          <SettingSwitch
            name="magicLinkSignIn"
            label={m.email_link()}
            description={emailHint(m.a_single_use_link_that_signs_you())}
            checked={data.magicLinkSignIn}
            disabled={!data.emailConfigured}
          />
          <SettingSwitch
            name="emailCodeSignIn"
            label={m.email_code()}
            description={emailHint(m.a_6_digit_code_handy_when_your())}
            checked={data.emailCodeSignIn}
            disabled={!data.emailConfigured}
          />
        </div>
        <Button type="submit" class="h-11 justify-self-start"><CheckIcon />{m.save()}</Button>
      </form>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>{m.single_sign_on_sso()}</Card.Title>
      <Card.Description>
        {m.any_openid_connect_provider_pangolin_authentik_keycloak()}
      </Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-3">
      {#each data.providers as provider (provider.id)}
        <div class="flex flex-wrap items-center gap-3 rounded-lg border p-3">
          <KeySquareIcon class="text-muted-foreground size-5 shrink-0" />
          <div class="grid min-w-0 flex-1">
            <span class="truncate font-medium">{provider.name}</span>
            <span class="text-muted-foreground truncate text-sm">{new URL(provider.discoveryUrl).host}</span>
          </div>
          <Badge variant={provider.enabled ? "default" : "secondary"}>{provider.enabled ? m.on() : m.off()}</Badge>
          <div class="flex gap-1">
            <Button variant="ghost" size="icon" aria-label={m.edit_named({ name: provider.name })} onclick={() => openProvider(provider)}>
              <PencilIcon />
            </Button>
            <form
              method="POST"
              action="?/toggleProvider"
              use:enhance={enhanceToast({
                loading: m.updating(),
                success: provider.enabled ? m.provider_turned_off({ name: provider.name }) : m.provider_turned_on({ name: provider.name }),
              })}
            >
              <input type="hidden" name="id" value={provider.id} />
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                aria-label={provider.enabled ? m.turn_off_named({ name: provider.name }) : m.turn_on_named({ name: provider.name })}
              >
                {#if provider.enabled}<PowerOffIcon />{:else}<PowerIcon />{/if}
              </Button>
            </form>
            <Button variant="ghost" size="icon" aria-label={m.delete_named({ name: provider.name })} onclick={() => (deleting = provider)}>
              <TrashIcon />
            </Button>
          </div>
        </div>
      {:else}
        <EmptyState
          icon={KeySquareIcon}
          title={m.no_providers()}
          subtitle={m.add_one_and_its_button_shows_up()}
        >
          <Button onclick={() => openProvider()}><PlusIcon />{m.add_a_provider()}</Button>
        </EmptyState>
      {/each}
    </Card.Content>
  </Card.Root>
</div>

<form
  bind:this={deleteForm}
  method="POST"
  action="?/deleteProvider"
  class="hidden"
  use:enhance={enhanceToast({ loading: m.deleting(), success: m.provider_deleted() })}
>
  <input type="hidden" name="id" value={deleting?.id ?? ""} />
</form>

<ConfirmDialog
  bind:open={() => deleting !== undefined, (open) => { if (!open) deleting = undefined; }}
  title={m.delete_question({ name: deleting?.name ?? "" })}
  description={m.its_button_leaves_the_sign_in_page()}
  confirmLabel={m.delete()}
  destructive
  onconfirm={() => deleteForm?.requestSubmit()}
  messages={{ confirm: m.delete(), cancel: m.cancel(), working: m.deleting() }}
/>

<ResponsiveSheet bind:open={sheetOpen} title={editing ? m.edit_named({ name: editing.name }) : m.add_a_provider()}>
  <form
    method="POST"
    action="?/saveProvider"
    class="grid gap-4 pb-4"
    use:enhance={enhanceToast({
      loading: m.checking_the_provider(),
      success: m.provider_saved(),
      onFailure: (result) => {
        errors = (result?.errors as typeof errors) ?? {};
      },
      onSuccess: () => {
        sheetOpen = false;
      },
    })}
  >
    {#if editing}
      <input type="hidden" name="id" value={editing.id} />
    {/if}
    <Input name="name" label={m.name_on_the_button()} value={editing?.name ?? ""} placeholder="Pangolin" maxlength={40} error={errors.name} required />
    <Input
      name="discoveryUrl"
      type="url"
      label={m.discovery_url()}
      value={editing?.discoveryUrl ?? ""}
      placeholder="https://auth.example.com/.well-known/openid-configuration"
      error={errors.discoveryUrl}
      required
    />
    <div class="grid gap-4 md:grid-cols-2">
      <Input name="clientId" label="Client ID" value={editing?.clientId ?? ""} autocomplete="off" error={errors.clientId} required />
      <Input
        name="clientSecret"
        type="password"
        label="Client secret"
        autocomplete="off"
        placeholder={editing ? m.unchanged() : ""}
        error={errors.clientSecret}
        required={!editing}
      />
    </div>
    {#if editing}
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">{m.redirect_uri_to_declare_at_the_provider()}</span>
        <CopyField value="{data.callbackBase}{editing.id}" label={m.copy_the_redirect_uri()} />
      </div>
    {:else}
      <p class="text-muted-foreground text-sm">
        {m.redirect_uri_hint({ base: data.callbackBase })}
      </p>
    {/if}
    <Checkbox name="enabled" label={m.show_it_on_the_sign_in_page()} checked={editing?.enabled ?? true} />
    <Button type="submit" class="h-11"><CheckIcon />{editing ? m.save() : m.add()}</Button>
  </form>
</ResponsiveSheet>
