<script lang="ts">
  import { enhance } from "$app/forms";
  import { ArrowRightIcon, RouterIcon, ServerIcon, ShieldCheckIcon } from "@lucide/svelte";
  import AuthShell from "@zedensix/ui/blocks/auth-shell";
  import NewPasswordFields from "@zedensix/ui/blocks/new-password-fields";
  import OtpField from "@zedensix/ui/blocks/otp-field";
  import { Button } from "@zedensix/ui/button";
  import Input from "@zedensix/ui/components/input";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { PASSWORD_RULE_LABELS } from "#lib/password.ts";
  import { enhanceToast } from "@zedensix/ui/toast";

  let { data } = $props();

  setPageTitle("Installation");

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

  const PASSWORD_MESSAGES = {
    password: "Mot de passe",
    confirm: "Confirmez le mot de passe",
    mismatch: "Les mots de passe ne correspondent pas.",
    weak: "Faible",
    fair: "Moyen",
    good: "Bon",
    strong: "Solide",
    show: "Afficher",
    hide: "Masquer",
  };
</script>

<AuthShell
  heading="Bienvenue dans Better Livebox"
  subheading={data.step === "code"
    ? "Ce serveur n'a pas encore de compte. D'abord, prouvez que c'est le vôtre."
    : "Créez maintenant le compte administrateur et reliez la Livebox."}
>
  {#snippet brand()}
    <div class="bg-primary text-primary-foreground glow grid size-12 place-items-center rounded-2xl">
      <RouterIcon class="size-6" />
    </div>
  {/snippet}

  <ol class="mb-8 flex gap-2" aria-label="Étape {stepNumber} sur 2">
    {#each [1, 2] as step (step)}
      <li class="h-1.5 flex-1 rounded-full {step <= stepNumber ? 'bg-primary' : 'bg-muted'}"></li>
    {/each}
  </ol>

  {#if data.step === "code"}
    <div class="bg-muted mb-6 flex gap-3 rounded-xl p-4 text-sm">
      <ServerIcon class="text-muted-foreground mt-0.5 size-5 shrink-0" />
      <p>
        Un code à 6 chiffres est dans le journal du serveur, sur une ligne commençant par
        <span class="font-medium">Setup code</span>. Avec Docker :
        <code class="bg-background rounded px-1 py-0.5 text-xs">docker compose logs app</code>
      </p>
    </div>
    <form method="POST" action="?/verify" class="grid gap-4" use:enhance={withErrors("Vérification du code", "Code accepté.")}>
      <OtpField name="code" label="Code d'installation" align="center" error={errors.code} required />
      <Button type="submit" class="h-11"><ArrowRightIcon />Continuer</Button>
    </form>
    <form
      method="POST"
      action="?/newCode"
      class="mt-4 text-center"
      use:enhance={enhanceToast({ loading: "Nouveau code", success: "Nouveau code affiché dans le journal." })}
    >
      <Button type="submit" variant="link">Code expiré ? En afficher un nouveau</Button>
    </form>
  {:else}
    <form method="POST" action="?/create" class="grid gap-4" use:enhance={withErrors("Création du compte", "Bienvenue.")}>
      <Input
        name="email"
        type="email"
        label="E-mail"
        autocomplete="email"
        description="Le compte administrateur. Une connexion SSO avec cet e-mail ouvrira ce compte."
        bind:value={email}
        error={errors.email}
        required
      />
      <Input name="name" label="Votre nom" autocomplete="name" maxlength={80} error={errors.name} required />
      <NewPasswordFields {email} {errors} messages={PASSWORD_MESSAGES} ruleLabels={PASSWORD_RULE_LABELS} />
      {#if data.liveboxPinned}
        <p class="text-muted-foreground text-sm">
          L'adresse et le mot de passe de la Livebox viennent de l'environnement du serveur.
        </p>
      {:else}
        <Input
          name="liveboxUrl"
          type="url"
          label="Adresse de la Livebox"
          value={data.defaultLiveboxUrl}
          error={errors.liveboxUrl}
        />
        <Input
          name="liveboxPassword"
          type="password"
          label="Mot de passe administrateur de la Livebox"
          description="Celui de l'interface d'Orange. Il est vérifié auprès de la Livebox, puis stocké chiffré."
          autocomplete="off"
          error={errors.liveboxPassword}
          required
        />
      {/if}
      <Button type="submit" class="h-11"><ShieldCheckIcon />Créer le compte</Button>
    </form>
  {/if}
</AuthShell>
