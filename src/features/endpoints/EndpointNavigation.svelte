<script lang="ts">
  import { ChevronDown, ChevronRight, Search } from "@lucide/svelte";
  import { endpoints, groups, type Endpoint } from "../../../shared/endpoints";
  import { getI18n } from "../../i18n/context.svelte";
  import { endpointLabels } from "./labels";

  let { selected, onSelect }: { selected: Endpoint; onSelect: (endpoint: Endpoint) => void } = $props();
  const i18n = getI18n();
  const { t, formatNumber } = i18n;
  const { groupTitle, endpointTitle } = endpointLabels(i18n);
  let search = $state("");
  let closedGroups = $state<string[]>([]);
  let searchRef = $state<HTMLInputElement>();
  const filteredGroups = $derived.by(() => {
    const query = search.trim().toLowerCase();
    return groups.map(group => ({
      group,
      items: endpoints.filter(endpoint => endpoint.group === group &&
        [endpoint.path, endpoint.summary, endpointTitle(endpoint), endpoint.group, groupTitle(endpoint.group)]
          .some(value => value.toLowerCase().includes(query)))
    })).filter(group => group.items.length > 0);
  });

  function handleShortcut(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchRef?.focus();
    }
  }

  function toggleGroup(group: string) {
    closedGroups = closedGroups.includes(group) ? closedGroups.filter(name => name !== group) : [...closedGroups, group];
  }
</script>
<svelte:window onkeydown={handleShortcut}/>
<aside class="sidebar" aria-label="Endpoint navigation">
      <div class="sidebar-heading"><strong>{t("endpoints")}</strong><span class="counter">{formatNumber(endpoints.length)}</span></div>
      <div class="search-box"><Search size={15}/><input bind:this={searchRef} aria-label={t("search")} placeholder={t("search")} bind:value={search}/><span class="shortcut">⌘K</span></div>
      {#each filteredGroups as {group,items} (group)}
        {@const collapsed = !search && closedGroups.includes(group)}
        <div class="nav-section">
          <button class="nav-heading" aria-expanded={!collapsed} onclick={() => toggleGroup(group)}>
            <span>{groupTitle(group)}</span><span class="counter">{items.length}</span>{#if collapsed}<ChevronRight size={13}/>{:else}<ChevronDown size={13}/>{/if}
          </button>
          {#if !collapsed}{#each items as endpoint (endpoint.method + endpoint.path)}
            <button class={"nav-item"+(selected === endpoint ? " active" : "")} aria-current={selected === endpoint ? "true" : undefined} onclick={() => onSelect(endpoint)} title={endpointTitle(endpoint)}><span class={"method method-" + endpoint.method}>{endpoint.method}</span><span class="nav-path">{endpoint.path}</span></button>
          {/each}{/if}
        </div>
      {:else}<p class="result-hint">{t("noMatch")}</p>{/each}
    </aside>

<style>
.sidebar { background: var(--sidebar); border-inline-end: 1px solid var(--border-light); overflow-y: auto; padding: 22px 12px 24px; }
.sidebar-heading { display: flex; justify-content: space-between; align-items: center; padding: 0 12px 16px; }
.sidebar-heading strong { font-size: 12px; font-weight: 750; letter-spacing: .3px; }
.search-box { display: flex; align-items: center; gap: 9px; padding: 0 10px; height: 37px; background: var(--panel); border: 1px solid var(--border); border-radius: 8px; color: var(--subtle); margin: 0 6px 23px; }
.search-box input { outline: none; width: 100%; border: 0; background: transparent; color: var(--text); font-size: 12px; min-width: 0; }
.search-box input::placeholder { color: var(--subtle); }
.shortcut { border: 1px solid var(--border); border-radius: 4px; color: var(--subtle); font-size: 12px; padding: 0 4px; }
.nav-section { margin-bottom: 13px; }
.nav-heading { display: flex; align-items: center; width: 100%; gap: 8px; text-align: start; color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: .45px; padding: 8px 11px; text-transform: uppercase; background: transparent; border: 0; }
.nav-heading :global(svg:last-child) { margin-inline-start: auto; opacity: .7; }
.nav-item { display: flex; align-items: center; width: 100%; gap: 10px; min-width: 0; border: 1px solid transparent; border-radius: 7px; color: var(--muted); background: transparent; text-align: start; padding: 8px 10px; margin: 1px 0; }
.nav-item:hover { color: var(--text); background: var(--panel-2); }
.nav-item.active { color: var(--text); border-color: var(--accent-border); background: var(--accent-soft); }
.nav-item .nav-path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-family: var(--mono); }
.nav-path { direction: ltr; text-align: start; }
@media (max-width: 1350px) { .sidebar { padding-inline: 8px; } }
@media (max-width: 650px) { .sidebar { max-height: 250px; flex: 0 0 auto; border-bottom: 1px solid var(--border); border-inline-end: 0; } }
</style>
