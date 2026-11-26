import { loadDataset } from "@/lib/dataset";

export const dynamic = "force-dynamic";

export async function GET() {
  const d = await loadDataset();
  return Response.json(
    { ...d, methodology: "/methodology", note: "Hidden Sites (removal requests) are left out." },
    { headers: { "Cache-Control": "public, max-age=600", "Content-Disposition": `attachment; filename="can-ai-read-it-snapshot.json"` } },
  );
}
