const vi = {
  title: "Trợ lý AI", greeting: "Chào bạn! Mình có thể giúp gì?", launcher: "Hỏi AI", input: "Nhập câu hỏi", send: "Gửi",
  clear: "Xoá cuộc trò chuyện", close: "Đóng", context: "Hỏi về bài này", contextRemove: "Bỏ ngữ cảnh",
  disclaimer: "Trợ lý AI có thể nhầm. Hãy kiểm tra lại thông tin quan trọng.", retry: "Thử lại", pending: "Đang trả lời…",
  citation: "Nguồn", countLimit: "Tối đa 2000 ký tự",
  newChat: "Cuộc trò chuyện mới", expand: "Mở toàn màn hình", minimize: "Thu nhỏ", history: "Lịch sử", today: "Hôm nay",
  last7Days: "7 ngày qua", older: "Cũ hơn", deleteConversation: "Xoá cuộc trò chuyện", confirm: "Xoá", cancel: "Huỷ",
  clearAll: "Xoá tất cả", confirmClearAll: "Xoá tất cả cuộc trò chuyện?", historyNote: "Lịch sử chỉ lưu trên trình duyệt này.",
  backToSite: "← Về trang", untitled: "Cuộc trò chuyện mới",
  "banner.warming": "Đang đánh thức trợ lý (lần đầu có thể mất khoảng 30 giây)…",
  "banner.quota.llm": "Trợ lý đã dùng hết lượt miễn phí của Gemini. Dịch vụ vẫn chạy bình thường;",
  "banner.quota.database": "Cơ sở dữ liệu của trợ lý đã hết hạn mức miễn phí. Dịch vụ vẫn chạy;",
  "banner.reopensAt": " mở lại lúc {clock} (khoảng {wait}).",
  "banner.later": " thử lại sau.",
  "banner.busy": "Trợ lý đang quá tải. Thử lại sau {wait}.",
  "banner.paused": "Một phần dữ liệu của trợ lý đang tạm dừng; câu trả lời có thể thiếu nguồn. Thử lại sau ít phút.",
  "banner.down": "Không kết nối được máy chủ chat. Dịch vụ có thể đang gián đoạn.",
  "banner.rateMinute": "Bạn hỏi hơi nhanh: tối đa {n} câu/phút. Gửi lại sau {wait}.",
  "banner.rateDay": "Bạn đã hỏi {n} câu hôm nay, mức tối đa cho mỗi người. Mở lại lúc 00:00.",
};
const en = {
  title: "AI assistant", greeting: "Hi! How can I help?", launcher: "Ask AI", input: "Type a question", send: "Send",
  clear: "Clear conversation", close: "Close", context: "Ask about this post", contextRemove: "Remove context",
  disclaimer: "The AI assistant can be wrong. Check important information.", retry: "Retry", pending: "Answering…",
  citation: "Source", countLimit: "Up to 2000 characters",
  newChat: "New chat", expand: "Open full screen", minimize: "Minimize", history: "History", today: "Today",
  last7Days: "Last 7 days", older: "Older", deleteConversation: "Delete conversation", confirm: "Delete", cancel: "Cancel",
  clearAll: "Clear all", confirmClearAll: "Delete all conversations?", historyNote: "History is kept in this browser only.",
  backToSite: "← Back to site", untitled: "New chat",
  "banner.warming": "Waking the assistant up (the first time can take about 30 seconds)…",
  "banner.quota.llm": "The assistant has used up its free Gemini quota. The service itself is running;",
  "banner.quota.database": "The assistant's database has reached its free quota. The service is running;",
  "banner.reopensAt": " it reopens at {clock} (in about {wait}).",
  "banner.later": " try again later.",
  "banner.busy": "The assistant is overloaded. Try again in {wait}.",
  "banner.paused": "Part of the assistant's data is paused; answers may lack sources. Try again in a few minutes.",
  "banner.down": "Cannot reach the chat server. The service may be interrupted.",
  "banner.rateMinute": "You're asking a bit fast: at most {n} questions a minute. Send again in {wait}.",
  "banner.rateDay": "You asked {n} questions today, the most allowed per person. It reopens at 00:00.",
};
export const MESSAGES = { vi, en };

export function t(lang, key, vars = {}, overrides = {}) {
  const l = MESSAGES[lang] ? lang : "vi";
  const text = overrides[l]?.[key] ?? MESSAGES[l][key] ?? MESSAGES.vi[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

export function waitText(sec, lang) {
  const m = Math.ceil(sec / 60), h = Math.ceil(sec / 3600);
  if (lang === "en") return sec < 60 ? `${Math.max(1, Math.ceil(sec))} seconds` : sec < 3600 ? `${m} minute${m > 1 ? "s" : ""}` : `${h} hour${h > 1 ? "s" : ""}`;
  return sec < 60 ? `${Math.max(1, Math.ceil(sec))} giây` : sec < 3600 ? `${m} phút` : `${h} giờ`;
}

/** HH:MM in the browser's own time zone. */
export function clockText(epochMs) {
  const d = new Date(epochMs);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
