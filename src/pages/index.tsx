import type { NextPage } from "next";
import { DefaultSeo } from "next-seo";
import { SEO } from "@/configs/seo.config";
import { HomePage } from "@/features/home/HomePage";
import { getHomeProps } from "@/features/home/getHomeProps";
import type { HomeProps } from "@/features/home/types";
import JsonLd from "@/components/seo/JsonLd";
import { personLd } from "@/lib/seo-extra.mjs";
import type { SiteConfig } from "@/@types/site";
import siteData from "@/utils/data/site.json";
import { withLocale } from "@/lib/with-locale";
/** Person JSON-LD is built at build time so seo.mjs and site.json stay out of the home page bundle. */
type Props = HomeProps & { personLd: Record<string, unknown> };
export const getStaticProps = withLocale<Props>("vi", async () => ({
  props: { ...getHomeProps(), personLd: personLd(siteData as SiteConfig) },
}));
const Home: NextPage<Props> = ({ personLd: person, ...props }) => (
  <>
    <DefaultSeo {...SEO} title="Nguyễn Hữu Minh" openGraph={{ ...SEO.openGraph, images: [{ url: "https://minhhuunguyen.github.io/img/og-default.jpg", width: 1200, height: 630 }] }} />
    <JsonLd data={[person]} />
    <HomePage {...props} />
  </>
);
export default Home;
