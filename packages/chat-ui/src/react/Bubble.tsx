import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useChatUI } from "./ChatUIProvider";
import { SparkIcon } from "./icons";

const BubbleWindow = lazy(() => import("./BubbleWindow").then((m) => ({ default: m.BubbleWindow })));
const FullScreen = lazy(() => import("./FullScreen").then((m) => ({ default: m.FullScreen })));

export function Bubble({ hidden = false }: { hidden?: boolean }) {
  const { isOpen, view, open, config, text } = useChatUI();
  const launcher = useRef<HTMLButtonElement>(null);
  const [everOpened, setEverOpened] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (isOpen) setEverOpened(true);
  }, [isOpen]);
  useEffect(() => {
    const read = () => setOffset(config.bubbleOffset?.() ?? 0);
    read();
    window.addEventListener("resize", read);
    window.addEventListener("scroll", read, { passive: true });
    return () => {
      window.removeEventListener("resize", read);
      window.removeEventListener("scroll", read);
    };
  }, [config]);
  const restoreFocus = useCallback(() => requestAnimationFrame(() => launcher.current?.focus()), []);
  const showLauncher = !hidden && !isOpen;
  return (
    <div className="cu-root">
      {showLauncher && (
        <button ref={launcher} type="button" data-chat-launcher aria-label={text("launcher")} className="cu-launcher" style={{ bottom: 16 + offset }} onClick={() => open({ location: "launcher" })}>
          <SparkIcon />
          <span aria-hidden="true" className="cu-launcher-text">{text("launcher")}</span>
        </button>
      )}
      {everOpened && isOpen && !hidden && (
        <Suspense fallback={null}>
          {view === "full" ? <FullScreen /> : <BubbleWindow offset={offset} restoreFocus={restoreFocus} />}
        </Suspense>
      )}
    </div>
  );
}
