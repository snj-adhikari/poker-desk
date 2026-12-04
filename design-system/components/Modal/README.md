# Modal

A dialog for one focused task or confirmation, with a title, body and footer actions.

- Use for confirmations and short forms. Room settings for admins never open in a modal inside the room.
- Open, it is a native modal dialog: focus is trapped, the page behind is inert, Esc calls onClose and focus returns to the trigger.
- Pass inline for previews and artboards: it renders in flow and never moves focus.

## Tokens

`surface`, `text`, `edge`, `hairline`, `surface-2`, `shadow-hard`, `radius-xl`, `radius-md`, `font-display`, `dur-base`, `ease-out`

## Use it

```html
<x-import component-from-global-scope="PokerArena.Modal" open="true" title="End this room?"></x-import>
```
