import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SITE_URL } from "@/lib/format";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", weight: ["500", "700", "800"], display: "swap" });
const body = Atkinson_Hyperlegible({ subsets: ["latin"], variable: "--font-atkinson", weight: ["400", "700"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Can AI Read It?", template: "%s · Can AI Read It?" },
  description: "A public index of how readable websites are for AI agents, scored from 0 to 100, with each site's stated openness to AI crawlers shown separately.",
  openGraph: { siteName: "Can AI Read It?", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6ff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1030" },
  ],
};

// Applies a saved theme before paint so there is no flash.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ConvexClientProvider>
          <header className="wrap top">
            <Link href="/" className="brand" aria-label="Can AI Read It? home">
              <Logo size={34} />
              <span>Can AI Read It?</span>
            </Link>
            <nav aria-label="Main">
              <Link href="/#leaderboard" className="hide-sm">
                Leaderboard
              </Link>
              <Link href="/#findings" className="hide-sm">
                Findings
              </Link>
              <Link href="/methodology">Methodology</Link>
              <ThemeToggle />
            </nav>
          </header>
          <main>{children}</main>
          <footer className="wrap foot">
            <div className="cols">
              <p>
                Can AI Read It? scores how readable websites are for AI agents.
                <br />
                Openness to AI crawlers is reported separately and never changes a score.
              </p>
              <nav aria-label="Footer">
                <Link href="/methodology">Methodology</Link>
                <a href="/dataset/snapshot.csv">Dataset (CSV)</a>
                <a href="/dataset/snapshot.json">Dataset (JSON)</a>
                <Link href="/methodology#removal">Request removal</Link>
              </nav>
            </div>
          </footer>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
