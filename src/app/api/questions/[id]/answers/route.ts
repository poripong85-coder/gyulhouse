import { handleJson } from "@/lib/api";
import { addAnswer } from "@/lib/questions";
import { getViewer } from "@/lib/visitor";

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  return handleJson(request, async (body) => ({ answer: await addAnswer(await getViewer(), id, body) }));
}
