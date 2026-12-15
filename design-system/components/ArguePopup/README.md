# ArguePopup

The argue step after a reveal: re-vote with a card, enter custom hours, or stay with your card.

- Cards are a labelled group of toggle buttons; the chosen one has `aria-pressed`. Numeric values come first, then ?, coffee and the rest.
- `unit="hours"` adds a Custom hours field (0.5 to 999) with a Use button.
- Stay keeps the current card. The dealer also gets Close argue; once closed the popup reads Argue phase closed. and the dealer gets Done.
- Every control is disabled while a choice is saving (`pending`).

## Tokens

`surface`, `surface-2`, `text`, `muted`, `border`, `accent`, `radius-lg`, `radius-md`, `font-num`, `body-size`, `small-size`, `dur-fast`, `focus`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ArguePopup" unit="hours" isDealer="true"></x-import>
```
