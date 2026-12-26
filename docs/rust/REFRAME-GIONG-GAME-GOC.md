# Meme Duel · Chọn nguyên liệu, luồng rep, đòn đánh và ảnh GIF

## “Chưa giống game gốc” có thể chỉ ba vấn đề

| Vấn đề | Dấu hiệu để phân biệt khi chơi |
| --- | --- |
| **Mode** | Bấm “Triệu hồi” xong thì bàn đấu biến mất sau một bảng lớn. Bạn chọn trên bảng chứ không chọn trên bàn. |
| **Choreography** | Vẫn nhìn thấy bàn, nhưng khi phép hoặc bẫy kích hoạt thì không biết phải nhìn vào đâu trước. |
| **Startup / Active / Recovery** | Biết ai đánh ai, thấy đủ tia lửa, mà đòn vẫn nhẹ. |

**Ưu tiên đầu tiên là Mode**, vì bạn nhắc phần chọn nguyên liệu hai lần. Bản trước mở một bảng rộng 1475 × 790 trên khung 1600 × 900, tức là gần kín màn hình. Game gốc để chính bàn đấu chuyển sang chế độ chọn.

## Mười hai từ, xếp theo mức làm đổi bản chơi

| Từ | Nghĩa | Phần bạn nói | Nơi dùng thật | Câu có thể giao thẳng cho agent |
| --- | --- | --- | --- | --- |
| 1 · **Mode** (chế độ chọn) | Cùng một cú bấm nhưng nghĩa khác đi tùy bàn đang ở chế độ nào. | “Chọn nguyên liệu triệu hồi chưa giống game gốc” | [Nielsen Norman Group, công cụ Quick Select của Photoshop](https://www.nngroup.com/articles/modes/) | “Cho chính bàn đấu vào chế độ chọn: lá chọn được sáng viền, lá khác tối đi, bấm lại để bỏ. Chỉ mở danh sách khi nguyên liệu nằm trong mộ hoặc bộ phụ.” |
| 2 · **Cut-in** | Hình hoặc phim của chính nhân vật chen lên màn hình ở khoảnh khắc quan trọng rồi trả lại trận đấu. | “Dùng cái video GIF đấy làm hoạt ảnh triệu hồi luôn” | [Cinematic Cut-ins của Foundry VTT](https://foundryvtt.com/packages/cinematic-cut-ins) | “Lá có clip thì cảnh triệu hồi chính là clip: phóng lớn, chạy, thu về đúng ô rồi chạy tiếp trong khung lá.” |
| 3 · **Choreography** (dàn nhịp chuyển động) | Xếp thứ tự và khoảng lệch giữa nhiều chuyển động để mắt biết nhìn đâu tiếp theo. | “Cái chain”, “kích hoạt hiệu ứng bài phép hoặc bài bẫy” | [Material Design, trang Choreography](https://m1.material.io/motion/choreography.html) | “Viết bảng nhịp cho một lần kích hoạt trước khi code. Mỗi bước ghi lúc bắt đầu, độ dài và chỗ mắt nhìn.” |
| 4 · **Feedforward** (báo trước kết quả) | Cho thấy điều sẽ xảy ra trước khi người chơi chốt. | Đang chọn dở thì cần biết còn thiếu gì, lá nào sẽ mất | [OctoPocus, hội nghị UIST 2008](https://uist.acm.org/archive/html/keywords/kwoctopocus.html) | “Trước lúc xác nhận, hiện số lá hoặc tổng độ hot còn thiếu và đánh dấu ngay trên lá sẽ rời sân.” |
| 5 · **Startup / Active / Recovery** (lấy đà, trúng, thu về) | Mỗi đòn có ba đoạn. Tỷ lệ giữa ba đoạn quyết định đòn nặng hay nhẹ. | “Tấn công chưa được lực” | [Critpoints, bài về frame data cho người thiết kế game](https://critpoints.net/2023/02/20/frame-data-patterns-that-game-designers-should-know) | “Làm ba mức đòn: nhẹ, mạnh, kết liễu. Mỗi mức ghi số ms của từng đoạn và nhịp khựng lúc chạm.” |
| 6 · **Framing Size** (bàn chiếm bao nhiêu khung hình) | Con số cho biết nhóm vật cần nhìn chiếm mấy phần màn hình. | “Sân đang còn khoảng trống” | [Cinemachine 3.1 của Unity](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineGroupFraming.html) | “Đo bàn đang chiếm bao nhiêu phần trăm, nới lên, lá không được nhỏ hơn hiện tại.” |
| 7 · **Check constraint** (luật tự kiểm của dữ liệu) | Một câu đúng hoặc sai mà mọi lá phải thỏa, sai thì máy từ chối ngay. | “Lá có ảnh kíp mặc định là lá quái”, “ảnh tĩnh thì tĩnh hết” | [PostgreSQL, mục Check Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) | “Có clip thì phải là quái. Không có clip thì không được chuyển động. Kiểm hai điều này mỗi lần chạy bài kiểm.” |
| 8 · **Cosmetic slot / Loadout** (ô trang trí, bộ đang dùng) | Mỗi thứ đổi được có một ô chọn riêng. | “Skin về sân, bệ linh thú, mộ và vùng loại” | [Team Fortress 2, màn Loadout](https://wiki.teamfortress.com/wiki/Loadout) | “Tách mặt sân, bệ linh thú, mộ và vùng loại thành ba ô chọn độc lập, xem thử trên bàn thật.” |
| 9 · **Card frame** (khung lá bài) | Phần bao quanh tranh, quyết định lá trông thuộc game nào. | “Mặt bài xấu, không match với game” | [Wizards of the Coast giải thích lần thay khung bài năm 2003](https://magic.wizards.com/en/news/making-magic/frames-reference-2003-01-27) | “Vẽ khung cùng chất liệu với bàn đá, thử ở hai cỡ: lá trên sân và lá đang đọc. Giữ nguyên tranh.” |
| 10 · **Memory budget** (trần bộ nhớ hình) | Mức bộ nhớ card màn hình tối đa dành cho hình ảnh. | “Ảnh kíp liên tục chuyển động trên màn hình” | [Unity, cài đặt chất lượng hình](https://docs.unity.com/en-us/engine/current/manual/materials-and-shaders/textures/texture-loading/texture-streaming/configure) | “Đo bộ nhớ và độ mượt khi 1, 6 và 12 lá cùng động, rồi đặt trần.” |
| 11 · **Pause, Stop, Hide** (cho dừng, tắt hoặc ẩn) | Thứ tự chuyển động quá 5 giây cạnh chữ cần đọc thì phải có chỗ tắt. | “Người chơi có thể bật tắt tùy ý” | [MDN giải thích tiêu chí 2.2.2 của WCAG](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Operable) | “Thêm một dòng cài đặt riêng cho ảnh GIF, tách khỏi mục Chuyển động, đổi được giữa trận.” |
| 12 · **Spacing scale** (thang khoảng cách) | Cả game chỉ dùng vài khoảng cách định sẵn. | “Tối lại giao diện khoảng cách lẫn UI UX” | [Carbon của IBM](https://carbondesignsystem.com/elements/spacing/overview/) | “Gộp mọi khoảng cách về một thang. Khoảng trong nhóm nhỏ hơn khoảng giữa hai nhóm.” |

## Ba lĩnh vực đã giải bài toán tương tự

- **Trang web có nhiều video tự chạy.** [web.dev](https://web.dev/articles/lazy-loading-video) để sẵn ảnh tĩnh và chỉ phát khi video lọt vào màn hình. Meme Duel dùng lại đúng cách này: hiện ảnh in trước, clip sẵn sàng mới chạy. Khác ở chỗ trên bàn đấu mọi quái hiện cùng lúc, và lá úp không được lộ là có clip. Từ quay lại: **Memory budget**, **Pause, Stop, Hide**.
- **Điều khiển đèn sân khấu.** [Bàn đèn Eos của ETC](https://www.etcconnect.com/WebDocs/Controls/EosFamilyOnlineHelp/en/Content/12_Cues_and_Cue_Lists/04_Cue_Attributes/Follow_Hang.htm) tính giờ từng hiệu lệnh theo hiệu lệnh trước. Bảng nhịp của phép, bẫy và đòn đánh ghi được kiểu này. Khác ở chỗ vở diễn biết trước kịch bản, còn luồng rep dài ngắn tùy lúc và người chơi có thể bỏ qua giữa chừng. Từ quay lại: **Choreography**, **Startup / Active / Recovery**.
- **Bán hàng bằng mô hình 3D.** [Khronos glTF](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_variants/README.md) giữ một hình khối và chỉ đổi chất liệu theo tên bộ màu. Skin sân, mộ và vùng loại đi theo hướng đó. Khác ở chỗ bệ linh thú có hình dáng riêng từng kiểu, và bàn đấu có hai người với hai bộ skin cùng lúc. Từ quay lại: **Cosmetic slot**, **Memory budget**.

## Những điều chưa nhắc tới nhưng ảnh hưởng thật

- **Quyền dùng clip.** 15 trong 16 clip chưa có phép của chủ clip, nên bước đóng gói phát hành sẽ dừng lại. Clip càng thành phần chính của cảnh triệu hồi thì bản gửi cho người khác càng dễ thiếu cảnh.
- **Nhãn “Meme GIF” trên lá đứng yên.** 185 quái mang nhãn này nhưng chỉ 16 lá có clip thật. 169 lá còn lại đứng yên hoàn toàn theo luật mới.
- **Chỗ nối của clip lặp.** Clip dài khoảng 3 giây, nên chỗ nhảy từ cuối về đầu hiện ra đều đặn. Cần xem từng clip.
- **Xem lần thứ mười.** Một lá được gọi nhiều lần trong ván thì cảnh triệu hồi cộng dồn thời gian. Luôn phải bấm bỏ qua được.
- **Chơi hai máy.** Hai máy chỉ gửi cho nhau mã sân và mã linh thú. Skin bệ, mộ và vùng loại của đối thủ đang suy ra từ sân của họ.

## Viết lại yêu cầu

> Khi cần nguyên liệu, cho chính bàn đấu vào **Mode** chọn: lá chọn được sáng viền, có **Feedforward** về số lá hoặc độ hot còn thiếu và lá nào sẽ rời sân. Dàn lại **Choreography** của luồng rep và của phép, bẫy sao cho mỗi lúc chỉ một thứ chuyển động lớn và bàn đấu luôn nhìn thấy được. Chia đòn đánh thành **Startup / Active / Recovery** với nhịp khựng lúc chạm. Dùng clip của lá làm **Cut-in** khi triệu hồi và lặp mãi trong khung lá, có mục **Pause, Stop, Hide** trong Cài đặt. Đặt **Check constraint**: có clip thì phải là quái, không có clip thì đứng yên hoàn toàn. Tăng **Framing Size** của sân, thêm **Cosmetic slot** riêng cho sân, bệ linh thú, mộ và vùng loại. Vẽ lại **Card frame** cùng chất liệu với bàn. Đưa mọi màn về một **Spacing scale**.
