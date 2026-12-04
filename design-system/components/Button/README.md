# Button

Buttons for actions; primary is the one thing a view is for, with an ink edge and a drop shadow that presses down.

- One primary per view: Reveal cards, Start round, Create room.
- Danger is outlined (danger text and border on surface); confirm destructive actions in a Modal.
- Labels are verbs in sentence case: "Reveal cards", not "REVEAL".
- An icon-only button needs aria-label.

## Tokens

`accent`, `accent-hover`, `accent-fg`, `edge`, `shadow-button`, `surface`, `surface-2`, `text`, `border`, `danger`, `focus`, `radius-md`, `dur-fast`, `ease-out`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Button" variant="primary">Save</x-import>
```
