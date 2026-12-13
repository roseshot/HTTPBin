<script lang="ts">
  import { endpoints, type Endpoint } from "../../../shared/endpoints";
  import EndpointNavigation from "./EndpointNavigation.svelte";
  import EndpointDocs from "./EndpointDocs.svelte";
  import Playground from "../playground/Playground.svelte";
  import { createPlayground } from "../playground/playground.svelte";

  const initial = endpoints.find(endpoint => endpoint.path === new URLSearchParams(location.search).get("endpoint")) ?? endpoints[0]!;
  let selected = $state.raw(initial);
  const model = createPlayground(initial);

  function selectEndpoint(endpoint: Endpoint) {
    model.selectEndpoint(endpoint);
    selected = endpoint;
    const url = new URL(location.href);
    url.searchParams.set("endpoint", endpoint.path);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  }
</script>
<main class="workspace">
  <EndpointNavigation {selected} onSelect={selectEndpoint}/>
  <EndpointDocs {selected}/>
  <Playground {model}/>
</main>

<style>
.workspace { display: grid; grid-template-columns: 245px minmax(300px, .9fr) minmax(410px, 1.2fr); flex: 1; min-height: 0; }
@media (max-width: 1350px) { .workspace { grid-template-columns: 215px minmax(250px, .9fr) minmax(365px, 1.2fr); } }
@media (max-width: 1020px) { .workspace { grid-template-columns: 195px minmax(0, 1fr); } }
@media (max-width: 650px) { .workspace { display: flex; flex-direction: column; overflow: visible; } }
</style>
