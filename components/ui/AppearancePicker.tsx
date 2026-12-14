"use client"

import { useSyncExternalStore } from "react"
import {
  ACCENTS,
  ACCENT_KEY,
  THEMES,
  THEME_KEY,
  type Accent,
  type Theme,
} from "@/lib/appearance"
import { Select } from "./Select"

type Attr = "theme" | "accent"

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-accent"],
  })
  return () => observer.disconnect()
}

function useHtmlAttr(attr: Attr, fallback: string) {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset[attr] ?? fallback,
    () => fallback,
  )
}

function apply(attr: Attr, key: string, value: string) {
  const set = () => {
    document.documentElement.dataset[attr] = value
    localStorage.setItem(key, value)
  }
  if (document.startViewTransition) document.startViewTransition(set)
  else set()
}

interface PickerProps<T extends string> {
  label: string
  value: T
  options: readonly T[]
  onChange: (value: T) => void
  className?: string
}

function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: PickerProps<T>) {
  return (
    <Select
      inline
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className={className}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </Select>
  )
}

export function ThemePicker({ className }: { className?: string }) {
  const value = useHtmlAttr("theme", "felt") as Theme
  return (
    <Picker
      label="Theme"
      value={value}
      options={THEMES}
      onChange={(v) => apply("theme", THEME_KEY, v)}
      className={className}
    />
  )
}

export function AccentPicker({ className }: { className?: string }) {
  const value = useHtmlAttr("accent", "pink") as Accent
  return (
    <Picker
      label="Accent"
      value={value}
      options={ACCENTS}
      onChange={(v) => apply("accent", ACCENT_KEY, v)}
      className={className}
    />
  )
}
