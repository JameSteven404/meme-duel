# Soát lõi luật, 25/12/2026

Hướng của chủ dự án: luật theo Master Duel. Master Duel theo bản luật OCG của Konami, nên thứ tự nguồn là:
trả lời chính thức của Konami, rồi ocgcore khi Konami chưa trả lời. Đã sửa 24 lỗi lõi chơi khác Konami,
phép thử ở `defects.rs` và `rules.rs` trong `arena/core/src/duel/tests/`. T009 và T142 giữ theo Konami.

## Còn lại

- Phép trang bị bị vô hiệu hiệu ứng thì ở lại sân hay xuống Mộ (NEG-3): xuống Mộ, theo ocgcore vì Konami chưa trả lời. Lõi đang làm đúng.
- "Làm A, đồng thời rút N" (nối bằng `also`) khi bộ bài không đủ: hai nguồn nói ngược nhau (WIN-6, TRG-23), lõi đang cho kích hoạt.
- Chưa lá thật nào dùng: hai bước gây sát thương hoặc rút cùng lúc cho hai bên thì bên đứng trước thua thay vì hoà (WIN-2, WIN-7);
  "A và rút N" khi bộ bài vừa hụt (WIN-6, TRG-22); lá có lượt kích hoạt bị vô hiệu vẫn tính là rời sân (NEG-2);
  "xuống Mộ vì làm nguyên liệu" sau lượt gọi bị vô hiệu (NEG-9).

## Phép thử soát còn đỏ, chưa lá thật nào đụng tới (dò cả 885 lá)

- Rút: phí lấy từ bộ bài chưa được tính trước; bộ bài đối thủ thiếu lại chặn kích hoạt (WIN-6).
  Lá rút kèm điều kiện đã đúng sẵn thì 81 lá có, nhưng cả 81 nối bằng `also`, nên chờ chung câu hỏi `also` ở trên.
- Hai quái mượn hết hạn cùng lúc khi sân đầy thì một con xuống Mộ (CTRL-2): chưa lá nào mượn quái.
- "Đã chiến đấu" vẫn tính khi chưa tính sát thương (DMG-13): chưa lá nào dùng sự kiện đó.
- Nguyên liệu rời sân làm lệnh cấm gọi bật lên mà lõi vẫn cho gọi (SUM-13): chưa lá nào cấm bằng hiệu ứng duy trì.
- Nguyên liệu úp tính cấp đã đổi (SUM-23): chưa lá nào đổi cấp bằng hiệu ứng duy trì.
- Các phép còn lại đòi thứ bộ kiểm lá đã từ chối, hoặc mong đợi sai (BAT-20, DMG-16: quái chết cùng lúc thì không được kích).

## Lõi luật Master Duel trên GitHub, tra ngày 25/12/2026

- Lõi thật của Master Duel là `duel.dll` của Konami, không công khai. [YgoMaster](https://github.com/pixeltris/YgoMaster) chỉ gọi lại tệp đó từ bản game đã cài.
- [MDPro3](https://github.com/SethPDA/MDPro3) chỉ mượn hình của Master Duel, luật vẫn là lõi YGOPro.
- [ygopro-core-rust](https://github.com/tsoj/ygopro-core-rust): ocgcore viết lại bằng Rust, đủ 13.541 lá. Giấy phép AGPL-3.0, trùng giấy phép của kho này. Nó cho cùng kết quả với ocgcore đang dùng để đối chiếu, nên thay lõi không làm luật giống Master Duel hơn, mà phải viết lại 885 lá.

## Soát tiếp ngày 26/12/2026

- Đã soát mã lõi cả 18 nhóm luật. Phép thử soát cũ chạy lại trên lõi mới: 542 đạt, 47 đỏ, mọi ca đỏ đều thuộc các mục ở trên hoặc phép thử đã cũ.
- Sửa: trang bị mất quái và quái mượn không còn ô để về là bị phá theo luật, không phải bởi hiệu ứng (ST-11, CTRL-2, [DB 6134](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=6134&request_locale=ja), [DB 20771](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20771&request_locale=ja)).
- Sửa: "gấp đôi công gốc" đọc công gốc đang có, không đọc số in trên lá (ATK-9, [DB 22612](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22612&request_locale=ja)). Chưa lá nào gặp cảnh này.
- Đã đọc câu trả lời của Konami cho WIN, FET, TRG, OPT, MOVE, TOK, CNT, CTRL, POS, FLIP, SUM, ZONE, REV, ST, ATK, INFO, và các trang sách luật được dẫn. Ngoài hai lỗi đã sửa ở trên, không thấy chỗ nào lõi chơi khác.
- Sách luật trang 51 in thiếu: quái về bộ bài phụ thì hiệu ứng "khi lá này rời sân" của chính nó cũng không kích hoạt. [Konami đính chính năm 2021](https://www.yugioh-card.com/en/play/2021_rules_update/), lõi theo bản đính chính (MOVE-6).
- Trình kiểm lá nay từ chối: cho đánh nhiều lần bằng hiệu ứng kích hoạt (RES-4), gắn nguyên liệu từ bộ bài, hai lần gây sát thương cùng lúc (WIN-2), rút bài nối bằng `and` (WIN-5), quái Xyz không ghi cấp nguyên liệu (SUM-50). Chưa lá nào dùng các kiểu này.
- Chưa có cơ chế nên chưa có gì để thử: bỏ qua End Phase (TURN-14), phép thường ở lại sân (ST-14), bẫy hoá quái (ST-17), quái nằm ở ô phép (ST-18), trục xuất úp (INFO-8), hiệu ứng tự gọi Synchro hay Link (MOVE-12).
- Nguyên liệu Fusion xuống Mộ chưa tính là "bởi hiệu ứng" (SUM-25): chưa lá nào chờ sự kiện đó.

## Soát tiếp ngày 27/12/2026

Mỗi mục có phép thử đỏ trước khi sửa, bằng lá thật, ở `arena/core/src/duel/tests/sweep.rs`.

- Lộ tin (INFO-9): danh sách mục tiêu xếp theo số nội bộ nên đoán được lá úp, và bot dựa vào đó; nay xếp theo chỗ đứng.
  Nhật ký cho đối thủ thấy lá vừa úp nằm ở ô nào trên tay; nay che.
- Lá rời Mộ hay sân rồi trở lại không còn kích hoạt "khi bị hiến tế, làm nguyên liệu" của lần trước (TRG-8).
- "Chỉ gọi đặc biệt một lần mỗi lượt" tính cả lượt gọi còn treo trong chuỗi (OPT-7).
- Hồi sinh ở thế thủ không chọn được quái Link (POS-7).
- Chép ATK của mục tiêu đã mất thì không đổi gì, thay vì về 0. Quái đang úp không nhận thay đổi chỉ số.
- Phép Dung hợp, Nghi lễ không có gì để gọi thì không kích hoạt được (SUM-22). Phần `if` chỉ tính là "làm được" khi điều kiện đang đúng (SS-6).
- Lá chắn quái tự cho mình tắt khi nó bị vô hiệu (ATK-14).
- Lá bị vô hiệu kích hoạt không còn bị "phá" để lấy lợi, vì không tính là ở trên sân (NEG-2).
- "Kích hoạt phép, bẫy" trong điều kiện đáp trả và trong lệnh cấm chỉ nói việc bật cả lá, không tính hiệu ứng của phép, bẫy đã ngửa sẵn. Lá cần cả hai thì ghi "lá hoặc hiệu ứng" (để trống `class`).
- Thay đổi "đến hết Damage Step" hết ngay khi đòn bị chặn hoặc thôi đánh.
- Mỗi hiệu ứng duy trì có mốc bắt đầu riêng (ATK-4).
- Đánh lại khi bên thủ có nhiều quái buộc phải đánh: người đánh chỉ chọn đánh tiếp hay thôi, bên thủ chọn con chịu đòn (BAT-15).

## Soát tiếp ngày 28/12/2026

Các lỗi nhẹ trong đợt soi 27/12. Mỗi mục có phép thử đỏ trước khi sửa, ở `arena/core/src/duel/tests/nits.rs`; dạng dữ liệu bị từ chối nằm ở `tests/data.rs`.

Chạm tới lá thật:

- Quái tự tăng công, thủ cho mình thì mất hẳn phần đó khi bị vô hiệu, hết vô hiệu cũng không có lại (ATK-14, [DB 18191](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=18191&request_locale=ja)): AH-07.
- Trả quái Extra Deck "về tay" thì nó vào Extra Deck, nên "nếu làm được, rút 1 lá" không chạy ([DB 14027](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14027&request_locale=ja), [DB 12317](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12317&request_locale=ja), [DB 21076](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=21076&request_locale=ja)): CP15, CP44, Q3.
- Quái Link không có thủ, nên không nhận tăng, giảm hay hoán đổi thủ, kể cả khi lệnh đó ghi chung với việc khác (POS-7).
- Một lần bị phá dùng hết mọi lá chắn đang có, không thành nhiều lần thoát ([DB 23950](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23950&request_locale=ja), [DB 24283](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24283&request_locale=ja), [DB 19606](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19606&request_locale=ja)): TG-17, MC14, TG-02, PN15.
- Mỗi lượt chỉ được thêm một lượt gọi thường, dù dùng mấy lá. Đã gọi bằng lượt thêm thì không bật được hiệu ứng cùng loại nữa, kể cả lá còn phần rút hay tìm bài (SUM-1, [DB 24288](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24288&request_locale=ja)): 27 lá, rõ nhất ở bộ Mixi.
- Lá bị vô hiệu kích hoạt còn nằm chờ dọn thì không được đếm là lá trên sân (NEG-2, [DB 24148](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24148&request_locale=ja)).
- Bẫy tay đã úp xuống sân, hoặc phép nhanh dùng ở lượt mình, chỉ được mời một lần thay vì hai dòng giống nhau: N14, F1-7, PN8, PT19, Q6, PK7, Q12.
- Quái đã thua trận giữ chỉ số lúc tính sát thương ở mọi chỗ đọc (DMG-17).
- Lá rời sân cùng lúc được ghi chỉ số chung một thời điểm, không theo thứ tự dời (MOVE-7).
- Đấu mạng: hết bài trên tay mà còn bộ phụ thì vẫn dừng hỏi, để đối thủ không biết bộ phụ gọi được gì không (FET-13).
- Nhật ký: hiệu ứng kết thúc Battle Phase có ghi mốc Battle End; lượt rút đầu lượt ghi là việc theo luật, không phải hiệu ứng (TURN-2); úp quái bằng hiến tế ghi đúng người hiến tế.

Chưa lá thật nào chạm tới, sửa trong lõi:

- Quái đến rồi đi trong cùng một chuỗi vẫn phải chọn lại mục tiêu (BAT-7, [DB 12911](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12911&request_locale=ja)).
- Hai quái bằng công được xét phá cùng lúc (BAT-20).
- Đổi công gốc xoá hẳn "công trở thành" trước đó (ATK-6, [DB 7944](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=7944&request_locale=ja)).
- Lượt gọi còn chờ đã giữ ô Extra của người gọi (ZONE-6). Phép Nghi lễ, Dung hợp tính cả ô trống ra nhờ phí (SUM-12).
- Quái úp không nghe sự kiện dù hiệu ứng ghi rõ vùng (TRG-9, [DB 24157](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24157&request_locale=ja)).
- "Thêm mọi lá từ bộ bài lên tay" cũng là tìm bài (NEG-12, [DB 14668](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14668&request_locale=ja)).
- Lệnh cấm hết hạn ở End Phase thì xét lại hiệu ứng bắt buộc của chặng đó (TURN-6, TURN-11).
- Không quay lại được sau khi một lá kín của đối thủ đã lộ. Hai người cùng chọn một lá thì lá đó chỉ bị tác động một lần. Gỡ dấu không đủ thì tính là không làm được.

Bộ kiểm lá nay từ chối: phí âm hoặc tự bỏ chính mình ở `own_way`; hai khoản phí cùng chọn lá, phí từ hai lá đi cùng mục tiêu, gỡ dấu hai lần (COST-2);
đáp lượt gọi mà không vô hiệu nó (FET-21); hai lần gây sát thương nối bằng `if_so` hoặc nằm trong nhánh (WIN-2); phá nối bằng `and` (TRG-22);
quái Xyz một nguyên liệu (SUM-50); xem tay rồi chọn trong bộ bài đối thủ; lật tay mình rồi chọn lá trên tay đối thủ; Nghi lễ không ghi phía mình; cấm gọi đặc biệt theo thế; hiệu ứng duy trì lọc theo công hay cấp.

Câu hỏi còn mở, lõi giữ nguyên:

- Lá chắn quái tự cho mình có trở lại khi hết vô hiệu không: DB 18191 chỉ nói công và thủ, lõi đang cho trở lại.
- Chủ lá chọn thứ tự các lá cùng xuống Mộ (MOVE-7), và thứ tự các việc hẹn tới End Phase: có luật nhưng cần thêm câu hỏi mới trong trận, chưa làm.
- Đòn kết liễu vẫn ghi mốc "sau khi tính sát thương" vào nhật ký (BAT-25). Kết quả ván đúng.
- Bản chụp trong bàn giả của bot còn mã thật của lá vừa úp (`view.rs`), chưa thấy làm bot đổi nước.

## Soát tiếp ngày 29/12/2026

Mỗi mục có phép thử đỏ trước khi sửa, ở `arena/core/src/duel/tests/rulings.rs`. Bản ghi ván lên phiên bản 4: ván dở và bản ghi của phiên bản 3 không mở được nữa.

Chạm tới lá thật:

- Phần tăng công, thủ vừa bật vì một lá mới lên chuỗi có mốc ngay lúc đó. Trước đây lá đổi công với thủ ở mắt sau làm nó bị cộng hai lần (ATK-4): F1-19, CP4, US10, TB20 với các quái tăng khi có phép, bẫy hay khi LP thấp hơn.
- **Chờ chủ dự án duyệt, chưa áp dụng** (bản sửa ở `bfb5ade0`): hiệu ứng duy trì của chính con quái không cộng thêm sau khi công, thủ đã "trở thành" một số khác, kể cả khi điều kiện đúng về sau hay hết vô hiệu (ATK-4, [DB 11911](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=11911&request_locale=ja), [DB 13052](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13052&request_locale=ja), [DB 9494](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9494&request_locale=ja)).
  Mục này đổi lại điều suy ra ngày 27/12, nên `chiso4_hai_hieu_ung_duy_tri` nay đòi 800 thay vì 1100.
- Trang bị trên quái bị hiến tế hay làm nguyên liệu xuống Mộ trước khi hỏi vô hiệu lượt gọi (ST-11).
- Quái bị vô hiệu rồi bị úp thì hết vô hiệu, mắt xích đang chờ của nó vẫn chạy (NEG-6, [DB 12314](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=12314&request_locale=ja)): PN4, RP8, LL5, MX15.
- Lá tung xu mà cả hai mặt đều rút quá số bài còn lại thì không bật được (WIN-6), kể cả khi lá còn vế khác làm được. Còn 1 lá mà một mặt rút 1 thì vẫn bật được: 12 lá, như BD12, RL18.
- Quái đang lật để gọi mà bị úp thì nằm úp, lượt gọi đó hết; bị đổi thế thì giữ thế mới (NEG-11, [DB 24013](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24013&request_locale=ja)). Nó vẫn được đếm và chọn như quái ngửa, nên BR-17 gây 300 sát thương là đúng.
- Mỗi trang bị che chắn có lượt cứu riêng, cái gắn sau vẫn cứu trong cùng lượt (OPT-1, [DB 17684](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=17684&request_locale=ja), [DB 19606](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19606&request_locale=ja)): PN15, US18. Hai câu trả lời đó nói về lá chắn do phép, bẫy cho; chưa có câu nào nói riêng về hai trang bị.

Chưa lá thật nào chạm tới:

- Hiệu ứng tự gọi mình dùng được trên tay tính chung một lần mỗi chuỗi, dù đang kích từ Mộ (TRG-14, [DB 24340](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24340&request_locale=ja)).
- Bộ kiểm lá từ chối trigger bắt buộc nghe chính nó rời sân mà không ghi `from`: lá về tay thì người chơi bỏ qua được. [DB 24174](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=24174&request_locale=ja) trả lời câu còn mở của TRG-4: hiệu ứng này kích trong nhóm trigger, trước các lá đáp nhanh.

Còn để lại: "rồi" làm lỡ thời điểm cả khi vế sau không làm được. Nguồn mới chỉ là bản thuật lại [DB 204](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=204&request_locale=ja), chưa lá nào dính.

## Chưa soát

- Năm câu trả lời của Konami về bẫy duy trì lật lên rồi dùng hiệu ứng ngay (ST-16: DB 15435, 14557, 15752, 22345, 8401) chưa tải được để đọc.
- Các luật đánh dấu [C] dựa vào bài của cộng đồng, không phải Konami: chưa đối chiếu lại với bài gốc.
