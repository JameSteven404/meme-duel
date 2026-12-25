# Soát lõi luật, 25/12/2026

Lỗi đã có phép thử chạy được và nguồn Konami, nhưng sửa thì lá thật chơi khác đi, nên chờ chủ dự án duyệt.
Số lá là mức tối đa, đếm theo dữ liệu hiệu ứng; nhiều lá chỉ khác đi ở tình huống hiếm.
Sửa xong mục nào thì xoá mục đó. Lỗi không đụng lá thật đã sửa thẳng, phép thử ở `arena/core/src/duel/tests/defects.rs`.

| Mã | Lõi đang làm | Đúng ra | Lá thật bị đụng |
| --- | --- | --- | --- |
| NEG-9 | Gọi Link hay Synchro bị vô hiệu mà nguyên liệu vẫn tính là "đã làm nguyên liệu" | Không tính | 28 lá, như AH-01, CS2: đang được rút oan |
| WIN-6 | "Làm A, rồi rút N" dùng được khi bộ bài không đủ N lá, sau đó thua vì hết bài | Không cho kích hoạt | 35 lá rút sau "nếu làm được", 8 lá như F1-8, MN9 |
| SS-6 | Phép "trả tay về rồi rút lại" tính cả chính nó là lá trên tay | Tay không còn lá nào khác thì không dùng được | CP9, F1-8, MN9, NG10, CE1-SV1 |
| BAT-15 | Có hai quái "phải đánh lá này" thì bên đánh chọn | Bên thủ chọn | 16 lá |
| BAT-20 | Hoà trận, chỉ quái của ghế sau được tính "phá quái bằng chiến đấu" | Quái cùng bị phá thì không bên nào kích được | 26 lá |
| BAT-16 | "Vô hiệu đòn đánh, nếu được thì..." vẫn thành công khi đòn đã dừng từ trước | Không thành công | 69 lá |
| BAT-7 | Chỉ danh sách mục tiêu đổi mà số quái không đổi vẫn cho chọn lại | Đòn đánh tiếp | lá "phải đánh lá này" |
| BAT-7 | Quái mới tới rồi rời đi ngay trong Battle Step thì không cho chọn lại | Được chọn lại | mọi lá gọi quái lúc đó |
| DMG-2 | Bẫy duy trì tăng DEF không lật được trước khi tính sát thương | Lật được | 23 bẫy duy trì |
| DMG-4 | Lá "nếu có quái được gọi" kích được giữa Damage Step | Không kích được | 9 lá, như AH-19, BR-19 |
| DMG-19 | Quái đã thua trận nhưng chưa xuống Mộ vẫn giữ hiệu ứng duy trì | Tắt ngay | lá có hiệu ứng duy trì |
| NEG-14 | Quái bị vô hiệu mất phần ATK tự tăng, dù hiệu ứng đó tăng cả quái khác | Giữ lại | tối đa 62 lá |
| NEG-3 | Phép trang bị bị vô hiệu hiệu ứng thì xuống Mộ | Ở lại sân | phép trang bị |
| NEG-2 | Lá phép ngửa bị vô hiệu lượt kích hoạt thì mất cả phần chống phá | Vẫn được chống phá | phép ngửa có chống phá |
| NEG-4 | "Vô hiệu rồi phá" phá cả lá đã tự rời chỗ để trả phí | Không phá | 31 lá vô hiệu |
| CNT-2 | Dấu đặt được lên lá vừa bị úp trong cùng chuỗi | Không đặt | 20 lá đặt dấu |

## Chưa sửa, chưa lá thật nào dùng

- Hai bước gây sát thương hoặc rút cùng lúc cho hai bên: bên đứng trước thua thay vì hoà (WIN-2, WIN-7).
- "A và rút N" khi bộ bài vừa hụt: bỏ cả cụm, không thua (WIN-6 và TRG-22 nói ngược nhau).
- Lá có lượt kích hoạt bị vô hiệu vẫn tính là "rời sân" (NEG-2).
- Phép bỏ bài làm phí có thể tính chính nó là lá để bỏ (SS-6).

## Chưa soát

- Mã lõi: 10 trong 18 nhóm luật (a02, a05, a06, a08, a13 đến a18).
- Nguồn Konami: 176 trong 301 luật.
