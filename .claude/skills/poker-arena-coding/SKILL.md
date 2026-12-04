---
name: poker-arena-coding
description: Coding standards, styling rules, animation patterns and component conventions for the Poker Arena / poker-desk project.
---

# Poker Arena coding skill

Source of truth files in this repo:

- `ai/factory/design/design-tokens.css` — raw token values and `@property` registrations
- `ai/factory/design/design-tokens.json` — token metadata
- `ai/factory/design/design-motion.json` — motion entry specs
- `ai/factory/design/components.md` — component APIs, variants, shared classes, token lists
- `styles/tokens.css` — **generated output, never hand-edit**; a drop-in copy of `design-tokens.css`

## Next.js

Stack: Next.js 16, App Router, Turbopack, TypeScript strict, React 19, React Compiler on.

**Server components first.** Default every file to a server component. Add `"use client"` only at leaf components that need interactivity, browser APIs, or hooks — never on a layout or page wrapper that could stay on the server.

**Server actions for mutations.** Validate with Zod, check auth before any data write. Never trust server action inputs as safe.

**Cache Components and `use cache`.** Annotate server components that fetch shareable, non-user-specific data with `use cache`. Wrap dynamic parts in `<Suspense>` so the static shell streams immediately.

**Typed routes.** Use the `Route` type from `next` for all `<Link href>` values (`typedRoutes: true` in `next.config.ts`). Never pass a bare string where a `Route` is expected.

**Images and fonts.** Use `next/image` for all images. No web fonts in P0 — system stack only. When fonts are added, use `next/font` exclusively; never link Google Fonts or any external font URL.

**Metadata.** Export `metadata` or `generateMetadata` from every `page.tsx`. Never set `<title>` or `<meta>` via `<head>` JSX.

**Route segments.** Add `loading.tsx` and `error.tsx` per segment when the data fetch can be slow or fail.

**React Compiler is on.** Do not add manual `useMemo` or `useCallback` unless you have a measured performance reason. The compiler handles memoisation.

**Middleware** lives in `proxy.ts` at the project root (Next.js 16+ convention, not `middleware.ts`).

**Turbopack limits (Lightning CSS).** `composes` works only between `.module.css` files. Only the `:global(...)` function form works — never `@global {}` block form. `@value`, `:import` and `:export` are not supported. Keep all `@property` registrations in `styles/tokens.css` (global scope); `@property` names are not module-scoped.

No webpack config anywhere. No `postcss.config.mjs`.

See also: `../react-best-practices/SKILL.md` and `../composition-patterns/SKILL.md`.

## Styling

**Native CSS only.** CSS Modules: one `Component.module.css` beside each `components/ui/Component.tsx`. No Tailwind, shadcn styling, Sass, Motion library, cva.

**Behaviour / a11y:** `radix-ui`. Toast: `sonner`. Mode: `next-themes`. Class joining: `clsx`. Variants: module class lookup (`styles[variant]`), camelCase class names.

**Token contract:**

| Attribute | Purpose |
|---|---|
| `data-theme="arena"` | Activates the arena palette |
| `data-mode="light\|dark"` | Activates light or dark overrides (`next-themes`, `attribute="data-mode"`) |
| `data-accent="default"` | Activates the default accent preset |

Raw values (`--arena-*`, hex) live **only** in `styles/tokens.css`. Components read **semantic tokens only** (e.g. `--color-bg`, `--color-accent`). Never put a raw hex or `--arena-*` name inside a component or page CSS file.

`styles/tokens.css` is generated — never hand-extend its structure. If a token is missing, add it in the design source (`ai/factory/design/design-tokens.css`) and regenerate.

**Class names:** camelCase (`styles.root`, `styles.primary`, `styles.focusRing`). Match component names to the design canvas names in `components.md` exactly.

**`composes`:** only from `styles/utilities.module.css` (`.focusRing`, `.cardShadow`, `.visuallyHidden`, `.truncate`). Use the alias `@/styles/utilities.module.css`; fall back to a relative path if the alias fails in a test.

**`:global()`:** function form only — `:global(.someClass)`. Never the block form.

**No CSS comments** anywhere: no `//`, no `/* */`, no `/** */` in any `.css` file.

**Browser support:** last 2 Chrome, Edge, Safari, Firefox. `browserslist` controls Lightning CSS down-levelling.

| Feature | Rule |
|---|---|
| nesting, `color-mix()`, `clamp()`, `light-dark()`, container queries, `:focus-visible`, `@layer`, `@property`, `linear()`, `@starting-style`, `transition-behavior: allow-discrete`, same-document View Transitions | Use freely (`light-dark()` needs `color-scheme`) |
| `@function` | Chrome/Edge 139+ — plain custom property first, then inside `@supports (width: --probe())` guard |
| `popover="hint"`, `closedby`, `if()`, `interpolate-size`, `text-wrap: pretty` | `@supports` / progressive only |
| anchor positioning | `@supports (anchor-name: --a) and (position-area: top)` |
| scroll-driven animations | Optional, guarded |

## Animation

**Every animation and transition has a `prefers-reduced-motion: reduce` block** in the same module CSS file. No exceptions.

**`@property` registrations** (`--lift`, `--squash`, `--flip`, `--burst`, `--i`) live in `styles/tokens.css` (global scope). Components reference them directly.

**Stagger pattern:** `--i` is an `<integer>` custom property that inherits. Set `style={{ "--i": index }}` on each item. Delay: `calc(var(--i) * var(--stagger))`.

**`@starting-style` + `transition-behavior: allow-discrete`** for enter/exit transitions. Confirm Radix unmount timing: use `data-state` keyframes when `@starting-style` fires before Radix mounts the element.

**View Transitions** for page and mode transitions. Wrap mode toggle in `document.startViewTransition?.()` (optional chain — no-op in browsers that don't support it). Reduced-motion crossfade: `animation-duration: var(--dur-crossfade)` on `::view-transition-group(*)`.

**`@function` fallback pattern:**

```css
/* plain custom property always present */
--my-shadow: var(--shadow-hard);

/* @function version for browsers that support it */
@supports (width: --probe()) {
  @function --my-shadow(--elevation: 1) {
    result: /* ... */;
  }
}
```

**`canvas-confetti`** (not installed in P0): when added, always pass `disableForReducedMotion: true`.

**Motion entries** are defined in `ai/factory/design/design-motion.json`. Match durations, easings and techniques exactly:

| Entry | Duration | Easing | Technique |
|---|---|---|---|
| anticipation-lift | 300 ms | `--ease-spring` | `@property` |
| card-pick-squash | 320 ms | `--ease-squash` | `@property` |
| staggered-flip | 420 ms | `--ease-in-out` | `@property` + view-transition |
| reveal-countdown | 3000 ms | `--ease-out` | `@starting-style` |
| consensus-confetti | 1400 ms | `--ease-out` | `@property` |
| throwable-arc | 900 ms | `cubic-bezier(.33,0,.67,1)` | `offset-path` |
| toast-in-out | 180 ms | `--ease-out` | `@starting-style` |
| modal-open | 180 ms | `--ease-out` | `@starting-style` |
| argue-panel-slide | 320 ms | `--ease-out` | `@starting-style` |
| page-transition | 260 ms | `--ease-out` | view-transition |

## Components

**Pages compose only `components/ui`.** No one-off styled markup in page files. Page module CSS is grid/spacing/layout only, tokens only.

**Component names and prop names mirror `components.md` exactly.** If the design canvas calls it `Badge` with `tone` prop, the component is `Badge` with `tone` prop.

**Ref-forwarding:** React 19 `ref` prop — no `forwardRef` wrapper needed. Merge `className` with `clsx`.

**`asChild` pattern** via Radix `Slot` — when `asChild` is true, the component renders its single child element, merging props and classes onto it.

**Shared classes** (`focusRing`, `cardShadow`, `hardShadow`, `hardShadowSm`, `pressed`, `pill`, `visuallyHidden`) come from `styles/utilities.module.css`. Compose, never copy.

**After any UI change**, verify in `/dev/ui` (light and dark). The page renders all component variants and is hidden in production (`notFound()` when `VERCEL_ENV === 'production'`).

## Testing

**Unit tests:** vitest + jsdom + `@testing-library/react`. Config: `vitest.config.mts`. Setup: `@testing-library/jest-dom/vitest` in `vitest.setup.ts`. CSS modules use `classNameStrategy: 'non-scoped'` so class names are readable in tests.

**E2E tests:** Playwright, chromium only, `testDir: 'e2e'`. Run with `pnpm e2e`. The web server builds and starts the production bundle (`pnpm build && pnpm start`) — tests run against the real output.

**What to test:**
- Unit: component variants, prop combinations, ARIA attributes, class name application
- E2E: critical user flows, page headings, `data-theme`/`data-mode`/`data-accent` attributes, mode toggle

## Hard rules

- No raw hex and no `--arena-*` token outside `styles/tokens.css`
- No comments in any CSS file
- No Tailwind, shadcn, cva, Sass, Motion library in deps or source
- No web fonts — system stack only in P0
- Every `@function` use has a plain custom-property fallback and an `@supports` guard
- Every animated/transitioned module CSS has its own `prefers-reduced-motion` block
- `//` comments: one line max, default none; multi-line must use `/** */`
- Never reference a ticket key in a code comment
