# Từ chuyên môn cho đợt đại tu và bộ công cụ

Viết ngày 24/12/2026 từ hai yêu cầu của chủ dự án. Mọi liên kết đã được mở và kiểm là có dùng từ theo nghĩa này.

## Phần 1 · Đại tu game

### Bạn có thể đang gặp ba vấn đề khác nhau

| Vấn đề | Dấu hiệu nhận ra |
| --- | --- |
| **Visual clarity**: mắt không biết nhìn vào đâu | Chụp màn hình rồi nheo mắt: bàn nổi hơn lá bài |
| **Game feel**: hành động không có sức nặng | Tắt tiếng đi thì chơi thấy hay hơn |
| **Rules fidelity**: luật chạy khác Yu-Gi-Oh! | Người chơi Master Duel bấm đúng thói quen mà game không cho |

Tôi chọn **rules fidelity** làm trước, vì viền sáng, chuỗi, hướng dẫn chơi và hiệu ứng triệu hồi đều đọc dữ liệu từ lõi luật. Sửa hình trước thì phải làm lại.

### Mười hai từ, xếp theo mức làm thay đổi game

1. **Chain, tức LIFO stack**: hiệu ứng xếp chồng, cái vào sau chạy trước. Là câu "chain từ trên xuống rồi giải ngược lên". Xem [luật chính thức](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf) và [bản của Magic](https://magic.wizards.com/en/news/feature/stack-and-its-tricks-2017-11-30). *Bảo agent: "vẽ chuỗi đúng thứ tự LIFO, mỗi mắt một số".*
2. **Hand trap**: quái dùng từ tay trong lượt địch. Xem [lịch sử hand trap](https://ygoprodeck.com/article/the-evolution-of-handtraps-25775). *"Mỗi hệ có đường thắng kể cả khi ăn một hand trap."*
3. **Test oracle, differential testing**: chạy cùng một thế bài trên hai lõi rồi so kết quả. Là chữ "chuẩn 100%". Xem [test oracle](https://en.wikipedia.org/wiki/Test_oracle), [cách Cedar làm](https://github.com/cedar-policy/cedar-spec) và [ocgcore](https://github.com/edo9300/ygopro-core). *"So 50 tình huống với ocgcore, liệt kê chỗ lệch."*
4. **Top-down design**: có hình và câu chuyện trước, luật của lá viết theo sau. Là "đi kiếm meme trước rồi mới nghĩ hiệu ứng". Xem [Magic](https://magic.wizards.com/en/news/making-magic/top-down-and-goal-2003-06-09). *"Hiệu ứng phải kể lại được câu đùa của ảnh."*
5. **Design skeleton**: bảng ô trống ghi sẵn cần bao nhiêu quái nhỏ, boss, phép, bẫy trước khi điền lá. Xem [Magic](https://magic.wizards.com/en/news/making-magic/nuts-bolts-design-skeleton-2010-02-15). *"Lập khung 500 ô rồi mới điền meme."*
6. **Visual clarity**: thứ quan trọng phải nổi nhất. Là chữ "loẹt". Xem [League of Legends](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/). *"Hạ độ tương phản lòng bàn xuống dưới lá bài."*
7. **Signifier**: dấu hiệu cho biết bấm được. Là viền sáng của lá dùng được. Xem [Don Norman](https://jnd.org/signifiers-not-affordances/). *"Một màu cho kích hoạt, một màu cho hành động thường."*
8. **Onboarding**: dạy bằng cách cho làm, từng bước một. Là "hướng dẫn từ dễ tới khó, bỏ trắc nghiệm". Xem [10 mẹo từ Plants vs. Zombies](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan). *"Mỗi bài một thao tác, không quá tám chữ trên màn hình."*
9. **Adaptive music**: nhạc đổi theo thế trận. Xem [horizontal composition của Epic](https://dev.epicgames.com/documentation/fortnite/horizontal-composition). *"Ba đoạn cùng nhịp: mở đầu, căng, sắp thua."*
10. **Ducking**: tự hạ nhạc khi có tiếng quan trọng. Xem [Audio Mixer của Unity](https://docs.unity.com/en-us/engine/6000.3/manual/audio/mixer/overview). *"Boss xuất hiện thì nhạc lùi xuống rồi trở lại."*
11. **Transient, body, tail**: ba lớp của tiếng va chạm. Là tiếng triệu hồi "nặng". Xem [cách làm tiếng va đập](https://violetrecording.com/how-to-make-impact-sounds/). *"Quái con chỉ có transient, siêu boss đủ ba lớp."*
12. **Damage state, pre-fracture**: vật thể có sẵn các mức hỏng và mảnh vỡ. Là bàn nứt rồi sập. Xem [damage state](https://torquegameengines.github.io/T3D-Documentation/content/documentation/Artist%20Guide/Tutorials/DestructibleObjects.html) và [vật thể vỡ sẵn](https://dev.epicgames.com/documentation/en-us/unreal-engine/destruction-overview). *"Bốn mức nứt theo LP, mức cuối rơi xuống."*

### Ngành khác đã giải bài toán này

- **Đấu vật biểu diễn.** Mang sang được: đòn kết của ngôi sao, nhạc vào sàn, khán giả hiểu ai mạnh trước khi trận bắt đầu. Gãy ở chỗ kết quả của họ định trước. Từ mang về: *finisher*, *entrance*.
- **Biên tập phim hoạt hình.** Mang sang được: cảnh chen ngắn, giữ hình một nhịp trước cú đánh. Gãy ở chỗ người chơi xem lại cảnh đó hàng trăm lần, nên phải bỏ qua được. Từ mang về: *cut-in*, *hold*. Master Duel cũng gọi như vậy, xem [bản cập nhật tháng 4/2026](https://www.masterduelmeta.com/articles/news/april-30-2026/master-duel-update/).
- **Bảo tàng.** Mang sang được: chọn, phân loại, ghi nguồn từng hiện vật. Gãy ở chỗ hiện vật không cần cân bằng sức mạnh. Từ mang về: *provenance*, *accession*.

### Điều bạn chưa nhắc tới

- Hiệu ứng dài sẽ thành phiền sau vài chục ván: cần nút bỏ qua và bản rút gọn.
- Rung và chớp mạnh làm một số người chóng mặt: cần công tắc tắt.
- Meme cũ rất nhanh. Cần cách thêm lá mà không phải dựng lại game.
- Ảnh meme phần lớn có chủ. Không thu tiền vẫn không phải là được phép; phát hành công khai thì có thể bị yêu cầu gỡ.

### Yêu cầu viết lại

> Nâng rules fidelity lên ngang Master Duel: chain LIFO, cửa sổ đáp trả đủ, hand trap, đối chiếu với ocgcore. Dựng lại kho 500–1000 lá theo top-down design trên một design skeleton, mỗi lá có provenance. Sau đó làm một bộ mặc định: lòng bàn ưu tiên visual clarity, signifier cho lá dùng được, bốn damage state theo LP, cut-in 2D theo bốn bậc quái, adaptive music có ducking. Onboarding dạy bằng thao tác, không trắc nghiệm.

## Phần 2 · Công cụ để làm game ổn định

### Chữ "ổn định" có thể là ba chuyện

| Vấn đề | Dấu hiệu nhận ra |
| --- | --- |
| **Toolchain completeness**: thiếu công cụ | Lệnh báo "not found" |
| **Reproducible build**: máy này chạy, máy kia không | Cùng mã mà CI đỏ, máy mình xanh |
| **Runtime stability**: game chạy lâu thì hỏng | Bộ nhớ tăng dần, tụt khung sau vài ván |

Bạn nói "tải đầy đủ" nên tôi làm chuyện thứ nhất và ghim luôn phiên bản cho chuyện thứ hai. Chuyện thứ ba chưa làm được khi Unity chưa có giấy phép.

### Tám từ, xếp theo mức làm thay đổi kết quả

1. **Pinned toolchain**: ghi cứng phiên bản công cụ trong kho mã. Xem [rustup](https://rust-lang.github.io/rustup/overrides.html). *"Ghim Rust ở rust-toolchain.toml."*
2. **Reproducible build**: cùng nguồn thì ra cùng sản phẩm. Xem [định nghĩa](https://reproducible-builds.org/docs/definition/). *"Dựng hai lần rồi so mã băm."*
3. **Continuous integration**: mỗi lần đẩy mã là một lần tự kiểm. Xem [Martin Fowler](https://martinfowler.com/articles/continuousIntegration.html). *"Việc nào chạy tay thì đưa vào CI."*
4. **Smoke test**: phép thử ngắn xem bản dựng có đáng thử tiếp không. Xem [Microsoft](https://learn.microsoft.com/en-us/previous-versions/ms182613(v=vs.80)). *"Mở game, đánh một ván với bot, thoát."*
5. **Soak test**: chạy nhiều giờ để lộ lỗi tích tụ. Xem [k6](https://grafana.com/docs/k6/latest/testing-guides/test-types/soak-testing/). *"200 ván liên tục, vẽ biểu đồ bộ nhớ."*
6. **Frame budget**: số mili giây mỗi khung được dùng. Xem [Unity](https://unity.com/how-to/best-practices-for-profiling-game-performance). *"Cảnh triệu hồi không vượt 16,6 ms."*
7. **Frame capture**: chụp một khung hình rồi soi từng lệnh vẽ. Xem [RenderDoc](https://renderdoc.org/docs/getting_started/quick_start.html). *"Tìm lệnh vẽ đắt nhất của bàn."*
8. **Batch mode**: chạy Unity không cần mở cửa sổ. Xem [tham số Editor](https://docs.unity.com/en-us/engine/6000.3/manual/unity-editor/command-line-arguments/editor). *"Dựng bản Windows bằng một lệnh."*

### Ngành khác đã giải bài toán này

- **Máy chủ web** gọi nó là *dev environment as code*, xem [dev container](https://containers.dev/implementors/spec/). Mang sang được: cả môi trường nằm trong một tệp. Gãy ở chỗ Unity cần card đồ hoạ và giấy phép theo máy.
- **Bếp nhà hàng** gọi nó là *mise en place*: bày đủ đồ trước khi bật bếp. Gãy ở chỗ đồ nghề của ta tự đổi phiên bản nên phải ghim. Từ này là so sánh của tôi, không có liên kết.

### Điều bạn chưa nhắc tới

- Mỗi công cụ thêm vào là một thứ phải cập nhật. Bộ hiện tại đã bỏ sáu món trùng việc.
- Ghim phiên bản mà không có lịch nâng thì sau một năm sẽ kẹt. Nên xem lại mỗi quý.
- Kho ảnh cần bản sao ngoài máy. Kho riêng tư trên GitHub đang làm việc đó.

### Yêu cầu viết lại

> Dựng một pinned toolchain cho Unity, Rust, Blender, âm thanh và ảnh, kiểm được bằng một lệnh, giống nhau giữa máy và CI. Mọi việc lặp lại có script kèm phép thử. Khi có giấy phép Unity, thêm batch mode build, smoke test mỗi lần dựng và soak test mỗi tuần.
