<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { enhance } from "$app/forms";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import {
    FingerprintIcon,
    KeySquareIcon,
    LogInIcon,
    MailCheckIcon,
    MailIcon,
    RouterIcon,
    SendIcon,
  } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import OtpField from "@zedensix/ui/blocks/otp-field";
  import ResponsiveSheet from "@zedensix/ui/blocks/responsive-sheet";
  import { Button } from "@zedensix/ui/button";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast, toastError } from "@zedensix/ui/toast";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import { authClient } from "#lib/auth-client.ts";
  import LanguageSelect from "#lib/components/language-select.svelte";

  let { data } = $props();

  setPageTitle(m.sign_in_title());

  let errors = $state<Record<string, string[] | undefined>>({});
  let emailOpen = $state(false);
  let emailStep = $state<"address" | "link" | "code">("address");
  let emailAddress = $state("");
  let emailErrors = $state<Record<string, string[] | undefined>>({});

  const byEmail = $derived(data.methods.magicLink || data.methods.emailCode);
  const alternatives = $derived(data.methods.passkey || data.methods.sso.length > 0 || byEmail);
  const keepRedirect = (action: string) => `${action}${page.url.search.replace(/^\?/, "&")}`;

  const redirectTo = () => {
    const target = page.url.searchParams.get("redirectTo");
    return target?.startsWith("/") && !target.startsWith("//") ? target : "/";
  };

  async function passkeySignIn() {
    const result = await authClient.signIn.passkey();
    if (result?.error) throw new Error(result.error.message ?? m.this_passkey_didnt_work());
    await goto(redirectTo(), { invalidateAll: true });
  }

  function handlePasskey() {
    toast.promise(passkeySignIn(), {
      loading: m.waiting_for_your_passkey(),
      success: m.signed_in(),
      error: (error: unknown) => toastError(error, m.this_passkey_didnt_work()),
    });
  }

  const SIGN_IN_ERRORS: Record<string, string> = {
    method_off: m.this_sign_in_method_is_turned_off(),
    not_found: m.this_sign_in_link_doesnt_exist(),
    signup_disabled: m.no_account_uses_this_email_here(),
    unable_to_create_user: m.no_account_uses_this_email_here(),
    account_not_linked: m.this_account_couldnt_be_linked_to_the(),
    email_not_found: m.the_provider_didnt_share_your_email(),
    state_mismatch: m.signing_in_took_too_long_or_was(),
    please_restart_the_process: m.signing_in_took_too_long_or_was(),
  };

  onMount(() => {
    const failed = page.url.searchParams.get("error");
    if (failed) toast.error(SIGN_IN_ERRORS[failed] ?? m.couldnt_sign_you_in_try_again(), { duration: 10_000 });
    if (page.url.searchParams.get("link") === "expired") {
      toast.error(m.this_link_has_expired_or_was_already());
    }
  });
</script>

<AuthShell heading={m.sign_in_title()} subheading={m.sign_in_to_manage_your_livebox()}>
  {#snippet brand()}
    <div class="bg-primary text-primary-foreground glow grid size-12 place-items-center rounded-2xl">
      <RouterIcon class="size-6" />
    </div>
  {/snippet}

  {#if data.methods.password}
    <form
      method="POST"
      action={keepRedirect("?/password")}
      class="grid gap-4"
      use:enhance={enhanceToast({
        loading: m.signing_in(),
        success: m.signed_in(),
        onFailure: (result) => {
          errors = (result?.errors as typeof errors) ?? {};
        },
      })}
    >
      <Input name="email" type="email" label={m.email()} autocomplete="username webauthn" error={errors.email} required />
      <Input
        name="password"
        type="password"
        label={m.password()}
        autocomplete="current-password"
        error={errors.password}
        required
      />
      <Button type="submit" class="h-11"><LogInIcon />{m.sign_in()}</Button>
      <Button href="/auth/reset" variant="link">{m.forgot_your_password()}</Button>
    </form>
    {#if alternatives}
      <div class="text-muted-foreground my-5 flex items-center gap-3 text-xs">
        <span class="bg-border h-px flex-1"></span>{m.or()}<span class="bg-border h-px flex-1"></span>
      </div>
    {/if}
  {/if}

  <div class="flex flex-col gap-3">
    {#if data.methods.passkey}
      <Button variant={data.methods.password ? "outline" : "default"} class="h-12" onclick={handlePasskey}>
        <FingerprintIcon />{m.sign_in_with_a_passkey()}
      </Button>
    {/if}
    {#if byEmail}
      <Button
        variant="outline"
        class="h-12"
        onclick={() => {
          emailStep = "address";
          emailErrors = {};
          emailOpen = true;
        }}
      >
        <MailIcon />{m.sign_in_by_email()}
      </Button>
    {/if}
    {#each data.methods.sso as provider (provider.id)}
      <form
        method="POST"
        action={keepRedirect("?/sso")}
        use:enhance={enhanceToast({ loading: m.opening_provider({ name: provider.name }), success: m.redirecting_to({ name: provider.name }) })}
      >
        <input type="hidden" name="provider" value={provider.id} />
        <Button type="submit" variant="outline" class="h-12 w-full">
          <KeySquareIcon />{m.continue_with({ name: provider.name })}
        </Button>
      </form>
    {/each}
  </div>

  <ResponsiveSheet
    bind:open={emailOpen}
    title={m.email_sign_in_title()}
    description={emailStep === "address" ? m.no_password_an_email_lets_you_in() : undefined}
  >
    {#if emailStep === "address"}
      <form
        method="POST"
        class="grid gap-4 pb-4"
        use:enhance={enhanceToast({
          loading: m.sending(),
          success: m.sent_check_your_inbox(),
          onFailure: (result) => {
            emailErrors = (result?.errors as typeof emailErrors) ?? {};
          },
          onSuccess: (result) => {
            emailErrors = {};
            emailStep = result?.codeSent ? "code" : "link";
          },
        })}
      >
        <Input name="email" type="email" label={m.email()} autocomplete="email" bind:value={emailAddress} error={emailErrors.email} required />
        {#if data.methods.magicLink}
          <Button type="submit" formaction={keepRedirect("?/emailLink")} class="h-12"><SendIcon />{m.get_a_link()}</Button>
        {/if}
        {#if data.methods.emailCode}
          <Button
            type="submit"
            formaction={keepRedirect("?/emailCode")}
            variant={data.methods.magicLink ? "outline" : "default"}
            class="h-12"
          >
            <MailIcon />{m.get_a_code()}
          </Button>
        {/if}
      </form>
    {:else if emailStep === "link"}
      <div class="flex flex-col items-center gap-3 pb-6 text-center">
        <MailCheckIcon class="text-primary size-10" />
        <p class="font-medium">{m.check_your_inbox()}</p>
        <p class="text-muted-foreground text-sm">
          {m.link_on_its_way({ email: emailAddress })}
        </p>
        <Button variant="ghost" onclick={() => (emailStep = "address")}>{m.use_another_email()}</Button>
      </div>
    {:else}
      <form
        method="POST"
        action={keepRedirect("?/verifyCode")}
        class="grid gap-4 pb-4"
        use:enhance={enhanceToast({
          loading: m.checking_the_code(),
          success: m.signed_in(),
          onFailure: (result) => {
            emailErrors = (result?.errors as typeof emailErrors) ?? {};
          },
        })}
      >
        <input type="hidden" name="email" value={emailAddress} />
        <p class="text-muted-foreground text-sm">
          {m.code_on_its_way({ email: emailAddress })}
        </p>
        <OtpField name="code" label="Code" align="center" error={emailErrors.code} required />
        <Button type="submit" class="h-12"><LogInIcon />{m.sign_in()}</Button>
      </form>
    {/if}
  </ResponsiveSheet>

  <div class="mt-8"><LanguageSelect /></div>
</AuthShell>
