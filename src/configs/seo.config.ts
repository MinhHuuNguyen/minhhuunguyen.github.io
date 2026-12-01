import { DefaultSeoProps } from "next-seo";

const SEO: DefaultSeoProps = {
  title: "MinhHuuNguyen",
  description: "MinhHuuNguyen",
  titleTemplate: "%s | MinhHuuNguyen",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "https://minhhuunguyen.github.io",
    siteName: "MinhHuuNguyen",
    images: [{ url: "https://minhhuunguyen.github.io/img/og-default.jpg", width: 1200, height: 630, alt: "MinhHuuNguyen" }],
  },
  twitter: {
    cardType: "summary_large_image",
  },
};

export { SEO };
