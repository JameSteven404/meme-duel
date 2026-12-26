# Chặn thắng ngay lượt đầu bằng phép rút, đo ngày 27/12/2026

**Chưa đổi lá nào. Chủ dự án chọn cách sửa.** Bảng dưới là phép đo để chọn.

Có 26 phép rút 1 lá, tự bù chính nó, không tốn phí và không giới hạn số lần. Thêm 13 phép tương tự đã giới hạn mỗi tên một lần mỗi lượt. Một bộ gồm năm mảnh Phong Ấn và 35 phép kiểu này rút gần hết bộ bài ngay lượt đầu.

Mỗi ô là số ván thắng ngay lượt đầu trên 1.950 ván, gặp lần lượt 39 bộ mẫu, đối thủ đáp ngay khi được phép.

| Cách chặn | 3 bản mỗi phép | 35 phép khác tên | 16 bộ theo tộc, cao nhất |
| --- | --- | --- | --- |
| Như hiện nay | 98,6% | 89,3% | 1,9% |
| Mỗi tên một lần mỗi lượt | 0,1% | **89,3%** | 0,1% |
| Phải có quái cùng tộc ngửa mặt trên sân | 0% | 0% | 1,2% |
| Cả hai | 0% | 0% | 0,1% |

- **Đề xuất: cả hai.** Giới hạn theo tên một mình không đủ, vì người chơi chỉ cần ghép 35 tên khác nhau. Lá trung lập thì cần một quái ngửa mặt bất kỳ.
- Cách này đổi điều kiện của 26 lá, nên phải sửa chữ trên lá ở 11 ngôn ngữ và quay lại các băng luyện tập có dùng chúng.
- **Chưa đo:** ảnh hưởng tới 39 bộ mẫu khi đấu bình thường, và bộ gây sát thương trực tiếp (72% trong [C2](C2-SOAT-CHEO.md)) dưới từng cách chặn. Bộ đó cũng sống nhờ 27 phép rút trong nhóm này.
- Cách đi của máy cố định và đơn giản: gọi quái trước, rồi rút hết mức. Người giỏi có thể thắng nhiều hơn các số ở cột cuối.

Chạy lại, khoảng một phút: `python scripts/arena/draw_options.py`. Script chỉ ghi bản thử vào `target/draw-options`.

## NEG-3, phép trang bị bị vô hiệu hiệu ứng

Konami chưa có câu trả lời đúng trường hợp này, nên theo thứ tự nguồn của dự án thì lấy ocgcore. Trong [processor.cpp](https://github.com/edo9300/ygopro-core/blob/master/processor.cpp), sau khi mắt xích giải xong, phép trang bị vừa kích hoạt mà chưa gắn vào quái nào thì xuống Mộ theo luật. Lõi đang làm đúng như vậy, có phép thử `neg_3_an_equip_spell_whose_effect_is_negated_goes_to_the_grave`. Đã sửa câu trong đặc tả, trước đó ghi là ở lại sân.
