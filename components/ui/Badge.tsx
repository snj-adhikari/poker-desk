import clsx from "clsx"
import styles from "./Badge.module.css"
import utilStyles from "@/styles/utilities.module.css"

type Tone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "live"
  | "invite-only"
  | "public"
  | "high"
  | "low"

interface BadgeProps {
  tone?: Tone
  icon?: false
  className?: string
  children?: React.ReactNode
}

const toneClass: Record<Tone, string> = {
  neutral: styles.neutral,
  success: styles.success,
  warning: styles.warning,
  danger: styles.danger,
  live: styles.live,
  "invite-only": styles.inviteOnly,
  public: styles.publicTone,
  high: styles.high,
  low: styles.low,
}

const defaultLabel: Record<Tone, string> = {
  neutral: "Info",
  success: "Success",
  warning: "Warning",
  danger: "Danger",
  live: "Voting now",
  "invite-only": "Invite only",
  public: "Public",
  high: "High",
  low: "Low",
}

export function Badge({ tone = "neutral", className, children }: BadgeProps) {
  return (
    <span
      className={clsx(
        styles.badge,
        toneClass[tone],
        utilStyles.pill,
        className,
      )}
    >
      {children ?? defaultLabel[tone]}
    </span>
  )
}
