# ChipStack

A chip balance drawn as individual 3D discs stacked upward, with the number beneath and an optional change badge.

- Each disc is CSS only: a tilted elliptical top face with edge notches, a ringed centre and a ribbed side with visible thickness. Discs rise by their thickness, so every disc can be counted.
- Discs are chosen greedily: 100, 25, 5, 1. 137 chips is one 100, one 25, two 5s and two 1s. The top disc shows its value (hidden in `compact`).
- At most 7 discs are drawn; any further discs are counted as `+n` beside the stack. The label always shows the full balance.
- Colour belongs to a person, not a denomination. `owner` (a user id) tints every disc with that person's chip colour, stable across rounds and tickets. With no owner the discs are a neutral grey.
- `owners` draws one disc per entry, each in that person's colour, for example the pot while voting (one disc per voter). When there are more than 7, the visible discs are sampled so every owner still shows. Discs recolour with a 350 ms colour transition when `owners` changes.
- `compact` shrinks the discs from 26px to 18px wide and thins them, for beside a Seat avatar. Seat passes `chips`, `chipDelta` and `chipOwner` to it.
- `delta` shows `+n` in `success` or `-n` in `danger` above the stack and fades over 2 s. Zero or undefined shows nothing.
- Chip colours are fixed game-piece colours, not theme tokens, so a person's chips read the same in every theme and mode.
- The discs are `aria-hidden`; the label carries the balance as text and the delta badge carries its sign as text.
- Reduced motion: the badge stops fading, stays visible, then is hidden after 2 s; disc recolours switch at once.

## Tokens

`muted`, `success`, `danger`, `eyebrow-size`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ChipStack" balance="137" owner="sam" delta="12"></x-import>
```
