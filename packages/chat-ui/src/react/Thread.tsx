import { useEffect, useRef } from "react";
import { useChatUI } from "./ChatUIProvider";

export function Thread() {
  const { messages, pending, retry, text } = useChatUI();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, pending]);
  return (
    <div role="log" aria-live="polite" className="cu-thread">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <div key={m.id} className="cu-row cu-row-user">
            <p data-role="user" className="cu-msg cu-msg-user">{m.text}</p>
          </div>
        ) : (
          <div key={m.id} className="cu-row cu-row-assistant">
            <p data-role="assistant" data-status={m.status} data-error-code={m.errorCode} className={m.status === "error" ? "cu-msg cu-msg-error" : "cu-msg cu-msg-assistant"}>
              {m.text}
            </p>
            {m.status === "error" && i === messages.length - 1 && !pending && (
              <button type="button" className="cu-btn" onClick={retry}>{text("retry")}</button>
            )}
            {m.citations.length > 0 && (
              <ul aria-label={text("citation")} className="cu-citations">
                {m.citations.map((c) => (
                  <li key={c.index}>
                    {c.url ? (
                      <a className="cu-chip" href={c.url}>[{c.index}] {c.label} ↗</a>
                    ) : (
                      <span className="cu-chip">[{c.index}] {c.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ),
      )}
      {pending && <p role="status" className="cu-pending">{text("pending")}</p>}
      <div ref={end} />
    </div>
  );
}
