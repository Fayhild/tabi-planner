import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Sans_JP } from "next/font/google";
import { ThemeSync } from "@/components/layout/ThemeSync";
import { LocaleSync } from "@/components/layout/LocaleSync";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "旅プランナー | Japan Travel Planner",
  description: "Plan and organize your Japan adventures",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
};

const COLOR_SCHEME_INIT_SCRIPT = `(function(){try{var v=localStorage.getItem("tabi-color-scheme");if(v==="light"||v==="dark"){var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=v;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansJP.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#334155] dark:bg-[#121721] dark:text-[#F3EFE6]"
      >
        <script
          dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }}
        />
        <ThemeSync />
        <LocaleSync />
        {children}
      </body>
    </html>
  );
}