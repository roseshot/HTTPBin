import { I18nProvider } from "./i18n/context";
import SiteHeader from "./components/SiteHeader";
import Explorer from "./features/endpoints/Explorer";
import StandardsPage from "./StandardsPage";

export default function App() {
  const showStandards = location.pathname === "/standards";
  return <I18nProvider><div class={["shell", { "standards-shell": showStandards }]}>
    <SiteHeader showStandards={showStandards} />
    {showStandards ? <StandardsPage /> : <Explorer />}
  </div></I18nProvider>;
}
