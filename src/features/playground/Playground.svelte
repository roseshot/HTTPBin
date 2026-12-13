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
      <div class="playground-header"><div class="panel-title"><Activity size={17} style="color: var(--blue)"/> {t("playground")}</div><span class="live-pill"><span class="live-dot"></span> {t("live")}</span></div>
      <div class="playground-scroller">
        <RequestEditor bind:method={draft.method} bind:path={draft.path} bind:requestTab={draft.requestTab} bind:params={draft.params} bind:headers={draft.headers} bind:bodyMode={draft.bodyMode} bind:body={draft.body} bind:formRows={draft.formRows} bind:authType={draft.authType} bind:username={draft.username} bind:password={draft.password} bind:token={draft.token}/>
        <RequestActions method={draft.method} sentRequest={request.sentRequest} result={request.result} makeRequest={request.makeRequest} bind:followRedirect={draft.followRedirect} loading={request.loading} onSend={request.sendRequest} onCancel={request.cancelRequest} errorMessage={request.errorMessage} onError={request.setErrorMessage}/>
        <hr class="section-divider"/>
        <ResponseViewer loading={request.loading} result={request.result} bind:responseTab={draft.responseTab}/>
      </div>
    </section>
