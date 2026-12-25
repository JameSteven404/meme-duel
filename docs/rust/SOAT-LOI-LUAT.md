# Soát lõi luật, 25/12/2026

Hướng của chủ dự án: luật theo Master Duel. Master Duel theo bản luật OCG của Konami, nên thứ tự nguồn là:
trả lời chính thức của Konami, rồi ocgcore khi Konami chưa trả lời. Đã sửa 19 lỗi lõi chơi khác Konami,
phép thử ở `arena/core/src/duel/tests/defects.rs`. T009 và T142 giữ theo Konami.

## Còn lại

- Phép trang bị bị vô hiệu hiệu ứng thì ở lại sân hay xuống Mộ (NEG-3): chưa thấy câu trả lời của Konami, lõi đang cho xuống Mộ.
- "Làm A, đồng thời rút N" (nối bằng `also`) khi bộ bài không đủ: hai nguồn nói ngược nhau (WIN-6, TRG-23), lõi đang cho kích hoạt.
- Chưa lá thật nào dùng: hai bước gây sát thương hoặc rút cùng lúc cho hai bên thì bên đứng trước thua thay vì hoà (WIN-2, WIN-7);
  "A và rút N" khi bộ bài vừa hụt (WIN-6, TRG-22); lá có lượt kích hoạt bị vô hiệu vẫn tính là rời sân (NEG-2);
  "xuống Mộ vì làm nguyên liệu" sau lượt gọi bị vô hiệu (NEG-9).

## Phép thử soát còn đỏ, chưa lá thật nào đụng tới (dò cả 885 lá)

- Rút: phí lấy từ bộ bài chưa được tính trước; bộ bài đối thủ thiếu lại chặn kích hoạt (WIN-6).
  Lá rút kèm điều kiện đã đúng sẵn thì 81 lá có, nhưng cả 81 nối bằng `also`, nên chờ chung câu hỏi `also` ở trên.
- Hai quái mượn hết hạn cùng lúc khi sân đầy thì một con xuống Mộ (CTRL-2): chưa lá nào mượn quái.
- Phép, bẫy duy trì đang ngửa nghe hai việc cùng lúc chỉ lên chuỗi một lần (SS-9): lá nào cũng giới hạn mỗi lượt một lần.
- "Đã chiến đấu" vẫn tính khi chưa tính sát thương (DMG-13): chưa lá nào dùng sự kiện đó.
- Nguyên liệu rời sân làm lệnh cấm gọi bật lên mà lõi vẫn cho gọi (SUM-13): chưa lá nào cấm bằng hiệu ứng duy trì.
- Nguyên liệu úp tính cấp đã đổi (SUM-23): chưa lá nào đổi cấp bằng hiệu ứng duy trì.
- Các phép còn lại đòi thứ bộ kiểm lá đã từ chối, hoặc mong đợi sai (BAT-20, DMG-16: quái chết cùng lúc thì không được kích).

## Lõi luật Master Duel trên GitHub, tra ngày 25/12/2026

- Lõi thật của Master Duel là `duel.dll` của Konami, không công khai. [YgoMaster](https://github.com/pixeltris/YgoMaster) chỉ gọi lại tệp đó từ bản game đã cài.
- [MDPro3](https://github.com/SethPDA/MDPro3) chỉ mượn hình của Master Duel, luật vẫn là lõi YGOPro.
- [ygopro-core-rust](https://github.com/tsoj/ygopro-core-rust): ocgcore viết lại bằng Rust, đủ 13.541 lá. Giấy phép AGPL-3.0, trùng giấy phép của kho này. Nó cho cùng kết quả với ocgcore đang dùng để đối chiếu, nên thay lõi không làm luật giống Master Duel hơn, mà phải viết lại 885 lá.

## Chưa soát

- Mã lõi: 10 trong 18 nhóm luật (a02, a05, a06, a08, a13 đến a18).
- Nguồn Konami: 176 trong 301 luật.
