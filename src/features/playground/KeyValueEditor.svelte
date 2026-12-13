<script lang="ts">
import { Plus, Trash2 } from "@lucide/svelte";
import Button from "../../components/ui/Button.svelte";
import { getI18n } from "../../i18n/context.svelte";
import { pair, type Pair } from "./types";
let {rows=$bindable(),noun}:{rows:Pair[];noun:string} = $props();
const {t}=getI18n();
function update(id:number,field:"key"|"value",value:string){rows=rows.map(row=>row.id===id?{...row,[field]:value}:row);}
</script>
<div><div class="editor-label">{t("addHint")}</div>
{#each rows as row (row.id)}
<div class="field-row">
  <input class="field" aria-label={noun+" "+t("itemName")} placeholder={t("key")} value={row.key} oninput={event=>update(row.id,"key",event.currentTarget.value)}/>
  <input class="field" aria-label={noun+" "+t("itemValue")} placeholder={t("value")} value={row.value} oninput={event=>update(row.id,"value",event.currentTarget.value)}/>
  <Button size="icon" variant="ghost" aria-label={t("remove")+" "+noun.toLowerCase()} onclick={()=>{rows=rows.filter(item=>item.id!==row.id);}}><Trash2 size={14}/></Button>
</div>
{/each}
<button class="add-row" onclick={()=>{rows=[...rows,pair()];}}><Plus size={13}/> {t("add")} {noun.toLowerCase()}</button></div>

<style>
.field-row { display: grid; grid-template-columns: 1fr 1.4fr 30px; gap: 7px; align-items: center; margin: 7px 0; }
.add-row { border: 1px dashed var(--border); border-radius: 7px; background: transparent; color: var(--muted); padding: 8px 11px; display: inline-flex; align-items: center; gap: 6px; margin-top: 7px; font-size: 12px; }
.add-row:hover { color: var(--text); border-color: var(--accent); }
</style>
