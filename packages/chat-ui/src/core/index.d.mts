export type ChatLang = "vi" | "en";
export type ChatMode = "coming-soon" | "mock" | "agent";
export type ChatContext = { type: "post"; slug: string; title: string; url: string };
export type ChatSendRequest = { message: string; threadId: string | null; language: ChatLang; context: ChatContext | null };
export type ChatCitation = { index: number; label: string; url: string | null };
export type ChatReply = { text: string; threadId: string | null; citations: ChatCitation[] };
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  citations: ChatCitation[];
  createdAt: string;
  status: "ok" | "error" | "pending";
  errorCode?: string;
  context?: ChatContext;
};
export type ServiceState = { state: string; retry_after?: number; until?: string; scope?: "minute" | "day" };
export type StatusBody = {
  status: "ok" | "degraded";
  services: Record<"llm" | "database" | "vector", ServiceState>;
  git_sha?: string;
  rate_limit?: { per_minute: number; per_day: number } | null;
};
export type Transport = {
  readonly mode: ChatMode;
  send(req: ChatSendRequest, signal?: AbortSignal): Promise<ChatReply>;
  status(signal?: AbortSignal): Promise<StatusBody | null>;
};
export type Banner = { kind: "none" | "warming" | "quota" | "busy" | "paused" | "down" | "rate"; service?: string; scope?: string; until?: number | null };
export type ConversationMeta = { id: string; title: string; threadId: string | null; createdAt: string; updatedAt: string; count: number };
export type Conversation = { v: 2; id: string; threadId: string | null; messages: ChatMessage[] };

export declare class ChatError extends Error {
  code: string;
  status?: number;
  service: string | null;
  scope: "minute" | "day" | null;
  retryAfter: number | null;
  constructor(code: string, status?: number, extra?: { service?: string | null; scope?: string | null; retryAfter?: number | null });
}
export declare const errorMessage: (code: string, lang: ChatLang, extra?: { service?: string | null; scope?: string | null; retryAfter?: number | null }) => string;
export declare const MESSAGES: Record<ChatLang, Record<string, string>>;
export declare function t(lang: ChatLang, key: string, vars?: Record<string, string | number>, overrides?: Partial<Record<ChatLang, Record<string, string>>>): string;
export declare function waitText(sec: number, lang: ChatLang): string;
export declare function clockText(epochMs: number): string;
export declare const COMING_SOON: { vi: string; en: string };
export declare const safeUrl: (u: unknown) => string | null;
export declare function mapAgentTurn(turn: unknown): ChatReply;
export declare function createTransport(opts?: { mode?: ChatMode; apiUrl?: string; fetchImpl?: typeof fetch; timeoutMs?: number; statusTimeoutMs?: number; mockFixtures?: { label: string; url: string }[] }): Transport;
export declare const NONE: Banner;
export declare const WARMING_AFTER_MS: number;
export declare function fromStatus(s: StatusBody | null, now: number): Banner;
export declare function fromError(e: ChatError | Error, now: number): Banner | null;
export declare const expired: (b: Banner, now: number) => boolean;
export declare const composerBlocked: (b: Banner, now: number) => boolean;
export declare function bannerText(b: Banner, lang: ChatLang, now: number, limits?: { per_minute?: number; per_day?: number } | null): string;
export declare const MAX_CONVERSATIONS: number;
export declare const MAX_MESSAGES: number;
export declare const titleOf: (messages: ChatMessage[], lang?: ChatLang) => string;
export declare function createConversationStore(opts?: { storageKey?: string; storage?: Storage; maxConversations?: number; language?: ChatLang; legacySession?: Storage | null }): {
  list(): ConversationMeta[];
  activeId(): string | null;
  get(id: string): Conversation | null;
  create(): string;
  setActive(id: string): void;
  append(id: string, message: ChatMessage): Conversation | null;
  replace(id: string, messages: ChatMessage[]): Conversation | null;
  setThread(id: string, threadId: string | null): Conversation | null;
  remove(id: string): void;
  clearAll(): void;
  subscribe(fn: () => void): () => void;
};
