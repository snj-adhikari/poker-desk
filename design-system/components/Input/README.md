# Input

A labelled text field with an optional hint and an error message tied to it by aria-describedby.

- Always a visible label; placeholders are examples, never labels.
- Errors say what to do: "Add a room name", not "Invalid".
- Error text pairs danger colour with an icon, never colour alone.

## Tokens

`surface`, `text`, `muted`, `border`, `danger`, `focus`, `radius-md`, `small-size`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Input" label="Room name" hint="Guests see this"></x-import>
```
