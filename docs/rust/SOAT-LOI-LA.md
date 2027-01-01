# Soát lời in trên lá, nhóm 21 đến 41

Ngày 28/12/2026. Phạm vi là dòng 441 đến 885 của `arena/data/effects.jsonl`: 445 lá, 937 câu. Gộp các câu chỉ khác tên lá, tên hệ và số thì còn 236 mẫu câu, trong đó 96 mẫu không có ở 440 lá đầu.

## Đã soát thế nào

- **Đọc trọn 236 mẫu ở cả 11 ngôn ngữ**, mỗi mẫu một lần, trên câu đã ghép xong. Câu ghép lấy từ bản chép lại cách ghép của `CardWords.cs`; bản tiếng Việt của nó khớp lời lõi in ở cả 885 lá.
- Đối chiếu nghĩa với `text.rs`, `chain.rs`, `ops.rs`, `check.rs` và phần liên quan của `stats.rs`, `summon.rs`.
- Máy so số từ ba chữ số trở lên giữa tiếng Việt và 10 ngôn ngữ ở cả 937 câu: không lệch câu nào. Không còn ký hiệu ghép nào lọt ra mặt chữ.

## Đã sửa trong `card-words.json`

Ba cụm, chín dòng. Sửa một cụm là sửa mọi lá dùng cụm đó, nên có cả lá ngoài nhóm 21 đến 41. Đã đọc lại mọi mẫu câu bị đổi trên cả 885 lá.

### S1. `untargetable`, sáu ngôn ngữ

- **Lá trong nhóm:** LL10, MM-07, OP12, PK1, PK10, RL-E4, JJ24, VT18. Cả kho: 18 lá.
- **Vì sao:** lõi chỉ chặn việc chọn mục tiêu của hiệu ứng, đối thủ vẫn tấn công được lá này. Tiếng Nhật, Hàn, Trung đã ghi "hiệu ứng", sáu ngôn ngữ kia thì không. Nặng nhất là tiếng Tây Ban Nha, vì câu bị tấn công cũng dùng chữ "objetivo".

| Ngôn ngữ | Trước | Sau |
| --- | --- | --- |
| en | can’t be targeted by your opponent | can’t be targeted by your opponent’s effects |
| es-419 | tu rival no puede elegir esta carta como objetivo | tu rival no puede elegir esta carta como objetivo de sus efectos |
| pt-BR | não pode ser escolhido como alvo pelo oponente | não pode ser escolhido como alvo dos efeitos do oponente |
| fr | ne peut pas être ciblé par votre adversaire | ne peut pas être ciblé par les effets de votre adversaire |
| de | kann vom Gegner nicht als Ziel gewählt werden | kann nicht als Ziel für Effekte des Gegners gewählt werden |
| it | non può essere scelto come bersaglio dall’avversario | non può essere scelto come bersaglio dagli effetti dell’avversario |

### S2. `if_then`, tiếng Pháp và Đức

- **Lá trong nhóm:** LL12, CP32, TN5. Cả kho: 4 lá, thêm Q19.
- **Vì sao:** động từ ở dạng nguyên thể đứng trơ sau một câu trọn vẹn chen giữa. Tiếng Tây Ban Nha, Bồ Đào Nha và Ý đã dùng đúng dạng.

| Ngôn ngữ | Trước | Sau |
| --- | --- | --- |
| fr | de plus, si vous avez un mème face recto, piocher 1 carte | de plus, si vous avez un mème face recto, piochez 1 carte |
| de | außerdem: 1 Karte ziehen, falls du ein offenes Meme hast | außerdem: ziehe 1 Karte, falls du ein offenes Meme hast |

### S3. `turn_swap`, tiếng Bồ Đào Nha

- **Lá hỏng câu trong nhóm:** US10, TB20, NR22, CE1-F1-2, VC26.
- **Lá đổi cách nói theo, câu cũ không sai:** CE1-MM-E1, MM-02, PT18, US4, RL2, SV-06, CP7, CP29. Cả kho: 28 lá.
- **Vì sao:** nửa đầu kể về mục tiêu, nửa sau lại ra lệnh cho người chơi.
- **Trước:** esse alvo troca sua Zoeira com seu Tank e mude o modo desse alvo
- **Sau:** esse alvo troca sua Zoeira com seu Tank e esse alvo muda de modo

## Đề xuất, chưa sửa

Đã làm ở đợt soát cả 885 lá bên dưới: D1–D5, D8, D9, D11, D14, D16, D17. Còn lại:

### Nhiều ngôn ngữ

| Số | Lá | Vấn đề | Đề xuất |
| --- | --- | --- | --- |
| D6 | Mọi lá có tên hệ kết thúc bằng "meme" | Chữ bị lặp: "Meme Cats memes", "meme de Gatos meme", "고양이 밈 밈", "ネコミームのミーム" | Đổi tên hệ ở `i18n/cards.json`, ví dụ "Cats", "Gatos", "고양이" |

### Từng ngôn ngữ

| Số | Ngôn ngữ | Lá | Hiện có | Đề xuất |
| --- | --- | --- | --- | --- |
| D7 | ja, ko | LC1, US5, PK18, RL12, CP30 | このカードをあおり力が…同じ数値になるようにする; 이 카드를 디스력이 … 같은 수치가 되게 할 수 있다 | このカードのあおり力を…同じ数値にする; 이 카드의 디스력을 … 같은 수치로 할 수 있다. Cần đổi cả cách ghép |
| D10 | ko | PT8 | 소환된 경우 내 다른 … 있는 경우 | Thêm dấu phẩy sau 경우 đầu tiên |
| D12 | zh-Hans, zh-Hant | CE1-MM1, LL15 và các lá nhắc gọi thường | 被发出, 被PO出 | Bài hướng dẫn gọi việc này là 发图, PO圖. Nên dùng một từ |
| D13 | zh-Hant | Lá có rút bài và nhắc "lá khác" | 抽1張牌, cạnh 其他卡 | Chọn một chữ, 牌 hoặc 卡 |
| D15 | es-419, it | US10, TB20, NR22, CE1-F1-2, VC26 | ese objetivo … y cambia el modo de ese objetivo | y cambia de modo. Câu cũ không sai, chỉ lặp và nặng |

## Đợt soát cả 885 lá theo khuôn chữ Master Duel

Chữ sinh ở `text.rs`, `phrase.rs` và `card-words.json`, nên mỗi lỗi sửa một chỗ cho cả 11 ngôn ngữ. Khuôn đang dùng:

- Hiệu ứng tuỳ chọn lập luồng luôn có "bạn có thể". Thiếu cụm này là hiệu ứng bắt buộc. Riêng việc bật cả lá phép, bẫy không cần cụm này.
- Dấu hai chấm chỉ đứng sau điều kiện của hiệu ứng lập luồng. Điều kiện của hiệu ứng duy trì và cách tự gọi dùng dấu phẩy.
- Giá phải trả và chọn mục tiêu đứng trước một dấu chấm phẩy duy nhất. "Sau đó", "nếu làm được thì", "đồng thời" giữ đúng như dữ liệu.
- "Mỗi lượt 1 lần" là của từng lá. "Chỉ dùng hiệu ứng này của "…" 1 lần mỗi lượt" là theo tên.
- "Nguyên liệu (trừ gọi Xyz)": lá nằm dưới quái Xyz không kích hoạt gì.
- "Gọi thường thêm 1 lần" ghi rõ mỗi lượt chỉ được thêm 1 lần.
- Quái bộ phụ "trả về bộ phụ", không ghi "lên tay".

`words_agree_with_the_fields` trong `tests/text.rs` so trường của từng lá với cụm được in, nên lá mới viết sai khuôn là đỏ.

## Đợt 29/12: các câu dễ hiểu sai

Sửa ở `text.rs`, `phrase.rs`, `card-words.json`, `CardWords.cs` và một dòng trong `SummonNames.cs`, không đổi `effects.jsonl` nên băng cũ vẫn dùng được.

- **`lure`, 16 lá.** Câu cũ "buộc đối thủ phải đánh nó trước" sai hai chỗ: đối thủ được quyền không đánh, và khi lá còn ngửa thì đòn nào cũng phải nhắm vào nó, không riêng đòn đầu. Nay là "quái của đối thủ nếu tấn công thì phải tấn công lá này". Hai lá như vậy cùng ở trên sân thì bên thủ chọn lá chịu đòn (BAT-15); câu trên lá chưa nói điều này.
- **`act_spell`, `act_trap`, 47 lá.** "Khi đối thủ kích hoạt phép" nay là "kích hoạt lá phép", bẫy cũng vậy. `chain.rs` chỉ nhận lúc bật cả lá, không tính hiệu ứng của phép đã ngửa sẵn. Đợt trước xếp điểm này vào nghi vấn đã loại vì lời không trái lõi, nhưng thiếu chữ "lá" thì người chơi không biết. Tiếng Đức nay ghi "eine Zauberkarte oder eine Fallenkarte", nên mục D18 cũng xong.
- **Tên lá có sẵn nháy kép.** Trước đây in thành `""Doraemon Ơi!""`. Nay cặp nháy bọc cả tên thì bỏ, nháy nằm trong tên thì hạ xuống nháy trong của tiếng đó: `"Kurimanju 'Puhaa!'"`, 「栗まんじゅう『ハァーッ』」, „Die ‚Huh?‘-Katze“. Luật nằm ở `phrase::bare` và `CardWords.Bare`. Lõi vẫn gửi tên thô để giao diện tra bản dịch.
- **Quái Nghi lễ, 4 lá: PK5, PK16, TG-11, TG-12.** Lời cũ không nói vì sao không có nút gọi. Nay mở đầu bằng "Không gọi thường hay úp được. Lần đầu phải gọi Nghi lễ bằng "Tiến Hoá"." Tên phép do `rite_way` tìm trong kho theo hệ và tên lá. Viết "lần đầu" vì đã ra sân đúng cách thì hồi sinh được (REV-1).
- **Hai dòng duy trì tăng cùng một mức, 12 lá:** LC2, BR-24, CKG-E2, AE-E2, LC5, JJ29, TN1, MM-13, OP26, PK16, CE1-SV-E1, Q20. Hai dòng cộng dồn, nhưng đọc như in trùng. Nay dòng sau nói "được thêm +500 công" (`gain_more`). TL-E3 vẫn gộp thành một câu "+600".
- **Mặt lá in sẵn.** 83 lá đổi lời tiếng Việt nên phải chạy lại `print.mjs` và `album.mjs` trước khi dựng bản. Thử trên `arena/print/card.js`: không lá nào tràn khung, chỉ PK5 (14,5 xuống 13,75) và TG-12 (16,5 xuống 16,25) phải thu nhỏ chữ.

## Nghi vấn đã loại

- X1 hiện bốn tên bộ phận bằng tiếng Việt chỉ trong công cụ soát. Unity đổi tên cũ sang tên mới trước khi dịch.

## Chưa làm

- Không bỏ sót mẫu câu hay ngôn ngữ nào trong nhóm 21 đến 41. Nhưng chỉ đọc mỗi mẫu một lần, không đọc riêng từng câu trong 937 câu; tên lá và tên hệ chưa được soát.
- Nhóm 1 đến 20 chỉ đọc lại những câu bị ba chỗ sửa làm đổi.
- Chưa mở Unity, nên chưa biết câu S1 dài hơn có tràn ô ở bảng trạng thái sân không.
- Chưa có người bản xứ đọc lại.

## Kiểm sau khi sửa

- `cargo test -p meme-duel-core duel::tests::text`: 8 đạt, 0 hỏng. `fixtures.vi.txt` không đổi.
- `cargo test -p meme-duel-core --test words`: 1 đạt, 0 hỏng.
- `node scripts/arena/languages.mjs`: đạt, 11 ngôn ngữ, 169 cụm trên lá.
