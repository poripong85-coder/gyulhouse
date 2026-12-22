import { handleJson } from "@/lib/api";
import { addProposal } from "@/lib/proposals";
import { getViewer } from "@/lib/visitor";

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  return handleJson(request, async (body) => ({ proposal: await addProposal(await getViewer(), id, body) }));
}
