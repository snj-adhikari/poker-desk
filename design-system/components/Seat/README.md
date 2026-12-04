# Seat

One person at the table: their card slot, face, name and a status line in words.

- The status line always says the state in words: Waiting, Thinking, Voted, Away, or the result.
- Thinking dots are decoration; the word Thinking is the signal.
- Pass index so the reveal flips seats in order.

## Tokens

`text`, `muted`, `border`, `accent`, `accent-fg`, `accent-2`, `accent-2-fg`, `edge`, `radius-pill`, `radius-sm`, `stagger`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Seat" name="Theo" state="voted"></x-import>
```
