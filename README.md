# Poker Arena

Playful planning poker for Jira teams: live table, synchronised reveal, argue on conflict, estimates written back to Jira.

- Production: https://poker-desk-pi.vercel.app
- Design system: [design-system/](design-system/README.md), the [Design System artifact](https://claude.ai/artifact/DRsrhNRBmoWxZp8EvS5CLp) and the [canvas](https://claude.ai/artifact/6BFcAG61pys8t6zrLMYT4W); rendered at `/design-system` and published at https://poker-arena-design.pages.dev
- Coding standards: [.claude/skills/poker-arena-coding/SKILL.md](.claude/skills/poker-arena-coding/SKILL.md)

## Develop

```sh
pnpm install
pnpm dev
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm e2e
```
