import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/db";
import { answers, sessions } from "@/db/schema";
import { AppError, LoginRequiredError, NotFoundError, ValidationError } from "./errors";
import { addProposal, countPendingReceived, decideProposal, listMyQuestions, listSentProposals, withdrawProposal } from "./proposals";
import { addAnswer, createQuestion, deleteAnswer, deleteQuestion, getInsights, getQuestion, listQuestions, toggleLike } from "./questions";
import { countReferrals, recordReferral, referralCodeOf } from "./referrals";
import { addReport, listHidden, listOpenReports, moderate } from "./reports";
import { createSession, deleteSession, findOrCreateUser, findSessionUser } from "./sessions";
import type { Viewer } from "./types";

const EMAIL = "maker-secret@example.com";
const PROPOSAL = { builderName: "만드는 사람", kind: "content", plan: "이 질문으로 짧은 영상을 만들고 싶어요.", offer: 10000, contact: EMAIL };

async function member(): Promise<Required<Viewer>> {
  return { visitorId: randomUUID(), userId: await findOrCreateUser("dev", randomUUID()) };
}
const guest = (): Viewer => ({ visitorId: randomUUID() });
const ask = (viewer: Viewer, title = "동네 세탁소는 왜 전화로만 예약받을까?") =>
  createQuestion(viewer, { title, body: "", category: "life" });

let author: Required<Viewer>;
let maker: Required<Viewer>;
beforeAll(async () => {
  author = await member();
  maker = await member();
});

describe("질문", () => {
  it("로그인해야 올릴 수 있고, 내용을 검사한다", async () => {
    await expect(ask(guest())).rejects.toThrow(LoginRequiredError);
    await expect(ask(author, "짧아요")).rejects.toThrow(ValidationError);
    await expect(createQuestion(author, { title: "충분히 긴 질문입니다", category: "없는것" })).rejects.toThrow(ValidationError);
  });

  it("화면으로 회원 id와 방문자 id를 내보내지 않는다", async () => {
    const { id } = await ask(author);
    const visitor = guest();
    await addAnswer(visitor, id, { body: "저도 늘 궁금했어요." });
    const json = JSON.stringify([await getQuestion(id, author), await listQuestions({ viewer: author })]);
    expect(json).not.toContain(author.userId);
    expect(json).not.toContain(visitor.visitorId);
  });

  it("검색어의 %와 _는 글자 그대로 찾는다", async () => {
    const { id } = await ask(author, "할인율 100% 쿠폰은 정말 있을까요?");
    const found = await listQuestions({ query: "100%" });
    expect(found.questions.map((question) => question.id)).toEqual([id]);
    expect((await listQuestions({ query: "할_율" })).total).toBe(0);
    expect((await listQuestions({ query: "\\" })).total).toBe(0);
  });

  it("답이 달리면 '아직 답이 없는'에서 빠진다", async () => {
    const { id } = await ask(author, "답변 정렬을 확인하는 질문입니다");
    const open = async () => (await listQuestions({ sort: "open" })).questions.some((question) => question.id === id);
    expect(await open()).toBe(true);
    await addAnswer(guest(), id, { body: "이런 방법이 있어요." });
    expect(await open()).toBe(false);
  });

  it("작성자만 지울 수 있고, 답변·제안도 함께 지워진다", async () => {
    const { id } = await ask(author);
    await addAnswer(guest(), id, { body: "곧 사라질 답변" });
    await addProposal(maker, id, PROPOSAL);
    await expect(deleteQuestion(maker, id)).rejects.toThrow(NotFoundError);
    await expect(deleteQuestion(guest(), id)).rejects.toThrow(LoginRequiredError);
    await deleteQuestion(author, id);
    expect(await getQuestion(id)).toBeUndefined();
    expect((await listSentProposals(maker.userId)).some((sent) => sent.question.id === id)).toBe(false);
  });

  it("요약 숫자가 실제와 맞는다", async () => {
    const before = await getInsights();
    const { id } = await ask(author);
    await toggleLike(guest(), id);
    await addAnswer(guest(), id, { body: "답변을 하나 답니다." });
    const after = await getInsights();
    expect(after.totals.questions).toBe(before.totals.questions + 1);
    expect(after.totals.likes).toBe(before.totals.likes + 1);
    expect(after.totals.answers).toBe(before.totals.answers + 1);
  });
});

describe("나도 궁금해요", () => {
  it("한 사람은 한 번만 세고, 다시 누르면 취소된다", async () => {
    const { id } = await ask(author);
    const visitor = guest();
    expect(await toggleLike(visitor, id)).toEqual({ likeCount: 1, likedByMe: true });
    expect(await toggleLike(guest(), id)).toEqual({ likeCount: 2, likedByMe: true });
    expect(await toggleLike(visitor, id)).toEqual({ likeCount: 1, likedByMe: false });
  });

  it("로그인했다면 다른 기기에서도 같은 사람으로 본다", async () => {
    const { id } = await ask(author);
    await toggleLike(maker, id);
    const otherDevice = { ...maker, visitorId: randomUUID() };
    expect((await getQuestion(id, otherDevice))?.likedByMe).toBe(true);
    expect(await toggleLike(otherDevice, id)).toEqual({ likeCount: 0, likedByMe: false });
  });

  it("없는 질문이거나 쿠키가 없으면 누를 수 없다", async () => {
    await expect(toggleLike(guest(), "q_none")).rejects.toThrow(NotFoundError);
    await expect(toggleLike({}, (await ask(author)).id)).rejects.toThrow(AppError);
  });
});

describe("답변", () => {
  it("쓴 사람만 지울 수 있다", async () => {
    const { id: questionId } = await ask(author);
    const writer = guest();
    const { id } = await addAnswer(writer, questionId, { body: "제 경험을 적어요." });
    expect((await getQuestion(questionId, writer))?.answers[0].mine).toBe(true);
    expect((await getQuestion(questionId, maker))?.answers[0].mine).toBe(false);
    // 아무 정보가 없는 사람이 지우려 할 때 모두의 글이 지워지지 않는지도 본다
    for (const other of [guest(), maker, author, {}]) {
      await expect(deleteAnswer(other, id)).rejects.toThrow(NotFoundError);
    }
    await deleteAnswer(writer, id);
    const db = await getDb();
    expect(await db.$count(answers, eq(answers.id, id))).toBe(0);
  });
});

describe("제안", () => {
  it("로그인해야 하고, 내 질문에는 보낼 수 없고, 내용을 검사한다", async () => {
    const { id } = await ask(author);
    await expect(addProposal(guest(), id, PROPOSAL)).rejects.toThrow(LoginRequiredError);
    await expect(addProposal(author, id, PROPOSAL)).rejects.toThrow("내 질문에는 제안할 수 없어요.");
    for (const wrong of [{ contact: "이메일아님" }, { offer: -1 }, { offer: 1.5 }, { kind: "toString" }, { plan: "짧음" }]) {
      await expect(addProposal(maker, id, { ...PROPOSAL, ...wrong })).rejects.toThrow(ValidationError);
    }
  });

  it("이메일은 작성자가 수락한 뒤에만, 작성자에게만 보인다", async () => {
    const { id: questionId } = await ask(author);
    const { id } = await addProposal(maker, questionId, PROPOSAL);
    const everywhere = async () =>
      JSON.stringify([
        await getQuestion(questionId, author),
        await getQuestion(questionId, maker),
        await getQuestion(questionId),
        await listQuestions({ viewer: author }),
        await listMyQuestions(maker.userId),
      ]);

    expect(await everywhere()).not.toContain(EMAIL);
    expect(JSON.stringify(await listMyQuestions(author.userId))).not.toContain(EMAIL);

    const accepted = await decideProposal(author, id, "accepted");
    expect(accepted.contact).toBe(EMAIL);
    expect(JSON.stringify(await listMyQuestions(author.userId))).toContain(EMAIL);
    expect(await everywhere()).not.toContain(EMAIL);
    expect((await listSentProposals(maker.userId)).find((sent) => sent.id === id)?.status).toBe("accepted");
  });

  it("질문 작성자만, 한 번만 답할 수 있다", async () => {
    const { id: questionId } = await ask(author);
    const { id } = await addProposal(maker, questionId, PROPOSAL);
    const before = await countPendingReceived(author.userId);

    await expect(decideProposal(maker, id, "accepted")).rejects.toThrow(NotFoundError);
    await expect(decideProposal(await member(), id, "accepted")).rejects.toThrow(NotFoundError);
    await expect(decideProposal(guest(), id, "accepted")).rejects.toThrow(LoginRequiredError);
    await expect(decideProposal(author, id, "pending")).rejects.toThrow(ValidationError);

    expect((await decideProposal(author, id, "declined")).contact).toBeNull();
    await expect(decideProposal(author, id, "accepted")).rejects.toThrow(NotFoundError);
    expect(await countPendingReceived(author.userId)).toBe(before - 1);

    const detail = await getQuestion(questionId);
    expect(detail?.proposals).toEqual([]);
    expect(detail?.proposalCount).toBe(0);
  });

  it("보낸 사람만 취소할 수 있다", async () => {
    const { id: questionId } = await ask(author);
    const { id } = await addProposal(maker, questionId, PROPOSAL);
    await expect(withdrawProposal(author, id)).rejects.toThrow(NotFoundError);
    await withdrawProposal(maker, id);
    expect((await getQuestion(questionId))?.proposals).toEqual([]);
  });
});

describe("신고", () => {
  it("숨기면 공개 화면에서 사라지고, 되돌릴 수 있다", async () => {
    const { id } = await ask(author);
    const reporter = guest();
    await addReport(reporter, { targetType: "question", targetId: id, reason: "spam" });
    await addReport(reporter, { targetType: "question", targetId: id, reason: "abuse" });
    await addReport(guest(), { targetType: "question", targetId: id, reason: "abuse" });
    const reported = async () => (await listOpenReports()).find((item) => item.id === id);
    expect((await reported())?.reasons).toHaveLength(2);

    await moderate({ targetType: "question", targetId: id, action: "hide" });
    expect(await reported()).toBeUndefined();
    expect(await getQuestion(id, author)).toBeUndefined();
    expect((await listQuestions({})).questions.some((question) => question.id === id)).toBe(false);
    await expect(toggleLike(guest(), id)).rejects.toThrow(NotFoundError);
    await expect(addAnswer(guest(), id, { body: "숨긴 질문에 답하기" })).rejects.toThrow(NotFoundError);
    await expect(addProposal(maker, id, PROPOSAL)).rejects.toThrow(NotFoundError);
    expect((await listMyQuestions(author.userId)).find((question) => question.id === id)?.hidden).toBe(true);

    expect((await listHidden()).some((item) => item.id === id)).toBe(true);
    await moderate({ targetType: "question", targetId: id, action: "restore" });
    expect(await getQuestion(id)).toBeDefined();
  });

  it("답변과 제안도 숨길 수 있고, 이메일은 운영자 화면에도 나오지 않는다", async () => {
    const { id: questionId } = await ask(author);
    const answer = await addAnswer(guest(), questionId, { body: "광고입니다 광고" });
    const proposal = await addProposal(maker, questionId, PROPOSAL);
    for (const [targetType, targetId] of [["answer", answer.id], ["proposal", proposal.id]]) {
      await addReport(guest(), { targetType, targetId, reason: "spam" });
      expect(JSON.stringify(await listOpenReports())).not.toContain(EMAIL);
      await moderate({ targetType, targetId, action: "hide" });
    }
    const detail = await getQuestion(questionId);
    expect([detail?.answers, detail?.answerCount, detail?.proposals, detail?.proposalCount]).toEqual([[], 0, [], 0]);
    await expect(decideProposal(author, proposal.id, "accepted")).rejects.toThrow(NotFoundError);
  });

  it("이상한 신고는 받지 않는다", async () => {
    await expect(addReport(guest(), { targetType: "constructor", targetId: "x", reason: "spam" })).rejects.toThrow(ValidationError);
    await expect(addReport(guest(), { targetType: "question", targetId: "q_none", reason: "spam" })).rejects.toThrow(NotFoundError);
  });
});

describe("세션과 초대", () => {
  it("같은 계정은 같은 회원이고, 로그아웃하거나 만료되면 끊긴다", async () => {
    const userId = await findOrCreateUser("kakao", "12345");
    expect(await findOrCreateUser("kakao", "12345")).toBe(userId);
    expect(await findOrCreateUser("dev", "12345")).not.toBe(userId);

    const token = await createSession(userId);
    expect(await findSessionUser(token)).toBe(userId);
    expect(await findSessionUser("엉뚱한 토큰")).toBeUndefined();
    const db = await getDb();
    expect(JSON.stringify(await db.select().from(sessions))).not.toContain(token);

    await deleteSession(token);
    expect(await findSessionUser(token)).toBeUndefined();

    const old = await createSession(userId);
    await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.userId, userId));
    expect(await findSessionUser(old)).toBeUndefined();
  });

  it("초대한 친구는 한 번만 세고 자기 자신은 세지 않는다", async () => {
    const inviter = randomUUID();
    const code = referralCodeOf(inviter);
    const friend = randomUUID();
    await recordReferral(code, friend);
    await recordReferral(code, friend);
    await recordReferral(code, inviter);
    expect(await countReferrals(code)).toBe(1);
  });
});
