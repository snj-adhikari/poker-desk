import clsx from "clsx"
import { avatarDataUri } from "@/lib/avatar-render"
import styles from "./Avatar.module.css"

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl"

interface AvatarProps {
  seed?: string
  style?: string | null
  name?: string
  size?: AvatarSize
  className?: string
}

function hashSeed(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return Math.abs(h)
}

const palettes = [
  { bg: "var(--accent)", fg: "var(--accent-fg)" },
  { bg: "var(--accent-2)", fg: "var(--accent-2-fg)" },
  { bg: "var(--success-bg)", fg: "var(--success-fg)" },
  { bg: "var(--live-bg)", fg: "var(--live-fg)" },
  { bg: "var(--high-bg)", fg: "var(--high-fg)" },
  { bg: "var(--low-bg)", fg: "var(--low-fg)" },
]

const sizeMap: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
}

export function Avatar({
  seed,
  style,
  name,
  size = "md",
  className,
}: AvatarProps) {
  const key = seed ?? name ?? "?"
  const palette = palettes[hashSeed(key) % palettes.length]
  const dim = sizeMap[size]
  const initial = key.charAt(0).toUpperCase()
  const fontSize = Math.round(dim * 0.4)
  const uri = avatarDataUri(seed, style)

  return (
    <span
      className={clsx(styles.avatar, styles[size], className)}
      role={name ? "img" : "presentation"}
      aria-label={name}
    >
      {uri ? (
        // The SVG is generated locally from validated style and seed, never injected as markup.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={uri} width={dim} height={dim} alt="" />
      ) : (
        <svg
          width={dim}
          height={dim}
          viewBox={`0 0 ${dim} ${dim}`}
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx={dim / 2} cy={dim / 2} r={dim / 2} fill={palette.bg} />
          <text
            x="50%"
            y="50%"
            dominantBaseline="central"
            textAnchor="middle"
            fontSize={fontSize}
            fontWeight="600"
            fontFamily="var(--font-ui)"
            fill={palette.fg}
          >
            {initial}
          </text>
        </svg>
      )}
    </span>
  )
}
