<script lang="ts">
  import { enhance } from "$app/forms";
  import { SendIcon, TrashIcon } from "@lucide/svelte";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";

  let { data } = $props();

  setPageTitle("E-mail", "/settings");

  const fields: FormField[] = $derived([
    { name: "host", label: "Hôte SMTP", placeholder: "smtp.example.com", required: true },
    { name: "port", type: "number", label: "Port", placeholder: "587", required: true },
    {
      name: "security",
      type: "segmented",
      label: "Chiffrement",
      options: [
        { value: "starttls", label: "STARTTLS" },
        { value: "tls", label: "TLS" },
        { value: "none", label: "Aucun" },
      ],
      span: "full",
    },
    { name: "username", label: "Utilisateur", autocomplete: "off" },
    {
      name: "password",
      type: "password",
      label: "Mot de passe",
      autocomplete: "off",
      placeholder: data.smtp ? "Inchangé" : "",
    },
    { name: "fromAddress", type: "email", label: "E-mail d'expédition", required: true },
    { name: "fromName", label: "Nom d'expédition", placeholder: "Better Livebox", required: true },
  ]);
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Serveur SMTP</Card.Title>
    <Card.Description>
      Sert aux liens et codes de connexion par e-mail. Le mot de passe est stocké chiffré.
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-6">
    <Form
      {fields}
      action="?/save"
      columns={2}
      values={data.smtp ?? { port: "587", security: "starttls", fromName: "Better Livebox" }}
      messages={{ submit: "Enregistrer", loading: "Enregistrement", success: "Réglages SMTP enregistrés." }}
    />
    {#if data.smtp}
      <div class="flex flex-wrap gap-2 border-t pt-6">
        <form method="POST" action="?/test" use:enhance={enhanceToast({ loading: "Envoi du test", success: "E-mail de test envoyé." })}>
          <Button type="submit" variant="outline"><SendIcon />Envoyer un e-mail de test</Button>
        </form>
        <form method="POST" action="?/remove" use:enhance={enhanceToast({ loading: "Suppression", success: "SMTP retiré." })}>
          <Button type="submit" variant="ghost"><TrashIcon />Retirer le SMTP</Button>
        </form>
      </div>
    {/if}
  </Card.Content>
</Card.Root>
