import { NextResponse } from "next/server";
import { handleJson } from "@/lib/api";
import { getCategory, getSort } from "@/lib/categories";
import { createQuestion, listQuestions } from "@/lib/questions";
import { getViewer } from "@/lib/visitor";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return NextResponse.json(
    await listQuestions({
      category: getCategory(params.get("category") ?? undefined)?.id,
      query: params.get("q") ?? undefined,
      sort: getSort(params.get("sort") ?? undefined),
      viewer: await getViewer(),
    }),
  );
}

export async function POST(request: Request) {
  return handleJson(request, async (body) => ({ question: await createQuestion(await getViewer(), body) }));
}
