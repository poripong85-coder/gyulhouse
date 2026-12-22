import { handle } from "@/lib/api";
import { deleteAnswer } from "@/lib/questions";
import { getViewer } from "@/lib/visitor";

interface Context {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, { params }: Context) {
  return handle(async () => deleteAnswer(await getViewer(), (await params).id));
}
