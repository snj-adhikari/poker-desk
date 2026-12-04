# Avatar

A generated face from a seed, drawn as inline SVG so it recolours with the theme.

- Seed with the person id, not their display name, so a rename keeps the face.
- Pass name when the avatar stands alone; beside a visible name, leave it out.
- No photos and no initials in the room: the faces keep the table playful and anonymous enough.

## Tokens

`card-face`, `card-fg`, `accent`, `accent-2`, `success`, `warning`, `card-back`, `low-fg`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Avatar" seed="Mia" size="lg"></x-import>
```
