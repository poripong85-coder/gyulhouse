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

export interface Answer {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

/**
 * 질문으로 글·영상·서비스 등을 만들고 싶은 사람이 질문 작성자에게 보내는 제안.
 * contact는 질문 작성자에게만 보여야 하는 값이라 공개 뷰에는 싣지 않는다.
 */
export interface Proposal {
  id: string;
  builderName: string;
  kind: ProposalKind;
  plan: string;
  /** 사례비 (원). 0이면 사례비 없이 출처를 밝히고 쓰겠다는 뜻 */
  offer: number;
  contact: string;
  createdAt: string;
}

export interface Question {
  id: string;
  title: string;
  body: string;
  category: CategoryId;
  authorName: string;
  createdAt: string;
  /** 시드 데이터용 기본 궁금해요 수 */
  baseLikes: number;
  /** 궁금해요를 누른 방문자 id */
  likedBy: Set<string>;
  answers: Answer[];
  proposals: Proposal[];
}

export type PublicProposal = Omit<Proposal, "contact">;

/** 화면/API로 내보내는 질문 형태 */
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

export interface QuestionDetail extends QuestionView {
  answers: Answer[];
  proposals: PublicProposal[];
}
