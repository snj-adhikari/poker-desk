# ChipStack

A chip balance as a stack of denomination discs with the number beneath and an optional change badge.

- Discs are chosen greedily: 100 black, 25 green, 5 red, 1 white. 137 chips is one black, one green, two red, two white.
- At most 7 discs are drawn; when more are needed the stack ends in a grey disc marked …. The label always shows the full balance.
- `compact` shrinks the discs from 20px to 14px and overlaps them more, for beside a Seat avatar. Seat passes `chips` and `chipDelta` to it.
- `delta` shows `+n` in `success` or `-n` in `danger` above the stack and fades over 2 s. Zero or undefined shows nothing.
- Disc colours are fixed game-piece colours, not theme tokens, so a denomination reads the same in every theme and mode.
- The discs are `aria-hidden`; the label carries the balance as text and the delta badge carries its sign as text.
- Reduced motion: the badge stops fading, stays visible, then is hidden after 2 s.

## Tokens

`muted`, `success`, `danger`, `eyebrow-size`, `radius-pill`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ChipStack" balance="137" delta="12"></x-import>
```
