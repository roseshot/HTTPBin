<script lang="ts" generics="T extends string">
import { tick } from "svelte";
let {ariaLabel,value,options,onChange,variant="field"}: {ariaLabel:string;value:T;options:readonly {value:T;label:string}[];onChange:(value:T)=>void;variant?:"method"|"field"|"language"}=$props();
const id=$props.id();
let open=$state(false);
let highlighted=$state(0);
let trigger = $state<HTMLButtonElement>(null!);
let root = $state<HTMLDivElement>(null!);
let popup = $state<HTMLDivElement>(null!);
let position=$state("");
let typed="";
let typedAt=0;
const selected=$derived(options.find(option=>option.value===value));
function reposition(){
  const rect=trigger.getBoundingClientRect();
  const availableBelow=window.innerHeight-rect.bottom-14;
  const below=availableBelow>=Math.min(options.length*34+12,320)||availableBelow>=rect.top-14;
  const width=Math.min(Math.max(rect.width,variant==="language"?150:rect.width),window.innerWidth-16);
  const left=Math.max(8,Math.min(document.documentElement.dir==="rtl"?rect.right-width:rect.left,window.innerWidth-width-8));
  position="position:fixed;left:"+left+"px;width:"+width+"px;"+(below?"top:"+(rect.bottom+6)+"px;":"bottom:"+(window.innerHeight-rect.top+6)+"px;")+"--anchor-width:"+width+"px;--available:"+Math.max(40,below?availableBelow:rect.top-14)+"px;";
}
async function show(){
  highlighted=Math.max(0,options.findIndex(option=>option.value===value));
  reposition();open=true;await tick();scrollToHighlighted();
}
function close(){open=false;typed="";}
function choose(index:number){const option=options[index];if(option)onChange(option.value);close();trigger.focus();}
function scrollToHighlighted(){popup?.querySelector<HTMLElement>('[data-highlighted]')?.scrollIntoView({block:"nearest"});}
function move(index:number){highlighted=(index+options.length)%options.length;void tick().then(scrollToHighlighted);}
function keyboard(event:KeyboardEvent){
  if(event.key==="Tab"){close();return;}
  if(event.key==="Escape"&&open){event.preventDefault();close();return;}
  if(!options.length)return;
  if(["ArrowDown","ArrowUp","Home","End","Enter"," "].includes(event.key)){
    event.preventDefault();
    if(!open){void show();return;}
    if(event.key==="Enter"||event.key===" "){choose(highlighted);return;}
    move(event.key==="Home"?0:event.key==="End"?options.length-1:highlighted+(event.key==="ArrowDown"?1:-1));return;
  }
  if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    const now=Date.now();typed=(now-typedAt>500?"":typed)+event.key.toLocaleLowerCase();typedAt=now;
    const match=options.findIndex(option=>option.label.toLocaleLowerCase().startsWith(typed));
    if(match>=0){event.preventDefault();if(open)move(match);else onChange(options[match]!.value);}
  }
}
$effect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!root.contains(event.target as Node))close();};
  const resize=()=>reposition();
  const scroll=(event:Event)=>{if(!popup?.contains(event.target as Node))reposition();};
  document.addEventListener("pointerdown",outside);window.addEventListener("resize",resize);window.addEventListener("scroll",scroll,true);
  return ()=>{document.removeEventListener("pointerdown",outside);window.removeEventListener("resize",resize);window.removeEventListener("scroll",scroll,true);};
});
</script>
<div class={"dropdown-root dropdown-root--"+variant} bind:this={root}>
<button type="button" role="combobox" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id+"-list":undefined} aria-activedescendant={open?id+"-"+highlighted:undefined} class={"ui-dropdown-trigger ui-dropdown-trigger--"+variant} data-popup-open={open?"":undefined} bind:this={trigger} onclick={()=>{if(open)close();else void show();}} onkeydown={keyboard}>
<span class="ui-dropdown-value">{selected?.label??value}</span>
</button>
{#if open}<div class="ui-dropdown-positioner" style={position} bind:this={popup}><div class="ui-dropdown-popup"><div class="ui-dropdown-list" id={id+"-list"} role="listbox" aria-label={ariaLabel} style="max-height:min(320px,var(--available))">
{#each options as option,index (option.value)}
<button type="button" role="option" tabindex="-1" id={id+"-"+index} aria-selected={option.value===value} data-selected={option.value===value?"":undefined} data-highlighted={highlighted===index?"":undefined} class="ui-dropdown-option" style="width:100%;text-align:start" onpointermove={()=>{highlighted=index;}} onpointerdown={event=>event.preventDefault()} onclick={()=>choose(index)}>
<span class="ui-dropdown-option-text">{option.label}</span>{#if option.value===value}<span class="ui-dropdown-indicator" aria-hidden="true"></span>{/if}</button>
{/each}</div></div></div>{/if}
</div>
