# StartPanel

The pre-round card in the middle of the table: what is about to start, the first ticket and who is at the table.

- Dealer view: the primary Start ticket button sits at the top (Start round when there are no tickets), then the ticket count as the heading.
- Everyone else sees "The dealer will start the round shortly" and the same ticket and table summary, with no button.
- While starting, the button is disabled and a polite status line with a spinner appears; the region stays mounted so nothing jumps. Under reduced motion the spinner holds still.
- The table behind it is faded with FeltTable's `dimmed` prop, so the seats stay visible.
- The dealer is marked with a Badge; long tables show six people and "+N more".

## Tokens

`surface`, `text`, `muted`, `border`, `accent`, `radius-lg`, `radius-pill`, `shadow-soft`, `font-display`, `title-size`, `small-size`, `eyebrow-size`, `eyebrow-weight`, `space-1`, `space-2`, `space-3`, `space-4`, `space-5`

## Use it

```html
<x-import component-from-global-scope="PokerArena.StartPanel" isDealer="true" ticketCount="3"></x-import>
```
