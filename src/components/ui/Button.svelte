<script lang="ts">
import type { Snippet } from "svelte";
import type { HTMLButtonAttributes } from "svelte/elements";
let {children, variant="secondary", size="default", class:className="", element=$bindable(), ...rest}: HTMLButtonAttributes & {children?:Snippet;variant?:"primary"|"secondary"|"ghost";size?:"default"|"small"|"icon";element?:HTMLButtonElement} = $props();
</script>
<button bind:this={element} type="button" class={"ui-button ui-button-"+variant+" ui-button-"+size+" "+className} {...rest}>{@render children?.()}</button>
