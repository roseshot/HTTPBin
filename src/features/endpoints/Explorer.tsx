import { createSignal } from "solid-js";
import { endpoints, type Endpoint } from "../../../shared/endpoints";
import EndpointNavigation from "./EndpointNavigation";
import EndpointDocs from "./EndpointDocs";
import Playground from "../playground/Playground";
import { createPlayground } from "../playground/playground";

export default function Explorer() {
  const initial = endpoints.find(endpoint => endpoint.path === new URLSearchParams(location.search).get("endpoint")) ?? endpoints[0]!;
  const [selected, setSelected] = createSignal(initial);
  const model = createPlayground(initial);
  function selectEndpoint(endpoint: Endpoint) {
    model.selectEndpoint(endpoint);
    setSelected(endpoint);
    const url = new URL(location.href);
    url.searchParams.set("endpoint", endpoint.path);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  }
  return <main class="workspace"><EndpointNavigation selected={selected()} onSelect={selectEndpoint} /><EndpointDocs selected={selected()} /><Playground model={model} /></main>;
}
