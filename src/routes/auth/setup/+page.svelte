<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { enhance } from "$app/forms";
  import { ArrowRightIcon, RouterIcon, ServerIcon, ShieldCheckIcon } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import NewPasswordFields from "@zedensix/ui/blocks/new-password-fields";
  import OtpField from "@zedensix/ui/blocks/otp-field";
  import { Button } from "@zedensix/ui/button";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { passwordMessages, passwordRuleLabels } from "#lib/password.ts";
  import { enhanceToast } from "@zedensix/ui/toast";
  import LanguageSelect from "#lib/components/language-select.svelte";

  let { data } = $props();

  setPageTitle(m.setup());

  let errors = $state<Record<string, string[] | undefined>>({});
  let email = $state("");

  const stepNumber = $derived(data.step === "code" ? 1 : 2);

  const withErrors = (loading: string, success: string) =>
    enhanceToast({
      loading,
      success,
      onFailure: (result) => {
        errors = (result?.errors as typeof errors) ?? {};
      },
      onSuccess: () => {
        errors = {};
      },
    });
</script>

<AuthShell
  heading={m.welcome_to_better_livebox()}
  subheading={data.step === "code"
    ? m.this_server_has_no_account_yet_first()
    : m.now_create_the_administrator_account_and_link()}
>
  {#snippet brand()}
    <div class="bg-primary text-primary-foreground glow grid size-12 place-items-center rounded-2xl">
      <RouterIcon class="size-6" />
    </div>
  {/snippet}

  <ol class="mb-8 flex gap-2" aria-label={m.step_of_two({ step: stepNumber })}>
    {#each [1, 2] as step (step)}
      <li class="h-1.5 flex-1 rounded-full {step <= stepNumber ? 'bg-primary' : 'bg-muted'}"></li>
    {/each}
  </ol>

  {#if data.step === "code"}
    <div class="bg-muted mb-6 flex gap-3 rounded-xl p-4 text-sm">
      <ServerIcon class="text-muted-foreground mt-0.5 size-5 shrink-0" />
      <p>
        {m.setup_code_in_log({ line: "Setup code" })}
        <code class="bg-background rounded px-1 py-0.5 text-xs">docker compose logs app</code>
      </p>
    </div>
    <form method="POST" action="?/verify" class="grid gap-4" use:enhance={withErrors(m.checking_the_code(), m.code_accepted())}>
      <OtpField name="code" label={m.setup_code()} align="center" error={errors.code} required />
      <Button type="submit" class="h-11"><ArrowRightIcon />{m.continue()}</Button>
    </form>
    <form
      method="POST"
      action="?/newCode"
      class="mt-4 text-center"
      use:enhance={enhanceToast({ loading: m.new_code(), success: m.new_code_printed_in_the_log() })}
    >
      <Button type="submit" variant="link">{m.code_expired_print_a_new_one()}</Button>
    </form>
  {:else}
    <form method="POST" action="?/create" class="grid gap-4" use:enhance={withErrors(m.creating_the_account(), m.welcome())}>
      <Input
        name="email"
        type="email"
        label={m.email()}
        autocomplete="email"
        description={m.the_administrator_account_an_sso_sign_in()}
        bind:value={email}
        error={errors.email}
        required
      />
      <Input name="name" label={m.your_name()} autocomplete="name" maxlength={80} error={errors.name} required />
      <NewPasswordFields {email} {errors} messages={passwordMessages()} ruleLabels={passwordRuleLabels()} />
      {#if data.liveboxPinned}
        <p class="text-muted-foreground text-sm">
          {m.the_liveboxs_address_and_password_come_from()}
        </p>
      {:else}
        <Input
          name="liveboxUrl"
          type="url"
          label={m.livebox_address()}
          value={data.defaultLiveboxUrl}
          error={errors.liveboxUrl}
        />
        <Input
          name="liveboxPassword"
          type="password"
          label={m.livebox_administrator_password()}
          description={m.the_one_for_oranges_interface_it_is()}
          autocomplete="off"
          error={errors.liveboxPassword}
          required
        />
      {/if}
      <Button type="submit" class="h-11"><ShieldCheckIcon />{m.create_the_account()}</Button>
    </form>
  {/if}

  <div class="mt-8"><LanguageSelect /></div>
</AuthShell>
