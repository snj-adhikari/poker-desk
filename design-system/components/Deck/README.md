# Deck

The hand of cards a person votes with: a fieldset of real radio inputs, the hours deck by default: 1 2 3 5 8 13 21 34 ? and a coffee card.

- Arrow keys move between cards because they are real radios; do not add key handlers.
- The question mark reads as "Not sure" to screen readers; the coffee card is a stroke cup icon that reads as "Coffee break".
- The points deck is deck="fibonacci": 0 1 2 3 5 8 13 21 34 ?.
- Screen readers hear the unit from the deck: "1 hour", "2 hours", "5 points". Pass unit when you pass custom values.
- Cards fan a few degrees; the fan is off under reduced motion and at phone width.
- Lock the deck with disabled once the host reveals.

## Tokens

`card-face`, `card-fg`, `edge`, `accent-2`, `accent-2-fg`, `focus`, `text`, `shadow-hard`, `shadow-hard-sm`, `radius-card`, `font-num`, `ease-spring`, `ease-squash`, `dur-base`, `dur-slow`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Deck" deck="hours"></x-import>
```
