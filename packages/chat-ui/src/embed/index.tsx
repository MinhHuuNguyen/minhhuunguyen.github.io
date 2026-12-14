import { createRoot, type Root } from "react-dom/client";
import css from "../styles/chat-ui.css";
import { Bubble, ChatUIProvider, FullScreen, type ChatUIConfig } from "../react";

const VERSION = "0.1.0";
type Mode = "bubble" | "fullscreen";
export interface EmbedConfig extends ChatUIConfig {
  view?: Mode;
  title?: string;
  greeting?: string;
}

function build(config: EmbedConfig): ChatUIConfig {
  const lang = config.locale === "en" ? "en" : "vi";
  const own: Record<string, string> = {};
  if (config.title) own.title = config.title;
  if (config.greeting) own.greeting = config.greeting;
  const messages = Object.keys(own).length ? { ...config.messages, [lang]: { ...config.messages?.[lang], ...own } } : config.messages;
  return { ...config, mode: config.mode ?? (config.apiUrl ? "agent" : "coming-soon"), messages };
}

function Widget({ config }: { config: EmbedConfig }) {
  const full = config.view === "fullscreen";
  return (
    <ChatUIProvider config={build(config)}>
      {full ? <FullScreen standalone /> : <Bubble />}
    </ChatUIProvider>
  );
}

function mount(host: HTMLElement, config: EmbedConfig): { unmount(): void } {
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  shadow.innerHTML = "";
  const style = document.createElement("style");
  style.textContent = css;
  const container = document.createElement("div");
  shadow.append(style, container);
  const root: Root = createRoot(container);
  root.render(<Widget config={config} />);
  return { unmount: () => { root.unmount(); shadow.innerHTML = ""; } };
}

const ATTRS: Record<string, keyof EmbedConfig> = {
  "api-url": "apiUrl", mode: "view", lang: "locale", title: "title", greeting: "greeting", "storage-key": "storageKey", "back-href": "backHref",
};

class ChatUIWidget extends HTMLElement {
  private handle: { unmount(): void } | null = null;
  connectedCallback() {
    const config: Record<string, unknown> = {};
    for (const [attr, key] of Object.entries(ATTRS)) {
      const v = this.getAttribute(attr);
      if (v) config[key] = v;
    }
    this.handle = mount(this, config as EmbedConfig);
  }
  disconnectedCallback() {
    this.handle?.unmount();
    this.handle = null;
  }
}

if (!customElements.get("chat-ui-widget")) customElements.define("chat-ui-widget", ChatUIWidget);

const api = {
  version: VERSION,
  mount(el: HTMLElement, config: EmbedConfig = {}) {
    return mount(el, config);
  },
};
(window as unknown as { ChatUI: typeof api }).ChatUI = api;

const script = document.currentScript as HTMLScriptElement | null;
if (script && (script.dataset.apiUrl || script.dataset.chatMode)) {
  const start = () => {
    const el = document.createElement("chat-ui-widget");
    const map: Record<string, string | undefined> = {
      "api-url": script.dataset.apiUrl, lang: script.dataset.lang, title: script.dataset.title,
      greeting: script.dataset.greeting, "storage-key": script.dataset.storageKey, mode: script.dataset.chatMode,
    };
    for (const [k, v] of Object.entries(map)) if (v) el.setAttribute(k, v);
    document.body.append(el);
  };
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
}
