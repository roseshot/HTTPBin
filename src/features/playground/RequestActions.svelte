<script lang="ts">
import { onDestroy } from "svelte";
import { ArrowRight, Check, ChevronDown, Copy, Play, RotateCw } from "@lucide/svelte";
import type { Method } from "../../../shared/endpoints";
import Button from "../../components/ui/Button.svelte";
import { getI18n } from "../../i18n/context.svelte";
import { formatRequest, loadRequestTool, requestTools, saveRequestTool, type RequestTool } from "./request-snippets";
import { formatExchange, type CapturedRequest } from "./request-exchange";
import type { Result } from "./types";

interface Props {
  method: Method;
  sentRequest: CapturedRequest | null;
  result: Result | null;
  makeRequest: () => { url: URL; requestHeaders: Headers; payload?: BodyInit };
  followRedirect: boolean;
  loading: boolean;
  onSend: () => void;
  onCancel: () => void;
  errorMessage: string;
  onError: (message: string) => void;
}

function copy(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

let { method, sentRequest, result, makeRequest, followRedirect=$bindable(), loading, onSend, onCancel, errorMessage, onError }: Props = $props();
  const { t } = getI18n();
  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let exchangeTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  onDestroy(() => { destroyed = true; clearTimeout(copyTimer); clearTimeout(exchangeTimer); });
  let exchangeCopied = $state(false);
  let toolMenuOpen = $state(false);
  let selectedTool = $state<RequestTool>(loadRequestTool((key) => localStorage.getItem(key)));
  let copyMenuRef = $state<HTMLDivElement>();
  let copyMenuItemsRef = $state<HTMLDivElement>();
  let copyMenuTriggerRef = $state<HTMLButtonElement>();

  $effect(() => {
    if (!toolMenuOpen) return;
    copyMenuItemsRef?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const outside = (event: PointerEvent) => {
      if (!copyMenuRef?.contains(event.target as Node)) toolMenuOpen = false;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        toolMenuOpen = false;
        copyMenuTriggerRef?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  });

  const navigateCopyMenu = (event: KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(copyMenuItemsRef?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
    if (!items.length) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 :
      event.key === "ArrowDown" ? (current + 1) % items.length : (current - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const copyRequest = async (tool: RequestTool) => {
    toolMenuOpen = false;
    try {
      const request = makeRequest();
      await copy(formatRequest(tool, {
        url: request.url,
        method,
        headers: request.requestHeaders,
        ...(request.payload === undefined ? {} : { payload: request.payload }),
        followRedirects: followRedirect,
      }));
      if (destroyed) return;
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copied = false; }, 1800);
    } catch (error) { onError(error instanceof Error ? error.message : t("errorCopy")); }
  };

  const copyBoth = async () => {
    if (!sentRequest || !result) return;
    try {
      await copy(formatExchange(sentRequest, result));
      if (destroyed) return;
      exchangeCopied = true;
      clearTimeout(exchangeTimer);
      exchangeTimer = setTimeout(() => { exchangeCopied = false; }, 1800);
    } catch (error) { onError(error instanceof Error ? error.message : t("errorCopy")); }
  };

  const selectedToolLabel = $derived(requestTools.find((tool) => tool.id === selectedTool)?.label ?? "cURL");
  const copyButtonLabel = $derived(t("copyCurl").replace("cURL", selectedToolLabel));


</script>
<label class="checkbox-row"><input type="checkbox" bind:checked={followRedirect}/> {t("followRedirects")}</label>
<div class="request-actions">
  <div class="copy-split" bind:this={copyMenuRef}>
    <Button variant="secondary" size="small" class="copy-split-main" onclick={()=>void copyRequest(selectedTool)}>{#if copied}<Check size={14}/>{:else}<Copy size={14}/>{/if}{copied ? t("copied")+" · "+selectedToolLabel : copyButtonLabel}</Button>
    <Button variant="secondary" size="small" class="copy-split-arrow" bind:element={copyMenuTriggerRef} aria-label={copyButtonLabel+" formats"} aria-haspopup="menu" aria-expanded={toolMenuOpen} onclick={()=>{toolMenuOpen=!toolMenuOpen;}}><ChevronDown size={14} aria-hidden="true"/></Button>
    {#if toolMenuOpen}<div class="copy-menu" role="menu" tabindex="-1" bind:this={copyMenuItemsRef} aria-label={copyButtonLabel} onkeydown={navigateCopyMenu}>
      {#each requestTools as tool (tool.id)}<button type="button" role="menuitem" aria-current={selectedTool===tool.id?"true":undefined} class="copy-menu-item" onclick={()=>{selectedTool=tool.id;saveRequestTool(tool.id,(key,value)=>localStorage.setItem(key,value));void copyRequest(tool.id);}}>{tool.label}</button>{/each}
    </div>{/if}
  </div>
  <Button variant="secondary" size="small" class="copy-exchange" disabled={!sentRequest||!result||loading} onclick={()=>void copyBoth()}>{#if exchangeCopied}<Check size={14}/>{:else}<Copy size={14}/>{/if}{exchangeCopied?t("copied"):t("copyExchange")}</Button>
  <Button variant="primary" class="send" disabled={loading} onclick={onSend}>{#if loading}<RotateCw size={15} class="animate-spin"/>{:else}<Play size={15} fill="currentColor"/>{/if}{loading?t("sending"):t("send")}<ArrowRight size={15}/></Button>
  {#if loading}<Button variant="ghost" size="icon" aria-label={t("cancel")} onclick={onCancel}>×</Button>{/if}
</div>
{#if errorMessage}<p class="tooltip-error" role="alert">{errorMessage}</p>{/if}
