"use client"

import { useState } from "react"
import Link, { type LinkProps } from "next/link"

type Props<T> = LinkProps<T> &
  Omit<React.ComponentPropsWithoutRef<"a">, keyof LinkProps<T>>

/** Prefetches on hover or focus only: viewport prefetches are refetched by every router.refresh(). */
export function HoverPrefetchLink<T>({
  onMouseEnter,
  onFocus,
  ...props
}: Props<T>) {
  const [intent, setIntent] = useState(false)
  return (
    <Link
      {...props}
      prefetch={intent ? null : false}
      onMouseEnter={(event) => {
        setIntent(true)
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        setIntent(true)
        onFocus?.(event)
      }}
    />
  )
}
