import type { Category, CategoryId, ProposalKind, ReportReason, SortId, Tone } from "./types";

export const CATEGORIES: Category[] = [
  { id: "life", label: "일상", tone: "sage" },
  { id: "work", label: "일·커리어", tone: "cream" },
  { id: "money", label: "돈·소비", tone: "sky" },
  { id: "tech", label: "기술", tone: "cream" },
  { id: "culture", label: "문화·취향", tone: "sky" },
  { id: "society", label: "사회", tone: "sage" },
];

/** 카테고리 점 색. Tailwind가 클래스를 찾을 수 있도록 문자열을 통째로 둔다 */
export const TONE_BG: Record<Tone, string> = {
  cream: "bg-tangerine",
  sage: "bg-leaf",
  sky: "bg-sky",
};

export function toneOf(id: CategoryId): Tone {
  return getCategory(id)?.tone ?? "cream";
}

export function getCategory(id: string | undefined): Category | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function isCategoryId(id: unknown): id is CategoryId {
  return typeof id === "string" && CATEGORIES.some((category) => category.id === id);
}

export const SORTS: { id: SortId; label: string }[] = [
  { id: "hot", label: "많이 궁금한" },
  { id: "new", label: "최신" },
  { id: "open", label: "아직 답이 없는" },
];

export function getSort(id: string | undefined): SortId {
  return SORTS.find((sort) => sort.id === id)?.id ?? "hot";
}

export const PROPOSAL_KINDS: { id: ProposalKind; label: string }[] = [
  { id: "content", label: "글·영상" },
  { id: "startup", label: "서비스·사업" },
  { id: "research", label: "리서치" },
  { id: "other", label: "기타" },
];

export function proposalKindLabel(kind: ProposalKind): string {
  return PROPOSAL_KINDS.find((candidate) => candidate.id === kind)?.label ?? kind;
}

export const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: "spam", label: "광고·도배" },
  { id: "abuse", label: "욕설·비방" },
  { id: "privacy", label: "개인정보" },
  { id: "other", label: "기타" },
];

export function reportReasonLabel(reason: ReportReason): string {
  return REPORT_REASONS.find((candidate) => candidate.id === reason)?.label ?? reason;
}
