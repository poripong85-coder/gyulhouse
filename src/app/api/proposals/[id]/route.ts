import { handle, handleJson } from "@/lib/api";
import { decideProposal, withdrawProposal } from "@/lib/proposals";
import { getViewer } from "@/lib/visitor";

interface Context {
  params: Promise<{ id: string }>;
}

/** 질문 작성자가 수락하거나 거절한다 */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return handleJson(
    request,
    async (body) => ({ proposal: await decideProposal(await getViewer(), id, body.status) }),
    200,
  );
}

/** 제안한 사람이 취소한다 */
export async function DELETE(_request: Request, { params }: Context) {
  return handle(async () => withdrawProposal(await getViewer(), (await params).id));
}
