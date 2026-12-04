"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import clsx from "clsx"
import styles from "./ModeToggle.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface ModeToggleProps {
  className?: string
}

const noopSubscribe = () => () => {}

function startViewTransition(fn: () => void) {
  if (document.startViewTransition) document.startViewTransition(fn)
  else fn()
}

export function ModeToggle({ className }: ModeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )

  if (!mounted) {
    return (
      <span className={clsx(styles.toggle, className)} aria-hidden="true" />
    )
  }

  const isDark = resolvedTheme === "dark"

  return (
    <button
      type="button"
      onClick={() =>
        startViewTransition(() => setTheme(isDark ? "light" : "dark"))
      }
      className={clsx(styles.toggle, utilStyles.focusRing, className)}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
    >
      {isDark ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  )
}
