import { loadDataset, toCsv } from "@/lib/dataset";

export const revalidate = 600;

export async function GET() {
  const d = await loadDataset();
  return new Response(toCsv(d), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="can-ai-read-it-snapshot.csv"`,
    },
  });
}
