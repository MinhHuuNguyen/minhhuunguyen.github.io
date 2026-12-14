import { useChatUI } from "./ChatUIProvider";

export function StatusBanner() {
  const { banner, bannerLine, refreshStatus, text } = useChatUI();
  if (banner.kind === "none") return null;
  return (
    <div role="status" aria-live="polite" data-banner={banner.kind} className={`cu-banner cu-banner-${banner.kind}`}>
      <span>{bannerLine}</span>
      {banner.kind === "down" && (
        <button type="button" className="cu-btn cu-btn-small" onClick={refreshStatus}>
          {text("retry")}
        </button>
      )}
    </div>
  );
}
