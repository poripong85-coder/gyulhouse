import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { CategoryId, ProposalKind, ProposalStatus, ReportReason } from "@/lib/types";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
/** 운영자가 신고를 보고 숨긴 시각. 비어 있으면 공개 */
const hiddenAt = () => timestamp("hidden_at", { withTimezone: true });

/** 회원. 카카오에서는 회원번호만 받고 이름·이메일은 받지 않는다. */
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    provider: text("provider").$type<"kakao" | "dev">().notNull(),
    providerId: text("provider_id").notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("users_provider_idx").on(table.provider, table.providerId)],
);

/** 로그인 세션. 쿠키에 든 토큰은 저장하지 않고 해시만 둔다. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const questions = pgTable(
  "questions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    category: text("category").$type<CategoryId>().notNull(),
    authorName: text("author_name").notNull(),
    /** 예시 데이터용 기본 궁금해요 수. 실제 질문은 항상 0 */
    baseLikes: integer("base_likes").notNull().default(0),
    hiddenAt: hiddenAt(),
    createdAt: createdAt(),
  },
  (table) => [index("questions_user_idx").on(table.userId), index("questions_created_idx").on(table.createdAt)],
);

/** 나도 궁금해요. 로그인 없이 누를 수 있어서 방문자 id로 세고, 로그인했다면 회원도 남긴다. */
export const likes = pgTable(
  "likes",
  {
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.questionId, table.visitorId] }), index("likes_user_idx").on(table.userId)],
);

/** 답변. 로그인 없이 쓸 수 있어서 방문자 id로 쓴 사람을 가린다. */
export const answers = pgTable(
  "answers",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    hiddenAt: hiddenAt(),
    createdAt: createdAt(),
  },
  (table) => [index("answers_question_idx").on(table.questionId)],
);

export const proposals = pgTable(
  "proposals",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    builderName: text("builder_name").notNull(),
    kind: text("kind").$type<ProposalKind>().notNull(),
    plan: text("plan").notNull(),
    /** 사례비(원). 0이면 사례비 없이 출처를 밝히고 쓰겠다는 뜻 */
    offer: integer("offer").notNull(),
    /** 질문 작성자가 수락한 뒤에만 작성자에게 보인다 */
    contact: text("contact").notNull(),
    status: text("status").$type<ProposalStatus>().notNull().default("pending"),
    hiddenAt: hiddenAt(),
    createdAt: createdAt(),
  },
  (table) => [index("proposals_question_idx").on(table.questionId), index("proposals_user_idx").on(table.userId)],
);

/** 신고. 질문·답변·제안 중 정확히 하나를 가리키고, 글이 지워지면 신고도 함께 지워진다. */
export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id").references(() => questions.id, { onDelete: "cascade" }),
    answerId: text("answer_id").references(() => answers.id, { onDelete: "cascade" }),
    proposalId: text("proposal_id").references(() => proposals.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    reason: text("reason").$type<ReportReason>().notNull(),
    /** 운영자가 처리한 시각. 비어 있으면 아직 볼 신고 */
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    check("reports_one_target", sql`num_nonnulls(${table.questionId}, ${table.answerId}, ${table.proposalId}) = 1`),
    uniqueIndex("reports_question_idx").on(table.questionId, table.visitorId),
    uniqueIndex("reports_answer_idx").on(table.answerId, table.visitorId),
    uniqueIndex("reports_proposal_idx").on(table.proposalId, table.visitorId),
  ],
);

/** 초대 링크로 처음 들어온 방문자. 한 사람은 한 번만 센다. */
export const referrals = pgTable(
  "referrals",
  {
    visitorId: text("visitor_id").primaryKey(),
    code: text("code").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("referrals_code_idx").on(table.code)],
);
