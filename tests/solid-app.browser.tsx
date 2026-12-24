import { afterEach, describe, expect, it, vi } from "vitest";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import App from "../src/App";
import { REQUEST_TOOL_STORAGE_KEY } from "../src/features/playground/request-snippets";
let dispose: (() => void) | undefined;
function mount(path = "/docs?lang=en") {
  history.replaceState(null, "", path);
  const root = document.createElement("div");
  document.body.append(root);
  dispose = render(() => <App />, root);
  flush();
  return root;
}
function click(element: HTMLElement | undefined | null) {
  expect(element).toBeTruthy();
  element!.click();
  flush();
}
function input(element: HTMLInputElement, value: string) {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  flush();
}
afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  localStorage.clear();
});
describe("Solid HTTPBin UI", () => {
  it("filters endpoints and updates the request draft without remounting the app", () => {
    const root = mount();
    input(
      root.querySelector<HTMLInputElement>('input[aria-label="Search endpoints..."]')!,
      "/post",
    );
    click(
      [...root.querySelectorAll<HTMLButtonElement>(".nav-item")].find(
        (button) => button.querySelector(".nav-path")?.textContent === "/post",
      ),
    );
    expect(root.querySelector<HTMLInputElement>('input[aria-label="Request path"]')?.value).toBe(
      "/post",
    );
    expect(root.querySelector<HTMLSelectElement>('select[aria-label="HTTP method"]')?.value).toBe(
      "POST",
    );
    expect(location.search).toContain("endpoint=%2Fpost");
  });
  it("keeps the focused key/value row when editing and adds/removes rows", () => {
    const root = mount("/docs?lang=en&endpoint=%2Fget");
    click(root.querySelector<HTMLButtonElement>(".add-row"));
    const rows = root.querySelectorAll<HTMLInputElement>(".field-row input");
    const key = rows[rows.length - 2]!;
    key.focus();
    input(key, "hello");
    expect(document.activeElement).toBe(key);
    expect(key.value).toBe("hello");
    click([...root.querySelectorAll<HTMLButtonElement>(".field-row button")].at(-1));
    expect(root.querySelectorAll(".field-row input").length).toBe(rows.length - 2);
  });
  it("sends requests and renders JSON, raw, headers and timeline", async () => {
    const fetch = vi.fn(
      async () =>
        new Response('{"hello":"world"}', {
          headers: { "content-type": "application/json", "x-test": "solid" },
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const root = mount("/docs?lang=en&endpoint=%2Fget");
    click(root.querySelector<HTMLButtonElement>(".send"));
    await vi.waitFor(() => {
      flush();
      expect(root.querySelector(".json-table")?.textContent).toContain("world");
    });
    click(
      [...root.querySelectorAll<HTMLButtonElement>("button")].find(
        (button) => button.textContent === "Raw",
      ),
    );
    expect(root.querySelector(".result-body")?.textContent).toContain('"hello":"world"');
    const response = root.querySelector(".response-tabs")!;
    click(
      [...response.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((button) =>
        button.textContent?.startsWith("Headers"),
      ),
    );
    expect(response.textContent).toContain("x-test");
    click(
      [...response.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((button) =>
        button.textContent?.startsWith("Timeline"),
      ),
    );
    expect(response.textContent).toContain("Response headers received");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("cancels an in-flight request and restores the send button", async () => {
    let signal: AbortSignal | null | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: URL, init: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            signal = init.signal;
            signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
      ),
    );
    const root = mount("/docs?lang=en&endpoint=%2Fget");
    click(root.querySelector<HTMLButtonElement>(".send"));
    await vi.waitFor(() => expect(signal).toBeDefined());
    click(root.querySelector<HTMLButtonElement>('button[aria-label="Cancel request"]'));
    expect(signal?.aborted).toBe(true);
    await vi.waitFor(() => {
      flush();
      expect(root.querySelector<HTMLButtonElement>(".send")?.disabled).toBe(false);
    });
  });
  it("persists command format and copies requests and completed exchanges", async () => {
    const writeText = vi.fn(async (_text: string) => {});
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response('{"ok":true}', { headers: { "content-type": "application/json" } }),
        ),
      );
      const root = mount("/docs?lang=en&endpoint=%2Fget");
      const select = root.querySelector<HTMLSelectElement>(
        'select[aria-label="Request snippet format"]',
      )!;
      select.value = "pwsh";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      flush();
      click(root.querySelector<HTMLButtonElement>(".copy-split button"));
      await vi.waitFor(() =>
        expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Invoke-WebRequest")),
      );
      expect(localStorage.getItem(REQUEST_TOOL_STORAGE_KEY)).toBe("pwsh");
      click(root.querySelector<HTMLButtonElement>(".send"));
      await vi.waitFor(() => {
        flush();
        expect(root.querySelector<HTMLButtonElement>(".copy-exchange")?.disabled).toBe(false);
      });
      click(root.querySelector<HTMLButtonElement>(".copy-exchange"));
      await vi.waitFor(() =>
        expect(writeText).toHaveBeenCalledWith(expect.stringContaining("200")),
      );
    } finally {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });
  it("supports keyboard navigation between request tabs", () => {
    const root = mount("/docs?lang=en&endpoint=%2Fget");
    const tabs = root.querySelectorAll<HTMLButtonElement>('.request-tabs [role="tab"]');
    tabs[0]!.focus();
    tabs[0]!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }),
    );
    flush();
    expect(tabs[3]?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector('[aria-label="Authorization type"]')).not.toBeNull();
  });
  it("renders the standards page and all RFC cards", () => {
    const root = mount("/standards?lang=en");
    expect(root.querySelector("h1")?.textContent).toContain("RFC coverage");
    expect(root.querySelectorAll(".standard-card").length).toBeGreaterThan(15);
  });
  it("sets RTL locale and persists theme preference", async () => {
    const root = mount();
    const select = root.querySelector<HTMLSelectElement>('select[aria-label="Language"]')!;
    select.value = "ar";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    flush();
    await vi.waitFor(() => {
      flush();
      expect(document.documentElement.dir).toBe("rtl");
    });
    click(root.querySelector<HTMLButtonElement>(".topbar .icon-button"));
    expect(["dark", "light"]).toContain(localStorage.getItem("httpbin-theme"));
  });
});
