<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import ErrorPage from "@zedensix/ui/blocks/error-page";
</script>

<ErrorPage
  homeHref="/"
  messages={{
    notFoundTitle: m.page_not_found(),
    notFoundDescription: m.this_page_doesnt_exist_or_was_moved(),
    errorTitle: m.something_went_wrong(),
    errorId: m.reference(),
    home: m.back_to_home(),
  }}
/>
