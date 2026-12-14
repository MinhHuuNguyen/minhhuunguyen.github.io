import { useEffect, useState } from "react";
import { Body } from "./Body";
import { HistorySidebar } from "./HistorySidebar";
import { useChatUI } from "./ChatUIProvider";
import { MenuIcon, MinimizeIcon, PlusIcon } from "./icons";

export function FullScreen({ standalone = false }: { standalone?: boolean }) {
  const { config, minimize, newConversation, text, checkStatus } = useChatUI();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);
  return (
    <div className="cu-root cu-full-root">
      <div data-chat-view="full" className={`cu-full${standalone ? " cu-full-standalone" : ""}`}>
        <header className="cu-header cu-full-header">
          <button type="button" className="cu-icon-btn cu-menu" aria-label={text("history")} aria-expanded={drawer} onClick={() => setDrawer((d) => !d)}><MenuIcon /></button>
          <a className="cu-back" href={config.backHref ?? "/"}>{text("backToSite")}</a>
          <h1 className="cu-title">{text("title")}</h1>
          <div className="cu-actions">
            <button type="button" className="cu-icon-btn" aria-label={text("newChat")} title={text("newChat")} onClick={newConversation}><PlusIcon /></button>
            <button type="button" className="cu-icon-btn" aria-label={text("minimize")} title={text("minimize")} onClick={minimize}><MinimizeIcon /></button>
          </div>
        </header>
        <div className={`cu-full-grid${drawer ? " cu-drawer-open" : ""}`}>
          <HistorySidebar onPick={() => setDrawer(false)} />
          <main className="cu-full-main">
            <Body />
          </main>
        </div>
      </div>
    </div>
  );
}
