import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import CookieConsent from "./cookie-consent";
import MetaPixel from "./meta-pixel";
import { homeLanguages } from "./home-localized";
import InnerClient from "./prisma/inner-client";
import prismaStyles from "./prisma/prisma.css?inline";
import globalStyles from "./globals.css?inline";

const assetBasePath = process.env.NEXT_PUBLIC_ARUBA_BASE_PATH ?? "";
const isArubaPreview = assetBasePath.length > 0;
const siteUrl = "https://www.kreluna.it";
const siteTitle = "Kreluna | Software, automazione e progetti digitali";
const siteDescription =
  "Kreluna trasforma processi e idee in software, automazioni e progetti digitali concreti, con controllo umano e obiettivi chiari.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  applicationName: "Kreluna",
  creator: "Kreluna",
  publisher: "Kreluna",
  category: "technology",
  alternates: {
    canonical: `${siteUrl}/`,
    languages: homeLanguages,
  },
  robots: isArubaPreview
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
  icons: {
    icon: [
      { url: `${assetBasePath}/favicon.svg?v=c4f455`, type: "image/svg+xml" },
      { url: `${assetBasePath}/favicon-32.png?v=c4f455`, type: "image/png", sizes: "32x32" },
      { url: `${assetBasePath}/favicon-48.png?v=c4f455`, type: "image/png", sizes: "48x48" },
      { url: `${assetBasePath}/favicon-192.png?v=c4f455`, type: "image/png", sizes: "192x192" },
    ],
    shortcut: `${assetBasePath}/favicon-48.png?v=c4f455`,
    apple: [{ url: `${assetBasePath}/apple-touch-icon.png?v=c4f455`, type: "image/png", sizes: "180x180" }],
  },
  manifest: `${assetBasePath}/site.webmanifest`,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName: "Kreluna",
    locale: "it_IT",
    type: "website",
    url: `${siteUrl}/`,
    images: [
      {
        url: `${assetBasePath}/og-kreluna.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: siteTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [`${assetBasePath}/og-kreluna.jpg`],
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0a0a10",
};

function documentLanguage(pathname: string): string {
  if (/^\/en(?:\/|$)/.test(pathname)) return "en-GB";
  if (/^\/fr(?:\/|$)/.test(pathname)) return "fr-FR";
  if (/^\/es(?:\/|$)/.test(pathname)) return "es-ES";
  if (/^\/de(?:\/|$)/.test(pathname)) return "de-DE";
  return "it-IT";
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-kreluna-pathname") ?? "/";
  const isFront = /^\/(?:en|fr|de|es)?\/?$/.test(pathname);
  const isCatalogue = /^\/(?:progetti|(?:en|fr|es|de)\/projects)\/?$/.test(pathname);
  const privateCityBeam = /\/citybeam\/(pratica|gestione)(?:\/|$)/.test(pathname);

  return (
    <html lang={documentLanguage(pathname)} suppressHydrationWarning>
      <head>
        <link rel="preload" href={`${assetBasePath}/fonts/inter-latin.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={`${assetBasePath}/fonts/space-grotesk-latin.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={`${assetBasePath}/fonts/newsreader-500-italic.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        <style id="kreluna-global-styles" dangerouslySetInnerHTML={{ __html: globalStyles }} />
        {!isFront && <link rel="stylesheet" href="/prisma/inner-v1.css"/>}
        {isFront && <script dangerouslySetInnerHTML={{__html:`
          try {
            if (!localStorage.getItem('kreluna-cookie-choice')) document.documentElement.dataset.prConsent='pending';
          } catch {}
          if (!location.hash && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            document.documentElement.dataset.prInit='';
            setTimeout(() => delete document.documentElement.dataset.prInit, 1600);
          }
        `}} />}
        {(isFront||isCatalogue) && <style id="prisma-styles" dangerouslySetInnerHTML={{ __html: prismaStyles }} />}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="stylesheet" href="/prisma/chapters.css"/>
      </head>
      <body>
        {children}
        <InnerClient/>
        {/* Cloudflare's official module beacon is deferred by the browser. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        {!privateCityBeam && <script
          type="module"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token":"563650c804544d489377014a00cc36f7"}'
        />}
        {!privateCityBeam && <MetaPixel />}
        <CookieConsent initialLanguage={documentLanguage(pathname).slice(0, 2)} />
      </body>
    </html>
  );
}
