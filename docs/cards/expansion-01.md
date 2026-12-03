# Meme Duel — Mở rộng 01 (4 hệ đã được duyệt 2026-12-01; chỉ số còn chờ cân bằng)


> **Cân bằng:** đã áp mọi đề xuất trong `docs/balance/scores-expansion.md` (commit ff5e61c) ngày 2026-12-01; không đề xuất nào bị từ chối.

Ngày: 2026-12-01 · Phiên: card-expansion · Tổng: **127 lá**
- **4 hệ mới** × 25 lá = 100 lá:
  - Brainrot (Dung hợp tiếp xúc)
  - Mèo Meme (Synchro + loại bỏ tạm)
  - Sinh Viên (Nghi lễ + counter Tín chỉ)
  - Tổng Tài (Triệu hồi Hiến tế)
- **27 lá** bổ sung cho 5 hệ cũ, kèm lá liên kết chéo.

**Cách đọc:** giống `docs/card-list-v1.md`, với các bổ sung sau:
- Các mã như `[S3]` trong cột "Meme gốc" trỏ tới danh sách nguồn ở cuối file.
- `[KĐ]` là meme kinh điển, ai cũng biết. Phiên này không tìm được bài báo cụ thể cho meme đó, nên cần kiểm lại trước khi phát hành.
- **Tag** chỉ ghi khi lá mang thêm tag ngoài tag của hệ, tức là lá liên kết chéo.
- Chỉ số chỉ là ước lượng: quái thường có ATK+DEF ≈ 450 × sao, quái có hiệu ứng thấp hơn. Cân bằng chi tiết là việc của phiên balance.
- Đã đối chiếu với `docs/cards/meme-registry.md`. Không dùng cụm nào đã khoá ("Nobody", "Seen", "Toang/Thôi xong", "Deadline"…). Không dùng meme nào đang giữ chỗ.

---

## 6. Hệ BRAINROT — Hỗn loạn, lai tạp (Dung hợp tiếp xúc)

**Lối chơi:** mỗi quái là một nửa con vật hoặc một nửa đồ vật. Hệ ghép chúng thành quái lai mà **không cần phép Dung hợp**: xáo nguyên liệu từ sân hoặc mộ vào lại bộ bài, rồi gọi quái Fusion. Hiệu ứng dựa vào **tung đồng xu**, nên được nhiều thì được rất nhiều, mất thì mất sạch. Cách chơi này khác Cà Khịa (Dung hợp đốt máu bằng phép).
**Thuộc tính:** Gió · **Tộc:** Sinh Vật AI
**Tag con:** `vat` (con vật), `do` (đồ vật). Lá có cả hai tag thay được cho nguyên liệu nào cũng được.
**Luật Dung hợp tiếp xúc (static của quái Fusion Brainrot):** 1 lần/lượt, có thể triệu hồi đặc biệt lá này từ Extra Deck bằng cách xáo các nguyên liệu ghi trên lá, lấy từ sân và/hoặc mộ của bạn, vào bộ bài. Cách này không dùng phép.
**Về tên lá:** tên gốc của các nhân vật Brainrot đang có tranh chấp nhãn hiệu và quyền tác giả (xem [S3], [S4]). Bản đầu dùng tên Việt hoá. Ngày 2026-12-01 người dùng mở lại: dự án phi lợi nhuận nên **dùng tên gốc**; ảnh do người dùng tự gắn. Tên Việt hoá cũ vẫn ghi trong `expansion-03.md` (mục "Bảng đổi tên").

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| 1 | Tralalero Tralala | Q `vat` | L4 1600/1000 | Khi được triệu hồi thường: tung 1 đồng xu. **Ngửa:** triệu hồi đặc biệt 1 quái Brainrot `do` từ 4 sao trở xuống từ bộ. **Sấp:** thêm 1 quái Brainrot từ bộ lên tay. | Tralalero Tralala [S1][S2] |
| 2 | Bombardiro Crocodilo | Q `vat` `do` | L7 2600/1800 | Khi được triệu hồi: tung 1 đồng xu. **Ngửa:** phá 2 lá đối thủ điều khiển. **Sấp:** phá 1 lá đối thủ điều khiển. | Bombardiro Crocodilo [S1][S2] |
| 3 | Tung Tung Tung Sahur | Q `do` | L4 1700/900 | Khi lá này tuyên bố tấn công: tung 3 đồng xu. Lá này +400 ATK cho mỗi mặt ngửa, tới hết Battle Phase. | Tung Tung Tung Sahur [S1][S3] |
| 4 | Ballerina Cappuccina | Q `do` | L3 1200/1400 | Nhanh (1 lần/lượt): khi đối thủ kích hoạt hiệu ứng chọn mục tiêu quái Brainrot, tung 1 đồng xu. **Ngửa:** vô hiệu hiệu ứng đó. | Ballerina Cappuccina [S1] |
| 5 | Cappuccino Assassino | Q `do` | L4 1700/800 | Khi lá này gây sát thương chiến đấu: đối thủ bỏ 1 lá ngẫu nhiên trên tay. | Cappuccino Assassino [S1] |
| 6 | Chimpanzini Bananini | Q `vat` `do` | L4 1400/1400 | Lá này mang cả tag `vat` lẫn `do`. Khi được xáo vào bộ làm nguyên liệu Dung hợp tiếp xúc: bốc 1 lá. | Chimpanzini Bananini [S1] |
| 7 | Lirilì Larilà | Q `vat` `do` | L5 1900/1600 | Nhanh (1 lần/lượt): chọn 1 quái trên sân; lượt này quái đó không thể tấn công ("dừng đồng hồ"). | Lirilì Larilà [S2] |
| 8 | Brr Brr Patapim | Q `vat` | L3 1000/1700 | Lần đầu mỗi lượt lá này bị phá: xáo lá này vào bộ thay vì gửi xuống mộ, rồi bốc 1 lá. | Brr Brr Patapim [S1] |
| 9 | Boneca Ambalabu | Q `vat` `do` | L2 800/500 | Khi được gửi xuống mộ: đặt ngửa 1 Phép Duy trì Brainrot từ bộ vào ô Phép/Bẫy của bạn. | Boneca Ambalabu [S1] |
| 10 | Frigo Camelo | Q `do` | L4 1300/1900 | Khi được triệu hồi: chọn 1 quái của đối thủ. Tới hết lượt kế tiếp của đối thủ, quái đó không thể tấn công hay đổi thế ("đông đá"). | Frigo Camelo [S2] |
| 11 | Trippi Troppi | Q `vat` · **Tag:** `meo` | L3 1100/1100 | Lá này cũng là quái Mèo. Khi được triệu hồi: thêm 1 quái Mèo Tuner hoặc 1 quái Brainrot `do` từ bộ lên tay. **Liên kết Brainrot × Mèo.** | Trippi Troppi (tôm đầu mèo) [S2] |
| 12 | Bánh Mì Tên Lửa | Q `do` | L4 1600/1200 | Khi được xáo vào bộ làm nguyên liệu Dung hợp tiếp xúc: gây 500 sát thương cho đối thủ. | Kiểu "brainrot Việt" do người dùng tự chế: đồ ăn Việt lai vũ khí *(lá sáng tác, không có meme gốc cụ thể)* |
| 13 | Cá Rô Cầm Dép Lào | Q `vat` | L1 300/200 | Loại bỏ lá này khỏi mộ (chi phí): lượt này, Dung hợp tiếp xúc được dùng thêm nguyên liệu từ tay. | Brainrot Việt tự chế *(lá sáng tác)* |
| 14 | Lò Đúc Brainrot AI | Phép Sân | — | 1 lần/lượt: tung 1 đồng xu. **Ngửa:** thêm 1 quái Brainrot từ bộ lên tay. **Sấp:** gửi 1 quái Brainrot từ bộ xuống mộ (vẫn có ích cho Dung hợp tiếp xúc). | Nhân vật Brainrot được tạo bằng AI [S1][S3] |
| 15 | Bảy Câu Prompt | Phép Thường | — | Trả 700 LP: Dung hợp tiếp xúc 1 quái Fusion Brainrot, dùng nguyên liệu từ tay, sân và mộ theo công thức của quái đó. Phải có ít nhất 1 nguyên liệu ở sân của bạn. Mỗi lượt chỉ kích hoạt 1 lá có tên này. Không tính vào lượt Dung hợp tiếp xúc theo thủ tục. | Tác giả Tung Tung Sahur làm nhân vật bằng 7 câu prompt trong 15 phút [S3] |
| 16 | Đọc Tên Ba Lần | Phép Thường | — | Chỉ dùng khi bạn điều khiển quái Brainrot. Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Tung 3 đồng xu. Mỗi mặt ngửa phá 1 lá đối thủ điều khiển, tối đa 2 lá. Mỗi mặt sấp: bạn mất 200 LP. Nếu cả 3 đều sấp, phá mọi quái Brainrot của bạn. | Trend gọi tên nhân vật lặp đi lặp lại [S1] |
| 17 | Tay Chụm Kiểu Ý | Bẫy Thường | — | Khi quái đối thủ tuyên bố tấn công: tung 1 đồng xu. **Ngửa:** vô hiệu đòn tấn công và kết thúc Battle Phase. **Sấp:** triệu hồi đặc biệt 1 quái Brainrot từ mộ. | Cử chỉ chụm tay "ma che vuoi?" gắn với meme Ý [KĐ] |
| 18 | Thuật Toán Đề Xuất | Phép Duy trì | — | 1 lần/lượt: khi bạn tung **đúng 1** đồng xu, bạn được chọn kết quả thay vì tung. Không áp dụng cho hiệu ứng tung nhiều đồng xu. | Video Brainrot lan nhờ thuật toán TikTok [S1] |
| 19 | Brainrot Lây Lan | Bẫy Duy trì | — | Chọn 1 quái mặt ngửa của đối thủ. Khi lá này còn trên sân, quái đó được coi là quái Brainrot `vat`, và bạn được dùng nó làm nguyên liệu Dung hợp tiếp xúc. Nguyên liệu này bị xáo vào bộ của chủ lá. | Gen Alpha "nhiễm" brainrot [S5][S6] |
| 20 | Gen Alpha Gào Thét | Bẫy Phản | — | Khi đối thủ kích hoạt hiệu ứng quái, xáo 1 quái Brainrot từ mộ của bạn vào bộ (chi phí): vô hiệu hiệu ứng đó. | Nỗi lo của phụ huynh về trend [S5][S6] |
| **E1** | Cá Mập Sấu Bom Giày | Fusion L6 | 2200/1800 | 1 `vat` + 1 `do`, cả hai lấy từ sân hoặc từ tay nếu cách Dung hợp cho phép. Khi được triệu hồi: tung 2 đồng xu. Mỗi mặt ngửa phá 1 quái của đối thủ. | Ghép Tralalero và Bombardiro |
| **E2** | Khúc Gỗ Múa Ba Lê | Fusion L5 | 2500/1800 | "Tung Tung Tung Sahur" + 1 quái Brainrot. Không bị phá bởi chiến đấu. 1 lần/lượt cho mỗi bản: sau khi tính sát thương của đòn tấn công do lá này thực hiện, tung 1 đồng xu. **Ngửa:** được tấn công thêm 1 lần. | Ghép Tung Tung và Ballerina |
| **E3** | Brainrot Hợp Thể | Fusion L8 | ?/2400 | 3 quái Brainrot khác tên, ít nhất 1 lá lấy từ sân hoặc từ tay nếu cách Dung hợp cho phép. ATK bằng 700 × số tên Brainrot khác nhau trong bộ bài của bạn, tối đa 3300. | Video "Brainrot tổng hợp" [S2] |
| **E4** | Hội Đồng Brainrot | Fusion L10 | 3500/3000 | 5 quái Brainrot. Mỗi Standby Phase của bạn: tung 1 đồng xu. **Ngửa:** lượt này đối thủ không thể kích hoạt Phép/Bẫy. **Sấp:** thêm 1 nguyên liệu bất kỳ từ bộ lên tay. | Danh sách 39 nhân vật [S2] |
| **E5** | Khỉ Chuối Siêu Cấp | Fusion L7 | 2200/2000 | 1 quái vừa `vat` vừa `do` + 1 quái Brainrot, cả hai lấy từ sân hoặc từ tay nếu cách Dung hợp cho phép. Khi được Dung hợp tiếp xúc: bốc 1 lá. | Chimpanzini Bananini [S1] |

---

## 7. Hệ MÈO MEME — "Hoàng Thượng" chín mạng (Synchro + loại bỏ tạm)

**Lối chơi:** quái Mèo biến mất khỏi sân ("chui vào hộp") rồi quay lại ở End Phase. Nhờ vậy chúng né hiệu ứng, kích hoạt lại hiệu ứng triệu hồi, và chơi bằng vùng loại bỏ thay vì mộ như Toang. Mèo có counter **Mạng**: bỏ 1 counter thay cho việc bị phá. Hệ có Token **Con Sen** để phục vụ, làm Tuner gọi Synchro.
**Thuộc tính:** Bóng tối · **Tộc:** Hoàng Thượng (cách người Việt gọi mèo; còn người nuôi mèo là "con sen")
**Loại bỏ tạm:** lá bị loại bỏ quay lại sân ở End Phase của lượt đó, cùng thế, và được tính là vừa được triệu hồi đặc biệt.
**Token Con Sen:** Tuner, L1 0/0, Đất, tộc Con Sen, không thể tấn công.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| 1 | Mèo "Hả?" | Tuner | L2 600/400 | Nhanh (1 lần/lượt): khi đối thủ kích hoạt hiệu ứng chọn mục tiêu lá này, loại bỏ tạm lá này (hiệu ứng mất mục tiêu), rồi triệu hồi đặc biệt 1 quái Mèo từ 4 sao trở xuống từ tay. | Huh Cat [S7] |
| 2 | Mèo Xoay Ú Ì Á | Tuner | L1 300/300 | Khi được triệu hồi: loại bỏ tạm 1 quái Mèo ngửa khác của bạn. | OIIA cat / "Oo ee a e a" [S8] |
| 3 | Mèo Xoay Vòng Vòng | Q | L4 1500/1200 | Mỗi Standby Phase của bạn: đổi thế lá này. Khi lá này đổi thế: đối thủ mất 300 LP. | Maxwell the Cat [S9] |
| 4 | Mèo Bị Quát | Q · **Tag:** `ca-khia` | L4 1600/1300 | Khi lá này bị chọn làm mục tiêu tấn công: gây 500 sát thương cho đối thủ. Lá này cũng là quái Cà Khịa, nên dùng được làm nguyên liệu Dung hợp Cà Khịa. **Liên kết Mèo × Cà Khịa.** | "Woman yelling at a cat" (chỉ lấy con mèo, vẽ lại) [S10] |
| 5 | Mèo Lịch Sự | Q | L3 1000/1500 | Lật: thêm 1 quái Mèo từ bộ lên tay. | Polite Cat [S11] |
| 6 | Mèo Chuối Khóc | Tuner | L2 600/800 | Khi bị phá: đặt 1 counter Mạng lên 1 quái Mèo của bạn. | Banana cat [S12] |
| 7 | Mèo Trọc Bingus | Q | L4 1400/1400 | Nếu lá này được dùng làm nguyên liệu Synchro: loại bỏ tạm lá này thay vì gửi xuống mộ. | Bingus [S13] |
| 8 | Mèo Đẩy Ly Khỏi Bàn | Q | L4 1500/1000 | 1 lần/lượt, loại bỏ tạm lá này (chi phí): gửi 1 lá Phép/Bẫy ngửa trên sân xuống mộ. | Mèo gạt đồ khỏi bàn [KĐ] |
| 9 | Mèo Chất Lỏng | Q | L3 900/1600 | Nếu bạn không có lá nào trong vùng Phép/Bẫy: triệu hồi đặc biệt lá này từ tay. | "Mèo là chất lỏng" (mèo nhét vừa mọi vật chứa) [KĐ] |
| 10 | Mèo Ngồi Lên Laptop | Q | L2 700/700 | Nhanh: khi đối thủ kích hoạt lá hoặc hiệu ứng bốc bài, gửi lá này từ tay hoặc sân xuống mộ; vô hiệu việc bốc đó. Bộ bài chỉ được có tối đa 2 bản lá này. | Mèo nằm lên bàn phím khi chủ làm việc [KĐ] |
| 11 | Mèo Lắc Đầu Theo Nhạc | Q | L4 1500/1500 | Quái Mèo bạn điều khiển được +200 ATK cho mỗi quái Mèo khác tên trên sân của bạn. | Vibing Cat [S11] |
| 12 | Hoàng Thượng Ngủ Trưa | Q | L5 1600/1800 | Khi lá này ở thế thủ, đối thủ không thể chọn nó làm mục tiêu tấn công. 1 lần/lượt, bỏ 1 counter Mạng trên sân của bạn (chi phí): thêm 1 quái Mèo từ mộ lên tay. | Mèo ngủ 16 tiếng/ngày [KĐ] |
| 13 | Gọi Mãi Không Thèm Quay Lại | Q · **Tag:** `ai-hoi` | L3 1000/1000 | Nhanh (1 lần/lượt): khi đối thủ kích hoạt hiệu ứng chọn mục tiêu lá bạn điều khiển, vô hiệu hiệu ứng đó, rồi loại bỏ tạm lá này. **Liên kết Mèo × Ai Hỏi.** | Mèo không thèm đáp khi bị gọi tên [KĐ] |
| 14 | Pate Thưởng | Phép Duy trì | — | Khi kích hoạt: đặt 1 counter Mạng lên 1 quái Mèo của bạn. 1 lần/lượt: đặt thêm 1 counter Mạng lên 1 quái Mèo của bạn. Mỗi quái Mèo giữ tối đa 1 counter Mạng (trừ "Mèo Chín Mạng"). | Thưởng pate cho mèo [KĐ] |
| 15 | Hộp Các-tông | Phép Nhanh | — | Loại bỏ tạm 1 quái Mèo của bạn. | Mèo mê hộp giấy [KĐ] |
| 16 | Cơn Điên 3 Giờ Sáng | Phép Thường | — | Lượt này, mọi quái Mèo được tấn công quái 2 lần, nhưng không được tấn công trực tiếp. | "Zoomies" ban đêm [KĐ] |
| 17 | Bạc Hà Mèo | Phép Trang bị | — | Chỉ trang bị cho quái Mèo. Quái được trang bị +500 ATK. Khi lá này bị đối thủ phá: thêm 1 quái Mèo Tuner từ bộ lên tay. | Catnip [KĐ] |
| 18 | Gọi Sen | Phép Thường | — | Triệu hồi 2 Token Con Sen. Lượt này bạn chỉ có thể triệu hồi đặc biệt từ Extra Deck quái Synchro. | "Con sen" (người nuôi mèo) [KĐ] |
| 19 | Mèo Nhìn Chằm Chằm | Bẫy Thường | — | Khi đối thủ triệu hồi 1 quái: loại bỏ quái đó tới Standby Phase kế tiếp của đối thủ. | Mèo nhìn vô hồn vào khoảng không [KĐ] |
| 20 | Sen Hầu Hạ | Bẫy Duy trì | — | Mỗi End Phase của bạn: triệu hồi 1 Token Con Sen. Bạn không thể điều khiển quá 2 Token Con Sen. | "Con sen" [KĐ] |
| **E1** | Hoàng Thượng | Synchro L6 | 2200/1800 | 1 Tuner + 1+ quái Mèo. 1 lần/lượt, tế 1 Token Con Sen (chi phí): phá 1 quái trên sân. | "Hoàng thượng" [KĐ] |
| **E2** | Mèo Chín Mạng | Synchro L8 | 2800/2400 | 1 Tuner + 1+ quái không phải Tuner. Khi được triệu hồi Synchro: đặt 9 counter Mạng lên lá này. 1 lần/lượt: nếu lá này sắp bị phá, bỏ 1 counter Mạng trên lá này thay thế. | Thành ngữ |
| **E3** | Mèo Xoay Vô Cực | Synchro L5 | 1800/1400 | 1 Tuner + 1+ quái Mèo. Khởi động (1 lần/lượt, chỉ trong lượt của bạn): loại bỏ tạm lá này và 1 quái đối thủ điều khiển. Quái của đối thủ quay lại ở End Phase theo quy tắc loại bỏ tạm. | OIIA cat remix [S8] |
| **E4** | Mèo To Đùng | Synchro L7 | 2800/2500 | 1 Tuner + 2+ quái Mèo. Không thể bị đổi thế, trả về tay hay đổi quyền điều khiển bởi hiệu ứng của đối thủ. | "Absolute unit" [KĐ] |
| **E5** | Mèo Đen Về Nhà | Synchro L4 | 1500/1000 | 1 Tuner + 1 quái. Khi được triệu hồi Synchro: triệu hồi ngay mọi quái Mèo của bạn đang bị loại bỏ tạm, thay vì chờ tới End Phase. | Mèo đi hoang về nhà [KĐ] |

---

## 8. Hệ SINH VIÊN — Tích tín chỉ, bảo vệ đồ án (Nghi lễ + counter)

**Lối chơi:** đánh chậm, phòng thủ. Mỗi lượt hệ gom counter **Tín chỉ**. Tín chỉ dùng **thay cho vật tế** khi gọi quái Nghi lễ, mỗi Tín chỉ tính là 1 sao, hoặc để "học lại" (lấy bài từ mộ). Cuối ván, hệ gọi quái Nghi lễ "Thủ Khoa" gần như không cần mất quái. Cách chơi này khác Toang, vì Toang chơi bằng mộ và tự phá quái.
**Thuộc tính:** Ánh sáng (đèn học thâu đêm) · **Tộc:** Sinh Viên
**Counter Tín chỉ:** đặt lên "Giảng Đường" hoặc lên lá Sinh Viên ngửa. Khi đếm, cộng hết Tín chỉ trên sân của bạn.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| 1 | Tân Sinh Viên | Q | L2 600/400 | Khi được triệu hồi thường: thêm 1 "Giảng Đường" từ bộ lên tay. | Năm nhất ngơ ngác [KĐ] |
| 2 | Sinh Viên Cày Đêm | Q | L4 1500/1000 | Ở End Phase của bạn: đặt 1 Tín chỉ. | Thức trắng trước kỳ thi [KĐ] |
| 3 | Học Đến Khi Tan Đá | Q | L3 1000/1200 | Khi được triệu hồi: đặt 2 Tín chỉ. Lượt này lá này không thể tấn công. | Trend "học đến khi tan đá" [S14] |
| 4 | Đi Học Hộ | Q | L1 0/0 | Khi bị tế để gọi quái Nghi lễ Sinh Viên, lá này được tính là 4 sao. | Nhờ bạn đi học hộ [KĐ] *(tránh "Điểm danh", đang giữ chỗ)* |
| 5 | Trúng Tủ | Q | L4 1600/800 | Khi được triệu hồi: xem 3 lá trên cùng bộ. Thêm 1 lá Sinh Viên trong số đó lên tay, xáo phần còn lại vào bộ. | "Ôn tủ, trúng tủ" [KĐ] |
| 6 | Học Lệch Tủ | Q | L3 1200/1000 | Khi bị phá: thêm 1 Phép Nghi lễ Sinh Viên từ bộ lên tay. | "Lệch tủ" [KĐ] |
| 7 | Bạn Cùng Phòng Cũng Chín Rồi | Q · **Tag:** `toang` | L4 1400/1400 | Nếu bạn điều khiển 1 quái Sinh Viên khác, cả hai không bị phá bởi chiến đấu. Lá này cũng là quái Toang. **Liên kết Sinh Viên × Toang.** | "Me and bro during exams knowing we are both cooked" [S15] |
| 8 | Học Nhóm Toàn Buôn Chuyện | Q · **Tag:** `hoi-ae` | L3 1100/1100 | Khi được triệu hồi: triệu hồi đặc biệt 1 quái Sinh Viên hoặc Hội AE 3 sao từ tay. **Liên kết Sinh Viên × Hội AE** (cùng gọi được Xyz hạng 3). | Học nhóm thành tụ tập [KĐ] |
| 9 | Thi Online Treo Thời Khoá Biểu | Q | L2 500/1500 | Khi lá này bị tấn công lúc đang úp: lật lá này lên và đặt 1 Tín chỉ. Lá này không bị phá bởi lần chiến đấu đó. | Nam sinh treo thời khoá biểu trước nhà khi thi online [S16] |
| 10 | Giảng Đường | Phép Sân | — | 1 lần/lượt: khi bạn triệu hồi quái Sinh Viên, đặt 1 Tín chỉ lên lá này. Khi gọi quái Nghi lễ Sinh Viên, bạn có thể bỏ Tín chỉ trên sân thay vật tế: mỗi Tín chỉ tính là 1 sao. | — |
| 11 | Bảo Vệ Đồ Án | Phép Nghi lễ | — | Gọi 1 quái Nghi lễ Sinh Viên bằng cách tế quái từ tay hoặc sân, hoặc bỏ Tín chỉ, sao cho tổng sao bằng hoặc lớn hơn sao của quái đó. | Bảo vệ đồ án tốt nghiệp [KĐ] |
| 12 | Nộp Bài Lúc 23:59 | Phép Nhanh | — | Chỉ dùng ở End Phase của đối thủ: gọi 1 quái Nghi lễ Sinh Viên từ 6 sao trở xuống. Chỉ được bỏ Tín chỉ, không được tế quái. Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Bộ bài chỉ được có tối đa 2 bản lá này. | Nộp bài sát giờ hạn [KĐ] *(tránh chữ "deadline" vì đã khoá)* |
| 13 | Học Lại | Phép Thường | — | Bỏ 2 Tín chỉ (chi phí): thêm 1 quái Sinh Viên từ mộ lên tay, rồi bốc 1 lá. | "Học lại", "trả nợ môn" [KĐ] |
| 14 | 24 Giờ Trước Khi Thi | Phép Thường | — | Chỉ dùng khi tay bạn có từ 2 lá trở xuống: bốc cho tới khi có 4 lá. Bỏ qua Battle Phase của lượt này, và lượt này bạn không thể triệu hồi đặc biệt. Bộ bài chỉ được có 1 bản lá này. | "Me 24 hours before the exam" [S17] |
| 15 | Phao Thi | Phép Trang bị | — | Quái được trang bị +800 ATK. Khi đối thủ kích hoạt Bẫy: phá lá này ("bị bắt"). | Phao thi [KĐ] |
| 16 | Cô Ơi Em Ốm | Bẫy Thường | — | Khi quái Sinh Viên bị chọn làm mục tiêu tấn công: vô hiệu đòn tấn công, rồi đặt 1 Tín chỉ. | Xin nghỉ học [KĐ] |
| 17 | Qua Môn | Bẫy Thường | — | Khi quái Nghi lễ Sinh Viên bị chọn làm mục tiêu bởi hiệu ứng: vô hiệu hiệu ứng đó, rồi đặt 2 Tín chỉ. | "Qua môn" [KĐ] |
| 18 | Tạch Môn | Bẫy Thường | — | Khi quái Sinh Viên của bạn bị phá: triệu hồi đặc biệt 1 quái Sinh Viên từ 4 sao trở xuống từ bộ. | "Tạch môn" [KĐ] |
| 19 | Mã Đề Thách Đố | Bẫy Duy trì | — | Mỗi lượt, đối thủ chỉ được thêm lá từ bộ lên tay 1 lần, không tính lần bốc ở Draw Phase. Bộ bài chỉ được có 1 bản lá này. | Mã đề "thách đố" học sinh quay cóp [S18] |
| 20 | Kiểm Tra 15 Phút Đột Xuất | Bẫy Thường | — | Đối thủ chọn 1 trong 2: bỏ 1 lá trên tay, hoặc mất 1000 LP. Bạn đặt 1 Tín chỉ. | Kiểm tra 15 phút không báo trước [KĐ] |
| **R1** | Thủ Khoa | Nghi lễ L8 | 3000/2500 | Gọi bằng một Phép Nghi lễ Sinh Viên. Ở lượt lá này được gọi bằng Nghi lễ, lá này không bị ảnh hưởng bởi hiệu ứng của đối thủ. 1 lần/lượt, bỏ 3 Tín chỉ (chi phí): phá 1 lá. | Thủ khoa đầu ra [KĐ] |
| **R2** | Đồ Án 10 Điểm | Nghi lễ L6 | 2400/2000 | Khi được gọi bằng Nghi lễ: đặt Tín chỉ bằng số quái đã tế. Đối thủ không thể chọn quái Sinh Viên khác làm mục tiêu tấn công. | — |
| **R3** | Thạc Sĩ Chạy Bài Báo | Nghi lễ L7 | 2600/2300 | Nhanh (1 lần/lượt): bỏ 2 Tín chỉ để vô hiệu 1 Phép hoặc Bẫy đối thủ vừa kích hoạt. | Học cao học [KĐ] |
| **R4** | Sinh Viên Năm Cuối | Nghi lễ L4 | 1800/1800 | Có thể gọi lá này chỉ bằng cách bỏ Tín chỉ. Khi được gọi bằng Nghi lễ: thêm 1 Phép Nghi lễ Sinh Viên từ bộ lên tay. | — |
| **E1** | Hội Đồng Chấm Thi | Link-3 | 2300 ←↓→ | 2+ quái, có ít nhất 1 quái Sinh Viên. Khi được triệu hồi Link: đặt Tín chỉ bằng số nguyên liệu Sinh Viên đã dùng. Quái Nghi lễ ở ô mũi tên chỉ tới không bị phá bởi chiến đấu. | — |

> Hệ Sinh Viên có 4 quái Nghi lễ (R1–R4) nằm trong **Main Deck**, cộng 1 quái Extra. Tổng vẫn là 25 lá. Hệ này cố ý ít dùng Extra Deck, giống các hệ Nghi lễ thuần.

---

## 9. Hệ TỔNG TÀI — Bá đạo, mua cả sân đối thủ (Triệu hồi Hiến tế)

**Lối chơi:** hệ xoay quanh **triệu hồi hiến tế** (Tribute Summon: tế quái để triệu hồi thường quái 5 sao trở lên). Mỗi quái Tổng Tài có hiệu ứng mạnh **khi được triệu hồi hiến tế**, cơ chế giống các archetype "khi được triệu hồi hiến tế" của Yu-Gi-Oh. Đàn em (Quản gia, Thư ký, Tài xế) giúp tế dễ hơn hoặc cho thêm lượt triệu hồi thường. Phép "Hợp đồng" giúp **mua quái của đối thủ**: cướp quyền điều khiển, rồi tế luôn quái đó. Tiền chính là LP: hệ trả LP để làm việc lớn.
**Thuộc tính:** Đất · **Tộc:** Tổng Tài
**Liên kết với lá cũ:** "Tổng tài" (TL-E3, quái Extra trung lập) được giữ nguyên. Hệ này là nhà của nó; thêm tag `tong-tai` cho TL-E3 là quyết định của phiên balance.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| 1 | Quản Gia "Lâu Rồi Thiếu Gia Không Cười" | Q | L3 1000/1200 | Khi lá này bị tế để triệu hồi hiến tế quái Tổng Tài: bốc 1 lá. | Câu thoại "Đã lâu lắm rồi thiếu gia không cười như vậy" trong truyện tổng tài [KĐ][S19] |
| 2 | Thư Ký Riêng | Q | L4 1400/1200 | Khi lá này còn trên sân: 1 lần/lượt, ngoài lượt triệu hồi thường, bạn được triệu hồi hiến tế thêm 1 quái Tổng Tài. | Nhân vật thư ký trong phim tổng tài [S19] |
| 3 | Tài Xế Riêng | Q | L2 600/800 | Lá này được tính là 2 vật tế khi triệu hồi hiến tế quái Tổng Tài. | "Chú Lâm, lái xe" *(công thức phim ngắn)* [S19] |
| 4 | Vệ Sĩ Áo Đen | Q | L4 1700/1100 | Khi quái Tổng Tài khác của bạn bị chọn làm mục tiêu tấn công: chuyển mục tiêu tấn công sang lá này. | Vệ sĩ đứng sau tổng tài [S19] |
| 5 | "Nữ Nhân, Cô Đã Thu Hút Sự Chú Ý Của Tôi" | Q | L6 2200/1800 | Khi được triệu hồi hiến tế: chiếm quyền điều khiển 1 quái của đối thủ có ATK thấp hơn lá này, tới End Phase. | Câu thoại kinh điển của tổng tài ngôn tình [KĐ] |
| 6 | "Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi" | Q | L8 2900/2200 | Khi được triệu hồi hiến tế: đối thủ gửi 1 lá từ tay xuống mộ. Nếu lá này được tế bằng một quái Tổng Tài, thêm: phá 1 Phép/Bẫy của đối thủ. | Meme 天凉了，让王氏破产吧 [KĐ] |
| 7 | Tổng Tài Giấu Thân Phận | Q | L5 1900/1200 | Có thể úp lá này mà không cần tế. Lật: thêm 1 quái Tổng Tài từ bộ lên tay. | Trope "tổng tài giấu thân phận" [S19] |
| 8 | Mẹ Chồng "Cầm Năm Tỷ Rời Xa Con Trai Tôi" | Q | L5 1800/2000 | Khi được triệu hồi hiến tế: trả 1 quái của đối thủ về tay, rồi đối thủ hồi 1000 LP ("cầm tiền đi"). | Cảnh mẹ chồng đưa séc trong phim Hoa ngữ [KĐ] |
| 9 | Bạch Nguyệt Quang | Q | L4 1200/1800 | Khi lá này được gửi xuống mộ: mọi quái Tổng Tài của bạn +1000 ATK tới hết lượt. | Trope "bạch nguyệt quang" (mối tình đầu không quên) [KĐ] |
| 10 | Nữ Chính Trùng Sinh | Q · **Tag:** `lat-keo` | L4 1400/1000 | Mỗi ván 1 lần: khi lá này bị phá, triệu hồi đặc biệt lá này từ mộ với +1000 ATK ("trùng sinh báo thù"). Lá này cũng là quái Lật Kèo. **Liên kết Tổng Tài × Lật Kèo.** | Phim ngắn "trùng sinh" [S20] |
| 11 | Cô Dâu Thế Thân | Q | L3 1000/1000 | Nhanh: khi quái Tổng Tài của bạn bị chọn làm mục tiêu bởi hiệu ứng, tế lá này để vô hiệu hiệu ứng đó. | Trope "cô dâu thế thân" [S19] |
| 12 | Hợp Đồng Hôn Nhân Một Năm | Phép Trang bị | — | Trang bị cho 1 quái của đối thủ có sao không vượt quá sao của quái Tổng Tài cao nhất bạn đang điều khiển, rồi chiếm quyền điều khiển quái đó. Nếu quái được mượn bị tế hoặc dùng làm nguyên liệu: bạn mất 1000 LP ("bồi thường hợp đồng"). Ở Standby Phase thứ 2 của bạn kể từ khi kích hoạt: phá lá này ("hết hạn hợp đồng"). Bộ bài chỉ được có 1 bản lá này. | Trope "cưới hợp đồng" [S19] |
| 13 | Thẻ Đen Không Hạn Mức | Phép Duy trì | — | 1 lần/lượt, trả 1000 LP: triệu hồi hiến tế 1 quái Tổng Tài mà không cần tế. Quái gọi bằng cách này không thể tấn công trực tiếp lượt đó. | Thẻ đen của tổng tài [KĐ] |
| 14 | Tập Đoàn Đa Quốc Gia | Phép Sân | — | Quái Tổng Tài +300 ATK. 1 lần/lượt, khi bạn triệu hồi hiến tế bằng 2 vật tế: thêm 1 quái Tổng Tài từ 5 sao trở lên từ bộ lên tay. | — |
| 15 | Ký Séc | Phép Nhanh | — | Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Trả 500 LP: phá 1 lá trên sân. Bộ bài chỉ được có 1 bản lá này. | "Muốn bao nhiêu, cứ điền vào" [KĐ] |
| 16 | Thu Mua Công Ty | Phép Thường | — | Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Trả LP bằng toàn bộ ATK của 1 quái đối thủ: tế ngay quái đó (không chuyển quyền điều khiển trước) để triệu hồi hiến tế 1 quái Tổng Tài từ tay. Quái được triệu hồi bằng cách này không thể tấn công trong lượt đó. | Tổng tài thu mua công ty đối thủ [S19] |
| 17 | Đừng Khinh Thiếu Niên Nghèo | Bẫy Thường | — | Chỉ dùng khi LP bạn thấp hơn đối thủ: ngay lập tức triệu hồi hiến tế 1 quái Tổng Tài từ tay, dù đang là lượt đối thủ. | Câu 莫欺少年穷 trong truyện "nghèo lật kèo" [KĐ] |
| 18 | Cái Tát Giữa Tiệc Đính Hôn | Bẫy Thường | — | Chỉ dùng khi bạn điều khiển quái Tổng Tài. Khi quái đối thủ tuyên bố tấn công: phá quái đó. | Cảnh tát giữa tiệc trong phim ngắn [S19] |
| 19 | Phong Sát | Bẫy Thường | — | Khi đối thủ triệu hồi đặc biệt quái từ Extra Deck, nếu bạn điều khiển quái Tổng Tài: phá quái đó. | Trope "phong sát" (tổng tài cấm cửa đối thủ khỏi ngành) [KĐ] |
| 20 | Hôn Ước Từ Nhỏ | Phép Thường | — | Bỏ 1 lá (chi phí): thêm 1 quái Tổng Tài và 1 quái không phải Tổng Tài có ATK từ 1600 trở xuống từ bộ lên tay. Lượt này bạn không thể triệu hồi đặc biệt. | Trope "hôn ước từ nhỏ" [KĐ] |
| **E1** | Hội Đồng Quản Trị | Link-3 | 2400 ↙↓↘ | 2+ quái, có ít nhất 1 quái Tổng Tài. Khi lá này còn trên sân, mỗi lượt bạn được triệu hồi thường thêm 1 lần (chỉ quái Tổng Tài). | — |
| **E2** | Bá Đạo Tổng Tài | Xyz R6 | 2800/2200 | 2 quái 6 sao. Tháo 1 nguyên liệu: lượt này đối thủ không thể kích hoạt hiệu ứng của quái có ATK thấp hơn lá này. | "Bá đạo tổng tài" [S19] |
| **E3** | Cặp Đôi Ngôn Tình | Fusion L8 | 3000/2500 | 1 quái Tổng Tài + 1 quái "Nữ Chính Trùng Sinh", "Cô Dâu Thế Thân" hoặc "Bạch Nguyệt Quang". Gọi bằng Dung hợp tiếp xúc: tế 2 nguyên liệu trên sân của bạn (không cần phép). Khi được triệu hồi: thêm 1 quái Tổng Tài từ bộ lên tay ("về chung một nhà"). Không bị phá bởi hiệu ứng khi bạn có ít nhất 2 lá trên tay. | Kết phim ngôn tình [KĐ] |
| **E4** | Trợ Lý Đặc Biệt | Link-2 | 1500 ←→ | 2 quái có Tộc khác nhau. Khi được triệu hồi Link: thêm 1 quái Tổng Tài từ 4 sao trở xuống từ bộ lên tay. | — |
| **E5** | Truy Thê Hoả Táng Tràng | Synchro L9 | 3200/2400 | 1 Tuner (hệ Tổng Tài không có Tuner; dùng Con Sen, Tuner Toang…) + 1+ quái Tổng Tài. Khi được triệu hồi Synchro: trả quyền điều khiển của mọi quái bạn đang mượn cho đối thủ, rồi phá chúng; gây 500 sát thương cho đối thủ cho mỗi quái bị phá. | Trope "truy thê hoả táng tràng" (theo đuổi lại vợ cũ sau khi hối hận) [KĐ] |

---

## 10. Lá bổ sung cho 5 hệ cũ và lá liên kết chéo (27 lá)

### 10a. Bổ sung cho hệ cũ (22 lá)

| # | Tên | Hệ | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|---|
| N1 | Thả Haha | Ai Hỏi | Bẫy Phản | — | Khi đối thủ kích hoạt Bẫy: vô hiệu và phá lá đó. | Nút "Haha" trên Facebook dùng để mỉa mai [S21] |
| N2 | Tin Nhắn Đã Thu Hồi | Ai Hỏi | Phép Nhanh | — | Chọn 1 lá Phép/Bẫy của bạn trên sân, trả nó về tay ("thu hồi tin nhắn"), rồi bạn có thể úp nó ngay. | "Tin nhắn đã được thu hồi" [KĐ] |
| N3 | Tắt Bình Luận | Ai Hỏi | Phép Duy trì | — | Mỗi lượt, đối thủ không thể kích hoạt hiệu ứng quái quá 2 lần. Bộ bài chỉ được có 1 bản lá này. | Chủ bài đăng tắt bình luận [KĐ] |
| N4 | Hỏi Câu Nào Khó Câu Đó | Ai Hỏi | Q | L4 1500/1300 | Khi được triệu hồi: chọn 1 quái của đối thủ; vô hiệu hiệu ứng của quái đó khi lá này còn ngửa trên sân. | — *(lá sáng tác)* |
| N5 | Thắng Đời | Lật Kèo | P[S2] | L4 1500/1200 | **Pendulum:** nếu LP bạn thấp hơn đối thủ, quái Lật Kèo +300 ATK. **Quái:** nếu bạn điều khiển "Thua Đời", lá này có thể tấn công 2 lần. | Trend "Thắng đời / Thua đời" [S22] |
| N6 | Thua Đời | Lật Kèo | P[S7] | L3 800/1200 | **Quái:** khi bị phá bởi chiến đấu, gây sát thương cho đối thủ bằng một nửa ATK của quái đã phá lá này. | Trend "Thắng đời / Thua đời" [S22] |
| N7 | Aura Farming | Lật Kèo | P[S4] | L4 1400/1400 | **Quái:** ở End Phase, nếu lá này không tấn công ở lượt đó, đặt 1 counter Aura lên lá này. Lá này +500 ATK cho mỗi counter Aura. | "Aura farming" (meme 2025; chỉ dùng cụm từ, không vẽ người thật) [S23] |
| N8 | Bốc Trúng Sít Rịt | Lật Kèo | Phép Thường | — | Chỉ dùng khi LP bạn thấp hơn đối thủ. Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Tung 1 đồng xu. **Ngửa:** bốc 3 lá. **Sấp:** bốc 1 lá. | Từ lóng Gen Z 2025 [S24] |
| N9 | Plus Ultra | Lật Kèo | Phép Nhanh | — | Chỉ dùng khi LP bạn thấp hơn đối thủ: 1 quái Lật Kèo +2500 ATK tới hết lượt. | Câu khẩu hiệu "Plus Ultra" (chỉ lấy câu nói) [S25] |
| N10 | Cơm Nước Gì Chưa Người Đẹp? | Cà Khịa | Q | L3 1200/800 | Khi được triệu hồi: đối thủ chọn 1 trong 2: mất 500 LP, hoặc đổi 1 quái của họ sang thế thủ. | Trend có hơn 116 thương hiệu tham gia [S26] |
| N11 | Fen Ơi | Cà Khịa | Q | L2 700/500 | Khi được triệu hồi: thêm 1 Phép Dung hợp Cà Khịa từ bộ lên tay. | "Fen ơi" (fen = friend) [S27] |
| N12 | Clanker | Cà Khịa | Bẫy Thường | — | Khi đối thủ triệu hồi Token hoặc quái Brainrot: phá quái đó và gây 500 sát thương cho đối thủ. **Lá khắc chế Brainrot.** | Từ lóng "clanker" chê robot/AI, năm 2025 [S28] |
| N13 | Ngươi Đã Chết Rồi | Cà Khịa | Phép Thường | — | Chọn 1 quái của đối thủ. Ở End Phase lượt này: phá quái đó. | "Omae wa mou shindeiru" (chỉ lấy câu nói) [S29] |
| N14 | Nani?! | Cà Khịa | Bẫy Thường | — | Khi một quái của đối thủ bị phá bởi "Ngươi Đã Chết Rồi": gây thêm 1000 sát thương cho đối thủ. Có thể kích hoạt lá này từ tay. | "Nani?!", đi cặp với câu trên [S29] |
| N15 | Xỉu Ngang | Toang | Tuner | L3 1000/1000 | Khi bị phá: triệu hồi đặc biệt 1 quái Toang từ 3 sao trở xuống từ mộ, trừ "Xỉu Ngang". | "Xỉu ngang" [KĐ] |
| N16 | Cảnh Báo Học Vụ | Toang · **Tag:** `sinh-vien` | Q | L2 600/600 | Loại bỏ lá này khỏi mộ (chi phí): thêm 1 Phép Nghi lễ từ bộ lên tay. Phép này dùng được cho cả Toang lẫn Sinh Viên. **Liên kết Toang × Sinh Viên.** | Bị cảnh báo học vụ [KĐ] |
| N17 | NPC | Toang | Tuner | L1 100/100 | Mỗi ván 1 lần: nếu bạn không điều khiển quái, triệu hồi đặc biệt lá này từ mộ. | Trend "NPC" [KĐ] |
| N18 | Bay Màu | Toang | Phép Thường | — | Gửi 2 quái Toang khác tên từ bộ xuống mộ. Lượt này bạn không thể tấn công. | "Bay màu" [KĐ] |
| N19 | 100 Người Đấu 1 Khỉ Đột | Hội AE | Phép Thường | — | Chỉ dùng khi đối thủ điều khiển đúng 1 quái: triệu hồi tối đa 5 Token "Người" (L1 100/100, Đất). Lượt này các Token không thể tấn công trực tiếp. Token "Người" không thể dùng làm nguyên liệu triệu hồi từ Extra Deck ("đông mà yếu"). | Tranh luận "100 men vs 1 gorilla", được coi là meme lớn nhất 2025 [S30] |
| N20 | Một Con Khỉ Đột | Hội AE (lá đối) | Q | L8 3000/2500 | Nếu đối thủ điều khiển từ 5 quái trở lên: triệu hồi đặc biệt lá này từ tay. Lá này được tấn công mọi quái của đối thủ, mỗi quái 1 lần. | Cùng meme với N19 [S30] |
| N21 | Đi Bão | Hội AE | Phép Thường | — | Lượt này, mọi quái Hội AE +200 ATK. Nếu bạn điều khiển từ 4 quái trở lên, 1 quái Hội AE được tấn công trực tiếp. | Đi bão mừng chiến thắng bóng đá [KĐ] |
| N22 | Bàn Nhậu Thiếu Một Người | Hội AE | Q | L3 1000/1000 | Nếu bạn điều khiển đúng 2 quái Hội AE: triệu hồi đặc biệt lá này từ tay. | — *(lá sáng tác, không dùng lại "Kèo nhậu")* |

### 10b. Lá liên kết chéo mới (5 lá)

Các lá chéo đã có trong bảng của hệ: Trippi Troppi (Brainrot × Mèo), Mèo Bị Quát (Mèo × Cà Khịa), Gọi Mãi Không Thèm Quay Lại (Mèo × Ai Hỏi), Bạn Cùng Phòng Cũng Chín Rồi (Sinh Viên × Toang), Học Nhóm Toàn Buôn Chuyện (Sinh Viên × Hội AE), Nữ Chính Trùng Sinh (Tổng Tài × Lật Kèo), Cảnh Báo Học Vụ (Toang × Sinh Viên).

| # | Tên | Nối | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|---|
| LC1 | Mèo Brainrot Lai | Mèo × Brainrot | Fusion L6 | 2300/1700 | 1 quái Mèo + 1 quái Brainrot. Dùng được Dung hợp tiếp xúc. Nhanh (1 lần/lượt): loại bỏ tạm lá này, rồi tung 1 đồng xu. **Ngửa:** loại bỏ tạm thêm 1 lá của đối thủ. | Ghép brainrot và mèo meme [S1][S8] |
| LC2 | Mèo Của Tổng Tài | Mèo × Tổng Tài | Q · Tag `meo` `tong-tai` | L5 2000/1500 | Có thể triệu hồi hiến tế lá này bằng 1 Token Con Sen. Khi được triệu hồi hiến tế: triệu hồi 1 Token Con Sen. | Trope "tổng tài chỉ cười với mèo" [KĐ] |
| LC3 | Thực Tập Sinh Tập Đoàn | Sinh Viên × Tổng Tài | Q · Tag `sinh-vien` `tong-tai` | L3 1000/1300 | Khi bị tế để triệu hồi hiến tế quái Tổng Tài: đặt 2 Tín chỉ. | Sinh viên thực tập [KĐ] |
| LC4 | Brainrot Bàn Phím | Brainrot × Cà Khịa | Q · Tag `brainrot` `ca-khia` `do` | L4 1400/1200 | Mỗi lần bạn tung đồng xu ra ngửa: gây 300 sát thương cho đối thủ (tối đa 600 mỗi lượt). | Bình luận dạo kiểu Brainrot [KĐ] |
| LC5 | Sinh Viên Nuôi Mèo | Sinh Viên × Mèo | Q · Tag `sinh-vien` `meo` | L2 700/900 | Khi lá này bị loại bỏ tạm rồi quay lại: đặt 1 Tín chỉ. Lá này là Tuner khi dùng cho Synchro Mèo. | Sinh viên ở trọ nuôi mèo [KĐ] |

---

## Đường combo chéo mới

| Hai hệ | Lá nối | Combo |
|---|---|---|
| Brainrot × Mèo | Trippi Troppi, Mèo Brainrot Lai | Trippi Troppi tìm Tuner Mèo, gọi Synchro, sau đó xáo nguyên liệu vào bộ để gọi "Mèo Brainrot Lai". |
| Mèo × Ai Hỏi | Gọi Mãi Không Thèm Quay Lại | Vô hiệu hiệu ứng rồi tự loại bỏ tạm, nên quái Link Ai Hỏi không mất nguyên liệu. |
| Sinh Viên × Toang | Bạn Cùng Phòng Cũng Chín Rồi, Cảnh Báo Học Vụ | Phép Nghi lễ của hai hệ tìm chéo cho nhau. Quái Toang trong mộ vẫn tiếp tục có ích. |
| Sinh Viên × Hội AE | Học Nhóm Toàn Buôn Chuyện | Gọi đông quái 3 sao để chồng Xyz hạng 3 của Hội AE. |
| Tổng Tài × Lật Kèo | Nữ Chính Trùng Sinh, Đừng Khinh Thiếu Niên Nghèo | Khi đang thua: triệu hồi hiến tế trong lượt đối thủ, rồi Lật Kèo hồi phục. |
| Cà Khịa đối đầu Brainrot | Clanker | Lá khắc chế cho người không chơi Brainrot. |
| Hội AE đối đầu mọi bộ swarm | Một Con Khỉ Đột | Lá trừng phạt bộ gọi quá đông. |

## Lá mình lo bị quá mạnh (để phiên balance xem)
- **Hội Đồng Brainrot (E4):** mặt ngửa thì đối thủ mất nguyên một lượt. Có thể phải đổi thành "không thể kích hoạt Phép/Bẫy".
- **Thuật Toán Đề Xuất:** biến mọi hiệu ứng tung đồng xu thành hiệu ứng chắc chắn ăn. Có thể đổi thành "1 lần mỗi ván".
- **Giảng Đường + Nộp Bài Lúc 23:59:** gọi Nghi lễ trong lượt đối thủ mà không mất quái.
- **Hợp Đồng Hôn Nhân Một Năm:** cướp quái suốt 3 lượt. Giống lá Snatch Steal / Change of Heart, nên cẩn thận.
- **Mèo Chín Mạng (E2) + Pate Thưởng:** E2 có 9 lần không bị phá, Pate Thưởng rải thêm counter cho mọi Mèo.
- **24 Giờ Trước Khi Thi:** tương đương bốc 2–4 lá; cần giới hạn 1 bản.

---

## Action engine cần thêm

Đây là các action, static và condition ngoài danh sách ở mục 7 của spec. Nếu engine đã có (ví dụ counter, đã dùng ở "Ván này tui gánh"), phiên engine bỏ qua mục đó.

| Tên | Kiểu | Dùng ở | Mô tả |
|---|---|---|---|
| `coinFlip` | action | Brainrot, N8, LC1, LC4 | Tung n đồng xu. Trả về số mặt ngửa. Nhánh `onHeads` / `onTails` / `perHeads` nằm trong action. Phát event `coinFlipped` với kết quả để trigger nghe (LC4). |
| `chooseCoinResult` | static | Thuật Toán Đề Xuất | Một lần tung đồng xu của người điều khiển được chọn kết quả, kèm giới hạn mỗi lượt. |
| `shuffleIntoDeck` | action | Brainrot, Brr Brr Patapim | Xáo lá vào bộ của chủ lá. Có thể dùng thay việc đưa vào mộ bằng `replaceDestination`. |
| `contactFusion` | action / static | Fusion Brainrot, LC1 | Biến thể của `fusionSummon` với `materialsFrom: ["field","grave","hand?"]`, `materialsTo: "deck"`, không cần lá phép. Phát event `usedAsContactMaterial` (lá #6, #12). |
| `banishTemporary` | action | Mèo, LC1, LC5 | Loại bỏ một lá và đặt `returnAt` (`endPhase` hoặc `nextStandby:opponent`). Khi quay lại, lá được tính là vừa được triệu hồi đặc biệt. Phát event `returnedFromBanish`. |
| `returnBanishedNow` | action | Mèo Đen Về Nhà | Đưa ngay về sân mọi lá đang bị loại bỏ tạm. |
| `addCounter` / `removeCounter` | action + cost | Mèo (Mạng), Sinh Viên (Tín chỉ), N7 (Aura) | Counter có tên. Condition `counterCount`, amount `{ per: "counter:tin-chi" }`. |
| `destroyReplacement` | static | Mèo Chín Mạng, counter Mạng (Pate Thưởng) | "Nếu sắp bị phá, bỏ X thay thế." |
| `ritualTributeSubstitute` | static | Giảng Đường, R4 | Bỏ counter để tính thay sao vật tế khi gọi Nghi lễ. |
| `ritualLevelOverride` | static | Đi Học Hộ | Khi bị tế cho Nghi lễ, lá được tính là n sao. |
| `doubleTribute` | static | Tài Xế Riêng | Lá được tính là 2 vật tế cho quái có filter. |
| `extraNormalSummon` | action / static | Thư Ký Riêng, E1 Tổng Tài | Cho thêm lượt triệu hồi thường, có filter. |
| `tributeSummonNow` | action | Đừng Khinh Thiếu Niên Nghèo | triệu hồi hiến tế ngay, kể cả trong lượt đối thủ. |
| `summonWithoutTribute` | static / cost | Thẻ Đen, Tổng Tài Giấu Thân Phận | Gọi quái 5 sao trở lên không cần tế, kèm điều kiện hoặc chi phí. |
| event `tributeSummoned`, `usedAsTribute` | event | mọi lá Tổng Tài | Trigger "khi được triệu hồi hiến tế" và "khi bị tế". |
| `redirectAttack` | action | Vệ Sĩ Áo Đen | Đổi mục tiêu tấn công sang lá này. |
| `negateAttack`, `endBattlePhase` | action | Tay Chụm Kiểu Ý, Cô Ơi Em Ốm | Nếu engine chưa có (v1 cũng cần). |
| `opponentChooses` | modes | N10, Kiểm Tra 15 Phút Đột Xuất | Nhánh `modes` do đối thủ chọn, thêm trường `chooser: "opponent"`. |
| `excavate` | action | Trúng Tủ | Xem n lá trên cùng, thêm lá khớp filter lên tay, xáo phần còn lại. |
| `drawUntil` | action | 24 Giờ Trước Khi Thi | Bốc cho tới khi tay có n lá. |
| `attackAll` / `extraAttack` | static | Một Con Khỉ Đột, E2 Brainrot, Thắng Đời | Tấn công mọi quái, hoặc tấn công thêm lần. |
| `usableAsMyMaterial` | static | Brainrot Lây Lan | Quái của đối thủ được dùng làm nguyên liệu cho mình. |
| `addTag` | static | Brainrot Lây Lan, Trippi Troppi | Coi lá như mang thêm tag hoặc tag con (`vat`/`do`). |
| `limitAddToHand` | static | Mã Đề Thách Đố | Giới hạn số lần thêm lá từ bộ lên tay mỗi lượt. |
| `limitEffectActivations` | static | Tắt Bình Luận | Giới hạn số lần kích hoạt hiệu ứng quái mỗi lượt. |
| `delayed` | effect wrapper | Ngươi Đã Chết Rồi, Hợp Đồng Hôn Nhân | Hiệu ứng trì hoãn tới End Phase hoặc tới Standby thứ n. |
| `oncePerDuel` | field | Nữ Chính Trùng Sinh, NPC | Giới hạn 1 lần mỗi ván. v1 cũng cần cho "Đổi trắng thay đen". |

---

## Meme đã cân nhắc nhưng loại

| Meme | Lý do loại |
|---|---|
| ~~Tên gốc các nhân vật Italian Brainrot làm tên lá~~ | **Đã mở lại 2026-12-01** theo yêu cầu người dùng (dự án phi lợi nhuận). Các lá Brainrot giờ dùng tên gốc. |
| "Steal a Brainrot" | Tên một game Roblox đang dính vụ kiện [S3]. |
| Grumpy Cat | Chủ con mèo có công ty giữ quyền hình ảnh và từng thắng kiện vi phạm (2018) [KĐ]. Thay bằng các mèo khác. *(Grumpy Cat và Nyan Cat đã mở lại ở `expansion-03.md`.)* |
| Nyan Cat, Keyboard Cat | Nhân vật hoặc video có chủ sở hữu rõ ràng, từng bán hoặc cấp phép thương mại [KĐ]. *(Grumpy Cat và Nyan Cat đã mở lại ở `expansion-03.md`.)* |
| Skibidi Toilet | Nhân vật có bản quyền của kênh tạo ra nó. |
| Jet2 holiday | Gắn với thương hiệu hãng du lịch thật [S31]. |
| Cặp đôi Coldplay (kiss cam) | Bêu riếu người thường bị quay lén, không phải người của công chúng [S31]. |
| Meme JD Vance và các chính khách | Đề tài chính trị, dễ bị hiểu là bôi nhọ người thật [S31]. |
| Ảnh cậu bé đua thuyền ("aura farming") | Người thật và là trẻ vị thành niên. **Chỉ dùng cụm từ** "Aura farming" cho N7, không dùng hình. |
| "Fanum tax" | Tên của một streamer có thật. |
| Meme "Laura cà phê" | Bắt nguồn từ chiến dịch quảng cáo của một thương hiệu [S32]. |
| Meme của công an phòng chống ma tuý | Đề tài ma tuý, không hợp với trò chơi giải trí [S33]. |
| "Nobody: / Me:", "Hết cứu" | Quá gần hai cụm đã khoá trong registry là "Ai hỏi" (Nobody asked) và "Cứu" (TG-08). |
| "Concert quốc gia" | Như v1: gắn với sự kiện của nhà nước [S34]. |
| "To6", "Dịu kha", "Vuýp", "Mãi kèo" | Chưa xác minh được nghĩa và nguồn gốc rõ ràng [S24]. Tránh làm lá mà hiểu sai nghĩa. |
| "Gyatt", "Mewing", "Looksmaxxing" | Tục, hoặc xoay quanh ngoại hình cơ thể, không hợp tinh thần vui vẻ. |
| "Thư ký Kim sao thế" và các tên phim cụ thể | Tên tác phẩm có bản quyền. Hệ Tổng Tài chỉ dùng **trope chung** và câu thoại đã thành meme. |
| Meme "Yare yare daze" | Dính quá chặt với một nhân vật anime cụ thể. Câu "Omae wa mou shindeiru" thì đã tách khỏi nhân vật thành câu đùa phổ thông [S29]. |
| Meme "6-7", "Tuyệt đối điện ảnh" | Đã có trong v1. |
| Meme Brainrot dựa trên ngoại hình dân tộc, hoặc các bản chế lăng mạ tôn giáo | Vi phạm nguyên tắc của dự án (không đùa về chủng tộc). Một số video Brainrot gốc có lời thoại chửi thề hoặc báng bổ, nên chỉ lấy hình tượng con vật + đồ vật. |

---

## Nguồn

- [S1] Italian brainrot — Wikipedia (bản Wikiwand): https://www.wikiwand.com/en/articles/Italian_brainrot
- [S2] The Tab, danh sách đầy đủ nhân vật Italian brainrot (04/2025): https://thetab.com/2025/04/24/here-is-the-full-list-from-the-bizzare-italian-brainrot-trend-thats-everywhere
- [S3] NPR, "A battle over 'Italian brainrot' could shape who owns AI art" (08/2026): https://www.npr.org/2026/08/19/nx-s1-5867638/artificial-intelligence-brainrot-memes-spyder-tung-tung-sahur
- [S4] IIPLA, TikTok, Italian brainrot và nhãn hiệu Tralalero Tralala: https://iipla.org/news/tiktok-italian-brainrot-and-trademarks-who-owns-the-rights-to-tralalero-tralala
- [S5] SAYS, vì sao trẻ em hét "Tralalero Tralala": https://says.com/my/tech/what-is-italian-brainrot-meme-trend
- [S6] RTÉ, Italian brainrot và nỗi lo của phụ huynh (09/2025): https://www.rte.ie/culture/2025/0920/1534148-what-is-italian-brainrot-and-should-parents-be-wary-of-it
- [S7] Know Your Meme, Huh Cat: https://knowyourmeme.com/memes/huh-cat
- [S8] Know Your Meme, Oo Ee A E A cat remixes (OIIA): https://knowyourmeme.com/memes/oo-ee-a-e-a-cat-remixes
- [S9] Daily Dot, Maxwell the Cat: https://dailydot.com/memes/maxwell-the-cat-mem/
- [S10] Know Your Meme, Taylor và Smudge (Woman yelling at a cat): https://knowyourmeme.com/editorials/taylor-and-smudge-forever-how-woman-yelling-at-a-cat-exemplified-being-online-in-2019
- [S11] Know Your Meme, 10 con mèo nổi tiếng nhất (Polite Cat, Vibing Cat…): https://knowyourmeme.com/editorials/collections/the-real-cats-behind-10-of-the-most-iconic-meme-characters
- [S12] Daily Dot, funny cat memes (Banana cat): https://dailydot.com/memes/funny-cat-memes/
- [S13] Know Your Meme, Bingus: https://knowyourmeme.com/memes/bingus
- [S14] Tuổi Trẻ, "Học đến khi tan đá" (06/2026): https://tuoitre.vn/hoc-den-khi-tan-da.html
- [S15] University of Malta Newspoint, "Me and bro during exams… cooked" (06/2025): https://www.um.edu.mt/newspoint/news/2025/06/the-meme-that-went-viral-mid-exams
- [S16] Tuổi Trẻ, nam sinh treo thời khoá biểu khi thi online: https://tuoitre.vn/thi-online.html
- [S17] Know Your Meme, Me 24 Hours Before the Exam: https://amp.knowyourmeme.com/memes/me-24-hours-before-the-exam
- [S18] Tuổi Trẻ, mã đề "thách đố" học sinh quay cóp: https://tuoitre.vn/quay-cop.html
- [S19] Viettel Store, các phim ngắn tổng tài (trope cưới hợp đồng, cô dâu thế thân, giấu thân phận): https://viettelstore.vn/tin-tuc/tong-tai-phim-ngan
- [S20] Vietcetera, "Trùng sinh, tôi điên cuồng thoại sảng": https://vietcetera.com/vn/trung-sinh-toi-dien-cuong-thoai-sang
- [S21] UCA News, nút "Haha" thành cách mỉa mai ở Việt Nam: https://www.ucanews.com/news/vietnams-new-language-of-dissent-the-haha-reaction/113372
- [S22] Brands Vietnam, hot topic tháng 2/2025 ("Thắng đời / Thua đời"): https://www.brandsvietnam.com/congdong/topic/tong-hop-hot-topic-thang-2-2025-khi-tiktok-tro-thanh-cai-noi-cua-trao-luu
- [S23] Know Your Meme, Top 20 memes of 2025 (có "Aura Farming"): https://knowyourmeme.com/editorials/poll/meme-of-the-year-the-top-20-memes-of-2025
- [S24] Báo Lâm Đồng, 14 từ lóng Gen Z 2025: https://baolamdong.vn/giai-ma-14-tu-long-gen-z-pho-bien-nhat-mang-xa-hoi-2025-410554.html
- [S25] ScreenRant, các câu cửa miệng anime nổi tiếng (Plus Ultra): https://screenrant.com/most-iconic-anime-catchphrases
- [S26] Brands Vietnam, trend "Cơm nước gì chưa người đẹp?" (cùng bài với S22)
- [S27] VOH, cụm từ hot trend TikTok nửa đầu 2025 ("Fen ơi"): https://voh.com.vn/song-dep/cau-noi-hot-trend-tiktok-594458.html
- [S28] Know Your Meme, meme yêu thích của ban biên tập năm 2025 ("Clanker"): https://knowyourmeme.com/editorials/the-know-your-meme-staffs-favorite-memes-of-2025
- [S29] Daily Dot, "Omae wa mou shindeiru" / "Nani?!": https://dailydot.com/memes/omae-wa-mou-shindeiru-meme
- [S30] AOL, best memes of 2025 ("100 men vs 1 gorilla"): https://www.aol.com/articles/best-memes-2025-6-7-092757211.html
- [S31] The Nightly, các meme lớn nhất 2025 (Italian brainrot, 6-7, JD Vance, Jet2 holiday): https://thenightly.com.au/culture/pop-culture/italian-brainrot-6-7-jd-vance-jet2-holiday-your-complete-guide-to-the-biggest-memes-of-2025-c-21031724
- [S32] Advertising Vietnam, #NowTrending (meme Laura cà phê): https://advertisingvietnam.com/article/nowtrending-giai-ma-nhung-lan-song-viral-tren-mang-xa-hoi-tuan-16-3105
- [S33] Fulcrum, công an Việt Nam làm meme: https://fulcrum.sg/vietnams-police-are-joking-online-and-that-makes-their-messaging-more-serious/
- [S34] Tuổi Trẻ, "Concert quốc gia" vào top slang 2025: https://tuoitre.vn/tieng-long.html
- [KĐ] Meme kinh điển hoặc kiến thức chung: phiên này không mở được bài nguồn cụ thể. Nên tìm ảnh gốc và kiểm tra trước khi phát hành.
