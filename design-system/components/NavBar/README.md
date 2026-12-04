# NavBar

The top bar: brand, page links, the signed-in person and the theme picker, accent picker and light or dark toggle, all wired to ArenaRoot.

- Use it inside ArenaRoot; outside one the controls do nothing.
- Keep links to three or four. Room settings never live here; they belong to the host panel.
- The theme picker is a segmented control of radios. The accent swatches are radios too; the first, Theme default, clears the accent. The mode toggle is a pressed button.
- In a bar narrower than 600px the links and controls collapse behind a Menu button.

## Tokens

`surface`, `text`, `muted`, `hairline`, `border`, `accent`, `accent-fg`, `focus`, `font-display`, `radius-md`, `shadow-hard-sm`

## Use it

```html
<x-import component-from-global-scope="PokerArena.NavBar"></x-import>
```
