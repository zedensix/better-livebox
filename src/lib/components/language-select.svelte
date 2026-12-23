<script lang="ts">
  import Select from "@zedensix/ui/components/select";
  import * as m from "#lib/paraglide/messages.js";
  import { getLocale, type Locale, locales, setLocale } from "#lib/paraglide/runtime.js";

  // Each language in its own words, so a wrong pick can be undone.
  const options = locales.map((locale) => ({
    value: locale,
    label: new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale,
  }));
</script>

<Select
  label={m.language()}
  {options}
  bind:value={() => getLocale(), (locale) => void setLocale(locale as Locale)}
/>
