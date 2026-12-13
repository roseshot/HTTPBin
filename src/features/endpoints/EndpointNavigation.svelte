<script lang="ts">
  import { ChevronDown, ChevronRight, Search } from "@lucide/svelte";
  import { endpoints, groups, type Endpoint } from "../../../shared/endpoints";
  import MethodBadge from "../../components/MethodBadge.svelte";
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
            <button class={"nav-item"+(selected === endpoint ? " active" : "")} aria-current={selected === endpoint ? "true" : undefined} onclick={() => onSelect(endpoint)} title={endpointTitle(endpoint)}><MethodBadge method={endpoint.method}/><span class="nav-path">{endpoint.path}</span></button>
          {/each}{/if}
        </div>
      {:else}<p class="result-hint">{t("noMatch")}</p>{/each}
    </aside>
