# Meme Duel — Mở rộng 21: Hệ Bóng Đá Việt (đã được duyệt 2026-12-01)

Ngày: 2026-12-01 · Phiên: card-expansion · Tổng: **25 lá** (20 Main + 5 Extra)

**Phạm vi:** chỉ đùa vào khoảnh khắc đã thành meme của đội tuyển, bình luận viên và cổ động viên: ảnh chế, câu bình luận, màn ăn mừng. Không chế giễu thất bại cá nhân theo kiểu công kích. Không dùng tin đồn đời tư cầu thủ.

**Ảnh:** theo quy ước mới, ảnh ứng viên cho từng lá sẽ được tìm và tải bằng `scripts/images/fetch.mjs`, ghi vào `public/cards/_candidates/manifest-expansion-21.json`. Chrome vẫn không hiển thị lưới Pinterest, nên cột "Meme gốc" ghi trang báo hoặc trang nguồn thay cho link pin.

**Không trùng:** "Đi Bão" (N21, Hội AE) đã có. Hệ này chỉ có lá liên kết gọi tới nó. Không làm lại "It's over 9000" hay meme Thanos. Đã tra `meme-registry.md`.

---

## Hệ BÓNG ĐÁ VIỆT — tag `bong-da` (Xyz hạng 4 + counter Bàn Thắng)

**Lối chơi:** đội hình cầu thủ 4 sao chồng thành Xyz hạng 4, tức "đội tuyển".
- Mỗi lần quái Bóng Đá **gây sát thương trực tiếp**, bạn đặt 1 counter **Bàn Thắng** lên Phép Sân "Trận Chung Kết".
- Đủ Bàn Thắng thì mở các lá "ăn mừng vô địch".
- Có **VAR** (xem lại, huỷ lần triệu hồi của đối thủ) và **loạt sút luân lưu** (tung đồng xu hai bên).
- Lá "chúa hề" có lợi khi bị phá.

Khác Hội AE (Xyz gọi đông) và CKG (Xyz hút LP): Bóng Đá đếm bàn thắng từ đòn tấn công trực tiếp, rồi bùng nổ khi "vô địch".
**Thuộc tính:** Đất · **Tộc:** Cầu Thủ
**Counter Bàn Thắng:** đặt trên "Trận Chung Kết", hoặc trên quái Xyz Bóng Đá. Khi đếm, cộng hết trên sân của bạn.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| BD1 | Quang Hải Đang Làm Thơ Trên Sân Cỏ | Q | L4 1700/1000 | Khi lá này gây sát thương chiến đấu trực tiếp: đặt thêm 1 Bàn Thắng ("làm thơ"). | Câu bình luận của BLV Tạ Biên Cương [B3] |
| BD2 | Treo Bóng Kiểu Lá Vàng Rơi | Phép Nhanh | — | Khi quái Bóng Đá của bạn phá một quái trong chiến đấu: gây thêm 800 sát thương cho đối thủ ("siêu phẩm"). | "Quang Hải đã treo bóng theo kiểu lá vàng rơi, nhìn anh đá, tôi muốn làm thơ" [B3] |
| BD3 | Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu | Phép Thường | — | 1 quái Bóng Đá +1500 ATK tới hết lượt. Nếu quái đó gây sát thương trực tiếp ở lượt này: đặt thêm 1 Bàn Thắng. | Câu bình luận bàn thắng trên tuyết ở Thường Châu (U23 châu Á 2018) [B3] |
| BD4 | Đứng Hình Tránh Việt Vị | Phép Nhanh | — | Chọn 1 quái của bạn. Tới hết lượt, quái đó không thể bị chọn làm mục tiêu và không bị phá. Quái đó không được tấn công tới hết lượt kế tiếp của bạn ("đứng im 5 giây"). | Quang Hải đứng yên tránh việt vị trận gặp UAE [B4] |
| BD5 | Bị Bốn Cầu Thủ Kẹp | Q | L4 1400/1200 | Lá này +400 ATK cho mỗi quái đối thủ điều khiển (tối đa +1600). | Ảnh Quang Hải bị 4 cầu thủ đối phương vây, thành ảnh chế [B5] |
| BD6 | Thầy Park | Q | L7 2500/2000 | Quái Bóng Đá khác của bạn không thể bị chọn làm mục tiêu bởi hiệu ứng của đối thủ. | HLV Park Hang-seo, nhân vật trung tâm của ảnh chế đội tuyển [B1][B2] |
| BD7 | Đừng Có Đụng Vào Học Trò Của Tôi! | Bẫy Thường | — | Chỉ dùng khi bạn điều khiển lá có tên đúng là "Thầy Park" hoặc một quái Xyz Bóng Đá. Khi quái Bóng Đá của bạn bị chọn làm mục tiêu tấn công: phá quái tấn công. | Câu gắn với loạt ảnh thầy Park bảo vệ học trò [B2] |
| BD8 | Thầy Park Xem Trộm VAR | Bẫy Phản | — | Khi đối thủ kích hoạt hiệu ứng sẽ phá quái Bóng Đá: tung 1 đồng xu. **Ngửa:** vô hiệu và phá lá đó. **Sấp:** bạn bốc 1 lá. | Meme thầy Park "xem trộm" màn hình VAR trận gặp Australia [B6] |
| BD9 | VAR | Phép Nhanh | — | Chỉ dùng khi bạn điều khiển quái Bóng Đá. Khi đối thủ triệu hồi đặc biệt một quái ở lượt này: trả quái đó về tay (quái Extra Deck thì về Extra Deck) ("xem lại, không công nhận"). | Công nghệ VAR, chủ đề ảnh chế thường gặp [B6] |
| BD10 | Kim Sang-sik Nhảy Hip-hop | Phép Thường | — | Chỉ dùng khi bạn có từ 3 Bàn Thắng trở lên: tới hết lượt, mọi quái Bóng Đá +1000 ATK ("ăn mừng vô địch"). | Màn nhảy hip-hop của HLV Kim Sang-sik sau chức vô địch AFF Cup 2024 (05/01/2025) [B7] |
| BD11 | Xin Cảm Ơn, Việt Nam Vô Địch | Phép Thường | — | Hồi 1000 LP. Nếu bạn có từ 2 Bàn Thắng trở lên, bốc thêm 1 lá. | HLV Kim Sang-sik nói tiếng Việt "Xin cảm ơn, Việt Nam vô địch" [B8] |
| BD12 | Tấm Ảnh May Mắn Của Người Hâm Mộ | Phép Duy trì | — | 1 lần/lượt: khi bạn đặt Bàn Thắng, hồi 300 LP. 1 lần/lượt: bỏ 1 Bàn Thắng để bốc 1 lá. | Trào lưu "tấm ảnh may mắn" của cổ động viên [B9] |
| BD13 | Khoảnh Khắc Chúa Hề | Q | L3 1100/900 | Khi lá này bị phá bởi chiến đấu: đổi thế quái đã phá lá này, và gây 300 sát thương cho đối thủ ("pha xử lý đi vào lòng đất"). | Bài "Đội tuyển Việt Nam và những khoảnh khắc 'chúa hề'" [B10] |
| BD14 | Bình Luận Cười Đau Ruột | Q | L3 1000/1200 | Mỗi lần quái Bóng Đá của bạn tuyên bố tấn công: đối thủ mất 100 LP. | Các câu bình luận "cười đau ruột" của BLV Tạ Biên Cương [B3] |
| BD15 | Thủ Môn Bắt Penalty | Q | L4 800/2200 | Khi lá này bị tấn công: tung 1 đồng xu. **Ngửa:** vô hiệu đòn tấn công và đặt 1 Bàn Thắng ("cản phá"). **Sấp:** tính chiến đấu bình thường. | Hình ảnh thủ thành đội tuyển cản phá phạt đền [KĐ] |
| BD16 | Loạt Sút Luân Lưu | Phép Thường | — | Bạn và đối thủ mỗi người tung 3 đồng xu. Bên có ít mặt ngửa hơn mất 1000 LP; hoà thì không ai mất. Nếu bạn thắng, đặt 1 Bàn Thắng và bốc 1 lá. | Loạt luân lưu căng thẳng, chủ đề meme quen thuộc [KĐ] |
| BD17 | Đi Bão Cả Đêm | Phép Thường · **Tag:** `hoi-ae` | — | Thêm 1 lá "Đi Bão" hoặc 1 quái Bóng Đá từ bộ lên tay. **Liên kết Bóng Đá × Hội AE.** | Cổ động viên đi bão sau trận thắng [KĐ] (N21 "Đi Bão" đã có) |
| BD18 | Trận Chung Kết | Phép Sân | — | Quái Bóng Đá +300 ATK. Mỗi lần một quái Bóng Đá của bạn gây sát thương chiến đấu trực tiếp: đặt 1 Bàn Thắng lên lá này. 1 lần/lượt: khi bạn triệu hồi Xyz một quái Bóng Đá, đặt 1 Bàn Thắng. | Các trận chung kết AFF Cup của đội tuyển [B7] |
| BD19 | Tiền Vệ Kiến Tạo | Q | L4 1500/1300 | Khi được triệu hồi: triệu hồi đặc biệt 1 quái Bóng Đá 4 sao từ tay ("đường chuyền dọn cỗ"). | — *(lá khái niệm đội hình)* |
| BD20 | Cầu Thủ Ghi Bàn Ăn Mừng Kiểu Ronaldo… Nhưng Trượt Chân | Q · **Tag:** `toang` | L4 1600/800 | Khi lá này gây sát thương trực tiếp: đặt 1 Bàn Thắng, rồi đổi lá này sang thế thủ ("ăn mừng quá đà"). Lá này cũng là quái Toang. **Liên kết Bóng Đá × Toang.** | Kiểu meme "ăn mừng quá đà" trong bộ "chúa hề" [B10] |
| **BD-E1** | U23 Thường Châu | Xyz R4 | 2400/2000 | 2+ quái Bóng Đá 4 sao. Tháo 1 nguyên liệu: tới hết lượt, quái Bóng Đá của bạn không bị phá bởi chiến đấu ("tinh thần Thường Châu"). | Hành trình U23 châu Á 2018 [B1][B3] |
| **BD-E2** | Đội Tuyển Vô Địch AFF | Xyz R4 | 2500/2000 | 2+ quái Bóng Đá 4 sao. Tháo 1 nguyên liệu: lá này +1000 ATK tới hết lượt; nếu lá này gây sát thương trực tiếp ở lượt đó, đặt 1 Bàn Thắng. | Chức vô địch AFF Cup 2024 [B7] |
| **BD-E3** | Thầy Park Và Các Học Trò | Xyz R4 | 2300/2300 | 3 quái Bóng Đá 4 sao. Khi còn nguyên liệu, lá này không bị phá bởi hiệu ứng. Quái Bóng Đá khác của bạn +300 ATK. | Ảnh thầy Park hội ngộ học trò [B11] |
| **BD-E4** | Cái Chân Trái Ma Thuật | Xyz R4 | 2600/1600 | 2+ quái Bóng Đá 4 sao. Tháo 2 nguyên liệu: phá 1 quái của đối thủ, và gây sát thương cho đối thủ bằng một nửa ATK của quái đó. | "Cái chân trái ma thuật ấy đã vẽ lên một siêu phẩm…" [B3] |
| **BD-E5** | Cúp Vàng | Xyz R5 | 2800/2400 | Chỉ gọi bằng cách chồng lên 1 quái Xyz Bóng Đá hạng 4 của bạn khi trên sân bạn có từ 3 Bàn Thắng trở lên (chuyển cả nguyên liệu). Không bị phá bởi chiến đấu. 1 lần/lượt: bỏ 3 Bàn Thắng để đối thủ mất 1500 LP. | Chiếc cúp vô địch [B7] |

## Lá mình lo bị quá mạnh
- **BD5:** tăng ATK theo số quái đối thủ (tối đa +1600 trên quái 4 sao).
- **BD10 + BD-E2:** cả đội +1000 ATK rồi đánh thẳng.
- **BD-E5:** đốt 1500 LP mỗi lượt khi đủ Bàn Thắng.

## Action engine cần thêm (ngoài các file trước)

| Tên | Kiểu | Dùng ở | Mô tả |
|---|---|---|---|
| event `directBattleDamage` | event | BD1, BD18, BD20 | Trigger khi quái gây sát thương chiến đấu trực tiếp. |
| `coinFlipBoth` | action | BD16 | Mỗi bên tung n xu, so số mặt ngửa. |
| `xyzOverlayFromCounter` | summon rule | BD-E5 | Chồng lên quái Xyz hạng thấp hơn khi đủ counter trên sân. |

## Đã cân nhắc nhưng loại

| Meme | Lý do |
|---|---|
| Ví thầy Park như Thanos | Thanos đã có lá (CP8 "Búng Tay"). |
| Ảnh chế chế giễu cầu thủ sau trận thua, chửi trọng tài, công kích đội bạn | Công kích người thật và quốc gia khác, dễ thành phân biệt. |
| Đời tư cầu thủ, tin đồn chuyển nhượng | Tin đồn chưa xác minh. |
| Ảnh chế liên quan cá cược bóng đá | Cổ vũ cờ bạc. |
| "Đá như mơ" | Không tìm được nguồn gốc meme rõ. Có thể bổ sung khi tìm được. |

## Nguồn
- [B1] VnExpress, "Quang Hải, Công Phượng thành đề tài chế ảnh trên mạng": https://vnexpress.net/quang-hai-cong-phuong-thanh-de-tai-che-anh-tren-mang-3850423.html
- [B2] Kenh14, "Chùm ảnh về Park Hang-seo… Đừng có đụng vào học trò của tôi!": https://kenh14.vn/chum-anh-ve-park-hang-seo-nguoi-thay-vi-dai-cua-bong-da-viet-dung-co-dung-vao-hoc-tro-cua-toi-2019121021204691.chn
- [B3] PLO / Tuổi Trẻ, "Những câu bình luận cười đau ruột của BLV Tạ Biên Cương": https://plo.vn/nhung-cau-binh-luan-cuoi-dau-ruot-cua-blv-ta-bien-cuong-post342002.html
- [B4] Hoa Học Trò, "Quang Hải bật chế độ 'đứng hình mất 5s' để tránh lỗi việt vị": https://hoahoctro.tienphong.vn/khoanh-khac-sieu-hai-huoc-quang-hai-bat-che-do-dung-hinh-mat-5s-de-tranh-loi-viet-vi-post1346647.tpo
- [B5] Việt Giải Trí, ảnh Quang Hải bị 4 cầu thủ kẹp thành meme: https://vietgiaitri.com/sau-cong-phuong-lai-den-hinh-anh-quang-hai-kep-giua-4-cau-thu-doi-ban-len-ban-che-meme-cua-cong-dong-mang-20181207i3617259/
- [B6] VietnamNet, "Cộng đồng mạng phát sốt với meme HLV Park 'xem trộm' VAR": https://infonet.vietnamnet.vn/cong-dong-mang-phat-sot-voi-meme-hlv-park-xem-trom-var-391885.html
- [B7] 24h, "Việt Nam vô địch AFF Cup: HLV Kim Sang-sik nhảy hip-hop gây bão mạng": https://www.24h.com.vn/cong-nghe-thong-tin/viet-nam-vo-dich-aff-cup-hlv-kim-sang-sik-nhay-hip-hop-gay-bao-mang-c55a1632149.html · PLO: https://plo.vn/clip-hlv-kim-sang-sik-nhay-hip-hop-mung-viet-nam-vo-dich-aff-cup-2024-post828722.html
- [B8] Thể Thao 247, HLV Kim Sang-sik nói tiếng Việt: https://thethao247.vn/aff-cup/190556-hlv-kim-sang-sik-noi-tieng-viet-nam-khien-truyen-thong-dong-nam-a-phat-sot-c92-d433032.html
- [B9] Tuổi Trẻ, "Những 'tấm ảnh may mắn' của người hâm mộ bóng đá Việt Nam": https://tuoitre.vn/plo/nhung-tam-anh-may-man-cua-nguoi-ham-mo-bong-da-viet-nam-109545687.htm
- [B10] Vietcetera, "Đội tuyển Việt Nam và những khoảnh khắc 'chúa hề'": https://vietcetera.com/vn/doi-tuyen-viet-nam-va-nhung-khoanh-khac-chua-he
- [B11] Znews, "HLV Park Hang-seo hội ngộ dàn tuyển thủ Việt Nam": https://znews.vn/hlv-park-hang-seo-hoi-ngo-dan-tuyen-thu-viet-nam-post1608891.html
- [KĐ] Khoảnh khắc hoặc khái niệm quen thuộc; không có bài nguồn riêng.
