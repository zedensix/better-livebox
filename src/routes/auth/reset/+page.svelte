<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { enhance } from "$app/forms";
  import { RouterIcon, ServerIcon, ShieldCheckIcon, TerminalIcon } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import NewPasswordFields from "@zedensix/ui/blocks/new-password-fields";
  import { Button } from "@zedensix/ui/button";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";
  import { passwordMessages, passwordRuleLabels } from "#lib/password.ts";

  setPageTitle(m.forgotten_password());

  let sent = $state(false);
  let errors = $state<Record<string, string[] | undefined>>({});
</script>

<AuthShell heading={m.forgotten_password()} subheading={m.prove_that_this_server_is_yours_to()}>
  {#snippet brand()}
    <div class="bg-primary text-primary-foreground glow grid size-12 place-items-center rounded-2xl">
      <RouterIcon class="size-6" />
    </div>
  {/snippet}

  <div class="bg-muted mb-6 flex gap-3 rounded-xl p-4 text-sm">
    <ServerIcon class="text-muted-foreground mt-0.5 size-5 shrink-0" />
    <p>
      {m.reset_code_in_log({ line: "Password reset code" })}
      <code class="bg-background rounded px-1 py-0.5 text-xs">docker compose logs app</code>
    </p>
  </div>

  {#if sent}
    <form
      method="POST"
      action="?/reset"
      class="grid gap-4"
      use:enhance={enhanceToast({
        loading: m.changing_the_password(),
        success: m.password_changed_sign_in(),
        onFailure: (result) => {
          errors = (result?.errors as typeof errors) ?? {};
        },
      })}
    >
      <Input name="code" label={m.code_from_the_log()} autocomplete="off" error={errors.code} required />
      <NewPasswordFields {errors} messages={passwordMessages()} ruleLabels={passwordRuleLabels()} />
      <Button type="submit" class="h-11"><ShieldCheckIcon />{m.change_the_password()}</Button>
    </form>
  {:else}
    <form
      method="POST"
      action="?/sendCode"
      class="grid"
      use:enhance={enhanceToast({
        loading: m.printing_the_code(),
        success: m.the_code_is_in_the_server_log(),
        onSuccess: () => {
          sent = true;
        },
      })}
    >
      <Button type="submit" class="h-11"><TerminalIcon />{m.print_a_code_in_the_log()}</Button>
    </form>
  {/if}
  <Button href="/auth/sign-in" variant="link" class="mt-4 w-full">{m.back_to_sign_in()}</Button>
</AuthShell>
