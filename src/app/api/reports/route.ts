import { handleJson } from "@/lib/api";
import { addReport } from "@/lib/reports";
import { getViewer } from "@/lib/visitor";

export async function POST(request: Request) {
  return handleJson(request, async (body) => addReport(await getViewer(), body));
}
