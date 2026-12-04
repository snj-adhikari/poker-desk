import clsx from "clsx"
import styles from "./Button.module.css"
import utilStyles from "@/styles/utilities.module.css"

type Variant = "primary" | "secondary" | "ghost" | "danger"
type Size = "sm" | "md" | "lg"

interface ButtonBaseProps {
  variant?: Variant
  size?: Size
  icon?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

type ButtonAsButton = ButtonBaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined
  }

type ButtonAsAnchor = ButtonBaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string
  }

type ButtonProps = ButtonAsButton | ButtonAsAnchor

export function Button({
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  const cls = clsx(
    styles.button,
    styles[variant],
    styles[size],
    utilStyles.focusRing,
    className,
  )

  if ("href" in rest && rest.href !== undefined) {
    const { href, ...anchorRest } = rest as ButtonAsAnchor
    return (
      <a href={href} className={cls} {...anchorRest}>
        {icon && <span className={styles.icon}>{icon}</span>}
        {children}
      </a>
    )
  }

  const { disabled, type = "button", ...btnRest } = rest as ButtonAsButton
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={disabled}
      className={cls}
      {...btnRest}
    >
      {icon && <span className={styles.icon}>{icon}</span>}
      {children}
    </button>
  )
}
