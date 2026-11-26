import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-6xl justify-items-start gap-4 px-4 py-24 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Nothing to read here</h1>
      <p className="text-muted-foreground">This Site isn&rsquo;t on the leaderboard yet. Use &ldquo;Check a site&rdquo; at the top to add it.</p>
      <Link href="/leaderboard" className={buttonVariants()}>
        Back to the leaderboard
      </Link>
    </div>
  );
}
