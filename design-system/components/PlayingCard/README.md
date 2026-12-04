# PlayingCard

One estimate card, face up or down, with every state the table needs from vote to consensus.

- Before the reveal, everyone else sees only face-down or voted cards. Never show a value early, not even on hover.
- Voted, Selected, Consensus, High and Low always carry their word tag at md and lg; at xs and sm the Seat status line carries it.
- Flip all cards together at the reveal, 60 ms apart by seat index.

## Tokens

`card-face`, `card-fg`, `card-back`, `card-back-dot`, `edge`, `accent-2`, `accent-2-fg`, `focus`, `success-bg`, `success-fg`, `high-bg`, `high-fg`, `low-bg`, `low-fg`, `surface`, `text`, `shadow-hard`, `shadow-hard-sm`, `glow-consensus`, `radius-card`, `font-num`, `dur-flip`, `stagger`, `ease-in-out`, `ease-squash`, `ease-spring`

## Use it

```html
<x-import component-from-global-scope="PokerArena.PlayingCard" value="5" state="selected"></x-import>
```
