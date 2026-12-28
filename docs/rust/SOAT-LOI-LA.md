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

### Tiếng Việt, thuộc `phrase.rs`

Unity so khớp nguyên văn các câu này. Muốn đổi thì theo mục "Luật đổi chỗ nối" trong [RANH-GIOI.md](RANH-GIOI.md).

| Số | Lá | Hiện có | Nên là | Vì sao |
| --- | --- | --- | --- | --- |
| D1 | Các lá ở S1 | không bị đối thủ chọn làm mục tiêu | không bị hiệu ứng của đối thủ chọn làm mục tiêu | Đối thủ vẫn tấn công được lá này |
| D2 | MX17, US19, RL18, CP45, CP33, TL-09 | tung đồng xu, ngửa thì …, sấp thì rút 1 lá, đồng thời bạn chịu 300 sát thương, đồng thời nếu… | tung đồng xu (ngửa: …; sấp: …), đồng thời nếu… | Không biết mặt sấp dừng ở đâu. Lõi chỉ gây 300 sát thương khi ra sấp, còn vế "nếu" luôn được xét. Mười ngôn ngữ kia đã tách rõ |
| D3 | OP23, RL20, PJ21, TG-19, JJ25 | kết thúc giao tranh | kết thúc pha giao tranh | Lõi kết thúc cả pha. "Trong giao tranh" ở lá khác lại nói về một trận đánh |

### Nhiều ngôn ngữ

| Số | Lá | Vấn đề | Đề xuất |
| --- | --- | --- | --- |
| D4 | CP8, PN17 | Chọn hai mục tiêu rồi viết "phá mục tiêu đó", sau mới tới "mục tiêu thứ hai". Cả 11 ngôn ngữ | `text.rs` dùng "mục tiêu thứ nhất" khi có hai nhóm mục tiêu |
| D5 | PK13, TG-13, CP27 | "Trên tay hoặc trên sân" không nói sân của ai. Lõi chỉ nhận quái của người dùng. Cả 11 ngôn ngữ | "trên tay hoặc trên sân của bạn" |
| D6 | Mọi lá có tên hệ kết thúc bằng "meme" | Chữ bị lặp: "Meme Cats memes", "meme de Gatos meme", "고양이 밈 밈", "ネコミームのミーム" | Đổi tên hệ ở `i18n/cards.json`, ví dụ "Cats", "Gatos", "고양이" |

### Từng ngôn ngữ

| Số | Ngôn ngữ | Lá | Hiện có | Đề xuất |
| --- | --- | --- | --- | --- |
| D7 | ja, ko | LC1, US5, PK18, RL12, CP30 | このカードをあおり力が…同じ数値になるようにする; 이 카드를 디스력이 … 같은 수치가 되게 할 수 있다 | このカードのあおり力を…同じ数値にする; 이 카드의 디스력을 … 같은 수치로 할 수 있다. Cần đổi cả cách ghép |
| D8 | ko | MX6, VC3, VT10, TG-07, TG-E1, CE1-MM5, Q12, TG-14, CN3, CN6, VC27 | 상대 디스력 2000 이하인 앞면 밈 | 디스력 2000 이하인 상대 앞면 밈. Câu cũ dễ đọc thành "디스력 của đối thủ" |
| D9 | ko | Lá chờ gọi quái hoặc tấn công | 선언한 때, 태그된 때, cạnh 발동했을 때 | 선언했을 때, 태그됐을 때 cho cùng một lối |
| D10 | ko | PT8 | 소환된 경우 내 다른 … 있는 경우 | Thêm dấu phẩy sau 경우 đầu tiên |
| D11 | zh-Hans, zh-Hant | CP37, TL-10, TB21, NG10, CE1-SV1, CP9 | 抽那些卡数量×1张卡 | 抽与那些卡相同数量的卡 |
| D12 | zh-Hans, zh-Hant | CE1-MM1, LL15 và các lá nhắc gọi thường | 被发出, 被PO出 | Bài hướng dẫn gọi việc này là 发图, PO圖. Nên dùng một từ |
| D13 | zh-Hant | Lá có rút bài và nhắc "lá khác" | 抽1張牌, cạnh 其他卡 | Chọn một chữ, 牌 hoặc 卡 |
| D14 | es-419 | PK21, CE1-SV4, GS8, PN7, RL23, CP47, PN31, SV-04, PT8, PT30, VC21 | 1 otra carta, 1 otro meme | otra carta, otro meme. "1 otra" sai lối nói; cần bỏ số 1 lúc ghép |
| D15 | es-419, it | US10, TB20, NR22, CE1-F1-2, VC26 | ese objetivo … y cambia el modo de ese objetivo | y cambia de modo. Câu cũ không sai, chỉ lặp và nặng |
| D16 | fr | MM-04 và 17 lá cùng mẫu | Si vous n’avez pas de mèmes et votre adversaire a… | et que votre adversaire a… |
| D17 | fr | Lá có "chỉ kích hoạt 1" hoặc "1 trong N hiệu ứng" | que 1 | qu’1, như cụm `summon_once` |
| D18 | de | MX14, VC22, VT22, JJ30, VC28, TB3 | eine Zauberkarte oder eine Falle | eine Zauber- oder Fallenkarte, như các lá khác |

## Nghi vấn đã loại

- "Khi đối thủ kích hoạt phép" đúng với lõi: `chain.rs` chỉ nhận lúc bật cả lá, không tính hiệu ứng của phép đã ngửa sẵn.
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
