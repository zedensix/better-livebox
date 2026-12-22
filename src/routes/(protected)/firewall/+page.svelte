<script lang="ts">
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";

  let { data } = $props();

  setPageTitle("Pare-feu", "/network");

  const LEVELS = [
    { value: "Low", label: "Faible", description: "Tout le trafic sortant et entrant redirigé passe." },
    { value: "Medium", label: "Moyen", description: "Le réglage d'origine d'Orange." },
    { value: "High", label: "Élevé", description: "Seuls les services courants (web, mail, DNS…) sortent." },
    { value: "Custom", label: "Personnalisé", description: "Les règles réglées dans l'interface d'Orange." },
  ];

  const fields: FormField[] = [
    { name: "ipv4Level", type: "radio", label: "Niveau IPv4", options: LEVELS, variant: "cards" },
    { name: "ipv6Level", type: "radio", label: "Niveau IPv6", options: LEVELS, variant: "cards" },
    {
      name: "respondToPingIPv4",
      type: "switch",
      label: "Répondre au ping en IPv4",
      description: "La Livebox répond aux pings venant d'internet.",
    },
    {
      name: "respondToPingIPv6",
      type: "switch",
      label: "Répondre au ping en IPv6",
      description: "La Livebox répond aux pings venant d'internet.",
    },
  ];
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Protection</Card.Title>
    <Card.Description>Le filtrage du trafic entre internet et le réseau local.</Card.Description>
  </Card.Header>
  <Card.Content>
    <Form
      {fields}
      action="?/save"
      columns={2}
      values={{
        ipv4Level: data.ipv4Level,
        ipv6Level: data.ipv6Level,
        respondToPingIPv4: data.ping.enableIPv4,
        respondToPingIPv6: data.ping.enableIPv6,
      }}
      messages={{ submit: "Enregistrer", loading: "Enregistrement", success: "Pare-feu mis à jour." }}
    />
  </Card.Content>
</Card.Root>
