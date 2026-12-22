import { NextResponse } from "next/server";
import { AppError, ValidationError } from "./errors";

/** 결과를 JSON으로 돌려준다. 사용자에게 보여줄 오류는 메시지와 함께, 나머지는 그대로 던진다. */
export async function handle<T>(run: () => Promise<T>, status = 200) {
  try {
    return NextResponse.json((await run()) ?? { ok: true }, { status });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

/** JSON 본문을 읽어서 처리한다 */
export function handleJson<T>(request: Request, run: (body: Record<string, unknown>) => Promise<T>, status = 201) {
  return handle(async () => {
    const body: unknown = await request.json().catch(() => undefined);
    if (typeof body !== "object" || body === null) throw new ValidationError("잘못된 요청 형식입니다.");
    return run(body as Record<string, unknown>);
  }, status);
}
