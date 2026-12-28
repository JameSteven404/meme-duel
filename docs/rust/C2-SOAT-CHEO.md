# C2 · Soát chéo lõi luật, 26–27/12/2026

**Ưu tiên duyệt cân bằng cho bộ tự ghép khi mở cả kho.** Một bộ Phong Ấn hợp lệ có thể thắng ngay lượt đầu trong 1.922/1.950 lần thử dù đối thủ chọn phản hồi đầu tiên. Với số bản thực nhận từ bốn chương đầu, một bộ khác thắng 11/2.000. Đây là số của từng bộ và cách đi cụ thể, không đại diện cho người chơi nói chung. Chưa đổi lá, danh sách giới hạn hay luật đấu.

[Ma trận 5.940 ô](C2-MA-TRAN.md) · [Mã kiểm và cách chọn ván](../../arena/core/src/duel/tests/audit/mod.rs) · [Mã bốn bộ và cách đi](../../arena/core/src/duel/tests/audit/pressure.rs)

## Thắng ngay lượt đầu

Mỗi hạt ngẫu nhiên được chơi hai lần với cùng bộ đối thủ và ghế đi trước. Lần một đối thủ bỏ qua nếu được. Lần hai họ lấy lần kích hoạt đầu tiên được phép ở mỗi cửa. Cột cuối đếm những hạt đang thắng thì bị ngăn. Không có hạt nào từ thua hoặc dừng chuyển thành thắng do đối thủ đáp.

| Bộ đi trước | Bỏ qua | Đáp ngay | Tỷ lệ thắng khi đáp ngay | Ván có ít nhất một cơ hội đáp | Bị ngăn |
| --- | --- | --- | --- | --- | --- |
| Phong Ấn và 35 phép rút, kho mở | 1.950/1.950 | 1.922/1.950 | 98,56% | 40/1.950 | 28 |
| Gây sát thương trực tiếp, kho mở | 1.424/1.950 | 1.405/1.950 | 72,05% | 40/1.950 | 19 |
| Phong Ấn, đủ bản theo trần trong 94 mã | 29/2.000 | 29/2.000 | 1,45% | 0/2.000 | 0 |
| Phong Ấn, chỉ dùng số bản từ bốn bộ thưởng | 11/2.000 | 11/2.000 | 0,55% | 0/2.000 | 0 |

Trong 15.800 lần chơi này, không lần nào có sẵn cả năm mảnh trên tay sau khi chia. Dừng nếu không còn nước theo cách đi đã đặt, kể cả khi vẫn có thể làm việc khác. Mỗi lần đều phát lại từ băng của lõi, có thể là băng dừng giữa lượt.

- **Kho mở.** Mỗi bộ đi trước gặp 39 bộ đối diện, 50 hạt mỗi bộ chia đều hai ghế. Tại Main 1, kích hoạt phép đầu tiên được phép, ưu tiên lựa chọn đầu trong cửa phụ. Đối thủ có phản hồi đầu là AH-02 (10), F1-7 (12), N14 (7), PT19 (6) hoặc RL29 (5). Trong 39 bộ đối diện, chỉ sáu bộ có ít nhất một trong năm mã trên.
- **Năm mảnh.** Mỗi phép thành công rút bù một lá. Tay giữ năm lá cho tới khi đủ X1–X5. Nếu mất một lượt rút vì bị vô hiệu, tay chỉ còn bốn lá và bộ này không có cách tăng lại số lượng trong lượt đầu. Hạt 1 thắng sau 30 lần kích hoạt phép khi đối thủ chọn đáp ngay.
- **Sát thương.** Bộ gồm 12 phép gây 700 LP, 27 phép rút theo đồng xu và X1. Khi đối thủ chọn đáp, 168 lần thua do hết bộ bài và 377 lần dừng. Khi đối thủ bỏ qua, các số tương ứng là 152 và 374.
- **Sau bốn chương.** Cả hai mẫu hẹp đều gặp bốn bộ `verified-meo`, `verified-ai-hoi`, `verified-dau-do`, `verified-phong-an`, mỗi bộ 500 hạt chia đều hai ghế. Cách đi ưu tiên quái có thể tìm phép, thêm lần gọi, rút và tìm mảnh cuối bằng TL-03. Chỉ đọc bài mình đang giữ, số lần đã dùng và phương án được hỏi. Mẫu 94 mã giả định có đủ bản để ghép. Mẫu bộ thưởng cộng đúng các bản trong 160 lá chính và 15 lá phụ từ bốn chương, không cần mở gói hay chế thêm. Đây là giả định về nguồn bài, không áp thêm điều kiện sở hữu vào cầu nối.
- **Cửa đáp trong bốn bộ thưởng.** Hai mã có dòng cho phép đáp từ tay là PN8 và Q12, đều chờ tuyên bố tấn công. Cả năm mã đáp phép từ tay ở mẫu kho mở đều nằm ngoài bốn bộ này. Hai mẫu hẹp dùng chung dải 2.000 hạt, không cộng các lần chạy lại thành hạt độc lập.
- **Tái hiện.** Mẫu 94 mã thắng ở hạt 17 trước `verified-ai-hoi`. Mẫu bộ thưởng thắng ở hạt 3 trước `verified-phong-an`. Đường kích hoạt là TG-08 → CP25 → TG-16 → AH-16 → AH-20 → PT30 → CP18 → CP18 → AH-16 → DD25 → PT30 → CP15 → CP15 → TL-03. CP15 có lượt kích hoạt lá và lượt dùng hiệu ứng riêng.

Một phép thử tách biệt dùng hai bộ `verified-phong-an` nguyên gốc. Hạt 670426 và 191696 cho hai ghế thắng ngay khi chia, dù ai đi trước. Hạt 33707 và 271208 cho hai ghế đi trước thắng khi TL-03 tìm X1. Đây là các hạt được chọn để kiểm điều kiện WIN-8, không được cộng vào mẫu tỷ lệ.

## Ranh giới của luật

- [check.rs](../../arena/core/src/duel/check.rs) kiểm quy tắc chung. Bộ chính 40–60 lá, bộ phụ tối đa 15, đúng loại lá ở mỗi bộ và không quá 3 bản cùng tên tính gộp. Bộ tự ghép không bắt buộc phải có quái.
- [pool/meme.rs](../../arena/core/src/duel/pool/meme.rs) nối mã hồ sơ với mã lá, kiểm cờ chờ duyệt và giới hạn riêng của danh mục. Giới hạn này chỉ có thể hạ trần chung. Cả 39 bộ mẫu qua hai dạng mã đều cho cùng một bộ. Trộn hai dạng mã của X1 vẫn bị chặn ở bản thứ hai.
- [Pool::deck](../../arena/core/src/duel/pool.rs) là đường kiểm bộ tự ghép, gồm cả yêu cầu `validate` từ Unity. [Catalog::validate](../../arena/core/src/catalog.rs) giữ tiêu chí biên tập bộ mẫu gồm đúng 40 lá chính và ít nhất một quái. [Phép thử qua cầu nối](../../arena/core/src/bridge.rs) dùng bộ toàn phép, nhận 40, 41, 60 và từ chối 39, 61.
- Giữ nguyên dữ liệu lá, mã băm hiệu ứng, định dạng băng và giao thức. Việc có đủ bản trong sổ sưu tầm được kiểm riêng khi lập bộ thử sau bốn chương.

## Đối chiếu với nguồn chính thức

Hai lỗi SUM-25 và WIN-6 dưới đây tái hiện trước khi sửa bằng bản sao lá thử, có kiểm tra lại sau khi sửa. Cả hai đều nằm trong [chain.rs](../../arena/core/src/duel/chain.rs). Trong 885 dòng hiện tại chưa có bộ lọc kích hoạt chờ lý do `effect` hay chi phí lấy bài từ Deck.

- **SUM-25.** Khi giải phép Dung hợp hoặc Nghi lễ, nguyên liệu hoặc vật hiến tế đưa xuống Mộ còn được tính là xuống Mộ bởi hiệu ứng. [DB 13222](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=13222&request_locale=ja). Lõi giữ lý do gốc và chỉ nhận thêm điều kiện khi sự kiện chuyển xuống Mộ có chủ hiệu ứng. [Phép thử](../../arena/core/src/duel/tests/audit/material.rs) từ tay và trên sân cho thấy trước sửa dừng ở 8.000 LP, sau sửa lên 8.200 LP. Không tính là bị phá. Phí, gọi thường bằng hiến tế, Synchro và Link không qua chuỗi đều không kích hoạt nhầm.
- **WIN-6, một khoản phí rồi chỉ rút số cố định cho mình.** [DB 12465](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?cid=12465&ope=4&request_locale=ja) yêu cầu còn ít nhất 12 lá trước khi trừ 10 và rút 2. Trước sửa 11 vẫn được kích hoạt. [Phép thử](../../arena/core/src/duel/tests/audit/draw.rs) kiểm 11/12 cho cả hai ghế, 2/3 khi trả phí một lá từ bộ vào Mộ hoặc lên tay và 1/2 khi chỉ cho xem hoặc lấy phí từ tay. Phép thử đối chiếu số lượng. Lõi chưa có trục xuất úp. Phạm vi sửa chỉ gồm một khoản phí chọn số lá cố định từ bộ của mình, không áp cho hiệu ứng bắt buộc, nhiều bước, chọn đến N lá hay rút theo điều kiện.

- **TGT-3 đến TGT-5 và TRG-23, mất mục tiêu khi giải.** [Phần 7 về từ nối của Konami](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/) cho phép làm từng phần độc lập với `also` ở lúc giải. Lõi phải nhớ có chọn mục tiêu khi kích hoạt, rồi mới loại các mục tiêu đã mất. Khi đối thủ đáp lại và lấy hết mục tiêu, các thao tác cần mục tiêu thất bại. Vẫn phải xét riêng các vế khác. Các phép thử ở [defects.rs](../../arena/core/src/duel/tests/defects.rs) dùng trực tiếp dữ liệu các lá hiện có.

| Chuỗi | Trước | Sau |
| --- | --- | --- |
| CK-18 chọn AH-01, CN3 phá AH-01, còn CK-02 | Đối thủ còn 8.000 LP | 7.700 LP. Nếu thiếu CK-02 thì 8.000 LP |
| AH-15 chọn PT1, CP44 trả PT1 về tay, còn AH-01 | Trong bộ còn 20 lá | 19 lá. Nếu thiếu AH-01 thì 20 lá |
| TG-18 chặn đòn trực tiếp, Q13 lấy CK-02 từ Mộ về tay | Mất 1.700 LP | Giữ đủ 8.000 LP. CK-02 vẫn ở tay |

**ST-13, hiệu ứng dùng từ lá đã ngửa.** [DB 6104](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=6104&keyword=&ope=5&request_locale=ja&tag=-1) và [DB 5385](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=5385&ope=5&request_locale=ja) nêu điều kiện còn trên sân khi giải. [DB 14487](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=14487&keyword=&ope=5&request_locale=ja&tag=-1) phân biệt việc phá nguồn đã ngửa với vô hiệu. Đọc được câu trả lời này trong bản chỉ mục của Konami, trang chi tiết có lúc không còn hiển thị dữ liệu. Lõi cũ chỉ kiểm nguồn khi kích hoạt cả lá. Nay kiểm cả hiệu ứng từ sân của bẫy duy trì, phép liên tục, phép sân và trang bị. Vẫn xét dấu lần hiện diện **sau** khi trả phí. Không mở rộng điều kiện cho hiệu ứng kích từ Mộ.

[Phép thử](../../arena/core/src/duel/tests/defects.rs) dùng hai ghế. Cả hai bên chỉ có một mục tiêu hợp lệ cho mỗi lần dùng LL17. Khi lá đáp phá nguồn trước lúc giải, mắt xích đầu mất tác dụng, không bị ghi thành vô hiệu.

| Thế bài | Trước sửa | Sau sửa |
| --- | --- | --- |
| LL17 ngửa chọn phá LL17 đối thủ, bị lá này đáp trả | Hai bên đều mất bẫy và rút một lá | Chỉ bên đáp giữ bẫy và rút một lá |
| AH-17 ngửa bị LL17 phá | Chủ phép vẫn rút một lá | Không rút |
| AH-18 ngửa bị LL17 phá | PT1 của đối thủ bị xoay sang thủ | PT1 giữ thế công |

Kiểm tám thế LL17 khi đảo ghế và úp hoặc ngửa từng bên, phát lại đúng góc nhìn mỗi ghế. Tám thế phép gồm hai phép, hai ghế, cho và không cho phá nguồn. Đối chứng thêm hai ghế với phép thường bị phá vẫn rút đủ hai lá. Chỉ sửa cách giải chuỗi, giữ nguyên dữ liệu lá.

**ST-16 và SS-9.** Đã đọc năm mục trước đây chưa tải được trong [sổ soát](SOAT-LOI-LUAT.md). Khi lật bẫy duy trì, một hiệu ứng phù hợp có thể dùng trong cùng một mắt xích. [DB 15435](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15435&request_locale=ja). Quyền lật ngay lượt úp còn cần điều kiện riêng. [DB 14557](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=14557&request_locale=ja). Trong chuỗi vừa kích hoạt lá ấy, không thêm mắt xích khác của cùng lá. Lá đã ngửa từ trước có thể có nhiều mắt xích nếu các điều kiện khác cho phép. [DB 15752](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=15752&request_locale=ja). Hai ngoại lệ liên quan tới điều kiện đã ngửa sẵn và hiệu ứng chỉ nhận được sau khi giải. [DB 22345](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=22345&request_locale=ja) và [DB 8401](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=8401&request_locale=ja).

[Phép thử trên lá thật](../../arena/core/src/duel/tests/audit/matrix/contract.rs) lật AH-19 không dùng hiệu ứng khi đối thủ dùng BD10, rồi nối TG-16. AH-19 chưa được đáp thêm dù PN6 còn đáp được. Tới phép tiếp theo ở chuỗi mới thì AH-19 kích hoạt được. [Hai phép thử trong rules.rs](../../arena/core/src/duel/tests/rules.rs) còn kiểm lật kèm hiệu ứng, vô hiệu kích hoạt và lá đã ngửa. `flips` hiện chỉ ghép khi lượt kích hoạt chính để trống, chưa mô phỏng mọi loại văn bản trong hai ngoại lệ.

### Câu hỏi còn mở ở thời điểm kích hoạt

- **WIN-6 và TRG-23.** Chưa kết luận về liên từ `also` khi thiếu bài để rút. [Giải thích PSCT của Konami](https://www.yugioh-card.com/eu/play/understanding-card-text/part-7-conjunction-functions/) mô tả cách giải hai phần khi tình thế đổi trong chuỗi. Điều kiện đủ bài ngay lúc kích hoạt là câu hỏi khác. [DB 23032](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23032&request_locale=ja) đòi tính cả lá rút khi điều kiện đã đúng ở một trường hợp cụ thể. Với bộ của đối thủ, [DB 4821](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?cid=4821&ope=4&request_locale=ja) cho rút theo số lá bỏ kể cả khi đối thủ thiếu. [DB 7389](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?cid=7389&ope=4&request_locale=ja) yêu cầu cả hai đủ 2 lá với một hiệu ứng khác có số lượng cố định. Chưa áp một kết luận chung cho hai cách viết này.
#### Phạm vi cần kiểm của `also`

Trong [885 dòng hiệu ứng](../../arena/data/effects.jsonl), có 343 lệnh `draw`. Duyệt riêng từng hiệu ứng và từng nhánh, tính một lệnh nếu chính lệnh đó hoặc bước chứa nó nằm cùng cụm `also`. Dừng cụm tại `then` hoặc `if_so`. Mỗi lệnh chỉ tính một lần dù gặp `also` ở cả nhánh con lẫn nhánh ngoài.

| Vị trí rút trong cụm | Lệnh | Mã khác nhau còn chơi được |
| --- | ---: | ---: |
| Ngay trong `do` | 159 | 115 |
| Trong `if.run` | 81 | 81 |
| Trong một mặt đồng xu | 22 | 12 |

Tổng cộng **262 lệnh trong 223 hiệu ứng của 188 mã**. Trừ N4 đang tạm rút còn **187 mã chơi được**. Một lá có thể thuộc nhiều hàng. Cả 81 lá rút theo điều kiện đều thuộc nhóm này. Ví dụ AH-11 có cả lần rút sau `if_so` và lần rút có điều kiện sau `also`. Ở BD12 phải xét hai mặt xu riêng. Đếm cấu trúc không cho biết có bao nhiêu thế thiếu bài hợp lệ, cũng không chứng minh các lá trên xử lý sai.

### Các mục đã đối chiếu thêm

- **NEG-3, giữ cách xử lý hiện tại.** [DB 9071](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=9071&request_locale=ja) xét trang bị đã gắn, [DB 19503](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=19503&request_locale=ja) xét vô hiệu kích hoạt, [DB 23971](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23971&request_locale=ja) có cả phá lá. Chưa dùng ba trường hợp đó để đổi cách xử lý khi chỉ hiệu ứng lúc kích hoạt bị vô hiệu. [Sổ soát đã cập nhật](SOAT-LOI-LUAT.md) dùng ocgcore cho trường hợp này. Trang bị xuống Mộ. Chưa có câu trả lời trực tiếp từ Konami.
- **DMG-13 đã sửa.** [Konami DB 9205](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?fid=9205&ope=5&request_locale=ja) và [sách luật, trang 52](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=29) phân biệt đòn bị ngắt với đòn đã qua tính sát thương. Lõi vẫn đi qua nhịp cuối để dọn sân và giải lật mặt. Sự kiện quái đã giao tranh ở nhịp đó chỉ phát nếu đã tính. [Phép thử](../../arena/core/src/duel/tests/battles.rs) dùng điều kiện trên lá giả. Cũ rút thừa một lá khi quái công bị phá ngay đầu bước sát thương. Đã thử cả lúc dừng trước khi tính, lúc đã tính nhưng hai bên không mất LP và lúc quái thua rời sân. Chưa có lá dùng điều kiện này trong dữ liệu phát hành.
- **NEG-9 đã sửa.** [Konami DB 23083](https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=23083&request_locale=ja) phân biệt nguyên liệu Synchro hoặc Link với vật hiến tế khi vô hiệu lượt gọi. Lõi đã hoãn sự kiện làm nguyên liệu tới khi gọi thành công, nhưng điều kiện “xuống Mộ vì làm nguyên liệu” vẫn lọt qua khi sự kiện rời sân đã được ghi sớm. Phép thử Link nhận nhầm 200 LP dù lượt gọi bị vô hiệu. Lõi giờ bỏ điều kiện nguyên liệu của đúng lần chuyển cho cả hiệu ứng chờ và cửa sổ đáp nhanh. Lá vẫn rời sân và xuống Mộ. Vật hiến tế vẫn tính. Nhật ký trình chiếu giữ nguyên thao tác. Không áp dụng cho Xyz hay phép Dung hợp. [Phép thử](../../arena/core/src/duel/tests/audit/material.rs) gồm 24 tình huống kích hoạt và 4 tình huống đáp nhanh trên lá giả. Chưa thấy lá phát hành dùng điều kiện hẹp này.

## 22.815 ván và ma trận sự kiện

Số dưới đây đo lại ở `72f14bc4`, sau sửa ST-13. Ván dùng nước đi ngẫu nhiên và bộ dò theo kịch bản nên không phụ thuộc cách chấm điểm của bot. Kho luật và hạt giữ nguyên để so với các lần trước.

Mẫu 15.210 ván gồm toàn bộ 39 × 39 cặp bộ có thứ tự, đổi người đi trước và lặp năm lần, mỗi tổ hợp có một lần bật cửa hỏi giả. 7.605 ván còn lại ghép ngẫu nhiên từ lá được phép trong kho, mỗi mã tối đa một lần mỗi bộ, 40–60 lá chính và 0–15 lá phụ. Chọn ngẫu nhiên từ các nước hợp lệ, bốc lại một lần nếu lần đầu trúng chuyển chặng hay quay lại.

| Chỉ tiêu | Kết quả |
| --- | --- |
| Câu hỏi và lựa chọn | 10.767.113 câu, 37.152.456 lựa chọn |
| Sự kiện | 19.139.698 |
| Kết thúc | 15.286 do LP, 7.525 do hết bài, 4 do điều kiện lá |
| Kết thúc lượt đầu trong mẫu ngẫu nhiên | 0 |
| Ván dài nhất | 78 lượt ở hạt 11465. Nhiều câu nhất là 3.127 ở hạt 18270 |
| Chuỗi dài nhất quan sát tại cửa hỏi | 6 mắt xích |
| Ván bị dừng bất thường, sai bất biến hoặc sai phát lại | 0 |

[Bộ kiểm lựa chọn](../../arena/core/src/duel/tests/audit/choices.rs) xét mọi mục trước khi bốc, gồm loại lệnh, ghế, lá, vùng, chặng, mục tiêu, nguyên liệu, phí và vị trí. Có tái sử dụng bộ lọc của lõi nên chưa thể loại trừ lỗi chung giữa việc tạo và kiểm phương án. Sau mỗi bước, đối chiếu vị trí, chủ gốc và mã từng lá, mọi lá sinh thêm phải là token. Tại câu sau ba nước, thử gửi hai chỉ số sai rồi phát lại. Cuối ván thử đi tiếp và so lại băng qua JSON, hai trạng thái bàn, câu đang hỏi, lịch sử và hai góc nhìn.

Với lá có nhiều nhóm chọn, phép rà tổng quát có thể nhận một lá hợp lệ cho nhóm khác của cùng nguồn. [Hai phép thử theo nhóm](../../arena/core/src/duel/tests/audit/groups.rs) kiểm riêng danh sách phương án trước khi chọn và vùng của từng bản sau khi giải. N19 phải chọn quái ngửa bên mình rồi tới quái bên kia. Hai hiệu ứng của 5B9 lấy từ bộ lên tay hoặc gọi từ tay lên sân. Mỗi bài thử có tám nhánh trên hai ghế, dùng các bản cùng tên để phát hiện nhầm vị trí. Chưa kiểm tách nhóm như vậy cho mọi lá.

[Ma trận](C2-MA-TRAN.md) gồm 18 loại sự kiện × 15 chặng × 11 giá trị vùng (10 vùng và trường hợp không có lá) × 2 bên. Ghi chặng ngay lúc phát sự kiện bằng trường chỉ có trong bản thử. Với sự kiện chuyển lá, còn kiểm cả vùng đi và vùng đến. Ba loại `spared`, `stopped`, `changed` thêm ngày 28/12 chỉ ghi cho người xem, không trigger nào nghe. Bộ thử đầu nhận đã tính chúng (2.733 ô), còn bảng này chưa chạy lại.

- **574 ô** đã gặp trong ván, có hạt nhỏ nhất để tái hiện và kiểm sự kiện hiển thị từ hai phía. Cả 18 loại sự kiện đều có ví dụ thật. Bảng dùng 232 hạt khác nhau. Chạy riêng từng hạt cũng đạt 232/232.
- **1.837 ô K** chỉ có phép thử riêng. [Bộ thử đầu nhận](../../arena/core/src/duel/tests/audit/matrix/contract.rs) đưa sự kiện vào lõi, kiểm hiển thị từ hai phía và đổi ghế đi trước. Cả 574 ô có hạt cũng qua bước này. Trong 2.411 ô đó, 782 ô có ít nhất một điều kiện khớp trong `hears`, 1.629 ô chỉ kiểm các điều kiện phải bỏ qua tại hàm này. Cùng một ô phải cho kết luận khớp hay không như nhau khi đảo ghế và điều kiện sở hữu. Không suy ra một lá hiện có đi tới được mọi ô K.
- Ba cửa riêng có ca thử hai ghế trong cùng tệp. Kiểm mắt xích trên cùng khi đổi từ phép sang bẫy, khoảnh khắc còn vô hiệu được lượt gọi, và quyền mở hiệu ứng cuối lượt khi đang mở chặng, chuẩn bị đóng, đã dùng hoặc đang có chuỗi. Đây là các tình huống độc lập, không tính thêm ô có hạt. Có phép thử riêng cho tốc độ kích hoạt, lá vừa úp và năm nhịp sát thương.
- **3.529 ô bị loại** có lý do ngay trong bảng. Nếu một ván đi đến ô bị loại, phép thử báo lỗi kèm hạt. Không loại chỉ vì chưa gặp.

### Lặp tài nguyên và khóa đối thủ

[Bộ dò](../../arena/core/src/duel/tests/audit/progress.rs) so thế trong cùng lượt ở cửa hành động tự do. Cùng chặng, vị trí, tư thế, bên điều khiển từng lá và danh sách lệnh vẫn có thể khác số lần đã đánh. Có 1.399 lần gặp lại, trong đó hai lần tăng LP, số lần gọi thường hoặc bộ đếm. Cả hai lần đều tăng 600 LP và tiêu một lần trong tối đa hai lần đánh của quái tấn công.

- Hạt 2590, lượt 7, bước 744 → 806. CS-E5 gặp CE1-BR1. LP từ 8.000/6.300 thành 8.600/5.550. Người chơi chuyển sang cuối giao chiến.
- Hạt 9216, lượt 3, bước 280 → 342. US7 gặp US-E3. LP từ 8.500/8.000 thành 8.450/8.600. Đòn thứ hai chọn US4.
- Trên bàn thử riêng, PN20 hồi sinh từng GI23 và OP7. Quái gọi lại lấy chính phép đó từ Mộ. Lặp được năm lần rồi dừng vì kín ô quái chính dù trong Mộ còn mục tiêu thứ sáu. [T141](../../arena/core/src/duel/tests/triggers.rs) vẫn thử ngắt vòng vô hạn bằng lá giả.

Trong 609.875 lượt trọn, loại lượt cuối mỗi ván, 1.095 lượt không có nước chủ động ngoài qua chặng, bỏ qua hoặc thao tác bắt buộc. Dài nhất bảy lượt liên tiếp của cùng một ghế, ví dụ hạt 19434. Trong 31 lượt như vậy có lệnh cấm, bỏ lệnh cấm trên bản sao tại các cửa đã hỏi không mở lại kích hoạt nào. Đây là đối chứng cục bộ, không tái dựng những cửa đã bị lược tự động.

Quét các nhánh hiệu ứng của 885 dòng được 16 lệnh `Lock`, đều giới hạn bẫy đối phương trong vùng phép bẫy tới hết lượt. Với DD28, PN6 có thể đáp trước khi lệnh cấm giải, bị chặn sau đó rồi dùng lại ở lượt sau. Chưa thấy khóa tuyệt đối hay vòng sinh tài nguyên vô hạn. Phép dò có thể bỏ sót vòng đổi vị trí, thay tên lá hoặc đi qua nhiều lượt.

## Chạy lại

Từ thư mục gốc, trong phiên PowerShell mới có Cargo và bộ công cụ của dự án. Mỗi phép thử dùng dữ liệu trong kho, không đọc hồ sơ người chơi. Lệnh đầu chạy các kiểm thử thư viện không đánh dấu bỏ qua, gồm sáu ván ngẫu nhiên của bộ soát. Dùng môi trường mặc định, không đặt `MEME_POOL` hay biến `MEME_AUDIT_*` trước lệnh đó. Phép đo dài và phép dò mở đầu cần chạy riêng. Tên tệp ma trận trỏ tới tệp tạm, chỉ thay bản trong tài liệu sau khi so kết quả.

```powershell
cargo test --locked -p meme-duel-core --lib

$env:RUST_TEST_THREADS = '1'
$env:MEME_AUDIT_DUELS = '22815'
$env:MEME_AUDIT_MATRIX = Join-Path $env:TEMP 'C2-MA-TRAN.md'
cargo test --locked --release -p meme-duel-core --lib duel::tests::audit -- --nocapture

cargo test --locked --release -p meme-duel-core --lib duel::tests::audit::pressure::opening_pressure -- --exact --ignored --nocapture
```

Bốn phép thử còn lại cần thư mục và tham số do [chương trình đo cân bằng](../../scripts/arena/draw_options.py) tạo ra. Chạy lần lượt trong một phiên PowerShell mới. Mỗi phần ghi vào một thư mục mới, không đụng đến hồ sơ người chơi. Chỉ phần `league` trong bốn phép này dùng bot, nên khi tái hiện cần ghi lại phiên bản bot.

```powershell
$ketQua = Join-Path $env:TEMP ("meme-c2-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $ketQua | Out-Null
foreach ($mau in 'burn', 'search', 'league', 'sealed') {
    python -B -X utf8 scripts/arena/draw_options.py --study $mau --out (Join-Path $ketQua $mau)
    if ($LASTEXITCODE) { throw "Lỗi khi đo $mau" }
}
```

Để rút ngắn phép dò mở đầu, đặt `MEME_AUDIT_OPENINGS` thành số hạt cho mỗi bộ và mỗi cách đáp. Để xem từng lựa chọn của một ván trong ma trận, dùng đoạn sau. Hạt đơn có ưu tiên cao hơn tổng số ván và không ghi đè ma trận.

```powershell
$env:MEME_AUDIT_SEED = '2590'
$env:MEME_AUDIT_TRACE = '1'
cargo test --locked --release -p meme-duel-core --lib duel::tests::audit::audit_duels -- --exact --nocapture
```

Ba lần đo cùng 22.815 hạt (trước sửa, sau SUM-25 và sau WIN-6) cho bảng trùng từng byte. Lần thứ tư sau sửa mất mục tiêu vẫn có 574 ô với số hạt cụ thể. Hai ô ở Standby thay đổi hạt nhỏ nhất. Lp ở ô quái của bên kia đổi từ 6046 sang 8146. Resolved trong Mộ bên đang lượt đổi từ 687 sang 1424. Số ván kết thúc do LP tăng ròng một, số ván hết bài giảm ròng một. Đã chạy lại 15.800 lần thử mở đầu, thống kê thắng không đổi. Sau ST-13, 574 ô vẫn giữ nguyên hạt của lần ngay trước và đã chạy riêng lại 232/232 hạt. So với kết quả ghi sau sửa mất mục tiêu, có thêm một ván kết thúc do LP, bớt một ván hết bài. Các lần chạy lại không làm tăng mẫu số.

Phạm vi kiểm là lõi Rust và yêu cầu kiểm bộ qua cầu nối. Các số trong bảng ma trận và thử thắng lượt đầu không dựa vào Player, đối thủ do bot điều khiển hay đường truyền LAN.
