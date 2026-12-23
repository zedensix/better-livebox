<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale } from "#lib/paraglide/runtime.js";
  import { enhance } from "$app/forms";
  import { invalidateAll } from "$app/navigation";
  import { page } from "$app/state";
  import { CheckIcon, FingerprintIcon, LogOutIcon, PlusIcon, TrashIcon } from "@lucide/svelte";
  import EmptyState from "@zedensix/ui/blocks/empty-state";
  import NewPasswordFields from "@zedensix/ui/blocks/new-password-fields";
  import ThemeToggle from "@zedensix/ui/blocks/theme-toggle";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { passwordRuleLabels } from "#lib/password.ts";
  import { enhanceToast, toastError } from "@zedensix/ui/toast";
  import { toast } from "svelte-sonner";
  import { authClient } from "#lib/auth-client.ts";
  import LanguageSelect from "#lib/components/language-select.svelte";

  let { data } = $props();

  setPageTitle(m.account(), "/settings");

  let errors = $state<Record<string, string[] | undefined>>({});

  const date = (at: number | null) =>
    at ? new Date(at).toLocaleDateString(getLocale(), { dateStyle: "medium" }) : "";

  async function addPasskey() {
    const result = await authClient.passkey.addPasskey({ name: navigator.platform || "Passkey" });
    if (result?.error) throw new Error(result.error.message ?? m.the_passkey_wasnt_added());
    await invalidateAll();
  }

  const PASSWORD_MESSAGES = {
    password: m.new_password(),
    confirm: m.confirm_the_password(),
    mismatch: m.the_passwords_dont_match(),
    weak: m.password_weak(),
    fair: m.password_fair(),
    good: m.password_good(),
    strong: m.strong(),
    show: m.show(),
    hide: m.hide(),
  };
</script>

<div class="grid gap-6 lg:grid-cols-2 lg:items-start">
  <Card.Root>
    <Card.Header>
      <Card.Title>{page.data.user?.name}</Card.Title>
      <Card.Description>{page.data.user?.email}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-6">
      <div class="grid gap-2">
        <span class="text-sm font-medium">{m.theme()}</span>
        <ThemeToggle messages={{ label: m.theme(), system: m.system(), light: m.light(), dark: m.dark() }} />
      </div>
      <LanguageSelect />
      <form method="POST" action="/auth/sign-out">
        <Button type="submit" variant="outline"><LogOutIcon />{m.sign_out()}</Button>
      </form>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Passkeys</Card.Title>
      <Card.Description>{m.sign_in_with_face_id_touch_id()}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-3">
      {#each data.passkeys as passkey (passkey.id)}
        <div class="flex items-center gap-3 rounded-lg border p-3">
          <FingerprintIcon class="text-muted-foreground size-5 shrink-0" />
          <div class="grid min-w-0 flex-1">
            <span class="truncate font-medium">{passkey.name}</span>
            <span class="text-muted-foreground text-xs">{m.added_on({ date: date(passkey.createdAt) })}</span>
          </div>
          <form
            method="POST"
            action="?/deletePasskey"
            use:enhance={enhanceToast({ loading: m.deleting(), success: m.passkey_deleted() })}
          >
            <input type="hidden" name="id" value={passkey.id} />
            <Button type="submit" variant="ghost" size="icon" aria-label={m.delete_named({ name: passkey.name })}><TrashIcon /></Button>
          </form>
        </div>
      {:else}
        <EmptyState icon={FingerprintIcon} title={m.no_passkeys()} subtitle={m.add_one_to_sign_in_without_a()} />
      {/each}
      <Button
        variant="outline"
        class="justify-self-start"
        onclick={() =>
          toast.promise(addPasskey(), {
            loading: m.waiting_for_your_device(),
            success: m.passkey_added(),
            error: (error: unknown) => toastError(error, m.the_passkey_wasnt_added()),
          })}
      >
        <PlusIcon />{m.add_a_passkey()}
      </Button>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>{m.password()}</Card.Title>
      <Card.Description>{m.changes_the_password_and_signs_out_your()}</Card.Description>
    </Card.Header>
    <Card.Content>
      <form
        method="POST"
        action="?/changePassword"
        class="grid gap-4"
        use:enhance={enhanceToast({
          loading: m.changing_the_password(),
          success: m.password_changed(),
          reset: true,
          onFailure: (result) => {
            errors = (result?.errors as typeof errors) ?? {};
          },
          onSuccess: () => {
            errors = {};
          },
        })}
      >
        <Input
          name="currentPassword"
          type="password"
          label={m.current_password()}
          autocomplete="current-password"
          error={errors.currentPassword}
          required
        />
        <NewPasswordFields email={page.data.user?.email} {errors} messages={PASSWORD_MESSAGES} ruleLabels={passwordRuleLabels()} />
        <Button type="submit" class="justify-self-start"><CheckIcon />{m.change_the_password()}</Button>
      </form>
    </Card.Content>
  </Card.Root>
</div>
