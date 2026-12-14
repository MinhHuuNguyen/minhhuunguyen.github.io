import { useState } from "react";
import { useChatUI } from "./ChatUIProvider";
import { PlusIcon, TrashIcon } from "./icons";

const DAY = 86_400_000;

export function HistorySidebar({ onPick }: { onPick?: () => void }) {
  const { conversations, activeId, newConversation, select, remove, clearAll, text } = useChatUI();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const now = Date.now();
  const groups: [string, typeof conversations][] = [
    [text("today"), conversations.filter((c) => now - Date.parse(c.updatedAt) < DAY)],
    [text("last7Days"), conversations.filter((c) => now - Date.parse(c.updatedAt) >= DAY && now - Date.parse(c.updatedAt) < 7 * DAY)],
    [text("older"), conversations.filter((c) => now - Date.parse(c.updatedAt) >= 7 * DAY)],
  ];
  return (
    <nav className="cu-sidebar" aria-label={text("history")}>
      <button type="button" className="cu-btn cu-btn-block" onClick={() => { newConversation(); onPick?.(); }}>
        <PlusIcon /> {text("newChat")}
      </button>
      <div className="cu-history">
        {groups.map(([label, items]) =>
          items.length === 0 ? null : (
            <section key={label}>
              <h2 className="cu-group">{label}</h2>
              <ul>
                {items.map((c) => (
                  <li key={c.id} className="cu-conv">
                    <button type="button" data-conversation={c.id} aria-current={c.id === activeId ? "true" : undefined} className="cu-conv-pick" onClick={() => { select(c.id); onPick?.(); }}>
                      {c.title}
                    </button>
                    {confirming === c.id ? (
                      <span className="cu-confirm">
                        <button type="button" className="cu-btn cu-btn-small cu-btn-danger" onClick={() => { remove(c.id); setConfirming(null); }}>{text("confirm")}</button>
                        <button type="button" className="cu-btn cu-btn-small" onClick={() => setConfirming(null)}>{text("cancel")}</button>
                      </span>
                    ) : (
                      <button type="button" className="cu-icon-btn" aria-label={text("deleteConversation")} title={text("deleteConversation")} onClick={() => setConfirming(c.id)}>
                        <TrashIcon />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
      </div>
      <footer className="cu-sidebar-foot">
        {conversations.length > 0 &&
          (confirmAll ? (
            <span className="cu-confirm">
              <span>{text("confirmClearAll")}</span>
              <button type="button" className="cu-btn cu-btn-small cu-btn-danger" onClick={() => { clearAll(); setConfirmAll(false); }}>{text("confirm")}</button>
              <button type="button" className="cu-btn cu-btn-small" onClick={() => setConfirmAll(false)}>{text("cancel")}</button>
            </span>
          ) : (
            <button type="button" className="cu-btn cu-btn-small" onClick={() => setConfirmAll(true)}>{text("clearAll")}</button>
          ))}
        <p className="cu-note">{text("historyNote")}</p>
      </footer>
    </nav>
  );
}
