import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { endpoints, groups, type Endpoint } from "../../../shared/endpoints";
import { getI18n } from "../../i18n/context";
import { endpointLabels } from "./labels";

export default function EndpointNavigation(props: {
  selected: Endpoint;
  onSelect: (endpoint: Endpoint) => void;
}) {
  const i18n = getI18n();
  const { t, formatNumber } = i18n;
  const { groupTitle, endpointTitle } = endpointLabels(i18n);
  const [search, setSearch] = createSignal("");
  const [closed, setClosed] = createSignal<string[]>([]);
  let searchRef: HTMLInputElement | undefined;
  const filtered = createMemo(() => {
    const query = search().trim().toLowerCase();
    return groups
      .map((group) => ({
        group,
        items: endpoints.filter(
          (endpoint) =>
            endpoint.group === group &&
            [
              endpoint.path,
              endpoint.summary,
              endpointTitle(endpoint),
              endpoint.group,
              groupTitle(group),
            ].some((value) => value.toLowerCase().includes(query)),
        ),
      }))
      .filter((entry) => entry.items.length > 0);
  });
  onSettled(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef?.focus();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  return (
    <aside class="sidebar" aria-label="Endpoint navigation">
      <div class="sidebar-heading">
        <strong>{t("endpoints")}</strong>
        <span class="counter">{formatNumber(endpoints.length)}</span>
      </div>
      <div class="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          ref={(element) => {
            searchRef = element;
          }}
          aria-label={t("search")}
          placeholder={t("search")}
          value={search()}
          onInput={(event) => setSearch(event.currentTarget.value)}
        />
        <span class="shortcut">⌘K</span>
      </div>
      <For each={filtered()} fallback={<p class="result-hint">{t("noMatch")}</p>}>
        {(entry) => {
          const collapsed = createMemo(() => !search() && closed().includes(entry.group));
          return (
            <div class="nav-section">
              <button
                type="button"
                class="nav-heading"
                aria-expanded={collapsed() ? "false" : "true"}
                onClick={() =>
                  setClosed((old) =>
                    old.includes(entry.group)
                      ? old.filter((group) => group !== entry.group)
                      : [...old, entry.group],
                  )
                }
              >
                <span>{groupTitle(entry.group)}</span>
                <span class="counter">{entry.items.length}</span>
                <span aria-hidden="true">{collapsed() ? "▸" : "▾"}</span>
              </button>
              <Show when={!collapsed()}>
                <For each={entry.items}>
                  {(endpoint) => (
                    <button
                      type="button"
                      class={["nav-item", { active: props.selected === endpoint }]}
                      aria-current={props.selected === endpoint ? "true" : undefined}
                      onClick={() => props.onSelect(endpoint)}
                      title={endpointTitle(endpoint)}
                    >
                      <span class={"method method-" + endpoint.method}>{endpoint.method}</span>
                      <span class="nav-path">{endpoint.path}</span>
                    </button>
                  )}
                </For>
              </Show>
            </div>
          );
        }}
      </For>
    </aside>
  );
}
