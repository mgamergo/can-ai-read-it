import { loadDataset } from "@/lib/dataset";

export const revalidate = 600;

export async function GET() {
  const d = await loadDataset();
  return Response.json(
    { ...d, license: "CC BY 4.0", methodology: "/methodology", note: "Hidden Sites (removal requests) are left out." },
    { headers: { "Content-Disposition": `attachment; filename="can-ai-read-it-snapshot.json"` } },
  );
}
