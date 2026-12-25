# Ranh giới frontend và backend

Từ 25/12/2026 có hai phiên Claude làm song song. Tệp này ghi ai giữ tệp nào, hai bên nói chuyện với nhau qua đâu, và đổi chỗ đó thế nào để không làm vỡ phần của nhau. Phiên frontend viết tệp này; phiên backend muốn sửa thì nhắn.

## Hai phiên, hai thư mục

| | Frontend | Backend |
| --- | --- | --- |
| Việc | Mọi thứ người chơi thấy và nghe: Unity, mặt lá in, trang Studio, bản dịch, hình, âm, tài liệu cho người chơi | Luật đấu, bot, dữ liệu lá và bộ, mô phỏng, mạng, thư viện gốc, công cụ dữ liệu, tối ưu và tìm lỗi |
| Thư mục | `F:/worktrees/meme-duel-rust/meme-duel` | `F:/worktrees/backend/meme-duel` |
| Nhánh | `codex/duel-readability` (PR #30 mang vào `main`) | `claude/backend` |
| Thư mục dựng cargo | `target/` của thư mục này, `E:/MemeDuel/lab-target` | `E:/MemeDuel/backend-target` |
| Unity và bản chơi | Có. Chỉ thư mục này dựng và chạy thử trong game | Không |

Hai thư mục chung một kho `.git`. Vì vậy không dùng `git stash`, chỉ gộp nhánh đã đẩy lên (`origin/...`), và `git add` theo đường dẫn mình giữ, không bao giờ `git add -A`.

## Ai giữ tệp nào

Một tệp chỉ có một bên ghi. Bên kia cần đổi thì nhắn: tệp, dòng, đổi gì.

| Đường dẫn | Bên ghi |
| --- | --- |
| `arena/core/**`, `arena/src/**`, `arena/room/**`, `arena/lan/**`, `arena/clip/**`, `arena/examples/**`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml` | Backend |
| `studio/sim/**` | Backend |
| `arena/data/effects.jsonl`, `decks.json`, `source.json`, `rules.tsv`, `presets.json`, `curated.json`, `strategy.tsv`, `tags.json` | Backend |
| `arena/data/album-lines.json`, `practice.json`, `showcase.json` (sinh từ ván tự đấu) | Backend |
| `scripts/arena/effects.mjs`, `export.mjs`, `titles.mjs`, `balance*.mjs`, `check_peer.py` | Backend |
| `scripts/check.mjs`, `scripts/check.test.mjs`, `scripts/tools/env.ps1`, `.github/workflows/**` | Backend. Frontend cần thêm bài kiểm thì nhắn đúng dòng lệnh |
| `scripts/memes/**`, `arena/data/memes.json`, `arena/data/meme-lists/**` | Backend, theo dòng đang giữ ở bảng "Đang làm" |
| `experiments/rooms/**`, `experiments/ocgcore/**`, `docs/ocgcore/**` (bộ đối chiếu luật với ocgcore) | Backend |
| `docs/rust/LUAT-DAC-TA.md`, `LUAT-LOI-MOI.md`, `BOT*.md`, `CAN-BANG*.md`, `LAN.md`, `INTERNET-BETA.md`, `VIET-HIEU-UNG.md`, `KIEM-THU-THE.md` | Backend |
| `unity/MemeDuel/**` | Frontend |
| `arena/print/**`, `arena/assets/**`, `arena/brand/**`, `arena/blender/**` | Frontend |
| `arena/data/i18n/**`, `art-inbox.json`, `art-pairs.json`, `attribution.json`, `illustrations.json`, `meme-review.json`, `motion.json`, `originals.json`, `portraits.json`, `print-aliases.json`, `studio-art.json`, `search.txt` | Frontend |
| `studio/ui/**`, `studio/test/**`, `studio/shared/**`, `studio/build.mjs`, `review.mjs`, `art-index.mjs`, `studio/README*.md` | Frontend |
| Phần còn lại của `scripts/arena/**` (in lá, album, ngôn ngữ, phông, truyện, nhãn hiệu, foil, `build.ps1`, `check-player.ps1`, `fixtures/`), `scripts/tools/unity.ps1` | Frontend |
| `community/bot/**` | Frontend |
| `README*.md`, `CONTRIBUTING*.md`, `docs/i18n/**`, `docs/rust/LUAT.md`, `HUONG-DAN-CHOI.md`, `CHOI-NGAY.md`, `QA.md`, tệp này | Frontend |
| `docs/rust/DAI-TU.md` | Mỗi bên chỉ sửa dòng của mình ở bảng "Đang làm" |
| `docs/rust/REFRAME-*.md` | Bên nào tạo tệp thì bên đó sửa |
| `AGENTS.md`, `CLAUDE.md`, `package.json`, `package-lock.json`, `.gitignore`, `.github/CODEOWNERS` | Chỉ sửa khi chủ dự án bảo |

Ba chỗ một tệp có hai chủ, chia theo trường:

- **`arena/data/academy.json`**: backend giữ `key`, `level`, `board`, `picks`. Frontend giữ chữ người chơi đọc: `title`, `intro`, `summary`, `goal`, `why`, `card`.
- **Chữ trên lá** ([text.rs](../../arena/core/src/duel/text.rs), [face.rs](../../arena/core/src/duel/face.rs), `tests/fixtures.vi.txt`): backend ghi. Frontend muốn đổi câu chữ thì gửi danh sách "câu cũ → câu mới".
- **Dữ liệu ảnh kéo theo dữ liệu bộ**: sửa `meme-review.json` hay `illustrations.json` (frontend) có thể làm đổi `decks.json`, `source.json`, `practice.json` (backend sinh). Frontend sửa xong thì nhắn backend chạy lại lệnh sinh.

## Chỗ nối

Unity gọi lõi Rust qua một hàm: `md_request(json)`. Bên Rust là [bridge.rs](../../arena/core/src/bridge.rs) và [view.rs](../../arena/core/src/duel/view.rs); bên Unity là [DuelData.cs](../../unity/MemeDuel/Assets/Scripts/Client/DuelData.cs) và [NewRules.cs](../../unity/MemeDuel/Assets/Scripts/Client/NewRules.cs). Unity đọc JSON bằng `JsonUtility`: trường thiếu hay đổi tên không báo lỗi mà lặng lẽ thành 0 hoặc rỗng. Vì vậy mọi bài thử Rust vẫn đạt trong khi game đã vỡ.

| `op` | Rust trả gì | C# đọc ở đâu | Còn nhánh luật cũ |
| --- | --- | --- | --- |
| `library` | `catalog()` trong `catalog.rs`: lá, bộ, `prints`, `ready`, `curated` | `Engine.Load`, lớp `Library`, `Entry` | Một kho cho cả hai lõi |
| `pool` | `printed()` trong `duel/face.rs` cho từng lá | `Engine.Pool`, lớp `PoolCard` | Không |
| `validate` | `"{}"` hoặc câu từ chối | `Engine.Validate` | Có, khi băng lưu là băng cũ |
| `start` | Gói `{rules, rev, state}` với `state` là `View` | `Engine.Start` → `NewPacket.Read` | Có, chỉ các bài kiểm còn gọi |
| `book` | Nguyên văn `academy.json` | `Engine.BookJson`, `Academy.cs` | Không |
| `lesson` | Gói có thêm `hint`, `auto`, `step` | `Engine.Lesson`, `Academy.cs`, `AskTray.cs` | Không |
| `observe` | Gói của bàn đang mở | Unity không gọi | Có |
| `hint` | `{"hint": n}` | `Engine.Hint`, `AskTray.Suggest` | Có |
| `play` | Gói sau khi trả lời | `Engine.Play`, `AskTray.Answer` | Có |
| `bot` | Gói sau nước của máy | `Engine.Bot`, `AskTray.BotMove`, `NewScenes.TellEvents` | Có |
| `save` | Băng `Tape{version,data,seed,first,decks,decoy,moves}` | `Engine.Save`, `Engine.Recorded` | Có |
| `resume` | Mở lại theo `tape.version` | `Engine.Resume`, `Engine.Wire` | Có |
| `review` | Gói ở bước `step`, kèm `told` | `Engine.Review`, `MatchFlow.cs`, `AlbumExamples.cs` | Có |

Chỗ nối còn ba đường nữa:

- **LAN**: `arena/lan` ↔ `Scripts/Network/LanTransport.cs`, `LanMatch.cs`, `RoomPerspective.cs`. `PublicPosition.cs` và `arena/lan/examples/lan_peer.rs` tính cùng một mã băm, đổi bên này phải đổi bên kia. Hai DLL `meme_duel_core` và `meme_duel_lan` phải cùng một lần dựng.
- **Clip**: `arena/clip` ↔ `Scripts/Studio/Festival/ClipTimes.cs`, `ClipStill.cs`.
- **Studio**: `studio/sim/src/lib.rs` ↔ `studio/shared/proposal.mjs`. Bài kiểm hai phía: `studio/sim/tests/contract.rs` và `studio/test/packet.mjs`.

### Chữ mà Unity so khớp nguyên văn

Đổi một chữ dưới đây là đổi chỗ nối, kể cả khi chỉ sửa chính tả:

- `act`: `go`, `summon`, `set`, `flip`, `turn`, `own_way`, `synchro`, `xyz`, `link`, `attack`, `activate`, `pass`, `done`, `back`, `number`, `slot`.
- `ask.kind`: `wait`, `act`, `respond`, `trigger`, `order`, `target`, `cost`, `tribute`, `material`, `slot`, `stance`, `victim`, `replay`, `discard`, `option`.
- `zone`: `monster`, `support`, `ground`, `hand`, `grave`, `out`, `extra`, `deck`.
- `stage`: `draw`, `standby`, `main1`, `main2`, `hand_limit`, `end`, `turn_end`; chữ khác được vẽ là giao tranh.
- `reason`: `lp`, `deck`, `win_card`, `surrender`, `aborted`.
- Sự kiện `kind`: `moved`, `summoned`, `used`, `set`, `flipped`, `turned`, `fight`, `lp`, `enter`, `tossed`, `activated`, `resolved`.
- `style` của lá: `normal`, `effect`, `ritual`, `fusion`, `synchro`, `xyz`, `link`, `quickplay`, `continuous`, `equip`, `field`, `counter`.
- Số đặc biệt: `id` -1 là lá úp, -2 là ô trống; `winner` -2 là đang đấu; `actor` -1 là không ai được hỏi.
- Mọi câu tiếng Việt lõi gửi ra (lỗi ở `bridge.rs`, `duel/check.rs`, nhãn vai trò ở `face.rs`, dấu ở `stats.rs`). Unity dịch sang 10 ngôn ngữ còn lại bằng cách so đúng câu tiếng Việt với hàng đầu của `arena/data/i18n/*.json`. Sửa một dấu phẩy là 10 ngôn ngữ kia hiện tiếng Việt.

### Thứ đang đứng yên, đổi là vỡ

- **`"rules":3` trong 48 ký tự đầu của gói** và **`{"version":3,` ở đầu băng**: Unity nhận ra luật mới bằng cách dò chuỗi này. Thêm một khoá cấp cao xếp trước `rules` là đủ vỡ. Frontend sẽ thay bằng cách đọc JSON tử tế; trước lúc đó backend không thêm khoá cấp cao vào gói.
- **`rev` cấp cao** là số câu trả lời của cả hai ghế. Unity dùng nó làm độ dài băng.
- **`Tape` và `Deck`** (`duel/run.rs`): Rust từ chối khoá lạ, Unity chép một danh sách trường cố định. Thêm trường cũng là đổi, không phải "thêm".
- **Thứ tự và số lựa chọn lõi đưa ra, câu hỏi tự động, cách dùng số ngẫu nhiên**: băng chỉ lưu số thứ tự câu trả lời. Đổi một trong các thứ này làm hỏng bản lưu của người chơi, kệ thước phim, `showcase.json`, `practice.json`, `album-lines.json` và các băng trong `scripts/arena/fixtures/`.
- **Thứ tự dòng của `effects.jsonl`** là số của lá trong mọi gói luật mới. Sửa tệp này còn đổi dấu dữ liệu: bản lưu đã có nước đi bị từ chối, hai máy LAN khác bản không ghép được.

## Luật đổi chỗ nối

| Kiểu đổi | Làm thế nào |
| --- | --- |
| **Thêm** trường hay `op` mới mà phía kia chưa dùng | Backend cứ làm, đẩy lên, nhắn một dòng: tên trường, nghĩa |
| **Đổi tên, đổi nghĩa, xoá**, hay đụng vào mục "đang đứng yên" | Ba bước: backend thêm cái mới cạnh cái cũ → frontend chuyển sang cái mới và nhắn "đã chuyển" → backend mới xoá cái cũ |
| **Làm hỏng băng cũ** (đổi thứ tự lựa chọn, đổi hiệu ứng) | Backend sinh lại `showcase`, `practice`, `album-lines` trong cùng commit và ghi `Tape-Break: yes` ở cuối lời commit. Frontend ghi lại các băng trong `scripts/arena/fixtures/` |
| **Câu tiếng Việt mới hay sửa câu** | Backend nhắn câu trước. Frontend thêm hàng dịch trước (hàng thừa không hại gì), rồi backend mới đổi câu |
| **Thêm hay đổi tên thư viện gốc (DLL)** | Backend nhắn tên. Frontend thêm tệp `.meta` và dòng chép trong `build.ps1` trước khi gộp |

## Tệp sinh ra: không sửa tay, không gộp tay

Ai đổi đầu vào thì chạy lệnh sinh trong cùng commit. Gặp xung đột ở tệp sinh ra thì lấy một bên rồi chạy lại lệnh.

| Tệp | Lệnh | Bên chạy |
| --- | --- | --- |
| `arena/data/effects.jsonl`, `decks.json` | `node scripts/arena/effects.mjs` | Backend |
| `arena/data/source.json` | `node scripts/arena/export.mjs` | Backend |
| `arena/data/album-lines.json`, `practice.json`, `showcase.json` | `cargo run --release --locked -p meme-duel-core --example samples` | Backend |
| `arena/core/src/duel/tests/fixtures.vi.txt` | `MEME_BLESS=1 cargo test -p meme-duel-core duel::tests::text` | Backend |
| `unity/MemeDuel/Assets/Resources/Season.json` | `node scripts/arena/story.mjs` | Frontend |
| `arena/brand/*.svg`, `arena/assets/*.png` | `node scripts/arena/brand.mjs` | Frontend |
| `arena/data/studio-art.json` | `node studio/art-index.mjs --write` | Frontend |
| Phông `arena/assets/fonts/MemeDuelSans*.ttf` | `python scripts/arena/fonts/prepare.py` | Frontend |
| Mặt lá, ảnh, DLL, bảng dịch trong `unity/MemeDuel/Assets` (git bỏ qua) | `scripts/arena/build.ps1 -StageOnly` | Frontend |

Mặt lá in sẵn là ảnh. Backend đổi chữ, chỉ số hay loại của một lá thì khung đọc hiệu ứng đổi ngay, còn ảnh mặt lá vẫn cũ cho tới khi frontend in lại.

## Gộp và thử

1. Backend gộp `origin/codex/duel-readability` mới nhất vào `claude/backend`, chạy `node scripts/check.mjs` cho tới khi đạt, rồi đẩy lên.
2. Backend nhắn một dòng: mã commit, sửa gì, và "chỗ nối: không đổi" hoặc tên trường đã thêm.
3. Frontend `git fetch`, gộp `origin/claude/backend`, dựng lại DLL, in lại mặt lá nếu chữ trên lá đổi, chạy các bài thử trong game.
4. Hỏng thì frontend nhắn tệp, dòng và cách tái hiện. Backend sửa ở nhánh của mình.
5. Sau mỗi lần frontend đẩy, backend gộp lại để hai nhánh không xa nhau.

Chỉ chủ dự án gộp vào `main`.

## Thứ tự xoá lõi cũ (bước 30)

1. Frontend chuyển các bài kiểm C# còn phát băng luật cũ (`Engine.Start(..., false)`, `OldClips(...)`, `scripts/arena/fixtures/old-*.json`) và gỡ các nhánh `Fresh`.
2. Hai lệnh này phải in ra rỗng trên `origin/codex/duel-readability`:
   `git grep -nE "Engine\.Start\([^;]*,false\)|OldClips\(" -- unity/MemeDuel/Assets/Scripts` và `git ls-files "scripts/arena/fixtures/old-*.json"`.
3. Frontend nhắn "Unity hết gọi lõi cũ". Lúc đó backend mới xoá `Table::Old` và lõi cũ.

## Bài kiểm nên có, hiện chưa có

Lời hứa không giữ được ranh giới bằng một bài kiểm. Các bài dưới đây do ba agent rà chỗ nối đề xuất:

| Bài kiểm | Bắt được gì | Bên viết |
| --- | --- | --- |
| Tệp vàng `wire.keys.txt`: mọi tên trường và chữ so khớp của các gói | Đổi tên trường mà quên báo | Backend |
| `samples -- --check` và phát lại các băng trong `fixtures/` ngay trong `check.mjs` | Đổi luật làm hỏng băng | Backend |
| `cargo test` và clippy cho `studio/sim`, `node --test community/bot/test`, `languages.mjs` trong `check.mjs` | Ba phần hiện `check.mjs` bỏ qua | Backend |
| Tệp vàng `wire.vi.txt`: mọi câu tiếng Việt lõi có thể gửi, đối chiếu với bảng dịch | Câu mới chưa có bản dịch | Backend sinh, frontend đối chiếu |
| Dấu `built-from.txt` cạnh DLL, `check-player.ps1` từ chối khi lệch | Thử game trên DLL cũ | Frontend |
| Bài kiểm chặn `organizationId`, `cloudProjectId` trong `ProjectSettings.asset` được đưa vào commit | Lộ mã tổ chức Unity lên kho công khai | Backend |

## Chờ chủ dự án quyết

- Bản lưu và kệ thước phim của luật cũ: xoá lõi cũ thì các ván đó không mở lại được. Hiện tạm định: từ chối bằng một câu rõ ràng, giữ nguyên tệp.
- Trong lúc đại tu, backend có được làm hỏng bản lưu của luật mới mỗi khi đổi hiệu ứng không.
- Chữ hiệu ứng ở 11 ngôn ngữ: chỉ dịch khung đọc, hay in luôn mặt lá cho từng ngôn ngữ (885 ảnh mỗi ngôn ngữ).
- Ai có tiếng nói cuối về câu chữ trên lá và lời bài học.
