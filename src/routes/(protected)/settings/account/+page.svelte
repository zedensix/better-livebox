<script lang="ts">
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
  import { PASSWORD_RULE_LABELS } from "#lib/password.ts";
  import { enhanceToast, toastError } from "@zedensix/ui/toast";
  import { toast } from "svelte-sonner";
  import { authClient } from "#lib/auth-client.ts";

  let { data } = $props();

  setPageTitle("Compte", "/settings");

  let errors = $state<Record<string, string[] | undefined>>({});

  const date = (at: number | null) =>
    at ? new Date(at).toLocaleDateString("fr-FR", { dateStyle: "medium" }) : "";

  async function addPasskey() {
    const result = await authClient.passkey.addPasskey({ name: navigator.platform || "Passkey" });
    if (result?.error) throw new Error(result.error.message ?? "La passkey n'a pas été ajoutée.");
    await invalidateAll();
  }

  const PASSWORD_MESSAGES = {
    password: "Nouveau mot de passe",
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

<div class="grid gap-6 lg:grid-cols-2 lg:items-start">
  <Card.Root>
    <Card.Header>
      <Card.Title>{page.data.user?.name}</Card.Title>
      <Card.Description>{page.data.user?.email}</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-6">
      <div class="grid gap-2">
        <span class="text-sm font-medium">Thème</span>
        <ThemeToggle messages={{ label: "Thème", system: "Système", light: "Clair", dark: "Sombre" }} />
      </div>
      <form method="POST" action="/auth/sign-out">
        <Button type="submit" variant="outline"><LogOutIcon />Se déconnecter</Button>
      </form>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Passkeys</Card.Title>
      <Card.Description>Se connecter avec Face ID, Touch ID, Windows Hello ou une clé de sécurité.</Card.Description>
    </Card.Header>
    <Card.Content class="grid gap-3">
      {#each data.passkeys as passkey (passkey.id)}
        <div class="flex items-center gap-3 rounded-lg border p-3">
          <FingerprintIcon class="text-muted-foreground size-5 shrink-0" />
          <div class="grid min-w-0 flex-1">
            <span class="truncate font-medium">{passkey.name}</span>
            <span class="text-muted-foreground text-xs">Ajoutée le {date(passkey.createdAt)}</span>
          </div>
          <form
            method="POST"
            action="?/deletePasskey"
            use:enhance={enhanceToast({ loading: "Suppression", success: "Passkey supprimée." })}
          >
            <input type="hidden" name="id" value={passkey.id} />
            <Button type="submit" variant="ghost" size="icon" aria-label="Supprimer {passkey.name}"><TrashIcon /></Button>
          </form>
        </div>
      {:else}
        <EmptyState icon={FingerprintIcon} title="Aucune passkey" subtitle="Ajoutez-en une pour vous connecter sans mot de passe." />
      {/each}
      <Button
        variant="outline"
        class="justify-self-start"
        onclick={() =>
          toast.promise(addPasskey(), {
            loading: "En attente de votre appareil",
            success: "Passkey ajoutée.",
            error: (error: unknown) => toastError(error, "La passkey n'a pas été ajoutée."),
          })}
      >
        <PlusIcon />Ajouter une passkey
      </Button>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Mot de passe</Card.Title>
      <Card.Description>Change le mot de passe et déconnecte vos autres sessions.</Card.Description>
    </Card.Header>
    <Card.Content>
      <form
        method="POST"
        action="?/changePassword"
        class="grid gap-4"
        use:enhance={enhanceToast({
          loading: "Changement du mot de passe",
          success: "Mot de passe changé.",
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
          label="Mot de passe actuel"
          autocomplete="current-password"
          error={errors.currentPassword}
          required
        />
        <NewPasswordFields email={page.data.user?.email} {errors} messages={PASSWORD_MESSAGES} ruleLabels={PASSWORD_RULE_LABELS} />
        <Button type="submit" class="justify-self-start"><CheckIcon />Changer le mot de passe</Button>
      </form>
    </Card.Content>
  </Card.Root>
</div>
