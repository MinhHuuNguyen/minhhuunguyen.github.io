# @minhhuunguyen/chat-ui

A chat UI for the agent-chatbot API that does not depend on the site around it. Two outputs:

- React components for a Next/React site: `ChatUIProvider`, `Bubble` (floating window that does not cover the page) and `FullScreen` (full viewport with a history sidebar).
- `chat-embed.js`: one `<script>` tag on any website (custom element `<chat-ui-widget>` in a Shadow DOM, CSS inside the bundle, at most 70 KB gzip).

## React

```tsx
import { Bubble, ChatUIProvider, FullScreen } from "@minhhuunguyen/chat-ui";
import "@minhhuunguyen/chat-ui/styles.css";

<ChatUIProvider config={{ mode: "agent", apiUrl: "https://chat-gp43aeew6a-as.a.run.app", locale: "vi" }}>
  <Bubble />
</ChatUIProvider>
```

A Next site lists the package in `transpilePackages`. The core (transport, store, banner state machine, strings) loads in its own chunk once the page is idle, so the launcher costs about 1 KB.

## Embed

```html
<script src="https://minhhuunguyen.github.io/chat-ui/chat-embed.js" defer
        data-api-url="https://chat-gp43aeew6a-as.a.run.app" data-lang="vi" data-title="Trợ lý AI"></script>
```

Full screen on a page of its own: `<chat-ui-widget mode="fullscreen" api-url="…"></chat-ui-widget>`. In script: `window.ChatUI.mount(el, config)` returns `{ unmount }`.

The chat API answers only the origins in `chat_allowed_origins` (infrastructure, `live/agent-chatbot`): add the origin of the new website there first.

## Config

| Key | Default | Note |
|---|---|---|
| `mode` | `coming-soon` | `agent` needs `apiUrl` |
| `apiUrl` | — | root of the chat API |
| `locale` | `vi` | `vi` or `en` |
| `messages` | — | `{ vi: { title: "…" } }` overrides strings |
| `suggestions` | `[]` | buttons shown on an empty conversation |
| `storageKey` | `chat-ui` | localStorage prefix |
| `maxConversations` | 20 | 50 messages each |
| `onEvent` | — | `(name, props)` analytics |
| `bubbleOffset` | `() => 0` | extra px at the bottom (an anchored ad) |
| `onExpand`, `onMinimize`, `backHref` | — | what "full screen" and "minimize" do |

Embed attributes: `api-url`, `mode` (`bubble` or `fullscreen`), `lang`, `title`, `greeting`, `storage-key`, `back-href` (or the `data-*` of the script tag).

## Theme

Set the CSS variables on `.cu-root`: `--cu-accent`, `--cu-accent-text`, `--cu-bg`, `--cu-surface`, `--cu-text`, `--cu-muted`, `--cu-border`, `--cu-warn-bg`, `--cu-warn-text`, `--cu-danger-bg`, `--cu-danger-text`, `--cu-info-bg`, `--cu-info-text`, `--cu-radius`, `--cu-font`, `--cu-shadow`, `--cu-z`. Every class starts with `cu-`.

## Status banners

`GET /status` (no model call) tells a used-up free quota from a broken service: `quota` (blocks the composer until it reopens), `busy` (per-minute limit), `rate` (this client's own limit), `paused`, `down` (with Retry), `warming` (no answer after 2.5 s). A chat server without `/status` (404) shows no banner.

## Build and test

`node packages/chat-ui/scripts/build-embed.mjs --out public/chat-ui` (the site's `predev` and `prebuild` run it). `yarn test` runs `packages/chat-ui/test/`.
