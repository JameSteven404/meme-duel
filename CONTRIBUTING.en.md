# Contributing to Meme Duel

🇻🇳 [Tiếng Việt](CONTRIBUTING.md) · 🇬🇧 English

Thanks for stopping by! Every kind of contribution helps: card fixes, balance tweaks, rules bugs, UI, animations, translations, bug reports.

> **The card pool is currently frozen** (about 1,340 cards) while we balance and polish. New card and archetype ideas are still welcome as issues and will be considered when the pool reopens.

## Quick start

1. Fork the repo and create a branch: `git checkout -b your-change`.
2. Run `npm install`, then `npm test` to make sure everything is green.
3. Make your change, commit, push to your fork, and open a Pull Request against `main`.

For big changes (a new archetype, a rules change, a major UI change), open an issue first so nobody duplicates work.

## Cards and archetypes

1. **Check for duplicates first** in [`docs/cards/meme-registry.md`](docs/cards/meme-registry.md). If a meme is already used, suggest a fix to the existing card instead of a new one.
2. **Use the same table format** as [`docs/card-list-v1.md`](docs/card-list-v1.md): Name | Type | Stats | Effect | Source meme. Expansion files are numbered in [`docs/cards/NUMBERS.md`](docs/cards/NUMBERS.md): claim a number there before creating a new file.
3. **Effects must be expressible in the data format** described in section 7 of the [spec](docs/superpowers/specs/2026-12-01-meme-duel-design.md) (trigger / action / condition / static). If you need a new action, say so in the PR.
4. **Stay on budget:** a vanilla monster has ATK+DEF ≈ 450 × Level, and effects cost stats. See [`docs/balance/`](docs/balance/).
5. **Update `meme-registry.md`** with the meme you used.
6. **Include art:** 1–3 candidate images of the exact meme at `public/cards/_candidates/<card-id>-<n>.webp` (WebP, ≤840px wide, ≤250KB), with sources listed in a `manifest-<file>.json` in the same folder. Images are approved on `images-review.html` before they go live.

A new archetype should have about 20 Main Deck and 5 Extra Deck cards, its own playstyle, one main summoning mechanic, and at least 2 cards that link to other archetypes.

## Content rules

Have fun, but:

- **No** cards whose joke is based on race, ethnicity or slavery.
- **Don't target private individuals** (people who aren't famous). For famous people, joke about the quote or moment that became a meme; don't make up bad things about them.
- Memes about people with criminal records: you may use the quote or image that became a meme, but **don't** make the crime or its victims the joke, and **don't** glorify crime.
- Card art goes in `public/cards/<card-id>.webp` and **must be credited** in `public/cards/CREDITS.md`. This is a non-profit meme parody; any image will be removed at the owner's request. No sexual content, real gore, or photos of private non-famous people.

PRs that break these rules will be asked to change or will be closed.

## Code

- Strict TypeScript, no UI framework.
- `src/engine/` is pure rules: no DOM, no network, deterministic per seed (never call `Math.random`).
- Rules changes must come with tests in `tests/engine/` describing the exact situation under official Yu-Gi-Oh! rules.
- Before opening a PR, run `npm test && npm run typecheck`.

## Bug reports

Open an issue with the **"Báo lỗi" (bug report)** template: what you did, what you expected, what happened. Screenshots or steps to reproduce help a lot.
