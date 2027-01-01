# Meme Duel: exact duel rules for the Rust core

Goal: the core plays official Yu-Gi-Oh! rules the way Master Duel does, with no house rules. This file is the rule contract. It says what must happen, not how to code it.

## 0. How to read this file

Each rule has an id, a status tag, the rule, and links to its sources.

| Tag | Meaning |
|---|---|
| [O] | Official: read in a Konami source linked on the line |
| [C] | Community only: a rulings site says it, I did not find the Konami text. Treat as correct, but a Konami source wins if one appears |
| [D] | Derived: follows from the linked rules, or is an engine choice needed to make them deterministic. Not printed anywhere as such |
| [U] | UNCONFIRMED: no source settles it. The default to build is stated |

Source keys used in the link texts:

- RB n = Konami Official Rulebook version 10, printed page n. FET = Konami "Fast Effect Timing" page. DMG = Konami Europe "Damage Step" page. R21 = Konami "2021 Rules Update". MR20 = Konami Japan "Master Rule (April 2020 revision)". PS n = Konami "Understanding Card Text" part n.
- DB n = official Yu-Gi-Oh! card database Q&A number n (Japanese text). These are answers for real cards; the rule here is what the answer implies.
- YGO n = YGOrganization "Demystifying Rulings" part n. YGO-ATK = its ATK/DEF guide. YGO-MR20 = its translation of the April 2020 database Q&As. YP = Yugipedia. MDM = Master Duel Meta article "About Revisions of Effect Resolutions" (November 2023), which says these changes are live in Master Duel PvP. All community.

Two known tensions, and which one to follow:

1. Order of simultaneous effects. The rulebook gives four groups (RB 50). The database adds a finer order: optional effects in hidden places (hand, Set cards) come after optional effects in public places (DB 24174). Follow the database: it is the newer, more exact text, and Master Duel is a Japanese (OCG) product. That Master Duel's client does exactly this was not tested.
2. English rulebook v10 and the Japanese database agree on every other point used here. Where only the Japanese text answers, it is used.

Master Duel itself: no public Konami document lists its internal rules. "As Master Duel plays them" is read here as "as the official rules and database say". Points known to be client behaviour only are in section 19.

Out of scope: Pendulum (shelved by the owner), Side Deck and match play, Speed Duel and Rush Duel rules.

Words: TP = turn player. NTP = the other player. EMZ = Extra Monster Zone. MMZ = Main Monster Zone. S/T = Spell & Trap. GY = Graveyard. CL n = chain link n. SS1/2/3 = Spell Speed. LP = Life Points. OPT = once per turn.

## 1. Setup and deck

- **SET-1** [O] Main Deck 40 to 60 cards. Extra Deck 0 to 15. [RB 2](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=4)
- **SET-2** [O] At most 3 copies of a card across Main and Extra Deck together. "Same card" means same card NAME, not same print or code. [RB 2](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=4) [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)
- **SET-3** [O] A limit list can lower that: Forbidden 0, Limited 1, Semi-Limited 2. Data, not rule code. [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)
- **SET-4** [O] Fusion, Synchro, Xyz and Link Monsters live in the Extra Deck, never in the hand or Main Deck. An effect that would return one there puts it in the Extra Deck. It was then not returned to the hand, so an "if you do" or "then" part after it does not happen. [DB 14027](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14027&request_locale=ja) [DB 12317](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12317&request_locale=ja) Ritual Monsters are Main Deck cards. [RB 2](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=4) [RB 53](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29)
- **SET-5** [O] Each player starts with 8000 LP and draws 5 cards from the top of a shuffled Deck. No guaranteed monster, no mulligan. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19) [RB 33](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19)
- **SET-6** [O] There is no maximum LP. 8000 is only the start value: LP may be gained at or above 8000. [DB 197](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=197&request_locale=ja)
- **SET-7** [D] No turn limit. A duel ends only by WIN-*. An engine guard against endless replays must be a technical abort, never a result decided by LP. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19)
- **SET-8** [O] Before any card is drawn, a random toss picks a winner, and the winner chooses to go first or second. Only then are the opening hands dealt (SET-5). [RB 33](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19) [D] Each player holds one face of the coin: whoever picks first takes that face, the other gets the one left.

## 2. Winning and losing

- **WIN-1** [O] A player loses when: LP reach 0; or a required draw cannot be made; or a card effect says so. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19)
- **WIN-2** [O] Both players at 0 LP at the same moment is a draw. This includes one effect that damages both at once. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19) [DB 22368](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22368&request_locale=ja)
- **WIN-3** [O] LP 0 ends the duel at that instant, even halfway through a card's resolution. A following "then" part, waiting chain links and waiting triggers never happen. [DB 21006](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21006&request_locale=ja) [DB 16121](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16121&request_locale=ja) [DB 9935](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9935&request_locale=ja)
- **WIN-4** [O] An empty Deck is not a loss. The loss comes when a draw is due and cannot be made in full. [DB 208](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=208&request_locale=ja)
- **WIN-5** [O] If an effect must draw 2 and the Deck has 1, that player loses. [DB 46](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=46&request_locale=ja) [DB 7060](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7060&request_locale=ja)
- **WIN-6** [O] An effect with a fixed draw needs that many cards in the Deck at activation. If the Deck shrinks before it resolves, it still resolves and the player loses. An optional draw at the end of an effect simply cannot be chosen when the Deck is too small. An effect whose draw is only conditional or delayed can be activated, and loses the duel if the draw comes due. [DB 23032](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23032&request_locale=ja) [DB 15192](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15192&request_locale=ja) [DB 13232](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13232&request_locale=ja) [DB 46](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=46&request_locale=ja) [DB 23814](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23814&request_locale=ja) [D] A coin toss needs at least one side whose fixed draws the Deck can pay for; if both sides draw too many, the effect cannot be activated, whatever else it does.
- **WIN-7** [U] Both players fail one simultaneous draw: no source found. Build: draw (tie), by analogy with WIN-2 and with a database answer that two special wins met at once are a draw. [DB 11357](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11357&request_locale=ja)
- **WIN-8** [O] A "you win when you hold these cards" condition is checked as soon as the effect that completed the set finishes resolving, before anything that would trigger next. If both meet it at once: draw. [D] A set completed without an effect (the opening hand, the normal draw) counts in the same way: check it after the deal and after every game action. [DB 233](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=233&request_locale=ja) [DB 6184](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6184&request_locale=ja) [DB 11357](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11357&request_locale=ja)
- **WIN-9** [O] A player may activate an effect that will damage them to 0. It resolves and they lose. [DB 10488](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=10488&request_locale=ja) [DB 19683](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19683&request_locale=ja)
- **WIN-10** [O] Paying LP needs LP greater than or equal to the cost. Paying exactly all LP is legal. [DB 17349](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17349&request_locale=ja)
- **WIN-11** [D] After paying down to 0 the payer has 0 LP and loses at once (WIN-1 with WIN-3); the effect does not resolve. The database confirms the payment, not the sentence about losing. [DB 17349](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17349&request_locale=ja) [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19)
- **WIN-12** [D] A player may surrender at any time. Engine action outside the rules; the result is a loss. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19)
- **WIN-13** [D] Master Duel clock, outside the rulebook. Each player starts with 300 seconds, gains 60 when their own turn begins and 30 when the opponent's turn begins, never above 300. Only the player who must answer spends time; animations do not count. At 0 that player loses. The engine never measures time: the caller keeps the clock and sends `expire`. No clock in lessons, practice or replays. [Update of 14 Feb 2023](https://ygorganization.com/master-duel-more-updates-for-february-14th) (a report of the in-game notice, not a Konami page)

## 3. Turn structure

- **TURN-1** [O] Order: Draw Phase, Standby Phase, Main Phase 1, Battle Phase, Main Phase 2, End Phase. [RB 34](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=20)
- **TURN-2** [O] Draw Phase: TP makes the normal draw of 1. It is a game action in an open state, not an effect: it starts no chain, and a response window follows it. [RB 35](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=20) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **TURN-3** [O] The player who goes first makes no normal draw on their first turn. The Draw Phase still exists and effects can be used in it. [RB 35](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=20) [DB 7312](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7312&request_locale=ja)
- **TURN-4** [O] The player who goes first cannot conduct a Battle Phase on their first turn. The second player can on theirs. [RB 37](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **TURN-5** [O] Every phase is passed through, even when nothing happens; both players can use fast effects in each. [DB 225](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=225&request_locale=ja) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **TURN-6** [O] Standby Phase: "during the Standby Phase" effects and upkeep. TP handles their own first, in any order they like; after a pass NTP does theirs. When both have passed, anything mandatory still open must be done, TP's first. After that optional effects may still be used. These are not triggers of entering the phase: each is used one at a time from the open state, always as CL1 of its own chain. [DB 18314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18314&request_locale=ja) [DB 11533](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11533&request_locale=ja) [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **TURN-7** [O] Main Phase 1 and 2 allow, in any order and number: activate cards and effects, Normal Summon or Set (once), Special Summon, Set S/T, change positions. [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **TURN-8** [O] The Battle Phase is optional and can be entered without any monster that can attack. There is never a duty to attack unless a card says so. [DB 271](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=271&request_locale=ja) [DB 260](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=260&request_locale=ja)
- **TURN-9** [O] Main Phase 2 exists only if a Battle Phase was conducted. Without one, Main Phase 1 is followed by the End Phase. [RB 40](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **TURN-10** [O] Uses spent in Main Phase 1 (Normal Summon, OPT, position change) stay spent in Main Phase 2. [RB 40](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **TURN-11** [O] End Phase: "during the End Phase" effects work like TURN-6. [RB 40](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23) [DB 11533](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11533&request_locale=ja)
- **TURN-12** [O] Hand limit: at the end of the End Phase TP discards down to 6. Only TP; NTP may hold any number. [RB 40](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **TURN-13** [O] That discard is a game action and may trigger effects. One chain follows. If that chain brings the hand over 6, TP discards again, and that second discard triggers nothing. [DB 24089](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24089&request_locale=ja)
- **TURN-14** [O] If the End Phase is skipped, there is no hand-limit discard. [DB 23447](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23447&request_locale=ja)
- **TURN-15** [D] "Until the end of this turn" effects expire after the hand-limit step, when the End Phase closes. Temporary control "until the End Phase" returns during the End Phase as processing by TURN-11. [RB 40](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23) [DB 11533](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11533&request_locale=ja)
- **TURN-16** [O] An effect usable "during the End Phase of the turn X happened" is chosen in an open state in that phase. It is not a trigger of X, cannot be used in reply to something else, and misses if X happened in the hand-limit discard. [DB 18314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18314&request_locale=ja)

## 4. Fast Effect Timing: the state machine

This is the heart of the engine. Every phase and step starts in OPEN and moves only by these transitions. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)

```
state OPEN                       (box A) TP holds priority
  TP does a non-chain action  -> do it -> TRIGGER_CHECK
  TP activates something SS1+ -> CHAIN (link 1 = that)
  TP passes ("next phase?")   -> NTP_BEFORE_END

state TRIGGER_CHECK              after any game action or a resolved chain
  effects triggered / mandatory waiting -> CHAIN (links built by TRG-3)
  none                                  -> TP_FAST

state TP_FAST                    (box B)
  TP activates an SS2+ effect -> CHAIN
  TP passes                   -> NTP_FAST

state NTP_FAST                   (box C)
  NTP activates SS2+          -> CHAIN
  NTP passes                  -> OPEN

state NTP_BEFORE_END             (box E)
  NTP activates SS2+          -> CHAIN
  NTP passes                  -> phase or step ends -> OPEN of the next one

state CHAIN                      (box D)
  ask the player who did NOT make the last link, then alternate
  a link is added: ask the other player again
  two passes in a row: resolve links from last to first -> TRIGGER_CHECK
```

- **FET-1** [O] The table above. After a chain resolves, play goes to TRIGGER_CHECK, never straight to OPEN. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **FET-2** [O] Actions only possible in OPEN, by TP: the normal draw, Normal Summon, Normal Set, Tribute Summon, Flip Summon, position change, Setting S/T, Special Summons that do not start a chain (Synchro, Xyz, Link, built-in), declaring an attack, activating SS1 cards and Ignition Effects, asking to end the phase or step. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [DB 10040](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=10040&request_locale=ja) [DB 297](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=297&request_locale=ja) [DB 8231](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8231&request_locale=ja)
- **FET-3** [O] In TP_FAST, TP may use only SS2+ effects. A Quick-Play Spell just added to the hand may be activated from the hand there, but not Set. [DB 8221](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8221&request_locale=ja) [DB 8232](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8232&request_locale=ja)
- **FET-4** [O] NTP never acts in OPEN. NTP's chances are: chaining, NTP_FAST after an action, and NTP_BEFORE_END. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [DB 239](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=239&request_locale=ja)
- **FET-5** [O] If anything is done from NTP_BEFORE_END, the phase does not end: play returns to OPEN and TP may act again with every normal right. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **FET-6** [O] A player may chain to their own link once the opponent has passed on it. [RB 44](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **FET-7** [O] Nothing can be activated while a link is resolving, or halfway through a summoning procedure or a cost. [DB 6283](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6283&request_locale=ja) [DB 220](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=220&request_locale=ja)
- **FET-8** [O] Summoning, Tributing, changing position and paying a cost are not links and cannot be chained to. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **FET-9** [O] When OPEN is reached again, the earlier summon or attack is over. A "when a monster is Summoned" card cannot be used against it by chaining to a later Ignition Effect. [DB 10040](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=10040&request_locale=ja) [DB 291](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=291&request_locale=ja)
- **FET-10** [C] Only the first chain after an event is "in response to" it. Every link of that chain counts as in response; a second chain does not. [YGO 6](https://ygorganization.com/learnrulingspart6/) [YGO 8](https://ygorganization.com/learnrulingspart8/)
- **FET-11** [O] A "your opponent cannot respond to this activation" lock covers only that link. If the activating player adds another link, the opponent may respond to that one. [DB 16924](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16924&request_locale=ja)
- **FET-12** [O] When both players want to act in the same state, TP is asked first. [RB 48](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27) [DB 239](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=239&request_locale=ja) [DB 6172](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6172&request_locale=ja)
- **FET-13** [D] The core must stop and ask at every point where a player legally may act, and may skip the question only when that player has no legal choice. For LAN play, a skipped question must not tell the opponent that the hand or Set cards hold no answer: the core must ask in the same windows whether or not a legal answer exists, judged from public facts only. This applies to the turn player too, who is asked first (FET-12). How long a player thinks cannot be hidden by the rules engine. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **FET-14** [D] Attack pending. After an attack is declared, TRIGGER_CHECK, TP_FAST and NTP_FAST run as usual. The "OPEN" that follows is limited: TP may use fast effects or go on to the Damage Step, but may not declare another attack or do other OPEN actions. Going on asks NTP first (NTP_BEFORE_END). [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [RB 37](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21) [DB 149](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=149&request_locale=ja)

### Summon windows

- **FET-20** [O] A summon that does not start a chain has two windows. First the negation window: the monster is not on the field yet, and only "when a monster would be Summoned: negate" cards can be used. If nobody negates, the summon succeeds and TRIGGER_CHECK runs for "when/if Summoned". [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/) [DB 6283](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6283&request_locale=ja) [DB 6391](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6391&request_locale=ja)
- **FET-21** [C] The negation window holds one chain. Its first link must negate the summon; later links may be anything that legally chains. [YGO 6](https://ygorganization.com/learnrulingspart6/)
- **FET-22** [O] A summon made by a resolving effect has no negation window. The effect or card activation itself can be negated instead. [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/) [DB 6283](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6283&request_locale=ja)
- **FET-23** [O] Exception: an effect that says "perform a Normal / Synchro / Xyz / Link Summon" right after it resolves does open the negation window, but only if that effect was CL1. [DB 24054](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24054&request_locale=ja) [DB 16986](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16986&request_locale=ja)
- **FET-24** [O] A summon "treated as" an Xyz (or other) Summon by a resolving effect has no negation window. [DB 12750](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12750&request_locale=ja)
- **FET-25** [O] Setting a monster is not a Summon for "when Summoned" cards and opens no negation window. It is still a game action, so TRIGGER_CHECK and the fast windows run after it. [RB 24](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **FET-26** [D] Who is asked first in the negation window: TP, then NTP, as everywhere else. [RB 48](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)

## 5. Spell Speed and chains

- **SS-1** [O] SS1: Normal, Equip, Continuous, Field and Ritual Spells; Ignition, Trigger and Flip Effects. SS2: Normal and Continuous Traps, Quick-Play Spells, Quick Effects. SS3: Counter Traps. [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **SS-2** [O] To respond, a card needs SS2 or more and at least the speed of the link before it. Only SS3 answers SS3. [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **SS-3** [O] SS1 can be CL2 or higher only when several triggered effects are put in one chain together. [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **SS-4** [O] The chain resolves from the last link to the first. [RB 44](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **SS-5** [O] Effects triggered while the chain resolves wait until the whole chain is done, then form a new chain. [D] The same holds for effects triggered by a cost paid while the chain is being built: they did not trigger at the same time as the others, so SS-3 does not let them join it. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **SS-6** [O] An activation needs: right timing, a legal place, conditions true, cost payable, legal targets, and the effect able to do something. All checked at activation. [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/)
- **SS-7** [O] Conditions are not checked again at resolution unless the resolving text needs them. [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/)
- **SS-8** [U] Chain length has no limit in the rules read. The Master Duel client is reported to stop at 16 links, on a search extract only. Build: no rule limit; a high technical guard that refuses the next link instead of crashing. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **SS-9** [O] An effect may be in a chain several times, each time as its own link, if its limit and costs allow. [DB 23828](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23828&request_locale=ja) While the activation of a Spell or Trap Card is in the chain, that card adds no other link (ST-16). [DB 15752](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15752&request_locale=ja) One copy in the hand or GY whose effect moves that same copy can be in a chain only once; the card data gives every such effect a limit. [DB 39](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=39&request_locale=ja) [DB 15569](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15569&request_locale=ja)

## 6. Trigger effects

- **TRG-1** [O] Mandatory ("When/If X: do Y") must activate when its condition is met, even with nothing to do (TGT-3). Optional ("you can") is the controller's choice, asked every time. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/) [DB 24174](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24174&request_locale=ja)
- **TRG-2** [O] Any trigger, from any legal place, starts or joins a chain and can be responded to. This holds for monster effects just as for S/T. [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **TRG-3** [O] Order when several want to activate at once: (1) TP's mandatory, (2) NTP's mandatory, (3) TP's optional, (4) NTP's optional. Each owner orders their own cards inside a group. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **TRG-4** [O] Finer order from the database: groups 3 and 4 hold optional triggers in public places (face-up field, GY, face-up banished) and triggers of a card itself leaving the field. Then come optional triggers in hidden places (hand, Set), "in response" effects and any other fast effects. These are offered one at a time, alternating, starting with the opponent of whoever made the last link. [DB 24174](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24174&request_locale=ja) [DB 24256](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24256&request_locale=ja) [DB 24434](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24434&request_locale=ja)
- **TRG-5** [O] If no group 1 to 4 trigger activates, a hidden-place trigger is still offered, TP first, and may be CL1. [DB 24174](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24174&request_locale=ja) [DB 12925](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12925&request_locale=ja)
- **TRG-6** [O] Missing the timing. "When X: you can" works only if X was the very last thing to happen. It misses if X happened in CL2 or higher, or in the first half of "A, then B", or as a cost or as material sent for a summon. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/) [DB 8159](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8159&request_locale=ja) [DB 13874](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13874&request_locale=ja)
- **TRG-7** [C] "If X: you can" never misses the timing. It activates after the chain finishes. Neither does any mandatory effect, "when" or "if". [YGO 6](https://ygorganization.com/learnrulingspart6/) [YGO 9](https://ygorganization.com/learnrulingspart9/) [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-8** [O] If the card with the trigger moves to another place after the event but before it could activate, it does not activate. [R21](https://www.yugioh-card.com/en/play/2021_rules_update/)
- **TRG-9** [O] A face-up card that watches for an event must be face-up in its place when the event happens. It need not have been there when that event's own chain link was activated. [DB 24157](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24157&request_locale=ja)
- **TRG-10** [O] Each trigger activates once per event. An event that hits several cards at once (three monsters destroyed together) is one event for a watcher. [C] Events at different moments of one resolution count separately. [MDM](https://www.masterduelmeta.com/articles/quick-news/november-2023/rulling-change-ocg) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28) [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-11** [O] A trigger whose Spell Speed is 1 still cannot be used to answer a link; it only joins by simultaneous triggering. [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **TRG-12** [O] A card locked by "cannot activate" cannot use even a mandatory trigger; that trigger is lost, not delayed. [DB 17349](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17349&request_locale=ja)
- **TRG-13** [O] If damage or an effect ends the duel, waiting triggers are dropped. [DB 9935](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9935&request_locale=ja)
- **TRG-14** [O] In one chain, only one Trigger Effect that Special Summons its own card and can be activated in the hand may be used. Effects usable only in the GY are not limited, nor are Quick Effects. [DB 24340](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24340&request_locale=ja) [C] The limit is per player; the official answer read does not say so either way, a community copy of the rule text does. [YP](https://yugipedia.com/wiki/Simultaneous_Effects_Go_On_Chain)
- **TRG-15** [C] If a monster meets its trigger condition and then changes control before activating, the player who controls it at activation may activate it. [MDM](https://www.masterduelmeta.com/articles/quick-news/november-2023/rulling-change-ocg)

### Connecting words

- **TRG-20** [O] "A, then B": in sequence. B needs A. The last event is B. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-21** [O] "A, and if you do, B": at the same time. B needs A. A alone still counts. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-22** [O] "A and B": at the same time, all or nothing. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-23** [O] "A, also B": at the same time, independent; do what is possible. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)
- **TRG-24** [D] Every effect in the data must carry one of these four links between its steps. The timing check TRG-6 reads it. [PS 7](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/)

## 7. Cost, targets, resolution

- **COST-1** [O] Printed order is Condition : cost and targeting ; effect. What stands before the semicolon happens at activation, before anyone can respond. [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/) [PS 4](https://www.yugioh-card.com/eu/play/understanding-card-text/part-4-the-clues-on-your-cards/)
- **COST-2** [O] A cost must be payable in full, is paid at once, and is never refunded, even if the activation is negated. [RB 54](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30) [PS 4](https://www.yugioh-card.com/eu/play/understanding-card-text/part-4-the-clues-on-your-cards/)
- **COST-3** [O] Paying a cost is not an effect. Cards sent, discarded or Tributed as cost are not "by a card effect" and not "destroyed". [PS 4](https://www.yugioh-card.com/eu/play/understanding-card-text/part-4-the-clues-on-your-cards/) [RB 53](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29)
- **COST-4** [O] The activating S/T itself, if Normal, still resolves when it was used as cost for another link: it has already been activated. A Continuous, Equip or Field card does not (ST-13). [DB 9319](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9319&request_locale=ja)
- **COST-5** [O] LP cost: see WIN-10 and WIN-11. [DB 17349](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17349&request_locale=ja)
- **TGT-1** [O] A card targets only if its text says "target". Targets are chosen at activation and shown to both players. [PS 4](https://www.yugioh-card.com/eu/play/understanding-card-text/part-4-the-clues-on-your-cards/)
- **TGT-2** [O] Without "target", the choice is made at resolution and nobody can respond to the choice. [PS 4](https://www.yugioh-card.com/eu/play/understanding-card-text/part-4-the-clues-on-your-cards/)
- **TGT-3** [O] An optional effect with no legal target cannot be activated. [DB 22645](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22645&request_locale=ja) A mandatory one still activates: it makes a chain link, chooses nothing, does nothing, and uses its once per turn. [DB 15760](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15760&request_locale=ja) [DB 19396](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19396&request_locale=ja) A cost that cannot be paid still stops it. [DB 17349](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17349&request_locale=ja)
- **TGT-4** [O] At resolution, "that target" is checked again against the full description, for example "face-up". Turning a card face-down does not make it a new object, so this check is needed besides TGT-5. "It" or "them" only needs to be still there. [PS 6](https://www.yugioh-card.com/eu/play/understanding-card-text/part-6-finding-clues-in-turbo-pack-6-and-generation-force/)
- **TGT-5** [D] A card that left its place is no longer the target, even if it came back: it is a new object. [PS 6](https://www.yugioh-card.com/eu/play/understanding-card-text/part-6-finding-clues-in-turbo-pack-6-and-generation-force/) [DB 16838](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16838&request_locale=ja)
- **TGT-6** [O] With several targets, do what is possible to those left, unless the text says "both" or gives all or nothing. [PS 6](https://www.yugioh-card.com/eu/play/understanding-card-text/part-6-finding-clues-in-turbo-pack-6-and-generation-force/)
- **TGT-7** [O] A Normal, Quick-Play or Ritual Spell or Normal Trap in the middle of its own activation can be targeted for destruction, but not to be returned to the hand or Deck. A Normal Spell that stays on the field by its text can be returned. [DB 8129](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8129&request_locale=ja)
- **TGT-8** [O] Cards marked destroyed by battle cannot be targeted by effects that would move them to hand or Deck (see DMG-10). [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **RES-1** [O] A search needs at least one legal card in the Deck when activated. The Deck is shuffled after. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **RES-2** [O] If both players must choose or act in the same resolution, TP does it first. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **RES-3** [O] An effect may be used even if it changes a value by 0, such as halving 0 ATK. [DB 23427](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23427&request_locale=ja)
- **RES-4** [O] An effect whose only use is impossible this turn cannot be activated, such as "attack twice" when no Battle Phase can be conducted. [DB 23911](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23911&request_locale=ja)

## 8. Once per turn

- **OPT-1** [C] Soft OPT, "Once per turn: ...": belongs to that copy while it stays face-up in place. Two copies give two uses. If it leaves, or is turned face-down and up again, the count restarts. The database confirms the restart for the "while face-up" kind (OPT-6). [YGO 10](https://ygorganization.com/learnrulingspart10/) [DB 16839](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16839&request_locale=ja) [DB 16838](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16838&request_locale=ja) [D] A "first time it would be destroyed each turn" given by another card belongs to the card that gives it, so an Equip Card attached later in the same turn still saves the monster. One destruction uses up every such effect present. The answers are about effects given by Spells and Traps; none was found for two Equip Cards. [DB 17684](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17684&request_locale=ja) [DB 19606](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19606&request_locale=ja) [DB 24283](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24283&request_locale=ja)
- **OPT-2** [C] Soft OPT is used up even if the activation is negated. [YGO 10](https://ygorganization.com/learnrulingspart10/)
- **OPT-3** [C] Hard OPT on use, "You can only use this effect of X once per turn": by card name and player. Used up by activating, also when activation or effect is negated. Copies, moves and new copies do not help. [YGO 10](https://ygorganization.com/learnrulingspart10/)
- **OPT-4** [O] Hard OPT on activation, "You can only activate 1 X per turn": a negated ACTIVATION does not count, so another may be activated. A negated EFFECT does count. [DB 22010](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22010&request_locale=ja)
- **OPT-5** [O] "Once per Duel": used up even if negated. [DB 23336](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23336&request_locale=ja)
- **OPT-6** [O] "Once while face-up on the field": used up even if negated. It restarts when the card stops being face-up there: flipped face-down, temporarily banished, or moved to a S/T Zone. It does not restart when only control changes. [DB 23438](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23438&request_locale=ja) [DB 16839](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16839&request_locale=ja) [DB 16838](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16838&request_locale=ja) [DB 24028](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24028&request_locale=ja) [DB 16837](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16837&request_locale=ja)
- **OPT-7** [O] "You can only Special Summon X once per turn" and "cannot Summon the turn you do Y" count successful Summons only. A negated Summon does not count. [R21](https://www.yugioh-card.com/en/play/2021_rules_update/) [DB 13084](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13084&request_locale=ja) [DB 15005](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15005&request_locale=ja)
- **OPT-8** [O] A card with no OPT text has no limit, as long as costs can be paid. Spells and Traps have no built-in OPT: three copies of a Spell may be used in one turn. [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **OPT-9** [D] Several effects on one card count separately unless the text joins them ("only use 1 of these effects"). [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/)
- **OPT-10** [D] The four kinds must be separate data values: per copy; per name on use; per name on activation; per duel. Plus "while face-up". Keys use the card NAME, not the code (SET-2). [RB 2](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=4)
- **OPT-11** [C] The one Normal Summon or Set of the turn is used up even when that Summon is negated. Read only as a search extract of the page. [YP](https://yugipedia.com/wiki/Negation)

## 9. Negation

- **NEG-1** [O] Three different things: negate the ACTIVATION (the link did nothing and, for a S/T card, the card was not activated); negate the EFFECT (it was activated, but its resolution does nothing); negate the SUMMON (the monster never reached the field). [RB 44](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25) [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/) [DB 22010](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22010&request_locale=ja)
- **NEG-2** [O] A S/T whose activation is negated goes to the GY; it is not treated as a card on the field, so protection from destruction on the field does not save it. [DB 23488](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23488&request_locale=ja)
- **NEG-3** [D] A Continuous or Field card whose EFFECT at activation is negated stays on the field; only that resolution is lost. An Equip card in that case was never attached, so it goes to the GY by rule ([ocgcore](https://github.com/edo9300/ygopro-core/blob/master/processor.cpp), no Konami answer found). One whose ACTIVATION is negated leaves. [DB 23488](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23488&request_locale=ja) [DB 22010](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22010&request_locale=ja)
- **NEG-4** [O] "Negate, and if you do, destroy": the card is destroyed only if it is still where it activated. [DB 23949](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23949&request_locale=ja)
- **NEG-5** [C] A monster effect already activated resolves normally if the monster leaves the field, unless its text needs the monster. Destroying the source is not negating. [YGO 10](https://ygorganization.com/learnrulingspart10/)
- **NEG-6** [C] "Its effects are negated until ..." also negates an activated effect of that monster still waiting in the chain, even after the monster was Tributed as cost. So the link must remember it: once the source is under such a negation, before or after activation, leaving the field does not free the link. [YGO 10](https://ygorganization.com/learnrulingspart10/) [O] Being turned face-down does free it: the negation ends, and a link still waiting resolves normally. [DB 12314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12314&request_locale=ja)
- **NEG-7** [C] A continuous negation of the field (all face-up monsters' effects are negated) acts at resolution only on monsters still face-up on the field. Neither kind of negation (NEG-6 or this one) stops the ACTIVATION: a negated monster can activate its effect, pay the cost and use up its once per turn, and a mandatory trigger still activates. Only the resolution is lost. [YGO 10](https://ygorganization.com/learnrulingspart10/)
- **NEG-8** [O] Negating a Summon: the monster goes to the GY (it is destroyed only if the text says so). It was never on the field, so no "when Summoned" and no "leaves the field". Tributes and materials stay spent. [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/) [DB 11269](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11269&request_locale=ja)
- **NEG-9** [O] Materials of a negated Synchro or Link Summon do not count as sent "as material". Tributes for a negated Tribute Summon do count as Tributed. [DB 23083](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23083&request_locale=ja)
- **NEG-10** [O] A monster whose first proper Summon was negated cannot be revived later. [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/) [DB 11269](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11269&request_locale=ja)
- **NEG-11** [O] A negated Flip Summon applies to a monster already on the field; if destroyed it leaves from the field. An earlier proper Summon still counts. [DB 24011](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24011&request_locale=ja) [DB 9124](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9124&request_locale=ja) [O] While it is being Flip Summoned the monster already counts as a face-up monster on the field, so it can be targeted and counted. [DB 24013](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24013&request_locale=ja) [D] If a reply turns it face-down, that Summon is over: it neither succeeds nor can be negated, and the monster stays Set. If a reply only changes its battle position, the Summon goes on and the new position stays.
- **NEG-12** [O] Two families. (a) "An effect that destroys" (also banishes, deals damage, negates [D]): the answered effect counts only if it will surely do so on resolution. [DB 23195](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23195&request_locale=ja) (b) "An effect that includes drawing, adding from the Deck, or Special Summoning": it counts whenever its text holds such a part, also an optional, conditional or later part, whatever the game state. [DB 14668](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14668&request_locale=ja) [DB 14221](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14221&request_locale=ja) [DB 24278](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24278&request_locale=ja) [DB 23793](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23793&request_locale=ja)
- **NEG-13** [O] An effect that Special Summons can be negated by "when an effect that Special Summons is activated" cards. [DB 23933](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23933&request_locale=ja)
- **NEG-14** [O] ATK/DEF changes made by an activated effect that can change monsters other than its source stay after the source is negated, also the part it gave itself. [DB 13409](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13409&request_locale=ja)
- **NEG-15** [C] An attack limit written as "the turn you activate this" does not apply if the activation was negated. [YGO 10](https://ygorganization.com/learnrulingspart10/)

## 10. Moving cards

- **MOVE-1** [O] Destroy means: by battle, or by an effect that says destroy. Tributing, sending, returning, banishing, using as material, paying as cost are not destroying. [RB 53](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29) [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30) [DB 237](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=237&request_locale=ja)
- **MOVE-2** [O] "Send to the GY" covers destroy, discard, Tribute and detach, if the card reaches the GY. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **MOVE-3** [O] Moving a banished card to the GY is "return", not "send". [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **MOVE-4** [O] Discard is from hand to GY. [RB 53](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29)
- **MOVE-5** [O] A card always goes to its OWNER's hand, Deck, Extra Deck or GY, whoever controls it. [RB 53](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29)
- **MOVE-6** [O] A monster "leaves the field" when it goes to GY, hand, banished, Main Deck or Extra Deck; a Token that is removed leaves too. Cards that watch for a monster leaving the field see all of these. Exception: the monster's OWN "when/if this card leaves the field" effect does not activate when it was returned to the Main or Extra Deck. Becoming Xyz Material or moving to another zone is not leaving. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28) [R21](https://www.yugioh-card.com/en/play/2021_rules_update/) [DB 23614](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23614&request_locale=ja)
- **MOVE-7** [O] Several cards sent at once arrive together; the owner chooses their order in the GY. The card being resolved goes last. [DB 206](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=206&request_locale=ja)
- **MOVE-8** [O] GY order may not be changed, and both players may look through both GYs at any time. [RB 4](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=5) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **MOVE-9** [O] "Destroyed by your opponent's card and sent to your GY" needs the card under its owner's control before. [DB 18930](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18930&request_locale=ja)
- **MOVE-10** [O] "Instead" and "if it would ..." effects replace the event and start no chain. LP needed for the replacement are counted after the battle damage was taken. [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/) [DB 21780](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21780&request_locale=ja)
- **MOVE-11** [D] Each time a card enters the field it is a new object: old targets, counters, modifiers and per-copy uses are gone. [DB 16838](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16838&request_locale=ja)
- **MOVE-12** [O] Using an effect that performs a Synchro or Link Summon does not make the materials "leave the field by an effect". [DB 24373](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24373&request_locale=ja)

## 11. Battle Phase

- **BAT-1** [O] Steps: Start Step, then Battle Step and Damage Step repeating once per attack, then End Step. [RB 37](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21) [RB 38](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22)
- **BAT-2** [O] Each step begins in OPEN (section 4). NTP's last chance before the first attack declaration is the Start Step. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [DB 239](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=239&request_locale=ja)
- **BAT-3** [O] Each face-up Attack Position monster may attack once per Battle Phase. A monster Summoned during the Battle Phase may attack too. [RB 38](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [DB 11535](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11535&request_locale=ja)
- **BAT-4** [O] The attacker picks one opposing monster, in a MMZ or the EMZ. A direct attack is legal only if the opponent controls no monster, unless an effect allows it. [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [RB 38](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [DB 20759](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20759&request_locale=ja)
- **BAT-5** [O] After every Damage Step play returns to the Battle Step in OPEN. Effects can be used there before the next attack. [RB 37](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21) [DB 125](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=125&request_locale=ja)
- **BAT-6** [O] "When an attack is declared" cards are used in the first chain after the declaration. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [RB 38](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22)
- **BAT-7** [O] Replay: in the Battle Step, after the target was chosen, the attacker chooses again when a monster of the defending side leaves or arrives, or when a direct attack is no longer allowed. It chooses the same or another target, a direct attack if now legal, or stop. After stopping, another monster may declare its own attack. A change during a chain counts even if the board is back to what it was; the choice comes after the whole chain and its triggers. No replay: a restriction on which monster may be chosen as a target that starts or ends after the target was chosen; the attack goes on. [RB 39](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [DB 149](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=149&request_locale=ja) [DB 12911](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12911&request_locale=ja) [DB 21298](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21298&request_locale=ja) [DB 14807](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14807&request_locale=ja) [DB 12639](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12639&request_locale=ja) [DB 10015](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=10015&request_locale=ja) [DB 8594](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8594&request_locale=ja) [DB 20160](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20160&request_locale=ja)
- **BAT-8** [O] Also a replay: control of monsters is exchanged between the players; the attacker loses its permission to attack directly during a direct attack; a direct attack was allowed only because no monster could be attacked, and one becomes attackable. When the attacker can no longer attack at all, its attack ends instead, with no replay. [DB 11747](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11747&request_locale=ja) [DB 14807](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14807&request_locale=ja) [DB 139](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=139&request_locale=ja) [DB 19464](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19464&request_locale=ja) [DB 16164](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16164&request_locale=ja)
- **BAT-9** [O] After a replay the monster has still declared its attack. If it stops, it cannot attack again this turn and cannot change position in Main Phase 2. [RB 39](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [DB 145](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=145&request_locale=ja)
- **BAT-10** [C] Choosing again is not a new declaration: "when an attack is declared" cards are not offered again. Official: "when selected as an attack target" does happen again. [YGO 8](https://ygorganization.com/learnrulingspart8/) [DB 17155](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17155&request_locale=ja)
- **BAT-11** [O] If a redirecting effect chooses the new target itself as part of its resolution, no replay happens for that. A later summon in the same Battle Step does cause one. [DB 18601](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18601&request_locale=ja) [DB 7440](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7440&request_locale=ja)
- **BAT-12** [O] If the attacker is changed to Defense Position or face-down in the Battle Step, or control of it changes, the attack ends. It stops being the attacking monster at that moment, so turning it back, even within the same chain, does not restart it. [DB 11534](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11534&request_locale=ja) [DB 11747](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11747&request_locale=ja)
- **BAT-13** [O] No replay in the Damage Step. If a battling monster is gone before damage calculation, the battle just ends. [RB 39](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [YGO 9](https://ygorganization.com/learnrulingspart9/)
- **BAT-14** [O] A monster that may attack monsters several times: once it attacks directly it cannot attack monsters that turn by that text, and the other way round. [DB 16016](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16016&request_locale=ja)
- **BAT-15** [O] A "must be attacked" monster beats a "cannot choose others" lock; with several "must attack this" monsters the defending player's side decides. [DB 10103](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=10103&request_locale=ja) [DB 11167](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11167&request_locale=ja)
- **BAT-16** [O] "Negate the attack" ends the battle without a Damage Step. The attack stays used. [RB 38](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) [RB 39](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=22) An attack that already ended (attacker turned, gone, or under new control) cannot be negated, so an "and if you do" part does not happen [D].

### Battle results

- **BAT-20** [O] Attack vs Attack Position: higher ATK wins, the lower monster is destroyed and its controller takes the difference. Equal ATK: both destroyed, no damage. [RB 42](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=24) Two monsters that destroy each other have both left the field, so neither can activate its own "when this destroys a monster by battle". Other cards that watch for it see both. [DB 22299](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22299&request_locale=ja) [DB 15113](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15113&request_locale=ja) [DB 9273](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9273&request_locale=ja) [DB 21350](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21350&request_locale=ja)
- **BAT-21** [O] Attack vs Defense Position: ATK higher than DEF: the defender is destroyed, no damage. Equal: nothing. ATK lower: attacker's controller takes the difference, nothing is destroyed. [RB 43](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=24)
- **BAT-22** [O] Piercing: against Defense Position the difference is also inflicted. Only monsters whose text gives it. [RB 54](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **BAT-23** [O] Direct attack: damage equals ATK. [RB 43](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=24)
- **BAT-24** [O] 0 ATK destroys nothing. Two Attack Position monsters with 0 ATK: neither is destroyed. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **BAT-25** [O] If damage from this battle ends the duel, the duel stops there (WIN-3): no destruction triggers, no later sub-step. [RB 32](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=19) [DB 9935](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9935&request_locale=ja)
- **BAT-26** [O] A monster allowed to attack from Defense Position: if it loses, its controller takes damage and it is destroyed. [DB 24407](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24407&request_locale=ja)

## 12. Damage Step

Five sub-steps, always in this order. [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/) [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)

| Sub-step | What the game does | What may activate |
|---|---|---|
| 1 Start | nothing; a face-down target is still face-down | "at the start of the Damage Step"; ATK/DEF changers |
| 2 Before damage calculation | a face-down target is flipped face-up | effects naming this moment; ATK/DEF changers; flip triggers wait |
| 3 Damage calculation | after the window closes: compare, apply damage, mark losers as destroyed | only effects that say "during damage calculation" |
| 4 After damage calculation | nothing | battle damage triggers, "after damage calculation", FLIP and "when flipped" effects |
| 5 End | marked monsters go to the GY | "destroyed by battle", "sent to the GY", "at the end of the Damage Step" |

- **DMG-1** [O] The table. [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/) [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **DMG-2** [O] Usable in the Damage Step: Counter Traps; cards that directly change ATK or DEF; effects that negate an activation; effects whose trigger happens there or whose text names a moment of the Damage Step. Everything else is illegal there. [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23) [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/) [YGO 9](https://ygorganization.com/learnrulingspart9/) A Set Continuous Trap whose lasting effect changes ATK or DEF counts as such a card in sub-steps 1 and 2. [DB 13429](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13429&request_locale=ja)
- **DMG-3** [O] General ATK/DEF changers are legal only in sub-steps 1 and 2. [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23) [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/)
- **DMG-4** [O] "When a monster is Summoned: destroy" cards cannot be used in the Damage Step, even if a monster is Summoned in it. The Summoned monster's own "when/if Summoned" trigger can. [YGO 9](https://ygorganization.com/learnrulingspart9/) [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23) This covers every optional effect that waits for another monster's Summon. [DB 18946](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18946&request_locale=ja) [DB 20693](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20693&request_locale=ja)
- **DMG-5** [D] Each effect in the data needs a flag: usable in the Damage Step yes/no, with sub-steps. Default no for cards that do not change ATK/DEF or negate activations. Triggers whose event happens in the Damage Step default to yes. [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **DMG-6** [C] Several chains may follow each other in a sub-step until both players pass. The source says so for sub-step 2; for the others it is the general FET rule. [YGO 9](https://ygorganization.com/learnrulingspart9/) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **DMG-7** [O] Sub-step 3 has exactly one chain. Effects used at damage calculation are chained to each other; once that chain has resolved, the calculation is done. [DB 7279](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7279&request_locale=ja) [DB 14151](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14151&request_locale=ja)
- **DMG-8** [O] A face-down target is flipped in sub-step 2; its FLIP effect activates in sub-step 4, even if it lost the battle. [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/) [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **DMG-9** [O] A FLIP effect cannot choose a monster already marked as destroyed by this battle. [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)
- **DMG-10** [O] A monster marked as destroyed stays on the field until sub-step 5. It cannot be used to pay the cost of an optional effect. [C] It can still be destroyed or banished by an effect or have its effects negated, but not returned to hand or Deck. [DB 23936](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23936&request_locale=ja) [YGO 9](https://ygorganization.com/learnrulingspart9/) From the moment it is marked its Continuous Effects stop applying. It cannot activate Quick Effects either; its own triggers still can. [DB 13562](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13562&request_locale=ja) [DB 9497](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9497&request_locale=ja) [DB 7686](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7686&request_locale=ja) [DB 20565](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20565&request_locale=ja) [DB 9425](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9425&request_locale=ja)
- **DMG-11** [C] If the marked monster is destroyed by an effect in sub-step 4, it was not "destroyed by battle and sent to the GY". [YGO 9](https://ygorganization.com/learnrulingspart9/)
- **DMG-12** [O] If a battling monster leaves the field, or the attacker is changed to Defense Position, before calculation: no calculation, no damage, the Damage Step ends and the sub-steps in between open no window. Losing only the permission to attack DIRECTLY, or a "cannot attack" restriction that starts in the Damage Step, does not count: that attack goes on. [DB 8033](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8033&request_locale=ja) [DB 14807](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14807&request_locale=ja) [YGO 9](https://ygorganization.com/learnrulingspart9/) [DB 23968](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23968&request_locale=ja)
- **DMG-13** [O] "Battled" needs damage calculation to have been done. [RB 52](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29)
- **DMG-14** [O] An effect that itself performs damage calculation: nothing activates until the calculation is done. [DB 17195](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17195&request_locale=ja)
- **DMG-15** [O] "Until the end of the Damage Step" changes expire at the end of sub-step 5. [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/)
- **DMG-16** [O] Triggers of both players in one sub-step form one chain by TRG-3. [YGO 9](https://ygorganization.com/learnrulingspart9/) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **DMG-17** [C] A monster fixed as destroyed by battle keeps the name, Type, Attribute, Level, ATK and DEF it had at damage calculation until it leaves the field. [MDM](https://www.masterduelmeta.com/articles/quick-news/november-2023/rulling-change-ocg)
- **DMG-18** [U] When the Damage Step ends early (DMG-12), when a FLIP effect that was waiting for sub-step 4 activates was not found. Build: in sub-step 5. [DMG](https://www.yugioh-card.com/eu/play/damage-step-rules/)

## 13. Flip and battle position

- **FLIP-1** [O] FLIP effects activate whenever the monster is turned face-up: Flip Summon, being attacked, or a card effect. Mandatory unless "you can". [RB 11](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=8) [DB 11548](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11548&request_locale=ja)
- **FLIP-2** [O] Being destroyed while face-down is not being flipped. No FLIP effect. [DB 11550](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11550&request_locale=ja)
- **FLIP-3** [O] A monster Set this turn can be flipped by an effect this turn, and its FLIP effect activates. [DB 11548](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11548&request_locale=ja)
- **FLIP-4** [O] Flip Summon: by hand, only from face-down Defense to face-up Attack, not in the turn it was Set, once as its position change. Any number of monsters per turn. [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **FLIP-5** [O] A Flip Summon is a Summon: it has a negation window and a success window. [DB 24011](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24011&request_locale=ja) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **POS-1** [O] A Normal Summon puts a monster in face-up Attack Position; a Normal Set in face-down Defense Position. Face-up Defense is not possible by Normal Summon. [RB 24](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **POS-2** [O] A Special Summoned monster is face-up; the player chooses Attack or Defense unless the text says. [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **POS-3** [O] Manual position change: each monster once per turn, in Main Phase 1 or 2, not in the turn it was put on the field, not in Main Phase 2 if it declared an attack. [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **POS-4** [O] A position change by an effect does not use the manual change and is not bound by it. [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **POS-5** [O] A monster placed this turn cannot have its position changed manually by a new controller either. [DB 12426](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12426&request_locale=ja)
- **POS-6** [O] A monster temporarily banished and returned may have its position changed that turn, even if it was Summoned, changed or attacked before. [DB 24069](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24069&request_locale=ja)
- **POS-7** [O] Link Monsters have no DEF, are always in Attack Position, and cannot be turned face-down or to Defense. [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10)
- **POS-8** [O] When a monster is turned face-down: Equip Cards on it are destroyed; counters are removed; lingering effects on it end; its name, Type and stats are its printed ones when next seen. [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17) [DB 6134](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6134&request_locale=ja) [DB 12353](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12353&request_locale=ja) [DB 14991](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14991&request_locale=ja) [DB 24314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24314&request_locale=ja)
- **POS-9** [O] It stays "Special Summoned" and "Synchro / Link / Tribute Summoned", but no longer "Special Summoned from the Extra Deck / GY / Deck". [DB 16743](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16743&request_locale=ja) [DB 14641](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14641&request_locale=ja) [DB 24392](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24392&request_locale=ja)
- **POS-10** [O] After a temporary banish it keeps "Special Summoned from the Extra Deck" and its Summon type, but not "Summoned this turn" or facts about its materials. [DB 16743](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16743&request_locale=ja) [DB 22383](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22383&request_locale=ja) [DB 24392](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24392&request_locale=ja)
- **POS-11** [O] Control taken "until the End Phase" stays when the monster is turned face-down, but the riders written on that effect for the monster end. [DB 24100](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24100&request_locale=ja)

## 14. Summoning

### Normal Summon

- **SUM-1** [O] One Normal Summon OR Normal Set per turn, Tribute Summons included. Effects may give one more, once per turn in total: extra Normal Summons do not stack, and after using one no other effect that gives one can be activated that turn. [DB 24288](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24288&request_locale=ja) [RB 24](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15) [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **SUM-2** [O] Level 4 or lower: no Tribute. Level 5 or 6: 1. Level 7 or higher: 2. Same for a Tribute Set. [RB 24](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **SUM-3** [O] Tributes may be face-up or face-down monsters you control, in any zone. The monster needs a MMZ free after the Tribute. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30) [DB 20751](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20751&request_locale=ja) [DB 7467](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7467&request_locale=ja)
- **SUM-4** [O] Tributing is part of the procedure: no window between Tribute and Summon. "If Tributed" triggers join the check after the Summon. [DB 220](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=220&request_locale=ja) [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)

### Special Summon in general

- **SUM-10** [O] No limit per turn. Two families: by an activated effect (chain), or by a procedure without a chain (Synchro, Xyz, Link, and "you can Special Summon this card (from your hand) by ..."). [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15) [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/)
- **SUM-11** [O] A procedure is legal only in OPEN of TP's Main Phase, unless an effect performs it. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **SUM-12** [O] The monster must have a legal zone after its materials left. [RB 20](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=13) [DB 20751](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20751&request_locale=ja)
- **SUM-13** [O] If paying the procedure would switch on a "cannot Special Summon" lock for this summon, the summon is not legal. [DB 7965](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7965&request_locale=ja)

### Fusion

- **SUM-20** [O] Needs a card effect that Fusion Summons. Materials are the ones the Fusion Monster lists, from the places the effect allows. [RB 22](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14)
- **SUM-21** [O] Monster and materials are chosen at RESOLUTION, not at activation. Materials then go to the GY and the monster is Special Summoned. [RB 22](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14)
- **SUM-22** [O] At activation at least one legal Fusion must be possible. If none is possible any more at resolution, nothing happens and nothing is sent. [RB 22](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14) [PS 3](https://www.yugioh-card.com/eu/play/understanding-card-text/part-3-conditions-activations-and-effects/)
- **SUM-23** [O] Your own face-down monsters may be Fusion Material; they count with printed name and properties, not with name-changing effects. Your opponent's face-down monsters may not, even for an effect that uses their field. [DB 24314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24314&request_locale=ja) [DB 13268](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13268&request_locale=ja) [DB 19687](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19687&request_locale=ja)
- **SUM-24** [O] "Contact" Fusion Monsters with their own procedure are Special Summoned without a Spell and without a chain. [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/)
- **SUM-25** [O] Sending materials is by the effect, not a cost. [RB 22](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14)

### Ritual

- **SUM-30** [O] Activate the Ritual Spell; at resolution choose the Ritual Monster in the hand, Tribute monsters from hand or field, then Special Summon it to a MMZ. [RB 23](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14)
- **SUM-31** [O] The Level condition is the Ritual Spell's text: "equal or more" or "exactly equal". [DB 22880](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22880&request_locale=ja) Whether "equal or more" allows a needless extra Tribute was not found: [U], build: refuse it.
- **SUM-32** [O] Your own face-down monsters may be Tributed for it. [DB 22074](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22074&request_locale=ja) [DB 18101](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18101&request_locale=ja)
- **SUM-33** [O] The Spell goes to the GY after resolving. [RB 23](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=14)

### Synchro

- **SUM-40** [O] 1 Tuner plus 1 or more non-Tuners, all face-up on your field, Levels adding up exactly to the Synchro Monster's Level. Card text may change the recipe. Materials go to the GY. [RB 20](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=13) [RB 21](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=13)
- **SUM-41** [O] Face-down monsters, Xyz Monsters and Link Monsters cannot be Synchro Material: they have no usable Level. [DB 18060](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18060&request_locale=ja) [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10)

### Xyz

- **SUM-50** [O] Two or more (as listed) face-up monsters you control with the same Level as the Xyz Monster's Rank. They are placed under it. [RB 18](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=12) [RB 19](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=12)
- **SUM-51** [O] Tokens cannot be Xyz Material. [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27) [DB 11021](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11021&request_locale=ja)
- **SUM-52** [O] Material under a monster is not on the field, does not leave the field when attached, and has no effects unless its text says. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **SUM-53** [O] A detached material goes to its owner's GY. When the Xyz Monster leaves the field all its material goes to the GY; that is not "detaching". [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **SUM-54** [O] The material stays when the Xyz Monster is turned face-down or changes control. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **SUM-55** [O] Xyz Monsters have a Rank and no Level; Link Monsters have neither (SUM-41). A condition or sum that reads Levels never matches them. [RB 18](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=12)

### Link

- **SUM-60** [O] Face-up monsters you control, as listed. Their number equals the Link Rating; a Link Monster used as material may count as 1 or as its own Rating. [RB 13](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=9) [RB 14](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10)
- **SUM-61** [O] Tokens may be Link Material if the text fits. [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [DB 20757](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20757&request_locale=ja)
- **SUM-62** [O] Face-down monsters cannot be Link or Xyz Material. [DB 20744](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20744&request_locale=ja)
- **SUM-63** [D] No built-in ATK bonus for Link or Xyz Summons: no source gives one. ATK is the printed value. [RB 14](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [RB 18](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=12)

### Zones

- **ZONE-1** [O] 5 MMZ and 5 S/T Zones each, 1 Field Zone each, 2 EMZ shared. [RB 4](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=5) [RB 5](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=5)
- **ZONE-2** [O] Fusion, Synchro and Xyz Monsters from the Extra Deck go to any free own MMZ or a usable EMZ. No Link arrow is needed. [R21](https://www.yugioh-card.com/en/play/2021_rules_update/) [MR20](https://www.yugioh-card.com/japan/howto/masterrule2020/)
- **ZONE-3** [O] Link Monsters from the Extra Deck go to a usable EMZ or a free own MMZ that a Link arrow points to. [R21](https://www.yugioh-card.com/en/play/2021_rules_update/) [MR20](https://www.yugioh-card.com/japan/howto/masterrule2020/)
- **ZONE-4** [O] The arrow may belong to the opponent's Link Monster. The Q&A is official; I read it in translation. [YGO-MR20](https://ygorganization.com/ocg-new-master-rule-april-2020-revision-rulings/)
- **ZONE-5** [O] From GY, banished, hand or Main Deck every monster goes to a MMZ, never the EMZ. [RB 14](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [MR20](https://www.yugioh-card.com/japan/howto/masterrule2020/)
- **ZONE-6** [O] A player normally uses only one EMZ at a time. An empty EMZ belongs to nobody. When your EMZ monster is gone, the next one may go to either free EMZ, also when the old one is used as material for the new one. [MR20](https://www.yugioh-card.com/japan/howto/masterrule2020/) [DB 20746](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20746&request_locale=ja) [DB 20745](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20745&request_locale=ja) [DB 20732](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20732&request_locale=ja)
- **ZONE-7** [O] Both EMZ for one player only when a chain of co-linked Link Monsters joins them (Extra Link). [MR20](https://www.yugioh-card.com/japan/howto/masterrule2020/) [RB 12](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=9)
- **ZONE-8** [O] Losing the Link Monster that pointed at a zone does nothing to a monster already there. [YGO-MR20](https://ygorganization.com/ocg-new-master-rule-april-2020-revision-rulings/)
- **ZONE-9** [O] A monster in the EMZ is on its controller's field for every rule and effect. [DB 20749](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20749&request_locale=ja)
- **ZONE-10** [O] An arrow points at a zone next to its monster, seen from the controller's side; a monster in that zone is "linked". Two that point at each other are co-linked. [RB 12](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=9)
- **ZONE-11** [O] No free legal zone means no activation of an effect that only Special Summons. If zones run out before resolution, that part does nothing. [DB 20178](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20178&request_locale=ja)

### Revive limit

- **REV-1** [O] Ritual, Fusion, Synchro, Xyz and Link Monsters, and Main Deck monsters with "must be Special Summoned by ..." text, must first be Summoned in their proper way. [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **REV-2** [O] Until then they cannot be Special Summoned from GY or banished, even by an effect that ignores Summoning conditions. [DB 163](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=163&request_locale=ja) [DB 23799](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23799&request_locale=ja)
- **REV-3** [O] The proof "properly Summoned" belongs to the physical card. It holds in GY and banished. It is lost when the card goes back to hand, Deck or Extra Deck. [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15) [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/)
- **REV-4** [O] Extra Deck monsters properly Summoned once CAN be revived from the GY. [RB 25](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=15)
- **REV-5** [O] A negated Summon gives no proof (NEG-10). A Special Summon from the Extra Deck by an effect that does not perform the monster's own Summon type gives none either. [PS 5](https://www.yugioh-card.com/eu/play/understanding-card-text/part-5-special-summons/)

## 15. Spells and Traps

- **ST-1** [O] Activating from the hand needs a free S/T Zone. A Field Spell uses the Field Zone instead. [DB 263](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=263&request_locale=ja) [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17)
- **ST-2** [O] The card is put face-up in the zone when activated and stays there until it has resolved. Normal, Quick-Play and Ritual Spells and Normal and Counter Traps then go to the GY; Continuous, Equip and Field stay. [RB 28](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17) [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17) [RB 30](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=18)
- **ST-3** [O] Normal, Continuous, Equip, Field and Ritual Spells: only in your own Main Phase, in OPEN. A Set one may be activated in the turn it was Set. [RB 28](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17) [RB 31](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=18) [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- **ST-4** [O] Quick-Play Spells: from the hand in any phase of your own turn, the Battle Phase included. If Set, not in the turn it was Set, but afterwards in either player's turn. [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17)
- **ST-5** [O] Traps must be Set first and can be activated from the next turn on (either player's), in any phase. [RB 30](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=18)
- **ST-6** [O] TP may start a chain with a Trap or a Quick-Play Spell. They are not only for replies. [FET](https://www.yugioh-card.com/en/play/fast-effect-timing/) [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **ST-7** [O] Set any number of S/T per turn, zone space allowing. All kinds of Spell may be Set. [RB 31](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=18) [RB 36](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=21)
- **ST-8** [O] Field Spell: one per player; both players can have one. A new one sends the old one to the GY. It may be Set. [RB 5](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=5) [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17)
- **ST-9** [O] A Field or Continuous Spell cannot be sent to the GY just because its owner wants to. [DB 161](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=161&request_locale=ja) [DB 209](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=209&request_locale=ja)
- **ST-10** [D] A Field Spell's text decides who it helps. No default "owner only". [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17)
- **ST-11** [O] Equip Spell: targets a face-up monster at activation, on either field if the text allows. It is destroyed when that monster leaves the field, is turned face-down, or stops being a legal target. [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17) [DB 6134](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6134&request_locale=ja) [DB 8353](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8353&request_locale=ja) [D] An Equip Card on a monster used as Tribute or material goes to the GY before the window to negate that Summon opens.
- **ST-12** [O] When control of the equipped monster changes, the Equip Card stays with its own controller in its zone and keeps working. [DB 6297](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6297&request_locale=ja)
- **ST-13** [O] A Continuous, Field or Equip card that is removed before its own activation resolves does nothing, also not the one-time part on activation. A Normal, Quick-Play or Ritual Spell or Normal Trap destroyed in the chain still resolves, because it was not negated. [DB 5385](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=5385&request_locale=ja) [DB 9319](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9319&request_locale=ja)
- **ST-14** [O] Exception: a card that only stays on the field by its own text but is a Normal Spell still does its one-time part. [DB 111](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=111&request_locale=ja)
- **ST-15** [O] Activating a Continuous, Field or Equip card counts as activating a card and its effect. Placing it face-up by an effect does not. [DB 24092](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24092&request_locale=ja) [DB 24051](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24051&request_locale=ja)
- **ST-16** [O] An activated effect of a face-up Continuous card needs its own link each time. Exception: when a Set Continuous Trap is flipped, its controller may use one of its effects in that same link. It is one link and counts as one activation. [DB 15435](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15435&request_locale=ja) [DB 14557](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14557&request_locale=ja) Only one effect, and no other effect of that card in that chain; a card that was already face-up may use both. [DB 15752](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15752&request_locale=ja) Not for an effect whose text needs the card to be face-up already [DB 22345](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22345&request_locale=ja), nor for one the card gains from its own continuous effect [DB 8401](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8401&request_locale=ja).
- **ST-17** [O] Trap Monsters that are "still a Trap" use only a Monster Zone and leave the S/T Zone free. Turned face-down they go back to a S/T Zone as Set. [R21](https://www.yugioh-card.com/en/play/2021_rules_update/) [DB 24236](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24236&request_locale=ja) [DB 8627](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8627&request_locale=ja)
- **ST-18** [O] A monster card in a S/T Zone is not a monster. [DB 24038](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24038&request_locale=ja)
- **ST-19** [O] A Set S/T destroyed or moved cannot be chained to save itself if its timing or speed is wrong: normal activation rules apply, including the turn it was Set. [RB 30](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=18) [RB 45](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=25)
- **ST-20** [O] Counter Traps may be used in the Damage Step at every sub-step where their trigger occurs. [RB 41](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=23)

## 16. Tokens, counters, control

- **TOK-1** [O] Tokens are not in any Deck. They exist only on the field, face-up, and are Normal Monsters with the stats given. [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)
- **TOK-2** [O] A Token that would leave the field is removed from the game state. It never reaches GY, hand or banished. It can be destroyed and Tributed. [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)
- **TOK-3** [O] Tokens cannot be turned face-down. An effect that turns "all monsters" face-down skips them; if only Tokens are there it cannot be activated. [DB 7654](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7654&request_locale=ja)
- **TOK-4** [O] Token uses: Tribute yes, Synchro yes if it has a fitting Level, Link yes if it fits, Xyz no. [RB 49](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27) [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [DB 20757](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20757&request_locale=ja) [DB 13212](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13212&request_locale=ja)
- **TOK-5** [D] An effect that Special Summons a fixed number of Tokens needs that many free Main Monster Zones to activate. If fewer are free when it resolves, no Token is Summoned. No Konami answer found; ocgcore does this for [Scapegoat](https://github.com/ProjectIgnis/CardScripts/blob/master/official/c73915051.lua) and [Dandylion](https://github.com/ProjectIgnis/CardScripts/blob/master/official/c15341821.lua).
- **CNT-1** [O] Counters go only on cards a text allows. They may be removed as cost. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **CNT-2** [O] Counters are lost when the card leaves the field or is turned face-down. [DB 12353](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12353&request_locale=ja)
- **CTRL-1** [O] Taking control moves the monster to a free MMZ of the new controller, also from the EMZ. When it ends, the monster goes to the owner's MMZ, not back to the EMZ. [RB 15](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=10) [DB 20771](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20771&request_locale=ja)
- **CTRL-2** [O] No free MMZ: control cannot be taken. If the monster has to go back and its owner has no free MMZ, it is destroyed. [DB 20771](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20771&request_locale=ja) [DB 20721](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20721&request_locale=ja)
- **CTRL-3** [O] Exchange of control where both sides give a monster at the same time is legal even with full fields, if every monster comes from a MMZ. [DB 20123](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20123&request_locale=ja) [DB 20735](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20735&request_locale=ja)
- **CTRL-4** [O] A control change alone does not reset per-copy uses and does not make a new object. It does not allow a second attack or position change. [DB 16837](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=16837&request_locale=ja) [DB 12426](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12426&request_locale=ja)
- **CTRL-5** [O] Material, Equip Cards and counters stay with the monster. [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28) [DB 6297](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6297&request_locale=ja)

## 17. Continuous effects and ATK/DEF arithmetic

- **ATK-1** [O] Continuous effects apply without a chain while their source is face-up, in place and not negated. They start and stop at once. [RB 9](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=7) [RB 29](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=17)
- **ATK-2** [C] Keep a list of modifiers with source, kind and time stamp. Do not keep one summed number: several rules below need the list. [YGO-ATK](https://ygorganization.com/atkdefmodifierguide/)
- **ATK-3** [C] Order: (1) original value, printed or set by "original ATK becomes"; (2) "ATK becomes / is doubled / is halved / switched" by an activated effect, or a continuous "ATK is X"; (3) gains and losses still in force; (4) continuous halving, doubling or switching last. Within one kind the newest decides. [YGO-ATK](https://ygorganization.com/atkdefmodifierguide/) [DB 6164](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6164&request_locale=ja) [DB 11924](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11924&request_locale=ja)
- **ATK-4** [C] An activated "becomes / double / halve" freezes the CURRENT value. Activated gains before it are wiped for good. Continuous gains before it are hidden while it lasts and return if it ends. Gains after it are added on top. [YGO-ATK](https://ygorganization.com/atkdefmodifierguide/) [DB 8124](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8124&request_locale=ja) [DB 24432](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24432&request_locale=ja) [O] Exception: a continuous change the monster gives to itself always counts as "before", also when its condition becomes true or its negation ends later, so it is not added on top. [DB 11911](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11911&request_locale=ja) [DB 13052](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13052&request_locale=ja) [DB 9494](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9494&request_locale=ja) [D] A continuous gain that starts because a card was just placed on the chain counts from that moment, before every later link.
- **ATK-5** [O] An activated change of ORIGINAL ATK keeps gains and losses: they are added again to the new original. [DB 9588](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9588&request_locale=ja) [DB 22612](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22612&request_locale=ja)
- **ATK-6** [O] An activated change of original ATK wipes an earlier activated "ATK becomes". [DB 7944](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7944&request_locale=ja)
- **ATK-7** [O] A continuous "ATK becomes double the original" is worked out first and other continuous gains and losses are then applied: original 2000, doubled 4000, minus 2000 gives 2000. [DB 6248](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6248&request_locale=ja)
- **ATK-8** [O] Continuous halving is applied after losses: 4000 minus 2000, then half, gives 1000. [DB 11924](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11924&request_locale=ja) [DB 6164](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6164&request_locale=ja)
- **ATK-9** [O] A loss, then "ATK becomes double the original": the loss is wiped. Original 2000 minus 800, then doubled original, gives 4000. [DB 12357](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12357&request_locale=ja)
- **ATK-10** [O] Fractions round up at one half: 725 halved is 363. [DB 11530](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11530&request_locale=ja)
- **ATK-11** [C] ATK and DEF never show below 0. The hidden negative remainder is kept, so losing 2000 from 1500 and then gaining 1000 gives 500, not 1000. [YGO-ATK](https://ygorganization.com/atkdefmodifierguide/)
- **ATK-12** [O] Original ATK "?" counts as 0. [DB 9588](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9588&request_locale=ja) [DB 21762](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21762&request_locale=ja)
- **ATK-13** [O] Same rule as NEG-14: such changes stay when the source is negated. [DB 13409](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13409&request_locale=ja)
- **ATK-14** [O] ATK and DEF changes a monster gives only to itself end when it is negated, and do not return when the negation ends. [DB 18191](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18191&request_locale=ja) [YGO 12](https://ygorganization.com/learnrulingspart12/)
- **ATK-15** [O] Being turned face-down or leaving the field removes every modifier from the monster. [DB 14991](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14991&request_locale=ja)
- **ATK-16** [O] When an activated effect swaps the ATK of two monsters, each gets the other's current value; gains and losses from before are not applied again. [C] An ATK/DEF switch by an activated effect works the same way. [DB 24432](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24432&request_locale=ja) [YGO-ATK](https://ygorganization.com/atkdefmodifierguide/)
- **ATK-17** [D] "Can be used on" checks (such as "1500 or more ATK") read the current shown value. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)

## 18. Information

- **INFO-1** [O] Public to both: LP, number of cards in each hand and Deck, both GYs, all face-up cards, Xyz Material. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28) [RB 51](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **INFO-2** [O] Private: hand contents, Set cards, Deck order. A player may look at their own hand, own Set cards and own Extra Deck at any time. [RB 5](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=5) [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **INFO-3** [O] Nobody may look at their own Main Deck except when an effect searches it. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **INFO-4** [O] Revealed cards are shown to both players, then go back to being private. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **INFO-5** [O] Excavated cards are shown to both and count as in the Deck until moved. [RB 54](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **INFO-6** [O] A random choice must be unknown to both players when made. In the core: from the seeded generator. [RB 54](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **INFO-7** [D] A player who added a card "by name or kind" from Deck to hand shows it. The opponent may remember it; the client may keep showing it until the hand is shuffled or the card moves. [RB 55](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=30)
- **INFO-8** [U] Cards banished face-down are private to the opponent; whether the owner may look: not read in a source. Build: owner may look, opponent sees only the count. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **INFO-9** [D] The view sent to a LAN peer must hold no hidden id, no seed, no Deck order, no list of legal actions of the opponent, and no reason why the opponent is being asked. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)
- **INFO-10** [D] When a hidden card fails to be offered or an activation is impossible, the reason is shown to its owner only. [RB 50](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=28)

## 19. Everything UNCONFIRMED or client-only, in one place

| Point | What to build | Rule |
|---|---|---|
| Both players fail the same draw | tie | WIN-7 |
| LP paid to exactly 0: payment legal is confirmed; the instant loss is derived | payer loses at once | WIN-11 |
| Chain limit 16 in Master Duel | no rule limit, technical guard only | SS-8 |
| Owner looking at own face-down banished cards | allowed | INFO-8 |
| "Hidden places after public places" order in the Master Duel client | build it; official database says so, client not tested | TRG-4 |
| A negated Normal Summon uses up the turn's Normal Summon (community source, search extract only) | it is used up | OPT-11 |
| FLIP effect when the Damage Step ends early | activate in sub-step 5 | DMG-18 |
| One self-Summoning hand trigger per chain: per player or for both | per player | TRG-14 |
| Win set completed by the opening hand or normal draw | checked at once | WIN-8 |
| No needless Tribute in "equal or more" Rituals | refuse the needless Tribute | SUM-31 |
| Response toggle (Auto / On / Off) in Master Duel | client comfort only; the core always asks (FET-13) | FET-13 |

## 20. Facts the state must be able to store

Needed by the rules above. This list is a consequence, not a design.

- Phase with its step and Damage Step sub-step; the FET state; who is asked; passes in a row (FET-1, BAT-1, DMG-1).
- Last event batch, with "was it the last thing to happen" (TRG-6); waiting triggers with the place of the card at the event (TRG-8); triggers held for sub-step 4 (DMG-8).
- Per event: how the card was just before it moved: controller, zone, face-up or not, position, ATK, DEF, Level (MOVE-9); the card at the other end, such as the battling monster or the monster Summoned with a material.
- Effects of this phase already used, and whether mandatory ones are left (TURN-6).
- Per link: player, card object, effect index, place of activation, targets as objects, "activation negated", "effect negated" (NEG-1, TGT-5), "source was under a lingering negation" (NEG-6).
- For the attack: the opponent's monsters, the legal targets and whether a direct attack was legal, all at declaration (BAT-7, BAT-8); whether the attacker stopped being one (BAT-12).
- Per object: how Summoned, from where, this turn or not, properly Summoned, attacks declared, position changed, turn Set, per-copy uses (POS-9, REV-3, OPT-1); when its continuous effect started to apply (ATK-4); the card, as an object, it is equipped to or material of (MOVE-11).
- Per player: uses by name and effect index, two kinds, plus per duel (OPT-3 to OPT-5); Normal Summons left; names Special Summoned this turn, successful ones only (OPT-7); proof that a Battle Phase was conducted.
- A modifier list instead of one sum (ATK-2), with a mark on changes a monster gave only to itself (ATK-14).

## 21. Test scenarios

### 21.1 Fixture cards

Neutral test cards. Build them as data in the test module; names are free. The effects of the project's own cards always treat a target as "that target" (TGT-4). "You can" = optional. Unless a row says so, no card has a once-per-turn limit. DS = usable in the Damage Step.

| Key | Card |
|---|---|
| V3 | Normal L3 1000/1000 |
| V4 | Normal L4 1500/1200 |
| V4B | Normal L4 1800/1000 |
| V6 | Normal L6 2400/1000 |
| V8 | Normal L8 3000/2500 |
| W4 | Normal L4 0/2000 |
| Z4 | Normal L4 0/0 |
| T2 | Normal Tuner L2 500/500 |
| IF4 | L4 1200/1200. If Normal or Special Summoned: you can draw 1 |
| WHEN4 | L4 1200/1200. When Normal or Special Summoned: you can draw 1 |
| MUST4 | L4 1200/1200. When Normal or Special Summoned: gain 300 LP (mandatory) |
| GYIF | L4 1000/1000. If sent to the GY: you can draw 1 |
| GYWHEN | L4 1000/1000. When sent to the GY: you can draw 1 |
| GYMUST | L4 1000/1000. If sent to the GY: gain 200 LP (mandatory) |
| IGN | L4 1400/1000. Once per turn: you can gain 500 LP (Ignition) |
| HARD | L4 1400/1000. You can gain 500 LP (Ignition). Only use this effect of "HARD" once per turn |
| VEIL | L1 0/0. Hand, Quick, opponent's Main Phase: send this to the GY; target 1 face-up monster they control; negate its effects until the end of this turn |
| ASH | L3 0/1800. Hand, Quick: when an effect that draws, or adds from the Deck, is activated: discard this; negate that effect. Only use this effect of "ASH" once per turn |
| HANDWATCH | L4 1000/1000. Hand: when a monster is Normal Summoned: you can Special Summon this |
| GUARD | L7 2500/2000. Quick, once per turn: when a card or effect is activated: negate the activation, and if you do, destroy it. DS |
| FLIPKILL | L2 400/600. FLIP: target 1 monster on the field; destroy it |
| PIERCE | L4 2000/0. Piercing damage |
| FLOAT | L4 1400/1000. If destroyed by battle and sent to the GY: you can Special Summon 1 L4 from the Deck |
| HANDSS | L5 2100/1600. If only the opponent controls a monster, you can Special Summon this from your hand (no chain) |
| BOSS | L8 2800/2000. Cannot be Normal Summoned or Set. Must first be Special Summoned (from your hand) by banishing 1 monster from your GY |
| FUS6 | Fusion L6 2200/1800. V3 + V4 |
| RIT6 | Ritual L6 2300/1500 |
| SYN6 | Synchro L6 2300/1600. 1 Tuner + 1 or more non-Tuners |
| XYZ4 | Xyz R4 2000/2000. 2 L4. Once per turn: detach 1; draw 1 (Ignition) |
| LINK1 | Link-1 800. 1 monster. Arrow: bottom |
| LINK2 | Link-2 1500. 2 monsters. Arrows: bottom left, bottom right |
| LINK3 | Link-3 2300. 2 or more monsters. Arrows: top, bottom left, bottom right |
| LINK2E | Link-2 1400. 2 Effect Monsters. Arrows: left, right |
| DRAW2 | Normal Spell. Draw 2 |
| WIPE | Normal Spell. Destroy all monsters on the field |
| BURN | Normal Spell. Opponent takes 1000 |
| BOTHBURN | Normal Trap. Both players take 1000 |
| SEARCHDRAW | Normal Spell. Add 1 L4 from Deck to hand, then draw 1 |
| SUMMDRAW | Normal Spell. Special Summon 1 L4 from your hand, then draw 1 |
| REVIVE | Normal Spell. Target 1 monster in either GY; Special Summon it to your field |
| TAKE | Normal Spell. Target 1 monster the opponent controls; take control until the End Phase |
| FUSE | Normal Spell. Fusion Summon 1 Fusion Monster, using monsters from your hand or field |
| RITE | Ritual Spell. Ritual Summon RIT6 from your hand by Tributing monsters from hand or field whose Levels total 6 or more |
| TOKENS | Normal Spell. Special Summon 2 Tokens (L1 0/0) |
| SHOT | Quick-Play. Target 1 Spell/Trap on the field; destroy it |
| UP | Quick-Play. Target 1 face-up monster; +1000 ATK until the end of this turn. DS |
| DOWN | Quick-Play. Target 1 face-up monster; -800 ATK until the end of this turn. DS |
| CHALICE | Quick-Play. Target 1 face-up monster; +400 ATK, its effects are negated, until the end of this turn. DS |
| BOOK | Quick-Play. Target 1 face-up monster; turn it face-down Defense |
| BLINK | Quick-Play. Target 1 monster; banish it, then return it to the field |
| EQ | Equip Spell. +700 ATK |
| DOUBLE | Equip Spell. The monster's ATK is double its original ATK |
| FIELD | Field Spell. All monsters on the field gain 300 ATK |
| HALF | Continuous Spell. Halve the ATK of all monsters the opponent controls |
| ENTRY | Continuous Spell. When this card is activated: gain 1000 LP. While face-up: your monsters gain 200 ATK |
| TD1 | Normal Trap. Draw 1 |
| LIM | Normal Trap. Gain 400 LP. You can only activate 1 "LIM" per turn |
| TRAPHOLE | Normal Trap. When the opponent Normal or Flip Summons a monster with 1000 or more ATK: target it; destroy it |
| TORRENT | Normal Trap. When a monster is Summoned: destroy all monsters on the field |
| MIRROR | Normal Trap. When an opponent's monster declares an attack: destroy all their Attack Position monsters |
| STOPATK | Normal Trap. When an opponent's monster declares an attack: negate the attack |
| CALL | Continuous Trap. Target 1 monster in your GY; Special Summon it in Attack Position |
| DRAIN | Continuous Trap. Pay 1000 LP to activate. All face-up monsters on the field have their effects negated |
| NOPE | Counter Trap. When a Spell/Trap Card or monster effect is activated: negate the activation, and if you do, destroy it |
| SOLEMN | Counter Trap. When a monster would be Summoned: pay half your LP; negate the Summon, and if you do, destroy it |

### 21.2 Common start

Unless the row says otherwise: P0 is the turn player, turn 3 (so battle is allowed), Main Phase 1, OPEN state, 8000 LP each, 20 cards in each Deck, empty field and hands except the cards listed, S/T listed as "Set" were Set on an earlier turn, monsters listed were placed on an earlier turn, face-up Attack Position. "Pass" means the player declines the window. Where a player is not mentioned they pass every window. MMZ columns are 0 to 4 from the controller's left; the left EMZ is above P0's column 1, the right one above column 3.

(U) after an id: the expected result rests on an UNCONFIRMED or derived rule; keep the test, but expect it to change if a source appears.

The 163 rows cover the rules most likely to break; they do not cover every rule. Rows T141 to T163 come from a review of the design; helper cards that appear only in one row are described in that row. Rules with no row here still bind, and should get a test when the matching card effect is built (for example BAT-14, FET-23, POS-9, ST-17).

### 21.3 Table

#### Setup and turn

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T001 | Deck lists of 39, 40, 60, 61 main cards; Extra 15, 16 | validate each | 39 refused, 40 and 60 accepted, 61 refused; Extra 15 accepted, 16 refused | SET-1 |
| T002 | Deck with 3 copies of V4 plus 1 card with another code but the same NAME | validate; build the two cards by hand, because the card loader refuses two cards with one name | refused: 4 copies by name | SET-2 |
| T003 | Seed for which no monster is in P0's top 5 cards | start the duel | hand is exactly the top 5 cards of the shuffled Deck; no swap | SET-5 |
| T004 | Turn 1, P0 goes first | run the Draw Phase | P0 still has 5 cards; Draw Phase window was offered to both; no Battle Phase action in Main Phase 1 | TURN-3, TURN-4 |
| T005 | Turn 2, P1 goes second | run the Draw Phase, then Main Phase 1 | P1 has 6 cards; P1 may enter the Battle Phase | TURN-2, TURN-4 |
| T006 | Turn 1, P1 hand VEIL; P0 Normal Summons IF4 | P0 activates IF4; P1 chains VEIL | legal: a hand effect works on turn 1 as NTP; IF4's draw does nothing | TRG-2, NEG-6 |
| T007 | P0 ends Main Phase 1 without a Battle Phase | pass | goes to the End Phase; Main Phase 2 is never offered | TURN-9 |
| T008 | P0 has 8 cards in hand in the End Phase | both pass | P0 must discard 2, own choice, hand 6; P1 with 9 cards discards nothing | TURN-12 |
| T009 | P0 has 7 cards in hand incl. GYIF, End Phase | discard GYIF; P0 activates its draw | one new chain; hand 7 again; P0 discards 1 more; a second GYIF discarded there does not trigger | TURN-13 |
| T010 | P1 has Set TD1, P0 wants to leave the Draw Phase | P1 activates TD1 in the Draw Phase | legal; P1 draws 1; play returns to P0 in OPEN of the Draw Phase | TURN-5, FET-5 |
| T011 | Turn 61 reached with both Decks not empty | continue | no result is declared; the duel goes on | SET-7 |

#### Winning and losing

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T012 | P1 LP 1000; P0 hand BURN | BURN resolves | P0 wins at once; no more windows | WIN-1, WIN-3 |
| T013 | Both LP 1000; P0 has Set BOTHBURN | activate | draw | WIN-2 |
| T014 | P0 Deck empty | P0's Draw Phase, not the first turn | P0 loses when the normal draw cannot be made | WIN-4 |
| T015 | P0 Deck empty in Main Phase 1 | end the turn | no loss for P0; P0 loses only at the next required draw | WIN-4 |
| T016 | P0 Deck has 1 card, hand DRAW2 | try to activate DRAW2 | not legal | WIN-6 |
| T017 | P0 Deck has 2 cards, hand DRAW2 and Set TD1 | DRAW2 as CL1, P1 passes, P0 chains TD1 | TD1 draws 1; DRAW2 resolves with 1 card left; P0 loses | WIN-5, WIN-6, FET-6 |
| T018 (U) | P0 LP 1000, Set DRAIN; IF4 of P1 on the field | activate DRAIN | payment is legal, LP 0, P0 loses before DRAIN resolves | WIN-10, WIN-11 |
| T019 | P0 LP 900, Set DRAIN | try to activate DRAIN | not legal | WIN-10 |
| T020 | P0 LP 500; P0 V4 (1500) attacks a P1 monster with 2100 ATK | damage calculation: P0 takes 600 | P0 loses at damage calculation; no destruction trigger, no later sub-step | BAT-25, WIN-3 |

#### Fast Effect Timing

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T021 | P0 hand V4; P1 no legal answer | Normal Summon V4 | order of states: negation window, TRIGGER_CHECK, TP_FAST(P0), NTP_FAST(P1), OPEN | FET-1, FET-20 |
| T022 | P0 hand V4 and UP | Normal Summon V4, P0 activates UP on V4 in TP_FAST | UP is CL1 before P1 was asked; P1 may chain | FET-1, FET-12 |
| T023 | P0 hand V4, IGN on field; P1 Set TORRENT | Normal Summon V4; both pass; P0 activates IGN; P1 tries TORRENT | TORRENT is not legal: the Summon is over | FET-9 |
| T024 | P0 hand V4, IGN on field; P1 Set TORRENT | Normal Summon V4; P0 passes TP_FAST; P1 activates TORRENT | legal; all monsters destroyed; P0 never got to use IGN in between | FET-3, FET-4 |
| T025 | P0 hand V4 and UP; P1 Set TORRENT | Normal Summon V4; P0 activates UP as CL1; P1 chains TORRENT | legal: same first chain after the Summon | FET-10 |
| T026 | P0 hand V4, Set TD1; P1 Set TORRENT | Normal Summon V4; P0 activates TD1 as CL1; both pass; it resolves; P1 now tries TORRENT | not legal: a second chain is not in response to the Summon | FET-10 |
| T027 | P0 hand SHOT, Set TD1; P1 no cards | P0 activates TD1; P1 passes; P0 chains SHOT on TD1 | legal: chain to your own link; SHOT destroys TD1; TD1 still draws 1 | FET-6, ST-13 |
| T028 | P0 hand V4, V3 and DRAW2; Normal Summon V4, TRIGGER_CHECK is empty | in TP_FAST P0 tries DRAW2, then tries to Set a card | both refused; legal again once P1 passed and OPEN is back | FET-2, FET-3 |
| T029 | P0 asks to end Main Phase 1; P1 Set TD1 | P1 activates TD1 in NTP_BEFORE_END; it resolves; both pass | still Main Phase 1; P0 may still Normal Summon | FET-5 |
| T030 | P0 asks to end Main Phase 1; P1 passes | - | next phase starts in OPEN with P0; P1 is not asked first | FET-1, FET-12 |
| T031 | P0 hand 1 card, P1 hand ASH; P0 activates DRAW2 | inspect the P0 view while P1 is asked | P0's view does not say whether P1 has a legal answer nor which card | FET-13, INFO-9 |
| T032 | P0 hand SHOT, no Set card; Battle Phase Start Step | P0 activates SHOT from hand on P1's Set card | legal: Quick-Play from hand in own Battle Phase, starting a chain | ST-4, ST-6 |

#### Summon windows

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T033 | P0 hand V4; P1 Set SOLEMN, LP 8000 | Normal Summon V4; P1 activates SOLEMN | P1 LP 4000; V4 in P0's GY; no "Summoned" event; P0 cannot Normal Summon again this turn | FET-20, NEG-8, OPT-11 |
| T034 | P0 hand REVIVE, V4 in GY; P1 Set SOLEMN | REVIVE resolves | no negation window; SOLEMN is never offered for this Summon | FET-22 |
| T035 | P0 hand REVIVE, V4 in GY; P1 Set NOPE | P0 activates REVIVE; P1 chains NOPE | REVIVE negated and in GY; V4 stays in the GY | FET-22, NEG-1 |
| T036 | P0 hand V4; P1 Set TORRENT and TRAPHOLE | Normal Set V4 | no Summon event; neither Trap can be used | FET-25 |
| T037 | P0 hand V3, face-down V4 Set last turn; P1 Set TRAPHOLE | Flip Summon V4; P1 activates TRAPHOLE | legal; V4 destroyed; P0 may still Normal Summon V3 | FLIP-5, FLIP-4, SUM-1 |
| T038 | P0 field T2 and V4, Extra SYN6; P1 Set SOLEMN | Synchro Summon SYN6; SOLEMN negates; later P0 activates REVIVE targeting SYN6 | T2, V4 and SYN6 in GY; SYN6 is not a legal target for REVIVE | NEG-8, NEG-10, REV-5 |
| T039 | P0 hand SUMMDRAW, WHEN4; P1 Set TORRENT | SUMMDRAW resolves: WHEN4 Summoned, then draw | TORRENT ("when") cannot be used: the draw was last; WHEN4 cannot draw either | TRG-6, TRG-20 |

#### Chains and Spell Speed

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T040 | P0 activates DRAW2; P1 Set TD1 and NOPE | P1 chains TD1; P0 passes; P1 tries to chain NOPE to own TD1 | legal; NOPE negates TD1 and destroys it; DRAW2 resolves: P0 +2, P1 +0 | SS-2, SS-4, FET-6 |
| T041 | P0 activates DRAW2, P1 chains NOPE, P0 has Set TD1 and another Set NOPE | P0 tries TD1, then NOPE | TD1 refused (SS2 against SS3); NOPE legal; P1's NOPE is negated; P0 draws 2 | SS-2 |
| T042 | P0 GYIF and P1 GYIF on the field; P0 hand WIPE | WIPE resolves | one new chain after WIPE: P0's GYIF is CL1, P1's CL2; P1 draws first | SS-5, TRG-3 |

#### Triggers

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T043 | P0 has GYMUST and GYIF, P1 has GYMUST and GYIF on the field; P0 WIPE | both use everything | CL1 P0 GYMUST, CL2 P1 GYMUST, CL3 P0 GYIF, CL4 P1 GYIF; resolve 4 to 1 | TRG-3 |
| T044 | P0 hand HANDWATCH and IF4; P1 no cards | Normal Summon IF4; P0 wants both | IF4 (public) is CL1; then P1 is asked first; after P1 passes, HANDWATCH may be CL2 | TRG-4 |
| T045 | P0 Normal Summons V4, hand HANDWATCH; P1 Set TORRENT | P0 activates HANDWATCH as CL1; P1 chains TORRENT | V4 destroyed first, then HANDWATCH is Special Summoned and survives | TRG-5, SS-4 |
| T046 | P0 controls GYWHEN; P0 hand V6 | Tribute GYWHEN, Tribute Summon V6 | GYWHEN cannot draw: the Summon was the last thing | TRG-6, SUM-4 |
| T047 | P0 controls GYIF; P0 hand V6 | Tribute GYIF, Tribute Summon V6 | after the Summon GYIF may draw | TRG-7, SUM-4 |
| T048 | P1 activates TD1 as CL1; P0 chains an effect that destroys P0's own GYWHEN as CL2 | resolve | GYWHEN cannot draw (CL1 resolved after); the same with GYIF can | TRG-6, TRG-7 |
| T049 | P0 GYIF on the field; CL1 will banish all cards in both GYs; CL2 destroys GYIF | the chain resolves | GYIF does not activate: it changed place before it could | TRG-8 |
| T050 | P0 WIPE destroys 3 P1 monsters while P1 has a face-up S/T "each time a monster is destroyed: place 1 counter" (mandatory, activated) | WIPE resolves | it activates once, not three times | TRG-10 |
| T051 | P0 activates SEARCHDRAW; P1 discards ASH | resolve | whole effect negated: no search and no draw; SEARCHDRAW in GY | NEG-1, NEG-12 |
| T052 | P0 activates DRAW2 twice; P1 hand 2 ASH | P1 uses ASH on the first | the second ASH cannot be used this turn | OPT-3 |

#### Cost, targets, resolution

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T053 | P0 has 3000 LP and Set DRAIN; P1 Set NOPE | P0 activates DRAIN paying 1000; NOPE negates | P0 LP 2000: the cost is not refunded; DRAIN in GY | COST-2, NEG-1 |
| T054 | P0 hand UP; V4 of P0 on field; P1 Set Trap "target 1 monster; destroy it" | P0 UP on V4; P1 chains the Trap on V4 | V4 destroyed; UP does nothing and goes to the GY | TGT-6, TGT-5 |
| T055 | P0 UP on V4 as CL1; P1 chains BLINK on V4 | resolve | V4 is back on the field with 1500 ATK: UP lost its target | TGT-5, MOVE-11 |
| T056 | P0 activates WIPE with 1 P1 monster; P1 chains BLINK on it | resolve | the monster is back on the field and is destroyed by WIPE: no target was needed | TGT-2, SS-4 |
| T057 | P0 hand SEARCHDRAW, no L4 in Deck | try to activate | refused | RES-1 |
| T058 | P0 hand SEARCHDRAW, 2 L4 in a Deck of 10 | resolve | 1 card added, Deck shuffled with the seeded generator, then top card drawn; same seed gives the same card | RES-1, INFO-6 |

#### Once per turn

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T059 | P0 controls two HARD | activate one, try the other | second refused | OPT-3 |
| T060 | P0 HARD activates; P1 Set NOPE negates and destroys it; P0 revives it and tries again | try to activate | refused | OPT-3 |
| T061 | P0 Set two LIM; P1 Set NOPE | P0 activates LIM; NOPE negates the ACTIVATION; P0 activates the second LIM | legal; LP +400 | OPT-4 |
| T062 | P0 Set two LIM; P1 has an effect that negates only the EFFECT of LIM | first LIM's effect negated; P0 tries the second | refused | OPT-4, NEG-1 |
| T063 | P0 IGN used; BLINK on IGN | activate IGN again | legal: new object | OPT-1, MOVE-11 |
| T064 | P0 hand 3 DRAW2, Deck 20 | play all three | all legal: 6 cards drawn | OPT-8 |
| T065 | "Special Summon X once per turn" monster X whose Synchro Summon was negated by SOLEMN; second X available | Synchro Summon the second X | legal | OPT-7 |

#### Negation

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T066 | P0 activates ENTRY; P1 chains SHOT on ENTRY | resolve | ENTRY destroyed; no 1000 LP | ST-13 |
| T067 | P0 activates ENTRY; P1 Set NOPE | NOPE negates the activation | ENTRY in GY, no LP, not on the field | NEG-1, NEG-2 |
| T068 | P0 activates DRAW2; P1 chains SHOT on DRAW2 | resolve | DRAW2 destroyed, but P0 still draws 2 | ST-13, COST-4 |
| T069 | P0 controls GUARD; P1's turn, P1 activates DRAW2 | GUARD negates; later the same turn P1 activates BURN | first negated and destroyed; second cannot be answered by GUARD (once per turn) | NEG-1, OPT-1 |
| T070 | P0 IGN activates; P1 chains Set DRAIN | resolve | DRAIN is face-up first, IGN is still on the field: its effect is negated, 0 LP gained | NEG-7 |
| T071 | P0 GUARD's "negate and destroy" against P1's IGN; P1 chains a Quick effect that returns IGN to the hand | resolve | activation negated; IGN stays in the hand, not destroyed | NEG-4 |

#### Battle and Damage Step

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T072 | P0 V4B 1800, P1 V4 1500 in Attack | attack | P1 takes 300; V4 destroyed in sub-step 5 | BAT-20, DMG-1 |
| T073 | P0 V4, P1 W4 face-up Defense 2000 | attack | P0 takes 500; nothing destroyed | BAT-21 |
| T074 | P0 PIERCE 2000, P1 V4 in Defense 1200 | attack | P1 takes 800; V4 destroyed | BAT-22 |
| T075 | P0 Z4, P1 Z4, both Attack | attack | nothing destroyed, no damage | BAT-24 |
| T076 | P0 V4, P1 has only LINK1 in the EMZ | try a direct attack | refused; LINK1 is the only target | BAT-4, ZONE-9 |
| T077 | P0 V4 attacks P1's only monster V3; P1 activates BLINK on V3 in the Battle Step | resolve | replay: P0 may attack V3 again or stop; V4 counts as having declared | BAT-7, BAT-9, MOVE-11 |
| T078 | P0 V4 attacks directly; P1 activates CALL and Special Summons W4 | resolve | replay: V4 may attack W4 or stop; a direct attack is no longer legal | BAT-7 |
| T079 | P0 V4 and V4B; V4 attacks V3, P1's only monster; P1 removes V3 by an effect in the Battle Step | resolve | replay: V4 may attack directly; or stop and V4B attacks directly instead | BAT-7, BAT-9 |
| T080 | After a replay P0 stops V4's attack, then goes to Main Phase 2 | try to attack with V4 again; try to change V4 to Defense | both refused | BAT-9, POS-3 |
| T081 | P0 V4 attacks; P1 MIRROR | activate at the declaration | all P0 Attack Position monsters destroyed; no Damage Step | BAT-6, BAT-13 |
| T082 | P0 V4 attacked V3; P1 let the declaration chain pass; later in the Battle Step a replay happened | P1 tries MIRROR after the target was chosen again | refused: no new declaration | BAT-10 |
| T083 | P0 V4 attacks V3; P1 BOOK on V4 in the Battle Step | resolve | attack ends; V4 face-down Defense | BAT-12 |
| T084 | P0 V4 attacks V3 (1000); P1 Set UP, used on V3 in sub-step 2 | calculate | V3 has 2000; V4 destroyed; P0 takes 500 | DMG-3, BAT-20 |
| T085 | As the row above, but P1 tries UP in sub-step 3 | try | refused | DMG-3 |
| T086 | P0 V4 attacks; P1 has Set SHOT, TD1, TORRENT | try each | all refused | DMG-2, DMG-4 |
| T087 | P0 V4 destroys P1 FLOAT by battle; in sub-step 5 FLOAT Special Summons WHEN4 from the Deck; P0 has Set TORRENT | P0 tries TORRENT; P1 uses WHEN4's draw | TORRENT refused; WHEN4 may draw | DMG-4, DMG-2 |
| T088 | P0 V4 attacks face-down FLIPKILL (DEF 600) | run the Damage Step | flipped in sub-step 2; calculated: FLIPKILL marked; in sub-step 4 FLIP targets V4 and destroys it; FLIPKILL goes to the GY in sub-step 5 | DMG-1, DMG-8, FLIP-1 |
| T089 | As the row above, but P0 has only V4 and P1 only FLIPKILL | choose the FLIP target | FLIPKILL itself is not a legal target: marked as destroyed | DMG-9, DMG-10 |
| T090 | P0 V4 attacks V3; both controllers' "after damage calculation: draw 1" mandatory effects | sub-step 4 | one chain: P0's CL1, P1's CL2 | DMG-16, TRG-3 |
| T091 | P0 V4B attacks V4; in sub-step 1 a "start of the Damage Step: destroy that monster" effect destroys V4 | continue | no calculation, no damage, no replay; no window of sub-steps 2, 3 or 4 opens for either player; V4B cannot attack again | DMG-12, BAT-13 |

#### Flip and position

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T092 | Face-down FLIPKILL of P1; P0 WIPE | resolve | FLIPKILL destroyed; no FLIP effect | FLIP-2 |
| T093 | P0 Sets V4 this turn | try Flip Summon this turn; next turn | refused; legal next turn, to Attack Position | FLIP-4 |
| T094 | P0 Normal Summons V4 | try to change it to Defense this turn | refused | POS-3 |
| T095 | P0 V4 with EQ (2200) and one counter; P1 BOOK on V4 | resolve | EQ destroyed; counter gone; V4 face-down; later face-up ATK 1500 | POS-8, ST-11, ATK-15 |
| T096 | P0 LINK2 in play; P1 BOOK on LINK2 | try to activate | not a legal target | POS-7 |

#### Summoning and zones

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T097 | P0 hand V6, V8; field V4 | Normal Summon V6 with 1 Tribute; V8 instead | V6 legal; V8 refused with 1 Tribute | SUM-2 |
| T098 | P0 MMZ full (5 V4), hand V6 | Tribute Summon V6 | legal: the Tribute frees the zone | SUM-3 |
| T099 | P0 field T2 face-up, V4 face-down; Extra SYN6 | try Synchro Summon | refused; legal if V4 is face-up | SUM-40, SUM-41 |
| T100 | P0 field 2 V4; Extra XYZ4 | Xyz Summon in the MMZ; detach 1; then XYZ4 is destroyed | legal without any Link; ATK 2000, no bonus; detached V4 in GY; the last material goes to the GY too | SUM-50, SUM-53, SUM-63, ZONE-2 |
| T101 | P0 field 2 GYIF, Extra XYZ4 | Xyz Summon; later detach 1 | no trigger at the Xyz Summon; GYIF may draw when detached to the GY | SUM-52, SUM-53 |
| T102 | P0 2 Tokens; Extra a Rank 1 Xyz (2 L1) and LINK2 | try both | Xyz refused; LINK2 legal | SUM-51, SUM-61 |
| T103 | P0 hand FUSE, V3; field face-down V4; Extra FUS6 | activate FUSE; at resolution choose materials | legal; monster and materials are asked at resolution, not at activation; FUS6 Summoned | SUM-21, SUM-23 |
| T104 | P0 hand V3 and V4, Extra FUS6, no FUSE | list legal actions | no Fusion Summon offered | SUM-20 |
| T105 | P0 FUSE activated with V3, V4 on the field; P1 chains a Trap destroying V4; no other V4 | resolve | nothing happens; V3 stays; FUSE in GY | SUM-22 |
| T106 | P0 hand RITE, RIT6, V3 and V4 in hand | resolve RITE Tributing V3 + V4 (7) | legal; RIT6 in a MMZ, not the EMZ; RITE in GY | SUM-30, SUM-31, ZONE-5 |
| T107 | P1 controls V4, P0 controls nothing; P0 hand HANDSS; P1 Set SOLEMN | Special Summon HANDSS (no chain) | no chain link is made by the Summon; SOLEMN may be used in the negation window; P0 keeps the Normal Summon | SUM-10, FET-20 |
| T108 | P0 field 2 V4, no Link on the field, EMZ both free; Extra LINK2, second Extra LINK2 | Link Summon LINK2; choose zone | offered zones: both EMZ only, no MMZ | ZONE-3 |
| T109 | P0 LINK2 in the left EMZ, V4 in columns 1, 3 and 4; Extra LINK3 | Link Summon LINK3 | keeping LINK2: only MMZ 0 and 2 are offered. Using LINK2 as material: only the two EMZ are offered | ZONE-3, ZONE-6, ZONE-10 |
| T110 | P0 LINK2 in the EMZ; Extra SYN6, FUS6, XYZ4 with materials | Summon each | any free MMZ is offered, linked or not | ZONE-2 |
| T111 | P1 LINK3 in the left EMZ with its top arrow pointing to P0's column 1; right EMZ held by P0; Extra LINK2 | P0 Link Summons LINK2 | P0's MMZ 1 is offered | ZONE-4, ZONE-10 |
| T112 | P0 LINK2 in the EMZ and SYN6 in a linked MMZ; LINK2 is destroyed | - | SYN6 stays | ZONE-8 |
| T113 | P0 Link-2 in the EMZ plus V4; Extra LINK3 | Link Summon with LINK2 (as 2) + V4 (as 1) | legal | SUM-60 |

#### Revive limit

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T114 | SYN6 sent from the Extra Deck to the GY by an effect; P0 REVIVE | try to target SYN6 | refused | REV-2 |
| T115 | SYN6 Synchro Summoned, destroyed; P0 REVIVE | target SYN6 | legal; goes to a MMZ even if both EMZ are free | REV-4, ZONE-5 |
| T116 | SYN6 properly Summoned, returned to the Extra Deck, then sent to the GY by an effect; REVIVE | target SYN6 | refused: proof lost | REV-3 |
| T117 | BOSS discarded from the hand; REVIVE | target BOSS | refused | REV-1 |
| T118 | P1 SYN6 (properly Summoned) in P1's GY; P0 REVIVE | target it | legal; on P0's field; when destroyed goes to P1's GY | REV-4, MOVE-5 |

#### Spells and Traps

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T119 | P0 Sets TD1 this turn | try to activate this turn; in P1's next turn | refused; legal | ST-5 |
| T120 | P0 Sets SHOT this turn | try this turn; in P1's turn | refused; legal | ST-4 |
| T121 | P0 Sets DRAW2 | activate it this same turn; try it in P1's turn | legal; refused | ST-3 |
| T122 | P1's turn; P0 hand SHOT | P0 tries to activate from the hand | refused | ST-4 |
| T123 | P0 S/T Zones full; hand DRAW2, FIELD | activate each | DRAW2 refused; FIELD legal | ST-1 |
| T124 | P0 FIELD face-up; V4 on both sides | read ATK; then P0 activates another FIELD | both 1800; old one goes to the GY, "sent", not destroyed; P1 may have a Field Spell at the same time | ST-8, ST-10 |
| T125 | P1's turn; P0 has EQ on V4; P1 hand TAKE | TAKE on V4 resolves | V4 on P1's side with 2200; EQ stays in P0's zone | ST-12, CTRL-1 |
| T126 | P0 uses CALL on GYIF; P1 chains SHOT on CALL | resolve | CALL gone before resolving: GYIF stays in the GY | ST-13 |

#### Tokens and control

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T127 | P0 TOKENS; one Token destroyed by battle; one returned to hand by an effect | - | neither reaches GY or hand; counts of both zones unchanged | TOK-2 |
| T128 | P0 Token and V4; P1 effect "turn all monsters face-down" | resolve; then with only Tokens | V4 turned, Token stays face-up; second case cannot be activated | TOK-3 |
| T129 | P0 TAKE on P1's LINK2 in the EMZ | resolve; then the End Phase | LINK2 in P0's MMZ; returns to P1's MMZ, not the EMZ | CTRL-1, TURN-15 |
| T130 | P0 TAKE on P1's V4; P1 then fills its own 5 MMZ by effects | End Phase | V4 cannot return and is destroyed; goes to P1's GY | CTRL-2, MOVE-5 |

#### ATK arithmetic

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T131 | V4 1500 with EQ (+700), FIELD (+300), UP (+1000) | read ATK; turn ends | 3500; then 2500 | ATK-3, TURN-15 |
| T132 | V4 1500 with DOWN twice | read; then UP (+1000) | 0 shown; then 900 (1500 - 1600 + 1000) | ATK-11 |
| T133 | Original 2000 with DOUBLE, then DOWN (-800) | read | 3200 | ATK-7 |
| T134 | Original 2000 with DOWN (-800), then activated "ATK becomes double its original" | read | 4000 | ATK-9 |
| T135 | Original 2000 with EQ (+700), opponent's HALF | read | 1350: halving last | ATK-8 |
| T136 | ATK 725 halved | read | 363 | ATK-10 |
| T137 | V4 1500 with UP (2500), then activated "ATK is halved until the end of this turn"; then DOWN | read each | 1250; then 450 | ATK-4 |

#### Information and determinism

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T138 | P1's view while P0 holds 4 cards, 2 Set S/T, 1 face-down monster | serialise P1's view | counts and zones only; no ids, no codes, no Deck order, no seed | INFO-2, INFO-9 |
| T139 | P0 activates SEARCHDRAW | serialise P1's view after | the added card was shown; the drawn card was not | INFO-7, INFO-2 |
| T140 | Same seed, same decks, same list of moves | run twice; also save and reload in the middle of an open chain | identical state, events and random results | INFO-6, FET-13 |

#### Rows added after the design review

| Id | Start position | Actions | Expected result | Rules |
|---|---|---|---|---|
| T141 | P0 has V4 in 4 MMZ, hand XLOOP: "If Summoned: banish this" and "If banished: Special Summon this in Attack Position", both mandatory. Nobody else has a legal answer | Normal Summon XLOOP | the core returns; the duel is aborted with no winner; replaying the same moves aborts at the same point | SET-7 |
| T142 | P0's End Phase. P0 controls XENDMAY ("During the End Phase: you can draw 1"), P1 controls XENDMUST ("During the End Phase: gain 300", mandatory) | P0 passes; P1 passes; P0 passes again; later P0 uses XENDMAY | P1 is made to activate XENDMUST only after both passed; it is CL1 of its own chain; XENDMAY can still be used afterwards, once, in another chain | TURN-6, TURN-11, TURN-16 |
| T143 | P0 hand XPAY ("If Normal Summoned: you can discard 1 card; gain 500") and GYIF | Normal Summon XPAY, activate it discarding GYIF | GYIF is not offered as CL2; after the chain it starts a new one | SS-3, SS-5 |
| T144 | P0 hand V4 and two HANDWATCH | Normal Summon V4; P0 activates one HANDWATCH; both pass back to P0 | the second HANDWATCH is not offered in that chain | TRG-14 |
| T145 | DRAIN face-up; P0 controls IGN, hand MUST4 | activate IGN; try it again; Normal Summon MUST4 | IGN may be activated and gains 0; the second use is refused; MUST4's trigger activates and gains 0 | NEG-7, OPT-2, TRG-1 |
| T146 | P0 controls XTRIB ("Tribute this card; draw 2", Ignition). (a) DRAIN face-up. (b) VEIL was used on XTRIB in this Main Phase | activate XTRIB | (a) draws 2; (b) draws 0; the Tribute is paid in both | NEG-6, NEG-7, COST-2 |
| T147 | P0 V4; P0 activates UP on V4; P1 chains Set BOOK on V4 | resolve | V4 is face-down and got no ATK; flipped up later it shows 1500 | TGT-4, POS-8 |
| T148 | P0 controls P1's XREV ("If this card is destroyed by your opponent's card: you can draw 1") through TAKE, and XMINE ("If a monster you control is destroyed: you can draw 1") | P1 destroys XREV by an effect | XMINE may draw for P0; XREV does not activate for either player | MOVE-9, MOVE-5 |
| T149 | (a) P0 XYZ4 and V4, second XYZ4 in the Extra Deck. (b) P0 LINK2 and T2, a Level 4 Synchro in the Extra Deck | list legal actions | (a) no Xyz Summon; (b) no Synchro Summon | SUM-41, SUM-55 |
| T150 | A two-card "you win when you hold both" set. (a) the second card is P0's normal draw. (b) P0's opening hand holds both. (c) one effect completes the set for both players | run | (a) and (b) P0 wins before any window opens; (c) draw | WIN-8 |
| T151 | P0 V4 with EQ; P1 BLINK on V4 | resolve | V4 is back with 1500 ATK; EQ is destroyed | ST-11, MOVE-11 |
| T152 | V4 1500. (a) "ATK is halved until the end of this turn", then EQ (+700). (b) EQ first, then halved | read ATK | (a) 1450; (b) 1100 | ATK-4 |
| T153 | (a) P1's only monster cannot be attacked and does not stop direct attacks; P0 V4 attacks directly; P1 uses CHALICE on P1's own monster in the Battle Step. (b) P1 controls V3; P0's monster that can attack directly does so; P1 uses CHALICE on it in the Battle Step | resolve | replay in both, although no monster came or went: attack P1's monster or stop | BAT-7, BAT-8 |
| T154 | Case (b) above, but CHALICE is used in Damage Step sub-step 1 | continue | no replay; the direct attack goes on | DMG-12, BAT-13 |
| T155 | P0 V4 attacks V3; P1 turns V4 to Defense by an effect; in a later chain of the same Battle Step P0 turns it back to Attack | continue | the attack ended at the first change; V4 cannot attack again | BAT-12 |
| T156 (U) | P0 V4 attacks face-down FLIPKILL; in sub-step 2 V4 is destroyed by an effect | continue | no calculation; FLIPKILL stays face-up and its FLIP effect activates in sub-step 5 | DMG-12, DMG-18, FLIP-1 |
| T157 | P0 has 4 MMZ filled, Set CALL with V4 in the GY; Normal Summons IGN; P1 activates a Quick Effect "negate the Summon" | P0 tries to chain CALL | refused: the last zone is kept for the pending Summon | FET-20, ZONE-11 |
| T158 | P0 IGN used its effect. (a) BOOK, then an effect turns it to face-up Attack. (b) instead, control changes to P1 and back | try IGN again in the same turn | (a) legal; (b) refused | OPT-1, CTRL-4 |
| T159 | P0 controls XLEFT ("If this card leaves the field: you can draw 1"); P1 controls XSEE ("If a monster leaves the field: gain 300", mandatory) | an effect returns XLEFT to the Deck | XSEE activates; XLEFT does not | MOVE-6 |
| T160 | P0 activates "each player discards 1 card"; both have cards | resolve | P0 chooses first, then P1, each from their own hand; neither view shows a card id from the other hand; P0's screen keeps what it saw while P1 chooses | RES-2, INFO-2 |
| T161 | Two duels that differ only in P0's other hand card: UP or V3. LAN mode | P0 Normal Summons V4 and everyone passes until OPEN | P1 receives the same packets, byte for byte, in both | FET-13, INFO-9 |
| T162 | P1 holds a hand trap whose activation asks for a cost and a target. LAN mode, P0 waits | P1 chooses to activate, answers the first question, then presses Back | P0 receives no packet | INFO-9, FET-13 |
| T163 | P1 activates "take control of 1 monster" (no target) as CL1; P0 chains CALL on IF4 | resolve: IF4 is Summoned, then P1 takes it | after the chain P1, not P0, may activate IF4's draw | TRG-15 |
