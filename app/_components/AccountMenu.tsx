"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { Avatar } from "@/components/ui/Avatar"
import { authClient } from "@/lib/auth-client"
import { useRouter } from "next/navigation"
import styles from "./NavAccount.module.css"

interface Props {
  name: string
  avatarSeed?: string
  avatarStyle?: string | null
}

export function AccountMenu({ name, avatarSeed, avatarStyle }: Props) {
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    function onPointer(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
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

  async function signOut() {
    setSigningOut(true)
    await authClient.signOut()
    router.push("/")
    router.refresh()
  }

  return (
    <div className={styles.wrap}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar
          seed={avatarSeed}
          style={avatarStyle ?? undefined}
          name={name}
          size="sm"
        />
        <span className={styles.triggerLabel}>Account</span>
        <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
      </button>
      {open && (
        <div ref={menuRef} role="menu" className={styles.menu}>
          <div className={styles.menuName} role="presentation">
            {name}
          </div>
          <Link
            href="/spaces"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => setOpen(false)}
          >
            Spaces
          </Link>
          <Link
            href="/me"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => setOpen(false)}
          >
            Me
          </Link>
          <div className={styles.menuDivider} role="separator" />
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            disabled={signingOut}
            onClick={signOut}
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  )
}
