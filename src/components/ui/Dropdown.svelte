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

<style>
:global(.ui-dropdown-trigger) {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  color: var(--text);
  font: inherit;
  text-align: start;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color .15s, background .15s;
}
:global(.ui-dropdown-trigger::after) {
  content: "";
  display: block;
  flex: 0 0 7px;
  width: 7px;
  height: 7px;
  margin-inline: 3px 1px;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: translateY(-2px) rotate(45deg);
  opacity: .75;
  transition: transform .15s;
}
:global(.ui-dropdown-trigger[data-state="open"]::after) {
  transform: translateY(2px) rotate(225deg);
}
:global(.ui-dropdown-trigger:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
:global(.ui-dropdown-trigger[data-state="open"]) { border-color: var(--accent); }
:global(.ui-dropdown-value) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:global(.ui-dropdown-trigger--method) {
  flex: 0 0 94px;
  width: 94px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel-2);
  color: var(--success);
  font-size: 12px;
  font-weight: 800;
}
:global(.ui-dropdown-trigger--field) {
  width: 100%;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--bg);
  color: var(--text);
  font-size: 12px;
}
:global(.ui-dropdown-trigger--method:hover) ,
:global(.ui-dropdown-trigger--field:hover) { background: var(--panel-3); }
:global(.ui-dropdown-trigger--language) {
  width: 100%;
  gap: 7px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text);
  font-size: 12px;
}
:global(.ui-dropdown-trigger--language[data-state="open"]) { border-color: transparent; }
:global(.ui-dropdown-popup) {
  z-index: 300;
  min-width: var(--bits-select-anchor-width);
  max-width: calc(100vw - 16px);
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel);
  box-shadow: 0 14px 36px var(--shadow), 0 3px 8px #0002;
  color: var(--text);
  transform-origin: var(--bits-select-content-transform-origin);
}
:global(.ui-dropdown-list) {
  max-height: min(320px, var(--bits-select-content-available-height, calc(100vh - 24px)));
  padding: 5px;
  overflow-y: auto;
  overscroll-behavior: contain;
  outline: none;
}
:global(.ui-dropdown-option) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 34px;
  padding: 7px 9px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
  outline: none;
}
:global(.ui-dropdown-option[data-highlighted]) { background: var(--panel-3); }
:global(.ui-dropdown-option[data-selected]) { color: var(--accent); font-weight: 700; }
:global(.ui-dropdown-option-text) { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
:global(.ui-dropdown-indicator) {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
}
:global(.ui-dropdown-indicator::before) {
  content: "";
  width: 5px;
  height: 9px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  transform: translateY(-1px) rotate(45deg);
}
@media (prefers-reduced-motion: reduce) {
  :global(.ui-dropdown-trigger), :global(.ui-dropdown-trigger::after) { transition: none; }
}


:global(.ui-dropdown-trigger--language) { direction: ltr; }
</style>
