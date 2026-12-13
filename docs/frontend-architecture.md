# Frontend architecture

HTTPBin uses Svelte 5 runes with Vite and the existing Cloudflare Worker. The frontend does not require SvelteKit, SSR, or a second routing layer.

## Conventions

- Keep state with the closest common owner. The endpoint explorer owns the selected endpoint and a single playground model; header preferences and search filters remain in their own components.
- Use `$state` for editable drafts, `$state.raw` for replacement-only response snapshots, and `$derived` for computed views. Effects synchronize with browser APIs, not ordinary state.
- Shared context is typed and initialized during component creation. Locale bundles are loaded asynchronously; obsolete loads cannot overwrite the active locale.
- Use event callbacks for commands; use `$bindable` for explicit editable values. Keep request construction separate from component and runtime state.
- Use lifecycle cleanup for pending requests, object URLs and clipboard feedback timers. Stream text previews without retaining all binary chunks unnecessarily. Parse JSON tables only after the exchange finishes.
- Prefer native HTML for ordinary controls and Bits UI headless primitives for complex select and tabs. Keep their keyboard, focus and ARIA behavior rather than reimplementing it.
- Retain existing CSS design tokens and global layout styles during this migration. Use component-scoped styles for new component-specific styling.

## Validation

Run `bun install`, commit the refreshed `bun.lock`, then run `bun run lint`, `bun run test`, and `bun run build`. Verify desktop/mobile layout, RTL, keyboard navigation and network cancellation in a real browser before merging.
