# Meme Duel Bot

Meme Duel uses Discord's own onboarding prompts at join time. Choose one or more languages, then optionally choose what you would like to do. Use the button in #start-here or `/roles` to update your roles. Use **Channels & Roles** in Discord to change channel visibility.

| Command | What it does |
| --- | --- |
| `/help` · `/server` | Show the quick start or all public text channels privately |
| `/rules` · `/where` | Read the safety summary or check channel usage in a private reply |
| `/roles` | Select languages and participation roles for your own account |
| `/card` · `/deck` | Look up cards and decks using the game data |
| `/duel` | Find an opponent for a private LAN session |
| `/poll` | Post a time-limited poll with two to four options |
| `/report` | Send a private report with the reporter ID to staff |
| `/mod` | Check reporting permissions and review procedure as a moderator or owner |

The bilingual #start-here panel links to the read-only channels and common chats. The four guide commands respond privately in Vietnamese for Discord locale `vi` and English otherwise. Choose `language` to override that default for one reply. `/where` describes the channel policy. Actual permissions are checked when posting.

Only successful `/poll` and `/duel` commands post publicly. They work in #general, #playtest and the 11 language chats listed in [server.json](server.json). Use regular messages for feedback in #bugs, #cards, #sources-and-text and #dev. Members and the bot need View Channel and Send Messages, plus Send Polls for polls. The bot rejects public posts during member timeout or pending screening and if it cannot check the timeout. Rejections are private. Keep room credentials and personal information out of public posts.

Both commands share cooldowns. After a poll the author waits 5 minutes across all chats and the channel waits 30 seconds. After a duel the limits are 2 minutes and 15 seconds respectively. Failed sends release their reservations. Limits live in memory in one bot process and reset on restart.

## Development

Use Node 24 or newer. From the repository root, run `npm ci --prefix community/bot --ignore-scripts` and `node --test community/bot/test/*.test.mjs`. Tests use fixtures and game data without Discord credentials. The optional generated `arena/out/guide/library.json` adds reviewed card effects. Generate it with `cargo run --locked -p meme-duel-arena --bin meme-lab -- catalog arena/out/guide`.

## Operations

The bot uses only the Guilds intent. It does not subscribe to chat, voice states or member lists. Keep its highest role below staff and above the exact roles listed in [server.json](server.json). These are public identifiers. The bot refuses self-service updates if a registered role gains permissions, an explicit channel grant or an unexpected identity. Role changes only target the person who used the command.

TempVoice creates temporary rooms via ➕ Creator Channel. Jockie Music handles playback with m!play in Music Lounge. Dyno handles staff moderation commands. They are independently installed apps. Meme Duel Bot only routes private reports and displays a checklist. It takes no disciplinary action.

Keep #mod-alerts hidden from everyone except the owner, Moderator and the bot. Allow the bot to view and send there, deny reading history. Reports include the reporter ID and are never mirrored publicly. Staff decide any action.

Use `-Mode panels` to refresh the eight verified bot posts in [panels.json](panels.json). This checks the channel, ID, footer and author before editing. It never posts replacements. The separate setup mode updates the role menu. Reserve #announcements for the owner.

Run only a reviewed deployment in a restricted directory separate from pull request checkouts. Keep credentials outside the repository. On Windows, use [Connect-Token.ps1](windows/Connect-Token.ps1) with `-ApplicationId` and a restricted `-PrivateDir`. The form verifies the bot identity and saves a current-user DPAPI file. Run [Start-Bot.ps1](windows/Start-Bot.ps1) from the deployment with `-Node` pointing to node.exe and the same `-PrivateDir`. Use `-Mode check` to verify access, `-Mode setup` to publish commands and update the welcome panel, then `-Mode serve` to listen. Never put the token in a command line, GitHub secret or issue. Only run setup for the dedicated app. Setup replaces that app's guild commands.

GitHub notifications are independent of the running bot. The Actions secret `MEME_DUEL_DISCORD_WEBHOOK` points only at #github-updates. The unprivileged PR workflow passes no files, secrets or executable content to the sender. The sender checks PR metadata with the GitHub API and only runs trusted code. To rotate a webhook, replace the secret, test the manual workflow on main, then retire the previous webhook.

### Member checks after a Discord configuration change

Run `npm test --prefix community/bot` for offline permission and message tests. On the reviewed deployment, `-Mode audit` uses the same protected credentials as `-Mode check`. It reads role and channel metadata and exits without responding to interactions or changing settings. Each check prints PASS or REVIEW. A review sets exit code 1.

The audit checks the baseline @everyone role at the TempVoice creator, controls and music lounge. It also checks the bot's posting and poll permissions in the 13 social chats and report delivery permissions in #mod-alerts, including excess access to message history. A REVIEW may reflect intentional role restrictions. Inspect those restrictions before changing permissions.

The following checks still need a real session. Record the date, outcome and failed step privately. Keep member details out of logs.

| Test | Evidence to collect |
| --- | --- |
| TempVoice | A regular member joins Creator Channel, moves into a temporary room, renames it through the interface and leaves. The empty room disappears. |
| Jockie Music | In an approved test room, play a permitted track, hear it in that room, stop playback and verify the bot leaves on `m!leave`. |
| Dyno and AutoMod | In a closed test channel, verify the moderator can inspect logs and a regular member cannot. Check a harmless sample against an approved test rule and confirm a normal message passes. Avoid real sanctions or mass mentions. |

### Missing PR notifications

Check #github-updates and the **Meme Duel Discord updates** log for the original **Community PR signal** run ID. A successful send requires a Discord message ID. If Discord may have received the message despite a timeout, confirm its absence in the channel before taking further action.

The sender skips reruns. To recover a confirmed omission, start a new **Meme Duel Discord updates** dispatch on main using the numeric signal run ID. A blank ID sends a connection test. The sender verifies the source workflow, public repository, source branch, fork and exact commit against the open PR. A closed PR or changed head is ineligible.

Automatic and manual sends for the same signal share a concurrency group. The sender checks the latest 100 successful sender runs for the same signal ID. This check cannot guarantee exactly-once delivery, especially for older runs, delayed history, a deleted run or an interrupted job. A reopened PR has a new signal ID.
