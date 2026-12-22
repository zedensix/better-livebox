<script lang="ts">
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

  let { data } = $props();

  setPageTitle("Connexion");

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
    if (result?.error) throw new Error(result.error.message ?? "Cette passkey n'a pas fonctionné.");
    await goto(redirectTo(), { invalidateAll: true });
  }

  function handlePasskey() {
    toast.promise(passkeySignIn(), {
      loading: "En attente de votre passkey",
      success: "Connecté.",
      error: (error: unknown) => toastError(error, "Cette passkey n'a pas fonctionné."),
    });
  }

  const SIGN_IN_ERRORS: Record<string, string> = {
    method_off: "Cette méthode de connexion est désactivée sur ce serveur.",
    not_found: "Ce lien de connexion n'existe pas.",
    signup_disabled: "Aucun compte n'utilise cet e-mail ici.",
    unable_to_create_user: "Aucun compte n'utilise cet e-mail ici.",
    account_not_linked: "Ce compte n'a pas pu être relié au fournisseur.",
    email_not_found: "Le fournisseur n'a pas transmis votre e-mail.",
    state_mismatch: "La connexion a pris trop de temps ou a été ouverte deux fois. Recommencez.",
    please_restart_the_process: "La connexion a pris trop de temps ou a été ouverte deux fois. Recommencez.",
  };

  onMount(() => {
    const failed = page.url.searchParams.get("error");
    if (failed) toast.error(SIGN_IN_ERRORS[failed] ?? "La connexion n'a pas abouti. Réessayez.", { duration: 10_000 });
    if (page.url.searchParams.get("link") === "expired") {
      toast.error("Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.");
    }
  });
</script>

<AuthShell heading="Connexion" subheading="Connectez-vous pour gérer votre Livebox.">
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
        loading: "Connexion",
        success: "Connecté.",
        onFailure: (result) => {
          errors = (result?.errors as typeof errors) ?? {};
        },
      })}
    >
      <Input name="email" type="email" label="E-mail" autocomplete="username webauthn" error={errors.email} required />
      <Input
        name="password"
        type="password"
        label="Mot de passe"
        autocomplete="current-password"
        error={errors.password}
        required
      />
      <Button type="submit" class="h-11"><LogInIcon />Se connecter</Button>
    </form>
    {#if alternatives}
      <div class="text-muted-foreground my-5 flex items-center gap-3 text-xs">
        <span class="bg-border h-px flex-1"></span>ou<span class="bg-border h-px flex-1"></span>
      </div>
    {/if}
  {/if}

  <div class="flex flex-col gap-3">
    {#if data.methods.passkey}
      <Button variant={data.methods.password ? "outline" : "default"} class="h-12" onclick={handlePasskey}>
        <FingerprintIcon />Se connecter avec une passkey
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
        <MailIcon />Se connecter par e-mail
      </Button>
    {/if}
    {#each data.methods.sso as provider (provider.id)}
      <form
        method="POST"
        action={keepRedirect("?/sso")}
        use:enhance={enhanceToast({ loading: `Ouverture de ${provider.name}`, success: `Redirection vers ${provider.name}.` })}
      >
        <input type="hidden" name="provider" value={provider.id} />
        <Button type="submit" variant="outline" class="h-12 w-full">
          <KeySquareIcon />Continuer avec {provider.name}
        </Button>
      </form>
    {/each}
  </div>

  <ResponsiveSheet
    bind:open={emailOpen}
    title="Connexion par e-mail"
    description={emailStep === "address" ? "Sans mot de passe : un e-mail vous donne accès." : undefined}
  >
    {#if emailStep === "address"}
      <form
        method="POST"
        class="grid gap-4 pb-4"
        use:enhance={enhanceToast({
          loading: "Envoi",
          success: "Envoyé. Regardez votre boîte de réception.",
          onFailure: (result) => {
            emailErrors = (result?.errors as typeof emailErrors) ?? {};
          },
          onSuccess: (result) => {
            emailErrors = {};
            emailStep = result?.codeSent ? "code" : "link";
          },
        })}
      >
        <Input name="email" type="email" label="E-mail" autocomplete="email" bind:value={emailAddress} error={emailErrors.email} required />
        {#if data.methods.magicLink}
          <Button type="submit" formaction={keepRedirect("?/emailLink")} class="h-12"><SendIcon />Recevoir un lien</Button>
        {/if}
        {#if data.methods.emailCode}
          <Button
            type="submit"
            formaction={keepRedirect("?/emailCode")}
            variant={data.methods.magicLink ? "outline" : "default"}
            class="h-12"
          >
            <MailIcon />Recevoir un code
          </Button>
        {/if}
      </form>
    {:else if emailStep === "link"}
      <div class="flex flex-col items-center gap-3 pb-6 text-center">
        <MailCheckIcon class="text-primary size-10" />
        <p class="font-medium">Regardez votre boîte de réception</p>
        <p class="text-muted-foreground text-sm">
          Si {emailAddress} a un compte, un lien de connexion arrive. Il fonctionne une fois, pendant 10 minutes.
        </p>
        <Button variant="ghost" onclick={() => (emailStep = "address")}>Utiliser un autre e-mail</Button>
      </div>
    {:else}
      <form
        method="POST"
        action={keepRedirect("?/verifyCode")}
        class="grid gap-4 pb-4"
        use:enhance={enhanceToast({
          loading: "Vérification du code",
          success: "Connecté.",
          onFailure: (result) => {
            emailErrors = (result?.errors as typeof emailErrors) ?? {};
          },
        })}
      >
        <input type="hidden" name="email" value={emailAddress} />
        <p class="text-muted-foreground text-sm">
          Si {emailAddress} a un compte, un code à 6 chiffres arrive. Il expire dans 10 minutes.
        </p>
        <OtpField name="code" label="Code" align="center" error={emailErrors.code} required />
        <Button type="submit" class="h-12"><LogInIcon />Se connecter</Button>
      </form>
    {/if}
  </ResponsiveSheet>
</AuthShell>
