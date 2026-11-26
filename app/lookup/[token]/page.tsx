import type { Metadata } from "next";
import { LookupResult } from "./LookupResult";

export const metadata: Metadata = {
  title: "Lookup result",
  // Private Lookups are only reachable by their link: keep every result page out of search engines.
  robots: { index: false, follow: false },
};

export default async function LookupPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <LookupResult token={token} />;
}
