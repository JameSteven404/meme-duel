# Meme Duel

<!-- languages -->
[Tiếng Việt](README.md) · **English** · [日本語](docs/i18n/ja/README.md) · [한국어](docs/i18n/ko/README.md) · [简体中文](docs/i18n/zh-Hans/README.md) · [繁體中文](docs/i18n/zh-Hant/README.md) · [Español (Latinoamérica)](docs/i18n/es-419/README.md) · [Português (Brasil)](docs/i18n/pt-BR/README.md) · [Français](docs/i18n/fr/README.md) · [Deutsch](docs/i18n/de/README.md) · [Italiano](docs/i18n/it/README.md)
<!-- /languages -->

**Duel with memes.** Summon Mèo “Hả?” to bring out Mèo Xoay Vòng Vòng. Use both to summon Hoàng Thượng and power up the other cats. Meme Duel is an open-source card game about global internet culture, with a Rust rules engine, a Unity client for Windows and an interface in 11 languages.

**[Download for Windows x64](https://github.com/JameSteven404/meme-duel/releases/latest)** · [Try the web prototype](https://jamesteven404.github.io/meme-duel/home.html) · [Community](https://jamesteven404.github.io/meme-duel/#community) · [Discord](https://discord.gg/dYGuRfzauB) · [GitHub Discussions](https://github.com/JameSteven404/meme-duel/discussions)

**Help build the game** · [Browse good first issues](https://github.com/JameSteven404/meme-duel/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) · [Contributor guide](CONTRIBUTING.en.md)

You can [test a LAN match on two PCs](docs/rust/QA.md#thử-trên-hai-máy-riêng), [fix one translation](https://github.com/JameSteven404/meme-duel/issues/new?template=dich-thuat.md) or [identify a meme’s source](https://github.com/JameSteven404/meme-duel/issues/new?template=nguon-anh.md). Want to try a new effect? Use [Meme Duel Studio](studio/README.en.md) to draft a proposal. The maintainers test interactions and make the final balance decisions.

<img src="docs/community/field-sets.jpg" width="640" alt="The Field sets screen showing Turbo, Lân, Mực and Luna on their themed stands">

[Quick start](docs/rust/CHOI-NGAY.md) · [Rules in Vietnamese](docs/rust/LUAT.md) · [Roadmap](docs/rust/LO-TRINH.md) · [Verification](docs/rust/QA.md) · [Project map](docs/BAN-DO.md)

## Try it

**Playing over the Internet?** Both players need [Internet Beta v0.4.0-beta.2](https://github.com/JameSteven404/meme-duel/releases/tag/v0.4.0-beta.2). Extract the entire ZIP and select **Internet • Beta** in the friend lobby. Share the invitation privately with a trusted friend. Look for `iroh-tunnel.exe` next to the game to identify the beta. [Connection and privacy notes](docs/rust/INTERNET-BETA.md#windows-online-playtest) · [Offline feedback form](docs/rust/PLAYTEST.html).

**On Windows**, download the Meme-Duel-Windows-x64 ZIP from the latest release. Select **Extract All** and wait until extraction finishes. Run **MemeDuel.exe** beside **UnityPlayer.dll**. If Windows reports a missing DLL, [check the extracted folder](docs/rust/CHOI-NGAY.md#khi-windows-báo-thiếu-unityplayerdll). You can play without installing Rust or Unity. Both players need the same version for LAN.

**New to Meme Duel?** In the main menu, choose **VI · Tiếng Việt → English** and then **HOW TO PLAY**. Work through [15 lessons and 50 practice steps](docs/rust/HUONG-DAN-CHOI.md) across three levels, from Basics to Combos and Advanced. If you make a mistake, try the step again. Each step shows its hint on its own: press `Esc` to hide it and `H` to bring it back. To return to the lesson list, choose **Pause → Lessons**. The game remembers your current step.

The `main` branch includes **881 playable cards**, 35 starter decks, [four additional decks with verified local artwork](docs/rust/BON-BO.md), three AI difficulties and eight story episodes. Every playable card has a legal replay, including entries awaiting art. The reference index also keeps the names and pictures of 52 cards that are out of play, for a total of 933 records. In the Windows game, open **Card library → Zoom → View on field** to watch one. Search by original meme name in **Card library → Meme origin** to see why a match was made. Use **Free duel → Learn this deck** for a guided deck opening or **Story mode** for the story. Press `H` for a hint and `Enter` to confirm it.

**Xem triệu hồi** shows 14 scenes from real matches. Summons show the card itself or its artwork in 2D.

Open [**Companions**](docs/rust/LINH-THU.md) to see eight 3D companions. Five belong to the theme sets and can be used; the other three are preview only. Open **Themes** in the main menu to dress a deck in Cat alley, Rooftops, After dark, Jade dance or Candy Keys. Choose **Equip full set** for the whole look or **Use this item** for one piece.

Try a local AI match or use [**Play a friend**](docs/rust/LAN.md) on a private network. Two Windows clients and a WSL Linux host paired with a Windows client have been tested on one PC. A match on two separate physical machines is still unverified. The [TypeScript prototype](design/) runs separately with `npm ci` and `npx vite design`. Its rules, saves and networking are independent.

Open **Doi-chieu-meme.html** next to the Windows player to compare a card with its [meme references](arena/data/meme-review.json). The page tracks the identity of the meme and the quality of the picture match separately. Use **Summon gallery → Your X1 clip** in the Windows player to [preview and cue your own X1 MP4](docs/rust/CLIP-X1.md) for one session. Open **Gom-anh.html** for numbered replacements or to prepare one ZIP. Neither page submits files to a server.

The [35-deck comparison](docs/rust/DOI-CHIEU-BOT.md) was measured on the old rules engine and is kept for reference only. To browse it, run `node scripts/arena/balance-book.mjs` and open `arena/out/guide/Can-bang.html`. The offline viewer and notes are in Vietnamese.

### Find the five pieces

Search **Kẻ Nhảy Múa** or **Vũ Công Người Brazil** to see X1–X5 under their current names. **Ricardo Milos** also finds the equipment card US18. You win as soon as all five codes X1–X5 are in your hand together. Cards on the field do not count. Open **Summon gallery → Watch Break the Seal** to review the ending with all five cards.

The **Matched** filter includes 657 active cards with a verified meme and a matching image. Another 130 need an image. The [numbered intake guide](docs/rust/NHAN-ANH.md) explains how to group originals and source notes into a single ZIP.

## Make a proposal

[Meme Duel Studio](studio/README.en.md) is a standalone offline editor. Compare a draft with its original, play paired bot trials in Rust and export a proposal for developer review. The public build leaves the art slot open for local files. Include evidence of the real meme and its reuse.

## Work on the rules

Stable Rust and Cargo are sufficient for these checks.

```sh
cargo test --locked -p meme-duel-core
cargo run --locked --release -p meme-duel-core --example samples -- --check
```

## Build a Windows player

Use Windows x64, PowerShell, Rust, Node.js 24 or later, Unity Editor **6000.3.30f1** and its Windows build support. You also need the audio set from the private asset repository at `E:/MemeDuel/assets`, or wherever `MEME_ASSETS` points. Without it `build.ps1` stops, even with `-StageOnly`. Close this project in the Editor before running the batch build. From the repository root, run

```powershell
npm ci
npx playwright install chromium
.\scripts\arena\build.ps1
.\arena\out\Windows\MemeDuel.exe
```

Pass `-Unity 'path-to-Unity.exe'` for a nonstandard installation. `-StageOnly` prepares the native libraries, printed cards and assets without launching the Editor. To distribute a test build, run `.\scripts\arena\build.ps1 -ReleaseZip`. It checks a fresh staging directory and creates `arena/out/Meme-Duel-Windows.zip`. The build machine needs [the original clips of the GIF cards that are cleared for use](docs/rust/HAI-TOC-MEME.md#ảnh-động-trong-lá-và-khi-triệu-hồi). Extract the entire ZIP on each target machine. Compare the **BUILD** codes before starting a LAN match. `Choi-ngay.html` contains the offline guide.

## Source map

| Area | Entry points |
|---|---|
| Legal actions, effects, privacy and AI | [Rust core](arena/core/src/) · [Effects](arena/data/effects.jsonl) · [Private views](arena/core/src/duel/view.rs) · [AI](docs/rust/BOT.md) |
| Card data, deck design and balance | [Assignments](arena/data/rules.tsv) · [Decks](arena/data/presets.json) · [Strategies](arena/data/strategy.tsv) · [Benchmark](docs/rust/CAN-BANG-RUT-BAI.md) |
| Game client | [Unity](unity/MemeDuel/Assets/Scripts/) · [Blender](arena/blender/) · [Visual identity](arena/brand/) |
| Performance and LAN | [Measurements](docs/rust/HIEU-NANG-KHO.md) · [Tools](docs/rust/REFRAME-TOI-UU.md) · [LAN](docs/rust/LAN.md) · [Internet rooms](docs/rust/CHOI-VOI-BAN.md) |
| Assets | [Image checks](scripts/images/README.md) · [Print layouts](arena/print/) · [Credits](docs/rust/credit/Ghi-cong.md) |

## Community

[Send an idea or a bug report](https://github.com/JameSteven404/meme-duel/issues/new/choose). The community can propose cards and effects. Maintainers test interactions and choose the final competitive values. See the [contributor guide](CONTRIBUTING.en.md). Keep private saves, identifying data and room codes out of public reports. For credit corrections or takedowns, include the card code and source.

Project code and writing are distributed under [GNU AGPL v3](LICENSE). Fonts and images have separate credits and terms. This independent community project is unaffiliated with Konami and Yu-Gi-Oh!.
