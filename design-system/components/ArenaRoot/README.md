# ArenaRoot

The provider every Poker Arena screen sits inside: it holds the theme, mode and accent and renders the .arena root with data-theme, data-mode and data-accent.

- Put exactly one ArenaRoot at the top of a screen. Nested roots are only for previews such as ThemeShowcase.
- Read and change the values with PokerArena.useArena() inside it; never set data-theme by hand on inner elements.
- It adds the reduced-motion shared class, so every component inside drops movement when the person asks for less motion.

## Tokens

`bg`, `text`, `font-ui`, `body-size`, `body-lh`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ArenaRoot" theme="felt" mode="dark"></x-import>
```
