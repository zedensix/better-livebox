<script lang="ts">
  import { TriangleAlertIcon } from "@lucide/svelte";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";

  let { data } = $props();

  setPageTitle("Livebox", "/settings");

  const fields: FormField[] = [
    { name: "url", type: "url", label: "Adresse de la Livebox", required: true },
    {
      name: "password",
      type: "password",
      label: "Mot de passe administrateur",
      description: "Vérifié auprès de la Livebox, puis stocké chiffré.",
      autocomplete: "off",
      required: true,
    },
  ];
</script>

{#if data.unreachable}
  <Card.Root class="border-destructive/40">
    <Card.Content class="text-destructive flex gap-2 text-sm">
      <TriangleAlertIcon class="size-4 shrink-0" />
      La Livebox ne répond pas ou refuse le mot de passe enregistré. Vérifiez qu'elle est allumée, ou corrigez les
      réglages ci-dessous.
    </Card.Content>
  </Card.Root>
{/if}

<Card.Root>
  <Card.Header>
    <Card.Title>Accès à la Livebox</Card.Title>
    <Card.Description>
      Better Livebox se connecte à la Livebox avec ce compte administrateur pour toutes les pages, l'API et le serveur MCP.
    </Card.Description>
  </Card.Header>
  <Card.Content>
    {#if data.pinned}
      <p class="text-muted-foreground text-sm">
        Les variables LIVEBOX_URL ou ADMIN_PASSWORD fixent ces réglages sur ce serveur.
      </p>
    {:else}
      <Form
        {fields}
        action="?/save"
        values={{ url: data.url }}
        messages={{ submit: "Enregistrer", loading: "Connexion à la Livebox", success: "Livebox reliée." }}
      />
    {/if}
  </Card.Content>
</Card.Root>
