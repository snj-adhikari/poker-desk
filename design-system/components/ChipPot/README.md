# ChipPot

The pot at the table centre: a dashed ring holding a ChipStack, and the landing spot for every chip flight.

- Sits above the table prompt in `FeltTable` when `pot` is set, and is marked `data-chip-pot` so flights can find it.
- The ring is 56px wide with a 2px dashed border and stays on screen at 0 chips, empty, so blind flights always have a target.
- Pot size is the number of blind voters times the blind of 2 chips; it is drawn with the standard ChipStack (not compact).
- The ring is named for screen readers: Pot: n chips.

## Tokens

`text`, `space-2`, `radius-pill`, `table`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ChipPot" pot="12"></x-import>
```
