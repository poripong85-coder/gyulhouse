export type CategoryId = "life" | "work" | "money" | "tech" | "culture" | "society";

/** 카테고리 색 (귤색 · 잎색 · 하늘색) */
export type Tone = "cream" | "sage" | "sky";

export interface Category {
  id: CategoryId;
  label: string;
  tone: Tone;
}

export type SortId = "hot" | "new" | "open";

/** 질문으로 무엇을 만들려는지 */
export type ProposalKind = "content" | "startup" | "research" | "other";

/** 제안에 대한 질문 작성자의 답 */
export type ProposalStatus = "pending" | "accepted" | "declined";

export type ReportTarget = "question" | "answer" | "proposal";
export type ReportReason = "spam" | "abuse" | "privacy" | "other";

/** 지금 보고 있는 사람. 로그인하지 않았으면 visitorId만 있다. */
export interface Viewer {
  visitorId?: string;
  userId?: string;
}

/*
 * 아래는 화면/API로 내보내는 형태다.
 * 방문자 id, 회원 id, 제안자 이메일은 여기 싣지 않는다. 내 글인지는 mine으로만 알린다.
 */

export interface QuestionView {
  id: string;
  title: string;
  body: string;
  category: CategoryId;
  authorName: string;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  answerCount: number;
  proposalCount: number;
}

export interface AnswerView {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  mine: boolean;
}

export interface ProposalView {
  id: string;
  builderName: string;
  kind: ProposalKind;
  plan: string;
  offer: number;
  status: ProposalStatus;
  createdAt: string;
  mine: boolean;
}

export interface QuestionDetail extends QuestionView {
  mine: boolean;
  answers: AnswerView[];
  proposals: ProposalView[];
}

/** 질문 작성자가 보는 받은 제안. 이메일은 수락한 뒤에만 채워진다. */
export interface ReceivedProposal extends Omit<ProposalView, "mine"> {
  contact: string | null;
}

export interface MyQuestion extends QuestionView {
  hidden: boolean;
  received: ReceivedProposal[];
}

/** 내가 보낸 제안 */
export interface SentProposal extends Omit<ProposalView, "mine"> {
  question: { id: string; title: string };
}
