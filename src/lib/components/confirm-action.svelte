<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import type { Component } from "svelte";
  import { enhance } from "$app/forms";
  import { Button } from "@zedensix/ui/button";
  import ConfirmDialog from "@zedensix/ui/components/confirm-dialog";
  import { enhanceToast } from "@zedensix/ui/toast";

  let {
    action,
    label,
    icon: Icon,
    title,
    description,
    loading,
    success,
    values = {},
    disabled = false,
  }: {
    action: string;
    label: string;
    icon: Component;
    title: string;
    description: string;
    loading: string;
    success: string;
    values?: Record<string, string>;
    disabled?: boolean;
  } = $props();

  let open = $state(false);
  let form: HTMLFormElement;
</script>

<form bind:this={form} method="POST" {action} use:enhance={enhanceToast({ loading, success })}>
  {#each Object.entries(values) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  <Button variant="destructive" {disabled} onclick={() => (open = true)}><Icon />{label}</Button>
</form>

<ConfirmDialog
  bind:open
  {title}
  {description}
  confirmLabel={label}
  destructive
  messages={{ cancel: m.cancel() }}
  onconfirm={() => form.requestSubmit()}
/>
