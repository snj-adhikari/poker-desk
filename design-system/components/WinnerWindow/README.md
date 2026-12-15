# WinnerWindow

The round-end announcement: who won the pot and how many chips, with a Dismiss button.

- If the current person won it reads You won n chips!, with an Also line for co-winners. Otherwise it reads the winners' names joined with &, then the chip count.
- Opens as a modal dialog named Winner over a dimmed backdrop. It closes on Dismiss, a backdrop click, or after 5 s.
- Renders nothing when there are no winners. Pair it with Confetti.

## Tokens

`surface`, `text`, `muted`, `border`, `edge`, `shadow-hard`, `radius-xl`, `radius-md`, `font-display`, `display-sm-size`, `focus`

## Use it

```html
<x-import component-from-global-scope="PokerArena.WinnerWindow" currentUserId="sam"></x-import>
```
