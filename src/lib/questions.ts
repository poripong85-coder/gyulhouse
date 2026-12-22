import { and, asc, desc, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { answers, likes, proposals, questions } from "@/db/schema";
import { isCategoryId } from "./categories";
import { LoginRequiredError, NotFoundError, ValidationError } from "./errors";
import { cleanName, LIMITS, newId, text } from "./input";
import type { CategoryId, QuestionDetail, QuestionView, SortId, Viewer } from "./types";

/*
 * 질문마다 세는 값들. drizzle은 테이블이 하나인 select에서 열 이름의 테이블을 생략하므로,
 * 서브쿼리 안에서 바깥 질문을 가리킬 때는 "questions"."id"를 직접 적는다.
 */
const likeCount = sql<number>`("questions"."base_likes" + (select count(*) from likes l where l.question_id = "questions"."id"))::int`;
const answerCount = sql<number>`(select count(*) from answers a where a.question_id = "questions"."id" and a.hidden_at is null)::int`;
/** 거절했거나 숨긴 제안은 공개 화면에 나오지 않으므로 세지 않는다 */
const proposalCount = sql<number>`(select count(*) from proposals p where p.question_id = "questions"."id" and p.hidden_at is null and p.status <> 'declined')::int`;

function likedBy(viewer: Viewer): SQL<boolean> {
  return sql<boolean>`exists(select 1 from likes l where l.question_id = "questions"."id" and (l.visitor_id = ${viewer.visitorId ?? null}::text or l.user_id = ${viewer.userId ?? null}::text))`;
}

function viewColumns(viewer: Viewer) {
  return {
    id: questions.id,
    title: questions.title,
    body: questions.body,
    category: questions.category,
    authorName: questions.authorName,
    createdAt: questions.createdAt,
    likeCount,
    likedByMe: likedBy(viewer),
    answerCount,
    proposalCount,
  };
}

/** 화면으로 내보내도 되는 값만 골라 담는다 */
export function toQuestionView(row: Omit<QuestionView, "createdAt"> & { createdAt: Date }): QuestionView {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    authorName: row.authorName,
    createdAt: row.createdAt.toISOString(),
    likeCount: row.likeCount,
    likedByMe: row.likedByMe,
    answerCount: row.answerCount,
    proposalCount: row.proposalCount,
  };
}

const visible = isNull(questions.hiddenAt);

// ── 조회 ────────────────────────────────────────────────

export async function listQuestions(options: {
  category?: CategoryId;
  query?: string;
  sort?: SortId;
  limit?: number;
  viewer?: Viewer;
}): Promise<{ questions: QuestionView[]; total: number }> {
  const db = await getDb();
  const query = text(options.query).slice(0, 100);
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;

  const where = and(
    visible,
    options.category ? eq(questions.category, options.category) : undefined,
    options.sort === "open" ? eq(answerCount, 0) : undefined,
    query ? sql`(${questions.title} || ' ' || ${questions.body}) ilike ${pattern}` : undefined,
  );
  const order =
    options.sort === "new" ? [desc(questions.createdAt)] : [desc(likeCount), desc(questions.createdAt)];

  const [rows, total] = await Promise.all([
    db
      .select(viewColumns(options.viewer ?? {}))
      .from(questions)
      .where(where)
      .orderBy(...order, asc(questions.id))
      .limit(options.limit ?? 100),
    db.$count(questions, where),
  ]);
  return { questions: rows.map(toQuestionView), total };
}

export async function getQuestionTitle(id: string): Promise<string | undefined> {
  const db = await getDb();
  const [row] = await db
    .select({ title: questions.title })
    .from(questions)
    .where(and(eq(questions.id, id), visible));
  return row?.title;
}

export async function getQuestion(id: string, viewer: Viewer = {}): Promise<QuestionDetail | undefined> {
  const db = await getDb();
  const [question] = await db
    .select({ ...viewColumns(viewer), userId: questions.userId })
    .from(questions)
    .where(and(eq(questions.id, id), visible));
  if (!question) return undefined;

  const [answerRows, proposalRows] = await Promise.all([
    db
      .select()
      .from(answers)
      .where(and(eq(answers.questionId, id), isNull(answers.hiddenAt)))
      .orderBy(asc(answers.createdAt)),
    db
      .select()
      .from(proposals)
      .where(and(eq(proposals.questionId, id), isNull(proposals.hiddenAt), sql`${proposals.status} <> 'declined'`))
      .orderBy(desc(proposals.createdAt)),
  ]);

  return {
    ...toQuestionView(question),
    mine: isMe(viewer, question),
    answers: answerRows.map((answer) => ({
      id: answer.id,
      authorName: answer.authorName,
      body: answer.body,
      createdAt: answer.createdAt.toISOString(),
      mine: isMe(viewer, answer),
    })),
    proposals: proposalRows.map((proposal) => ({
      id: proposal.id,
      builderName: proposal.builderName,
      kind: proposal.kind,
      plan: proposal.plan,
      offer: proposal.offer,
      status: proposal.status,
      createdAt: proposal.createdAt.toISOString(),
      mine: isMe(viewer, proposal),
    })),
  };
}

function isMe(viewer: Viewer, row: { userId: string | null; visitorId?: string }): boolean {
  if (viewer.userId && row.userId === viewer.userId) return true;
  return Boolean(viewer.visitorId && row.visitorId === viewer.visitorId);
}

/** 내가 올린 질문. 숨김 처리된 것도 본인에게는 보인다. */
export async function listQuestionsOf(userId: string): Promise<(QuestionView & { hidden: boolean })[]> {
  const db = await getDb();
  const rows = await db
    .select({ ...viewColumns({ userId }), hiddenAt: questions.hiddenAt })
    .from(questions)
    .where(eq(questions.userId, userId))
    .orderBy(desc(questions.createdAt));
  return rows.map((row) => ({ ...toQuestionView(row), hidden: row.hiddenAt !== null }));
}

/** 아이디어 찾기 화면용: 많이 궁금해하는 질문 요약 */
export async function getInsights() {
  const db = await getDb();
  const top = (condition: SQL) =>
    db
      .select(viewColumns({}))
      .from(questions)
      .where(and(visible, condition))
      .orderBy(desc(likeCount), desc(questions.createdAt))
      .limit(5);

  const [untapped, unanswered, categories] = await Promise.all([
    top(eq(proposalCount, 0)),
    top(eq(answerCount, 0)),
    db
      .select({
        category: questions.category,
        questions: sql<number>`count(*)::int`,
        likes: sql<number>`sum(${likeCount})::int`,
        answers: sql<number>`sum(${answerCount})::int`,
        proposals: sql<number>`sum(${proposalCount})::int`,
      })
      .from(questions)
      .where(visible)
      .groupBy(questions.category),
  ]);

  const total = (key: "questions" | "likes" | "answers" | "proposals") =>
    categories.reduce((sum, entry) => sum + entry[key], 0);

  return {
    totals: {
      questions: total("questions"),
      likes: total("likes"),
      answers: total("answers"),
      proposals: total("proposals"),
    },
    /** 궁금한 사람은 많은데 아직 제안이 없는 질문 */
    untapped: untapped.map(toQuestionView),
    /** 답이 없는데 궁금한 사람이 많은 질문 */
    unanswered: unanswered.map(toQuestionView),
    categories: categories.sort((a, b) => b.likes - a.likes),
  };
}

// ── 쓰기 ────────────────────────────────────────────────

/** 공개된 질문인지 확인하고 주인을 돌려준다 */
export async function requireVisibleQuestion(id: string): Promise<{ id: string; userId: string }> {
  const db = await getDb();
  const [question] = await db
    .select({ id: questions.id, userId: questions.userId })
    .from(questions)
    .where(and(eq(questions.id, id), visible));
  if (!question) throw new NotFoundError();
  return question;
}

export async function createQuestion(
  viewer: Viewer,
  input: { title?: unknown; body?: unknown; category?: unknown; authorName?: unknown },
): Promise<{ id: string }> {
  if (!viewer.userId) throw new LoginRequiredError("질문을 올리려면 로그인이 필요해요.");

  const title = text(input.title);
  const body = text(input.body);
  if (title.length < LIMITS.title.min || title.length > LIMITS.title.max) {
    throw new ValidationError(`질문은 ${LIMITS.title.min}자 이상 ${LIMITS.title.max}자 이하로 적어 주세요.`);
  }
  if (body.length > LIMITS.body.max) {
    throw new ValidationError(`설명은 ${LIMITS.body.max}자 이내로 적어 주세요.`);
  }
  if (!isCategoryId(input.category)) throw new ValidationError("카테고리를 골라 주세요.");

  const id = newId("q");
  const authorName = cleanName(input.authorName) || "익명";
  const db = await getDb();
  await db.insert(questions).values({ id, userId: viewer.userId, title, body, category: input.category, authorName });
  return { id };
}

/** 내 질문을 지운다. 달린 답변·제안·궁금해요도 함께 지워진다. */
export async function deleteQuestion(viewer: Viewer, id: string): Promise<void> {
  if (!viewer.userId) throw new LoginRequiredError();
  const db = await getDb();
  const deleted = await db
    .delete(questions)
    .where(and(eq(questions.id, id), eq(questions.userId, viewer.userId)))
    .returning({ id: questions.id });
  if (deleted.length === 0) throw new NotFoundError();
}

/** 궁금해요 토글. 방문자당 한 번만 세고, 로그인했다면 다른 기기에서 누른 것도 같은 사람으로 본다. */
export async function toggleLike(viewer: Viewer, questionId: string) {
  const { visitorId, userId } = viewer;
  if (!visitorId) throw new ValidationError("쿠키를 허용해야 궁금해요를 누를 수 있어요.");
  await requireVisibleQuestion(questionId);

  const db = await getDb();
  const removed = await db
    .delete(likes)
    .where(
      and(
        eq(likes.questionId, questionId),
        or(eq(likes.visitorId, visitorId), userId ? eq(likes.userId, userId) : undefined),
      ),
    )
    .returning({ id: likes.questionId });
  if (removed.length === 0) {
    await db.insert(likes).values({ questionId, visitorId, userId }).onConflictDoNothing();
  }

  const [row] = await db
    .select({ likeCount, likedByMe: likedBy(viewer) })
    .from(questions)
    .where(eq(questions.id, questionId));
  if (!row) throw new NotFoundError();
  return row;
}

export async function addAnswer(
  viewer: Viewer,
  questionId: string,
  input: { authorName?: unknown; body?: unknown },
): Promise<{ id: string }> {
  if (!viewer.visitorId) throw new ValidationError("쿠키를 허용해야 답변을 남길 수 있어요.");

  const body = text(input.body);
  if (body.length < LIMITS.answer.min || body.length > LIMITS.answer.max) {
    throw new ValidationError(`답변은 ${LIMITS.answer.min}자 이상 ${LIMITS.answer.max}자 이하로 적어 주세요.`);
  }
  const authorName = cleanName(input.authorName) || "익명";
  await requireVisibleQuestion(questionId);

  const id = newId("a");
  const db = await getDb();
  await db
    .insert(answers)
    .values({ id, questionId, visitorId: viewer.visitorId, userId: viewer.userId, authorName, body });
  return { id };
}

export async function deleteAnswer(viewer: Viewer, id: string): Promise<void> {
  const mine = or(
    viewer.visitorId ? eq(answers.visitorId, viewer.visitorId) : undefined,
    viewer.userId ? eq(answers.userId, viewer.userId) : undefined,
  );
  // 조건이 비면 모두의 글이 대상이 되므로 먼저 막는다
  if (!mine) throw new NotFoundError();

  const db = await getDb();
  const deleted = await db
    .delete(answers)
    .where(and(eq(answers.id, id), mine))
    .returning({ id: answers.id });
  if (deleted.length === 0) throw new NotFoundError();
}
