# Duyệt Meme Duel sau đại tu

## Phân biệt ba việc

- **Integration testing** — kiểm các phần khi ghép lại. Dấu hiệu là Rust nhận bộ 41 lá nhưng Unity khóa nút Thêm ở 40. Xem `arena/core/src/duel/check.rs`, `CollectionRoom.CanAdd` và `AlbumAudit.CheckMainCapacity`.
- **Usability testing** — xem người thật tự hoàn thành việc gì. Dấu hiệu là người mới dừng ở “Đáp trả” dù máy vẫn cho chọn đúng. Hãy quan sát lần chơi đầu trước khi chỉ họ bấm.
- **Performance profiling** — đo thời gian theo từng pha. Dấu hiệu là người chơi biết phải làm gì nhưng màn hình khựng khi mở kho. Xem `Dialogs.OpenLibrary` và `PerformanceRecorder.cs`.

Ưu tiên ghép và thử trước. Lỗi 40 lá đã tái hiện ở mã giao diện, còn việc người mới có hiểu bàn hay không cần họ chơi. Phim từ `MovieAudit.cs` chạy theo bước cố định 30 khung/giây nên không thể chứng minh máy giữ 60 khung/giây.

## Tám từ theo thứ tự ảnh hưởng tới bản làm tiếp

| # | Thuật ngữ và nguồn đối chiếu | Nghĩa trong yêu cầu | Câu giao việc |
| --- | --- | --- | --- |
| 1 | [Contract test](https://martinfowler.com/bliki/ContractTest.html) | Phép thử xác nhận hai bên tuân thủ cùng thỏa thuận khi frontend gọi backend. | Thử thêm, đổi và kiểm bộ 39, 40, 41, 60, 61 lá qua cả Unity và Rust. |
| 2 | [Visibility of system status](https://www.nngroup.com/articles/ten-usability-heuristics/) | Người chơi cần nhận ra ngay trạng thái hiện tại trong lúc đấu. | Dừng ở cảnh Chuỗi dài, xem người mới có chỉ đúng bên được đáp trả và mắt xích đang giải quyết không. |
| 3 | [Trace viewer](https://playwright.dev/docs/trace-viewer) | Công cụ xem lại thao tác kèm trạng thái và thời điểm để tìm đúng lỗi trong phản hồi. | Ghép mốc phim với tên cảnh, bản dựng và bước gây lỗi để chạy lại. |
| 4 | [Baseline screenshot](https://playwright.dev/docs/test-snapshots) | Ảnh chuẩn dùng để so trước và sau mỗi lần sửa giao diện. | Giữ nguyên bộ bài, ngôn ngữ, kích thước và bước chơi khi so khung chọn mục tiêu. |
| 5 | [Jank](https://developer.android.com/topic/performance/vitals/render) | Hiện tượng khựng khi khung hình ra trễ trong lúc chuyển động. | Tách lần mở kho đầu, lật trang và đọc lại, báo số khung vượt 33 và 50 ms. |
| 6 | [Profiler](https://docs.unity3d.com/Manual/Profiler.html) | Công cụ phân tích thời gian và tài nguyên để chọn đúng chỗ tối ưu. | Đo riêng thời gian dựng chỉ mục, đọc ảnh và vẽ khung đầu trước khi thay đổi bộ nhớ đệm. |
| 7 | [Test pyramid](https://martinfowler.com/bliki/TestPyramid.html) | Nhiều phép thử hẹp, nhanh hỗ trợ một số ít lượt chơi xuyên suốt tốn thời gian. | Mỗi lần sửa chạy kiểm giới hạn trước, sau đó thử thêm và đổi lá trong bản Windows. |
| 8 | [Flaky test](https://playwright.dev/docs/test-retries) | Phép thử có lúc đạt lúc hỏng trên cùng điều kiện làm nhiễu các vòng sửa liên tục. | Giữ nhật ký lần hỏng và chạy lại cùng hạt giống, đừng xóa thất bại sau một lần đạt. |

## Mượn từ hai lĩnh vực

- **Kiểm thử dịch vụ và trình duyệt** cho ta Contract test, Trace viewer và Baseline screenshot. Áp dụng được cách gắn bằng chứng vào từng hành động. Unity vẽ trực tiếp và dùng DLL nội bộ, nên cây DOM hay bản ghi HTTP không cho biết vùng bấm trên bàn.
- **Hiển thị trên thiết bị di động** cho ta Jank và Profiler. Đo khoảng cách giữa các khung và xem pha nào trễ. Trên Windows cần dùng dữ liệu trình phát Unity, không áp ngưỡng báo cáo Android cho Direct3D.

## Điều dễ bỏ sót

Băng xem lại có thể chứa thông tin người chơi không thấy khi đấu. Thử riêng quyền xem tay bài, bản lưu cũ, bấm nhầm và quay lại. Chỉ quay hồ sơ QA, không lẫn ảnh cá nhân. Chốt từng phản hồi bằng cảnh trước và sau ở cùng mốc. Ghi rõ người thật đã chơi hay chỉ có kịch bản tự động.

## Xuất lại phim sau khi dọn ổ

Mỗi lần quay có một nhãn trong `arena/out/qa`. Xuất MP4 bằng `node scripts/review/reel.mjs <thư-mục-quay> <tệp-mới.mp4>`. Kiểm hình, âm và mốc cảnh rồi mới cất ảnh rời. Chạy bằng PowerShell 7.2 trở lên.

```powershell
./scripts/review/frames.ps1 -Label $nhan -Destination $kho -RemoveFrames -WhatIf
./scripts/review/frames.ps1 -Label $nhan -Destination $kho -RemoveFrames
node scripts/review/reel.mjs "$kho/$nhan.zip" $phimMoi
```

`$kho` là thư mục lưu đã có sẵn bên ngoài vùng QA. Xem kỹ dòng dự kiến trước khi chạy dòng thứ hai. Mặc định bỏ `-RemoveFrames` để giữ ảnh gốc. Khi dọn, script đọc lại từng mục ZIP, đối chiếu SHA-256 rồi chỉ gỡ JPG có số thứ tự. Nhật ký và hồ sơ ở lại chỗ cũ. Chọn tên mới cho `$phimMoi`.

Lệnh cuối dùng Python và FFmpeg để đọc lần lượt từng khung trong ZIP do `frames.ps1` tạo. Chừa chỗ cho tệp âm thanh WAV và MP4 cạnh đích. Giữ nguyên bố cục ZIP và kiểu lưu không nén. Với ZIP cũ, kiểm tra nhật ký gốc vì phim có thể đủ thời lượng nhưng thiếu một tiếng hiệu ứng. Các lần lưu mới từ chối nhật ký có cảnh báo `Missing sound`.

## Yêu cầu viết lại

Phối hợp với Claude theo bảng Đang làm. Kiểm hợp đồng Unity–Rust từ lúc chọn bộ, tung xu, ra bài và đáp trả đến kết thúc ván. Sửa sai lệch có thể tái hiện và thêm phép thử. Quay bản Windows với mốc cảnh để chủ dự án ghi nhận xét, đối chiếu ảnh chuẩn sau mỗi lần sửa. Đo khựng bằng lượt chạy thời gian thực riêng và giữ nguyên chuyển động đã duyệt. Chủ dự án quyết định gộp vào main.
