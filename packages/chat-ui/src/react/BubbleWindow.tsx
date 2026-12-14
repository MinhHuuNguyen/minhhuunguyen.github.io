import { useEffect, useRef } from "react";
import { Body } from "./Body";
import { useChatUI } from "./ChatUIProvider";
import { CloseIcon, ExpandIcon, PlusIcon } from "./icons";

export function BubbleWindow({ offset, restoreFocus }: { offset: number; restoreFocus: () => void }) {
  const { close, expand, newConversation, text } = useChatUI();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelector("textarea")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        restoreFocus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, restoreFocus]);
  return (
    <div ref={root} role="dialog" aria-modal="false" aria-labelledby="cu-bubble-title" data-chat-view="bubble" className="cu-bubble-window" style={{ bottom: 16 + offset }}>
      <header className="cu-header">
        <h2 id="cu-bubble-title" className="cu-title">{text("title")}</h2>
        <div className="cu-actions">
          <button type="button" className="cu-icon-btn" aria-label={text("newChat")} title={text("newChat")} onClick={newConversation}><PlusIcon /></button>
          <button type="button" className="cu-icon-btn" aria-label={text("expand")} title={text("expand")} onClick={expand}><ExpandIcon /></button>
          <button type="button" className="cu-icon-btn" aria-label={text("close")} title={text("close")} onClick={() => { close(); restoreFocus(); }}><CloseIcon /></button>
        </div>
      </header>
      <Body />
    </div>
  );
}
