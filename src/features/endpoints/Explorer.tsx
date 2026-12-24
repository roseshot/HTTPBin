import { createSignal } from "solid-js";
import { endpoints, type Endpoint } from "../../../shared/endpoints";
import EndpointNavigation from "./EndpointNavigation";
import EndpointDocs from "./EndpointDocs";
import Playground from "../playground/Playground";
import { createPlayground } from "../playground/playground";

export default function Explorer() {
  const params = new URLSearchParams(location.search);
  const matching = endpoints.filter((endpoint) => endpoint.path === params.get("endpoint"));
  const initial =
    matching.find((endpoint) => endpoint.method === params.get("method")) ??
    matching.find((endpoint) => endpoint.method === "GET") ??
    matching[0] ??
    endpoints[0]!;
  const [selected, setSelected] = createSignal(initial);
  const model = createPlayground(initial);
  function selectEndpoint(endpoint: Endpoint) {
    model.selectEndpoint(endpoint);
    setSelected(endpoint);
    const url = new URL(location.href);
    url.searchParams.set("endpoint", endpoint.path);
    if (endpoints.filter((item) => item.path === endpoint.path).length > 1)
      url.searchParams.set("method", endpoint.method);
    else url.searchParams.delete("method");
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  }
  return (
    <main class="workspace">
      <EndpointNavigation selected={selected()} onSelect={selectEndpoint} />
      <EndpointDocs selected={selected()} />
      <Playground model={model} />
    </main>
  );
}
