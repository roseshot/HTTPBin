<script lang="ts">
  import { Activity } from "@lucide/svelte";
  import { getI18n } from "../../i18n/context.svelte";
  import RequestEditor from "./RequestEditor.svelte";
  import RequestActions from "./RequestActions.svelte";
  import ResponseViewer from "./ResponseViewer.svelte";
  import type { PlaygroundModel } from "./playground.svelte";

  let { model }: { model: PlaygroundModel } = $props();
  const { t } = getI18n();
  const draft = $derived(model.draft);
  const request = $derived(model.request);
</script>
<section class="playground" aria-label="HTTP Playground">
      <div class="playground-header"><div class="panel-title"><Activity size={17} style="color: var(--accent)"/> {t("playground")}</div><span class="live-pill"><span class="live-dot"></span> {t("live")}</span></div>
      <div class="playground-scroller">
        <RequestEditor bind:method={draft.method} bind:path={draft.path} bind:requestTab={draft.requestTab} bind:params={draft.params} bind:headers={draft.headers} bind:bodyMode={draft.bodyMode} bind:body={draft.body} bind:formRows={draft.formRows} bind:authType={draft.authType} bind:username={draft.username} bind:password={draft.password} bind:token={draft.token}/>
        <RequestActions method={draft.method} sentRequest={request.sentRequest} result={request.result} makeRequest={request.makeRequest} bind:followRedirect={draft.followRedirect} loading={request.loading} onSend={request.sendRequest} onCancel={request.cancelRequest} errorMessage={request.errorMessage} onError={request.setErrorMessage}/>
        <hr class="section-divider"/>
        <ResponseViewer loading={request.loading} result={request.result} bind:responseTab={draft.responseTab}/>
      </div>
    </section>

<style>
.playground { border-inline-start: 1px solid var(--border); background: var(--panel); display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.playground-header { display: flex; align-items: center; justify-content: space-between; height: 63px; flex: 0 0 63px; padding: 0 23px; border-bottom: 1px solid var(--border-light); }
.panel-title { display: flex; align-items: center; gap: 9px; font-weight: 740; font-size: 13px; }
.live-pill { padding: 2px 7px; color: var(--success); background: var(--success-soft); border: 1px solid var(--success); border-radius: 99px; font-size: 12px; font-weight: 700; }
.live-dot { display: inline-block; height: 6px; width: 6px; border-radius: 50%; background: currentColor; margin-inline-end: 4px; }
.playground-scroller { flex: 1; overflow: auto; padding: 23px 23px 32px; }
.section-divider { border: 0; height: 1px; background: var(--border-light); margin: 25px 0; }
.playground-header { background: var(--panel); }
@media (max-width: 1350px) { .playground-scroller { padding: 19px; } }
@media (max-width: 1020px) { .playground { border-inline-start: 0; } }
@media (max-width: 650px) { .playground { min-height: 800px; } .playground-scroller { overflow: visible; padding: 15px; } }
</style>
