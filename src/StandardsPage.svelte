<script lang="ts">
import { ArrowRight, ExternalLink, Info, Layers3, ShieldCheck } from "@lucide/svelte";
import { rfcUrl, standards, unsupportedCapabilities, type CoverageLevel } from "../shared/standards";
import { getI18n } from "./i18n/context.svelte";
const levels: CoverageLevel[] = ["subset","demonstration","runtime"];
const {t,href} = getI18n();
const statusLabel = (level: CoverageLevel) => t(level === "subset" ? "subset" : level === "demonstration" ? "demonstration" : "runtimeControlled");
</script>
<main class="standards-page" id="main-content"><div class="standards-content">
  <div class="eyebrow"><ShieldCheck size={14}/> {t("rfcEyebrow")}</div><h1>{t("rfcTitle")}</h1>
  <p class="standards-lede">{t("rfcLede")} <strong>{t("rfcDisclaimer")}</strong></p>
  <div class="standards-summary" aria-label="Coverage levels">{#each levels as level (level)}<div class="standards-summary-item"><strong>{standards.filter(standard => standard.level === level).length}</strong><span>{statusLabel(level)}</span></div>{/each}</div>
  <section aria-labelledby="standards-heading" class="standards-section">
    <div class="standards-section-header"><div><h2 id="standards-heading">{t("rfcHeading")}</h2><p>{t("rfcHeadingHelp")}</p></div><a class="standards-doc-link" href="https://github.com/roseshot/HTTPBin/blob/main/docs/http-semantics.md" target="_blank" rel="noreferrer">{t("implementationNotes")} <ExternalLink size={14} aria-hidden="true"/></a></div>
    <div class="standards-grid">{#each standards as standard (standard.rfc)}<article class="standard-card">
      <div class="standard-card-top"><a class="standard-number" href={rfcUrl(standard.rfc)} target="_blank" rel="noreferrer" aria-label={t("rfcRead")+" "+standard.rfc}>RFC {standard.rfc} <ExternalLink size={12} aria-hidden="true"/></a><span class="standard-badge" data-level={standard.level}>{statusLabel(standard.level)}</span></div>
      <h3>{standard.title}</h3><dl class="standard-details"><div><dt>{t("covered")}</dt><dd>{standard.implemented}</dd></div><div><dt>{t("missing")}</dt><dd>{standard.missing}</dd></div></dl>
    </article>{/each}</div>
  </section>
  <section aria-labelledby="limitations-heading" class="standards-section"><h2 id="limitations-heading">{t("unsupported")}</h2><p class="standards-section-intro">{t("unsupportedHelp")}</p><ul class="standards-limitations">{#each unsupportedCapabilities as capability,index (capability)}<li>{t(("limit"+(index+1)) as "limit1"|"limit2"|"limit3"|"limit4"|"limit5")}</li>{/each}</ul></section>
  <aside class="standards-notice"><Info size={18} aria-hidden="true"/><p>{t("rfcNotice")}</p></aside>
  <a class="standards-back" href={href("/docs")}><Layers3 size={16} aria-hidden="true"/> {t("explore")} <ArrowRight size={16} aria-hidden="true"/></a>
</div></main>

<style>
.standards-page { flex: 1; min-height: 0; overflow-y: auto; background: var(--bg); }
.standards-content { max-width: 1160px; margin: 0 auto; padding: 58px clamp(22px, 5vw, 70px) 85px; }
.standards-content h1 { margin: 0 0 15px; font-size: clamp(30px, 4vw, 45px); letter-spacing: -1.6px; line-height: 1.15; }
.standards-lede { max-width: 780px; color: var(--muted); font-size: 14px; line-height: 1.8; margin: 0 0 28px; }
.standards-lede strong { color: var(--text); font-weight: 650; }
.standards-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1px solid var(--border); border-radius: 12px; background: var(--panel); overflow: hidden; margin: 0 0 45px; }
.standards-summary-item { display: flex; flex-direction: column; gap: 3px; padding: 19px 23px; border-inline-end: 1px solid var(--border-light); }
.standards-summary-item:last-child { border-inline-end: 0; }
.standards-summary-item strong { font-size: 25px; line-height: 1.2; color: var(--text); }
.standards-summary-item span { color: var(--muted); font-size: 12px; }
.standards-section { margin: 40px 0 0; }
.standards-section h2 { margin: 0 0 8px; font-size: 19px; line-height: 1.3; letter-spacing: -.4px; }
.standards-section-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 19px; }
.standards-section-header p, .standards-section-intro { margin: 0; font-size: 12px; color: var(--muted); line-height: 1.7; }
.standards-doc-link { color: var(--accent); font-weight: 650; }
.standards-doc-link { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; white-space: nowrap; padding-bottom: 2px; }
.standards-doc-link:hover { text-decoration: underline; }
.standards-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
.standard-card { min-width: 0; background: var(--panel); border: 1px solid var(--border); border-radius: 11px; padding: 19px; }
.standard-card-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 13px; }
.standard-number { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-size: 12px; font-weight: 750; }
.standard-number:hover { text-decoration: underline; }
.standard-badge { font-size: 12px; font-weight: 700; border: 1px solid var(--border); border-radius: 999px; padding: 3px 9px; white-space: nowrap; }
.standard-badge[data-level="subset"] { color: var(--success); background: var(--success-soft); border-color: var(--success); }
.standard-badge[data-level="demonstration"] { color: var(--warning); background: var(--warning-soft); border-color: var(--warning); }
.standard-badge[data-level="runtime"] { color: var(--muted); background: var(--panel-3); }
.standard-card h3 { margin: 0 0 16px; font-size: 15px; letter-spacing: -.2px; }
.standard-details { margin: 0; display: grid; gap: 15px; }
.standard-details dt { margin-bottom: 4px; color: var(--subtle); font-size: 12px; text-transform: uppercase; letter-spacing: .7px; font-weight: 800; }
.standard-details dd { margin: 0; font-size: 12px; color: var(--muted); line-height: 1.75; }
.standards-limitations { border: 1px solid var(--border); background: var(--panel); border-radius: 11px; padding: 10px 22px 10px 36px; margin: 19px 0 0; }
.standards-limitations li { padding: 9px 0; color: var(--muted); line-height: 1.6; font-size: 12px; }
.standards-limitations li::marker { color: var(--warning); }
.standards-notice { margin-top: 26px; display: flex; align-items: flex-start; gap: 12px; background: var(--accent-soft); border: 1px solid var(--accent-border); padding: 15px; border-radius: 10px; }
.standards-notice :global(svg) { flex: 0 0 auto; margin-top: 2px; color: var(--accent); }
.standards-notice p { margin: 0; font-size: 12px; line-height: 1.75; color: var(--muted); }
.standards-back { display: inline-flex; gap: 9px; align-items: center; margin-top: 28px; color: var(--accent); font-size: 13px; font-weight: 700; }
.standards-back:hover { text-decoration: underline; }

@media (max-width: 700px) {
  .standards-content { padding: 35px 20px 55px; }
  .standards-grid { grid-template-columns: 1fr; }
  .standards-section-header { display: block; }
  .standards-doc-link { margin-top: 12px; }
  .standards-summary-item { padding: 15px 10px; }
  .standards-summary-item strong { font-size: 23px; }
  .standards-summary-item span { font-size: 12px; }
}
@media (max-width: 650px) {
  .standards-page { overflow: visible; }
}
</style>
