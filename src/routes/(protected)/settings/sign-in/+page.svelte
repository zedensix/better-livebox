<script lang="ts">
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
  import { enhanceToast, saveToast } from "@zedensix/ui/toast";

  let { data } = $props();

  type Provider = (typeof data.providers)[number];

  let sheetOpen = $state(false);
  let editing = $state<Provider | undefined>();
  let deleting = $state<Provider | undefined>();
  let errors = $state<Record<string, string[] | undefined>>({});
  let deleteForm = $state<HTMLFormElement>();

  setPageTitle("Connexion", "/settings", [
    { label: "Ajouter un fournisseur", icon: PlusIcon, onSelect: () => openProvider(), primary: true },
  ]);

  function openProvider(provider?: Provider) {
    editing = provider;
    errors = {};
    sheetOpen = true;
  }

  const emailHint = (text: string) =>
    data.emailConfigured ? text : "Demande l'envoi d'e-mails : configurez d'abord le SMTP.";
</script>

<div class="grid gap-6 xl:grid-cols-[minmax(20rem,32rem)_1fr] xl:items-start">
  <Card.Root>
    <Card.Header>
      <Card.Title>Méthodes</Card.Title>
      <Card.Description>
        Ce que propose la page de connexion. Vous ne pouvez pas couper votre dernière façon d'entrer.
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <form method="POST" action="?/methods" class="grid gap-4" use:enhance={saveToast("Méthodes de connexion")}>
        <div class="divide-border divide-y">
          <SettingSwitch
            name="passwordSignIn"
            label="E-mail et mot de passe"
            description="Le mot de passe du compte administrateur."
            checked={data.passwordSignIn}
          />
          <SettingSwitch
            name="passkeySignIn"
            label="Passkeys"
            description="Face ID, Touch ID, Windows Hello ou une clé de sécurité."
            checked={data.passkeySignIn}
          />
          <SettingSwitch
            name="magicLinkSignIn"
            label="Lien par e-mail"
            description={emailHint("Un lien à usage unique qui connecte directement.")}
            checked={data.magicLinkSignIn}
            disabled={!data.emailConfigured}
          />
          <SettingSwitch
            name="emailCodeSignIn"
            label="Code par e-mail"
            description={emailHint("Un code à 6 chiffres, pratique quand les e-mails s'ouvrent sur un autre appareil.")}
            checked={data.emailCodeSignIn}
            disabled={!data.emailConfigured}
          />
        </div>
        <Button type="submit" class="h-11 justify-self-start"><CheckIcon />Enregistrer</Button>
      </form>
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Authentification unique (SSO)</Card.Title>
      <Card.Description>
        Tout fournisseur OpenID Connect : Pangolin, Authentik, Keycloak, Google, Microsoft Entra. Il ouvre le compte
        dont l'e-mail correspond.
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
          <Badge variant={provider.enabled ? "default" : "secondary"}>{provider.enabled ? "Activé" : "Désactivé"}</Badge>
          <div class="flex gap-1">
            <Button variant="ghost" size="icon" aria-label="Modifier {provider.name}" onclick={() => openProvider(provider)}>
              <PencilIcon />
            </Button>
            <form
              method="POST"
              action="?/toggleProvider"
              use:enhance={enhanceToast({
                loading: "Mise à jour",
                success: provider.enabled ? `${provider.name} désactivé.` : `${provider.name} activé.`,
              })}
            >
              <input type="hidden" name="id" value={provider.id} />
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                aria-label={provider.enabled ? `Désactiver ${provider.name}` : `Activer ${provider.name}`}
              >
                {#if provider.enabled}<PowerOffIcon />{:else}<PowerIcon />{/if}
              </Button>
            </form>
            <Button variant="ghost" size="icon" aria-label="Supprimer {provider.name}" onclick={() => (deleting = provider)}>
              <TrashIcon />
            </Button>
          </div>
        </div>
      {:else}
        <EmptyState
          icon={KeySquareIcon}
          title="Aucun fournisseur"
          subtitle="Ajoutez-en un et son bouton apparaît sur la page de connexion."
        >
          <Button onclick={() => openProvider()}><PlusIcon />Ajouter un fournisseur</Button>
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
  use:enhance={enhanceToast({ loading: "Suppression", success: "Fournisseur supprimé." })}
>
  <input type="hidden" name="id" value={deleting?.id ?? ""} />
</form>

<ConfirmDialog
  bind:open={() => deleting !== undefined, (open) => { if (!open) deleting = undefined; }}
  title="Supprimer {deleting?.name} ?"
  description="Son bouton quitte la page de connexion."
  confirmLabel="Supprimer"
  destructive
  onconfirm={() => deleteForm?.requestSubmit()}
  messages={{ confirm: "Supprimer", cancel: "Annuler", working: "Suppression" }}
/>

<ResponsiveSheet bind:open={sheetOpen} title={editing ? `Modifier ${editing.name}` : "Ajouter un fournisseur"}>
  <form
    method="POST"
    action="?/saveProvider"
    class="grid gap-4 pb-4"
    use:enhance={enhanceToast({
      loading: "Vérification du fournisseur",
      success: "Fournisseur enregistré.",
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
    <Input name="name" label="Nom sur le bouton" value={editing?.name ?? ""} placeholder="Pangolin" maxlength={40} error={errors.name} required />
    <Input
      name="discoveryUrl"
      type="url"
      label="URL de découverte"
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
        placeholder={editing ? "Inchangé" : ""}
        error={errors.clientSecret}
        required={!editing}
      />
    </div>
    {#if editing}
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">URI de redirection à déclarer chez le fournisseur</span>
        <CopyField value="{data.callbackBase}{editing.id}" label="Copier l'URI de redirection" />
      </div>
    {:else}
      <p class="text-muted-foreground text-sm">
        Le fournisseur demandera une URI de redirection : <span class="font-medium">{data.callbackBase}</span> suivi de
        l'identifiant du fournisseur, affiché ici une fois enregistré.
      </p>
    {/if}
    <Checkbox name="enabled" label="L'afficher sur la page de connexion" checked={editing?.enabled ?? true} />
    <Button type="submit" class="h-11"><CheckIcon />{editing ? "Enregistrer" : "Ajouter"}</Button>
  </form>
</ResponsiveSheet>
