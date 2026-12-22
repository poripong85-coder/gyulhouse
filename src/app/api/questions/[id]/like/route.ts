import { handle } from "@/lib/api";
import { toggleLike } from "@/lib/questions";
import { getViewer } from "@/lib/visitor";

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, { params }: Context) {
  return handle(async () => toggleLike(await getViewer(), (await params).id));
}
