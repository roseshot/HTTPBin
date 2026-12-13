<script lang="ts">
import Dropdown from "../src/components/ui/Dropdown.svelte";
let value=$state<"GET"|"POST">("GET");
const options=[{value:"GET",label:"GET"},{value:"POST",label:"POST"}] as const;
</script>
<Dropdown ariaLabel="HTTP method" variant="method" {value} {options} onChange={next=>{value=next;}}/>
