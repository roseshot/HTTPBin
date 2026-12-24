import { createStore } from "solid-js";
import type { Endpoint } from "../../../shared/endpoints";
import { endpointRequestDefaults } from "./request-defaults";
import { pair, type Pair, type RequestTab, type ResponseTab } from "./types";
import { createRequest } from "./request";
function draftFor(endpoint: Endpoint) {
  const sample = endpointRequestDefaults(endpoint);
  return {
    ...sample,
    params: sample.params.map(({ key, value }) => pair(key, value)),
    headers: sample.headers.map(({ key, value }) => pair(key, value)),
    formRows: [pair()] as Pair[],
    followRedirect: true,
    requestTab: "params" as RequestTab,
    responseTab: "body" as ResponseTab,
  };
}
export type Draft = ReturnType<typeof draftFor>;
export type RowsKey = "params" | "headers" | "formRows";
export function createPlayground(endpoint: Endpoint) {
  const [draft, setDraft] = createStore(draftFor(endpoint));
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((next) => {
      next[key] = value;
    });
  }
  const request = createRequest(() => ({
    ...draft,
    onResponseStart: () => update("responseTab", "body"),
  }));
  function selectEndpoint(next: Endpoint) {
    request.resetRequest();
    setDraft((state) => {
      const { followRedirect, requestTab, responseTab } = state;
      Object.assign(state, draftFor(next), { followRedirect, requestTab, responseTab });
    });
  }
  function updateRow(list: RowsKey, id: number, field: "key" | "value", value: string) {
    setDraft((state) => {
      const row = state[list].find((item) => item.id === id);
      if (row) row[field] = value;
    });
  }
  function addRow(list: RowsKey) {
    setDraft((state) => {
      state[list].push(pair());
    });
  }
  function removeRow(list: RowsKey, id: number) {
    setDraft((state) => {
      const index = state[list].findIndex((row) => row.id === id);
      if (index >= 0) state[list].splice(index, 1);
    });
  }
  return { draft, request, update, selectEndpoint, updateRow, addRow, removeRow };
}
export type PlaygroundModel = ReturnType<typeof createPlayground>;
