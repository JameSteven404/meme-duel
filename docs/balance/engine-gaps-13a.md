# Hiệu ứng mở rộng 01–16 · Lượt 13a

Danh sách dựa trên các bảng lá sau cân bằng, gồm các đợt bổ sung ở cuối mỗi bản. Cột Đã nạp tính cả định nghĩa của hai hệ tạm ẩn đã qua validator. Cột Hiện trong game tính các lá đã đưa vào kho chơi. Mã lá mở rộng 01 có tiền tố hệ để phân biệt các bảng trùng số.

| Mở rộng | Tổng | Đã nạp | Hiện trong game | Còn chờ |
|---|---:|---:|---:|---:|
| [01](../cards/expansion-01.md) | 127 | 73 | 58 | 54 |
| [02](../cards/expansion-02.md) | 31 | 10 | 10 | 21 |
| [03](../cards/expansion-03.md) | 39 | 15 | 14 | 24 |
| [04](../cards/expansion-04.md) | 40 | 9 | 9 | 31 |
| [05](../cards/expansion-05.md) | 14 | 6 | 5 | 8 |
| [06](../cards/expansion-06.md) | 27 | 15 | 14 | 12 |
| [07](../cards/expansion-07.md) | 80 | 48 | 48 | 32 |
| [08](../cards/expansion-08.md) | 35 | 9 | 9 | 26 |
| [09](../cards/expansion-09.md) | 37 | 13 | 13 | 24 |
| [10](../cards/expansion-10.md) | 31 | 14 | 14 | 17 |
| [11](../cards/expansion-11.md) | 36 | 19 | 19 | 17 |
| [12](../cards/expansion-12.md) | 41 | 9 | 9 | 32 |
| [13](../cards/expansion-13.md) | 37 | 6 | 6 | 31 |
| [14](../cards/expansion-14.md) | 35 | 4 | 4 | 31 |
| [15](../cards/expansion-15.md) | 35 | 8 | 8 | 27 |
| [16](../cards/expansion-16.md) | 35 | 14 | 0 | 21 |
| **Tổng** | **680** | **272** | **240** | **408** |

## Kiểm chứng

Mỗi lượt dùng seed `120001–122000`. Các lượt trong bảng đều có 2.000 ván kết thúc, đủ sáu kiểu triệu hồi theo bộ kiểm và không có ván lỗi hoặc kẹt.

| Commit kiểm | Ván kết thúc | Nước đi | Nhóm bộ bài | Ván dài nhất |
|---|---:|---:|---:|---:|
| `98f9967` | 2.000 | — | — | — |
| `cb53d2b` | 2.000 | 691.814 | 44 | 807 |
| `8823b65` | 2.000 | 735.146 | 46 | 857 |
| `a36adc9` | 2.000 | 747.215 | 51 | 872 |
| `9efa4e2` | 2.000 | 777.507 | 62 | 840 |
| `2163f9f` | 2.000 | 794.906 | 62 | 829 |

Lần khởi động trên `dbe3c4a` dừng ở bước dựng bộ Vĩ Thú. Lượt 13b xử lý cách nhận diện Vĩ Thú trong bộ Naruto tại `9efa4e2`. Lượt chạy lại nằm trong bảng.

Mỗi mốc commit qua `npm test`, `npm run typecheck` và `npx vite build --config vite.pages.config.ts`. Test nạp dữ liệu đối chiếu đủ 16 file JSON với kho chơi và bộ mẫu.

## Phạm vi triển khai

- 16 bộ mẫu cho các hệ đang hiện. Các hệ ít lá dùng nhóm bổ trợ đã có để đủ 40 lá.
- 18 lá Tổng Tài hoặc liên kết Tổng Tài và 14 lá ACN đã qua kiểm tra dữ liệu và test riêng cho hai hệ. Bộ chơi mặc định và bộ mẫu lọc các lá tạm ẩn.
- Nghi lễ ACN lấy Điểm theo thứ tự lá hợp lệ của bộ xử lý counter. Hai Điểm thay một sao và phần thay thế tối đa bằng nửa số sao của quái Nghi lễ.
- Khi mở lại Tổng Tài, hộp chọn vật tế của trang chơi cần hỗ trợ trường hợp có nhiều số lượng hợp lệ cùng lúc. Engine đã kiểm được cả hai vật tế thường và Tài Xế thay hai vật tế.

## Các lá còn chờ

### Mở rộng 01

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| brainrot:8 | Brr Brr Patapim | Thay đích đến khi bị phá, chỉ lần đầu mỗi lượt và bốc sau khi xáo thành công. |
| brainrot:9 | Boneca Ambalabu | Cần Phép Duy trì Brainrot hoạt động để có lá hợp lệ đặt từ bộ. |
| brainrot:10 | Frigo Camelo | Khóa đổi thế và tấn công đến hết lượt kế của đúng người chơi. |
| brainrot:13 | Cá Rô Cầm Dép Lào | Mở vùng nguyên liệu cho thủ tục Dung hợp tiếp xúc đến hết lượt. |
| brainrot:18 | Thuật Toán Đề Xuất | Cho chọn kết quả trước lần tung đúng một đồng xu, mỗi lượt một lần. |
| brainrot:19 | Brainrot Lây Lan | Quan hệ Bẫy–mục tiêu còn hiệu lực, trao tag và quyền dùng quái đối thủ làm nguyên liệu. |
| brainrot:E2 | Khúc Gỗ Múa Ba Lê | Thêm một đòn sau Damage Step nếu thắng tung xu, với giới hạn theo đòn. |
| brainrot:E4 | Hội Đồng Brainrot | Khóa cả hai loại Phép/Bẫy trong lượt và tìm theo phạm vi nguyên liệu. |
| meo:2 | Mèo Xoay Ú Ì Á | Hai bản có thể nối vòng loại bỏ và gọi lại bắt buộc ngay trong End Phase. Cần quyết định luật giới hạn vòng. |
| meo:7 | Mèo Trọc Bingus | Đổi đích nguyên liệu Synchro thành loại bỏ tạm trước khi gửi vào mộ. |
| meo:10 | Mèo Ngồi Lên Laptop | Nhận biết link kích hoạt có hành động bốc bài, kể cả khi hành động ở trong một nhánh. |
| meo:12 | Hoàng Thượng Ngủ Trưa | Miễn bị chọn khi phòng thủ và trả counter cho mục tiêu có thể chọn được từ mộ. |
| meo:14 | Pate Thưởng | Giữ trần Mạng cho từng mục tiêu, với ngoại lệ riêng Mèo Chín Mạng. |
| meo:16 | Cơn Điên 3 Giờ Sáng | Cho thêm riêng đòn tấn công quái và cấm tấn công trực tiếp trong lượt. |
| meo:17 | Bạc Hà Mèo | Điều kiện bị đối thủ phá cần biết nguồn của sự kiện phá hủy. |
| meo:18 | Gọi Sen | Token Con Sen là Tuner và có hạn chế triệu hồi Extra trong lượt này. |
| meo:20 | Sen Hầu Hạ | Token Con Sen là Tuner với tên và số lượng riêng trên sân. |
| meo:E1 | Hoàng Thượng | Cần Token Con Sen nhận diện được để có thể chọn và tế làm chi phí. |
| meo:E4 | Mèo To Đùng | Miễn ba hành động riêng của đối thủ, đồng thời vẫn chịu các tác động còn lại. |
| sinh-vien:5 | Trúng Tủ | Đào đúng 3 lá trên cùng, chọn từ các lá đã lật và xáo phần còn lại. |
| sinh-vien:7 | Bạn Cùng Phòng Cũng Chín Rồi | Làm rõ quái nào được bảo vệ nếu có từ hai quái Sinh Viên khác. |
| sinh-vien:9 | Thi Online Treo Thời Khoá Biểu | Lật ngửa lá đang thủ úp ở đúng cửa sổ bị tấn công và chỉ miễn phá đòn đó. |
| sinh-vien:14 | 24 Giờ Trước Khi Thi | Cần bốc tới đủ số lá, bỏ Battle Phase và không Triệu hồi Đặc biệt trong cả lượt. |
| sinh-vien:17 | Qua Môn | Đặt Tín chỉ chỉ khi link đang nhắm tới Nghi lễ thực sự bị vô hiệu. |
| sinh-vien:19 | Mã Đề Thách Đố | Khóa từ lần thêm bài thứ hai của đối thủ, ngoại lệ Draw Phase. |
| sinh-vien:20 | Kiểm Tra 15 Phút Đột Xuất | Đối thủ chọn giữa bỏ lá tay của họ và mất LP, sau đó đặt Tín chỉ. |
| tong-tai:2 | Thư Ký Riêng | Cho thêm lượt Triệu hồi hiến tế đúng tag khi Thư Ký còn trên sân, giữ riêng lượt Normal Summon gốc. |
| tong-tai:4 | Vệ Sĩ Áo Đen | Chuyển thẳng mục tiêu tấn công sang vệ sĩ trong cửa sổ tuyên bố đòn. |
| tong-tai:12 | Hợp Đồng Hôn Nhân Một Năm | Khoá quyền điều khiển theo Trang bị, xét sao cao nhất, phạt bồi thường và đếm đến Standby thứ hai. |
| tong-tai:13 | Thẻ Đen Không Hạn Mức | Triệu hồi Hiến tế qua hiệu ứng không trả vật tế và miễn đòn trực tiếp đúng quái. |
| tong-tai:16 | Thu Mua Công Ty | Cho tế quái đối thủ theo chi phí bằng ATK của nó, rồi triệu hồi Hiến tế trong chuỗi có giới hạn tấn công. |
| tong-tai:17 | Đừng Khinh Thiếu Niên Nghèo | Triệu hồi Hiến tế trong khi giải quyết Phép Nhanh ở lượt đối thủ. |
| tong-tai:20 | Hôn Ước Từ Nhỏ | Ghi lệnh cấm Triệu hồi đặc biệt cho cả lượt, kể cả khi đã triệu hồi trước đó. |
| tong-tai:E1 | Hội Đồng Quản Trị | Trao thêm một lượt Normal Summon riêng cho quái Tổng Tài khi Hội Đồng còn ngửa. |
| tong-tai:E2 | Bá Đạo Tổng Tài | Chặn kích hoạt hiệu ứng trong mọi vùng theo ATK, tính tại đúng thời điểm kích hoạt. |
| tong-tai:E4 | Trợ Lý Đặc Biệt | Bắt buộc hai quái nguyên liệu có Tộc khác nhau. |
| tong-tai:E5 | Truy Thê Hoả Táng Tràng | Trả quái đang mượn đúng từng ô rồi phá đúng những lá đã trả và đếm số phá. |
| N2 | Tin Nhắn Đã Thu Hồi | Úp lại sau khi đã trả lá về tay, với lựa chọn bỏ qua và đúng loại ô. |
| N3 | Tắt Bình Luận | Đếm riêng số lần đối thủ kích hoạt hiệu ứng quái và chặn từ lần thứ ba. |
| N4 | Hỏi Câu Nào Khó Câu Đó | Vô hiệu kéo dài đúng lúc quái nguồn còn ngửa, kể cả rời rồi trở lại sân. |
| N5 | Thắng Đời | Cấp hai đòn nếu có Thua Đời. Xác định cả bộ luật Pendulum và quái. |
| N6 | Thua Đời | Xác định quái đã phá Thua Đời và dùng ATK của quái đó. |
| N7 | Aura Farming | Chỉ rải Aura khi lá này chưa tấn công trong lượt. |
| N10 | Cơm Nước Gì Chưa Người Đẹp? | Đối thủ chọn nhánh và chọn quái họ đổi thế. |
| N13 | Ngươi Đã Chết Rồi | Hẹn phá đúng target nguyên trạng tới End Phase. |
| N14 | Nani?! | Phân biệt lần phá do đúng Phép Ngươi Đã Chết Rồi và quyền kích hoạt Bẫy từ tay. |
| N18 | Bay Màu | Chọn đúng 2 quái khác tên và khóa tấn công trong lượt. |
| N19 | 100 Người Đấu 1 Khỉ Đột | Token Đất theo tên với lệnh cấm đòn trực tiếp và cấm nguyên liệu Extra. |
| N20 | Một Con Khỉ Đột | Tấn công từng quái của đối thủ một lần. |
| N21 | Đi Bão | Cấp đòn trực tiếp có điều kiện và chọn đúng Quái Hội Anh Em để cấp. |
| LC1 | Mèo Brainrot Lai | Quái Fusion này có thể loại bỏ tạm cả Phép/Bẫy của đối thủ. |
| LC2 | Mèo Của Tổng Tài | Token Con Sen nhận diện được và yêu cầu nguyên liệu Hiến tế. |
| LC4 | Brainrot Bàn Phím | Trigger theo từng mặt xu và có giới hạn tổng 600 theo lượt. |
| LC5 | Sinh Viên Nuôi Mèo | Tuner có điều kiện theo hệ của quái Synchro và phải giữ luật đặt Tín chỉ. |

### Mở rộng 02

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| PN2 | Đỡ Đòn Đẩy Hướng | Đổi mục tiêu trên link đang mở và xác minh mục tiêu thay thế theo điều kiện gốc. |
| PN3 | Tam Giác Biết Tuốt | Hiện tay của đối thủ và để người kích hoạt chọn chính xác một lá Phép trên tay đó. |
| PN6 | Cấm Sủa Bậy | Khóa kích hoạt hiệu ứng quái từ tay của đối thủ bằng Bẫy Duy trì. |
| PN7 | Rơi Não | Chọn nhiều Phép khác tên, loại ngoại lệ giới hạn 1 bản và khóa đúng các tên đã thêm. |
| PN9 | Xoá Ký Ức | Bốc sau khi đã xáo thành công bài tay ngẫu nhiên của đối thủ. |
| PN10 | Cầm Chữ L Về | Theo dõi tổng sát thương chiến đấu theo mỗi bên, lượt và tạo token có thuộc tính. |
| PN11 | Vua Lì Đòn | Đánh dấu đã sống sót qua Damage Step, đặt ATK và cấp đòn trực tiếp riêng. |
| PN12 | Thì Ra Mày Chọn Cái Chết | Hạn dùng ATK tới hết Damage Step của đòn hiện tại. |
| PN14 | Thượng Phương Bảo Kiếm | Biết quái được trang bị vừa khai chiến với quái nào và phá đúng mục tiêu đó. |
| PN16 | Mở Cửa, FBI Đây! | Đếm lượt thêm thứ hai, loại bỏ úp lá trên tay và trả đúng lá vào End Phase. |
| PN17 | Chiến Tranh Meme | Khóa mọi cách Triệu hồi Đặc biệt của cả hai bên tới hết lượt. |
| PN18 | Ta Đã Tới | Khóa phản hồi bằng Bẫy chỉ trong các đòn của người điều khiển. |
| PN19 | Phản Dame | Chia sát thương chiến đấu và giữ trần 1000 theo lượt. |
| PN20 | Thức Tỉnh Đê | Vô hiệu riêng tác động giảm ATK lên quái đã chọn cho tới hết lượt. |
| PN21 | À Ra Thế | Chỉ người kích hoạt được thấy lá úp, gồm cả quái và Phép/Bẫy. |
| PN22 | Mày Đã Kích Hoạt Bài Bẫy Của Tao! | Kích hoạt từ trạng thái úp khi rời sân do đối thủ, qua nhiều đích và loại dịch chuyển. |
| PN23 | Bảo Vệ Chính Tả | Lọc theo số từ của tên lá tại thời điểm kích hoạt. |
| PN25 | Chống Rickroll | Miễn tác động theo đúng tên Rickroll và gửi Phép Duy trì đang kích hoạt làm chi phí. |
| PN26 | Ngươi Không Được Qua! | Chặn đòn đầu tự động và đếm End Phase thứ hai của đối thủ. |
| PN27 | Lợi Thế Địa Hình | Giảm ATK quái tấn công từ event bị nhắm, đến hết Damage Step đó. |
| PN28 | Lâu Đài Tình Ái | Thuộc Tổng Tài đang ẩn. Cần sự kiện Hiến tế và tự giải quyết theo ngưỡng Gạch. |

### Mở rộng 03

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| BR-22 | La Vaca Saturno Saturnita | Vế sấp chỉ được bốc khi quái từ mộ thực sự đã được xáo vào bộ. |
| BR-23 | Trulimero Trulicina | Cần sự kiện trở về sau loại bỏ tạm và counter Mạng có thể thay phá hủy. |
| BR-25 | Burbaloni Luliloli | Bảo vệ các quái Brainrot khác khỏi chọn làm mục tiêu tấn công mà vẫn để quái hệ khác bị chọn được. |
| CP2 | BọT bIểN cHế NhẠo | Xác định nguồn sát thương hiệu ứng và áp dụng vế gây sát thương ngược với trần 1000. |
| CP3 | Trí Tưởng Tượng | Tạo token theo sao, nửa ATK và nửa DEF của đúng mục tiêu đã chọn. |
| CP8 | Búng Tay | Chọn ngẫu nhiên số quái bằng nửa quân số riêng mỗi người. |
| CP9 | Cân Bằng Hoàn Hảo | So kích thước hai tay rồi yêu cầu người cụ thể bỏ số chênh lệch tối đa 2. |
| CP10 | Mày Làm Gì Trong Đầm Lầy Của Tao?! | Lọc quái được Triệu hồi Đặc biệt và khóa kích hoạt Phép Sân. |
| CP11 | Chằn Tinh Có Nhiều Lớp | Điều kiện giảm vật tế theo Phép Sân và lần bảo vệ thay bằng giảm ATK. |
| CP12 | Big Chungus | Tính hai nguyên liệu khi và chỉ khi quái Xyz được gọi thuộc Hội Anh Em. |
| CP13 | Feels Good Man | Cần nguồn người chơi trên event mất LP do hiệu ứng. |
| CP15 | Nhưng Đó Không Phải Việc Của Tôi | Chặn sát thương hai bên riêng cho mình và đếm tối đa 2 lần khi đối thủ tự mất LP. |
| CP17 | Mèo Cầu Vồng Bánh Quy | Tấn công trực tiếp dù đối thủ có quái và tự loại bỏ tạm sau sát thương. |
| CP20 | Phản Đối! | Kiểm tra số link và người đã kích hoạt link trên cùng. |
| RP1 | Cần Cù Thì Bù Siêng Năng | Đặt Tín chỉ lên ô hợp lệ, kiểm tra đã Triệu hồi thường ở lượt này. |
| RP2 | Bánh Mì Kẹp Phô Mai Lễ Hội VIP | Nhớ lá thực sự vừa bị gửi khỏi đỉnh bộ, chọn nhánh theo loại của lá đó. |
| RP3 | Ngồi Chờ Một Mình | Theo dõi số đòn tấn công của đối thủ qua End Phase. |
| RP4 | Bảnh Ơi | Đổi sao tạm và đánh giá sao đã đổi khi xét nguyên liệu Xyz. |
| RP5 | Cháo Gà Nguyên Lông | Nhớ quái vừa chọn và gửi từ tay để kiểm tra tag sau khi bốc. |
| RP6 | Bugatti Màu Gì? | Thuộc Tổng Tài đang ẩn. Lộ đúng một lá tay và cấp lượt Hiến tế thêm theo hệ. |
| RP7 | Ảnh Thẻ Đẹp Trai Nhất Đồn | Chặn tấn công theo so sánh ATK giữa cặp quái thực sự tham chiến. |
| RP8 | Giọng Trầm Bất Thường | Tạm đổi tên và áp dụng tên đã đổi cho luật tìm bài/nguyên liệu. |
| RP10 | Bán Cho Tôi Cây Bút Này | Thuộc Tổng Tài đang ẩn. Đối thủ chọn mode và có nhánh chuyển lá tay qua quyền sở hữu. |
| CQ1 | Concert quốc gia | Token chiếm ô cần được đánh dấu hạn chế Hiến tế/Link và khóa mọi Extra Summon trừ Xyz. |

### Mở rộng 04

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| DO1 | "Doraemon Ơi!" | Ba điều kiện cùng chia một giới hạn, gồm lúc một link đã chọn mục tiêu. |
| DO4 | "Của Mày Là Của Tao" | Chiếm quyền Phép và chuyển liên kết Trang bị, có ngoại lệ theo hiệu ứng đang cướp quái. |
| DO5 | Buổi Hoà Nhạc Của Chaien | Khóa riêng việc đổi thế quái của đối thủ tới hết lượt. |
| DO6 | Xeko Khoe Đồ Chơi Mới | Cần chính quái Chaien DO4 hoạt động để nhánh bảo vệ và gọi từ tay có thể dùng được. |
| DO7 | Cánh Cửa Thần Kỳ | Giới hạn quái được gọi từ Extra trong suốt lượt theo tag Doraemon. |
| DO8 | Chong Chóng Tre | Tấn công trực tiếp dù còn quái và giảm riêng sát thương trực tiếp của vật chủ. |
| DO11 | Đèn Pin Thu Nhỏ | Thay đổi số sao tạm và xét lại số sao ở vật tế, nguyên liệu và bộ lọc. |
| DO12 | Bánh Rán | Tăng giới hạn số lần dùng đúng hiệu ứng Lục Túi, có điều kiện còn được trang bị. |
| CP22 | Chân Lý Chỉ Có Một | Chỉ tiết lộ lá úp cho người kích hoạt, và phá nếu lá vừa xem là Bẫy. |
| CP23 | Thần Chết Học Sinh Tiểu Học | Đếm số quái bị phá sau khi triệu hồi, tối đa hai lần bốc trong lượt. |
| CP24 | Ảnh Phân Thân | Token mượn tạm hai thuộc tính của một quái đã chọn. |
| CP26 | Thuật Thuyết Giáo | Khóa đổi thế và tấn công qua hết lượt kế tiếp của đúng người. |
| CP27 | Điệu Nhảy Hợp Thể | Lọc tổ hợp Dung hợp theo đúng hai nguyên liệu cùng sao và khóa Extra trừ Fusion. |
| CP28 | Đậu Thần | Đưa chỉ số trở về gốc, gồm vô hiệu phần cộng đang còn hiệu lực. |
| CP29 | Kiếm Sĩ Lạc Đường | Chuyển quyền chọn mục tiêu hiện tại cho đối thủ. |
| CP30 | Mr. Bean Chép Bài | Hiện quái trên tay đối thủ và dùng danh sách số sao đúng từ lần xem đó. |
| CP31 | Banana! | Token có phép cộng ATK theo số đồng loại và hạn chế dùng làm nguyên liệu Link. |
| CP33 | Kẹo Đường Dalgona | Tuyên bố loại, lật lá thật trên đỉnh, phân nhánh rồi giữ đúng thứ tự bốc. |
| CP34 | "Tôi Có Thể Làm Cả Ngày" | Tính nửa hiệu LP giữa hai người và áp trần cho ATK. |
| CP35 | Avengers, Tập Kết! | Chọn tối đa hai quái khác tên trong nhánh không điều khiển quái. |
| CP36 | Cú Tát Của Người Dơi | Nhận diện hiệu ứng đang kích hoạt sẽ gây sát thương. |
| CP37 | Chúng Ta Sống Trong Một Xã Hội | Phân biệt nguồn phá do chiến đấu hoặc do đối thủ, loại hiệu ứng tự phá của mình. |
| CP38 | Ta Chọn Ngươi! | Theo dõi quái được chọn khi resolve và khóa chính quái vừa gọi tấn công. |
| CP40 | Lại Thất Bại Rồi! | Thay đích đến quái bị phá trong Damage Step bằng tay. |
| CP41 | Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước | Dùng ATK của lá vừa triệu hồi so với ATK của lá nguồn, và bảo đảm đổi được thế. |
| CP42 | "Nah, I'd Win" | Tính chênh lệch ATK của cặp quái đang chiến đấu, hẹn phạt ATK ở End Phase. |
| CP43 | Bành Trướng Lãnh Địa | Khóa kích hoạt hiệu ứng quái đối thủ ngay trong lượt đưa Phép Sân lên. |
| CP44 | Lùi Vào Bụi Cây | Lật một quái sang úp và mất hiệu ứng/trang bị theo đúng luật. |
| CP45 | Wubba Lubba Dub Dub | Đếm sát thương do người chơi nhận ở lượt trước. |
| CP46 | Gấu Mặc Vest | Thuộc Tổng Tài đang ẩn. Cần kiểm trạng thái có Phép Trang bị đang hiệu lực. |
| CP47 | Vài Tiếng Sau… | Chọn được loại counter và kết thúc đúng hiệu ứng có thời hạn của lá đã chọn. |

### Mở rộng 05

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| TN4 | Đám Tang Giả Để Nghỉ Làm Chơi GTA 6 | Hẹn hồi sinh đúng lá đã gửi từ sân và xử lý cả Pendulum Extra ngửa. |
| TN5 | What Was General Grant Doing On The Thermostat? | Lưu mục tiêu gắn với Bẫy Duy trì, miễn chọn cho cả hai bên và miễn phá khi nguồn còn sân. |
| TN8 | Remember November 2026 Is Coming | Giữ hai mục tiêu còn đúng lần di chuyển tới Standby Phase thứ hai. |
| TN9 | Hôn Mê Sau Bữa Tối Lễ Tạ Ơn | Khóa đòn của quái khác vào lượt kế tiếp của đối thủ dựa trên đòn đánh hiện tại. |
| TN11 | Được Rồi Đi Thôi | Quay lại Battle Phase với bộ lọc đòn tấn công riêng cho lần thêm. |
| TN12 | Một Ngày Trăm Họ, Một Đời Đôi Ta | Thuộc Tổng Tài đang ẩn. Liên kết hai lần di chuyển và xử lý khi một quái trong cặp bị phá. |
| TN14 | Khoe Profile Trong Một Bức Ảnh | Lộ một lá tay và tìm theo số sao của lá vừa lộ, loại nhóm Phong Ấn và lá giới hạn. |
| TN15 | Philomena Cunk Hỏi | Để đối thủ chọn nhánh trước khi hiệu ứng được giải quyết. |

### Mở rộng 06

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| PT7 | Cảnh Tượng Thực Tế Khi Đi Học | So sánh quân số hai bên để đặt một hoặc hai Tín chỉ. |
| PT8 | Tôi Bị Ngu, Đừng Bắt Tôi Làm Gì | Miễn việc bỏ bài theo nguồn hiệu ứng đối thủ, vẫn cho người chơi bỏ bài hợp lệ. |
| PT9 | Làm Ơn Đừng Làm Vậy | Nhận diện link sẽ phá từ hai lá, kể cả hành động nhánh và mục tiêu chọn lúc xử lý. |
| PT10 | Hiểu Rồi! Đừng Nói Nữa | Lưu tên đã tuyên bố và khóa chính xác tên đó khi Bẫy còn ngửa. |
| PT13 | Uống Miếng Nước Đi Rồi Sủa Tiếp | Nhận diện link sẽ gây sát thương và hạn ATK tới hết lượt kế của bạn. |
| PT14 | Đùa Tí, Làm Gì Căng | Chặn sát thương chiến đấu cho cả hai người tới hết lượt. |
| PT15 | Người Đẳng Cấp Không Chấp Kẻ Tầm Thường | Thuộc Tổng Tài đang ẩn. Miễn theo số sao và người điều khiển nguồn quái. |
| PT17 | Nước Ngoài Có Ma Cà Rồng, Việt Nam Có Ma Cà Mèo | Dùng số sát thương của sự kiện chiến đấu để tính hồi LP, cần làm tròn nửa. |
| PT22 | Tuổi Trẻ Vô Tư Năm Ấy… Giờ Vô Dụng | Trigger đúng lần ATK từ dương về 0, kể cả giảm bởi hiệu ứng khác. |
| PT24 | Im Lặng Không Phải Tôi Hiền Mà Là Bạn Chưa Đủ Tư Cách Để Làm Phiền Đến Tôi | Miễn bị chọn tấn công nếu có quái khác nhưng người đánh vẫn có các mục tiêu hợp lệ. |
| PT25 | Tôi Bị Xay Mê Vẻ Đẹp Của Em | Thuộc Tổng Tài đang ẩn. Khóa nhắm mục tiêu quái Tổng Tài riêng cho quái được trang bị. |
| PT26 | Sì Trét | Tính LP bằng 300 lần số Tín chỉ ở đúng sự kiện đã trả, gồm cả điểm dùng cho Nghi lễ. |

### Mở rộng 07

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| MX1 | Hí Anh Em | Theo dõi không vào Battle Phase chỉ trong lượt đã triệu hồi. |
| MX3 | Sợ Quá Sợ Quá, Phải Ban Nó Thôi | Phân biệt cửa sổ triệu hồi có thể vô hiệu với link hiệu ứng quái, xử lý cả nhóm triệu hồi. |
| MX5 | Mày Tới Số Rồi À!!! | Thay đích đến cho quái bị vật chủ của Phép Trang bị phá trong chiến đấu. |
| MX6 | Ném Dép | Tùy chọn chi Donate trong lúc giải quyết để loại bỏ đúng quái vừa giảm ATK. |
| MX12 | Donate Đi Anh Em | Mỗi mode có chi phí Donate khác nhau, cần chốt mode trước khi trả. |
| MX13 | Vui Vẻ Không Quạu Nha | Thay đổi nguồn và kết quả của lần nhận sát thương hiệu ứng đầu tiên trong lượt. |
| MX19 | Thà Để Mồ Hôi Rơi Trên Sách Còn Hơn Nước Mắt Rơi Trên Bài Thi | Mỗi mode có điều kiện riêng cho nhánh bốc, cần ngăn chọn nhánh không hợp lệ. |
| MX20 | Anh Em Bộ Tộc | Token chỉ hợp lệ cho đúng một nhóm Link. Cần chặn các cách dùng nguyên liệu khác. |
| CKG1 | Đưa Tiền Đây | Nhánh tăng gấp đôi cần quái Sangtraan Phán Xét Bạn có hiệu ứng xem lá úp. |
| CKG2 | Sangtraan Phán Xét Bạn | Xem đúng lá úp, sau đó phá đúng lá nếu là Phép. |
| CKG9 | Bé Ngoan Đích Thực — Không Bao Giờ Đòi Intro | Triệu hồi Xyz bằng hiệu ứng trong Battle Phase. |
| CKG10 | Tôi Nhận Ra Mình Dễ Bị Lợi Dụng… Bỗng Nhớ Ra Mình Vô Dụng | Dùng sai số sao và tính hai vật tư riêng cho người nhận CKG. |
| CKG11 | I Have Two Sides | Nguyên liệu linh hoạt giữa hai số sao cho Xyz. |
| CKG12 | Quá Vô Đạo Bất Lương, Dừng Lại Đi, Quá Khủng Khiếp | Chọn quái Xyz CKG rồi chọn nguyên liệu để trả chi phí trong cửa sổ triệu hồi. |
| CKG13 | Đâu, Thằng Nào Chọc Đàn Em Của Tao? | Đổi mục tiêu tấn công sang đúng quái vừa gọi. |
| CKG15 | Anh Long Ẩm Thực | Dời Phép đang giải quyết thành nguyên liệu của một Xyz khác. |
| CKG16 | Idol Giới Trẻ À | Nhận diện ATK cao nhất đúng thời điểm và giữ debuff tới hết lượt sau. |
| CKG18 | Bạn Có Thấy Sangtraan Đẹp Trai, Thân Thiện… | Giữ kín hai lựa chọn cho đến khi cả hai người trả lời. |
| CKG20 | Gà Nhà | Token làm Xyz theo luật riêng, kèm khóa các triệu hồi Extra khác. |
| CKG-E2 | CKG But Weezer | Đếm theo bốn tên khác nhau trên đúng bộ nguyên liệu của lá. |
| CKG-E3 | Sangtraan Đại Ca | So ATK hai quái và đặt đúng nửa ATK thực tế khi có modifier. |
| CKG-E5 | Chiến Thắng Bữa Tối Gà | Cấp đòn trực tiếp cho một lá trong khi cấm những lá khác tấn công. |
| PT28 | Thôi, Cho Bần Tăng Xin | Chuyển lá được tìm sang tay khác chủ và kiểm các ngoại lệ Phong Ấn. |
| PT29 | Nghe Nói Mà Vã Cả Mồ Hôi | Nhận diện và theo dõi đúng link sẽ gây sát thương, đến sau khi link đó xử lý. |
| NG8 | Thắng Ngọt Sybau | Nhận biết hành động tìm từ Bộ, kể cả trong nhánh, để chỉ vô hiệu đúng link. |
| NG10 | Cuộc Sống Is Not Cuộc Đời Anymore | Đổi đúng ATK/DEF gốc cùng lúc, giữ nguyên thứ tự các modifier đang có. |
| NG17 | Lần Cuối | Trì hoãn loại bỏ đúng quái vừa hồi sinh nếu vẫn còn cùng lần di chuyển. |
| NG19 | Không Làm Gì | Bỏ Battle Phase và áp dụng giới hạn trước khi bốc. |
| NG20 | Concert Ngọt | Chọn số quái khi giải quyết theo số token đang điều khiển. |
| NG-E4 | Ở Đài Truyền Hình | Khóa kích hoạt Bẫy của đối thủ tới hết lượt sau khi Dung hợp. |
| NG-E5 | Mười Năm Ngọt | Chặn chính lần Dung hợp nếu chưa đủ bốn Album khác tên. |
| PT31 | Ồ, Kể Tôi Nghe Thêm Đi | Đợi đúng link Phép đối thủ xử lý, sau đó để đối thủ chọn lá tay và đặt xuống đáy bộ. |

### Mở rộng 08

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| F1-2 | Box, Box | Nhớ quái vừa về tay và dùng số sao của nó để lọc quái kế tiếp. |
| F1-3 | Lốp Mềm | Phép Trang bị tự bị phá ở Standby Phase thứ hai kể từ khi gắn. |
| F1-5 | DRS | So quân số giữa hai bên và cấp số lần tấn công có điều kiện theo Phép Trang bị. |
| F1-6 | Safety Car | Giới hạn số đòn và cấm trực tiếp toàn sân cho đúng phần lượt còn lại. |
| F1-7 | We Are Checking | Tách link đang xử lý, lưu tới End Phase và xác thực vị trí lá nguồn. |
| F1-8 | Plan B | Sự kiện vô hiệu và tra đúng tên của nguồn bị vô hiệu trong bộ. |
| F1-9 | Ferrari Clown Pitwall | Phân biệt lần kích hoạt thứ hai và vòng End Phase kể từ lần đặt Bẫy. |
| F1-10 | Leave Me Alone, I Know What I'm Doing | Miễn Phép/Bẫy với ngoại lệ riêng chỉ cho Lốp và DRS. |
| F1-12 | Bỏ Đua Đi Du Thuyền | Chèn thay thế trước khi phá và chỉ hồi LP sau khi trả đúng quái. |
| F1-13 | GP2 Engine, GP2! | Chụp ATK gốc của quái tấn công và giữ giá trị đến hết Damage Step. |
| F1-15 | Smooth Operator | Tấn công trực tiếp có điều kiện kiểm thế của mọi quái đối thủ. |
| F1-19 | Is That Glock? | Kiểm LP của đối thủ và cấp riêng một lần tấn công trực tiếp. |
| F1-20 | Leclerc Khóc Rồi Đua Tiếp | Hẹn hồi sinh ở Standby Phase kế theo người chơi, không lấy lá đã đổi vùng. |
| F1-21 | Vòng Phân Hạng | Đánh dấu quái vừa tìm để giảm số vật tế khi Triệu hồi thường. |
| F1-22 | We Look Like A Bunch Of W*nkers | So chênh lệch LP theo chiều và bốc theo số lá đã xáo. |
| F1-23 | No Michael, No! That Was So Not Right! | Phân tích link nào thay ATK/DEF và xác nhận cửa sổ Damage Step. |
| F1-24 | Mazespin | Nhánh ngửa cần modifier hết hiệu lực đúng khi Damage Step đó kết thúc. |
| F1-25 | Multi 21 | Xếp hai mục tiêu theo ATK và áp các giới hạn đánh khác nhau. |
| F1-26 | Steiner Trượt Băng | Phân biệt đổi thế thủ công và đổi thế do hiệu ứng đối thủ. |
| F1-27 | Shoey | Theo dõi quái F1 đã phá quái trong chiến đấu ở đúng lượt. |
| F1-29 | Bono, My Tyres Are Gone | Đổi đích của Trang bị Lốp bị phá trước khi lá rời sân. |
| F1-30 | Blue Flags! | So ATK động của quái tấn công và quái F1 dẫn đầu. |
| F1-E1 | Xe Đua Công Thức 1 | Tăng số đòn lên ba chỉ khi đã trang bị đúng DRS. |
| F1-E2 | Pit Crew Hai Giây | Gọi lại đúng lá vừa trả và xử lý nếu đích thật là Extra Deck. |
| F1-E4 | Nhà Vô Địch Thế Giới | Miễn hiệu ứng riêng theo ATK hiện tại của quái nguồn đối thủ. |
| F1-E5 | Cờ Ca-rô Về Đích | So quân số, rồi khóa Bẫy trong đòn đánh của chính lá nguồn. |

### Mở rộng 09

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| VC3 | 1, 2, 3, Miku Miku Beam!!! | So ATK với quái Vocaloid mạnh nhất và chọn chi Nhịp để phá thêm. |
| VC6 | Xe Lu Song Sinh | Khóa tấn công theo tên Rin/Len qua cả những lần quái lên sân sau hiệu ứng. |
| VC7 | Luka Vác Cá Ngừ | Cho phép chọn thêm một quái từ mộ trong cùng thủ tục Pendulum. |
| VC9 | MEIKO Chị Cả | Triệu hồi thường không tế khi đạt quân số, còn lại dùng luật thông thường. |
| VC11 | Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật | Tìm theo phần tên Teto, gồm mọi lá liên quan chứ không chỉ tag hệ. |
| VC12 | Akita Neru Bấm Điện Thoại | Xem kín lá tay ngẫu nhiên và khóa Úp đúng lá đó. |
| VC14 | Mikudayo | Đổi thế thủ úp hàng loạt và xử lý Link không thể đổi thế. |
| VC15 | Miku Cầm Bình Xịt Muỗi | Giảm ATK đúng cả nhóm quái vừa được triệu hồi, rồi mới gây sát thương. |
| VC16 | World is Mine | Bảo vệ đúng quái có ATK cao nhất, xử lý bằng ATK khi đổi trong chain. |
| VC18 | Triple Baka | Đếm hiện diện ba nhóm tên riêng, ảnh hưởng cùng nhánh bốc/bỏ. |
| VC19 | Rolling Girl | Thay đích Pendulum trước khi đi Extra Deck và cho gọi từ vùng Pendulum. |
| VC20 | Mesmerizer | Tra quyền đổi mục tiêu đánh, gồm đòn đánh sang chính phe và nhánh cướp quyền. |
| VC22 | Bad Apple!! | Gán lại tên/loại/hiệu ứng tạm thời tới chính lượt kế tiếp của đối thủ. |
| VC-E2 | Song Ca Kagamine | Cho hai đòn và hồi sinh đúng một trong hai nguyên liệu đã dùng. |
| VC-E3 | Bộ Ba Ngốc Nghếch | Dung hợp tiếp xúc từ ô Pendulum lẫn sân, dùng hai đích nguyên liệu khác nhau. |
| VC-E4 | Magical Mirai: Cả Nhà Lên Sân Khấu | Lượt Pendulum thêm bị giới hạn theo mũi tên của đúng Link nguồn. |
| VC-E5 | Ngàn Cánh Hoa Miku | Nếu có Senbonzakura, chọn và phá một lá nữa sau khi phá Phép/Bẫy. |
| VC24 | Melt | Giảm ATK chính quái tấn công lá Miku và nhận đúng quái từ event tấn công. |
| VC25 | Love is War | Chọn số Nhịp trả tới bốn và dùng số đó cho nhánh buff/bốc. |
| VC26 | Matryoshka | Nhớ số sao và tên lá gửi, dùng lại chính lá vừa lấy ở nhánh GUMI. |
| VC27 | Meltdown | Khóa Pendulum trong lượt sau khi gửi Rin và phá quái. |
| VC28 | Ghost Rule | Kiểm tra mục tiêu Miku của link vừa bị vô hiệu để đặt Nhịp. |
| VC31 | Just Be Friends | Liên kết mật lần di chuyển của cặp mục tiêu và khóa đòn đánh riêng cặp đó. |
| VC32 | Servant of Evil | Can thiệp trước khi phá Rin, chuyển đúng Len thay thế. |

### Mở rộng 10

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| CW3 | Hachiware Ôm Đàn Hát | Trigger và chuyển đúng quái vừa kích hoạt Khóc, kể cả khi đòn nhắm đã kết thúc. |
| CW6 | Momonga Đòi Được Khen | Một luật Khóc chuẩn dùng cùng với hạn chế nguyên liệu Link riêng của lá. |
| CW8 | Kurimanju "Puhaa!" | Ghi đã kích hoạt lá mang tag đồ ngọt trong lượt hiện tại. |
| CW10 | Kani | Đếm hai điểm Link riêng khi quái Link đích thuộc Chiikawa. |
| CW11 | Áo Giáp Lao Động | Theo dõi việc đặt Cỏ ở bất kỳ nơi hợp lệ nào trong lượt. |
| CW12 | Kimera | Triệu hồi sang sân đối thủ với phạm vi cấm dùng làm vật tế, nguyên liệu và kiểm người gây phá. |
| CW13 | Nhổ Cỏ | Nhớ đúng lá đã gửi từ đỉnh Bộ để tính 1 hoặc 2 Cỏ. |
| CW14 | Kỳ Thi Thảo Phạt Cấp 5 | So ATK gốc của hai quái đã chiến đấu và cho chọn mode phần thưởng. |
| CW16 | Nanka Chiisakute Kawaii Yatsu | Chọn đúng hai quái khác tên khi sân trống và xử lý nếu bộ chỉ còn một. |
| CW17 | Ôm Nhau Đông Đủ | Chọn tối đa hai quái khác tên từ mộ và đồng thời đặt thế thủ. |
| CW18 | Mắt Rưng Rưng | Nhận diện link có thể phá đúng quái Chiikawa và trả Dũng Cảm sau khi vô hiệu. |
| CW-E1 | Đội Thảo Phạt Ba Người | Thêm một lần Khóc riêng theo mũi tên và theo dõi quái gây phá trong chiến đấu. |
| CW-E2 | Chiikawa Nổi Giận | Tính toàn bộ Dũng Cảm trên các nguyên liệu trước khi chúng rời sân. |
| CW-E4 | Rakko Hạng Nhất Bảng Thảo Phạt | Tấn công từng quái một lần và đối chiếu ATK quái bị phá. |
| CW-E5 | Hachiware Hóa Kimera | Dùng đúng quái Kimera từ phía đối thủ cho thủ tục Link. |
| CW22 | Pyaa! | Quyền chọn thay kết quả xúc xắc khi có quái Usagi. |
| CW25 | Tiệc Ngủ Pyjama | Chọn nhiều quái khác tên và khóa các Extra Summon ngoài Link Chiikawa. |

### Mở rộng 11

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| PJ3 | Shizuku Lạc Đường | Ghi đã tấn công hay chưa, hẹn trở về ở Standby Phase của chính người chơi rồi bốc. |
| PJ5 | Akito Và Thẻ Một Sao | Đổi số sao tính cho Synchro theo lựa chọn nguyên liệu. |
| PJ6 | Toya Mất Full Combo | Theo dõi đúng sự kiện Combo về 0 để mở trigger từ tay hoặc mộ. |
| PJ12 | Mafuyu Mắt Vô Hồn | Đếm các lần lẽ ra bị phá và cho gọi Synchro bỏ qua thủ tục với cờ hồi sinh chính xác. |
| PJ14 | Miku Sekai Sân Khấu | Chuyển đòn sang quái vừa gọi từ tay trong chính cửa sổ tấn công. |
| PJ17 | Miku Sekai Trống Rỗng | Trả hai phần chi phí ở mộ đúng vùng, không thể tự chọn hai lần chính lá nguồn. |
| PJ18 | Live! Cả Unit Lên Sân Khấu | Chọn unit, dùng tối đa một Virtual Singer từ bộ và khóa triệu hồi theo hai ràng buộc. |
| PJ20 | Gacha Lệch | Đào ba lá trên cùng và chia từng lá theo hệ, có nhánh không trúng quái. |
| PJ21 | Rớt Combo Ở Nốt Cuối | Sự kiện chuỗi đã giải quyết với số mắt xích riêng của đối thủ. |
| PJ22 | All Perfect! | Theo dõi lần rớt Combo trong lượt và tiền trả biến đổi để chọn số lá phá. |
| PJ23 | Chơi Ngón Cái Hay Ngón Trỏ? | Kiểm Combo cho riêng một mode và cho thêm đòn trong lượt. |
| PJ-E3 | Vivid BAD SQUAD: Vượt Qua RAD WEEKEND | Thêm đòn tấn công có điều kiện Full Combo đang duy trì. |
| PJ25 | Shiho Lạnh Lùng | Miễn việc đổi thế từ đối thủ và tăng ATK đúng quái Synchro dùng lá này. |
| PJ26 | Minori Không Bao Giờ Bỏ Cuộc | Cho lựa chọn thay phá bằng trả 3 Combo từ Phép Sân. |
| PJ28 | Kohane Buồn Ngủ | Biết lá nguồn có tấn công tới thời điểm End Phase hay không. |
| PJ30 | Ena Chụp Selfie | Lọc theo giới hạn số bản khi lấy Phép từ mộ. |
| PJ31 | Mizuki Giữ Bí Mật | Triệu hồi thường trực tiếp ở thế úp và kích hoạt khi được lật. |

### Mở rộng 12

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| DD4 | Tôi Chỉ Ra Ngoài Mua Xì Dầu 打酱油 | Sự kiện chuỗi đã giải quyết với danh sách người tham gia. |
| DD7 | Tôi Và Các Bạn Nhỏ Của Tôi Đều Kinh Ngạc 我和我的小伙伴都惊呆了 | Token Bạn Nhỏ phải bị chặn dùng cho mọi loại vật tế, cả thủ tục và chi phí. |
| DD8 | Tôi Đã Dùng Hết Sức Mạnh Hồng Hoang 洪荒之力 | Hẹn đổi thế chính lá này cuối lượt nếu còn cùng lần di chuyển. |
| DD9 | Tôi Khó Quá Rồi 我太难了 | Đổi đích của lá Pendulum bị phá, đặt vào đúng ô nếu còn trống. |
| DD10 | Cậu Có Áp Lực, Tôi Có Áp Lực 你有壓力，我有壓力 | Nhận diện link đối thủ nối ngay lên link của người điều khiển. |
| DD11 | Nhóm Chat Đấu Đồ 斗图群 | Sự kiện chuỗi giải quyết xong và biết chính xác bên có rep cuối. |
| DD12 | Thơm Thật! 真香 | Sao hiệu ứng Phép Thường trong mộ, gồm lựa chọn, mục tiêu, chi phí và giới hạn. |
| DD13 | Duang~ | Biết đây là rep cuối khi giải quyết và mở tùy chọn chọn Pendulum từ bộ. |
| DD14 | Giả Quân Bằng, Mẹ Cậu Gọi Về Ăn Cơm 贾君鹏，你妈妈喊你回家吃饭 | Hai người chọn riêng quái của mình, đúng nhóm Main Deck, rồi trả cùng bước. |
| DD15 | Tỏi Chim, Tỏi Chim 蒜鸟蒜鸟 | Giữ cặp quái đang đánh qua việc vô hiệu đòn đúng cửa sổ. |
| DD16 | Rất Mạn Diệu 很曼妙 | Đếm đúng một mục tiêu và úp lại từ quá trình dọn chain khi là rep cuối. |
| DD17 | No Zuo No Die 不作死就不会死 | Nhận diện link đã thực sự trả LP như một chi phí kích hoạt. |
| DD18 | Đi Làm Thì Cơ Bản, Tan Làm Thì Không Cơ Bản | Chọn hai lá khác tên nếu ở Main Phase 2, rồi bỏ một lá. |
| DD19 | Đặt Mục Tiêu Nhỏ Trước Đã, Ví Dụ Kiếm Một Trăm Triệu 先定一个小目标，比如先挣它一个亿 | Thuộc Tổng Tài đang ẩn. Hẹn bốc và đếm mức mất LP ở End Phase. |
| DD20 | Nội Quyển 内卷 | Mỗi bên chọn một lá riêng để xáo, và đặt Tín chỉ ngoài Draw Phase. |
| DD-E1 | Đấu Đồ Ba Trăm Hiệp | Biết rep cuối và gắn chính lá vừa vô hiệu thành nguyên liệu. |
| DD-E2 | Vua Đấu Đồ 斗图王 | Biết số mắt xích và bên rep cuối sau khi chuỗi xử lý xong. |
| DD-E4 | Gấu Trúc Kim Quán Trường | Thủ tục Link yêu cầu đồng thời hai tên cụ thể và một nguyên liệu thứ ba. |
| DD-E5 | Nhìn Gì? Nhìn Mày Thì Sao? 你瞅啥？瞅你咋地 | Mở Damage Step ngay trong Main Phase mà không khai báo Battle Phase. |
| CN1 | Đại Sư Huynh, Sư Phụ Bị Yêu Quái Bắt Đi Rồi! 大师兄，师父被妖怪抓走了 | Nhận diện nguồn đổi quyền, trả về hoặc loại bỏ là đối thủ. |
| CN2 | Bảy Mươi Hai Phép Biến Hoá | Tạm trao tag và quyền thay nguyên liệu có tên cho đúng thủ tục Contact. |
| CN3 | Yêu Quái, Ăn Một Gậy Của Lão Tôn! 妖怪，吃俺老孙一棒 | Lật ngửa quái đang phòng thủ nhưng giữ nó ở thế thủ, rồi xác định loại. |
| CN5 | Thần Thiếp Làm Không Được A! 臣妾做不到啊 | Sao riêng vế buộc bỏ, mill hoặc mất LP sang bên người kích hoạt. |
| CN6 | Dung Ma Ma Châm Kim | Liên kết mục tiêu của Bẫy Duy trì qua nhiều Standby Phase và theo dõi rời sân. |
| CN7 | Thà Ngồi Khóc Trong Xe Sang Còn Hơn Cười Sau Xe Đạp 宁愿坐在宝马车里哭 | Thuộc Tổng Tài đang ẩn. Mỗi mode có điều kiện riêng và khóa các đòn trực tiếp. |
| CN8 | Bing Chilling 冰淇淋 | Đóng băng thay đổi LP do hiệu ứng, giữ sát thương chiến đấu và chi phí. |
| DD21 | Người Làm Công 打工人 | Theo dõi người chơi không có đòn tấn công cả lượt, kể cả quái rời sân. |
| DD22 | Văn Học Versailles 凡尔赛文学 | Lộ chính xác một quái từ tay và đánh giá số sao của lá được lộ. |
| DD25 | Tuyệt Tuyệt Tử 绝绝子 | Kiểm tra rep cuối để quyết định phần miễn phá bởi chiến đấu. |
| DD26 | Phá Phòng Rồi 破防了 | Đặt DEF hiện tại chính xác về 0 qua các modifier đang sống, rồi đổi thế. |
| DD27 | Lùi! Lùi! Lùi! 退！退！退！ | Đếm số quái được gọi riêng với số lần gọi, bao gồm cả nhóm cùng lúc. |
| DD28 | Chết Xã Hội 社死 | Hiện lựa chọn trên tay đối thủ và giữ danh sách cấm theo tên qua lượt kế tiếp. |

### Mở rộng 13

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| JJ1 | Yare Yare Daze | Cần các lá Stand Union có hiệu ứng và cách gắn đầy đủ để có mục tiêu tìm. |
| JJ2 | Kono Dio Da! | Gọi Stand rồi trang bị chính quái vừa được gọi cho người dùng. |
| JJ3 | Oh? You're Approaching Me? | Trang bị Stand từ tay trong cửa sổ tấn công và giữ giảm ATK tới hết Damage Step. |
| JJ4 | NIGERUNDAYO! | Trả cả người dùng và Stand đã gắn về tay, cùng bước vô hiệu đòn. |
| JJ5 | Câu Tiếp Theo Của Ngươi Là… | Ghi bí danh loại đã tuyên bố cho đến lần kích hoạt kế tiếp hoặc hết hạn. |
| JJ6 | I, Giorno Giovanna, Have a Dream | Trang bị Stand từ mộ có liên kết với người dùng và mũi tên Link. |
| JJ8 | WRYYYYY | Xét người dùng đang mang Stand và phép miễn phá riêng theo nguồn đối thủ. |
| JJ9 | ORA ORA ORA | Stand Union, đòn chỉ đánh quái và giảm ATK chỉ ở đòn thứ hai. |
| JJ10 | MUDA MUDA MUDA | Stand Union, khóa kích hoạt trong Damage Step của đúng người dùng. |
| JJ11 | ZA HANDO! | Stand Union, trả lá, rồi cấm tấn công trực tiếp với đúng người dùng. |
| JJ12 | Killer Queen Đã Chạm Vào Lá Đó | Stand Union và đặt/phá toàn bộ theo counter Bom. |
| JJ13 | Arrivederci | Stand Union và đổi đích của quái bị người dùng phá trong chiến đấu. |
| JJ15 | Toki wo Tomare | Khóa cả Battle Phase, trần sát thương 4000, bỏ Battle Phase kế tiếp và giới hạn mỗi ván. |
| JJ16 | ROAD ROLLER DA! | Điều kiện người dùng mang Stand và chống vô hiệu nếu từng dùng Phép trong lượt. |
| JJ18 | Giorno's Theme | Biết cặp người dùng mang Stand và quái tấn công tới cuối Damage Step. |
| JJ21 | Roundabout | Nhớ Q4 đã kích hoạt bất kỳ lúc nào đã qua trong trận. |
| JJ22 | Is This a JoJo Reference? | So tên link đang kích hoạt với tên trong mộ phía đối thủ. |
| JJ23 | Daga Kotowaru | Nhận diện ba nhóm hiệu ứng và xác định người sẽ bị ảnh hưởng. |
| JJ-E1 | Mũi Tên Stand | Cần các lá Stand đầy đủ để tìm và điều kiện tấn công theo mũi tên. |
| JJ-E2 | Yare Yare… Star Platinum | Dùng Stand gắn làm nguyên liệu, cấp đòn thứ hai với mức ATK riêng. |
| JJ-E3 | ZA WARUDO | Thủ tục Stand gắn, kiểm người dùng ở ô mũi tên và bỏ Battle Phase đối thủ. |
| JJ-E4 | Killer Queen Daisan no Bakudan: Bites the Dust | Thủ tục Stand gắn, giữ lịch sử quái bị phá và mới lên sân trong lượt đối thủ. |
| JJ-E5 | Gold Experience Requiem | Cần ít nhất một Link JoJo cấp thấp đã vận hành để có thể gọi lá này, và phải giữ nguồn link bị vô hiệu khi trả về bộ. |
| JJ24 | My Name Is Yoshikage Kira | Theo dõi lượt trước không đánh và cho đặt Bom hai lần khi có Stand đúng tên. |
| JJ25 | Kars Đã Ngừng Suy Nghĩ | Chọn quái có ATK cao nhất và loại bỏ úp. |
| JJ26 | Ta Vừa Trải Qua Chuyện Gì… Không Thể Giải Thích Nổi | Nhận diện một link có thể chặn pha hoặc chặn quyền kích hoạt. |
| JJ27 | Dojyaaa~n | Thay thế trước phá, gọi quái cùng tên khỏi bộ rồi gắn Stand lại. |
| JJ29 | Ichiban Yori No.2 | So ATK động để không tự tạo vòng lặp tăng ATK và điều kiện bảo vệ. |
| JJ30 | Đây Là Mùi Vị Của Kẻ Nói Dối | Xem riêng các lá úp, rồi chọn chính xác trong nhóm Bẫy đã xem. |
| JJ31 | Mày Vừa Nói Gì Về Tóc Tao? | Bắt buộc tấn công nếu còn đòn hợp lệ và tăng ATK qua lượt kế. |
| JJ-E6 | Made in Heaven | Hạn chế đòn theo mũi tên, khóa triệu hồi Link cả lượt và theo dõi giới hạn mỗi ván. |

### Mở rộng 14

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| 5B1 | Bomman — Người Mìn | Đặt C4 theo số sẵn trên mục tiêu, cần quy tắc nổ tự động và lượt gỡ bom. |
| 5B2 | Kíp Nổ | Chọn đúng lá có C4 và cần hệ cài C4 chạy đủ cả luật nổ/gỡ. |
| 5B3 | Mìn Úp Đường | Đọc đòn đánh vào lá úp trước sát thương và áp giảm ATK lên đúng quái. |
| 5B4 | Một Viên AWP | Hai nhánh phụ thuộc C4 trên từng quái đối thủ và luật gỡ bom. |
| 5B5 | Rush B Không Dừng | Phân biệt Triệu hồi Lật với bị lật trong chiến đấu, miễn riêng Phép/Bẫy đối thủ. |
| 5B6 | Cắm Góc | Hiệu ứng phòng thủ khi chủ thể đang úp và đưa lá đối thủ về thế thủ úp. |
| 5B7 | Clutch 1 Đánh 5 | Hai nhánh theo quân số và chọn đúng lá có C4. |
| 5B10 | Cài Bom | Gỡ bom chung cho cả hai người, có một nhánh chống gỡ trong lượt. |
| 5B11 | Bom Đã Được Cài Đặt | Đặt C4 vào đúng lá đang có và tự phá theo End Phase thứ ba. |
| 5B12 | Flash Mù Mắt | Nhánh vô hiệu cần kiểm C4 trên đúng mục tiêu tấn công. |
| 5B13 | Bom Khói | Đưa quái về thế thủ úp và bảo vệ cả các quái vẫn đang úp. |
| 5B14 | Lựu Nổ Diện Rộng | Tách hai nhóm quái ngửa theo C4 và áp đúng mức giảm. |
| 5B15 | Studio 500Bros | Úp lại và theo dõi C4 còn trên lá tại thời điểm bị phá. |
| 5B16 | Vào Đội Hình! | Cần ít nhất một quái Fusion 500BRO có đầy đủ cơ chế C4, hoặc hiệu ứng riêng tương ứng. |
| 5B17 | Molotov Vào Chuồng Gà | Đếm chính xác Token đã bị phá và nhận đúng Token Gà Chiên. |
| 5B18 | Caster Đọc Trận | Giữ sự kiện tháo làm chi phí cho đúng mắt xích, gồm trường hợp người chơi phải chọn nguyên liệu. |
| 5B19 | Phân Tích Sau Trận | Tách vế hồi LP khỏi một link nhưng vẫn giải quyết vế sát thương gốc. |
| 5B20 | Giữ Site | Triệu hồi Đặc biệt úp từ tay và đổi thẳng mục tiêu hiện tại. |
| 5B21 | Showmatch 500Bros vs CKG | Hai người chọn quái rồi mở một Damage Step không gây sát thương, ngoài Battle Phase. |
| 5B22 | Tăng 2 Để Hôm Sau | Giữ lịch sử quái bị phá bởi chiến đấu và hẹn Úp từ mộ tới End Phase. |
| 5B-E1 | 500 Anh Em | C4 đại trà, cần quy tắc nổ tự động, gỡ và chọn theo ngưỡng 2 C4. |
| 5B-E2 | Người Mìn Phát Nổ | Nhớ C4 trước khi lá bị phá và tích lũy không quá 900 sát thương mỗi lượt. |
| 5B-E3 | Hai Caster Một Trận | Trả C4 phân bố trên các lá của đối thủ, sau đó vô hiệu link. |
| 5B-E4 | Ace Năm Mạng | Số đòn đánh quái thay đổi theo số mục tiêu còn mang C4. |
| 5B-E5 | Đại Chiến Hai Thế Giới | Fusion 2+ lá, đếm toàn bộ overlay đối thủ, và đặt C4 với đúng luật nổ/gỡ. |
| 5B23 | Tam Thái Tử | Token úp là ngoại lệ luật gốc. Thêm cấm tế và hẹn tự hủy qua lượt. |
| 5B24 | 35 Tuổi Nhưng Các Thái Tử Không Cho Nghỉ Hưu | Hẹn hồi sinh úp ở End Phase, giữ lần di chuyển và kiểm bạn đồng hành. |
| 5B26 | Phân Tích Demo | Xem kín và sắp lại ba lá đầu bộ đối thủ. |
| 5B27 | Bác Sĩ TheAnh96 Bắt Bệnh | Xem đúng lá úp, rẽ nhánh theo chủ và loại, đặt C4 hoặc lật theo lựa chọn. |
| 5B29 | 0/11/1 Rồi Comeback | Đặt đúng ATK gốc duy trì, còn nhánh Lật phụ thuộc hệ C4. |
| 5B-E6 | Tứ Đại Ác Nhân | Giữ giới hạn một lần mỗi ván cho từng mode riêng và có các nhánh C4. |

### Mở rộng 15

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| OP1 | Tôi Sẽ Trở Thành Vua Hải Tặc! | Tìm một thành viên có tên khác tất cả quái mình đang điều khiển. |
| OP3 | Nothing Happened | Đổi tên/tag CP29 động và thay một lần phá bằng giảm cả hai chỉ số. |
| OP5 | Usopp, Thuyền Trưởng Của 8000 Quân | Token được phép làm Xyz theo ngoại lệ riêng, không làm Link One Piece, và tự phá lúc bị nhắm. |
| OP6 | Chopper: Khen Tôi Cũng Chẳng Vui Đâu, Đồ Ngốc! | Sự kiện tăng ATK có nguồn hiệu ứng, kể cả tăng theo target và hiệu ứng duy trì đến từ nguồn khác. |
| OP8 | SUPER! | Giữ đúng tập quái thực sự đổi thế cho vế tăng ATK tiếp theo. |
| OP10 | Tôi Muốn Sống! | Theo dõi nguồn gửi xuống mộ là đối thủ và gọi vào ô đúng Link vừa triệu hồi. |
| OP12 | Buggy Sống Sót Trước Ba Đô Đốc | Làm rõ cửa sổ bắt buộc khi một hiệu ứng đang chọn mục tiêu, gồm nguồn của mình. |
| OP13 | Râu Đen Viết Luận | Điều kiện quái mang Trái Ác Quỷ của đối thủ và luật Trang bị Trái Ác Quỷ. |
| OP14 | The One Piece Is Real! | Đặt Truy nã lên đúng quái gây phá và cần bộ Phép Trái Ác Quỷ chạy đủ luật Sợ nước. |
| OP15 | Gomu Gomu no Mi | Luật Sợ nước, một Trái mỗi quái và kiểm Truy nã của quái đang chiến đấu. |
| OP16 | Ăn Trái Ác Quỷ Là Mất Khả Năng Bơi | Luật Sợ nước, giới hạn Trái và giữ vật chủ đã trang bị khi Phép rời sân. |
| OP17 | Sao Không Thả Nổi Mà Chill? | Tạm bỏ luật Sợ nước hoặc tìm Trái từ mộ theo tình trạng Trang bị hiện tại. |
| OP18 | God Usopp | Cần lá Usopp tương ứng hoàn chỉnh cho nhánh Truy nã. |
| OP19 | Galaxy Impact | Xuyên cả luật miễn bị phá bởi chiến đấu và xét Trái Ác Quỷ trên đối thủ. |
| OP22 | Going Merry Về Với Biển | Giữ Ký ức trước khi rời sân và chọn tối đa hai quái khác tên từ mộ. |
| OP23 | Oda Nghỉ Tuần | Khóa đồng thời hồi sinh từ mộ và kích hoạt hiệu ứng tại mộ qua lượt kế của đối thủ. |
| OP24 | Bệnh "Không Thể Vào Hòn Đảo Này" | Cần quái Usopp hoàn chỉnh để nhánh bốc có thể kích hoạt. |
| OP25 | Binks' Sake | Theo dõi lần bỏ đúng 4 Nhịp và nguồn bảo vệ Brook. |
| OP26 | Zoro Ngủ Trưa | Xác định sau Damage Step mà lá này đã phòng thủ, và kéo dài tới lượt sau của mình. |
| OP27 | Kizaru "Ôi, Đáng Sợ Quá~" | Lọc theo Truy nã và dùng số counter còn trên quái trước khi bị phá. |
| OP28 | Rượu Kết Nghĩa Ba Anh Em | Khóa Extra theo tag, và gọi Sabo bỏ qua thủ tục nhưng không được đánh dấu hồi sinh. |
| OP29 | Robin, SAY YOU WANT TO LIVE!!! | Cần Robin OP10 hoạt động để có đúng mục tiêu hồi sinh. |
| OP30 | Gear 5 Mắt Lồi | Cần Gear 5 hoạt động và một lệnh đặt ATK hiện tại chuẩn khi có modifier. |
| OP-E1 | Gear Second | Thêm đòn đánh riêng vào quái, không thêm đòn trực tiếp. |
| OP-E2 | Gear Fourth: Boundman | Thủ tục nâng cấp khi đủ Truy nã và chuyển toàn bộ Truy nã sang quái mới. |
| OP-E3 | Gear 5: Nika Cười Ha Ha Ha | Nâng cấp, chọn ATK trong khoảng và khóa kích hoạt tới hết Damage Step. |
| OP-E4 | Bow Down to Shanks | Cấm đòn theo ngưỡng sao, thêm hiệu ứng hẹn tặng Truy nã và một lần mỗi ván. |

### Mở rộng 16

| Mã | Lá | Cơ chế cần hoàn thiện |
|---|---|---|
| ACN4 | Đăng Art Lên Kênh Của Tao Xong Tự Ghi Là Tao | Theo dõi thời điểm đặt Điểm trên mục tiêu, cấm đúng các cách dùng quái mượn và trả nó ở End Phase. |
| ACN5 | Những Câu Chuyện Được Kể Bởi Chuột | Xem kín và sắp xếp ba lá thật trên đỉnh bộ đối thủ, với event vật liệu cho các kiểu triệu hồi khác. |
| ACN7 | Tôi Chơi Minecraft Trong Elden Ring | Lựa chọn thủ tục Triệu hồi thường thay vật tế bằng Điểm và hẹn hồi sinh đúng quái trong End Phase. |
| ACN12 | Video Mà Sẽ Lãng Phí Thời Gian Của Bạn | Triệu hồi Nghi lễ trực tiếp từ mộ và khóa người chơi vào Battle Phase trong cả lượt. |
| ACN13 | Hóng Drama #4 | Giới hạn số Drama đặt trong lượt và phân bố ba Điểm theo số lượng do người chơi chọn. |
| ACN14 | Định Luật Bảo Toàn Túi Tiền | Lưu bộ lắng nghe hết lượt sau khi Phép Nhanh rời sân, phân biệt mỗi lần trả LP với sát thương. |
| ACN15 | Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem | Xem lá úp riêng tư, rồi phân nhánh theo đúng lá vừa xem và loại của nó. |
| ACN16 | Những Khoảnh Khắc Cắt Hoàn Hảo | Dùng độ dài chuỗi tại lúc đối thủ nối link và bỏ đúng Điểm như chi phí. |
| ACN17 | Thế Là Quá Đủ Kiều Lương Tâm Cho Ngày Hôm Nay | Ghi số lần kích hoạt chính xác khi link được đặt và khóa kích hoạt cho một người đến hết lượt. |
| ACN18 | Tôi Lại Sai Rồi | Sự kiện vô hiệu và sự kiện phá có nguồn đối thủ, cùng phân biệt kích hoạt lá bị vô hiệu. |
| ACN20 | Hãy Dừng Những Cái Meme Xe Tesla Này Lại! | So tên của lá vừa kích hoạt với lịch sử kích hoạt cùng lượt, kể cả các lá đã rời sân. |
| ACN22 | Jensen Huang Thực Sự Có Con Card Khỏe Nhất Hành Tinh | Chọn giữa trả 500 LP và phá Trang bị ở từng Standby, kể cả khi thiếu LP. |
| ACN-E2 | Khoảnh Khắc Cắt Tóc Hoàn Hảo #15 | Ghi vị trí link ở cửa sổ phản hồi, giữ đúng nguồn được vô hiệu nếu còn ngửa. |
| ACN-E3 | Xếp Hạng Tất Cả Drama Năm 2025 | Xác định lá có nhiều Điểm nhất và xử lý lựa chọn ngang điểm, ghi lại đúng nguồn link trong nhánh tự chấm. |
| ACN-E4 | Định Luật Thứ Tư Của Newton Mà Tôi Không Giải Thích Được | Cần ghi cặp chiến đấu và phản một phần sát thương với cùng sự kiện, kể cả khi quái đã bị phá. |
| ACN23 | Tôi Đánh Giá Độ Ngu Ngốc Của Abcxyz Của Bạn #25 | Hạ đúng số Điểm trên một lá xuống tối đa 3, giữ lại Điểm thấp để kiểm vế giảm ATK. |
| ACN24 | Tôi Đánh Giá Sự Điềm Tĩnh Của Bạn #12 | Chặn sát thương chiến đấu của một người và hẹn hồi LP theo tổng số đòn của đối thủ ở End Phase. |
| ACN25 | Tôi Đánh Giá Abcxyz Của Bạn #Hai Mươi Hai (Phím Số Của Tôi Bị Liệt) | Tính 10 trừ Điểm hiện tại, chặn biên và đặt lại đúng số trên một lá. |
| ACN27 | Anti Fan Này Mất 3 Năm Để Hack Facebook Tôi | Ghi mọi đường đổi quyền điều khiển, giữ đích đúng chủ ban đầu, kể cả sau hồi trả. |
| ACN28 | Tôi Chơi Trốn Tìm Bằng Tranh Vẽ Với Mọi Hoạ Sĩ | Úp quái tại chỗ rồi hẹn hiệu ứng cho lần lật ngửa kế, kể cả khi bị đánh. |
| ACN29 | Tôi Chữa Đề Thi Toán THPT 2026 Và Nó Thật Hoang Dã | Tính số sao hiện tại của đúng mục tiêu và chi nhánh đặt Tín chỉ lên lá đối thủ. |
