import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Document } from "@/components/document";
import { PreferencesProvider } from "@/components/preferences";
import { InlineScript } from "@/components/inline-script";
import { Header } from "@/components/navigation";
import { PageTurn } from "@/components/page-turn";
import { Footer } from "@/components/footer";
import { languages, words } from "@/lib/language";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";
import "@/styles/manta.css";

// Latin comes first and small; the complete fonts load only when a page needs
// another alphabet. The cuts and both ranges come from scripts/subset-fonts.mjs.
const body = localFont({
  src: "../public/fonts/Manrope.latin.woff2",
  display: "swap",
  variable: "--font-body-latin",
  weight: "200 800",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0020-007E, U+00A0-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+20B5, U+2122, U+2190-2193, U+2212, U+2215",
    },
  ],
});
const bodyRest = localFont({
  src: "../public/fonts/Manrope.variable.woff2",
  display: "swap",
  variable: "--font-body-rest",
  weight: "200 800",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02D9, U+02DB, U+02DD-1FFF, U+2070-2073, U+2075-20AB, U+20AD-20B4, U+20B6-2121, U+2123-218F, U+2194-2211, U+2213-2214, U+2216-10FFFF",
    },
  ],
});
const display = localFont({
  src: "../public/fonts/Unbounded.latin.woff2",
  display: "swap",
  variable: "--font-display-latin",
  weight: "200 900",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0020-007E, U+00A0-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+20B5, U+2122, U+2190-2193, U+2212, U+2215",
    },
  ],
});
const displayRest = localFont({
  src: "../public/fonts/Unbounded.variable.woff2",
  display: "swap",
  variable: "--font-display-rest",
  weight: "200 900",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02D9, U+02DB, U+02DD-1FFF, U+2070-2073, U+2075-20AB, U+20AD-20B4, U+20B6-2121, U+2123-218F, U+2194-2211, U+2213-2214, U+2216-10FFFF",
    },
  ],
});
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "VolumeRail — Move value. Open markets.",
    template: "%s | VolumeRail",
  },
  description: "Pay-ins, payouts and settlement. Built around local markets.",
  applicationName: "VolumeRail",
  openGraph: {
    siteName: "VolumeRail",
    type: "website",
    locale: words.en.card,
    images: ["/opengraph-image.png"],
  },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090C0D",
  colorScheme: "dark light",
};
// Runs before the first paint, so a saved choice never flashes.
const early = `(()=>{const d=document.documentElement.dataset;d.js="";let p={};try{p=JSON.parse(localStorage.getItem("volumerail.preferences.v1")||"{}")}catch{}d.motion=p.motion==="reduced"||matchMedia("(prefers-reduced-motion: reduce)").matches?"reduced":"full";d.manta=p.manta===false?"off":"on"})()`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Document
      languages={languages}
      className={[body, bodyRest, display, displayRest]
        .map((face) => face.variable)
        .join(" ")}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={early} />
      </head>
      <body>
        <PreferencesProvider>
          <a className="skip-link" href="#main" lang="en">
            Skip to content
          </a>
          <Header />
          <PageTurn>
            <main id="main" tabIndex={-1}>
              {children}
            </main>
            <Footer />
          </PageTurn>
        </PreferencesProvider>
      </body>
    </Document>
  );
}
