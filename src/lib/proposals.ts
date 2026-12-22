import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { proposals, questions } from "@/db/schema";
import { PROPOSAL_KINDS } from "./categories";
import { LoginRequiredError, NotFoundError, ValidationError } from "./errors";
import { cleanName, LIMITS, newId, text } from "./input";
import { listQuestionsOf, requireVisibleQuestion } from "./questions";
import type { MyQuestion, ProposalKind, ReceivedProposal, SentProposal, Viewer } from "./types";

type Row = typeof proposals.$inferSelect;

function toReceived(row: Row): ReceivedProposal {
  return {
    id: row.id,
    builderName: row.builderName,
    kind: row.kind,
    plan: row.plan,
    offer: row.offer,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    // 이메일은 수락한 뒤에만 넘긴다
    contact: row.status === "accepted" ? row.contact : null,
  };
}

export async function addProposal(
  viewer: Viewer,
  questionId: string,
  input: { builderName?: unknown; kind?: unknown; plan?: unknown; offer?: unknown; contact?: unknown },
): Promise<{ id: string }> {
  if (!viewer.userId) throw new LoginRequiredError("제안하려면 로그인이 필요해요.");

  const builderName = cleanName(input.builderName);
  const plan = text(input.plan);
  const contact = text(input.contact);
  const offer = Number(input.offer ?? 0);

  if (!builderName) throw new ValidationError("이름이나 팀 이름을 적어 주세요.");
  if (!PROPOSAL_KINDS.some((kind) => kind.id === input.kind)) {
    throw new ValidationError("무엇으로 만들지 골라 주세요.");
  }
  if (plan.length < LIMITS.plan.min || plan.length > LIMITS.plan.max) {
    throw new ValidationError(
      `어떻게 쓰고 싶은지 ${LIMITS.plan.min}자 이상 ${LIMITS.plan.max}자 이하로 적어 주세요.`,
    );
  }
  if (!Number.isInteger(offer) || offer < 0 || offer > LIMITS.offerMax) {
    throw new ValidationError("사례비는 0원 이상 1억 원 이하의 숫자로 적어 주세요.");
  }
  if (contact.length > LIMITS.contact.max || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    throw new ValidationError("질문한 사람이 연락할 이메일을 적어 주세요.");
  }

  const question = await requireVisibleQuestion(questionId);
  if (question.userId === viewer.userId) throw new ValidationError("내 질문에는 제안할 수 없어요.");

  const id = newId("p");
  const db = await getDb();
  await db
    .insert(proposals)
    .values({ id, questionId, userId: viewer.userId, builderName, kind: input.kind as ProposalKind, plan, offer, contact });
  return { id };
}

/** 질문 작성자가 받은 제안에 답한다. 아직 답하지 않은 제안만 바꿀 수 있다. */
export async function decideProposal(viewer: Viewer, id: string, decision: unknown): Promise<ReceivedProposal> {
  if (!viewer.userId) throw new LoginRequiredError();
  if (decision !== "accepted" && decision !== "declined") {
    throw new ValidationError("수락할지 거절할지 골라 주세요.");
  }

  const db = await getDb();
  const [row] = await db
    .update(proposals)
    .set({ status: decision })
    .where(
      and(
        eq(proposals.id, id),
        eq(proposals.status, "pending"),
        isNull(proposals.hiddenAt),
        inArray(
          proposals.questionId,
          db.select({ id: questions.id }).from(questions).where(eq(questions.userId, viewer.userId)),
        ),
      ),
    )
    .returning();
  if (!row) throw new NotFoundError("이미 답했거나 취소된 제안이에요.");
  return toReceived(row);
}

/** 보낸 제안을 취소한다. 남긴 이메일도 함께 지워진다. */
export async function withdrawProposal(viewer: Viewer, id: string): Promise<void> {
  if (!viewer.userId) throw new LoginRequiredError();
  const db = await getDb();
  const deleted = await db
    .delete(proposals)
    .where(and(eq(proposals.id, id), eq(proposals.userId, viewer.userId)))
    .returning({ id: proposals.id });
  if (deleted.length === 0) throw new NotFoundError();
}

/** 내 질문과 질문마다 받은 제안 */
export async function listMyQuestions(userId: string): Promise<MyQuestion[]> {
  const mine = await listQuestionsOf(userId);
  if (mine.length === 0) return [];

  const db = await getDb();
  const rows = await db
    .select()
    .from(proposals)
    .where(
      and(
        inArray(
          proposals.questionId,
          mine.map((question) => question.id),
        ),
        isNull(proposals.hiddenAt),
      ),
    )
    .orderBy(desc(proposals.createdAt));

  return mine.map((question) => ({
    ...question,
    received: rows.filter((row) => row.questionId === question.id).map(toReceived),
  }));
}

export async function listSentProposals(userId: string): Promise<SentProposal[]> {
  const db = await getDb();
  const rows = await db
    .select({ proposal: proposals, question: { id: questions.id, title: questions.title } })
    .from(proposals)
    .innerJoin(questions, eq(questions.id, proposals.questionId))
    .where(eq(proposals.userId, userId))
    .orderBy(desc(proposals.createdAt));

  return rows.map(({ proposal, question }) => ({
    id: proposal.id,
    builderName: proposal.builderName,
    kind: proposal.kind,
    plan: proposal.plan,
    offer: proposal.offer,
    status: proposal.status,
    createdAt: proposal.createdAt.toISOString(),
    question,
  }));
}

/** 아직 답하지 않은 받은 제안 수. 상단 메뉴에 보여준다. */
export async function countPendingReceived(userId: string): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(proposals)
    .innerJoin(questions, eq(questions.id, proposals.questionId))
    .where(and(eq(questions.userId, userId), eq(proposals.status, "pending"), isNull(proposals.hiddenAt)));
  return row.count;
}
