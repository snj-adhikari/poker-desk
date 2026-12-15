# ChipFlight

Discs that fly between a seat and the pot when a blind goes in or a pot pays out.

- Blind in: when a seat first votes, 2 discs in that person's chip colour fly from that seat to the pot. Seats that vote together start 120 ms apart; discs within a seat start 90 ms apart.
- Pay out: when the round reveals, the pot discs first recolour to their recipients' colours (350 ms), then up to 6 discs per recipient fly from the pot to that person's stack in their own colour. With several winners the pot is split into portions, one colour each. On a refund every voter gets the blind back in their own colour. Balances settle when the last disc lands.
- Discs are the 26px 3D disc of ChipStack, `pointer-events: none`, and removed when they finish or when the table unmounts.
- Only `transform` and `opacity` animate in flight (Web Animations API, 650 ms, `cubic-bezier(.3,.7,.3,1)`), so a flight never moves layout. The pot recolour is a colour-only transition.
- The table is found by markers: `data-seat` on each seat and `data-chip-pot` on the pot ring.
- Reduced motion: no disc flies and the recolour is instant. The pot and balances update at once.
- Flights are decoration; the balance label and the delta badge carry the result in text.

## Tokens

`radius-pill`

## Use it

Not a component: the `useChipFlights` hook draws `.ChipFlight_flyer` discs (`.ChipStack_disc` look) inside the table. The preview shows the same flight.

```html
<x-import component-from-global-scope="PokerArena.ChipPot" pot="6"></x-import>
```
