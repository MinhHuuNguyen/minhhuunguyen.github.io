# @minhhuunguyen/chat-ui

A chat UI that does not depend on the site around it. This first part is the core (no React):
`src/core/` holds the transport to the chat API (`POST /chat`, `GET /status`), the status banner
state machine, the multi-conversation store (localStorage, 20 conversations, 50 messages each) and
the vi/en strings. Import it as `@minhhuunguyen/chat-ui/core`.

Not built yet: the React components (`Bubble`, `FullScreen`, ...), the stylesheet, the
`chat-embed.js` bundle and the wiring into the site. The site still uses `src/features/chat`.

Tests: `yarn test` (node --test, `packages/chat-ui/test/`).
