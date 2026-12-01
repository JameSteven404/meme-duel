# Meme Duel — Thiết kế

Ngày: 2026-12-01 · Trạng thái: chờ duyệt

## 1. Ý tưởng và lý do

Web game đấu bài chạy theo **đúng luật Yu-Gi-Oh hiện hành (Master Rule)**, nhưng mỗi lá là một meme chế của cộng đồng mạng Việt ("Ai hỏi", "Thì?", "Tôi hỏi"…). Hiệu ứng của lá bài chính là câu đùa của meme (ví dụ "Tôi hỏi" vô hiệu hoá "Ai hỏi"). Mục đích: **chơi cho vui với bạn bè, qua mạng**, host miễn phí trên GitHub Pages. Dùng luật gốc để không phải tự soạn luật: ai biết Yu-Gi-Oh là chơi được ngay.

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu:**
- Hai người đấu qua mạng bằng mã phòng, không cần server riêng (có TURN miễn phí để mạng 4G cũng vào được).
- Luật Master Rule đầy đủ, gồm cả **6 kiểu triệu hồi đặc biệt**: Dung hợp, Nghi lễ, Đồng bộ (Synchro), Xyz, Pendulum, Link.
- Kho khoảng 100 lá Main Deck + 25 lá Extra Deck, chia thành 5 hệ meme. Mỗi hệ có lối chơi riêng, có lá liên kết giữa các hệ.
- Người chơi tự xây bộ bài từ kho chung.
- Trình tạo bài để người chơi thêm lá meme của mình.
- Đánh với bot để luyện tập; bot cũng được dùng để tự động đo độ cân bằng.
- Chơi được trên điện thoại. **Tối ưu giao diện điện thoại làm sau cùng**, khi luật và các màn hình đã chạy xong trên máy tính.

**Không làm:** tài khoản, bảng xếp hạng, kết nối lại khi rớt mạng, Side Deck, banlist, âm thanh, chống gian lận phía host.

**Thất bại nếu:** luật chạy sai so với Yu-Gi-Oh gốc ở những tình huống người chơi quen (chain, damage step, triệu hồi đặc biệt); hai máy hiển thị bàn cờ lệch nhau; thêm một lá mới phải sửa code (lá bài phải là dữ liệu).

## 3. Ràng buộc

- Chỉ là web tĩnh (GitHub Pages), không có backend.
- **Cơ chế luật lấy đúng theo Master Rule hiện hành.** Phần giải thích luật trong game tự viết bằng tiếng Việt. Không dùng khung lá, logo, tên lá hay chữ trên lá của Konami.
- Tham khảo các archetype chính thức **ở mức cơ chế** (hồi mộ, swarm, burn, khoá, phản đòn), không chép tên hay chữ trên lá.
- Ảnh meme không tải sẵn từ Pinterest. Lá bài dùng ảnh tạm, người chơi tự gắn ảnh (đường dẫn trong `public/cards/` hoặc URL).
- Không làm lá bài mà câu đùa dựa trên chủng tộc hoặc chế độ nô lệ. Trình tạo bài vẫn để người chơi tự thêm lá của họ.
- Giao diện tiếng Việt.

## 4. Các hướng đã cân nhắc

**Công nghệ:**

| Hướng | Ưu | Nhược | Kết quả |
|---|---|---|---|
| **1. TypeScript + Vite, không framework UI, PeerJS** | Nhẹ; host làm trọng tài nên không lệch dữ liệu; tự deploy bằng GitHub Actions | Giao diện phải tự viết | **Đã chọn** |
| 2. React + Vite + PeerJS | Viết màn hình xây bộ / tạo bài nhanh | Nặng hơn; phải đồng bộ state giữa React và engine | Bỏ |
| 3. boardgame.io | Có sẵn lượt và đồng bộ mạng | Chế độ không server còn thử nghiệm; mô hình lượt khó chứa chain | Bỏ |

**Luật:** ban đầu dự định làm bản rút gọn (B) rồi nâng dần lên luật gốc (A). Sau đó đổi sang **làm luật gốc ngay, đủ 6 kiểu triệu hồi**, để không phải soạn và về sau viết lại luật. Hướng mana kiểu Hearthstone (C) bị bỏ vì mất cảm giác Yu-Gi-Oh.

## 5. Kiến trúc

```
src/
  engine/      # bộ máy luật thuần (không DOM, không mạng), tất định với seed
  cards/       # dữ liệu lá bài JSON + định nghĩa hệ + budget
  net/         # PeerJS: host làm trọng tài, khách gửi thao tác
  bot/         # bot chọn trong danh sách nước đi hợp lệ, dùng chung engine
  sim/         # chạy bot đấu bot không giao diện để đo cân bằng (CLI Node)
  ui/          # màn hình: Trang chủ, Xây bộ, Tạo bài, Trận đấu
```

- **Engine** = `applyAction(state, action) -> {state, events}` cộng với `legalActions(state, player)`. Mọi thứ đi qua **hàng đợi sự kiện**, và chain là một stack. Bộ trộn bài dùng RNG có seed để tái hiện được ván đấu.
- **Khi nào engine dừng lại hỏi người chơi:** mỗi khi một bên có quyền ưu tiên (priority) và có ít nhất một nước đi hợp lệ, gồm cả lúc phản hồi chain. Không có lá nào dùng được thì tự bỏ qua, giống chế độ "auto" của các client phổ biến. Có thêm nút "Luôn dừng lại" cho ai muốn bluff.
- **Mạng:** người tạo phòng (host) chạy engine. Khách gửi `action`; host kiểm tra hợp lệ, áp dụng, rồi gửi lại **góc nhìn đã lọc** cho từng bên (giấu bài trên tay, bài úp và thứ tự bộ bài của đối thủ). Mã phòng 6 ký tự = PeerJS id có tiền tố. Host về lý thuyết có thể gian lận; chấp nhận được vì là chơi vui.
- **TURN:** dùng STUN công khai và một TURN miễn phí bên thứ ba (ví dụ gói free của Open Relay/Metered, giới hạn dung lượng hàng tháng). Thông tin đăng nhập TURN để công khai trong code (chấp nhận được với gói free; hết hạn mức thì ai không kết nối trực tiếp được sẽ không vào được phòng). Cấu hình ICE để trong một file riêng.
- **Deploy:** GitHub Actions build Vite rồi đưa lên Pages khi push lên `main`.

## 6. Luật

Theo **Master Rule hiện hành** (bản áp dụng từ 2020: Extra Monster Zone, quái từ Extra Deck ngoài Link/Pendulum được triệu hồi vào Main Monster Zone). Tóm tắt những gì engine phải có:

- **Bộ bài:** Main 40–60 lá, Extra 0–15 lá, tối đa 3 bản mỗi lá. 8000 LP. Bốc 5 lá đầu ván, người đi trước không bốc ở lượt 1. Thắng khi LP đối thủ về 0, đối thủ phải bốc mà hết bài, hoặc khi có hiệu ứng thắng đặc biệt.
- **Sân:** 5 Main Monster Zone, 2 Extra Monster Zone dùng chung (mỗi người chỉ dùng được 1), 5 ô Phép/Bẫy (hai ô ngoài cùng đồng thời là ô Pendulum), Field Zone, Mộ, Bộ bài, Extra Deck, vùng Loại bỏ (banished).
- **Pha:** Draw → Standby → Main 1 → Battle (Start / Battle / Damage Step với các bước nhỏ / End) → Main 2 → End.
- **Quái:** Normal Summon/Set 1 lần mỗi lượt; tế 1 quái cho 5–6 sao, 2 quái cho 7 sao trở lên. Úp mặt xuống, Flip Summon, đổi thế 1 lần mỗi lượt. Tính sát thương và phá quái theo đúng luật gốc. Có hiệu ứng Flip.
- **Phép:** Normal, Continuous, Equip, Field, Quick-Play, Ritual. **Bẫy:** Normal, Continuous, Counter. Bẫy và Quick-Play úp xuống chỉ kích hoạt được từ lượt sau.
- **Hiệu ứng:** Ignition, Trigger (bắt buộc/tuỳ chọn; "khi" có thể lỡ thời điểm, còn "nếu" thì không), Quick, Continuous. Có chi phí (cost) tách riêng với hiệu ứng, có giới hạn "1 lần mỗi lượt".
- **Chain:** Spell Speed 1/2/3, priority, chain giải quyết ngược; các trigger xảy ra cùng lúc được xếp theo SEGOC.
- **6 kiểu triệu hồi từ Extra Deck và Pendulum:**
  - Dung hợp: dùng phép Dung hợp, nguyên liệu từ tay hoặc sân.
  - Nghi lễ: dùng phép Nghi lễ, tế quái có tổng số sao đạt yêu cầu.
  - Synchro: 1 Tuner + quái không phải Tuner, tổng số sao bằng sao của quái Synchro.
  - Xyz: các quái cùng sao, chồng thành nguyên liệu Xyz; hiệu ứng thường phải tháo nguyên liệu để dùng.
  - Pendulum: đặt vào ô Pendulum để có Scale; mỗi lượt Pendulum Summon 1 lần, gọi nhiều quái có sao nằm giữa hai Scale. Quái Pendulum ngửa bị đưa đi thì vào Extra Deck ngửa.
  - Link: dùng quái làm nguyên liệu theo Link Rating; mũi tên Link quyết định ô nào gọi quái từ Extra Deck vào được.

## 7. Lá bài là dữ liệu

```jsonc
{
  "id": "ai-hoi",
  "name": "Ai hỏi",
  "kind": "trap",                 // monster | spell | trap
  "subtype": "counter",           // trap: normal|continuous|counter; spell: normal|continuous|equip|field|quickplay|ritual
  "tags": ["ai-hoi"],             // hệ; có thể mang nhiều tag để liên kết
  "image": "cards/ai-hoi.webp",
  "flavor": "Ý kiến hay đấy nhưng có vấn đề là ai hỏi",
  "effects": [{
    "type": "activate",           // activate | ignition | trigger | quick | continuous | flip
    "speed": 3,
    "when": { "event": "activateSpell", "by": "opponent" },
    "actions": [{ "type": "negate", "target": "chainLink" }, { "type": "destroy", "target": "chainLinkCard" }]
  }]
}
```

Lá quái có thêm: `monsterType` (`normal|effect|fusion|ritual|synchro|xyz|link`) cùng các cờ `pendulum` và `tuner`; `attribute` (7 hệ thuộc tính gốc, dịch sang tiếng Việt); `race` (tộc, dùng danh sách tộc meme tự đặt); `level` / `rank` / `linkRating` + `linkArrows`; `pendulumScale` cùng hiệu ứng Pendulum riêng; `atk`, `def`; và `materials` cho quái Extra Deck (ví dụ `{ "tuner": 1, "nonTuner": { "min": 1 } }`).

Mỗi effect có thể có:
- `when`: sự kiện kích hoạt;
- `optional`;
- `timing` (`when`/`if`);
- `condition`: ví dụ `{ "lpLowerThanOpponent": true }`, `{ "control": { "tag": "hoi-ae", "min": 2 } }`;
- `cost`: danh sách action làm chi phí, ví dụ `detachMaterial`, `payLP`, `discard`, `tribute`;
- `target`: bộ chọn `self`, `chainLink`, `eventCard`, `chosen:<filter>`, `all:<filter>`, với filter gồm `side`, `zone`, `kind`, `tag`, `attribute`, `race`, `levelMin/Max`, `atkMin/Max`, `faceUp`;
- `amount` tính động, ví dụ `{ "per": "monsterOnMyField", "value": 300 }`;
- `modes`: chọn 1 trong n nhánh;
- `oncePerTurn` (theo lá hoặc theo tên);
- `static`: luật đứng như `taunt`, `cannotBeTargeted`, `cannotBeDestroyedByBattle`, `cannotActivate`.

**Action** dùng danh sách cố định: `damage`, `heal`, `payLP`, `draw`, `discard`, `destroy`, `banish`, `sendToGrave`, `bounce`, `negate`, `negateEffect`, `changeStat`/`setStat`/`swapStats`, `changePosition`, `specialSummon` (từ zone bất kỳ, có filter), `summonToken`, `search`, `mill`, `attach`/`detachMaterial`, `equip`, `takeControl`, `skipPhase`, `swapLP`, `reflectDamage`, `fusionSummon`, `ritualSummon`. Lá nào cần thứ ngoài danh sách thì thêm vào engine. Đó là cách duy nhất phải động đến code.

"Combo meme" (ví dụ "Thì?" + lá mặt cười → +ATK) được viết bằng hiệu ứng `continuous` với `condition.control`, không cần cơ chế riêng.

## 8. Bộ bài: 5 hệ

Mỗi hệ có khoảng 20 lá Main Deck và 5 lá Extra Deck, xoay quanh một kiểu triệu hồi chính. Ngoài ra có khoảng 15 lá trung lập/liên kết, gồm cả quái Extra Deck dùng nguyên liệu chung để các hệ ghép với nhau. Tên lá dưới đây là ví dụ, danh sách đầy đủ làm ở bước triển khai.

| Hệ (tag) | Lối chơi | Kiểu triệu hồi chính | Cơ chế lấy cảm hứng | Lá tiêu biểu |
|---|---|---|---|---|
| **Ai Hỏi** (`ai-hoi`) | Khoá: vô hiệu, chặn đối thủ | Link (mũi tên khoá ô của đối thủ) | Kiểu archetype negate/floodgate | "Ai hỏi" (bẫy Counter negate phép), "Seen không rep", "Bộ trưởng trả lời?" (Link) |
| **Lật Kèo** (`lat-keo`) | Phản đòn, mạnh khi đang thua | Pendulum (bị phá vẫn quay lại) | Kiểu archetype bẫy/phản sát thương | "Uno Reverse", "Plot twist" (khi LP thấp hơn: đổi ATK/DEF hai bên — giữ cơ chế "lật ngược thế cờ"), "Gậy ông đập lưng ông" |
| **Cà Khịa** (`ca-khia`) | Đốt máu và khiêu khích | Dung hợp | Kiểu archetype burn | "Thì?" (taunt; combo mặt cười), "Còn cái nịt", "Hóng drama" (Fusion) |
| **Toang** (`toang`) | Mộ: có lợi khi bị phá, hồi sinh | Synchro + Nghi lễ | Kiểu archetype graveyard/tuner | "Toang rồi" (Tuner; bị phá thì bốc 1), "Tôi ổn :)" (tag thêm `mat-cuoi`), "Hồi sinh sau deadline" (phép Nghi lễ) |
| **Hội Anh Em** (`hoi-ae`) | Gọi đông, càng đông càng mạnh | Xyz | Kiểu archetype swarm | "Anh em ơi" (gọi token), "Gọi hội", "Đông như kiến" (Xyz, +ATK theo số nguyên liệu) |

**Lá liên kết:**
- "Tôi hỏi" (`lat-keo` + `ai-hoi`): vô hiệu một lá `ai-hoi`, hoặc tìm một lá `ai-hoi` trong bộ.
- "Mặt cười :)" (`mat-cuoi`): combo với "Thì?" và "Tôi ổn :)".
- "Gọi đồng bọn": tìm 1 lá theo tag bất kỳ.
- Vài quái Extra Deck trung lập (một Link-2, một Xyz hạng 4, một Synchro 6 sao) để hệ nào cũng có đường ghép sang hệ khác.

## 9. Cân bằng

- **Ngân sách chỉ số** (`cards/budget.ts`, dùng chung cho CI và trình duyệt): quái không hiệu ứng có ATK+DEF ≈ 450 × sao. Mỗi action có "giá" (ví dụ `draw 1` = 300, `negate` = 600), lá có hiệu ứng giảm chỉ số tương ứng. Có script kiểm tra mọi lá nằm trong ±15%. Trình tạo bài hiện thanh "độ mạnh" trực tiếp.
- **Mô phỏng:** `npm run sim` cho bot đấu bot giữa các bộ mẫu của từng hệ, ít nhất 500 ván mỗi cặp. Mục tiêu 45–55% cho mỗi hệ là **hướng dẫn, không phải điều kiện bắt buộc trước khi ra mắt**, vì bot đơn giản chơi các hệ khoá/bẫy kém. Lá có tỉ lệ thắng-khi-có-trên-tay lệch quá 10% thì bị đánh dấu để xem lại bằng người.
- **Bot:** chọn trong `legalActions` theo hàm điểm tham lam một bước. Ưu tiên triệu hồi Extra Deck khi đủ nguyên liệu, tấn công khi có lợi, phản hồi chain khi điều kiện có lợi.
- **Lá tự tạo khi đấu online:** host chỉ kiểm tra schema (chặn lá hỏng). Lá vượt ngân sách không bị chặn, nhưng trước trận đối thủ thấy danh sách lá tự tạo của bên kia (gắn nhãn "quá mạnh" nếu vượt) và bấm Chấp nhận hoặc Từ chối.

## 10. Màn hình

1. **Trang chủ:** Tạo phòng (hiện mã), Vào phòng (nhập mã), Đánh với bot, Luật chơi (tóm tắt tiếng Việt).
2. **Xây bộ:** kho bài lọc theo hệ/loại/kiểu triệu hồi; Main 40–60, Extra 0–15; lưu nhiều bộ trong localStorage; xuất/nhập JSON; 5 bộ mẫu dựng sẵn.
3. **Tạo bài:** form theo loại lá (các trường quái/phép/bẫy, Extra Deck có thêm nguyên liệu, Link có thêm mũi tên); chọn hiệu ứng từ danh sách trigger/action; xem trước lá; thanh độ mạnh. Lưu vào localStorage, gửi kèm bộ bài khi vào trận.
4. **Trận đấu:** sân đầy đủ các zone ở mục 6, tay bài, LP, mộ, vùng loại bỏ, Extra Deck, nhật ký, đồng hồ lượt (120 giây mỗi lượt, 15 giây mỗi lần phản hồi chain), hiển thị chain đang chờ giải quyết. Thao tác bằng click: chọn lá → chọn hành động → chọn mục tiêu/nguyên liệu.

**Khung bài:** tự vẽ bằng CSS, màu theo loại (thường, hiệu ứng, Dung hợp, Nghi lễ, Synchro, Xyz, Link, Pendulum hai màu, phép, bẫy). Có tên, sao/hạng/Link, ô ảnh, ô hiệu ứng, ATK/DEF hoặc LINK. Dáng tổng thể giống lá bài chế meme nhưng không dùng khung gốc.

**Điện thoại:** phải chơi được, nhưng **tối ưu sau cùng**. Giai đoạn đầu chỉ đảm bảo không vỡ layout. Bản tối ưu sẽ dàn dọc: sân đối thủ thu nhỏ ở trên, tay bài cuộn ngang ở dưới, chạm vào lá để phóng to.

## 11. Thứ tự làm (gợi ý cho kế hoạch)

1. Engine lõi: pha, triệu hồi thường/úp/lật, chiến đấu với Damage Step, phép/bẫy, chain/SEGOC/spell speed, điều kiện thắng.
2. Dung hợp + Nghi lễ.
3. Synchro + Xyz.
4. Pendulum + Link (Extra Monster Zone, mũi tên).
5. Dữ liệu 5 hệ + budget + sim.
6. UI máy tính + bot.
7. Mạng PeerJS + TURN + deploy.
8. Trình tạo bài.
9. Tối ưu điện thoại.

## 12. Kiểm thử
- Unit test engine (Vitest) theo từng tình huống luật: Damage Step, lỡ thời điểm ("khi"/"nếu"), SEGOC, spell speed, từng kiểu triệu hồi, Extra Monster Zone.
- Test tất định: cùng seed và cùng chuỗi thao tác cho ra cùng trạng thái.
- Script kiểm tra dữ liệu: mọi lá hợp schema và nằm trong ngân sách.
- Thử thủ công qua mạng: hai tab trình duyệt, và một máy dùng 4G.

## 13. Để lại cho người dựng
- Hàm điểm cụ thể của bot, layout CSS chi tiết, cấu trúc message mạng.
- Danh sách đầy đủ ~125 lá (theo bảng hệ ở trên, chỉnh theo kết quả mô phỏng).
- Phép tính "giá" chính xác của từng action.
- Những luật hiếm (ví dụ hiệu ứng đặc biệt của các lá gốc) không cần làm nếu không có lá meme nào dùng tới.
