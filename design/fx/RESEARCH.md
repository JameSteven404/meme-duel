# Nghiên cứu hoạt ảnh Master Duel → cách tái hiện cho Meme Duel

Mục đích: hiểu **nhịp** và **thứ tự pha** của từng hoạt ảnh trong Yu-Gi-Oh! Master Duel để làm bản riêng cho web. Chỉ lấy cảm hứng về nhịp, bố cục, cảm giác. Không dùng asset, âm thanh, hình, phông hay logo của Konami. Mọi hình trong prototype đều vẽ bằng CSS, Web Animations API và canvas tự viết.

## Nguồn và độ tin cậy

- Konami Support: video triệu hồi Đặc biệt (Fusion, Synchro, Xyz, Pendulum, Link) **tắt được trong cài đặt**, còn hoạt ảnh riêng của một số quái (ace) thì **không bỏ qua được**. → Mình cũng cho tắt/tăng tốc, và cut-in của quái mạnh vẫn chạy (ngắn lại) trừ khi tắt hẳn hoạt ảnh.
- Dotesports (bản cập nhật cũ): có tuỳ chọn "chỉ xem hoạt ảnh lần đầu". → Ghi thành ý tưởng `once` cho kế hoạch UI, chưa làm.
- Patch v1.5.1 (2022): ô hỏi phản hồi chain có "chuỗi xích động" khi chờ người chơi. → Badge chain của mình có xích và nhấp nháy khi chờ.
- YGOrganization ("Master Duel: More Summon and Ace Monster Animations", "Summoning animation examples"): có clip Xyz (Number 39), Pendulum (1 lá Extra + 5 lá tay), Link (Accesscode Talker), Ritual, Fusion, Synchro (Stardust Dragon).
- Yugipedia (Signature card): nhiều quái ace có hoạt ảnh 2D khi được triệu hồi, một số có hoạt ảnh tấn công riêng.

Bản đầu ước lượng từ mô tả. **Bản 2** đã soi khung hình thật: mở video trong trình duyệt, chụp lưới khung hình theo từng mốc giây (xem mục "Đo từ video" ngay dưới). Phần ước lượng phía sau giữ lại để tham khảo.

## Đo từ video (bản 2)

Nguồn: video YouTube "Yugioh Master Duel Animation – All special summon treated as Ritual, Fusion, Synchro, Xyz Summon" (QI FU, v1.3.0) và short "master duel VS duel links | pendulum summoning". Chụp lưới 12 khung / 7–10 giây. Chỉ ghi nhận bố cục và nhịp, không lấy hình.

| Kiểu | Diễn biến thấy được (giây trong video) | Tổng |
|---|---|---|
| Ritual | 7.1 vòng phép xanh **to giữa sân** (≈⅓ chiều cao màn), 7.7 vòng lớn thêm + lửa đỏ, 8.3 tám **cầu lửa hồng** quanh vòng, 8.9 **lá hiện to giữa vòng**, 9.5–10.6 **splash toàn màn**: ảnh quái lớn trên nền hoa văn, thanh tên dưới cùng có sao và ATK/DEF, 11.8 lá về ô, vòng sáng xanh ở ô | ~4,5 s |
| Fusion | 17.9 **xoáy xoắn ốc cam–lam phủ cả màn**, 18.5 xoáy co lại, tâm tối, 19.2 **nổ sáng trắng–cam** giữa màn, 19.8–20.5 **lá to giữa màn**, 21.1 lá bay về ô, 21.7 đáp | ~4 s |
| Synchro | 30.5 sân **tối lại + vạch tốc độ toả từ tâm**, các **vòng trắng nằm nghiêng xếp chồng** giữa màn, 31.2 tia điện, 31.9 **vòng HUD xanh ngọc khổng lồ** + lõi trắng, 32.6 loé trắng, 33.3–34.0 **lá to giữa màn** có tia sáng sau lưng, 34.6 bay về ô, 35.3 vòng xanh ở ô | ~5 s |
| Xyz | 47.6 **thiên hà xoắn bằng hạt vàng** trải khắp sân, 48.5 tâm xoáy tối có sao, 49.5 **cột sáng xanh lá phun lên**, 50.4 **splash toàn màn** (ảnh + tên + hạng + ATK), 51.3 lá to giữa màn kèm tên, 52.2 về ô, 53.1 vệt chém vàng khi đáp | ~6 s |
| Pendulum | 48.2 cột sáng lam/đỏ dựng đứng, 48.9 **hai lá Scale đứng to hai bên** trong cột sáng, **số Scale lớn** (lam trái, đỏ phải), vạch đỏ ngang nối hai bên, 49.6 ánh cầu vồng từ dưới, 51–54 các lá về ô, loé ở ô | ~5 s |

Rút ra (bản 1 làm sai cả bốn điểm này):

1. **Mọi hiệu ứng Extra đều cỡ màn hình**, đặt ở **giữa sân**, không phải ở ô đích. Bản 1 tính theo cỡ lá trên sân (~60 px) nên trông bé xíu.
2. **Sân tối + vạch tốc độ** suốt pha dồn: đây là "camera đẩy vào" của game.
3. **Lá luôn hiện to giữa màn rồi mới bay về ô.** Đây là khoảnh khắc lộ diện, quan trọng hơn mọi hạt bụi.
4. **Splash ace** không phải dải chéo kiểu anime mà là **màn toàn ảnh + thanh tên ở dưới** (tên lớn, sao, ATK/DEF), kéo khoảng 1–1,5 s.

Bản 2 của mình làm theo đúng khung đó: `cinema()` (tối + vạch tốc độ), hiệu ứng tính theo cạnh ngắn màn hình, `heroReveal()` (lá to giữa màn, tia sáng xoay, tên bên dưới, rồi bay về ô), `playCutIn()` là splash toàn màn. Nhịp của mình ngắn hơn game khoảng 30% (Extra ~3–3,5 s, splash +1,7 s).

## Nguyên tắc chung rút ra

1. **Một pha "dồn", một pha "nổ".** Mọi kiểu triệu hồi Extra đều gom nguyên liệu vào một điểm (vòng xoáy, vòng sao, quỹ đạo, cổng Link), giữ vài trăm ms, rồi bùng sáng và lá xuất hiện. Cảm giác "ngầu" nằm ở khoảng dừng ngắn trước tiếng nổ.
2. **Mỗi cơ chế một màu và một hình.** Fusion: xoáy tím-lam. Ritual: vòng phép xanh, lửa lam. Synchro: vòng xanh lá + sao trắng, cột sáng. Xyz: quỹ đạo vàng trên nền thiên hà tối, nổ đen-vàng. Pendulum: hai cột sáng hai bên, con lắc đung đưa, cổng trên trời. Link: mạch vuông có mũi tên, nền lam điện tử.
3. **Camera.** Game đẩy camera vào ô được triệu hồi và rung nhẹ khi đáp. Web không có camera 3D, nên thay bằng: vòng sóng ở chân lá, hạt bụi, rung lắc nhẹ phần tử sân, và với quái mạnh là cut-in toàn màn hình.
4. **Thứ tự cố định:** (a) nguyên liệu rời sân, (b) biểu tượng cơ chế, (c) cut-in nếu là ace, (d) lá đáp xuống ô, (e) sóng + hạt, (f) trả quyền điều khiển. Game không cho thao tác trong lúc diễn; API của mình trả `Promise` để UI chờ.
5. **Tốc độ.** Triệu hồi thường dưới 1 giây; Extra 1,5–2,5 giây; ace có cut-in thêm 1,5–3 giây. Người chơi lâu năm thấy dài nên game cho tắt. Mình mặc định ngắn hơn game khoảng 20–30%.

## Từng hoạt ảnh

Thời lượng ghi là bản của Master Duel (ước lượng) → bản của mình ở tốc độ 1×.

### Triệu hồi Thường (Normal) — ~0,8 s → 0,6 s
- Pha: lá từ tay bay lên ô, phóng to nhẹ rồi **đập xuống** (scale 1,3 → 1), sóng bụi tròn ở chân, rung nhẹ.
- Cảm giác: gọn, có lực, không phô.
- Web: `translate` từ trên xuống + `scale`, vòng sóng (div tròn viền phóng to mờ dần), 14 hạt bụi màu vàng kim.

### Triệu hồi Hiến tế (Tribute) — ~1,3 s → 1,1 s
- Pha: lá hiến tế sáng lên, tan thành hạt bay lên; hạt chảy về ô mới; lá mới đáp xuống **nặng hơn** Normal (sóng to hơn, rung mạnh hơn).
- Web: nguyên liệu `filter: brightness` + mờ dần + bay lên; hạt canvas bay từ nguyên liệu tới ô; rồi dùng lại cú đáp của Normal với hệ số lực 1,6.

### Triệu hồi Đặc biệt chung (Special) — ~0,9 s → 0,8 s
- Pha: cột sáng hẹp đổ xuống ô, lá hiện ra từ **bóng trắng** (silhouette) rồi lộ màu.
- Web: div cột sáng gradient, lá đi từ `brightness(4)` về 1, vòng sóng nhỏ.

### Fusion — ~2,5 s → 1,8 s
- Pha: nguyên liệu bay vào giữa màn, **vòng xoáy** tím-lam xuất hiện; nguyên liệu xoắn ốc vào tâm và tan; tâm co lại, giữ một nhịp; nổ sáng; lá đáp xuống ô.
- Cảm giác: hai thứ bị trộn, hơi hỗn loạn rồi gọn lại.
- Web: `conic-gradient` xoay (WAAPI `rotate`), bản sao nguyên liệu bay theo quỹ đạo xoắn (keyframe nhiều điểm), flash trắng, hạt tím.

### Ritual — ~2,2 s → 1,7 s
- Pha: **vòng phép** hiện dưới ô và xoay; nguyên liệu chìm vào vòng; lửa/ánh sáng lam bốc lên thành cột; lá trồi lên từ vòng.
- Cảm giác: trang trọng, chậm hơn Fusion, ít hỗn loạn.
- Web: vòng tròn hai lớp có vạch (repeating-conic-gradient) và ký hiệu chữ tự đặt, xoay ngược chiều; cột lửa lam bằng gradient; lá đi lên từ dưới (`translate` y dương → 0) có `clip-path` mở dần.

### Synchro — ~2,5 s → 1,9 s
- Pha: Tuner **biến thành các vòng xanh lá** xếp dọc (số vòng = cấp Tuner); quái còn lại **biến thành sao** trắng bay xuyên qua các vòng; vòng thẳng hàng, **cột sáng** bắn thẳng qua; flash; lá xuất hiện.
- Cảm giác: chính xác, "cộng cấp", tăng tốc dần.
- Web: các vòng ellipse viền xanh (`--fx-synchro`) xếp dọc phía trên ô; sao ★ bay từ vị trí nguyên liệu lên rồi xuyên xuống qua các vòng; cột sáng gradient; hạt xanh-trắng.

### Xyz — ~2,5 s → 1,9 s
- Pha: nguyên liệu biến thành **quả cầu sáng** vàng/tím; một **thiên hà xoắn** tối mở ra; các cầu bay vòng quanh rồi lao vào tâm; tâm nổ (đen + vàng); lá xuất hiện; các cầu còn lại **quay quanh lá** (nguyên liệu Xyz).
- Web: nền xoắn tối (radial + conic xoay), cầu là div tròn phát sáng, quỹ đạo là keyframe vòng tròn (quay `rotate` anchor + `translate` con), nổ bằng flash + hạt vàng; cuối cùng cầu quay quanh lá 1 vòng rồi chui vào lá (lá đã hiện số nguyên liệu qua `materials`).

### Pendulum — ~3 s → 2 s
- Pha: hai **cột sáng** ở hai ô Scale; **con lắc** đung đưa qua lại giữa hai cột vạch thành cung sáng; **cổng** mở trên trời giữa màn; các tia sáng bắn xuống từng ô được triệu hồi (nhiều lá cùng lúc); các lá đáp gần như đồng thời.
- Web: hai cột gradient (dùng ô Scale nếu truyền vào, không thì hai mép trái/phải); con lắc là anchor xoay quanh điểm treo (`rotate` −40° ↔ 40°) có vệt cung; cổng là ellipse xoay; mỗi ô đích một tia + cú đáp, lệch nhau 80 ms.

### Link — ~2,5 s → 1,7 s
- Pha: **mạch Link** (khung vuông có 8 mũi tên quanh) hiện giữa màn; nguyên liệu bay vào, mỗi nguyên liệu **thắp một mũi tên**; đủ số mũi tên thì mạch loé sáng; lá từ mạch phóng xuống ô.
- Cảm giác: điện tử, chính xác, màu lam.
- Web: khung xoay 45° với lưới, 8 mũi tên CSS; mũi tên sáng theo `linkArrows` của lá (không có thì lấy theo số nguyên liệu); flash lam + hạt dạng tia.

### Cut-in (quái ace) — ~2–3 s → 1,3 s
- Master Duel: hoạt ảnh 2D riêng cho ace (ví dụ rồng cất cánh, tên quái hiện lớn), che gần toàn màn hình, không bỏ được.
- Của mình: màn tối lại, **dải chéo** màu theo cơ chế quét vào, **vạch tốc độ** chạy, lá lớn trượt vào từ phải, **tên lá** đập vào từ trái (chữ Anton viền đen), giữ 400 ms, quét ra.
- Khi nào: quái **cấp 7 trở lên** hoặc **quái Extra Deck** (Fusion/Synchro/Xyz/Link, Ritual coi như ace). Tắt được bằng `cutIn: false`.

### Lật lá (Flip / lật úp) — ~0,6 s → 0,5 s
- Pha: lá nảy lên, quay 180° quanh trục dọc, mặt trước lộ ra, flash nhỏ.
- Web: `rotate: y 90deg`, đổi nội dung ở giữa (callback `reveal()`), quay nốt; hạt trắng.

### Kích hoạt Phép / Bẫy — ~1 s → 0,8 s
- Pha: lá (lật ngửa nếu đang úp) nhô lên to ra, **ánh sáng quét** chéo qua mặt lá, vầng sáng màu theo loại (Phép xanh ngọc, Bẫy hồng tím, Counter đỏ), rồi trở về.
- Web: `scale` 1 → 1,35 → 1, dải sáng chéo bằng `linear-gradient` chạy ngang, vòng phát sáng theo màu loại.

### Chain — mỗi link ~0,6 s, giải ~0,4 s/link
- Master Duel: mỗi lá thêm vào chain có **số link** và hình mắt xích ở lá; giải từ link cao nhất xuống; mỗi link sáng lên rồi **vỡ**. Khi chờ đối phương phản hồi có xích động.
- Web: badge tròn có số (Anton) + vòng xích (viền gạch), bám theo vị trí lá; `add` cho badge đập vào và một sợi xích nối tới badge trước; `resolve` cho badge loé rồi vỡ thành mảnh. Badge sống tới khi resolve hoặc `clearChainFx()`.

### Tấn công và va chạm — ~1,2 s → 0,9 s
- Pha: quái tấn công nhô lên, **lao** về mục tiêu (hoặc thẳng về đối thủ nếu tấn công trực tiếp), **khựng lại** khi chạm (hit-stop ~80 ms), vệt chém + loé, rung màn hình, quay về chỗ.
- Web: tính vector từ tâm lá tới tâm mục tiêu, `translate` 75% quãng đường với easing gắt; vệt chém là div dài xoay theo góc; hạt; rung phần tử sân.

### Sát thương LP — ~1 s → 0,9 s
- Pha: con số đỏ "-1200" bật ra gần LP, LP **đếm lùi** từng bước, khung LP rung và đỏ lên; về 0 thì chuyển sang màn thua.
- Web: chữ số bay lên mờ dần; đếm bằng `requestAnimationFrame` (nếu truyền `from/to` và phần tử số); rung phần tử LP. Hồi LP dùng màu xanh, dấu "+".

### Phá huỷ — ~0,8 s → 0,7 s
- Pha: lá loé sáng, **vỡ vụn** thành mảnh bay ra và mờ, hạt; lá biến mất (đi xuống Mộ).
- Web: 9 bản sao lá cắt bằng `clip-path` (mảnh tam giác/đa giác), mỗi mảnh bay một hướng có xoay; lá gốc để `opacity: 0` (UI vẽ lại sau).

### Rút bài — ~0,5 s/lá → 0,45 s
- Pha: lá bay từ Deck lên tay, lật mặt khi tới.
- Web: FLIP: đo vị trí Deck và vị trí lá trên tay, animate `translate` + `scale` từ Deck về chỗ, kèm vệt sáng.

### Bắt đầu / kết thúc lượt — ~1,2 s → 1 s
- Pha: dải ngang giữa màn với chữ "LƯỢT CỦA BẠN" / "LƯỢT ĐỐI THỦ", quét vào, giữ, quét ra. Màu theo phe.
- Web: dải `clip-path` mở từ giữa, chữ trượt ngang, màu `--me` / `--opp`. Đổi pha dùng bản nhỏ hơn (`playPhaseFx`).

### "DUEL!" — ~1,5 s → 1,3 s
- Pha: hai nửa màn hình (mình / đối thủ) lướt vào, chữ "DUEL!" đập vào giữa với tia sáng, tan.
- Web: hai dải màu hai phe trượt từ hai bên, chữ to scale 3 → 1 có rung, flash.

### Thắng / Thua — ~2 s → 1,8 s (giữ màn hình đến khi bấm)
- Thắng: chữ "THẮNG" vàng kim, tia sáng xoay sau chữ, pháo hạt.
- Thua: màn mờ xám, chữ "THUA" rơi xuống nứt.
- Web: lớp phủ giữ nguyên tới khi `dismiss()` (Promise trả sau khi diễn xong, lớp phủ còn lại để UI gắn nút).

## Bản "meme hoá" (bật/tắt bằng `setFxConfig({ meme: true })`)

Không có trong Master Duel; đây là phần riêng của Meme Duel:

- **Rung màn hình** mạnh hơn khi đáp quái lớn, va chạm, sát thương.
- **Chữ to bay ra** kiểu caption ảnh chế (Anton trắng viền đen, nghiêng ngẫu nhiên): "GÉT GÔ!", "TOANG!", "EMOTIONAL DAMAGE", "+9999 AURA", "ỐI DỒI ÔI"… theo từng sự kiện.
- **Deep-fried flash**: cả trang `saturate(3) contrast(1.6)` trong 250 ms khi cut-in / nổ.
- **Zoom giật** (kiểu "vine boom"): đẩy zoom vào lá trong tích tắc.
- **Kính râm 😎 rơi** xuống lá ace sau cut-in.
- **Chữ "-1200" thành "EMOTIONAL DAMAGE -1200"** khi trúng đòn lớn.

## Việc nên làm thêm khi có điều kiện

- Mở clip YGOrganization / YouTube và đo lại từng pha để chỉnh nhịp.
- Âm thanh: tự làm hoặc dùng thư viện âm thanh miễn phí bản quyền; chưa làm.
- Tuỳ chọn "chỉ xem lần đầu" như Master Duel.
- Sources:
  - [Konami Support — skip summon videos](https://us-support.konami.com/hc/en-us/articles/4813228184983)
  - [YGOrganization — More Summon and Ace Monster Animations](https://ygorganization.com/master-duel-more-summon-and-ace-monster-animations/)
  - [YGOrganization — Summoning animation examples](https://ygorganization.com/master-duel-summoning-animation-examples-part-1)
  - [Dotesports — animation setting](https://dotesports.com/?p=649832)
  - [Yugipedia — Signature card](https://yugipedia.com/wiki/Signature_card)
  - [YouTube — Master Duel: Ritual, Fusion, Synchro, Xyz summon animations](https://www.youtube.com/watch?v=gCDDEJAC-7g)
  - [YouTube — Master Duel vs Duel Links: Pendulum summoning](https://www.youtube.com/shorts/iZxSBhfEi9Y)
