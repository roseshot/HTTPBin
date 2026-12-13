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
