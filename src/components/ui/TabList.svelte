<script lang="ts" generics="T extends string">
  import { Tabs } from "bits-ui";
  import type { Snippet } from "svelte";
  let { value, options, onChange, label, panel }: {
    value: T;
    options: readonly { value: T; label: string; count?: number }[];
    onChange: (value: T) => void;
    label: string;
    panel: Snippet<[T]>;
  } = $props();

  function select(next: string) {
    const option = options.find(item => item.value === next);
    if (option) onChange(option.value);
  }
</script>
<Tabs.Root {value} onValueChange={select}>
  <Tabs.List class="tab-list" aria-label={label}>
    {#each options as option (option.value)}
      <Tabs.Trigger value={option.value} class="tab-trigger" data-active={value === option.value ? "" : undefined}>
        {option.label}{#if option.count !== undefined} <span class="counter">{option.count}</span>{/if}
      </Tabs.Trigger>
    {/each}
  </Tabs.List>
  {#each options as option (option.value)}
    <Tabs.Content value={option.value} class="tab-panel">
      {#if value === option.value}{@render panel(option.value)}{/if}
    </Tabs.Content>
  {/each}
</Tabs.Root>

<style>
:global(.tab-list) { padding: 4px; border: 1px solid var(--border); border-radius: 9px; background: var(--bg); display: flex; gap: 6px; margin-bottom: 17px; overflow-x: auto; }
:global(.tab-trigger) { border: 0; border-radius: 6px; background: transparent; color: var(--muted); padding: 7px 10px; font-size: 12px; white-space: nowrap; }
:global(.tab-trigger:hover) { color: var(--text); }
:global(.tab-trigger[data-active]) { color: var(--accent); background: var(--accent-soft); font-weight: 700; }
:global(.tab-panel) { min-height: 126px; }
</style>
