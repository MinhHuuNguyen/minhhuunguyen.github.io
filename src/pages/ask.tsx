import { useEffect } from "react";
import { NextSeo } from "next-seo";
import { FullScreen } from "@minhhuunguyen/chat-ui";
import { track } from "@/lib/analytics";
import { SITE } from "@/lib/seo.mjs";
import { localizePath } from "@/lib/locale-routes.mjs";
import { withLocale } from "@/lib/with-locale";
import { useI18n } from "@/libs/i18n/I18nContext";

/** Màn chat toàn màn hình có lịch sử; không dùng header và footer của site (`bare`). */
export default function AskPage() {
  const { t, locale } = useI18n();
  useEffect(() => {
    track("chat_open", { location: "ask_page" });
  }, []);
  const canonical = `${SITE}${localizePath("/ask", locale)}`;
  return (
    <>
      <NextSeo title={t("chat.title")} description={t("chat.greeting")} canonical={canonical} openGraph={{ url: canonical, title: t("chat.title"), description: t("chat.greeting") }} />
      <FullScreen />
    </>
  );
}
AskPage.bare = true;
export const getStaticProps = withLocale("vi");
