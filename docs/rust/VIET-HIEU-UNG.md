# Viết và kiểm hiệu ứng Meme Duel

Mỗi lá là **một dòng** trong [effects.jsonl](../../arena/data/effects.jsonl). Từ vựng của dòng đó ở [mục 4 của bản thiết kế](LUAT-LOI-MOI.md#4-dữ-liệu-hiệu-ứng), luật nền ở [bản đặc tả](LUAT-DAC-TA.md). Chữ in trên lá do lõi viết ra từ chính dòng ấy, nên không có chuyện chữ nói một đằng, lá chơi một nẻo.

```json
{"code":"5B7","name":"Clutch 1 Đánh 5","type":"effect","theme":"500BRO","level":4,"atk":1650,"def":1000,"fx":[{"kind":"static","if":[{"none":{"side":"mine","other":true}}],"do":[{"give":{"to":"this","give":[{"atk":500}]}}]}]}
```

## Sửa ở đâu

| Cần đổi | Tệp |
| --- | --- |
| Hiệu ứng, loại, chỉ số | [effects.mjs](../../scripts/arena/effects.mjs) đang sinh `effects.jsonl` và `decks.json`. Sửa trong script rồi chạy lại; sửa tay vào tệp sinh ra sẽ mất ở lần chạy sau |
| Tên, tranh, nhãn, số bản tối đa | Nguồn gốc của [source.json](../../arena/data/source.json), sinh bằng [export.mjs](../../scripts/arena/export.mjs) |
| Việc mà từ vựng chưa có | Lõi, trong [duel/](../../arena/core/src/duel/). Thêm luật thì thêm phép thử và nguồn. Bộ kiểm lá từ chối luật chưa xây |
| Câu chữ in trên lá | [text.rs](../../arena/core/src/duel/text.rs) |

## Kiểm

1. Phép thử `content` chạy bộ kiểm ([check.rs](../../arena/core/src/duel/check.rs)), từ chối dòng sai và nói sai ở đâu. Game không chạy bộ kiểm này lúc nạp.
2. Dựng bàn đúng tình huống rồi thử nước hợp lệ, bị cấm, bị vô hiệu, mất mục tiêu và trả phí. Mẫu ngắn ở [defects.rs](../../arena/core/src/duel/tests/defects.rs).
3. Đổi hiệu ứng làm hỏng ván mẫu cũ, nên sinh lại trong cùng commit.

```powershell
node scripts/arena/effects.mjs
cargo run --release --locked -p meme-duel-core --example samples
node scripts/check.mjs
```

Muốn thử trước khi đụng vào kho, dùng [Studio](../../studio/sim/README.md) rồi làm theo [KIEM-THU-THE.md](KIEM-THU-THE.md).
