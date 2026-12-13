<script lang="ts">
  import type { Method } from "../../shared/endpoints";
  let { method }: { method: Method } = $props();
</script>
<span class={"method method-" + method}>{method}</span>
