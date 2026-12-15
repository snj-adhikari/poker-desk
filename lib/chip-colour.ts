import type { CSSProperties } from "react"
import { hashUserId } from "./player-suit"

export interface ChipColour {
  face: string
  edge: string
  rim: string
}

const HUES = [0, 24, 46, 84, 142, 172, 198, 222, 256, 284, 312, 338]

const at = (hue: number): ChipColour => ({
  face: `hsl(${hue} 62% 46%)`,
  edge: `hsl(${hue} 62% 28%)`,
  rim: `hsl(${hue} 80% 86%)`,
})

export const CHIP_PALETTE: ChipColour[] = HUES.map(at)

export const NEUTRAL_CHIP: ChipColour = {
  face: "hsl(40 10% 56%)",
  edge: "hsl(40 10% 34%)",
  rim: "hsl(40 30% 90%)",
}

export const chipColourFor = (userId: string): ChipColour =>
  CHIP_PALETTE[hashUserId(userId) % CHIP_PALETTE.length]

export const chipVars = (colour: ChipColour) =>
  ({
    "--face": colour.face,
    "--edge": colour.edge,
    "--rim": colour.rim,
  }) as CSSProperties

export const ownerColour = (
  owner?: string,
  colours?: ReadonlyMap<string, ChipColour>,
) =>
  owner === undefined
    ? NEUTRAL_CHIP
    : (colours?.get(owner) ?? chipColourFor(owner))

export function assignChipColours(
  userIds: string[],
  slots: Record<string, number> = {},
): Map<string, ChipColour> {
  const result = new Map<string, ChipColour>()
  const taken = new Set<number>()
  for (const id of [...userIds].sort()) {
    const slot = slots[id]
    if (Number.isInteger(slot) && slot >= 0 && slot < CHIP_PALETTE.length) {
      if (taken.has(slot)) continue
      taken.add(slot)
      result.set(id, CHIP_PALETTE[slot])
    }
  }
  let next = 0
  for (const id of userIds) {
    if (result.has(id)) continue
    while (taken.has(next)) next++
    if (next < CHIP_PALETTE.length) {
      taken.add(next)
      result.set(id, CHIP_PALETTE[next])
    } else {
      result.set(id, chipColourFor(id))
    }
  }
  return result
}

export function visibleOwners(owners: string[], max: number) {
  if (owners.length <= max) return owners
  return Array.from(
    { length: max },
    (_, i) => owners[Math.floor((i * owners.length) / max)],
  )
}
