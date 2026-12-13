<script lang="ts" generics="T extends string">
  import { Select } from "bits-ui";

  interface Props {
    ariaLabel: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
    variant?: "method" | "field" | "language";
  }
  let { ariaLabel, value, options, onChange, variant = "field" }: Props = $props();
  const items = $derived(options.map(option => ({ ...option })));
  const selected = $derived(options.find(option => option.value === value));
  function select(next: string) {
    const option = options.find(item => item.value === next);
    if (option) onChange(option.value);
  }
</script>

<Select.Root type="single" {value} {items} onValueChange={select}>
  <Select.Trigger aria-label={ariaLabel} class={"ui-dropdown-trigger ui-dropdown-trigger--" + variant}>
    <span class="ui-dropdown-value">{selected?.label ?? value}</span>
  </Select.Trigger>
  <Select.Portal>
    <Select.Content class="ui-dropdown-popup" sideOffset={6} align="start">
      <Select.Viewport class="ui-dropdown-list">
        {#each options as option (option.value)}
          <Select.Item value={option.value} label={option.label} class="ui-dropdown-option">
            {#snippet children({ selected })}
              <span class="ui-dropdown-option-text">{option.label}</span>
              {#if selected}<span class="ui-dropdown-indicator" aria-hidden="true"></span>{/if}
            {/snippet}
          </Select.Item>
        {/each}
      </Select.Viewport>
    </Select.Content>
  </Select.Portal>
</Select.Root>
