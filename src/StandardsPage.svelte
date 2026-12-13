<script lang="ts">
import { ArrowRight, ExternalLink, Info, Layers3, ShieldCheck } from "@lucide/svelte";
import { rfcUrl, standards, unsupportedCapabilities, type CoverageLevel } from "../shared/standards";
import { useI18n } from "./i18n/context.svelte";
const levels: CoverageLevel[] = ["subset","demonstration","runtime"];
const {t,href} = useI18n();
const statusLabel = (level: CoverageLevel) => t(level === "subset" ? "subset" : level === "demonstration" ? "demonstration" : "runtimeControlled");
</script>
<main class="standards-page" id="main-content"><div class="standards-content">
  <div class="eyebrow"><ShieldCheck size={14}/> {t("rfcEyebrow")}</div><h1>{t("rfcTitle")}</h1>
  <p class="standards-lede">{t("rfcLede")} <strong>{t("rfcDisclaimer")}</strong></p>
  <div class="standards-summary" aria-label="Coverage levels">{#each levels as level (level)}<div class="standards-summary-item"><strong>{standards.filter(standard => standard.level === level).length}</strong><span>{statusLabel(level)}</span></div>{/each}</div>
  <section aria-labelledby="standards-heading" class="standards-section">
    <div class="standards-section-header"><div><h2 id="standards-heading">{t("rfcHeading")}</h2><p>{t("rfcHeadingHelp")}</p></div><a class="standards-doc-link" href="https://github.com/roseshot/HTTPBin/blob/main/docs/http-semantics.md" target="_blank" rel="noreferrer">{t("implementationNotes")} <ExternalLink size={14} aria-hidden="true"/></a></div>
    <div class="standards-grid">{#each standards as standard (standard.rfc)}<article class="standard-card">
      <div class="standard-card-top"><a class="standard-number" href={rfcUrl(standard.rfc)} target="_blank" rel="noreferrer" aria-label={t("rfcRead")+" "+standard.rfc}>RFC {standard.rfc} <ExternalLink size={12} aria-hidden="true"/></a><span class={"standard-badge standard-badge-"+standard.level}>{statusLabel(standard.level)}</span></div>
      <h3>{standard.title}</h3><dl class="standard-details"><div><dt>{t("covered")}</dt><dd>{standard.implemented}</dd></div><div><dt>{t("missing")}</dt><dd>{standard.missing}</dd></div></dl>
    </article>{/each}</div>
  </section>
  <section aria-labelledby="limitations-heading" class="standards-section"><h2 id="limitations-heading">{t("unsupported")}</h2><p class="standards-section-intro">{t("unsupportedHelp")}</p><ul class="standards-limitations">{#each unsupportedCapabilities as capability,index (capability)}<li>{t(("limit"+(index+1)) as "limit1"|"limit2"|"limit3"|"limit4"|"limit5")}</li>{/each}</ul></section>
  <aside class="standards-notice"><Info size={18} aria-hidden="true"/><p>{t("rfcNotice")}</p></aside>
  <a class="standards-back" href={href("/docs")}><Layers3 size={16} aria-hidden="true"/> {t("explore")} <ArrowRight size={16} aria-hidden="true"/></a>
</div></main>
