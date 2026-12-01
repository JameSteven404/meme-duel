# Meme Duel

🇻🇳 [Tiếng Việt](README.md) · 🇬🇧 English

A **meme** card battle game for the web that follows the real Yu-Gi-Oh! rules (Master Rule). You play with friends online using a room code. Every card is a Vietnamese or international meme, and the card's effect is the meme's joke. For example, "Tôi hỏi" ("I asked") negates "Ai hỏi" ("Who asked?"), and "Thì?" ("So?") next to "Mặt cười :)" (smiley face) gets a huge ATK boost.

> A **non-profit, open-source** project made for fun. Memes, card fixes, effects, art and UI contributions are all welcome.

**Try it in your browser:** https://jamesteven404.github.io/meme-duel/

## Status

| Part | Status |
|---|---|
| Card pool (~1,340 cards, 30+ archetypes) | ✅ frozen for balancing: [`docs/card-list-v1.md`](docs/card-list-v1.md), [`docs/cards/`](docs/cards/), balance notes in [`docs/balance/`](docs/balance/) |
| Rules engine (TypeScript, tested) | ✅ core rules, chain/SEGOC, Fusion, Ritual · 🚧 Synchro/Xyz · ⏳ Pendulum/Link: [`src/engine/`](src/engine/) |
| Card frame & UI (duel, deck builder, card creator, catalog) | 🎨 being polished: [`design/`](design/), [`src/ui/`](src/ui/) |
| Master Duel-style summon animations | 🎨 polishing: `design/fx/` |
| Pack opening (gacha), rarities, holo finishes | ✅ prototype: `docs/gacha/`, `design/gacha/` |
| In-game currency (no real money) | ✅ prototype: `docs/economy/` |
| Play vs bot | 🚧 in progress: `design/play.html` |
| Online play (PeerJS + TURN) | 🚧 in progress: `src/net/` |
| Card art | 🖼️ under review: `design/images-review.html` |

The overall design is in [`docs/superpowers/specs/2026-12-01-meme-duel-design.md`](docs/superpowers/specs/2026-12-01-meme-duel-design.md). Card text is currently Vietnamese only; translations are welcome.

## Run locally

Requires Node 24+.

```bash
npm install
npm test                                        # engine tests
npx vite design                                 # UI prototypes
npx vite build --config vite.pages.config.ts    # build the playable site
```

## Contributing

See [CONTRIBUTING.en.md](CONTRIBUTING.en.md). The quickest way to suggest a card is to open an issue with the **"Đề xuất lá bài" (card proposal)** template. It's fine to write in English.

## Content notes

- The game has dark humor and roasting. It's memes, but don't go overboard: see the content rules in CONTRIBUTING.
- Meme images live in `public/cards/`, with sources credited in `public/cards/CREDITS.md`.
- Names and characters belong to their owners (Konami, film and animation studios…). They appear only as non-commercial meme parody. If you own something and want a card removed, open an issue and we'll take it down.
- This project is not affiliated with or endorsed by Konami or Yu-Gi-Oh!.

## License

Code and text in this repo are released under the [GNU AGPL-3.0](LICENSE) license (changed from MIT on 2026-12-01 so the game can use the open-source YGOPro/EDOPro rules core). If you modify the game and run it online, you must publish your source.
