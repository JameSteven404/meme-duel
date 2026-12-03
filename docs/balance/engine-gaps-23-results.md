# Kết quả task 23 · Đưa nốt các lá còn chờ vào game

Kiểm kê đối chiếu từng ID trong danh mục hiện với `CARD_DB` của bản game. **1.186/1.186 lá hiện có định nghĩa hợp lệ và được nạp.** Còn 0 lá hiện chờ hiệu ứng. Mỗi ID được đếm theo hệ chính trong danh mục.

## Kho đang hiện

| Hệ | Số lá hiện | Đã nạp | Còn chờ |
| --- | ---: | ---: | ---: |
| `500bro` | 27 | 27 | 0 |
| `ai-hoi` | 46 | 46 | 0 |
| `ai-tech` | 24 | 24 | 0 |
| `bong-da` | 23 | 23 | 0 |
| `brainrot` | 32 | 32 | 0 |
| `ca-khia` | 46 | 46 | 0 |
| `chiikawa` | 18 | 18 | 0 |
| `ckg` | 24 | 24 | 0 |
| `cs` | 24 | 24 | 0 |
| `dau-do` | 24 | 24 | 0 |
| `doraemon` | 10 | 10 | 0 |
| `f1` | 28 | 28 | 0 |
| `genshin` | 25 | 25 | 0 |
| `hallyu` | 22 | 22 | 0 |
| `hoi-ae` | 46 | 46 | 0 |
| `hoyo` | 25 | 25 | 0 |
| `jojo` | 27 | 27 | 0 |
| `khoi` | 51 | 51 | 0 |
| `lat-keo` | 38 | 38 | 0 |
| `lol` | 27 | 27 | 0 |
| `meo` | 36 | 36 | 0 |
| `mixi` | 29 | 29 | 0 |
| `murica` | 27 | 27 | 0 |
| `naruto` | 23 | 23 | 0 |
| `ngot` | 21 | 21 | 0 |
| `one-piece` | 30 | 30 | 0 |
| `phong-an` | 6 | 6 | 0 |
| `pokemon` | 25 | 25 | 0 |
| `reels` | 26 | 26 | 0 |
| `sekai` | 21 | 21 | 0 |
| `sinh-vien` | 31 | 31 | 0 |
| `streamer` | 21 | 21 | 0 |
| `toang` | 52 | 52 | 0 |
| `trung-lap` | 156 | 156 | 0 |
| `truyen-tranh` | 23 | 23 | 0 |
| `vocaloid` | 25 | 25 | 0 |
| `vtuber` | 22 | 22 | 0 |
| `wrapped` | 25 | 25 | 0 |
| **Tổng** | **1.186** | **1.186** | **0** |

## Hệ tạm ẩn

| Hệ | Lá thuộc phạm vi | Định nghĩa hợp lệ | Lá hiện trong game | Còn chờ viết hiệu ứng |
| --- | ---: | ---: | ---: | ---: |
| Tổng Tài | 31 | 31 | 0 | 0 |
| ACN | 29 | 29 | 0 | 0 |
| **Tổng** | **60** | **60** | **0** | **0** |

Chính sách ẩn trong `src/cards/hidden.ts` vẫn chi phối hai hệ. Bộ kiểm tra riêng xây ván với tập định nghĩa cô lập cho hai hệ. Các mã đã loại theo danh mục nằm ngoài các số trên.

## Các đợt đã kiểm và đưa lên main

| Đợt | Commit | Nội dung | Số định nghĩa được nạp trong đợt |
| ---: | --- | --- | ---: |
| 1 | `f61f5be` | C4 và trạng thái úp | 21 |
| 2 | `7e5b82d` | Level và Xyz | 19 |
| 3 | `2a2fef5` | Hiệu ứng bộ gốc và phản hồi Triệu hồi | 35 |
| 4 | `67fb73f` | Hẹn theo pha và Token | 19 |
| 5 | `f4d4430` | Giới hạn Triệu hồi và cùng Level | 13 |
| 6 | `8cd536e` | Sát thương và LP | 14 |
| 7 | `b704a9d` | Xem bài và chọn lá | 16 |
| 8 | `28bf75c` | Counter | 28 |
| 9 | `c446c48` | Luật tấn công và Replay | 24 |
| 10 | `bcddc86` | Thủ tục từ tay và Dung hợp tiếp xúc | 20 |
| 11 | `47979c6` | Vùng, quyền điều khiển và nguyên liệu | 17 |
| 12 | `363aed1` | Hiệu ứng khi chưa bị phá | 17 |
| 13 | `78aa669` | Thế thân và Damage Step | 13 |
| 14 | `18a8a6d` | Ghi nhận chuỗi, liên kết mục tiêu và nguyên liệu | 21 |
| 15 | `4ea67f0` | Lịch sử pha và LP | 19 |
| 16 | `6762d5d` | Luật kích hoạt và hoãn mắt xích | 19 |
| 17 | `a1899f3` | Stand và JoJo | 27 |
| 18 | `64828c3` | Truy Nã và Trái Ác Quỷ | 18 |
| 19 | `e8f6565` | Bài trên tay, khóa tên và hiệu ứng liên hệ | 26 |
| 20 | `852e811` | Tên, chỉ số và sao chép danh tính | 25 |
| 21 | `1fa7353` | Nhịp, F1 và thế thân | 20 |
| 22 | `4b2fd98` | Nguyên liệu và chiến đấu | 26 |
| 23 | `109746c` | Phản ứng trong chuỗi, 19 lá cuối của kho hiện | 19 |
| 24 | `70ee2d5` | Tổng Tài và ACN | 31 |

Hai lượt của task 13 đã xác minh ở `2163f9f` và `2a3c0e3`. Nhật ký kiểm kê ban đầu và biên nhận từng đợt ở [engine-gaps.md](engine-gaps.md).

## Xác minh ở đợt cuối

- `npm test` đạt **1.077 test**, bỏ qua 2 test opt-in trong lượt mặc định. `npm run typecheck` và `npx vite build --config vite.pages.config.ts` đạt.
- **2.000/2.000 ván bot công khai** hoàn tất với 836.854 nước, dài nhất 840 nước. Đủ 82 hồ sơ thử bộ. Không có ván lỗi hoặc kẹt.
- **200/200 ván thử riêng** cho hai hệ ẩn hoàn tất với 98.798 nước, dài nhất 724 nước. Có 386 lần Triệu hồi Nghi lễ trong lượt này. Không có ván lỗi hoặc kẹt.
- Những danh sách công khai giữ theo danh mục đóng băng. Kiểm kê trả về 0 mã thuộc hai hệ ẩn trong `CARD_DB`, 0 lá hiện thiếu định nghĩa và 0 lỗi cấu trúc bảng nguồn.

## Ghi chú cách xử lý luật

- Bót Biến Chế Nhạo nhại lại lượng sát thương thực nhận của mắt xích đối thủ, tối đa 1.000. Định nghĩa đã ghi riêng cách tính này. Thơm Thật chọn lại chế độ và mục tiêu rồi thực hiện phần hiệu ứng của Phép Thường trong mộ.
- Đối Đáp Sticker và Chép Kịp cho thêm một lá phù hợp từ tay sau khi xác nhận mắt xích mở quyền. Tôi Đã Hối Hận Khi Dùng Instagram thay thế việc phá huỷ trước, rồi xếp Lướt vào cửa sổ hiệu ứng kế tiếp.
- Mèo Brainrot Lai trả lá tạm loại về vùng hợp lệ. Lá Pendulum từng là Scale cần một Vùng Pendulum trống. Mua Mắt Đi dùng vùng xem bài riêng để bên điều khiển có thể xem danh tính quái úp qua ô thông tin.
- Các quyết định về lá tham chiếu đã bị loại, lựa chọn trong chuỗi và cửa sổ Damage Step được giữ ở từng đợt trong [nhật ký cơ chế](engine-gaps.md).
