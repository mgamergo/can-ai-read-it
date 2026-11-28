import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Logo } from "@/components/Logo";
import { LookupDialog } from "@/components/LookupBox";
import { MotionProvider, NavLinks, NavTabs } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { REPO_URL, SITE_URL } from "@/lib/format";
import { cn } from "@/lib/utils";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Can AI Read It?", template: "%s · Can AI Read It?" },
  description: "A public index of how readable websites are for AI agents, scored from 0 to 100, with each site's stated openness to AI crawlers shown separately.",
  openGraph: { siteName: "Can AI Read It?", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1017" },
  ],
};

// Sets the `.dark` class before paint: the saved choice, else the system setting. The dither
// tokens and shadcn both key off `.dark`.
const themeScript = `try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <ConvexClientProvider>
          <MotionProvider>
          <TooltipProvider>
            <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
              <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
                <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight whitespace-nowrap" aria-label="Can AI Read It? home">
                  <Logo size={26} />
                  <span>Can AI Read It?</span>
                </Link>
                <nav aria-label="Main" className="ml-auto flex items-center gap-1 text-sm">
                  <NavLinks />
                  <LookupDialog />
                  <ThemeToggle />
                </nav>
              </div>
              <nav aria-label="Pages" className="mx-auto max-w-6xl">
                <NavTabs />
              </nav>
            </header>
            <main>{children}</main>
            <footer className="mt-24 border-t">
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:px-6">
                <p className="max-w-md">
                  Can AI Read It? scores how readable websites are for AI agents. Openness to AI crawlers is reported separately and never changes a score.
                </p>
                <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
                  <Link className="hover:text-foreground" href="/leaderboard">
                    Leaderboard
                  </Link>
                  <Link className="hover:text-foreground" href="/findings">
                    Findings
                  </Link>
                  <Link className="hover:text-foreground" href="/methodology">
                    Methodology
                  </Link>
                  <a className="hover:text-foreground" href="/dataset/snapshot.csv">
                    Dataset (CSV)
                  </a>
                  <a className="hover:text-foreground" href="/dataset/snapshot.json">
                    Dataset (JSON)
                  </a>
                  <Link className="hover:text-foreground" href="/methodology#removal">
                    Request removal
                  </Link>
                  <a className="hover:text-foreground" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                </nav>
              </div>
            </footer>
          </TooltipProvider>
          </MotionProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
