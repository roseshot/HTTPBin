import type { Endpoint } from "../../../shared/endpoints";
import { endpointRequestDefaults } from "./request-defaults";
import { pair, type Pair, type RequestTab, type ResponseTab } from "./types";
import { createRequest } from "./request.svelte";

function draftFor(endpoint: Endpoint) {
  const sample = endpointRequestDefaults(endpoint);
  return {
    ...sample,
    params: sample.params.map(({key, value}) => pair(key, value)),
    headers: sample.headers.map(({key, value}) => pair(key, value)),
    formRows: [pair()] as Pair[],
    followRedirect: true,
    requestTab: "params" as RequestTab,
    responseTab: "body" as ResponseTab,
  };
}

export function createPlayground(endpoint: Endpoint) {
  const draft = $state(draftFor(endpoint));
  const request = createRequest(() => ({
    ...draft,
    onResponseStart: () => { draft.responseTab = "body"; }
  }));

  function selectEndpoint(next: Endpoint) {
    request.resetRequest();
    const { followRedirect, requestTab, responseTab } = draft;
    Object.assign(draft, draftFor(next), { followRedirect, requestTab, responseTab });
  }
  return { draft, request, selectEndpoint };
}

export type PlaygroundModel = ReturnType<typeof createPlayground>;
