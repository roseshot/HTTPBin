import { getI18n } from "../../i18n/context";
import RequestEditor from "./RequestEditor";
import RequestActions from "./RequestActions";
import ResponseViewer from "./ResponseViewer";
import type { PlaygroundModel } from "./playground";
export default function Playground(props: { model: PlaygroundModel }) {
  const { t } = getI18n();
  return (
    <section class="playground" aria-label="HTTP Playground">
      <div class="playground-header">
        <div class="panel-title">{t("playground")}</div>
        <span class="live-pill">
          <span class="live-dot" /> {t("live")}
        </span>
      </div>
      <div class="playground-scroller">
        <RequestEditor model={props.model} />
        <RequestActions model={props.model} />
        <hr class="section-divider" />
        <ResponseViewer model={props.model} />
      </div>
    </section>
  );
}
