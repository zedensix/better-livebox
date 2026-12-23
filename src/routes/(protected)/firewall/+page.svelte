<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";

  let { data } = $props();

  setPageTitle(m.firewall(), "/network");

  const LEVELS = [
    { value: "Low", label: m.firewall_low(), description: m.all_outgoing_and_forwarded_incoming_traffic_goes() },
    { value: "Medium", label: m.firewall_medium(), description: m.oranges_default() },
    { value: "High", label: m.firewall_high(), description: m.only_common_services_web_mail_dns_go() },
    { value: "Custom", label: m.firewall_custom(), description: m.the_rules_set_in_oranges_interface() },
  ];

  const fields: FormField[] = [
    { name: "ipv4Level", type: "radio", label: m.ipv4_level(), options: LEVELS, variant: "cards" },
    { name: "ipv6Level", type: "radio", label: m.ipv6_level(), options: LEVELS, variant: "cards" },
    {
      name: "respondToPingIPv4",
      type: "switch",
      label: m.answer_ipv4_pings(),
      description: m.the_livebox_answers_pings_from_the_internet(),
    },
    {
      name: "respondToPingIPv6",
      type: "switch",
      label: m.answer_ipv6_pings(),
      description: m.the_livebox_answers_pings_from_the_internet(),
    },
  ];
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>Protection</Card.Title>
    <Card.Description>{m.how_traffic_between_the_internet_and_the()}</Card.Description>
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
      messages={{ submit: m.save(), loading: m.saving(), success: m.firewall_updated() }}
    />
  </Card.Content>
</Card.Root>
