import { For } from "solid-js";
import {
  rfcUrl,
  standards,
  unsupportedCapabilities,
  type CoverageLevel,
} from "../shared/standards";
import { getI18n } from "./i18n/context";
const levels: CoverageLevel[] = ["subset", "demonstration", "runtime"];
export default function StandardsPage() {
  const { t, href } = getI18n();
  const statusLabel = (level: CoverageLevel) =>
    t(
      level === "subset"
        ? "subset"
        : level === "demonstration"
          ? "demonstration"
          : "runtimeControlled",
    );
  return (
    <main class="standards-page" id="main-content">
      <div class="standards-content">
        <div class="eyebrow">{t("rfcEyebrow")}</div>
        <h1>{t("rfcTitle")}</h1>
        <p class="standards-lede">
          {t("rfcLede")} <strong>{t("rfcDisclaimer")}</strong>
        </p>
        <div class="standards-summary" aria-label="Coverage levels">
          <For each={levels}>
            {(level) => (
              <div class="standards-summary-item">
                <strong>{standards.filter((item) => item.level === level).length}</strong>
                <span>{statusLabel(level)}</span>
              </div>
            )}
          </For>
        </div>
        <section aria-labelledby="standards-heading" class="standards-section">
          <div class="standards-section-header">
            <div>
              <h2 id="standards-heading">{t("rfcHeading")}</h2>
              <p>{t("rfcHeadingHelp")}</p>
            </div>
            <a
              class="standards-doc-link"
              href="https://github.com/roseshot/HTTPBin/blob/main/docs/http-semantics.md"
              target="_blank"
              rel="noreferrer"
            >
              {t("implementationNotes")} ↗
            </a>
          </div>
          <div class="standards-grid">
            <For each={standards}>
              {(standard) => (
                <article class="standard-card">
                  <div class="standard-card-top">
                    <a
                      class="standard-number"
                      href={rfcUrl(standard.rfc)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t("rfcRead") + " " + standard.rfc}
                    >
                      RFC {standard.rfc} ↗
                    </a>
                    <span class="standard-badge" data-level={standard.level}>
                      {statusLabel(standard.level)}
                    </span>
                  </div>
                  <h3>{standard.title}</h3>
                  <dl class="standard-details">
                    <div>
                      <dt>{t("covered")}</dt>
                      <dd>{standard.implemented}</dd>
                    </div>
                    <div>
                      <dt>{t("missing")}</dt>
                      <dd>{standard.missing}</dd>
                    </div>
                  </dl>
                </article>
              )}
            </For>
          </div>
        </section>
        <section aria-labelledby="limitations-heading" class="standards-section">
          <h2 id="limitations-heading">{t("unsupported")}</h2>
          <p class="standards-section-intro">{t("unsupportedHelp")}</p>
          <ul class="standards-limitations">
            <For each={unsupportedCapabilities}>
              {(capability, index) => (
                <li>
                  {index() < 5
                    ? t(
                        ("limit" + (index() + 1)) as
                          "limit1" | "limit2" | "limit3" | "limit4" | "limit5",
                      )
                    : capability}
                </li>
              )}
            </For>
          </ul>
        </section>
        <aside class="standards-notice">
          <p>{t("rfcNotice")}</p>
        </aside>
        <a class="standards-back" href={href("/docs")}>
          {t("explore")} →
        </a>
      </div>
    </main>
  );
}
