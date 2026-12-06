/**
 * 질문상점 캐릭터 일러스트.
 * 오프화이트 면 + 굵은 토프 외곽선 + 진갈색 점 눈·짧은 입, 머리 위 연한 토프 점.
 * 모두 장식용이라 aria-hidden 처리한다. 크기는 className(w-*)으로 정한다.
 */

const LINE = "#9E8A70";
const FILL = "#FFFCF5";
const FACE = "#3F362D";
const DOT = "#C8B8A5";
const PEACH = "#E4B89E";
const LEAF = "#B9CBA1";
const LEAF_LINE = "#8E9E74";
const PENCIL = "#D8C4A5";
const ORANGE = "#EDA35C";
const ORANGE_LIGHT = "#F7CB98";
const ORANGE_DOT = "#D98B47";
const UNRIPE = "#F4E4C6";
const UNRIPE_LIGHT = "#FFF7E8";
const UNRIPE_DOT = "#E2CDA6";
const STEM = "#7E6B54";
const ROOF = "#D9957A";
const WINDOW = "#C9DDEB";
const DOOR = "#AFC495";
const SIGN = "#F7EBDB";

export type Mood = "plain" | "smile" | "curious";

interface ArtProps {
  className?: string;
}

interface FaceProps {
  cx: number;
  cy: number;
  /** 두 눈 사이 거리 */
  gap: number;
  /** 눈 반지름. 입 크기도 여기에 비례한다 */
  eye: number;
  mood?: Mood;
}

function Face({ cx, cy, gap, eye, mood = "plain" }: FaceProps) {
  const mouthY = cy + eye * 3.2;

  return (
    <g fill={FACE}>
      <circle cx={cx - gap / 2} cy={cy} r={eye} />
      <circle cx={cx + gap / 2} cy={cy} r={eye} />
      {mood === "plain" && (
        <rect x={cx - eye * 1.6} y={mouthY - eye * 0.45} width={eye * 3.2} height={eye * 0.9} />
      )}
      {mood === "smile" && (
        <path
          d={`M ${cx - eye * 1.9} ${mouthY - eye * 0.7} Q ${cx} ${mouthY + eye * 1.5} ${cx + eye * 1.9} ${mouthY - eye * 0.7}`}
          fill="none"
          stroke={FACE}
          strokeWidth={eye * 0.9}
          strokeLinecap="round"
        />
      )}
      {mood === "curious" && <ellipse cx={cx} cy={mouthY} rx={eye * 0.7} ry={eye * 0.9} />}
    </g>
  );
}

/** 말풍선. 질문 그 자체. face=false면 얼굴 대신 물음표를 넣는다 */
export function QuestionBubble({
  className,
  mood = "plain",
  face = true,
}: ArtProps & { mood?: Mood; face?: boolean }) {
  return (
    <svg viewBox="0 0 120 108" className={className} aria-hidden>
      <path
        d="M36 8 H84 A26 26 0 0 1 110 34 V56 A26 26 0 0 1 84 82 H52 L28 102 L36 82 A28 28 0 0 1 10 56 V34 A26 26 0 0 1 36 8 Z"
        fill={FILL}
        stroke={LINE}
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      {face ? (
        <>
          <circle cx={60} cy={24} r={6} fill={DOT} />
          <Face cx={60} cy={45} gap={26} eye={4} mood={mood} />
        </>
      ) : (
        <text
          x={60}
          y={60}
          textAnchor="middle"
          fontSize={44}
          fontWeight={500}
          fill={FACE}
          fontFamily="Pretendard Variable, Pretendard, sans-serif"
        >
          ?
        </text>
      )}
    </svg>
  );
}

/** 편지봉투. 빌더가 보내는 사용 제안 */
export function Letter({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 140 92" className={className} aria-hidden>
      <rect x={5} y={5} width={130} height={82} fill={FILL} stroke={LINE} strokeWidth={5} />
      <g stroke={LINE} strokeWidth={4}>
        <line x1={8} y1={8} x2={61} y2={48} />
        <line x1={132} y1={8} x2={79} y2={48} />
        <line x1={9} y1={84} x2={50} y2={47} />
        <line x1={131} y1={84} x2={90} y2={47} />
      </g>
      <circle cx={70} cy={53} r={11} fill={DOT} />
      <circle cx={66} cy={52.5} r={1.8} fill={FACE} />
      <circle cx={74} cy={52.5} r={1.8} fill={FACE} />
    </svg>
  );
}

/** 종이와 연필. 답변, 질문 쓰기 */
export function Note({ className, mood = "plain" }: ArtProps & { mood?: Mood }) {
  return (
    <svg viewBox="0 0 130 132" className={className} aria-hidden>
      <path d="M8 8 H72 L96 32 V122 H8 Z" fill={FILL} stroke={LINE} strokeWidth={4.5} />
      <path d="M72 8 V32 H96" fill={FILL} stroke={LINE} strokeWidth={4.5} />
      <g stroke={DOT} strokeWidth={4}>
        <line x1={24} y1={48} x2={80} y2={48} />
        <line x1={24} y1={62} x2={74} y2={62} />
        <line x1={24} y1={76} x2={64} y2={76} />
      </g>
      <Face cx={52} cy={98} gap={22} eye={3.4} mood={mood} />
      <g transform="rotate(24 104 82)" stroke={LINE} strokeWidth={3.5} strokeLinejoin="round">
        <rect x={98} y={44} width={12} height={46} fill={PENCIL} />
        <path d="M98 90 L110 90 L104 106 Z" fill={PENCIL} />
      </g>
    </svg>
  );
}

/** 우체통. 비어 있음, 보낸 제안 */
export function Mailbox({ className, flag = true }: ArtProps & { flag?: boolean }) {
  return (
    <svg viewBox="0 0 172 142" className={className} aria-hidden>
      <rect x={74} y={112} width={10} height={28} fill={LINE} />
      <path
        d="M10 110 V52 A38 38 0 0 1 48 14 H110 A38 38 0 0 1 148 52 V110 Z"
        fill={FILL}
        stroke={LINE}
        strokeWidth={4.5}
      />
      <path d="M48 14 A38 38 0 0 1 86 52 V110" fill="none" stroke={LINE} strokeWidth={4.5} />
      <rect x={24} y={48} width={44} height={6} fill={LINE} />
      <Face cx={117} cy={64} gap={22} eye={3.2} />
      {flag && (
        <>
          <line x1={140} y1={8} x2={140} y2={58} stroke={LINE} strokeWidth={4} />
          <rect x={140} y={6} width={26} height={20} fill={PEACH} stroke={LINE} strokeWidth={4} />
        </>
      )}
    </svg>
  );
}

/** 전구. 빌더, 아이디어 */
export function Bulb({ className }: ArtProps) {
  return (
    <svg viewBox="-12 -14 134 160" className={className} aria-hidden>
      <g stroke={DOT} strokeWidth={4} strokeLinecap="round">
        <line x1={55} y1={-9} x2={55} y2={1} />
        <line x1={9} y1={8} x2={16} y2={15} />
        <line x1={101} y1={8} x2={94} y2={15} />
        <line x1={-6} y1={50} x2={4} y2={50} />
        <line x1={116} y1={50} x2={106} y2={50} />
      </g>
      <path
        d="M36 90 C21 80 15 68 15 52 A40 40 0 0 1 95 52 C95 68 89 80 74 90 V102 H36 Z"
        fill={FILL}
        stroke={LINE}
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      <rect x={38} y={102} width={34} height={10} fill={DOT} stroke={LINE} strokeWidth={4} />
      <rect x={43} y={112} width={24} height={10} fill={DOT} stroke={LINE} strokeWidth={4} />
      <Face cx={55} cy={52} gap={22} eye={3.6} mood="smile" />
    </svg>
  );
}

/** 새싹. 장식 */
export function Sprout({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 64 72" className={className} aria-hidden>
      <line x1={30} y1={70} x2={30} y2={18} stroke={LEAF_LINE} strokeWidth={3.5} />
      <path
        d="M30 38 C15 37 5 30 7 13 C22 11 30 21 30 38 Z"
        fill={LEAF}
        stroke={LEAF_LINE}
        strokeWidth={3.5}
      />
      <path
        d="M30 50 C40 35 52 31 59 37 C57 51 45 53 30 50 Z"
        fill={LEAF}
        stroke={LEAF_LINE}
        strokeWidth={3.5}
      />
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

// ── 귤: 질문상점의 메인 캐릭터 ─────────────────────────────

interface TangerineShapeProps {
  mood?: Mood;
  /** false면 덜 익은 연한 귤 */
  ripe?: boolean;
  /** 아주 작게 쓸 때: 선과 눈을 키우고 껍질 무늬는 뺀다 */
  mini?: boolean;
}

/** 0~100 좌표계의 귤. 다른 그림 안에 transform으로 넣을 수 있게 <g>로 만든다 */
function TangerineShape({ mood = "smile", ripe = true, mini = false }: TangerineShapeProps) {
  const body = ripe ? ORANGE : UNRIPE;
  const line = mini ? 8 : 4.5;

  return (
    <g>
      <ellipse cx={50} cy={58} rx={mini ? 38 : 40} ry={mini ? 35 : 37} fill={body} stroke={LINE} strokeWidth={line} />
      {!mini && (
        <>
          <path
            d="M23 50 Q25 36 38 29"
            fill="none"
            stroke={ripe ? ORANGE_LIGHT : UNRIPE_LIGHT}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <g fill={ripe ? ORANGE_DOT : UNRIPE_DOT}>
            <circle cx={72} cy={40} r={1.7} />
            <circle cx={78} cy={52} r={1.5} />
            <circle cx={30} cy={74} r={1.5} />
            <circle cx={68} cy={84} r={1.7} />
          </g>
        </>
      )}
      <circle cx={50} cy={mini ? 24 : 22.5} r={mini ? 5 : 3.8} fill={STEM} />
      <path
        d={mini ? "M52 22 C55 6 70 0 84 6 C79 19 66 25 52 22 Z" : "M52 21 C56 9 67 4 78 8 C74 18 64 23 52 21 Z"}
        fill={LEAF}
        stroke={LEAF_LINE}
        strokeWidth={mini ? 6 : 3.5}
        strokeLinejoin="round"
      />
      <Face cx={50} cy={mini ? 56 : 57} gap={mini ? 30 : 22} eye={mini ? 6 : 3.6} mood={mood} />
    </g>
  );
}

/** 귤. 질문상점의 얼굴 */
export function Tangerine({ className, mood = "smile", ripe = true }: ArtProps & { mood?: Mood; ripe?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <TangerineShape mood={mood} ripe={ripe} />
    </svg>
  );
}

/** 버튼·카운터용 작은 귤. ripe면 익은 귤이 웃는다 */
export function MiniTangerine({ className, ripe = false }: ArtProps & { ripe?: boolean }) {
  return (
    <svg viewBox="-6 -4 112 106" className={className} aria-hidden>
      <TangerineShape mini ripe={ripe} mood={ripe ? "smile" : "plain"} />
    </svg>
  );
}

/** 0~120 좌표계의 물음표 말풍선 */
function QuestionMarkBubble() {
  return (
    <g>
      <path
        d="M36 8 H84 A26 26 0 0 1 110 34 V56 A26 26 0 0 1 84 82 H52 L28 102 L36 82 A28 28 0 0 1 10 56 V34 A26 26 0 0 1 36 8 Z"
        fill={FILL}
        stroke={LINE}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <text
        x={60}
        y={61}
        textAnchor="middle"
        fontSize={46}
        fontWeight={500}
        fill={FACE}
        fontFamily="Pretendard Variable, Pretendard, sans-serif"
      >
        ?
      </text>
    </g>
  );
}

/**
 * 질문상점 건물. 간판이 달린 작은 집 옆에 귤이 서 있다.
 * visitors: 집 왼쪽에 놀러 온 작은 귤 수(0~2), bubble: 귤 위 물음표 말풍선
 */
export function Shop({
  className,
  mood = "smile",
  visitors = 0,
  bubble = false,
}: ArtProps & { mood?: Mood; visitors?: 0 | 1 | 2; bubble?: boolean }) {
  return (
    <svg viewBox="0 0 300 200" className={className} aria-hidden>
      <rect x={64} y={88} width={180} height={102} fill={FILL} stroke={LINE} strokeWidth={4.5} />
      <path
        d="M42 90 L154 26 L266 90 Z"
        fill={ROOF}
        stroke={LINE}
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      <rect x={114} y={99} width={80} height={25} rx={3} fill={SIGN} stroke={LINE} strokeWidth={3} />
      <text
        x={154}
        y={116.5}
        textAnchor="middle"
        fontSize={13.5}
        fontWeight={500}
        letterSpacing={1}
        fill={FACE}
        fontFamily="Pretendard Variable, Pretendard, sans-serif"
      >
        질문상점
      </text>
      <rect x={80} y={112} width={38} height={30} fill={WINDOW} stroke={LINE} strokeWidth={3.5} />
      <rect x={190} y={112} width={38} height={30} fill={WINDOW} stroke={LINE} strokeWidth={3.5} />
      <rect x={137} y={132} width={34} height={58} fill={DOOR} stroke={LINE} strokeWidth={3.5} />
      <circle cx={163} cy={163} r={2.6} fill={FACE} />

      {visitors >= 1 && (
        <g transform="translate(14 152) scale(0.36)">
          <TangerineShape mood="curious" ripe={false} />
        </g>
      )}
      {visitors >= 2 && (
        <g transform="translate(44 164) scale(0.25)">
          <TangerineShape mood="plain" />
        </g>
      )}

      <g transform="translate(212 136) scale(0.56)">
        <TangerineShape mood={mood} />
      </g>
      {bubble && (
        <g transform="translate(250 84) scale(0.4)">
          <QuestionMarkBubble />
        </g>
      )}
    </svg>
  );
}
