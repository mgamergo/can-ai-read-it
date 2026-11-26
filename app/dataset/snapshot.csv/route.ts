import { loadDataset, toCsv } from "@/lib/dataset";

export const dynamic = "force-dynamic";

export async function GET() {
  const d = await loadDataset();
  return new Response(toCsv(d), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=600",
      "Content-Disposition": `attachment; filename="can-ai-read-it-snapshot.csv"`,
    },
  });
}
