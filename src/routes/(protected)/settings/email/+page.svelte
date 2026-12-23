<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { enhance } from "$app/forms";
  import { SendIcon, TrashIcon } from "@lucide/svelte";
  import { Button } from "@zedensix/ui/button";
  import * as Card from "@zedensix/ui/card";
  import Form, { type FormField } from "@zedensix/ui/components/form";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { enhanceToast } from "@zedensix/ui/toast";

  let { data } = $props();

  setPageTitle(m.email(), "/settings");

  const fields: FormField[] = $derived([
    { name: "host", label: m.smtp_host(), placeholder: "smtp.example.com", required: true },
    { name: "port", type: "number", label: "Port", placeholder: "587", required: true },
    {
      name: "security",
      type: "segmented",
      label: m.encryption(),
      options: [
        { value: "starttls", label: "STARTTLS" },
        { value: "tls", label: "TLS" },
        { value: "none", label: m.none() },
      ],
      span: "full",
    },
    { name: "username", label: m.username(), autocomplete: "off" },
    {
      name: "password",
      type: "password",
      label: m.password(),
      autocomplete: "off",
      placeholder: data.smtp ? m.unchanged() : "",
    },
    { name: "fromAddress", type: "email", label: m.sender_email(), required: true },
    { name: "fromName", label: m.sender_name(), placeholder: "Better Livebox", required: true },
  ]);
</script>

<Card.Root>
  <Card.Header>
    <Card.Title>{m.smtp_server()}</Card.Title>
    <Card.Description>
      {m.used_for_sign_in_links_and_codes()}
    </Card.Description>
  </Card.Header>
  <Card.Content class="grid gap-6">
    <Form
      {fields}
      action="?/save"
      columns={2}
      values={data.smtp ?? { port: "587", security: "starttls", fromName: "Better Livebox" }}
      messages={{ submit: m.save(), loading: m.saving(), success: m.smtp_settings_saved() }}
    />
    {#if data.smtp}
      <div class="flex flex-wrap gap-2 border-t pt-6">
        <form method="POST" action="?/test" use:enhance={enhanceToast({ loading: m.sending_the_test(), success: m.test_email_sent() })}>
          <Button type="submit" variant="outline"><SendIcon />{m.send_a_test_email()}</Button>
        </form>
        <form method="POST" action="?/remove" use:enhance={enhanceToast({ loading: m.deleting(), success: m.smtp_removed() })}>
          <Button type="submit" variant="ghost"><TrashIcon />{m.remove_smtp()}</Button>
        </form>
      </div>
    {/if}
  </Card.Content>
</Card.Root>
