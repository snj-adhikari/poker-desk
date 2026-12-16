# StartPanel

The pre-round card in the middle of the table: what is about to start, the first ticket and who is at the table.

- Summary on top for everyone: the heading (Start the round with N tickets for the dealer, N tickets queued for others), the first ticket, then who is at the table.
- Dealer view: the primary Start ticket button sits at the bottom (Start round when there are no tickets) and takes focus on mount.
- Everyone else sees "The dealer will start the round shortly" at the bottom in the button's place.
- While starting, the button stays focused but ignores clicks (`aria-disabled`) and a polite status line with a spinner appears above it; the region stays mounted so nothing jumps. Under reduced motion the spinner holds still.
- The table behind it is covered by FeltTable's `dimmed` overlay: the `--muted` token at 50% opacity over the whole felt. Add `loading` (non-dealers waiting, dealer start in flight) for a slow shimmer across the overlay; under reduced motion the overlay stays static.
- The dealer is marked with a Badge; long tables show six people and "+N more".

## Tokens

`surface`, `text`, `muted`, `border`, `accent`, `radius-lg`, `radius-pill`, `shadow-soft`, `font-display`, `title-size`, `small-size`, `eyebrow-size`, `eyebrow-weight`, `space-1`, `space-2`, `space-3`, `space-4`, `space-5`

## Use it

```html
<x-import component-from-global-scope="PokerArena.StartPanel" isDealer="true" ticketCount="3"></x-import>
```
