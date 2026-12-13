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
