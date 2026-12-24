import { createMemo, For, Show } from "solid-js";
import type { Method } from "../../../shared/endpoints";
import Tabs from "../../components/ui/Tabs";
import { getI18n } from "../../i18n/context";
import type { PlaygroundModel, RowsKey } from "./playground";
import type { AuthType, BodyMode, RequestTab } from "./types";
const methods = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "QUERY",
] as const satisfies readonly Method[];
const tabs = ["params", "headers", "body", "auth"] as const satisfies readonly RequestTab[];
function KeyValueEditor(props: { model: PlaygroundModel; list: RowsKey; noun: string }) {
  const { t } = getI18n();
  return (
    <div>
      <div class="editor-label">{t("addHint")}</div>
      <For each={props.model.draft[props.list]} keyed={(row) => row.id}>
        {(row) => (
          <div class="field-row">
            <input
              class="field"
              aria-label={props.noun + " " + t("itemName")}
              placeholder={t("key")}
              value={row().key}
              onInput={(event) =>
                props.model.updateRow(props.list, row().id, "key", event.currentTarget.value)
              }
            />
            <input
              class="field"
              aria-label={props.noun + " " + t("itemValue")}
              placeholder={t("value")}
              value={row().value}
              onInput={(event) =>
                props.model.updateRow(props.list, row().id, "value", event.currentTarget.value)
              }
            />
            <button
              type="button"
              class="icon-button"
              aria-label={t("remove") + " " + props.noun.toLowerCase()}
              onClick={() => props.model.removeRow(props.list, row().id)}
            >
              ×
            </button>
          </div>
        )}
      </For>
      <button type="button" class="add-row" onClick={() => props.model.addRow(props.list)}>
        + {t("add")} {props.noun.toLowerCase()}
      </button>
    </div>
  );
}
export default function RequestEditor(props: { model: PlaygroundModel }) {
  const { t } = getI18n();
  const { draft, update } = props.model;
  const bodyModes = createMemo(
    () =>
      [
        { value: "json", label: t("json") },
        { value: "text", label: t("plainText") },
        { value: "form", label: t("form") },
        { value: "multipart", label: t("multipart") },
        { value: "binary", label: t("binary") },
        { value: "none", label: t("noBody") },
      ] satisfies { value: BodyMode; label: string }[],
  );
  const authModes = createMemo(
    () =>
      [
        { value: "none", label: t("noAuth") },
        { value: "basic", label: t("basicAuth") },
        { value: "bearer", label: t("bearerToken") },
      ] satisfies { value: AuthType; label: string }[],
  );
  const tabOptions = createMemo(() => tabs.map((value) => ({ value, label: t(value) })));
  return (
    <>
      <div class="caption">{t("request")}</div>
      <div class="request-bar">
        <select
          class="native-select method-select"
          aria-label="HTTP method"
          value={draft.method}
          onChange={(event) => update("method", event.currentTarget.value as Method)}
        >
          <For each={methods}>{(method) => <option value={method}>{method}</option>}</For>
        </select>
        <input
          aria-label="Request path"
          value={draft.path}
          spellcheck={false}
          onInput={(event) => update("path", event.currentTarget.value)}
        />
      </div>
      <div class="help-text">
        <code>{location.origin}</code>
        <span>·</span>
        <span>{t("sameOrigin")}</span>
      </div>
      <div class="request-tabs">
        <Tabs
          value={draft.requestTab}
          options={tabOptions()}
          onChange={(value) => update("requestTab", value)}
          label={t("request")}
        >
          {(tab) => {
            switch (tab) {
              case "params":
                return <KeyValueEditor model={props.model} list="params" noun={t("parameters")} />;
              case "headers":
                return <KeyValueEditor model={props.model} list="headers" noun={t("headers")} />;
              case "body":
                return (
                  <>
                    <div class="editor-label">{t("contentType")}</div>
                    <select
                      class="native-select field"
                      aria-label="Request body mode"
                      value={draft.bodyMode}
                      onChange={(event) =>
                        update("bodyMode", event.currentTarget.value as BodyMode)
                      }
                    >
                      <For each={bodyModes()}>
                        {(option) => <option value={option.value}>{option.label}</option>}
                      </For>
                    </select>
                    <Show
                      when={draft.bodyMode === "form" || draft.bodyMode === "multipart"}
                      fallback={
                        <Show
                          when={draft.bodyMode !== "none"}
                          fallback={<p class="result-hint">{t("noBodyMessage")}</p>}
                        >
                          <label class="label" for="request-body">
                            {t("payload")}
                          </label>
                          <textarea
                            id="request-body"
                            class="editor"
                            aria-label="Request body"
                            spellcheck={false}
                            value={draft.body}
                            onInput={(event) => update("body", event.currentTarget.value)}
                          />
                        </Show>
                      }
                    >
                      <div style={{ "margin-top": "13px" }}>
                        <KeyValueEditor model={props.model} list="formRows" noun={t("value")} />
                      </div>
                    </Show>
                    <Show when={["GET", "HEAD", "OPTIONS"].includes(draft.method)}>
                      <p class="result-hint">{t("bodyGuard")}</p>
                    </Show>
                  </>
                );
              case "auth":
                return (
                  <>
                    <div class="editor-label">{t("authScheme")}</div>
                    <select
                      class="native-select field"
                      aria-label="Authorization type"
                      value={draft.authType}
                      onChange={(event) =>
                        update("authType", event.currentTarget.value as AuthType)
                      }
                    >
                      <For each={authModes()}>
                        {(option) => <option value={option.value}>{option.label}</option>}
                      </For>
                    </select>
                    <Show when={draft.authType === "basic"}>
                      <label class="label" for="username">
                        {t("username")}
                      </label>
                      <input
                        class="field"
                        id="username"
                        value={draft.username}
                        onInput={(event) => update("username", event.currentTarget.value)}
                      />
                      <label class="label" for="password">
                        {t("password")}
                      </label>
                      <input
                        class="field"
                        type="password"
                        id="password"
                        value={draft.password}
                        onInput={(event) => update("password", event.currentTarget.value)}
                      />
                    </Show>
                    <Show when={draft.authType === "bearer"}>
                      <label class="label" for="token">
                        {t("token")}
                      </label>
                      <input
                        class="field"
                        type="password"
                        id="token"
                        value={draft.token}
                        onInput={(event) => update("token", event.currentTarget.value)}
                      />
                    </Show>
                    <p class="result-hint">{t("credentialsHint")}</p>
                  </>
                );
            }
          }}
        </Tabs>
      </div>
    </>
  );
}
