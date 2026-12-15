# ResultsPopup

The numbers after a reveal: mean, median, spread, agreement, per-role extremes, outliers, argued points and chip bonuses.

- Replaces the raw stats panel after reveal. Missing numbers show as —.
- Agreement is the word Agreed in `success-fg` or Conflict in `warning`; colour is never the only signal.
- High and Low lists name people without verdicts; the Argued points list shows each re-vote as name → value.
- Chip bonuses appear only once the ticket is finalised, as name +n — reason.

## Tokens

`text`, `muted`, `success-fg`, `warning`, `font-num`, `title-size`, `eyebrow-size`, `eyebrow-weight`, `small-size`, `space-1`, `space-3`, `space-5`

## Use it

```html
<x-import component-from-global-scope="PokerArena.ResultsPopup" finalised="true"></x-import>
```
