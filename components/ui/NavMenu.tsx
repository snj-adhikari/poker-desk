"use client"

import { useEffect, useId, useRef, useState } from "react"
import clsx from "clsx"
import { Menu, X } from "lucide-react"
import styles from "./NavMenu.module.css"
import utilStyles from "@/styles/utilities.module.css"

export function NavMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return
      if (panelRef.current?.querySelector('[aria-expanded="true"]')) return
      setOpen(false)
      triggerRef.current?.focus()
    }
    function onPointer(e: MouseEvent) {
      const target = e.target as Node
      if (
        !panelRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onPointer)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onPointer)
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={clsx(styles.burger, utilStyles.focusRing)}
        aria-expanded={open}
        aria-controls={id}
        aria-label="Menu"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          <X size={22} aria-hidden="true" />
        ) : (
          <Menu size={22} aria-hidden="true" />
        )}
      </button>
      <div
        id={id}
        ref={panelRef}
        className={styles.panel}
        data-open={open}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false)
        }}
      >
        {children}
      </div>
    </>
  )
}
