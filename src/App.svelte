<script lang="ts">
  import SiteHeader from "./components/SiteHeader.svelte";
  import Explorer from "./features/endpoints/Explorer.svelte";
  import StandardsPage from "./StandardsPage.svelte";
  import { provideI18n } from "./i18n/context.svelte";

  provideI18n();
  const showStandards = location.pathname === "/standards";
</script>
<div class="shell" class:standards-shell={showStandards}>
  <SiteHeader {showStandards}/>
  {#if showStandards}
    <StandardsPage/>
  {:else}
    <Explorer/>
  {/if}
</div>

<style>
.shell { display: flex; flex-direction: column; height: 100vh; min-height: 650px; overflow: hidden; }
@media (max-width: 650px) { .shell { height: auto; min-height: 100dvh; overflow: visible; } }
</style>
