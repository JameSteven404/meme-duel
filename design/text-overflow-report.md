# Báo cáo chữ dài trên lá

Sinh bởi `design/text-audit.html`: vẽ toàn bộ 1341 lá trong `docs/card-list-v1.md` + `docs/cards/expansion-*.md` (cùng nguồn với trang Kho bài) ở cỡ phóng to (300 px), sau khi phông đã tải và `fitCards()` co xong.

Quy tắc co (src/ui/card/render.ts):
- Tên, dòng [Tộc / Loại]: một dòng; ép ngang tới 0.55, chưa vừa mới giảm cỡ chữ. Không cắt chữ ở cỡ md/lg. Tên phải giảm dưới 80 % thì xuống 2 dòng (cỡ 62 %) cho đọc được trên điện thoại.
- Chữ hiệu ứng: bậc 1.83 → 1.66 → 1.5 → 1.38 → 1.28 mm → bậc chặt (dòng sát, chữ hẹp) → giảm tiếp dưới cỡ tối thiểu. Không bao giờ bị che.

## Tóm tắt

- Chữ bị che (phải là 0): **0**
- Hiệu ứng dưới cỡ tối thiểu 1.28 mm: **0**
- Hiệu ứng phải dùng bậc chặt: **0**
- Tên xuống 2 dòng ở md/lg (ép 0.55 vẫn phải giảm cỡ dưới 80 %): **13**
- Tên / dòng loại phải giảm cỡ 80–100 % (ép ngang 0.55 chưa đủ): **19**
- Tên / dòng loại ép ngang dưới 70 % (gần ngưỡng, chưa phải sửa): **54**

Tên meme dài được giữ nguyên (người dùng đã chốt); bảng này để theo dõi cỡ chữ, không phải danh sách bắt buộc rút gọn. Chữ hiệu ứng "dưới cỡ tối thiểu" / "bậc chặt" (nếu có) thì nên rút gọn.

## Chi tiết

| Lá | Mã | File | Phần | Ký tự | Tình trạng |
|---|---|---|---|---:|---|
| Những Thứ Hài Tới Mức Khiến Bạn Không Biết Phải Đặt Tiêu Đề Cho Video Là Gì | RL19 | cards/expansion-20.md | tên | 75 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Im Lặng Không Phải Tôi Hiền Mà Là Bạn Chưa Đủ Tư Cách Để Làm Phiền Đến Tôi | PT24 | cards/expansion-06.md | tên | 74 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Đặt Mục Tiêu Nhỏ Trước Đã, Ví Dụ Kiếm Một Trăm Triệu 先定一个小目标，比如先挣它一个亿 | DD19 | cards/expansion-12.md | tên | 69 | xuống 2 dòng, cỡ 62 %, ép ngang 90 % |
| Tôi Đánh Giá Abcxyz Của Bạn #Hai Mươi Hai (Phím Số Của Tôi Bị Liệt) | ACN25 | cards/expansion-16.md | tên | 67 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Video Hài Tới Mức Tôi Quá Sợ Để Công Khai Từ Năm Ngoái (Tôi Quên) | RL30 | cards/expansion-20.md | tên | 65 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Thà Để Mồ Hôi Rơi Trên Sách Còn Hơn Nước Mắt Rơi Trên Bài Thi | MX19 | cards/expansion-07.md | tên | 61 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Thà Ngồi Khóc Trong Xe Sang Còn Hơn Cười Sau Xe Đạp 宁愿坐在宝马车里哭 | CN7 | cards/expansion-12.md | tên | 61 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Làm Ơn ACN, Tôi Cần Nó. Hãy Ra Tiếp Phần Tôi Đánh Giá Abcxyz | ACN11 | cards/expansion-16.md | tên | 60 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 81 % |
| Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật | VC11 | cards/expansion-09.md | tên | 59 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 82 % |
| Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen) | RL25 | cards/expansion-20.md | tên | 59 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó | RL26 | cards/expansion-20.md | tên | 59 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Tôi Nhận Ra Mình Dễ Bị Lợi Dụng… Bỗng Nhớ Ra Mình Vô Dụng | CKG10 | cards/expansion-07.md | tên | 57 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 83 % |
| Đại Sư Huynh, Sư Phụ Bị Yêu Quái Bắt Đi Rồi! 大师兄，师父被妖怪抓走了 | CN1 | cards/expansion-12.md | tên | 57 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Định Luật Thứ Tư Của Newton Mà Tôi Không Giải Thích Được | ACN-E4 | cards/expansion-16.md | tên | 56 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 85 % |
| Tôi Là Ai? Tôi Đang Ở Đâu? Tôi Đang Làm Gì? 我是谁我在哪我要干什么 | DD3 | cards/expansion-12.md | tên | 55 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Xem Tiktok Việt Nam Vì Tôi Là Một Doomscroller Nổi Loạn | RL5 | cards/expansion-20.md | tên | 55 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 89 % |
| Cầu Thủ Ghi Bàn Ăn Mừng Kiểu Ronaldo… Nhưng Trượt Chân | BD20 | cards/expansion-21.md | tên | 54 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 84 % |
| Giáo Viên Bị Chỉ Trích Vì Chấm 0 Điểm Bài Thi Dùng AI | AT17 | cards/expansion-28.md | tên | 53 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 96 % |
| Tôi Và Các Bạn Nhỏ Của Tôi Đều Kinh Ngạc 我和我的小伙伴都惊呆了 | DD7 | cards/expansion-12.md | tên | 52 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Jensen Huang Thực Sự Có Con Card Khỏe Nhất Hành Tinh | ACN22 | cards/expansion-16.md | tên | 52 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 90 % |
| Những Ngôn Ngữ Instagram Dễ Hiểu Mà Không Cần Nói Ra | RL13 | cards/expansion-20.md | tên | 52 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 89 % |
| Ta Vừa Trải Qua Chuyện Gì… Không Thể Giải Thích Nổi | JJ26 | cards/expansion-13.md | tên | 51 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 95 % |
| Quá Vô Đạo Bất Lương, Dừng Lại Đi, Quá Khủng Khiếp | CKG12 | cards/expansion-07.md | tên | 50 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 96 % |
| Ngươi Có Nhớ Mình Đã Ăn Bao Nhiêu Ổ Bánh Mì Không? | JJ19 | cards/expansion-13.md | tên | 50 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 93 % |
| Tôi Chữa Đề Thi Toán THPT 2026 Và Nó Thật Hoang Dã | ACN29 | cards/expansion-16.md | tên | 50 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 96 % |
| Giả Quân Bằng, Mẹ Cậu Gọi Về Ăn Cơm 贾君鹏，你妈妈喊你回家吃饭 | DD14 | cards/expansion-12.md | tên | 49 | xuống 2 dòng, cỡ 62 %, ép ngang 100 % |
| Meme Này Sẽ Làm Bạn Thung Thung Thung Thung Sahur | RL3 | cards/expansion-20.md | tên | 49 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 92 % |
| Meme Tiktok Mà Bạn Sẽ Thấy Ở Lần Đầu Thai Thứ 911 | RL-E2 | cards/expansion-20.md | tên | 49 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 97 % |
| Meme Thất Nghiệp Dành Cho Những Người Thất Nghiệp | RL29 | cards/expansion-20.md | tên | 49 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 93 % |
| What Was General Grant Doing On The Thermostat? | TN5 | cards/expansion-05.md | tên | 47 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 100 % |
| Ghi Âm Thử Giọng Hát Của Mình Xong Đem Ra Nghe | PT12 | cards/expansion-06.md | tên | 46 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 100 % |
| Yêu Quái, Ăn Một Gậy Của Lão Tôn! 妖怪，吃俺老孙一棒 | CN3 | cards/expansion-12.md | tên | 43 | ép ngang 0.55 vẫn chưa vừa, phải giảm cỡ còn 90 % |
| Luật Nuôi Con Và Luật AI Đang Vượt Tầm Kiểm Soát | AT16 | cards/expansion-28.md | tên (gần ngưỡng) | 48 | ép ngang 55 % |
| Người Việt Và "Tác Phẩm" Phim Bằng AI Của Anh Ấy | AT18 | cards/expansion-28.md | tên (gần ngưỡng) | 48 | ép ngang 55 % |
| Nước Ngoài Có Ma Cà Rồng, Việt Nam Có Ma Cà Mèo | PT17 | cards/expansion-06.md | tên (gần ngưỡng) | 47 | ép ngang 55 % |
| Tôi Đánh Giá Độ Ngu Ngốc Của Abcxyz Của Bạn #25 | ACN23 | cards/expansion-16.md | tên (gần ngưỡng) | 47 | ép ngang 56 % |
| Tôi Không Thể Tin Vào Video Trên Reels Được Nữa | RL8 | cards/expansion-20.md | tên (gần ngưỡng) | 47 | ép ngang 57 % |
| Hạt Đậu Đỏ Hiền Lành Muốn Thống Trị Cả Thế Giới | TB16 | cards/expansion-26.md | tên (gần ngưỡng) | 47 | ép ngang 56 % |
| Storm Area 51: Họ Không Thể Cản Tất Cả Chúng Ta | US17 | cards/expansion-29.md | tên (gần ngưỡng) | 47 | ép ngang 57 % |
| Killer Queen Daisan no Bakudan: Bites the Dust | JJ-E4 | cards/expansion-13.md | tên (gần ngưỡng) | 46 | ép ngang 60 % |
| Chopper: Khen Tôi Cũng Chẳng Vui Đâu, Đồ Ngốc! | OP6 | cards/expansion-15.md | tên (gần ngưỡng) | 46 | ép ngang 58 % |
| Tôi Chơi Trốn Tìm Bằng Tranh Vẽ Với Mọi Hoạ Sĩ | ACN28 | cards/expansion-16.md | tên (gần ngưỡng) | 46 | ép ngang 59 % |
| Sơn Tùng Cũng Phải Xuống Đường Marketing Nhạc | TN10 | cards/expansion-05.md | tên (gần ngưỡng) | 45 | ép ngang 56 % |
| Thế Là Quá Đủ Kiều Lương Tâm Cho Ngày Hôm Nay | ACN17 | cards/expansion-16.md | tên (gần ngưỡng) | 45 | ép ngang 56 % |
| Những Reels Bị Tôi Lãng Quên Từ 2 Tháng Trước | RL9 | cards/expansion-20.md | tên (gần ngưỡng) | 45 | ép ngang 59 % |
| Những Video AI Này Đang Trở Nên Mất Kiểm Soát | AT6 | cards/expansion-28.md | tên (gần ngưỡng) | 45 | ép ngang 58 % |
| "Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi" | 6 | cards/expansion-01.md | tên (gần ngưỡng) | 44 | ép ngang 61 % |
| Bé Ngoan Đích Thực — Không Bao Giờ Đòi Intro | CKG9 | cards/expansion-07.md | tên (gần ngưỡng) | 44 | ép ngang 60 % |
| 35 Tuổi Nhưng Các Thái Tử Không Cho Nghỉ Hưu | 5B24 | cards/expansion-14.md | tên (gần ngưỡng) | 44 | ép ngang 59 % |
| Đăng Art Lên Kênh Của Tao Xong Tự Ghi Là Tao | ACN4 | cards/expansion-16.md | tên (gần ngưỡng) | 44 | ép ngang 60 % |
| Tôi Không Muốn Đánh Giá ACN Meme Của Bạn Nữa | ACN19 | cards/expansion-16.md | tên (gần ngưỡng) | 44 | ép ngang 56 % |
| Tôi Thua 50/50 Cho Diluc, Kẻ Thù Truyền Kiếp | GI19 | cards/expansion-18.md | tên (gần ngưỡng) | 44 | ép ngang 63 % |
| Kẻ Điên Nào Đã Làm Ra Những Game Tiktok Này? | RL18 | cards/expansion-20.md | tên (gần ngưỡng) | 44 | ép ngang 57 % |
| Bạn Có Thấy Sangtraan Đẹp Trai, Thân Thiện… | CKG18 | cards/expansion-07.md | tên (gần ngưỡng) | 43 | ép ngang 62 % |
| Đi Làm Thì Cơ Bản, Tan Làm Thì Không Cơ Bản | DD18 | cards/expansion-12.md | tên (gần ngưỡng) | 43 | ép ngang 62 % |
| Anti Fan Này Mất 3 Năm Để Hack Facebook Tôi | ACN27 | cards/expansion-16.md | tên (gần ngưỡng) | 43 | ép ngang 62 % |
| Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | BD3 | cards/expansion-21.md | tên (gần ngưỡng) | 43 | ép ngang 60 % |
| Là Một Mô Hình Ngôn Ngữ Lớn, Tôi Không Thể… | AT1 | cards/expansion-28.md | tên (gần ngưỡng) | 43 | ép ngang 60 % |
| Tôi Ghét Loại Rickroll Mới Này Trên TikTok | RL4 | cards/expansion-20.md | tên (gần ngưỡng) | 42 | ép ngang 66 % |
| "Nữ Nhân, Cô Đã Thu Hút Sự Chú Ý Của Tôi" | 5 | cards/expansion-01.md | tên (gần ngưỡng) | 41 | ép ngang 65 % |
| Mẹ Chồng "Cầm Năm Tỷ Rời Xa Con Trai Tôi" | 8 | cards/expansion-01.md | tên (gần ngưỡng) | 41 | ép ngang 64 % |
| Hãy Dừng Những Cái Meme Xe Tesla Này Lại! | ACN20 | cards/expansion-16.md | tên (gần ngưỡng) | 41 | ép ngang 63 % |
| Thỏ Bảy Màu Và Những Người Nghĩ Nó Là Bạn | TB11 | cards/expansion-26.md | tên (gần ngưỡng) | 41 | ép ngang 63 % |
| Robot Giả Lập Vợ Là Một "Con Ếch" Phát Nổ | AT8 | cards/expansion-28.md | tên (gần ngưỡng) | 41 | ép ngang 66 % |
| Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước | CP41 | cards/expansion-04.md | tên (gần ngưỡng) | 40 | ép ngang 63 % |
| Wonderlands×Showtime: Show Phải Tiếp Tục | PJ-E4 | cards/expansion-11.md | tên (gần ngưỡng) | 40 | ép ngang 64 % |
| Tôi Đã Dùng Hết Sức Mạnh Hồng Hoang 洪荒之力 | DD8 | cards/expansion-12.md | tên (gần ngưỡng) | 40 | ép ngang 58 % |
| 99% Anh Em Xem Video Này Đều Là Fan Cứng | ACN2 | cards/expansion-16.md | tên (gần ngưỡng) | 40 | ép ngang 63 % |
| Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem | ACN15 | cards/expansion-16.md | tên (gần ngưỡng) | 40 | ép ngang 65 % |
| Forgive Me Sasuke, Maybe Some Other Time | NR5 | cards/expansion-24.md | tên (gần ngưỡng) | 40 | ép ngang 65 % |
| Quản Gia "Lâu Rồi Thiếu Gia Không Cười" | 1 | cards/expansion-01.md | tên (gần ngưỡng) | 39 | ép ngang 68 % |
| Người Đẳng Cấp Không Chấp Kẻ Tầm Thường | PT15 | cards/expansion-06.md | tên (gần ngưỡng) | 39 | ép ngang 63 % |
| Tôi Đánh Giá Kiều Lương Tâm Của Bạn #32 | ACN9 | cards/expansion-16.md | tên (gần ngưỡng) | 39 | ép ngang 67 % |
| Con Trai Chủ Tịch Giả Làm Nhân Viên Mới | HL10 | cards/expansion-23.md | tên (gần ngưỡng) | 39 | ép ngang 68 % |
| Kiến Thức Kì Quái Này Đã Được Tiếp Thu | PT20 | cards/expansion-06.md | tên (gần ngưỡng) | 38 | ép ngang 69 % |
| Cậu Có Áp Lực, Tôi Có Áp Lực 你有壓力，我有壓力 | DD10 | cards/expansion-12.md | tên (gần ngưỡng) | 38 | ép ngang 55 % |
| Ăn Thịt Đường Tăng Trường Sinh Bất Lão | CN4 | cards/expansion-12.md | tên (gần ngưỡng) | 38 | ép ngang 69 % |
| Paimon Không Phải Lương Thực Khẩn Cấp! | GI2 | cards/expansion-18.md | tên (gần ngưỡng) | 38 | ép ngang 66 % |
| Những Thứ Mà Đến AI Cũng Không Thể Tạo | RL-E4 | cards/expansion-20.md | tên (gần ngưỡng) | 38 | ép ngang 66 % |
| Meme Mà Sẽ Khiến Bạn Trở Thành Boi Phố | RL24 | cards/expansion-20.md | tên (gần ngưỡng) | 38 | ép ngang 68 % |
| Vivid BAD SQUAD: Vượt Qua RAD WEEKEND | PJ-E3 | cards/expansion-11.md | tên (gần ngưỡng) | 37 | ép ngang 64 % |
| MORE MORE JUMP!: Thần Tượng Đứng Dậy | PJ-E2 | cards/expansion-11.md | tên (gần ngưỡng) | 36 | ép ngang 66 % |
| Những Khoảnh Khắc Cũ Nhưng Kim Cương | RL27 | cards/expansion-20.md | tên (gần ngưỡng) | 36 | ép ngang 67 % |
| AI Không Thể Thay Thế Những Meme Này | AT5 | cards/expansion-28.md | tên (gần ngưỡng) | 36 | ép ngang 69 % |
| Nhìn Gì? Nhìn Mày Thì Sao? 你瞅啥？瞅你咋地 | DD-E5 | cards/expansion-12.md | tên (gần ngưỡng) | 35 | ép ngang 60 % |
| Thần Thiếp Làm Không Được A! 臣妾做不到啊 | CN5 | cards/expansion-12.md | tên (gần ngưỡng) | 35 | ép ngang 61 % |
