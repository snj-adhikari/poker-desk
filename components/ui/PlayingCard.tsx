import clsx from "clsx"
import Image from "next/image"
import { cardFace, type GeneratedCard } from "@/lib/cards"
import type { SuitPalette } from "@/lib/player-suit"
import type { Unit } from "@/lib/types"
import styles from "./PlayingCard.module.css"
import utilStyles from "@/styles/utilities.module.css"

export type PlayingCardState =
  | "face-down"
  | "default"
  | "hover"
  | "selected"
  | "focus"
  | "voted"
  | "revealed"
  | "consensus"
  | "high"
  | "low"

interface PlayingCardProps {
  value?: string
  state?: PlayingCardState
  size?: "xs" | "sm" | "md" | "lg"
  index?: number
  unit?: Unit
  suit?: SuitPalette
  onClick?: () => void
  className?: string
}

const TAG: Partial<Record<PlayingCardState, string>> = {
  voted: "Voted",
  selected: "Selected",
  consensus: "Consensus",
  high: "High",
  low: "Low",
}

const MOTIF: Record<GeneratedCard["motif"], React.ReactNode> = {
  waves: (
    <path
      d="M0 10q5-6 10 0t10 0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  ),
  stars: <path d="M10 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor" />,
  rings: (
    <circle
      cx="10"
      cy="10"
      r="5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    />
  ),
  leaves: (
    <path d="M4 16C4 8 10 4 16 4 16 12 12 16 4 16z" fill="currentColor" />
  ),
  chevrons: (
    <path
      d="M3 7l7 6 7-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  dots: <circle cx="10" cy="10" r="3" fill="currentColor" />,
}

const plate = { fill: "var(--card-face)", stroke: "var(--edge)" }

/** Generated face from the motif tiles, so a custom value always gets the same design. */
function GeneratedArt({ card }: { card: GeneratedCard }) {
  const id = `g${card.index}p`
  const motif = MOTIF[card.motif]
  const tile = {
    grid: [20, 20, motif],
    diagonal: [20, 20, motif],
    bold: [
      34,
      34,
      <g key="b" transform="scale(1.7)">
        {motif}
      </g>,
    ],
    brick: [
      20,
      40,
      <>
        {motif}
        <g transform="translate(10 20)">{motif}</g>
        <g transform="translate(-10 20)">{motif}</g>
      </>,
    ],
  } as const satisfies Record<
    GeneratedCard["pattern"],
    readonly [number, number, React.ReactNode]
  >
  const [width, height, content] = tile[card.pattern]
  return (
    <svg
      className={styles.art}
      viewBox="0 0 100 140"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id={id}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          patternTransform={
            card.pattern === "diagonal" ? "rotate(45)" : undefined
          }
          color={card.foreground}
        >
          {content}
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="98"
        height="138"
        rx="10"
        fill={card.background}
      />
      <rect x="1" y="1" width="98" height="138" rx="10" fill={`url(#${id})`} />
      <rect
        x="18"
        y="40"
        width="64"
        height="62"
        rx="10"
        strokeWidth="2"
        style={plate}
      />
      <rect
        x="5"
        y="5"
        width="18"
        height="30"
        rx="5"
        strokeWidth="1.5"
        style={plate}
      />
      <rect
        x="77"
        y="105"
        width="18"
        height="30"
        rx="5"
        strokeWidth="1.5"
        style={plate}
      />
    </svg>
  )
}

const stateClass: Record<PlayingCardState, string | undefined> = {
  "face-down": styles.down,
  default: undefined,
  hover: styles.hover,
  selected: styles.selected,
  focus: styles.focus,
  voted: styles.down,
  revealed: styles.revealed,
  consensus: clsx(styles.revealed, styles.consensus),
  high: clsx(styles.revealed, styles.high),
  low: clsx(styles.revealed, styles.low),
}

export function PlayingCard({
  value,
  state = "default",
  size = "md",
  index,
  unit = "hours",
  suit,
  onClick,
  className,
}: PlayingCardProps) {
  const hidden = state === "face-down" || state === "voted"
  const face =
    value !== undefined && !hidden ? cardFace(value, unit) : undefined
  const tag = TAG[state]
  const Root = onClick ? "button" : "span"
  const suitVars = suit
    ? ({
        "--card-back": suit.back,
        "--card-back-dot": suit.backDot,
      } as React.CSSProperties)
    : undefined
  const pipLayout = face?.art !== undefined && face.counted && !face.hasPlate

  return (
    <Root
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? state === "selected" : undefined}
      role={onClick ? undefined : "img"}
      aria-label={
        face
          ? `${face.ariaLabel}${tag ? `, ${tag}` : ""}`
          : (tag ?? "Face-down card")
      }
      className={clsx(
        styles.root,
        styles[size],
        stateClass[state],
        face?.special && styles.special,
        onClick && utilStyles.focusRing,
        className,
      )}
      style={
        index === undefined
          ? suitVars
          : ({ "--i": index, ...suitVars } as React.CSSProperties)
      }
    >
      <span className={styles.inner} aria-hidden="true">
        <span className={clsx(styles.face, pipLayout && styles.pipFace)}>
          {pipLayout ? (
            <>
              <span className={styles.pipRank}>
                {face!.rank}
                {suit && (
                  <span
                    className={styles.suitMark}
                    style={{ color: suit.accent }}
                  >
                    {suit.symbol}
                  </span>
                )}
              </span>
              <span className={styles.pipArtWrap}>
                <Image
                  src={face!.art!}
                  alt=""
                  fill
                  unoptimized
                  sizes="88px"
                  className={styles.art}
                />
              </span>
              <span className={styles.pipHours}>{face!.short}</span>
            </>
          ) : (
            <>
              {face?.art && !pipLayout && (
                <Image
                  src={face.art}
                  alt=""
                  fill
                  unoptimized
                  sizes="88px"
                  className={styles.art}
                />
              )}
              {face?.generated && <GeneratedArt card={face.generated} />}
              {face?.art && face.hasPlate && face.counted && (
                <>
                  <span className={styles.corner}>
                    {face.rank}
                    {suit && (
                      <span
                        className={styles.suitMark}
                        style={{ color: suit.accent }}
                      >
                        {suit.symbol}
                      </span>
                    )}
                  </span>
                  <span className={clsx(styles.corner, styles.cornerBr)}>
                    {face.rank}
                  </span>
                </>
              )}
              {face?.generated && (
                <>
                  <span className={styles.corner}>
                    {face.rank}
                    {suit && (
                      <span
                        className={styles.suitMark}
                        style={{ color: suit.accent }}
                      >
                        {suit.symbol}
                      </span>
                    )}
                  </span>
                  <span className={clsx(styles.corner, styles.cornerBr)}>
                    {face.rank}
                  </span>
                </>
              )}
              {face?.counted && (face.art || face.generated) && (
                <span className={styles.plate}>
                  <span className={styles.amount}>{face.short}</span>
                </span>
              )}
            </>
          )}
        </span>
        <span className={styles.back} />
      </span>
      {tag && (
        <span
          className={clsx(styles.tag, styles[`tag${tag}`], utilStyles.pill)}
        >
          {tag}
        </span>
      )}
    </Root>
  )
}
