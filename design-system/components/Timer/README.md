# Timer

A round timer showing minutes and seconds, turning to the warning style with the word Low near the end.

- Timers are off by default; the host turns them on per room.
- Announce at 30 and 10 seconds through the page aria-live region, not every second.

## Tokens

`surface`, `text`, `border`, `warning`, `font-num`, `radius-pill`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Timer" seconds="95"></x-import>
```
