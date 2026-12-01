# Gacha / mở pack — nghiên cứu Yu-Gi-Oh! Master Duel

Ngày: 2026-12-01 · Phiên: gacha. Chỉ lấy cảm hứng cơ chế. **Không dùng asset, logo, âm thanh hay hình của Konami.** Mọi hiệu ứng thị giác trong prototype vẽ lại bằng CSS.

Số liệu lấy từ wiki cộng đồng và trang hướng dẫn (nguồn ở cuối). Các trang có phiên bản khác nhau, nên con số chỉ dùng để tham khảo cỡ độ lớn. Bản chính thức là bảng tỉ lệ trong game.

## 1. Độ hiếm và tỉ lệ ra

Master Duel có 4 bậc: **N** (Normal), **R** (Rare), **SR** (Super Rare), **UR** (Ultra Rare). Mỗi pack 8 lá.

| Ô | UR | SR | R | N |
|---|---|---|---|---|
| Lá 1–7 | 2,5% | 7,5% | 35% | 55% |
| Lá 8 | 2,5% | 7,5% | 90% | — (bảo đảm từ R trở lên) |

- Mua **10 pack một lần**: lá 8 của pack thứ 10 bảo đảm từ SR trở lên.
- Một số Secret Pack có "bảo hiểm" (pity) UR: nếu 10 pack đầu không ra UR, lần mua 10 pack sau sẽ có UR ở lá 8 của pack cuối. Wiki ghi điều này ở trang từng pack, các bản sửa đổi không thống nhất nên không chắc áp dụng cho mọi pack.
- Độ hiếm gắn với **lá**, không gắn với bản in: một lá luôn là UR ở mọi pack. Vì vậy tỉ lệ UR/SR trong pool quyết định độ khó lấy lá.

**Rút ra cho Meme Duel:** dùng cùng khung 4 bậc, 8 lá/pack, lá 8 bảo đảm R+, mua 10 thì bảo đảm SR+. Pity rõ ràng hơn Master Duel: hiện bộ đếm trên màn chọn pack.

## 2. Finish (lớp hoàn thiện) — tách khỏi độ hiếm

Finish là bản trang trí, không đổi sức mạnh lá:

| Finish | Cách có | Mô tả |
|---|---|---|
| Thường | mặc định | lá phẳng |
| **Glossy** | ~9% mỗi lá SR/UR mở được | bóng loáng, vệt sáng chạy theo góc nhìn |
| **Royal** | ~1% (nguồn ghi khác nhau: 1% mọi lá hoặc 1% của glossy) | ảnh hiển thị hiệu ứng lăng kính/cầu vồng, khung bạc ánh; chỉ SR/UR |
| Khung/ảnh đặc biệt | sự kiện, Secret Pack đặc biệt, vật phẩm trang trí | ảnh khác, khung vàng/kim cương |

- Phá lá (dismantle): thường 10 CP, Glossy 15 CP, Royal 30 CP. Tạo lá (generate): 30 CP **cùng bậc**.
- Lá tạo ra có cơ hội nhỏ lên Glossy/Royal. "Phá tất cả bản thừa" giữ lại bản có finish.

**Rút ra:** 3 finish + 1 khung đặc biệt là đủ hấp dẫn để sưu tầm. Finish chỉ là CSS, rẻ để làm.

## 3. Hoạt ảnh mở pack

Mô tả từ trang hướng dẫn và video mở pack:

1. **Chọn pack**: các gói xếp hàng, gói có màu và nhân vật mặt tiền.
2. **Báo hiệu trước khi mở**: gói phát hào quang. Hào quang **vàng** = chắc có SR, **cầu vồng** = chắc có UR. Gói có thể "nâng cấp" giữa chừng (đang thường bỗng chuyển vàng/cầu vồng), người ta xem tới cuối vì đoạn này.
3. **Xé gói**: kéo/vuốt dọc mép trên, gói rách, các lá bay ra xếp thành hàng úp.
4. **Lưng lá báo bậc**: lưng màu **vàng** = SR, **xanh tím** = UR. Người chơi biết trước lá nào hiếm trước khi lật.
5. **Lật từng lá** (hoặc "lật tất cả"); lá UR lật chậm hơn, có chớp sáng, lá có finish đặc biệt xoay thêm một vòng khi lộ mặt.
6. **Tổng kết**: lá mới được gắn nhãn NEW.

**Rút ra:** 3 tầng báo hiệu (hào quang gói → màu lưng lá → lật chậm) là phần "gây nghiện" chính. Prototype làm đủ 3 tầng, cho bỏ qua bằng 1 nút.

## 4. Secret Pack

- Mở được khi lấy (mở hoặc tạo) một lá SR/UR "chìa khoá" thuộc chủ đề pack đó.
- Mở trong 24 giờ; 4/8 lá lấy từ pool chủ đề, 4 lá từ pool chung.
- Giá bằng pack thường (100 gem).

**Rút ra:** pack theo hệ của Meme Duel đã là "pack chủ đề", không cần khoá 24 giờ. Có thể giữ ý "chìa khoá": mở được lá SR/UR của một hệ thì pack hệ đó giảm giá trong ngày. Để ngoài v1.

## 5. Tiền tệ nhận qua chơi

- **Gem** là tiền chung. Pack thường 100 gem / 8 lá.
- Nhiệm vụ ngày 40 gem mỗi nhiệm vụ, tối đa 3 mới/ngày, giữ được tối đa 9.
- Kết quả trận: có trần ~100 gem/ngày. Đầu hàng không nhận gì.
- Lên hạng: 200–300 gem; Duel Pass, sự kiện, solo mode cho thêm.
- Nhịp chung: người chơi chăm chỉ được khoảng 1–3 pack/ngày miễn phí.

**Rút ra:** Meme Duel không có tiền thật, nên chỉ cần 1 loại tiền nhận qua chơi, có trần ngày để không cày vô hạn, và nhịp ~2 pack/ngày.

## 6. Hiệu ứng holo trên web

Tham khảo kỹ thuật (không chép code): dự án mã nguồn mở `simeydotme/pokemon-cards-css` dựng lá holo bằng nhiều lớp:
- vị trí chuột/gyroscope → biến CSS (`--mx`, `--my`, `--rx`, `--ry`);
- lớp **glare**: `radial-gradient` trắng ở vị trí con trỏ, `mix-blend-mode: overlay`;
- lớp **holo**: `repeating-linear-gradient` cầu vồng + `conic-gradient`, `mix-blend-mode: color-dodge`, dịch `background-position` theo góc nghiêng;
- `filter: brightness/contrast/saturate` để chỉnh độ gắt;
- giảm chuyển động: khoá lớp foil về trạng thái tĩnh mờ.

Không cần thư viện: CSS + vài dòng JS đọc `pointermove` / `deviceorientation`.

## Nguồn

- [Yugipedia — tỉ lệ Secret Pack (bản sửa đổi)](https://yugipedia.com/wiki/Special:MobileDiff/5731856), [bản khác](https://yugipedia.com/wiki/Special:MobileDiff/4862581)
- [Yugipedia — Deceitful Wings of Darkness (pity UR)](https://yugipedia.com/wiki/Deceitful_Wings_of_Darkness)
- [Gameriv — Secret Packs](https://gameriv.com/what-are-secret-packs-in-yu-gi-oh-master-duel/), [Sportskeeda — Secret Packs](https://sportskeeda.com/esports/how-secret-packs-work-yu-gi-oh-master-duel), [PC Gamer — mở khoá Secret Pack](https://www.pcgamer.com/yu-gi-oh-master-duel-secret-packs-list/)
- [appmedia.jp — hiệu ứng mở pack (hào quang, màu lưng lá)](https://appmedia.jp/?p=27502704)
- [GFMath — "Master Duel crafting is rigged" (tỉ lệ glossy)](https://big-stupid-jellyfish.github.io/GFMath/pages/glossy), [ExpertBeacon — tỉ lệ Royal](https://expertbeacon.com/what-are-the-odds-of-getting-a-royal-finish-in-master-duel/)
- [YGOPRODeck — generate/dismantle](https://ygoprodeck.com/master-duel-generate-dismantle-guide), [TheGamer — crafting](https://www.thegamer.com/yu-gi-oh-master-duel-card-crafting-guide/), [TV Tropes — Master Duel](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/YuGiOhMasterDuel)
- [Yugipedia — Gem (Master Duel)](https://yugipedia.com/wiki/Gem_(Master_Duel)), [Yugipedia — Mission](https://yugipedia.com/wiki/Mission_(Master_Duel)), [PCGamesN — daily missions](https://www.pcgamesn.com/yu-gi-oh-master-duel/daily-missions), [Screen Rant — ranked rewards](https://screenrant.com/yugioh-master-duel-ranked-rewards-tiers-work-how/)
- [DeepWiki — pokemon-cards-css: shine & glare](https://deepwiki.com/simeydotme/pokemon-cards-css/3.3-shine-and-glare-effects), [rainbow & secret rare](https://deepwiki.com/simeydotme/pokemon-cards-css/4.5-rainbow-and-secret-rare-cards)
