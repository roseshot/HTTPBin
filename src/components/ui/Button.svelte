<script lang="ts">
import type { Snippet } from "svelte";
import type { HTMLButtonAttributes } from "svelte/elements";
let {children, variant="secondary", size="default", class:className="", element=$bindable(), ...rest}: HTMLButtonAttributes & {children?:Snippet;variant?:"primary"|"secondary"|"ghost";size?:"default"|"small"|"icon";element?:HTMLButtonElement} = $props();
</script>
<button bind:this={element} type="button" class={"ui-button "+className} data-variant={variant} data-size={size} {...rest}>{@render children?.()}</button>

<style>
.ui-button { display: inline-flex; justify-content: center; align-items: center; gap: 8px; border: 1px solid var(--border); border-radius: 8px; padding: 9px 13px; font-weight: 680; color: var(--text); background: var(--panel-2); transition: background .15s, border-color .15s; white-space: nowrap; }
.ui-button:hover { background: var(--panel-3); border-color: var(--accent-border); }
.ui-button[data-variant="primary"] { background: var(--accent-fill); border-color: var(--accent-fill); color: white; }
.ui-button[data-variant="primary"]:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.ui-button[data-variant="ghost"] { background: transparent; border-color: transparent; color: var(--muted); }
.ui-button[data-variant="ghost"]:hover { color: var(--text); background: var(--panel-2); border-color: transparent; }
.ui-button[data-size="small"] { padding: 6px 10px; font-size: 12px; border-radius: 6px; }
.ui-button[data-size="icon"] { width: 33px; height: 33px; padding: 0; }
.ui-button { min-height: 36px; }
.ui-button[data-size="small"] { min-height: 32px; }
.ui-button[data-size="icon"] { min-height: 33px; }
.ui-button:disabled:hover { border-color: var(--border); }
</style>
