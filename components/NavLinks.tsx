"use client";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { snappy } from "@/lib/motion";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/findings", label: "Findings" },
  { href: "/methodology", label: "Methodology" },
];

/** The header's page links. The current page wears a pill that slides to whichever page you open. */
export function NavLinks() {
  const path = usePathname();
  return (
    <div className="hidden items-center gap-0.5 md:flex">
      {LINKS.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn("relative rounded-md px-2.5 py-1.5 transition-colors", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-md bg-muted" transition={snappy} />}
            <span className="relative">{l.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** Phone tab bar under the header: the same three pages, always reachable. */
export function NavTabs() {
  const path = usePathname();
  return (
    <div className="flex gap-1 overflow-x-auto px-4 pb-2 text-sm [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
      {LINKS.map((l) => {
        const active = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn("relative shrink-0 rounded-full px-3 py-1 transition-colors", active ? "text-foreground" : "text-muted-foreground")}
          >
            {active && <motion.span layoutId="navtab-pill" className="absolute inset-0 rounded-full bg-muted" transition={snappy} />}
            <span className="relative">{l.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** Motion everywhere follows the visitor's reduced-motion setting: movement is dropped, fades stay. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
