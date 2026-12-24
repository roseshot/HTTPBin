import type { Endpoint } from "../../../shared/endpoints";
import type { MessageKey } from "../../i18n/schema";
import type { getI18n } from "../../i18n/context";

const groupKeys: Record<Endpoint["group"], { title: MessageKey; description: MessageKey }> = {
  "HTTP Methods": { title: "groupMethods", description: "descriptionMethods" },
  "Request Inspection": { title: "groupInspection", description: "descriptionInspection" },
  Authentication: { title: "groupAuthentication", description: "descriptionAuthentication" },
  "Status Codes": { title: "groupStatus", description: "descriptionStatus" },
  Redirects: { title: "groupRedirects", description: "descriptionRedirects" },
  Cookies: { title: "groupCookies", description: "descriptionCookies" },
  "Response Formats": { title: "groupFormats", description: "descriptionFormats" },
  "Dynamic Data": { title: "groupData", description: "descriptionData" },
  Streaming: { title: "groupStreaming", description: "descriptionStreaming" },
  Caching: { title: "groupCaching", description: "descriptionCaching" },
  Images: { title: "groupImages", description: "descriptionImages" },
  Utilities: { title: "groupUtilities", description: "descriptionUtilities" },
};
export function endpointLabels(i18n: ReturnType<typeof getI18n>) {
  const groupTitle = (group: Endpoint["group"]) => i18n.t(groupKeys[group].title);
  return {
    groupTitle,
    endpointTitle: (endpoint: Endpoint) =>
      i18n.locale === "en" ? endpoint.summary : groupTitle(endpoint.group) + " · " + endpoint.path,
    endpointDescription: (endpoint: Endpoint) =>
      i18n.locale === "en" ? endpoint.description : i18n.t(groupKeys[endpoint.group].description),
  };
}
