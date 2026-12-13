import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import App from "../src/App.svelte";
import DropdownHarness from "./DropdownHarness.svelte";
import { REQUEST_TOOL_STORAGE_KEY } from "../src/features/playground/request-snippets";
let cleanup: (() => Promise<void>) | undefined;
function root() {
  const target = document.createElement("div");
  document.body.append(target);
  return target;
}
function renderApp(path="/docs?lang=en") {
  history.replaceState(null,"",path);
  const target=root();
  const component=mount(App,{target});
  flushSync();
  cleanup=async()=>{await unmount(component);target.remove();};
}
function button(name:RegExp) {
  const match=Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(item=>name.test(item.getAttribute("aria-label")??item.textContent??""));
  if(!match) throw new Error("Missing button: "+name);
  return match;
}
function click(element:HTMLElement){flushSync(()=>element.click());}
function mockClipboard(){
  const writeText=vi.fn(async (_value:string)=>{});
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText}});
  return writeText;
}
beforeEach(()=>{localStorage.clear();});
afterEach(async()=>{await cleanup?.();cleanup=undefined;vi.unstubAllGlobals();localStorage.clear();});
describe("Svelte playground",()=>{
  test("renders the custom combobox, supports keyboard selection",async()=>{
    const target=root();
    const component=mount(DropdownHarness,{target});
    flushSync();
    cleanup=async()=>{await unmount(component);target.remove();};
    const trigger=target.querySelector<HTMLButtonElement>('[role="combobox"]')!;
    expect(target.querySelector("select")).toBeNull();
    expect(trigger.textContent).toContain("GET");
    const key = (key: string) => flushSync(() => (document.activeElement ?? trigger).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    trigger.focus();
    key("ArrowDown");
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull());
    key("End");
    key("Enter");
    await vi.waitFor(() => expect(trigger.textContent).toContain("POST"));
    trigger.focus();
    key("ArrowDown");
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull());
    key("Home");
    key("Enter");
    await vi.waitFor(() => expect(trigger.textContent).toContain("GET"));
  });
  test("copies a selected command format and persists the preference",async()=>{
    const clipboard=mockClipboard();
    renderApp();
    click(button(/copy curl formats/i));
    click(button(/^PowerShell$/i));
    await vi.waitFor(()=>expect(clipboard).toHaveBeenCalledWith(expect.stringContaining("Invoke-WebRequest")));
    expect(localStorage.getItem(REQUEST_TOOL_STORAGE_KEY)).toBe("pwsh");
    await cleanup?.();
    renderApp();
    click(button(/Copy PowerShell/i));
    await vi.waitFor(()=>expect(clipboard).toHaveBeenCalledTimes(2));
  });
  test("sends a request, renders JSON table and raw text, headers and timeline, and copies exchange",async()=>{
    const text='{  "ok":true, "items":[1,2] }\n';
    const fetchMock=vi.fn(async()=>new Response(text,{headers:{"content-type":"application/json"}}));
    vi.stubGlobal("fetch",fetchMock);
    const clipboard=mockClipboard();
    renderApp("/docs?lang=en&endpoint=/get");
    expect(button(/Copy Req \+ Res/i).disabled).toBe(true);
    click(button(/^\s*Send Request\s*$/i));
    await vi.waitFor(()=>expect(document.querySelector(".json-table")?.textContent).toContain("ok"));
    await vi.waitFor(()=>expect(button(/Copy Req \+ Res/i).disabled).toBe(false));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    click(button(/^Raw$/i));
    expect(document.querySelector(".result-body")?.textContent).toBe(text);
    click(button(/^Table$/i));
    expect(document.querySelector(".json-table")).not.toBeNull();
    const responseTab=(name:RegExp)=>Array.from(document.querySelectorAll<HTMLButtonElement>(".response-tabs [role=tab]")).find(item=>name.test(item.textContent??""))!;
    click(responseTab(/Headers/i));
    expect(document.querySelector(".response-tabs .doc-table")?.textContent).toContain("application/json");
    click(responseTab(/Timeline/i));
    expect(document.querySelector(".timeline-item")).not.toBeNull();
    click(button(/Copy Req \+ Res/i));
    await vi.waitFor(()=>expect(clipboard).toHaveBeenCalledWith(expect.stringContaining("200")));
  });
  test("cancels an in-flight fetch",async()=>{
    let signal:AbortSignal|null|undefined;
    vi.stubGlobal("fetch",vi.fn((_url:URL,init:RequestInit)=>new Promise<Response>((_resolve,reject)=>{
      signal=init.signal; signal?.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")),{once:true});
    })));
    renderApp();
    click(button(/^\s*Send Request\s*$/i));
    await vi.waitFor(()=>expect(signal).toBeDefined());
    click(button(/Cancel/i));
    expect(signal?.aborted).toBe(true);
    await vi.waitFor(()=>expect(button(/^\s*Send Request\s*$/i).disabled).toBe(false));
  });
  test("loads standards and the selected locale",async()=>{
    renderApp("/standards?lang=ar");
    await vi.waitFor(()=>expect(document.documentElement.dir).toBe("rtl"));
    expect(document.querySelector(".standards-grid .standard-card")).not.toBeNull();
  });
});
