import type { Metadata, Viewport } from "next";
import { PlayerBar } from "@/components/player-bar";
import { PlayerProvider } from "@/components/player-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import "./globals.css";

const defaultTitle = `${site.name} — ${site.tagline}`;
const ogImage = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "MusicFast — AiM 음원 스트리밍 · 라이선스 스토어",
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: defaultTitle,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author }],
  creator: site.author,
  keywords: ["AiM", "AI 음원", "뮤직 스트리밍", "음원 라이선스", "MusicFast", "코인", "무제한 패스", "다운로드"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: defaultTitle,
    description: site.description,
    locale: site.locale,
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: site.description,
    images: [ogImage.url],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0c0b10",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="bg-ink text-paper antialiased">
        <PlayerProvider>
          <SiteHeader />
          <main className="mx-auto min-h-[60vh] w-full max-w-shell px-4 pb-16 pt-6 sm:px-6">{children}</main>
          <SiteFooter />
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  );
}
