import { createUniqueId, For, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}
export default function Tabs<T extends string>(props: {
  value: T;
  options: readonly TabOption<T>[];
  onChange: (value: T) => void;
  label: string;
  children: (value: T) => JSX.Element;
}) {
  const id = createUniqueId();
  const focus = (event: KeyboardEvent, index: Accessor<number>) => {
    const length = props.options.length;
    const rtl = document.documentElement.dir === "rtl";
    const delta =
      event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? length - 1
          : delta
            ? (index() + delta + length) % length
            : -1;
    if (next < 0) return;
    event.preventDefault();
    const option = props.options[next];
    if (option) {
      props.onChange(option.value);
      document.getElementById(id + "-" + option.value)?.focus();
    }
  };
  return (
    <>
      <div class="solid-tabs" role="tablist" aria-label={props.label}>
        <For each={props.options}>
          {(option, index) => (
            <button
              type="button"
              role="tab"
              id={id + "-" + option.value}
              aria-controls={id + "-panel"}
              aria-selected={props.value === option.value ? "true" : "false"}
              tabindex={props.value === option.value ? 0 : -1}
              onClick={() => props.onChange(option.value)}
              onKeyDown={(event) => focus(event, index)}
            >
              {option.label}
              {option.count === undefined ? "" : " (" + option.count + ")"}
            </button>
          )}
        </For>
      </div>
      <div
        class="solid-tab-panel"
        role="tabpanel"
        id={id + "-panel"}
        aria-labelledby={id + "-" + props.value}
      >
        {props.children(props.value)}
      </div>
    </>
  );
}
