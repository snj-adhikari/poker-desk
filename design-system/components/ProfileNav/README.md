# ProfileNav

The profile area's section navigation: a left sidebar on desktop that becomes a scrolling tab strip on mobile.

- One link per section (Account, Chips, Rounds and stats, Charts, Spaces); each is its own route, so every section is linkable.
- The active link has `aria-current="page"` and the live tint.
- Under 48rem the list turns into a single horizontal row that scrolls; links keep a 44px target.

## Tokens

`surface`, `surface-2`, `hairline`, `muted`, `text`, `live-bg`, `live-fg`, `radius-lg`, `radius-md`, `dur-fast`, `ease-out`, `space-1`, `space-2`, `space-4`, `focus`

## Use it

App component in `app/me`; no `PokerArena` bundle export yet, so there is no `x-import` preview.
