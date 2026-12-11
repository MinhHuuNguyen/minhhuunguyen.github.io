import { waitText } from "./messages.mjs";

export class ChatError extends Error {
  constructor(code, status, extra = {}) {
    super(code);
    this.name = "ChatError";
    this.code = code;
    this.status = status;
    this.service = extra.service ?? null;
    this.scope = extra.scope ?? null;
    this.retryAfter = extra.retryAfter ?? null;
  }
}

const MSG = {
  vi: { network: "Không kết nối được máy chủ chat. Kiểm tra mạng rồi thử lại.", timeout: "Câu hỏi mất quá lâu để trả lời. Thử hỏi ngắn hơn hoặc thử lại.",
        server: "Máy chủ chat đang bận. Thử lại sau ít phút.", bad_request: "Câu hỏi chưa hợp lệ. Thử viết ngắn hơn.",
        bad_response: "Máy chủ trả dữ liệu lạ. Thử lại sau.", service_paused: "Một phần dữ liệu của trợ lý đang tạm dừng. Thử lại sau ít phút." },
  en: { network: "Cannot reach the chat server. Check your connection and try again.", timeout: "The question took too long to answer. Try a shorter one or try again.",
        server: "The chat server is busy. Try again in a few minutes.", bad_request: "The question is not valid. Try a shorter one.",
        bad_response: "The server sent an unexpected response. Try again later.", service_paused: "Part of the assistant's data service is paused. Try again in a few minutes." },
};
const QUOTA = {
  vi: { llm: "Trợ lý AI đã dùng hết lượt miễn phí.", database: "Cơ sở dữ liệu của trợ lý đã hết hạn mức miễn phí.", _: "Trợ lý AI đã hết hạn mức miễn phí.",
        retry: (w) => ` Thử lại sau khoảng ${w}.`, later: " Thử lại sau." },
  en: { llm: "The AI assistant has used up its free quota.", database: "The assistant's database has reached its free quota.", _: "The AI assistant has reached its free quota.",
        retry: (w) => ` Try again in about ${w}.`, later: " Try again later." },
};
const RATE = {
  vi: { minute: (w) => `Bạn hỏi hơi nhanh. Gửi lại sau ${w}.`, day: () => "Bạn đã hỏi đủ số câu hôm nay. Mở lại lúc 00:00." },
  en: { minute: (w) => `You're asking a bit fast. Send again in ${w}.`, day: () => "You have asked all the questions allowed today. It reopens at 00:00." },
};

/** `extra` = { service, scope, retryAfter } of a ChatError. */
export function errorMessage(code, lang, extra = {}) {
  const l = MSG[lang] ? lang : "vi";
  if (code === "quota_exhausted") {
    const q = QUOTA[l];
    return (q[extra.service] ?? q._) + (extra.retryAfter ? q.retry(waitText(extra.retryAfter, l)) : q.later);
  }
  if (code === "rate_limited") {
    return extra.scope === "day" ? RATE[l].day() : RATE[l].minute(waitText(extra.retryAfter ?? 60, l));
  }
  return MSG[l][code] ?? MSG.vi.server;
}
