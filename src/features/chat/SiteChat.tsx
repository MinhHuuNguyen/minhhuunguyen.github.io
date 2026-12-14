import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useRouter } from "next/router";
import { Bubble, ChatUIProvider, useChatUI, type ChatContext, type ChatMode, type ChatUIConfig } from "@minhhuunguyen/chat-ui";
import { useAnchorOffset } from "@/features/ads/useAnchorOffset";
import { track } from "@/lib/analytics";
import { localizePath } from "@/lib/locale-routes.mjs";
import { useI18n } from "@/libs/i18n/I18nContext";

export type { ChatContext };
export type ChatLocation = "launcher" | "ask_page" | "post" | "palette";

const MODES = ["coming-soon", "mock", "agent"];
const HIDDEN_ON = new Set(["/ask", "/en/ask"]);
const KEYS = ["title", "greeting", "launcher", "input", "send", "clear", "close", "context", "contextRemove", "disclaimer", "retry", "pending", "citation", "countLimit"] as const;

/** Viết literal từng biến: Next chỉ thay `process.env.TÊN`, không thay cả object. */
function resolveMode(): { mode: ChatMode; apiUrl?: string } {
  const raw = process.env.NEXT_PUBLIC_CHAT_MODE || "coming-soon";
  const apiUrl = process.env.NEXT_PUBLIC_CHAT_API_URL || undefined;
  if (!MODES.includes(raw)) return { mode: "coming-soon" };
  if (raw === "agent" && !apiUrl) return { mode: "coming-soon" };
  return { mode: raw as ChatMode, apiUrl };
}

interface Bridge {
  open?: (opts?: { context?: ChatContext; message?: string; location?: string }) => void;
}

function Wiring({ bridge, children }: { bridge: Bridge; children: ReactNode }) {
  const router = useRouter();
  const { open, clearContext, select, conversations } = useChatUI();
  bridge.open = open;
  useEffect(() => {
    clearContext();
  }, [router.asPath, clearContext]);
  // ?c=<id> opens that conversation once; a later "new conversation" on the same URL must stick.
  const wanted = typeof router.query.c === "string" ? router.query.c : null;
  const applied = useRef<string | null>(null);
  useEffect(() => {
    if (!wanted || applied.current === wanted || !conversations.some((c) => c.id === wanted)) return;
    applied.current = wanted;
    select(wanted);
  }, [wanted, conversations, select]);
  return <>{children}</>;
}

/** Chat của site: dựng cấu hình cho gói @minhhuunguyen/chat-ui từ i18n, analytics, quảng cáo neo và router. */
export function SiteChatProvider({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const offset = useAnchorOffset();
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const bridge = useRef<Bridge>({}).current;
  const routerRef = useRef(router);
  routerRef.current = router;
  const tRef = useRef(t);
  tRef.current = t;
  const { mode, apiUrl } = useMemo(resolveMode, []);
  const bubbleOffset = useCallback(() => offsetRef.current, []);

  const config = useMemo<ChatUIConfig>(() => {
    const strings: Record<string, string> = {};
    for (const key of KEYS) strings[key] = t(`chat.${key}`);
    return {
      mode,
      apiUrl,
      locale,
      messages: { [locale]: strings },
      suggestions: [t("chat.suggestion1"), t("chat.suggestion2"), t("chat.suggestion3")],
      bubbleOffset,
      backHref: localizePath("/", locale),
      onEvent: (name, props) => {
        if (name === "chat_open") track("chat_open", { location: (props?.location as ChatLocation) ?? "launcher" });
        if (name === "chat_send") track("chat_send", { mode: props?.mode as ChatMode, has_context: !!props?.has_context });
      },
      onExpand: (id) => {
        void routerRef.current.push(`${localizePath("/ask", locale)}${id ? `?c=${id}` : ""}`);
      },
      onMinimize: () => {
        if (typeof window !== "undefined" && window.history.length > 1) routerRef.current.back();
        else void routerRef.current.push(localizePath("/", locale)).then(() => bridge.open?.({ location: "launcher" }));
      },
    };
  }, [t, locale, mode, apiUrl, bubbleOffset, bridge]);

  return (
    <ChatUIProvider config={config}>
      <Wiring bridge={bridge}>{children}</Wiring>
    </ChatUIProvider>
  );
}

/** Giữ tên cũ: `openChat` cho AskAboutPost và CommandPalette. */
export function useChat() {
  const chat = useChatUI();
  return { ...chat, openChat: chat.open };
}

export function SiteBubble() {
  const router = useRouter();
  return <Bubble hidden={HIDDEN_ON.has(router.pathname)} />;
}
