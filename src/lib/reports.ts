import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { answers, proposals, questions, reports } from "@/db/schema";
import { REPORT_REASONS } from "./categories";
import { NotFoundError, ValidationError } from "./errors";
import { newId } from "./input";
import type { ReportReason, ReportTarget, Viewer } from "./types";

const TARGETS = {
  question: { table: questions, column: reports.questionId, key: "questionId" },
  answer: { table: answers, column: reports.answerId, key: "answerId" },
  proposal: { table: proposals, column: reports.proposalId, key: "proposalId" },
} as const;

function parseTarget(type: unknown, id: unknown): { type: ReportTarget; id: string } {
  if (typeof type !== "string" || !Object.hasOwn(TARGETS, type) || typeof id !== "string") {
    throw new ValidationError("잘못된 요청 형식입니다.");
  }
  return { type: type as ReportTarget, id };
}

/** 신고한다. 같은 사람이 같은 글을 여러 번 신고해도 한 번만 남는다. */
export async function addReport(
  viewer: Viewer,
  input: { targetType?: unknown; targetId?: unknown; reason?: unknown },
): Promise<void> {
  if (!viewer.visitorId) throw new ValidationError("쿠키를 허용해야 신고할 수 있어요.");
  const { type, id } = parseTarget(input.targetType, input.targetId);
  if (!REPORT_REASONS.some((reason) => reason.id === input.reason)) {
    throw new ValidationError("신고 이유를 골라 주세요.");
  }

  const db = await getDb();
  const { table, key } = TARGETS[type];
  const [target] = await db
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.id, id), isNull(table.hiddenAt)));
  if (!target) throw new NotFoundError();

  await db
    .insert(reports)
    .values({ id: newId("r"), [key]: id, visitorId: viewer.visitorId, reason: input.reason as ReportReason })
    .onConflictDoNothing();
}

export interface ModerationItem {
  type: ReportTarget;
  id: string;
  questionId: string;
  authorName: string;
  text: string;
  reasons: ReportReason[];
}

async function loadItem(type: ReportTarget, id: string): Promise<Omit<ModerationItem, "reasons"> | undefined> {
  const db = await getDb();
  if (type === "question") {
    const [row] = await db.select().from(questions).where(eq(questions.id, id));
    return row && { type, id, questionId: id, authorName: row.authorName, text: [row.title, row.body].join("\n").trim() };
  }
  if (type === "answer") {
    const [row] = await db.select().from(answers).where(eq(answers.id, id));
    return row && { type, id, questionId: row.questionId, authorName: row.authorName, text: row.body };
  }
  const [row] = await db.select().from(proposals).where(eq(proposals.id, id));
  return row && { type, id, questionId: row.questionId, authorName: row.builderName, text: row.plan };
}

/** 운영자 화면: 아직 처리하지 않은 신고를 글마다 묶어서 */
export async function listOpenReports(): Promise<ModerationItem[]> {
  const db = await getDb();
  const rows = await db.select().from(reports).where(isNull(reports.resolvedAt)).orderBy(desc(reports.createdAt)).limit(200);

  const grouped = new Map<string, { type: ReportTarget; id: string; reasons: ReportReason[] }>();
  for (const row of rows) {
    const type: ReportTarget = row.questionId ? "question" : row.answerId ? "answer" : "proposal";
    const id = (row.questionId ?? row.answerId ?? row.proposalId)!;
    const entry = grouped.get(`${type}:${id}`) ?? { type, id, reasons: [] };
    entry.reasons.push(row.reason);
    grouped.set(`${type}:${id}`, entry);
  }

  const items = await Promise.all(
    [...grouped.values()].map(async ({ type, id, reasons }) => {
      const item = await loadItem(type, id);
      return item && { ...item, reasons };
    }),
  );
  return items.filter((item) => item !== undefined).sort((a, b) => b.reasons.length - a.reasons.length);
}

/** 운영자 화면: 숨긴 글. 잘못 숨겼을 때 되돌릴 수 있게 보여준다. */
export async function listHidden(): Promise<ModerationItem[]> {
  const db = await getDb();
  const found = await Promise.all(
    (Object.keys(TARGETS) as ReportTarget[]).map(async (type) => {
      const { table } = TARGETS[type];
      const rows = await db
        .select({ id: table.id })
        .from(table)
        .where(isNotNull(table.hiddenAt))
        .orderBy(desc(table.hiddenAt))
        .limit(50);
      return Promise.all(rows.map((row) => loadItem(type, row.id)));
    }),
  );
  return found
    .flat()
    .filter((item) => item !== undefined)
    .map((item) => ({ ...item, reasons: [] }));
}

/** 신고 처리. 운영자인지는 부르는 쪽에서 확인한다. */
export async function moderate(input: { targetType?: unknown; targetId?: unknown; action?: unknown }): Promise<void> {
  const { type, id } = parseTarget(input.targetType, input.targetId);
  const { action } = input;
  if (action !== "hide" && action !== "dismiss" && action !== "restore") {
    throw new ValidationError("잘못된 요청 형식입니다.");
  }

  const { table, column } = TARGETS[type];
  const db = await getDb();
  await db.transaction(async (tx) => {
    if (action !== "dismiss") {
      await tx
        .update(table)
        .set({ hiddenAt: action === "hide" ? new Date() : null })
        .where(eq(table.id, id));
    }
    await tx
      .update(reports)
      .set({ resolvedAt: new Date() })
      .where(and(eq(column, id), isNull(reports.resolvedAt)));
  });
}
