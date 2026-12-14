import { StatusBanner } from "./StatusBanner";
import { Thread } from "./Thread";
import { Composer } from "./Composer";
import { useChatUI } from "./ChatUIProvider";
import { CloseIcon } from "./icons";

export function Body() {
  const { messages, context, clearContext, send, text, config } = useChatUI();
  const suggestions = config.suggestions ?? [];
  return (
    <>
      <div className="cu-scroll">
        <StatusBanner />
        {messages.length === 0 && (
          <div className="cu-empty">
            <p className="cu-greeting">{text("greeting")}</p>
            {suggestions.length > 0 && (
              <ul className="cu-suggestions">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button type="button" data-suggestion className="cu-chip cu-chip-button" onClick={() => send(s)}>{s}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <Thread />
      </div>
      {context && (
        <div data-context-chip className="cu-context">
          <span className="cu-context-text">{text("context", { title: context.title })}</span>
          <button type="button" className="cu-icon-btn" aria-label={text("contextRemove")} onClick={clearContext}><CloseIcon /></button>
        </div>
      )}
      <Composer />
      <p className="cu-disclaimer">{text("disclaimer")}</p>
    </>
  );
}
