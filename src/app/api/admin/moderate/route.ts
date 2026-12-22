import { handleJson } from "@/lib/api";
import { getUserId, isAdmin } from "@/lib/auth";
import { NotFoundError } from "@/lib/errors";
import { moderate } from "@/lib/reports";

export async function POST(request: Request) {
  return handleJson(
    request,
    async (body) => {
      if (!isAdmin(await getUserId())) throw new NotFoundError();
      return moderate(body);
    },
    200,
  );
}
