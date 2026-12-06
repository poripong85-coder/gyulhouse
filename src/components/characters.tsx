/**
 * 질문상점 손그림 일러스트.
 * 귤은 외곽선 없이 면으로, 팔다리와 소품은 가는 갈색 선으로 그린다.
 * 모두 장식용이라 aria-hidden 처리한다. 크기는 className(w-*)으로 정한다.
 */

const LINE = "#7A5A43";
const PAPER = "#FFFCF8";
const FACE = "#5B4332";
const ORANGE = "#EBA25A";
const ORANGE_HI = "#F4BE80";
const ORANGE_DOT = "#D88C45";
const UNRIPE = "#C3CF93";
const UNRIPE_HI = "#D9E2B3";
const UNRIPE_DOT = "#A9B77A";
const LEAF = "#9DB38A";
const ROOF = "#D58B66";
const WINDOW = "#CFE1EE";
const DOOR = "#A9BE93";
const HAND_FONT = "Gaegu, 'Gowun Dodum', sans-serif";

/** 선 공통 속성 */
const stroke = (width = 1.8) => ({
  stroke: LINE,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export type Mood = "plain" | "smile" | "curious";
export type Arms = "wave" | "down" | "point" | "side" | "hold" | "none";

interface ArtProps {
  className?: string;
}

// ── 귤 몸 ─────────────────────────────────────────────────

interface FigureProps {
  mood?: Mood;
  arms?: Arms;
  legs?: boolean;
  glasses?: boolean;
  ripe?: boolean;
}

const ARM_PATHS: Record<Exclude<Arms, "none">, string[]> = {
  wave: ["M23 52 L13 43", "M77 52 L87 43"],
  down: ["M24 58 L17 67", "M76 58 L83 67"],
  point: ["M23 57 L14 63", "M75 40 L83 25"],
  side: ["M22 53 L11 51", "M78 53 L89 55"],
  hold: ["M24 58 L16 65", "M76 57 L83 63"],
};

/** 0~100 좌표계의 귤 한 알(팔다리 포함). 다른 그림 안에 transform으로 넣는다 */
function Figure({ mood = "smile", arms = "none", legs = true, glasses = false, ripe = true }: FigureProps) {
  return (
    <g>
      {arms !== "none" && ARM_PATHS[arms].map((d) => <path key={d} d={d} fill="none" {...stroke(2.2)} />)}
      {legs && (
        <g fill="none" {...stroke(2.2)}>
          <path d="M43 77 L41 89 L37.5 89" />
          <path d="M57 77 L59 89 L62.5 89" />
        </g>
      )}

      <circle cx={50} cy={50} r={28} fill={ripe ? ORANGE : UNRIPE} />
      <ellipse cx={39} cy={38} rx={10} ry={6} transform="rotate(-30 39 38)" fill={ripe ? ORANGE_HI : UNRIPE_HI} opacity={0.7} />
      <g fill={ripe ? ORANGE_DOT : UNRIPE_DOT} opacity={0.6}>
        <circle cx={66} cy={40} r={1.1} />
        <circle cx={70} cy={58} r={1} />
        <circle cx={34} cy={66} r={1} />
      </g>
      <path d="M50 23 C49 14 56 8 66 9 C65 17 59 23 50 23 Z" fill={LEAF} />

      <circle cx={42} cy={48} r={2.4} fill={FACE} />
      <circle cx={58} cy={48} r={2.4} fill={FACE} />
      {mood === "smile" && <path d="M44 56 Q50 61.5 56 56" fill="none" stroke={FACE} strokeWidth={2} strokeLinecap="round" />}
      {mood === "plain" && <path d="M47.5 57.5 H52.5" stroke={FACE} strokeWidth={2} strokeLinecap="round" />}
      {mood === "curious" && <ellipse cx={50} cy={57.5} rx={1.9} ry={2.3} fill={FACE} />}

      {glasses && (
        <g fill="none" {...stroke(1.6)}>
          <circle cx={42} cy={48} r={5.5} />
          <circle cx={58} cy={48} r={5.5} />
          <path d="M47.5 48 H52.5 M36.5 47 L24 46 M63.5 47 L76 46" />
        </g>
      )}
    </g>
  );
}

/** 생각구름. dots면 '…', question이면 '?'. tail은 꼬리 방울이 이어지는 쪽(귤이 있는 쪽) */
function ThoughtCloud({ content = "dots", tail = "right" }: { content?: "dots" | "question"; tail?: "left" | "right" }) {
  return (
    <g>
      <path
        d="M12 28 C4 28 3 18 10 16 C9 8 20 5 25 10 C28 3 41 3 43 10 C51 8 58 15 53 21 C58 27 50 32 44 29 C40 33 30 33 27 29 C22 33 13 33 12 28 Z"
        fill={PAPER}
        {...stroke(1.6)}
      />
      {content === "dots" ? (
        <g fill={FACE}>
          <circle cx={22} cy={19} r={1.9} />
          <circle cx={30} cy={19} r={1.9} />
          <circle cx={38} cy={19} r={1.9} />
        </g>
      ) : (
        <text x={30} y={25.5} textAnchor="middle" fontSize={17} fontWeight={700} fill={FACE} fontFamily={HAND_FONT}>
          ?
        </text>
      )}
      <circle cx={tail === "right" ? 45 : 15} cy={38} r={2.6} fill={PAPER} {...stroke(1.4)} />
      <circle cx={tail === "right" ? 50 : 10} cy={45} r={1.7} fill={PAPER} {...stroke(1.3)} />
    </g>
  );
}

/** 0~44 × 0~24 좌표계의 펼친 책 */
function BookShape({ lines = false }: { lines?: boolean }) {
  return (
    <g>
      <path d="M2 5 Q12 1 22 4 L22 21 Q12 18 2 22 Z" fill={PAPER} {...stroke(1.6)} />
      <path d="M22 4 Q32 1 42 5 L42 22 Q32 18 22 21 Z" fill={PAPER} {...stroke(1.6)} />
      {lines && (
        <g fill="none" {...stroke(1.2)}>
          <path d="M7 9 L17 8 M7 13 L17 12" />
          <path d="M27 8 L37 9 M27 12 L37 13" />
        </g>
      )}
    </g>
  );
}

// ── 내보내는 그림 ─────────────────────────────────────────

/** 귤 한 알 */
export function Tangerine({ className, ...figure }: ArtProps & FigureProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <Figure {...figure} />
    </svg>
  );
}

/** 작은 귤(로고·버튼·카운터). ripe가 아니면 덜 익은 초록 귤 */
export function MiniTangerine({ className, ripe = true }: ArtProps & { ripe?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx={20} cy={22.5} r={15} fill={ripe ? ORANGE : UNRIPE} />
      <ellipse cx={14.5} cy={16.5} rx={5} ry={3} transform="rotate(-30 14.5 16.5)" fill={ripe ? ORANGE_HI : UNRIPE_HI} opacity={0.75} />
      <path d="M20 8.5 C19.5 3.5 23.5 0.5 29.5 1.2 C29 5.8 25.5 8.5 20 8.5 Z" fill={LEAF} />
      <circle cx={15.2} cy={21.5} r={1.8} fill={FACE} />
      <circle cx={24.8} cy={21.5} r={1.8} fill={FACE} />
      {ripe ? (
        <path d="M16.5 26 Q20 29.3 23.5 26" fill="none" stroke={FACE} strokeWidth={1.6} strokeLinecap="round" />
      ) : (
        <path d="M18.2 27 H21.8" stroke={FACE} strokeWidth={1.6} strokeLinecap="round" />
      )}
    </svg>
  );
}

/** 생각하는 귤. 질문하는 사람 */
export function ThinkingTangerine({
  className,
  content = "dots",
  mood = "smile",
}: ArtProps & { content?: "dots" | "question"; mood?: Mood }) {
  return (
    <svg viewBox="0 0 126 112" className={className} aria-hidden>
      <g transform="translate(2 2)">
        <ThoughtCloud content={content} />
      </g>
      <g transform="translate(30 20) scale(0.9)">
        <Figure mood={mood} arms="wave" />
      </g>
    </svg>
  );
}

/** 안경 쓰고 책 든 귤. 아는 걸 답하는 사람 */
export function ReadingTangerine({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden>
      <Figure arms="hold" glasses />
      <g transform="translate(64 58) scale(1.15)">
        <BookShape />
      </g>
    </svg>
  );
}

/** 연필로 글 쓰는 귤. 질문으로 무언가 만드는 사람 */
export function WritingTangerine({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 150 100" className={className} aria-hidden>
      <path d="M6 64 L58 52 L70 82 L18 94 Z" fill={PAPER} {...stroke(1.6)} />
      <g fill="none" {...stroke(1.3)}>
        <path d="M20 68 Q30 63 46 62" />
        <path d="M23 76 Q34 71 50 70" />
        <path d="M26 84 Q34 81 42 80" />
      </g>
      <path d="M58.6 66.5 L53.4 63.5 L75.4 24.5 L80.6 27.5 Z" fill={PAPER} {...stroke(1.6)} />
      <path d="M53.4 63.5 L58.6 66.5 L52 73 Z" fill={PAPER} {...stroke(1.6)} />
      <path d="M73.6 27.8 L78.8 30.8" fill="none" {...stroke(1.4)} />
      <path d="M82 51 L74 44" fill="none" {...stroke(2)} />
      <g transform="translate(62 8) scale(0.86)">
        <Figure arms="none" />
      </g>
      <path d="M131 52 L139 58" fill="none" {...stroke(2)} />
    </svg>
  );
}

/** TV에 나온 귤과 신문. 질문이 콘텐츠가 되는 곳 */
export function TvTangerine({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 156 106" className={className} aria-hidden>
      <g fill="none" {...stroke(1.8)}>
        <path d="M44 22 L35 8 M66 22 L75 8" />
        <path d="M26 88 L20 99 M86 88 L92 99" />
      </g>
      <circle cx={35} cy={8} r={2.4} fill={LINE} />
      <circle cx={75} cy={8} r={2.4} fill={LINE} />
      <rect x={10} y={22} width={92} height={66} rx={13} fill={PAPER} {...stroke(1.8)} />
      <rect x={18} y={30} width={76} height={50} rx={9} fill={WINDOW} {...stroke(1.6)} />
      <g transform="translate(28.5 31) scale(0.55)">
        <Figure arms="wave" legs={false} />
      </g>
      <path d="M104 98 L112 52 L142 58 L136 102 Z" fill={PAPER} {...stroke(1.6)} />
      <path d="M142 58 L148 100" fill="none" {...stroke(1.6)} />
      <rect x={114} y={60} width={10} height={8} fill={WINDOW} {...stroke(1.2)} transform="rotate(8 119 64)" />
      <g fill="none" {...stroke(1.3)}>
        <path d="M127 64 L137 66 M126 72 L136 74 M114 80 L133 84 M113 88 L130 92" />
      </g>
    </svg>
  );
}

/** 질문상점 건물과 귤. question이면 귤 위에 물음표 생각구름 */
export function ShopScene({ className, question = false }: ArtProps & { question?: boolean }) {
  return (
    <svg viewBox="0 0 250 140" className={className} aria-hidden>
      <rect x={30} y={58} width={140} height={70} fill={PAPER} {...stroke(1.8)} />
      <path d="M16 59 L100 14 L184 59 Z" fill={ROOF} {...stroke(1.8)} />
      <rect x={70} y={65} width={60} height={17} rx={3} fill={PAPER} {...stroke(1.5)} />
      <text x={100} y={78.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={FACE} fontFamily={HAND_FONT}>
        질문상점
      </text>
      <rect x={42} y={88} width={26} height={22} rx={3} fill={WINDOW} {...stroke(1.6)} />
      <rect x={132} y={88} width={26} height={22} rx={3} fill={WINDOW} {...stroke(1.6)} />
      <rect x={86} y={89} width={28} height={39} rx={3} fill={DOOR} {...stroke(1.6)} />
      <circle cx={108} cy={110} r={1.8} fill={LINE} />
      <g transform="translate(144 112) scale(0.7)">
        <BookShape />
      </g>
      <g transform="translate(168 68) scale(0.68)">
        <Figure arms="side" />
      </g>
      {question && (
        <g transform="translate(200 30) scale(0.8)">
          <ThoughtCloud content="question" tail="left" />
        </g>
      )}
    </svg>
  );
}

/** 편지봉투. 빌더가 보내는 사용 제안. 봉인은 작은 귤 */
export function Envelope({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 80 58" className={className} aria-hidden>
      <rect x={3} y={5} width={74} height={50} rx={3} fill={PAPER} {...stroke(1.8)} />
      <g fill="none" {...stroke(1.6)}>
        <path d="M5 8 L40 34 L75 8" />
        <path d="M5 52 L30 30 M75 52 L50 30" />
      </g>
      <circle cx={40} cy={34} r={6} fill={ORANGE} />
      <path d="M40 28.5 C40 25.5 42.5 24 45.5 24.5 C45 27.5 43 28.5 40 28.5 Z" fill={LEAF} />
    </svg>
  );
}

/** 펼친 책 */
export function OpenBook({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 44 24" className={className} aria-hidden>
      <BookShape lines />
    </svg>
  );
}

/** 복사 아이콘 (버튼용, currentColor) */
export function CopyIcon({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <rect x={8.5} y={8.5} width={11} height={11} rx={2.5} />
      <path d="M15.5 8.5 V6.5 A2 2 0 0 0 13.5 4.5 H6.5 A2 2 0 0 0 4.5 6.5 V13.5 A2 2 0 0 0 6.5 15.5 H8.5" />
    </svg>
  );
}

/** 공유 아이콘 (버튼용, currentColor) */
export function ShareIcon({ className }: ArtProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 14.5 V3.5 M8 7.5 L12 3.5 L16 7.5" />
      <path d="M7.5 10.5 H6.5 A2 2 0 0 0 4.5 12.5 V18.5 A2 2 0 0 0 6.5 20.5 H17.5 A2 2 0 0 0 19.5 18.5 V12.5 A2 2 0 0 0 17.5 10.5 H16.5" />
    </svg>
  );
}

/** 손으로 그은 물결 구분선 */
export function Squiggle({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 120 10" className={className} preserveAspectRatio="none" aria-hidden>
      <path
        d="M2 5 Q8 1 14 5 T26 5 T38 5 T50 5 T62 5 T74 5 T86 5 T98 5 T110 5 T118 5"
        fill="none"
        {...stroke(1.4)}
        opacity={0.55}
      />
    </svg>
  );
}
