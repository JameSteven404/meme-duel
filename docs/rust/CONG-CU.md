# Bộ công cụ làm game

Kiểm tất cả trong một lệnh:

```powershell
. .\scripts\tools\env.ps1
```

Phần nặng nằm ở `E:\MemeDuel\tools`. Script chỉ thêm PATH cho cửa sổ đang mở. Muốn đổi phiên bản thì sửa số trong script, cài bản mới, rồi chạy `node scripts/check.mjs`.

| Khâu | Công cụ | Bản | Lấy từ |
| --- | --- | --- | --- |
| Dựng game | Unity Editor | 6000.3.30f1 | Unity Hub |
| Lõi luật | Rust, rustfmt, clippy | 1.100.1, ghim ở `rust-toolchain.toml` | rustup |
| Biên dịch C cho Rust | WinLibs (GCC, CMake, Ninja, GDB) | 16.2.0-14.0.0-r3 | github.com/brechtsanders/winlibs_mingw |
| Chạy phép thử | cargo-nextest | 0.9.154 | github.com/nextest-rs/nextest |
| Soát thư viện Rust | cargo-deny | 0.22.3 | github.com/EmbarkStudios/cargo-deny |
| Script | Node.js | 26 trên máy, 24 trên CI | nodejs.org |
| Dựng 3D | Blender | 5.3.1 | blender.org |
| Soi khung hình | RenderDoc | 1.47 | renderdoc.org |
| Ảnh, GIF, video | FFmpeg | 9.1 | winget Gyan.FFmpeg.Shared |
| Tải clip | yt-dlp, gallery-dl | 2026.12.12, 1.32.23 | trang phát hành chính thức |
| Tách nền | rembg, PyMatting | 2.0.97, 1.1.16 | PyPI, môi trường `venv-cutout` |
| Hiệu ứng âm thanh | sfx-skill | v0.5.2, `c28bc08c` | github.com/owoevan-dev/sfx-skill |
| Soạn nhạc | music-skill, Surge XT, FluidSynth | v0.17.0, `a1ac2f36` | github.com/owoevan-dev/music-skill |
| Nhạc AI | ACE Music V1 Flash | 0.4.0 | github.com/ACE-Music/ACE-Music-V1-Flash |

WinLibs, cargo-nextest, cargo-deny, yt-dlp, gallery-dl và ACE Music đã được so mã băm với trang phát hành. RenderDoc không kèm mã băm; SHA-256 của tệp đã dùng là `b51712e58d40066b34ca30c7869d15f72e4b5c001b2d92232f6783a636d5a3c1`.

## Dùng hai skill âm thanh

Claude và Codex đều đọc thẳng, không cần cài vào app:

- `E:\MemeDuel\tools\plugins\sfx-skill\skills\sound-effects\SKILL.md`
- `E:\MemeDuel\tools\plugins\music-skill\skills\music-production\SKILL.md`

Chạy bằng `E:\MemeDuel\tools\venv-audio\Scripts\python.exe`. Script kiểm công cụ đã đặt sẵn `MUSIC_SKILL_CONFIG`.

Nhạc từ ACE Music: giấy phép cho dùng khi doanh thu dưới 500.000 USD mỗi năm, và không được lấy nhạc đó đi huấn luyện AI khác. Ghi "ACE Music" trong phần ghi công của game.

## Còn thiếu

**Giấy phép Unity.** Editor trên máy này chưa có giấy phép. Điều khoản Unity Editor cho bản 6000.3.30f1 đã được chấp nhận theo lời chủ dự án ngày 24/12/2026. Còn hai bước, chạy bằng Unity CLI (`%LOCALAPPDATA%\Unity\bin\unity.exe`):

1. `unity auth login`: chủ máy tự đăng nhập trên trình duyệt.
2. `unity license activate --personal --accept-eula`: lấy giấy phép Personal miễn phí.

Có giấy phép rồi mới dựng được bản game mới, thêm AudioMixer và chạy Unity Profiler.

**Agent chỉ được dùng Unity qua Unity CLI.** [Điều khoản Unity](https://unity.com/legal/terms-of-service) bản 16/11/2026, mục 17.2 (ff) và định nghĩa "Authorized Agentic Access", cấm agent dùng Unity bằng đường khác. Vì vậy agent không bấm chuột trong Unity Hub hay Editor, và không gọi thẳng `Unity.exe`. `scripts/arena/build.ps1` và `scripts/arena/familiars/check.ps1` còn gọi thẳng `Unity.exe`: phải chuyển sang `unity run` trước khi agent dựng game.

Điều khoản không cho dùng gói Unity Build Server với bản Personal, và không nói rõ bản Personal chạy không cửa sổ qua CLI thì sao.
