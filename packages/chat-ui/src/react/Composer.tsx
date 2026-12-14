import { useRef, useState, type KeyboardEvent } from "react";
import { MAX_CHARS, useChatUI } from "./ChatUIProvider";
import { SendIcon } from "./icons";

const COUNTER_FROM = 1800;

export function Composer() {
  const { pending, blocked, send, text } = useChatUI();
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const len = value.length;
  const tooLong = len > MAX_CHARS;
  const canSend = value.trim().length > 0 && !tooLong && !pending && !blocked;
  const grow = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };
  const submit = () => {
    if (!canSend) return;
    send(value);
    setValue("");
    requestAnimationFrame(grow);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };
  return (
    <div className="cu-composer">
      <div className="cu-composer-row">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          disabled={blocked}
          aria-label={text("input")}
          className="cu-input"
          onChange={(e) => {
            setValue(e.target.value);
            grow();
          }}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="cu-send" aria-label={text("send")} disabled={!canSend} onClick={submit}>
          <SendIcon />
        </button>
      </div>
      {len >= COUNTER_FROM && (
        <p data-char-count className={tooLong ? "cu-count cu-count-over" : "cu-count"}>{len}/{MAX_CHARS}</p>
      )}
    </div>
  );
}
