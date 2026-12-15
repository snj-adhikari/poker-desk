"use client"

import { createContext, type ReactNode } from "react"
import type { ChipColour } from "@/lib/chip-colour"

export const ChipColoursContext = createContext<
  ReadonlyMap<string, ChipColour> | undefined
>(undefined)

export function ChipColours({
  colours,
  children,
}: {
  colours?: ReadonlyMap<string, ChipColour>
  children: ReactNode
}) {
  return (
    <ChipColoursContext.Provider value={colours}>
      {children}
    </ChipColoursContext.Provider>
  )
}
