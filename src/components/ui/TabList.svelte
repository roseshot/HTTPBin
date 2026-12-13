<script lang="ts" generics="T extends string">
let {value,options,onChange,label}: {value:T;options:readonly {value:T;label:string;count?:number}[];onChange:(value:T)=>void;label:string} = $props();
const id = $props.id();
function navigate(event:KeyboardEvent) {
  const keys=["ArrowRight","ArrowLeft","Home","End"]; if (!keys.includes(event.key)) return;
  event.preventDefault();
  const current=options.findIndex(option=>option.value===value);
  const rtl=document.documentElement.dir==="rtl";
  const delta=(event.key==="ArrowRight"?1:-1)*(rtl?-1:1);
  const index=event.key==="Home"?0:event.key==="End"?options.length-1:(current+delta+options.length)%options.length;
  const next=options[index]; if(next){onChange(next.value); document.getElementById(id+"-"+next.value)?.focus();}
}
</script>
<div class="tab-list" role="tablist" aria-label={label}>
  {#each options as option (option.value)}<button type="button" role="tab" id={id+"-"+option.value} aria-selected={value===option.value} tabindex={value===option.value?0:-1} class="tab-trigger" data-active={value===option.value?"":undefined} onclick={()=>onChange(option.value)} onkeydown={navigate}>{option.label}{#if option.count!==undefined} <span class="counter">{option.count}</span>{/if}</button>{/each}
</div>
