// Chấm lá mở rộng (docs/cards/expansion-*.md) theo cùng công thức với bộ v1.
// Chạy: node docs/balance/score-expansion.mjs -> scores-expansion.md
// File expansion thuộc phiên card-expansion: ở đây chỉ chấm và ĐỀ XUẤT ("fix"), không sửa file đó.
import { writeFileSync } from 'node:fs';
import { BM, B, P, rep, it, SPELL_TRAP } from './budget.mjs';

const ROWS = [];
let SEC = '';
const sec = (s) => { SEC = s; };
// m: quái Main (L sao); x: Extra/Nghi lễ (budget tính sẵn); s: Phép/Bẫy (kind, subtype)
const m = (code, name, L, atk, def, p, fix) => ROWS.push({ sec: SEC, code, name, kind: `Q L${L}`, budget: BM[L], atk, def, link: false, p, fix });
const x = (code, name, kind, budget, atk, def, p, fix) => ROWS.push({ sec: SEC, code, name, kind, budget, atk, def, link: kind.startsWith('Link'), p, fix });
const s = (code, name, k, sub, p, fix) => ROWS.push({ sec: SEC, code, name, kind: `${k === 'spell' ? 'Phép' : 'Bẫy'} ${sub}`, budget: SPELL_TRAP[k][sub], atk: 0, def: 0, p, fix });
const TC = (n = 1) => it(`${n} Tín chỉ`, 150 * n);     // 1 Tín chỉ ≈ 1 sao vật tế Nghi lễ
const coin = (label, heads, tails) => it(`đồng xu: ${label}`, (heads + tails) / 2);

// ═════════ Brainrot (Dung hợp tiếp xúc: không cần phép) ═════════
sec('Brainrot');
m('BR-1', 'Tralalero Tralala', 4, 1600, 1000, [coin('gọi từ bộ / tìm 1', 600, 450)]);
m('BR-2', 'Bombardiro Crocodilo', 7, 2600, 1800, [coin('phá 2 / phá 1', 1100, 550)]);
m('BR-3', 'Tung Tung Tung Sahur', 4, 1700, 900, [rep(P.atkTurn(600), 1.5, '3 xu × 400, kỳ vọng +600')]);
m('BR-4', 'Ballerina Cappuccina', 3, 1200, 1400, [rep(P.x('½ vô hiệu hiệu ứng chọn mục tiêu', 180), 1.5)]);
m('BR-5', 'Cappuccino Assassino', 4, 1700, 800, [rep(P.discardOpp(1), 0.5)]);
m('BR-6', 'Chimpanzini Bananini', 4, 1400, 1400, [P.x('2 tag con', 100), rep(P.draw(1), 0.8)]);
m('BR-7', 'Lirilì Larilà', 5, 1900, 1600, [rep(P.x('1 quái không tấn công', 250), 1.5)]);
m('BR-8', 'Brr Brr Patapim', 3, 1000, 1700, [rep(P.draw(1), 0.8)]);
m('BR-9', 'Boneca Ambalabu', 2, 800, 500, [rep(P.search(1), 0.8)]);
m('BR-10', 'Frigo Camelo', 4, 1300, 1900, [P.x('khoá 1 quái tới hết lượt kế đối thủ', 400)]);
m('BR-11', 'Trippi Troppi', 3, 1100, 1100, [P.search(1), P.x('tag chéo', 100)], { note: '+16%: lá tìm bài 3 sao kiêm nối hệ; chấp nhận.' });
m('BR-12', 'Bánh Mì Tên Lửa', 4, 1600, 1200, [rep(P.burn(500), 0.8)]);
m('BR-13', 'Cá Rô Cầm Dép Lào', 1, 300, 200, [P.x('Dung hợp tiếp xúc dùng thêm nguyên liệu từ tay', 300)]);
s('BR-14', 'Lò Đúc Brainrot AI', 'spell', 'field', [P.atkTeam(300), rep(coin('tìm 1 / gửi 1 xuống mộ', 450, 150), 2)],
  { text: 'Bỏ vế +300 ATK; giữ đồng xu 1 lần/lượt.', p: [rep(coin('tìm 1 / gửi 1 xuống mộ', 450, 150), 2)] });
s('BR-15', 'Bảy Câu Prompt', 'spell', 'fusion', [P.x('Dung hợp tiếp xúc thêm', 400), P.x('nguyên liệu từ mộ', 300)]);
s('BR-16', 'Đọc Tên Ba Lần', 'spell', 'quickplay', [P.x('3 xu, mỗi ngửa phá 1 (kỳ vọng 1.5)', 825), P.x('1/8 phá hết Brainrot của mình', -125)],
  { text: 'Thành Phép Thường, phá tối đa 2 lá; mỗi lượt 1 lá có tên này. Phép Nhanh phá 1.5 lá trung bình là quá rẻ, và ghép "Thuật Toán Đề Xuất" thành phá chắc. Từ expansion-03 hệ có thêm lá phá bài bằng đồng xu (Bombombini, Anh Em Ném Bom), nên càng cần giới hạn.', kind: 'Phép normal', budget: SPELL_TRAP.spell.normal,
    p: [P.x('3 xu, phá tối đa 2 (kỳ vọng 1.375)', 756), P.x('1/8 phá hết Brainrot của mình', -125)] });
s('BR-17', 'Tay Chụm Kiểu Ý', 'trap', 'normal', [coin('chặn + kết thúc Battle / hồi sinh 1', 600, 450)]);
s('BR-18', 'Thuật Toán Đề Xuất', 'spell', 'continuous', [rep(P.x('chọn kết quả 1 lần tung/lượt', 300), 3)],
  { text: 'Chỉ áp dụng cho lần tung **đúng 1** đồng xu (không dùng cho Đọc Tên Ba Lần, Khúc Gỗ). Đổi thành "1 lần mỗi ván" thì lá quá yếu.', p: [rep(P.x('chọn kết quả, chỉ lần tung 1 xu', 250), 2.4)] });
s('BR-19', 'Brainrot Lây Lan', 'trap', 'continuous', [P.x('biến quái đối thủ thành nguyên liệu của mình (xoá vĩnh viễn)', 700)]);
s('BR-20', 'Gen Alpha Gào Thét', 'trap', 'counter', [P.negMon(), P.x('xáo 1 Brainrot từ mộ (chi phí)', -100)]);
x('BR-E1', 'Cá Mập Sấu Bom Giày', 'Fusion L6 tiếp xúc', B.fusion([4, 4], false, true), 2500, 1800, [P.x('2 xu, mỗi ngửa phá 1 quái', 550)]);
x('BR-E2', 'Khúc Gỗ Múa Ba Lê', 'Fusion L5 tiếp xúc', B.fusion([4, 4], true, true), 2200, 1500, [P.x('không chết do chiến đấu', 400), rep(P.x('½ đánh thêm 1 lần', 250), 1.5)],
  { text: 'Yếu: 2200/1500 → 2500/1800.', atk: 2500, def: 1800 });
x('BR-E3', 'Brainrot Hợp Thể', 'Fusion L8 tiếp xúc', B.fusion([4, 4, 4], false, true), 4000, 2400, [], { note: 'ATK = 700 × số tên Brainrot trong bộ, tối đa 4200; với 26 tên Brainrot (sau expansion-03) bộ thường có ≥6 tên nên tính trung bình 4000 (trước: 3500). Yếu trên giấy vì công thức 3 nguyên liệu (xem budget.md); để mô phỏng quyết định.' });
x('BR-E4', 'Hội Đồng Brainrot', 'Fusion L10 tiếp xúc', B.fusion([4, 4, 4, 4, 4], false, true), 3500, 3000, [rep(coin('đối thủ mất nguyên 1 lượt / lấy lại 1 nguyên liệu', 1500, 350), 2)],
  { text: 'Mặt ngửa đổi thành "lượt này đối thủ không thể kích hoạt Phép/Bẫy" (như phiên expansion đã gợi ý). Khoá trọn 1 lượt theo xác suất 50% mỗi lượt là thua không có cách chơi, dù điểm trên giấy thấp (công thức 5 nguyên liệu phóng to ngân sách).',
    p: [rep(coin('khoá Phép/Bẫy 1 lượt / lấy lại 1 nguyên liệu', 600, 350), 2)] });
x('BR-E5', 'Khỉ Chuối Siêu Cấp', 'Fusion L7 tiếp xúc', B.fusion([4, 4], false, true), 2700, 2000, [P.draw(2)]);
// expansion-03: 6 nhân vật Brainrot + 1 Fusion
m('BR-21', 'Bombombini Gusini', 5, 2000, 1400, [P.ssSelf(0.3), rep(P.destroy(1), 0.5, 'ngửa: phá 1 Phép/Bẫy')]);
m('BR-22', 'La Vaca Saturno Saturnita', 6, 2200, 2200, [rep(coin('cả hệ không bị phá bởi hiệu ứng / xáo 1 từ mộ + bốc 1', 400, 400), 1.5)], { note: '+15%: đúng ngưỡng; theo dõi.' });
m('BR-23', 'Trulimero Trulicina', 3, 1000, 1200, [rep(P.search(1), 0.5, 'cần cơ chế loại bỏ tạm của Mèo'), P.x('tag chéo', 100)]);
m('BR-24', 'Glorbo Fruttodrillo', 4, 1500, 1500, [rep(P.heal(1000), 0.8)]);
m('BR-25', 'Burbaloni Luliloli', 2, 400, 1800, [P.x('bảo vệ quái Brainrot khác khỏi bị tấn công', 300)], { note: '+23% vì lá 2 sao; tường thủ, giữ.' });
m('BR-26', 'Svinino Bombondino', 3, 1200, 600, [P.x('đồng xu: đốt 800 đối thủ / đốt 800 bản thân', 0)],
  { text: 'Yếu (−21%): mặt sấp tự mất 800 triệt tiêu mặt ngửa. Sấp: bạn mất 400 thay vì 800.', p: [P.x('đồng xu: đốt 800 đối thủ / tự mất 400', 120)] });
x('BR-E6', 'Anh Em Ném Bom', 'Fusion L8 tiếp xúc', B.fusion([7, 5], true, true), 2900, 2000, [rep(P.burn(800), 1.5, '3 xu, mỗi ngửa đốt 800')],
  { note: 'Phiên dedup đã đổi từ phá lá sang đốt 800 mỗi mặt ngửa (tối đa 2400). Yếu trên giấy vì nguyên liệu 7 sao + 5 sao đắt, và chuỗi Bombardiro → Bombombini không còn dọn ~4 lá. Giữ; để mô phỏng quyết định có buff không.' });


// ═════════ Mèo Meme ═════════
sec('Mèo Meme');
const CONSEN = 300; // Token Con Sen: Tuner 1 sao
m('MEO-1', 'Mèo "Hả?"', 2, 800, 600, [P.x('né hiệu ứng chọn mục tiêu', 300), P.ssHand()], { text: 'Né + gọi thêm quái trên Tuner 2 sao (+35%). 800/600 → 600/400.', atk: 600, def: 400 });
m('MEO-2', 'Mèo Xoay Ú Ì Á', 1, 300, 300, [P.x('loại bỏ tạm 1 Mèo (dùng lại hiệu ứng triệu hồi)', 300)]);
m('MEO-3', 'Mèo Xoay Vòng Vòng', 4, 1500, 1200, [rep(P.burn(300), 2)]);
m('MEO-4', 'Mèo Bị Quát', 4, 1600, 1300, [rep(P.burn(500), 0.7), P.x('tag chéo', 100)]);
m('MEO-5', 'Mèo Lịch Sự', 3, 1000, 1500, [rep(P.search(1), 0.8, 'Lật, chậm')]);
m('MEO-6', 'Mèo Chuối Khóc', 2, 600, 800, [P.x('1 counter Mạng', 300)]);
m('MEO-7', 'Mèo Trọc Bingus', 4, 1400, 1400, [P.x('nguyên liệu Synchro quay lại sân', 400)]);
m('MEO-8', 'Mèo Đẩy Ly Khỏi Bàn', 4, 1700, 1000, [rep(P.x('gửi 1 Phép/Bẫy ngửa xuống mộ + tự né', 500), 1.5)], { text: 'Gỡ Phép/Bẫy lặp mỗi lượt trên quái 4 sao (+18%). ATK 1700 → 1500.', atk: 1500 });
m('MEO-9', 'Mèo Chất Lỏng', 3, 900, 1600, [P.ssSelf(0.5)]);
m('MEO-10', 'Mèo Ngồi Lên Laptop', 2, 700, 700, [P.x('vô hiệu 1 lần bốc bài (khắc chế Phong Ấn)', 400)]);
m('MEO-11', 'Mèo Lắc Đầu Theo Nhạc', 4, 1500, 1500, [P.x('+200/Mèo khác tên cho cả hệ (~+400 × 2 quái)', 640)], { note: '+16%: tăng mạnh khi đông Mèo; theo dõi.' });
m('MEO-12', 'Hoàng Thượng Ngủ Trưa', 5, 1600, 2200, [P.x('thế thủ không bị chọn tấn công', 300), rep(P.recover(1), 1.5)], { text: 'DEF 2200 → 1800 (+18%).', def: 1800 });
m('MEO-13', 'Gọi Mãi Không Thèm Quay Lại', 3, 1000, 1200, [rep(P.x('vô hiệu hiệu ứng chọn mục tiêu', 360), 1.5), P.x('tự né', 100)], { text: 'Cùng khuôn với "Seen không rep" (đã hạ 1000/1000). 1000/1200 → 1000/1000.', def: 1000 });
s('MEO-14', 'Pate Thưởng', 'spell', 'continuous', [P.x('counter Mạng cho mọi Mèo (~2)', 600), rep(P.x('thêm 1 counter Mạng', 300), 2)],
  { text: 'Khi kích hoạt chỉ đặt 1 counter Mạng lên 1 quái Mèo; mỗi quái Mèo giữ tối đa 1 counter Mạng (trừ Mèo Chín Mạng). Rải counter cho cả sân = cả sân không bị phá 1 lần.', p: [P.x('1 counter Mạng', 300), rep(P.x('thêm 1 counter Mạng (tối đa 1/quái)', 300), 1.5)] });
s('MEO-15', 'Hộp Các-tông', 'spell', 'quickplay', [P.x('né + dùng lại hiệu ứng triệu hồi', 500), rep(P.atkTurn(500), 1.5)], { text: 'Bỏ vế +500 ATK.', p: [P.x('né + dùng lại hiệu ứng triệu hồi', 500)] });
s('MEO-16', 'Cơn Điên 3 Giờ Sáng', 'spell', 'normal', [P.x('mọi Mèo đánh quái 2 lần', 600)], { note: '+20%: không đánh trực tiếp được; chấp nhận.' });
s('MEO-17', 'Bạc Hà Mèo', 'spell', 'equip', [P.atkSelf(700), rep(P.search(1), 0.8, 'rời sân bằng mọi cách')],
  { text: '+700 → +500 ATK; chỉ tìm Tuner khi lá này bị đối thủ phá (không phải rời sân bằng mọi cách).', p: [P.atkSelf(500), rep(P.search(1), 0.4)] });
s('MEO-18', 'Gọi Sen', 'spell', 'normal', [P.token(2), P.x('lượt này Extra chỉ ra Synchro', -100)]);
s('MEO-19', 'Mèo Nhìn Chằm Chằm', 'trap', 'normal', [P.x('xoá tạm quái vừa triệu hồi suốt 1 lượt', 600)]);
s('MEO-20', 'Sen Hầu Hạ', 'trap', 'continuous', [rep(P.token(1), 3)], { text: 'Tối đa 3 → 2 Con Sen (+38%).', p: [rep(P.token(1), 2)] });
x('MEO-E1', 'Hoàng Thượng', 'Synchro L6', B.synchro(6), 2400, 2000, [rep(P.effInd(), 0.7), rep(P.destroy(1), 1.5)],
  { text: 'Boss nhưng phá lặp mỗi lượt + miễn phá (+39%). 2400/2000 → 2200/1800; chỉ phá **quái**; bỏ vế không bị phá bởi hiệu ứng.', atk: 2200, def: 1800, p: [rep(P.x('phá 1 quái', 500), 1.5)] });
x('MEO-E2', 'Mèo Chín Mạng', 'Synchro L8', B.synchro(8), 2800, 2400, [P.x('9 lần thay thế bị phá ≈ bất tử', 900), P.atkSelf(900)],
  { text: 'Giữ 9 counter (đúng tên) nhưng mỗi lượt chỉ bỏ được 1 counter để thay việc bị phá; bỏ vế +100 ATK/counter.', p: [rep(P.x('không bị phá 1 lần/lượt', 500), 1.5)] });
x('MEO-E3', 'Mèo Xoay Vô Cực', 'Synchro L5', B.synchro(5), 2100, 1600, [rep(P.x('Nhanh: né + xoá tạm 1 lá đối thủ', 700), 1.5)],
  { text: 'Nhanh → khởi động (chỉ trong lượt mình), chỉ xoá tạm **quái** đối thủ; 2100/1600 → 1800/1400.', atk: 1800, def: 1400, p: [rep(P.x('né + xoá tạm 1 quái đối thủ', 400), 1.5)] });
x('MEO-E4', 'Mèo To Đùng', 'Synchro L7 (3 ng.liệu)', B.synchro(7, 3), 2800, 2500, [P.x('miễn đổi thế/trả về tay/cướp', 350)]);
x('MEO-E5', 'Mèo Đen Về Nhà', 'Synchro L4', B.synchro(4), 1800, 1400, [P.x('gọi ngay mọi Mèo bị loại bỏ tạm', 400)], { text: '1800/1400 → 1500/1000 (+31%).', atk: 1500, def: 1000 });

// ═════════ Sinh Viên ═════════
sec('Sinh Viên');
m('SV-1', 'Tân Sinh Viên', 2, 800, 600, [P.search(1)], { text: '800/600 → 600/400 (+19%).', atk: 600, def: 400 });
m('SV-2', 'Sinh Viên Cày Đêm', 4, 1500, 1000, [rep(TC(1), 3)]);
m('SV-3', 'Học Đến Khi Tan Đá', 3, 1000, 1200, [TC(2), P.x('không tấn công', -50)]);
m('SV-4', 'Đi Học Hộ', 1, 0, 0, [P.x('tính là 4 sao khi tế Nghi lễ', 600)]);
m('SV-5', 'Trúng Tủ', 4, 1600, 800, [rep(P.search(1), 0.8)]);
m('SV-6', 'Học Lệch Tủ', 3, 1200, 1000, [rep(P.search(1), 0.7)]);
m('SV-7', 'Bạn Cùng Phòng Cũng Chín Rồi', 4, 1400, 1400, [rep(P.x('2 quái không chết do chiến đấu', 400), 0.7), P.x('tag chéo', 100)]);
m('SV-8', 'Học Nhóm Toàn Buôn Chuyện', 3, 1100, 1100, [P.ssHand(), P.x('tag chéo', 100)]);
m('SV-9', 'Thi Online Treo Thời Khoá Biểu', 2, 500, 1500, [P.battleInd1(), TC(1)], { note: '+27% vì lá 2 sao ngân sách nhỏ; tường thủ, giữ.' });
s('SV-10', 'Giảng Đường', 'spell', 'field', [rep(TC(1), 3), P.x('cho dùng Tín chỉ thay vật tế', 300)]);
s('SV-11', 'Bảo Vệ Đồ Án', 'spell', 'ritual', [P.x('Nghi lễ', 400), P.x('tế bằng Tín chỉ', 200)]);
s('SV-12', 'Nộp Bài Lúc 23:59', 'spell', 'quickplay', [P.x('Nghi lễ ở lượt đối thủ, chỉ bằng Tín chỉ', 700)],
  { text: 'Gọi Nghi lễ tốc độ 2 không mất quái (+56%). Chỉ gọi quái Nghi lễ từ 6 sao trở xuống; mỗi lượt 1 lá có tên này.', note: 'Vẫn +22%: lá trụ của hệ.', p: [P.x('Nghi lễ ≤6 sao ở lượt đối thủ', 550)] });
s('SV-13', 'Học Lại', 'spell', 'normal', [P.x('bỏ 2 Tín chỉ', -300), P.recover(1), P.draw(1)]);
s('SV-14', '24 Giờ Trước Khi Thi', 'spell', 'normal', [P.x('bốc tới 4 lá (~2.5 lá)', 1000), P.x('bỏ Battle Phase', -200)],
  { text: '1 bản/bộ (như phiên expansion gợi ý) và thêm "lượt này không thể triệu hồi đặc biệt".', p: [P.x('bốc tới 4 lá (~2.5 lá)', 1000), P.x('bỏ Battle Phase', -200), P.x('không triệu hồi đặc biệt', -300)] });
s('SV-15', 'Phao Thi', 'spell', 'equip', [P.atkSelf(800), P.x('bị phá khi đối thủ dùng Bẫy', -100)]);
s('SV-16', 'Cô Ơi Em Ốm', 'trap', 'normal', [P.negAttack(), TC(1)], { note: 'Hơi yếu (−18%); bẫy phòng thủ rẻ, giữ.' });
s('SV-17', 'Qua Môn', 'trap', 'normal', [rep(P.negMon(), 0.6, 'chỉ hiệu ứng chọn mục tiêu quái Nghi lễ'), TC(2)]);
s('SV-18', 'Tạch Môn', 'trap', 'normal', [rep(P.ssDeck(), 0.9)]);
s('SV-19', 'Mã Đề Thách Đố', 'trap', 'continuous', [P.x('giới hạn tìm bài của đối thủ', 500)], { note: 'Lá tech (−23%), khắc chế bộ tìm bài; giữ.' });
s('SV-20', 'Kiểm Tra 15 Phút Đột Xuất', 'trap', 'normal', [P.x('đối thủ chọn: bỏ 1 lá / mất 1000', 450), TC(1)]);
x('SV-R1', 'Thủ Khoa', 'Nghi lễ L8', B.ritual(8), 3000, 2500, [P.x('miễn hiệu ứng đối thủ lượt ra sân', 300), rep(P.x('phá 1 lá (trả 3 Tín chỉ)', 100), 1.5)]);
x('SV-R2', 'Đồ Án 10 Điểm', 'Nghi lễ L6', B.ritual(6), 2400, 2000, [rep(TC(1), 1.5), P.x('bảo vệ quái Sinh Viên khác khỏi bị tấn công', 300)]);
x('SV-R3', 'Thạc Sĩ Chạy Bài Báo', 'Nghi lễ L7', B.ritual(7), 2600, 2300, [rep(P.x('vô hiệu Phép/Bẫy (trả 2 Tín chỉ)', 150), 1.5)]);
x('SV-R4', 'Sinh Viên Năm Cuối', 'Nghi lễ L4', B.ritual(4), 1800, 1800, [P.x('gọi chỉ bằng Tín chỉ', 200), P.search(1)]);
x('SV-E1', 'Hội Đồng Chấm Thi', 'Link-3', B.link(3), 2300, 0, [rep(TC(1), 1.5), P.x('Nghi lễ được chỉ tới không chết do chiến đấu', 300)]);

// ═════════ Tổng Tài ═════════
sec('Tổng Tài');
m('TT-1', 'Quản Gia "Lâu Rồi Thiếu Gia Không Cười"', 3, 1000, 1200, [rep(P.draw(1), 0.8)]);
m('TT-2', 'Thư Ký Riêng', 4, 1400, 1200, [rep(P.x('thêm 1 lần Tribute Summon', 350), 1.5)]);
m('TT-3', 'Tài Xế Riêng', 2, 600, 800, [P.x('tính là 2 vật tế', 400)]);
m('TT-4', 'Vệ Sĩ Áo Đen', 4, 1700, 1100, [P.x('nhận đòn thay Tổng Tài', 250)]);
m('TT-5', '"Nữ Nhân, Cô Đã Thu Hút Sự Chú Ý Của Tôi"', 6, 2400, 1800, [P.control(), P.x('quái mượn tế tiếp được = xoá vĩnh viễn', 200)], { text: 'ATK 2400 → 2200 (+18%).', atk: 2200 });
m('TT-6', '"Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi"', 8, 2900, 2200, [P.x('đối thủ gửi 2 lá từ tay (tự chọn)', 810), rep(P.destroy(1), 0.6)],
  { text: 'Đối thủ gửi 2 → 1 lá từ tay (+22%).', p: [P.x('đối thủ gửi 1 lá từ tay', 450), rep(P.destroy(1), 0.6)] });
m('TT-7', 'Tổng Tài Giấu Thân Phận', 5, 2100, 1500, [P.x('úp không cần tế', 500), rep(P.search(1), 0.8)], { text: '2100/1500 → 1900/1200: quái 5 sao không cần tế mà vẫn tìm bài (+24%).', atk: 1900, def: 1200 });
m('TT-8', 'Mẹ Chồng "Cầm Năm Tỷ Rời Xa Con Trai Tôi"', 5, 1800, 2000, [P.bounce(1), P.x('đối thủ hồi 1000', -250)]);
m('TT-9', 'Bạch Nguyệt Quang', 4, 1200, 1800, [rep(P.atkTurn(1000), 2)]);
m('TT-10', 'Nữ Chính Trùng Sinh', 4, 1600, 1000, [P.x('1 lần/ván: hồi sinh +1000 ATK', 750), P.x('tag chéo', 100)], { text: 'ATK 1600 → 1400 (+18%).', atk: 1400 });
m('TT-11', 'Cô Dâu Thế Thân', 3, 1300, 1000, [rep(P.negMon(), 0.7)], { text: '1300/1000 → 1000/1000 (+17%).', atk: 1000 });
s('TT-12', 'Hợp Đồng Hôn Nhân Một Năm', 'spell', 'equip', [P.x('cướp quái 3 lượt (tế tiếp được)', 1100)],
  { text: '1 bản/bộ; hết hạn ở Standby thứ **2**; nếu quái mượn bị tế hoặc làm nguyên liệu, bạn mất 1000 LP ("bồi thường hợp đồng").', note: 'Vẫn +40%: lá tuyệt chiêu của hệ, 1 bản.', p: [P.x('cướp quái 2 lượt', 800), P.x('tế quái mượn mất 1000 LP', -100)] });
s('TT-13', 'Thẻ Đen Không Hạn Mức', 'spell', 'continuous', [rep(P.x('Tribute Summon không cần tế (trả 1000 LP)', 350), 2), P.x('không tấn công trực tiếp', -50)]);
s('TT-14', 'Tập Đoàn Đa Quốc Gia', 'spell', 'field', [P.atkTeam(500), rep(P.search(1), 1.5)],
  { text: '+500 → +300 ATK; chỉ tìm bài khi Tribute Summon bằng 2 vật tế (+65%).', p: [P.atkTeam(300), rep(P.search(1), 0.75)] });
s('TT-15', 'Ký Séc', 'spell', 'quickplay', [P.pay(500), P.destroy(1)], { note: 'Đã áp: trả 500 LP, mỗi lượt 1 lá có tên này. −6%, ổn.' });
s('TT-16', 'Thu Mua Công Ty', 'spell', 'normal', [P.x('trả ½ ATK (~900)', -225), P.x('xoá 1 quái đối thủ', 550), P.x('Tribute Summon miễn phí', 500)],
  { text: 'Trả LP bằng **toàn bộ** ATK của quái đó; mỗi lượt 1 lá có tên này (+65%).', p: [P.x('trả ATK (~1800)', -450), P.x('xoá 1 quái đối thủ', 550), P.x('Tribute Summon miễn phí', 500)] });
s('TT-17', 'Đừng Khinh Thiếu Niên Nghèo', 'trap', 'normal', [rep(P.x('Tribute Summon ở lượt đối thủ', 1000), 0.6)]);
s('TT-18', 'Cái Tát Giữa Tiệc Đính Hôn', 'trap', 'normal', [P.x('chặn + phá quái tấn công', 850), rep(P.burn(1000), 0.5)],
  { text: 'Chỉ dùng khi bạn điều khiển quái Tổng Tài; bỏ vế 1000 sát thương (+109%).', p: [rep(P.x('chặn + phá quái tấn công', 850), 0.7)] });
s('TT-19', 'Phong Sát', 'trap', 'normal', [rep(P.x('phá quái Extra Deck', 650), 0.7)]);
s('TT-20', 'Hôn Ước Từ Nhỏ', 'spell', 'normal', [P.search(2), P.x('không triệu hồi đặc biệt', -100)], { text: 'Tìm 2 lá từ 1 lá (+60%): thêm chi phí bỏ 1 lá (như "Mãi đỉnh").', p: [P.search(2), P.x('không triệu hồi đặc biệt', -100), P.discardSelf(1)] });
x('TT-E1', 'Hội Đồng Quản Trị', 'Link-3', B.link(3), 2400, 0, [rep(P.x('thêm 1 lần triệu hồi thường Tổng Tài', 350), 2)]);
x('TT-E2', 'Bá Đạo Tổng Tài', 'Xyz R6', B.xyz(6), 2800, 2200, [rep(P.x('khoá hiệu ứng quái yếu hơn 1 lượt', 600), 2)]);
x('TT-E3', 'Cặp Đôi Ngôn Tình', 'Fusion L8', B.fusion([6, 4], true), 2800, 2600, [rep(P.effInd(), 0.6)],
  { text: '**Hệ Tổng Tài không có phép Dung hợp** (phép "Cà khịa" chỉ gọi quái Cà Khịa) nên lá này không gọi được. Đề xuất Dung hợp tiếp xúc: tế 2 nguyên liệu trên sân. Kèm 2800/2600 → 3000/2500.', kind: 'Fusion L8 tiếp xúc', budget: B.fusion([6, 4], true, true), atk: 3000, def: 2500 });
x('TT-E4', 'Trợ Lý Đặc Biệt', 'Link-2', B.link(2), 1500, 0, [P.search(1)]);
x('TT-E5', 'Truy Thê Hoả Táng Tràng', 'Synchro L9', B.synchro(9), 3200, 2400, [rep(P.x('trả + phá quái đang mượn, đốt 500/quái', 850), 0.5)], { note: 'Hệ Tổng Tài không có Tuner: cần Tuner hệ khác (Con Sen, Toang).' });

// ═════════ Bổ sung hệ cũ + liên kết chéo ═════════
sec('Bổ sung hệ cũ (expansion-01 §10)');
s('N1', 'Thả Haha', 'trap', 'counter', [P.x('vô hiệu Bẫy', 400), P.x('phá', 50)]);
s('N2', 'Tin Nhắn Đã Thu Hồi', 'spell', 'quickplay', [P.x('lấy lại 1 Phép/Bẫy của mình', 300)], { text: 'Yếu (−33%): thêm "rồi bạn có thể úp nó ngay".', p: [P.x('lấy lại + úp ngay', 400)] });
s('N3', 'Tắt Bình Luận', 'spell', 'continuous', [P.x('đối thủ tối đa 2 hiệu ứng quái/lượt', 600)]);
m('N4', 'Hỏi Câu Nào Khó Câu Đó', 4, 1500, 1300, [P.x('vô hiệu 1 quái khi lá này còn ngửa', 500)]);
m('N5', 'Thắng Đời', 4, 1500, 1200, [P.pend(), rep(P.atkTeam(300), 0.5), rep(P.x('đánh 2 lần', 500), 0.3)]);
m('N6', 'Thua Đời', 3, 1000, 1500, [P.pend(), rep(P.burn(1100), 0.6, 'nửa ATK quái thắng')], { text: '1000/1500 → 800/1200 (+24%).', atk: 800, def: 1200 });
m('N7', 'Aura Farming', 4, 1400, 1400, [P.pend(), P.x('+500/counter, chậm', 420)]);
s('N8', 'Bốc Trúng Sít Rịt', 'spell', 'normal', [rep(P.x('½ bốc 3, ½ bốc 1', 800), 0.7, 'chỉ khi đang thua')], { text: 'Mỗi lượt 1 lá có tên này (cùng lý do "Còn thở là còn gỡ": máy đào bài cho bộ Phong Ấn).' });
s('N9', 'Plus Ultra', 'spell', 'quickplay', [rep(P.atkTurn(2000), 0.4, 'LP ≤ 2000')], { text: 'Yếu (−47%). Điều kiện "LP ≤ 2000" → "LP bạn thấp hơn đối thủ".', p: [rep(P.atkTurn(2000), 0.6)] });
m('N10', 'Cơm Nước Gì Chưa Người Đẹp?', 3, 1200, 800, [P.x('đối thủ chọn: mất 500 / đổi thế', 200)]);
m('N11', 'Fen Ơi', 2, 700, 500, [P.search(1)]);
s('N12', 'Clanker', 'trap', 'normal', [rep(P.x('phá Token/Brainrot + đốt 500', 850), 0.6)], { note: 'Đánh được cả token Hội AE và Con Sen của Mèo, không chỉ Brainrot; chấp nhận vì là lá khắc chế chung cho bộ token.' });
s('N13', 'Ngươi Đã Chết Rồi', 'spell', 'normal', [P.destroy(1), P.burn(900)], { text: 'Phá vô điều kiện + đốt nửa ATK (+118%). Bỏ vế đốt; sát thương thêm để dành cho "Nani?!".', p: [P.destroy(1)] });
s('N14', 'Nani?!', 'trap', 'normal', [rep(P.burn(1000), 0.7), P.x('kích hoạt từ tay', 100)]);
m('N15', 'Xỉu Ngang', 3, 1000, 1000, [rep(P.ssGY(1), 0.8)]);
m('N16', 'Cảnh Báo Học Vụ', 2, 600, 600, [P.search(1), P.x('tag chéo', 100)]);
m('N17', 'NPC', 1, 100, 100, [P.x('1 lần/ván tự hồi sinh', 300)], { note: 'Yếu trên giấy; Tuner 1 sao, giữ.' });
s('N18', 'Bay Màu', 'spell', 'normal', [P.x('gửi 2 Toang khác tên từ bộ xuống mộ', 600), P.x('không tấn công', -100)]);
s('N19', '100 Người Đấu 1 Khỉ Đột', 'spell', 'normal', [rep(P.token(5, 150), 0.6, 'đối thủ đúng 1 quái')],
  { text: 'Token "Người" không thể dùng làm nguyên liệu triệu hồi Extra Deck: 5 thân quái từ 1 lá = Link-4 ngay lập tức. Giữ đúng meme (đông mà yếu).', note: 'Điểm thấp vì token 1 sao tính rẻ; nguy hiểm thật nằm ở nguyên liệu Link.' });
m('N20', 'Một Con Khỉ Đột', 8, 3000, 2500, [P.ssSelf(0.2), rep(P.x('đánh mọi quái', 800), 0.5)]);
s('N21', 'Đi Bão', 'spell', 'normal', [rep(P.atkTurn(300), 3), rep(P.x('mọi quái đánh trực tiếp (~OTK)', 5000), 0.3)],
  { text: 'Có 4+ quái thì cả sân đánh thẳng = thắng ngay (+254%). Chỉ 1 quái Hội AE được tấn công trực tiếp.', p: [rep(P.atkTurn(300), 3), rep(P.x('1 quái đánh trực tiếp', 1100), 0.3)] });
m('N22', 'Bàn Nhậu Thiếu Một Người', 3, 1000, 1000, [P.ssSelf(0.5)]);
sec('Liên kết chéo mới (expansion-01 §10b)');
x('LC1', 'Mèo Brainrot Lai', 'Fusion L6 tiếp xúc', B.fusion([4, 4], false, true), 2300, 1700, [rep(P.x('né + ½ xoá tạm 1 lá đối thủ', 500), 1.5)]);
m('LC2', 'Mèo Của Tổng Tài', 5, 2000, 1500, [P.x('tế bằng 1 Con Sen', 200), P.token(1), P.x('2 tag', 100)]);
m('LC3', 'Thực Tập Sinh Tập Đoàn', 3, 1000, 1300, [rep(TC(2), 0.7), P.x('2 tag', 100)]);
m('LC4', 'Brainrot Bàn Phím', 4, 1400, 1200, [rep(P.burn(300), 3, '~3 mặt ngửa / 2 lượt; "Đọc Tên Ba Lần" = 3 xu')],
  { text: 'Brainrot × Cà Khịa thành máy đốt theo đồng xu. Tối đa 600 sát thương mỗi lượt.', p: [rep(P.burn(600), 1.5)] });
m('LC5', 'Sinh Viên Nuôi Mèo', 2, 700, 900, [rep(TC(1), 1.5), P.x('Tuner cho Synchro Mèo', 100), P.x('2 tag', 100)], { note: '+21% vì lá 2 sao; giữ.' });

// ═════════ expansion-02 (PN) ═════════
sec('Mở rộng 02 (PN)');
s('PN1', 'OK.', 'spell', 'quickplay', [rep(P.negAny(), 0.3, 'tay không còn lá nào khác')], { text: 'Rất yếu (−50%). Điều kiện → "tay bạn có tối đa 1 lá khác".', p: [rep(P.negAny(), 0.5)] });
s('PN2', 'Đỡ Đòn Đẩy Hướng', 'trap', 'counter', [rep(P.x('đổi mục tiêu sang lá đối thủ', 900), 0.6)]);
s('PN3', 'Tam Giác Biết Tuốt', 'spell', 'normal', [P.reveal(), rep(P.discardOpp(1), 0.7, 'nếu có Phép')]);
s('PN4', 'Keo Dán Mắt', 'spell', 'quickplay', [P.x('1 quái không tấn công 2 lượt', 400)]);
m('PN5', 'Điện Thoại Cục Gạch Bất Tử', 2, 500, 1000, [P.x('không bao giờ chết do chiến đấu', 400), rep(P.taunt(), 0.8)],
  { text: 'Tường bất tử + ép đánh vào nó = khoá cả Battle Phase của bộ đánh thường (+64%). Bỏ vế ép tấn công; DEF 1000 → 500.', def: 500, p: [P.x('không bao giờ chết do chiến đấu', 400)] });
s('PN6', 'Cấm Sủa Bậy', 'trap', 'continuous', [P.x('khoá hiệu ứng quái trên tay', 500)], { note: 'Lá tech (−23%); giữ.' });
s('PN7', 'Rơi Não', 'spell', 'normal', [P.recover(1)], { text: 'Không được lấy lá có giới hạn 1 bản (nếu không thì "Chiến Tranh Meme" dùng được 2 lần).' });
s('PN8', 'Né Cực Mạnh', 'spell', 'quickplay', [P.negAttack(), rep(P.draw(1), 0.5)]);
s('PN9', 'Xoá Ký Ức', 'spell', 'quickplay', [P.x('đối thủ đổi 1 lá ngẫu nhiên trên tay', 250)], { note: 'Lá tech (−44%), khắc chế Phong Ấn; giữ.' });
s('PN10', 'Cầm Chữ L Về', 'spell', 'normal', [rep(P.burn(1000), 0.5), P.x('token chiếm ô đối thủ', 200)]);
m('PN11', 'Vua Lì Đòn', 4, 100, 2900, [P.x('3 counter → 3000 ATK, đánh thẳng (chậm)', 300)], { text: 'Yếu (−26%). Cần 2 counter thay vì 3.', p: [P.x('2 counter → 3000 ATK, đánh thẳng', 500)] });
m('PN12', 'Thì Ra Mày Chọn Cái Chết', 5, 2000, 1000, [rep(P.atkSelf(1500), 0.5, 'chỉ khi bị đánh')]);
x('PN13', 'Thắt Lưng Và Dép Lào', 'Fusion L7', B.fusion([4, 4]), 2600, 1800, [P.destroy(1), P.burn(900)],
  { note: 'Cần tag `ca-khia` (hoặc `toang`) trên chính lá Fusion thì phép "Cà khịa" mới gọi được; nếu không thì không gọi được.' });
s('PN14', 'Thượng Phương Bảo Kiếm', 'spell', 'equip', [P.destroy(1)]);
s('PN15', 'Gạch Việt Nam Chất Lượng Cao', 'spell', 'equip', [P.atkSelf(1000), P.burn(500)], { text: '+1000 → +500 ATK; đốt 500 → 300 (+100%).', p: [P.atkSelf(500), P.burn(300)] });
s('PN16', 'Mở Cửa, FBI Đây!', 'trap', 'normal', [P.x('giữ lá đối thủ vừa tìm tới End Phase', 400)], { note: 'Lá tech (−27%); giữ.' });
s('PN17', 'Chiến Tranh Meme', 'spell', 'normal', [P.x('phá mọi quái (đối thủ thường nhiều hơn)', 900)], { note: '+80%: đã 1 bản/bộ (lá tuyệt chiêu). Kèm sửa "Rơi Não" để không lấy lại được.' });
m('PN18', 'Ta Đã Tới', 4, 1700, 600, [P.x('khoá Bẫy khi tấn công lượt này', 300)]);
s('PN19', 'Phản Dame', 'trap', 'normal', [P.x('chia đôi mọi sát thương chiến đấu cả lượt', 850)], { text: 'Phần đối thủ nhận tối đa 1000 trong lượt (+55%).', p: [P.x('chia đôi sát thương chiến đấu, đối thủ nhận tối đa 1000', 600)] });
s('PN20', 'Thức Tỉnh Đê', 'spell', 'quickplay', [rep(P.atkTurn(500), 2), P.x('vô hiệu hiệu ứng giảm ATK', 100)]);
m('PN21', 'À Ra Thế', 3, 1100, 1300, [P.x('xem mọi lá úp đối thủ', 250)]);
s('PN22', 'Mày Đã Kích Hoạt Bài Bẫy Của Tao!', 'trap', 'normal', [rep(P.destroy(1), 0.4)],
  { text: 'Rất yếu (−60%). Kích hoạt khi lá úp này rời sân do hiệu ứng đối thủ (phá, trả về tay, loại bỏ): phá 1 lá đối thủ và bốc 1 lá.', p: [rep(P.x('phá 1 + bốc 1', 950), 0.5)] });
s('PN23', 'Bảo Vệ Chính Tả', 'trap', 'counter', [rep(P.negAny(), 0.3, 'chỉ tên ≥8 chữ')], { note: 'Hẹp (−55%), cố ý: chủ yếu phạt các lá Tổng Tài tên dài. Giữ theo ý người dùng.' });
s('PN24', 'Giải Trừ Cấm Bài', 'spell', 'quickplay', [rep(P.x('vô hiệu + phá Duy trì đang khoá bạn', 550), 0.5)], { text: 'Bỏ điều kiện "phải đang ngăn bạn": phá được mọi Phép/Bẫy Duy trì ngửa (−39%).', p: [rep(P.x('vô hiệu + phá 1 Phép/Bẫy Duy trì', 550), 0.8)] });
s('PN25', 'Chống Rickroll', 'spell', 'continuous', [P.x('miễn Rickroll', 50), P.x('vô hiệu 1 Bẫy Thường', 400)], { note: 'Lá tech (−31%); giữ.' });
s('PN26', 'Ngươi Không Được Qua!', 'trap', 'continuous', [rep(P.negAttack(), 3)], { text: '3 → 2 lượt (+38%).', p: [rep(P.negAttack(), 2)] });
s('PN27', 'Lợi Thế Địa Hình', 'spell', 'continuous', [rep(P.x('quái tấn công −1000 (lần đầu mỗi lượt)', 300), 3)], { text: '−1000 → −700 ATK (+38%).', p: [rep(P.x('quái tấn công −700', 220), 3)] });
s('PN28', 'Lâu Đài Tình Ái', 'spell', 'continuous', [rep(P.ssDeck(), 0.4, 'cần 4 lần Tribute Summon')], { text: 'Rất yếu (−63%). 4 → 2 counter.', p: [rep(P.ssDeck(), 0.8)] });
s('PN29', 'Bạt Tai Thập Bát Chưởng', 'spell', 'normal', [P.bounce(1), rep(P.burn(800), 0.5)], { text: 'Trả quái Extra Deck về đã là xoá luôn; bỏ vế đốt 800 (+38%).', p: [P.bounce(1)] });
m('PN30', 'IQ Căng Cực', 4, 1600, 1000, [rep(P.draw(1), 0.5)]);
s('PN31', 'Lưu Về Máy', 'spell', 'continuous', [rep(TC(1), 2.5)], { text: 'Rất yếu (−42%). Khi kích hoạt: đặt 2 Tín chỉ.', p: [TC(2), rep(TC(1), 2.5)] });


// ═════════ expansion-03: nhân vật có bản quyền (CP), người thật (RP), concert (CQ) ═════════
sec('Mở rộng 03 — nhân vật có bản quyền (CP)');
m('CP1', 'Pikachu Ngạc Nhiên', 3, 1000, 1000, [rep(P.x('quái đã phá nó −1000 ATK lâu dài', 700), 0.6, 'phải chết trong chiến đấu'), rep(P.draw(1), 0.6)],
  { note: 'Phiên dedup đã đổi hiệu ứng (không còn phá quái); điểm tính theo bản mới.' });
s('CP2', 'BọT bIểN cHế NhẠo', 'spell', 'quickplay', [P.x('dội lại 1 hiệu ứng đốt của đối thủ (không trần; ~1200 khi gặp bộ đốt)', 720)],
  { text: 'Dội lại tối đa 1000 sát thương; chỉ hiệu ứng gây sát thương (không tính trả LP làm chi phí). Không có trần thì "Báo thủ vô đối" (1500) thành vũ khí của bên kia.', p: [P.x('dội lại tối đa 1000 sát thương', 480)] });
s('CP3', 'Trí Tưởng Tượng', 'spell', 'normal', [P.x('token cùng sao/ATK/DEF với quái mạnh nhất của mình', 800)],
  { text: 'Chép nguyên chỉ số = thêm 1 quái 2500–3000 ATK từ 1 lá (+60%). Token cùng sao nhưng ATK/DEF bằng **một nửa**.', p: [P.x('token cùng sao, nửa chỉ số', 600)] });
s('CP4', 'Mình Wumbo, Bạn Wumbo', 'spell', 'quickplay', [P.x('Hội AE +100/quái trên sân (~+600 × 3 quái) tới hết lượt', 540)], { note: '+20%: chỉ 1 lượt; chấp nhận.' });
m('CP5', 'Mực Ngồi Cửa Sổ', 4, 1500, 1500, [rep(P.x('+1000 ATK và không chết do chiến đấu', 1100), 0.3, 'đối thủ ≥4 quái')]);
m('CP6', 'Mực Đẹp Trai', 6, 2300, 1700, [P.x('"Tribute Summon chỉ với 1 vật tế" (6 sao vốn chỉ cần 1)', 0), P.untargetable()],
  { text: '**Hiệu ứng thừa:** quái 6 sao vốn chỉ cần 1 vật tế. Đổi thành 7 sao (giữ chỉ số) để "chỉ với 1 vật tế" có tác dụng.', kind: 'Q L7', budget: BM[7], p: [P.x('7 sao chỉ cần 1 vật tế', 500), P.untargetable()] });
m('CP7', 'Ông Cua Bối Rối', 2, 700, 700, [P.ssSelf(0.5)]);
s('CP8', 'Búng Tay', 'spell', 'normal', [P.x('mỗi bên mất nửa số quái (ngẫu nhiên); dùng khi đối thủ đông hơn', 600)], { note: '+20%: đã 1 bản/bộ. Toang và Hội AE hưởng lợi khi bị phá; theo dõi.' });
s('CP9', 'Cân Bằng Hoàn Hảo', 'spell', 'normal', [P.discardOpp(2)],
  { note: 'Đã áp (54fd704): bản cân bằng **số lá trên tay**, bỏ tối đa 2 lá, cần ≥1 quái và ≥1 lá khác trên tay, 1 bản/bộ. Bản chưa giới hạn là +170% (đối thủ bỏ tới 4). Còn +80%: chấp nhận vì là tuyệt chiêu 1 bản.' });
s('CP10', 'Mày Làm Gì Trong Đầm Lầy Của Tao?!', 'spell', 'field', [P.x('quái đối thủ triệu hồi đặc biệt −500 ATK (lâu dài)', 750), P.x('đối thủ không dùng Phép Sân', 100)],
  { text: '−500 → −400 ATK (+31%).', p: [P.x('quái đối thủ triệu hồi đặc biệt −400 ATK', 600), P.x('đối thủ không dùng Phép Sân', 100)] });
m('CP11', 'Chằn Tinh Có Nhiều Lớp', 7, 2700, 2300, [rep(P.x('tế 1 khi có Phép Sân Đầm Lầy', 500), 0.5), P.x('1 lần/lượt mất 700 ATK thay vì bị phá', 600)],
  { text: '2700/2300 → 2500/2000 (+24%).', atk: 2500, def: 2000 });
m('CP12', 'Big Chungus', 4, 1200, 1200, [P.x('tính là 8 sao cho Xyz — kho bài không có Xyz hạng 8', 0)],
  { text: '**Hiệu ứng chết:** không có quái Xyz hạng 8 nào (cao nhất R6). Đổi thành: "khi Xyz Summon quái Hội AE, lá này được tính là 2 nguyên liệu".', p: [P.x('tính là 2 nguyên liệu Xyz Hội AE', 400)] });
m('CP13', 'Feels Good Man', 4, 1600, 1100, [rep(P.heal(500), 1.5)]);
m('CP14', 'Ếch Buồn', 1, 200, 200, [rep(P.search(1), 0.7)]);
s('CP15', 'Nhưng Đó Không Phải Việc Của Tôi', 'spell', 'continuous', [P.x('miễn sát thương "cả hai người chơi"', 50), rep(P.draw(1), 0.9, 'khi đối thủ tự mất LP; ~30% lượt × 3')],
  { text: 'Ghi rõ "mất LP vì hiệu ứng của chính họ" **gồm cả trả LP làm chi phí** (Skill issue, Gáy sớm, Thẻ Đen, Ký Séc…); nếu không thì gần như không bao giờ kích hoạt.', note: 'Vẫn yếu: lá tech.', p: [P.x('miễn sát thương "cả hai người chơi"', 50), rep(P.draw(1), 1.2)] });
m('CP16', 'Mèo Cau Có', 3, 900, 1500, [rep(P.x('Nhanh: tự né + vô hiệu Phép', 450), 1.5), P.x('tag chéo', 100)],
  { text: 'Vô hiệu Phép lặp mỗi lượt trên quái 3 sao (+28%). 900/1500 → 800/1000.', atk: 800, def: 1000 });
m('CP17', 'Mèo Cầu Vồng Bánh Quy', 3, 1000, 1000, [P.x('đánh trực tiếp', 400), P.x('tự né sau khi đánh', 200)]);
m('CP18', 'Mèo Tom Cười Nham Hiểm', 4, 1600, 1000, [rep(P.negAttack(), 2, 'không giới hạn lượt')],
  { text: 'Không giới hạn: vô hiệu mọi đòn đánh vào quái Mèo = khoá Battle Phase đối thủ. Thêm 1 lần/lượt.', p: [rep(P.negAttack(), 1.5)] });
s('CP19', 'Kẻ Giả Mạo Chui Ống Thông Gió', 'trap', 'normal', [rep(P.x('loại bỏ quái hồi sinh', 550), 0.6)], { note: 'Lá tech (−40%), khắc chế Toang; giữ.' });
s('CP20', 'Phản Đối!', 'trap', 'counter', [rep(P.negAny(), 0.6, 'chain ≥2 khâu')]);
m('CP21', 'Người Nhện Chỉ Tay Nhau', 4, 1400, 1400, [P.ssDeck(), rep(P.untargetable(), 0.8)],
  { text: '1 lần triệu hồi thường ra 2 quái 4 sao = Xyz hạng 4 ngay (+18%). 1400/1400 → 1200/1200; hiệu ứng gọi bản sao 1 lần/lượt theo tên.', atk: 1200, def: 1200 });
sec('Mở rộng 03 — người thật (RP) và concert (CQ)');
s('RP1', 'Cần Cù Thì Bù Siêng Năng', 'spell', 'normal', [P.x('2 Tín chỉ', 300), rep(P.draw(1), 0.8)], { text: '2 → 1 Tín chỉ (+24%).', p: [P.x('1 Tín chỉ', 150), rep(P.draw(1), 0.8)] });
s('RP2', 'Bánh Mì Kẹp Phô Mai Lễ Hội VIP', 'spell', 'normal', [P.mill(1), rep(P.x('lấy lại chính quái Toang vừa gửi', 400), 0.4, '~40% là quái Toang'), rep(P.heal(500), 0.6)],
  { note: 'Phiên dedup đổi (20d4d5b): lấy lại chính quái Toang thay vì bốc 1. Hơi yếu (−23%) vì chỉ quái Toang mới tính; chấp nhận, có "1 lá/lượt".' });
m('RP3', 'Ngồi Chờ Một Mình', 4, 1200, 1600, [rep(P.draw(1), 0.8, '~40% lượt × 2')]);
// expansion-03 §3b (commit 9c04b86)
m('RP4', 'Bảnh Ơi', 4, 1600, 1200, [P.x('1 quái Hội AE khác thành 4 sao tới hết lượt (mở Xyz hạng 4)', 300)], { note: 'Phiên dedup đổi hiệu ứng (437cad9).' });
s('RP5', 'Cháo Gà Nguyên Lông', 'spell', 'normal', [P.x('bỏ 1 quái (với Toang là nhiên liệu)', -100), P.draw(1), rep(P.heal(500), 0.6)],
  { text: 'Yếu (−25%). Thay vế hồi 500 LP: nếu quái bỏ đi là quái Toang, gửi thêm 1 quái Toang từ bộ xuống mộ.', p: [P.x('bỏ 1 quái (với Toang là nhiên liệu)', -100), P.draw(1), rep(P.mill(1), 0.6)] });
s('RP6', 'Bugatti Màu Gì?', 'spell', 'normal', [P.x('cho xem 1 quái Tổng Tài', -50), rep(P.draw(1), 0.7, 'đối thủ huỷ được bằng cách lật 1 lá úp')],
  { text: 'Rất yếu (−44%). Bỏ vế cho đối thủ huỷ việc bốc bài.', note: 'Vẫn −30%: lá thay thế chính nó, giữ cho vui.', p: [P.x('cho xem 1 quái Tổng Tài', -50), P.draw(1)] });
m('RP7', 'Ảnh Thẻ Đẹp Trai Nhất Đồn', 4, 1700, 1100, [P.x('quái ATK ≤ lá này không đánh được nó', 300)]);
s('RP8', 'Giọng Trầm Bất Thường', 'spell', 'quickplay', [P.x('mượn tên 1 quái trên sân tới hết lượt', 300)],
  { note: 'Lá tech (−33%). Rủi ro combo: mượn tên làm nguyên liệu chỉ định ("Thì?" cho "Thì? :)", "Uno Reverse" cho Lật Kèo Vương). Theo dõi; nếu thành vấn đề thì thêm "không dùng tên mượn cho nguyên liệu".' });
m('RP9', 'Cười Mỉm Và Im Lặng', 3, 1100, 1300, [rep(P.x('bị nhắm: về thủ + bốc 1', 500), 0.4 * 1.5, '1 lần/lượt, khi bị nhắm')], { note: 'Phiên dedup đổi hiệu ứng (437cad9).' });
s('RP10', 'Bán Cho Tôi Cây Bút Này', 'spell', 'normal', [P.x('đối thủ chọn: đưa bạn 1 lá ngẫu nhiên / bạn bốc 2 (cả hai ≈ +2 lá chênh lệch)', 800)],
  { text: 'Vế nào cũng là +1 lá sạch (+60%). Đổi vế thứ hai thành "bạn bốc 2 lá rồi bỏ 1 lá"; đối thủ sẽ chọn vế đó.', p: [P.x('đối thủ chọn; thường là bạn bốc 2 bỏ 1', 500)] });
s('CQ1', 'Concert quốc gia', 'spell', 'normal', [rep(P.token(2, 150), 0.7, 'token 1 sao, không có Xyz hạng 1')],
  { text: 'Token 1 sao vô dụng cho Xyz (không có hạng 1) trong khi lượt đó chỉ được ra Xyz; sang lượt sau lại thành 2–3 nguyên liệu Link miễn phí. Đổi: token 3 sao (như "Thằng bạn"), không thể dùng làm nguyên liệu Link.', p: [rep(P.token(2, 300), 0.7)] });

// ═════════ expansion-04 (commit 6ede5f2) ═════════
sec('Mở rộng 04 — Túi Thần Kỳ (Doraemon)');
m('DO1', '"Doraemon Ơi!"', 2, 300, 300, [rep(P.search(1), 0.7 * 1.5, 'khi bị nhắm, 1 lần/lượt')],
  { text: 'Yếu (−29%): chỉ tìm bài khi bị nhắm. Thêm "khi được triệu hồi thường" vào điều kiện (chung giới hạn 1 lần/lượt).', p: [P.search(1), rep(P.search(1), 0.5)] });
m('DO2', 'Doraemon Lục Túi', 4, 1500, 1500, [rep(P.x('lật 1: Bảo Bối lên tay (~40%), không thì xuống mộ', 210), 1.5)]);
m('DO3', 'Nobita Ngủ Trong 0,93 Giây', 1, 0, 1200, [P.x('thế thủ không bao giờ chết do chiến đấu', 400), rep(P.heal(300), 2)],
  { text: 'Tường bất tử trên lá 1 sao (+64%). Chỉ không bị phá bởi chiến đấu **1 lần/lượt**; DEF 1200 → 1000.', def: 1000, note: 'Vẫn +29% vì ngân sách 1 sao nhỏ.', p: [P.battleInd1(), rep(P.heal(300), 2)] });
m('DO4', '"Của Mày Là Của Tao"', 5, 2100, 1500, [rep(P.x('cướp 1 Phép Duy trì/Trang bị', 600), 0.5)], { note: 'Gặp "Hợp Đồng Hôn Nhân" thì cướp luôn quái đang bị mượn; theo dõi.' });
s('DO5', 'Buổi Hoà Nhạc Của Chaien', 'spell', 'normal', [P.x('mọi quái về thế thủ, đối thủ không đổi thế lượt này', 500)]);
m('DO6', 'Xeko Khoe Đồ Chơi Mới', 3, 1000, 1000, [rep(P.x('không bị chọn tấn công', 300), 0.4), rep(P.x('gọi "Của Mày Là Của Tao" (5 sao) từ tay miễn phí', 500), 0.4, 'nếu có trên tay')], { note: 'Phiên dedup đổi hiệu ứng (437cad9).' });
s('DO7', 'Cánh Cửa Thần Kỳ', 'spell', 'quickplay', [P.ssDeck()],
  { text: 'Gọi quái từ bộ ở tốc độ Phép Nhanh (+33%). Đổi thành Phép Thường.', kind: 'Phép normal', budget: SPELL_TRAP.spell.normal, note: 'Vẫn +20%: lá trụ của mini-hệ.' });
s('DO8', 'Chong Chóng Tre', 'spell', 'equip', [P.x('đánh trực tiếp, nửa sát thương (~2 lượt)', 600)], { note: '+20%: chấp nhận.' });
s('DO9', 'Bánh Mì Trí Nhớ', 'spell', 'normal', [P.x('bốc 2, trả 1 lên đầu bộ', 550)]);
s('DO10', 'Cỗ Máy Thời Gian', 'spell', 'normal', [P.draw(1), P.x('xáo 3 lá mộ vào bộ', 50)]);
s('DO11', 'Đèn Pin Thu Nhỏ', 'spell', 'quickplay', [P.atkTurn(1000), P.x('coi là 1 sao', 100)]);
s('DO12', 'Bánh Rán', 'spell', 'equip', [P.atkSelf(800), rep(P.x('Lục Túi dùng 2 lần/lượt', 315), 0.4)], { text: '+800 → +500 ATK (+37%).', p: [P.atkSelf(500), rep(P.x('Lục Túi dùng 2 lần/lượt', 315), 0.4)] });
x('DO-E1', 'Nhóm Bạn Phố Nobita', 'Link-3', B.link(3), 2200, 0, [P.x('tìm 1 Bảo Bối từ bộ/mộ', 450), P.x('quái doraemon được chỉ tới miễn phá bởi hiệu ứng đối thủ', 300)]);
sec('Mở rộng 04 — nhân vật có bản quyền đợt 2 (CP22–CP48)');
s('CP22', 'Chân Lý Chỉ Có Một', 'spell', 'quickplay', [P.x('xem 1 lá úp', 150), rep(P.destroy(1), 0.4, 'nếu là Bẫy')], { note: 'Hơi yếu (−18%); Phép Nhanh rẻ, giữ.' });
m('CP23', 'Thần Chết Học Sinh Tiểu Học', 3, 1000, 1200, [P.x('bốc 1/quái bị phá lượt này, tối đa 2 (~1.2)', 480)]);
s('CP24', 'Ảnh Phân Thân', 'spell', 'quickplay', [P.x('1 token mượn tên + sao quái Hội AE (nguyên liệu Xyz)', 250)], { note: 'Phiên dedup đổi hiệu ứng (437cad9). Lá tech (−44%), cần token sẵn; giữ.' });
s('CP25', 'Chạy Kiểu Naruto', 'spell', 'quickplay', [P.atkTurn(500), P.x('miễn Bẫy chọn mục tiêu', 100)], { text: 'Yếu (−44%). +500 → +1000 ATK.', p: [P.atkTurn(1000), P.x('miễn Bẫy chọn mục tiêu', 100)] });
s('CP26', 'Thuật Thuyết Giáo', 'spell', 'normal', [P.x('khoá 1 quái về thủ tới hết lượt kế đối thủ', 500)]);
s('CP27', 'Điệu Nhảy Hợp Thể', 'spell', 'fusion', [P.x('Dung hợp cho mọi hệ (nguyên liệu cùng sao)', 400)],
  { text: 'Điểm thấp nhưng rủi ro là **mở Fusion cho mọi hệ** (Brainrot vat+do 4 sao, Thì? Max cấp, Anti-fan cứng, Thắt Lưng Và Dép Lào, Cặp Đôi Ngôn Tình). Thêm: "lượt này bạn chỉ có thể triệu hồi đặc biệt từ Extra Deck quái Fusion" và mỗi lượt 1 lá có tên này. Không cần ràng buộc cùng hệ (nguyên liệu cùng sao đã chặn "Thì? :)" 4+1 sao và Lật Kèo Vương 5+7 sao).', p: [P.x('Dung hợp cho mọi hệ (nguyên liệu cùng sao)', 400), P.x('lượt này Extra chỉ ra Fusion', -50)] });
s('CP28', 'Đậu Thần', 'spell', 'quickplay', [P.heal(1000), P.x('xoá giảm chỉ số', 150)]);
m('CP29', 'Kiếm Sĩ Lạc Đường', 5, 2300, 1200, [P.x('đối thủ chọn mục tiêu tấn công', -300)]);
m('CP30', 'Mr. Bean Chép Bài', 3, 1000, 1000, [P.reveal(), rep(P.ssHand(), 0.6)]);
s('CP31', 'Banana!', 'spell', 'normal', [P.token(3, 150)], { note: '3 token = 3 vật tế cho Tổng Tài / 3 nguyên liệu Xyz hạng 1 (không có); giữ.' });
s('CP32', 'Đèn Đỏ Đèn Xanh', 'spell', 'continuous', [rep(P.destroy(1), 1.5, '½ phá quái tấn công đầu tiên, ~3 lượt')],
  { text: 'Phá quái đối thủ mỗi lượt 50% (+27%). Sấp: vô hiệu đòn tấn công và đổi quái đó sang thế thủ (thay vì phá).', p: [rep(P.x('chặn + về thủ', 450), 1.5)] });
s('CP33', 'Kẹo Đường Dalgona', 'spell', 'normal', [P.x('đoán đúng loại (~50%): thêm lá đó', 225), P.x('đoán sai: mất 500 LP', -63)],
  { text: 'Phiên dedup đổi (437cad9), nhưng bản mới rất yếu (−68%): nửa số lần mất lá mà không được gì. Thêm: "Dù đúng hay sai, sau đó bạn bốc 1 lá."', p: [P.draw(1), P.x('đoán đúng loại (~50%): thêm lá đó', 225), P.x('đoán sai: mất 500 LP', -63)] });
m('CP34', '"Tôi Có Thể Làm Cả Ngày"', 4, 1500, 1700, [rep(P.atkSelf(800), 0.5, 'khi đang thua, ½ chênh lệch LP, tối đa +1000')], { note: 'Phiên dedup đổi hiệu ứng (437cad9); đề xuất hạ DEF trước đó không còn cần.' });
s('CP35', 'Avengers, Tập Kết!', 'spell', 'normal', [P.recover(2)],
  { text: 'Phiên dedup đổi (437cad9) thành lấy 2 quái từ mộ: +40%. Thêm 1 quái; nếu bạn không điều khiển quái, thêm tối đa 2.', p: [P.recover(1), rep(P.recover(1), 0.5)] });
s('CP36', 'Cú Tát Của Người Dơi', 'trap', 'counter', [rep(P.x('vô hiệu 1 lá đốt', 600), 0.5), P.burn(500)], { note: '+20%: lá khắc chế Cà Khịa; chấp nhận.' });
s('CP37', 'Chúng Ta Sống Trong Một Xã Hội', 'spell', 'continuous', [rep(P.burn(500), 1.5, 'chỉ khi bị đối thủ phá bằng hiệu ứng')],
  { text: 'Yếu (−31%). Tính cả khi bị phá bởi chiến đấu.', p: [rep(P.burn(500), 2.4)] });
s('CP38', 'Ta Chọn Ngươi!', 'spell', 'normal', [P.ssHand(), P.x('không tấn công', -50)], { note: 'Yếu (−40%) có chủ đích: lá gọi quái chung cho mọi hệ dễ thành mắt xích combo.' });
m('CP39', 'Vịt Đau Đầu', 2, 600, 800, [rep(P.discardOpp(1), 0.8)]);
s('CP40', 'Lại Thất Bại Rồi!', 'trap', 'normal', [P.x('quái Toang chết trận về tay', 300)], { text: 'Yếu (−45%). Đổi thành Bẫy Duy trì, 1 lần/lượt.', kind: 'Bẫy continuous', budget: SPELL_TRAP.trap.continuous, p: [rep(P.x('quái Toang chết trận về tay', 300), 2)] });
m('CP41', 'Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước', 4, 1600, 1200, [rep(P.pos(), 1.5)]);
s('CP42', '"Nah, I\'d Win"', 'spell', 'quickplay', [P.x('thắng 1 trận đấu với quái mạnh hơn', 550), P.x('mất quái đó ở End Phase', -400)],
  { text: 'Rất yếu (−67%). Ở End Phase: ATK quái đó còn một nửa ("bị chém đôi") thay vì gửi xuống mộ.', p: [P.x('thắng 1 trận đấu với quái mạnh hơn', 550), P.x('ATK còn một nửa', -200)] });
s('CP43', 'Bành Trướng Lãnh Địa', 'spell', 'field', [P.x('phá mọi Phép Sân khác', 200), P.x('khoá hiệu ứng quái đối thủ lượt kích hoạt', 500), P.atkTeam(200)],
  { text: 'Khoá hand trap cả lượt + tăng ATK lâu dài (+32%). Bỏ vế +200 ATK.', p: [P.x('phá mọi Phép Sân khác', 200), P.x('khoá hiệu ứng quái đối thủ lượt kích hoạt', 500)] });
s('CP44', 'Lùi Vào Bụi Cây', 'spell', 'quickplay', [P.x('úp lại 1 quái của mình (né + dùng lại hiệu ứng Lật)', 300)], { note: 'Lá tech (−33%); giữ.' });
s('CP45', 'Wubba Lubba Dub Dub', 'spell', 'normal', [rep(P.search(1), 0.5, 'nhận ≥2000 sát thương lượt trước'), P.heal(500)],
  { text: 'Yếu (−30%). Ngưỡng 2000 → 1000 sát thương.', p: [rep(P.search(1), 0.75), P.heal(500)] });
m('CP46', 'Gấu Mặc Vest', 4, 1400, 1400, [rep(P.atkSelf(1000), 0.4), P.x('tag chéo', 100)]);
s('CP47', 'Vài Tiếng Sau…', 'spell', 'quickplay', [P.x('+2 counter hoặc cho 1 lá có thời hạn hết hạn ngay', 300)], { note: 'Phiên dedup đổi hiệu ứng (437cad9). Lá tech (−33%): mạnh khi ghép Stonks, Ván này tui gánh, Aura Farming, Hợp Đồng Hôn Nhân; giữ, theo dõi.' });
s('CP48', 'Ôi Không…', 'trap', 'normal', [P.x('chặn đòn trực tiếp bằng cách phá quái tấn công', 850)],
  { text: 'Khi bị đánh trực tiếp bạn thường không có quái, nên vế "phá 1 quái của bạn" không tốn gì (+55%). Đổi: phá quái đó, rồi **bạn** nhận 1000 sát thương (đối thủ không nhận).', p: [P.x('chặn đòn trực tiếp bằng cách phá quái tấn công', 850), P.pay(1000)] });

// ═════════ expansion-05 (commit c3816fa): trend cuối 11/2026 — đề xuất đã áp ở 896c5c1 ═════════
sec('Mở rộng 05 — trend cuối 11/2026 (TN)');
m('TN1', 'Ở Thị Trấn Này Ai Cũng Đi Quẩy Trừ Tôi', 3, 1000, 1200, [rep(P.search(1), 0.5 * 1.5, 'chỉ khi là quái duy nhất, 1 lần/lượt'), P.x('tag chéo', 100)],
  { note: 'Phiên dedup đổi (28e7536): bỏ +1500 ATK, thành lá tìm Hội AE 3 sao. Combo cũ với "Huss Huss Huss" (2800 ATK, đánh 2 lần) không còn.' });
s('TN2', 'Huss Huss Huss', 'spell', 'quickplay', [rep(P.atkTurn(300), 3), rep(P.x('TN1 đánh 2 lần', 600), 0.2)]);
s('TN3', 'Lucia Will Appreciate This', 'spell', 'continuous', [rep(P.draw(2), 0.6, 'cần 3 lượt dùng Phép Thường')],
  { text: 'Yếu (−26%), chậm. Cần 2 counter thay vì 3.', p: [rep(P.draw(2), 0.8)] });
s('TN4', 'Đám Tang Giả Để Nghỉ Làm Chơi GTA 6', 'spell', 'normal', [P.x('né 1 lượt + nhiên liệu mộ', 150), P.ssGY(1), P.x('+500 ATK', 50)],
  { text: '**Lỗi luật:** quái Pendulum Lật Kèo rời sân thì về Extra Deck ngửa, không vào mộ, nên vế "triệu hồi từ mộ" thất bại với gần như cả hệ Lật Kèo. Sửa: "triệu hồi đặc biệt quái đó từ mộ hoặc Extra Deck ngửa".', note: '+30%: chấp nhận vì quái biến mất trọn 1 lượt (không chặn, không làm nguyên liệu).' });
s('TN5', 'What Was General Grant Doing On The Thermostat?', 'trap', 'continuous', [P.untargetable(), P.x('không bị phá (cả chiến đấu lẫn hiệu ứng), lâu dài', 700)],
  { text: 'Quái ≤2 sao bất tử + né mục tiêu = tường vĩnh viễn (+54%); ghép "Burbaloni Luliloli" (đối thủ không được đánh quái Brainrot khác) hoặc "Nobita Ngủ" là khoá Battle Phase. Chỉ "không bị phá bởi **hiệu ứng**" (vẫn chết khi chiến đấu).', p: [P.untargetable(), P.effInd()] });
s('TN6', 'I Got So Mad', 'spell', 'quickplay', [P.x('đồng xu: phá 1 lá / đốt 100', 305)], { text: 'Yếu (−32%). Sấp: 100 → 500 sát thương.', p: [P.x('đồng xu: phá 1 lá / đốt 500', 425)] });
s('TN8', 'Remember November 2026 Is Coming', 'spell', 'continuous', [rep(P.recover(1), 0.7, 'chậm 3 lượt')],
  { text: 'Rất yếu (−62%). Lấy lại ở Standby thứ **2**, được chọn tối đa **2** lá trong mộ.', p: [rep(P.recover(2), 0.8)] });
m('TN9', 'Hôn Mê Sau Bữa Tối Lễ Tạ Ơn', 4, 1200, 2000, [P.x('không đánh lượt ra sân', -50), rep(P.x('quái đánh vào nó bị cấm đánh lượt sau', 300), 0.5 * 1.5)], { note: 'Phiên dedup đổi hiệu ứng (28e7536).' });
s('TN10', 'Sơn Tùng Cũng Phải Xuống Đường Marketing Nhạc', 'spell', 'normal', [P.x('công khai tay', -100), P.x('đặt 1 quái chọn từ bộ lên đầu bộ (= bốc nó lượt sau)', 350)],
  { text: 'Phiên dedup đổi (28e7536): không còn gọi quái, nên đề xuất cũ bỏ. Bản mới rất yếu (−50%): mất 1 lá, công khai tay, chỉ để "bốc trước" 1 quái. Bỏ vế cho xem tay; đặt lá đó lên đầu bộ rồi bốc 1 lá.', p: [P.search(1)] });
s('TN11', 'Được Rồi Đi Thôi', 'spell', 'quickplay', [P.x('Battle Phase thứ hai cho quái Hội AE chưa đánh (vd. vừa Xyz ở Main 2)', 400)], { note: 'Phiên dedup đổi hiệu ứng (28e7536); đề xuất +500 ATK cũ bỏ.' });
s('TN12', 'Một Ngày Trăm Họ, Một Đời Đôi Ta', 'spell', 'quickplay', [rep(P.x('+1000 ATK cho quái còn lại', 450), 0.5)],
  { text: 'Rất yếu (−50%). Quái còn lại cũng không bị phá cho tới hết lượt đó.', p: [rep(P.x('+1000 ATK và không bị phá cho quái còn lại', 850), 0.5)] });
m('TN13', 'Thả Tim Bằng Cơ Bắp', 4, 1700, 900, [rep(P.x('trả 500: +1000 ATK tới hết lượt', 175), 1.5)]);
s('TN14', 'Khoe Profile Trong Một Bức Ảnh', 'spell', 'normal', [P.x('cho xem 1 quái', -50), P.search(1)],
  { text: '**Rủi ro bộ Phong Ấn:** 5 mảnh đều 1 sao, nên cho xem 1 mảnh là tìm được mảnh khác (3 bản = tìm 3 mảnh). Thêm: không thể thêm lá có giới hạn 1 bản; mỗi lượt 1 lá có tên này.', note: 'Điểm thấp nhưng sửa vì combo, không vì điểm.' });
s('TN15', 'Philomena Cunk Hỏi', 'trap', 'counter', [P.x('đối thủ chọn: tự vô hiệu (750) / bạn bốc 2 (800) → ≥750', 750)],
  { text: 'Vế nào cũng có lợi (+50%). Thêm chi phí trả 1000 LP; giữ hai vế.', p: [P.x('đối thủ chọn: tự vô hiệu / bạn bốc 2', 750), P.pay(1000)] });

// ═════════ expansion-06 (commit ddd270c): Pinterest — đề xuất đã áp ở 6032c6b ═════════
sec('Mở rộng 06 — Pinterest (PT)');
m('PT1', 'Thần Ngu Dốt', 2, 600, 800, [rep(P.x('chặn đòn đánh vào nó + về thủ', 300), 1.5)]);
s('PT2', 'Tạ Ơn Hoàng Thượng', 'spell', 'quickplay', [rep(P.x('hồi 1000 + bốc 1', 650), 0.7, 'cần Hoàng Thượng / Synchro Mèo')]);
m('PT3', 'Thần Lĩnh Chỉ', 3, 1000, 1200, [P.search(1)]);
m('PT4', 'Mèo Thỉnh Kinh', 3, 900, 900, [rep(P.ssHand(), 0.5)], { note: 'Hơi yếu (−20%): Tuner của mini-bộ 4 lá; giữ.' });
s('PT5', 'Thí Chủ Né Ra', 'trap', 'normal', [rep(P.x('phá quái tấn công', 850), 0.4, 'chỉ quái ATK ≤1500')],
  { text: 'Yếu (−38%): ít quái đáng sợ có ATK ≤1500. Ngưỡng 1500 → 1900.', p: [rep(P.x('phá quái tấn công', 850), 0.6)] });
m('PT6', 'Siêu Bá Khí', 4, 1800, 1000, [P.pos()]);
s('PT7', 'Cảnh Tượng Thực Tế Khi Đi Học', 'spell', 'continuous', [rep(TC(1), 1.5, 'chỉ khi đối thủ đông hơn')],
  { text: 'Rất yếu (−65%). Mỗi Standby đặt 1 Tín chỉ; nếu đối thủ điều khiển nhiều quái hơn thì đặt 2.', p: [rep(TC(1), 3), rep(TC(1), 1.5)] });
m('PT8', 'Tôi Bị Ngu, Đừng Bắt Tôi Làm Gì', 3, 0, 1800, [P.x('chống bỏ bài từ tay', 200)], { note: 'Lá tech (−42%): tường + khắc chế bỏ bài (Còn cái nịt, Tam Giác Biết Tuốt); giữ.' });
s('PT9', 'Làm Ơn Đừng Làm Vậy', 'trap', 'counter', [P.pay(1000), rep(P.negAny(), 0.4, 'chỉ lá phá ≥2 lá')],
  { text: 'Rất yếu (−90%): trả 1000 LP cho lá rất hẹp. Bỏ chi phí, và phá luôn lá đó.', note: 'Vẫn yếu: lá tech chống phá hàng loạt.', p: [rep(P.x('vô hiệu + phá lá phá hàng loạt', 800), 0.4)] });
s('PT10', 'Hiểu Rồi! Đừng Nói Nữa', 'trap', 'continuous', [P.x('cấm đối thủ dùng 1 tên lá đã có trong mộ họ (còn ≤2 bản)', 400)],
  { text: 'Phiên dedup đổi (e1ac871) sang khoá theo tên lá trong mộ; bản mới yếu (−38%) vì chỉ khoá được lá đối thủ đã dùng hết 1 bản. Cho phép tuyên bố tên 1 lá trong mộ **hoặc ngửa trên sân** của đối thủ.', p: [P.x('cấm đối thủ dùng 1 tên lá đang thấy (mộ hoặc sân)', 550)] });
s('PT11', 'Nước Đi Hay Đấy', 'trap', 'normal', [rep(P.search(1), 0.6, 'phải cùng loại, đối thủ phải tìm bài')],
  { text: 'Rất yếu (−51%). Đổi thành Bẫy Duy trì, 1 lần/lượt.', kind: 'Bẫy continuous', budget: SPELL_TRAP.trap.continuous, p: [rep(P.search(1), 0.6 * 2)] });
s('PT12', 'Ghi Âm Thử Giọng Hát Của Mình Xong Đem Ra Nghe', 'spell', 'normal', [P.burn(-500 / 0.6 * 0.25), P.draw(2)],
  { text: 'Gần như "bốc 2" miễn phí (+35%), lại là máy đào bài cho bộ Phong Ấn. Tự nhận 500 → 1000 sát thương; mỗi lượt 1 lá có tên này.', p: [P.x('tự nhận 1000', -250), P.draw(2)] });
s('PT13', 'Uống Miếng Nước Đi Rồi Sủa Tiếp', 'trap', 'normal', [rep(P.x('1 quái Cà Khịa +1000 ATK tới hết lượt sau', 450), 0.6, 'cần đối thủ đốt máu')],
  { text: 'Phiên dedup đổi (e1ac871) thành +1000 ATK; bản mới rất yếu (−51%): bẫy 1 lần, điều kiện hẹp. Thêm: "rồi bạn bốc 1 lá".', p: [rep(P.x('1 quái Cà Khịa +1000 ATK tới hết lượt sau + bốc 1', 850), 0.6)] });
s('PT14', 'Đùa Tí, Làm Gì Căng', 'spell', 'quickplay', [P.x('cả lượt không ai nhận sát thương chiến đấu', 500)],
  { note: 'Không quá mạnh (+11%): quái vẫn bị phá trong chiến đấu, chỉ chặn sát thương, và áp cho cả hai bên. Giữ.' });
m('PT15', 'Người Đẳng Cấp Không Chấp Kẻ Tầm Thường', 6, 2400, 1800, [P.x('miễn hiệu ứng quái ≤4 sao của đối thủ', 300)]);
s('PT16', 'Đấm Làm Đau Con Hả? Cho Chừa Luôn', 'spell', 'quickplay', [rep(P.destroy(1), 0.5, 'chỉ Phép Sân / Duy trì')], { note: 'Lá tech (−39%); giữ.' });
m('PT17', 'Nước Ngoài Có Ma Cà Rồng, Việt Nam Có Ma Cà Mèo', 4, 1600, 1000, [rep(P.heal(800), 1.5)]);
m('PT18', 'Mày Nói J Cơ??', 4, 1700, 800, [P.x('phá Phép nhắm vào nó', 300)]);
s('PT19', 'Nói Thế Thì Chịu', 'spell', 'quickplay', [rep(P.x('bỏ cả tay (~2 lá) để bốc 3', 600), 0.4, 'chỉ khi LP ≤1000')],
  { text: 'Phiên dedup đổi (e1ac871): không còn cứu khỏi thua, nên đề xuất 1 bản/bộ cũ là vì lý do khác (đã áp). Bản mới yếu (−47%) vì LP ≤1000 hiếm khi còn kịp dùng. Ngưỡng 1000 → 2000 LP.', p: [rep(P.x('bỏ cả tay (~2 lá) để bốc 3', 600), 0.6)] });
m('PT20', 'Kiến Thức Kì Quái Này Đã Được Tiếp Thu', 3, 1000, 1200, [P.banishGY(1), TC(2)]);
s('PT21', 'Ọe Ọe Ọe Tao Ói Nè', 'spell', 'normal', [P.draw(2), P.discardSelf(2), P.x('2 lá vào mộ (nhiên liệu Toang)', 300)]);
m('PT22', 'Tuổi Trẻ Vô Tư Năm Ấy… Giờ Vô Dụng', 4, 2000, 1000, [P.x('−500 ATK mỗi lượt', -300), rep(P.draw(2), 0.9)], { text: 'ATK 2000 → 1800 (+17%).', atk: 1800 });
m('PT23', 'Ái Chà Chà', 2, 700, 700, [rep(P.burn(500), 0.9)]);
m('PT24', 'Im Lặng Không Phải Tôi Hiền Mà Là Bạn Chưa Đủ Tư Cách Để Làm Phiền Đến Tôi', 4, 1500, 1500, [P.x('không bị chọn tấn công khi có quái khác', 300)]);
s('PT25', 'Tôi Bị Xay Mê Vẻ Đẹp Của Em', 'spell', 'equip', [P.x('1 quái đối thủ không đánh được quái Tổng Tài', 300)],
  { text: 'Yếu (−40%). Thêm: quái đó cũng không thể kích hoạt hiệu ứng chọn mục tiêu quái Tổng Tài.', p: [P.x('1 quái đối thủ không đánh / không nhắm quái Tổng Tài', 500)] });
m('PT26', 'Sì Trét', 3, 800, 1400, [P.x('hồi 300/Tín chỉ bỏ ra (~4)', 300)]);
m('PT27', 'Mèo VN', 3, 1100, 1100, [rep(P.ssHand(), 0.6), P.x('tag chéo', 100)]);

// ═════════ expansion-07 (commit 94dfffe): Bộ Tộc Mixi, CKG, PT28–29 — đề xuất chưa áp ═════════
const DN = (n = 1) => it(`${n} Donate`, 150 * n); // 1 Donate ≈ 1 Tín chỉ: 2 = bốc 1, 3 = loại bỏ 1 lá
sec('Mở rộng 07 — Bộ Tộc Mixi');
m('MX1', 'Hí Anh Em', 3, 1000, 1000, [P.search(1), rep(P.draw(1), 0.5, 'nếu bỏ Battle Phase')]);
m('MX2', 'Alo Vũ Hả Vũ?', 4, 1500, 1200, [P.ssHand()]);
s('MX3', 'Sợ Quá Sợ Quá, Phải Ban Nó Thôi', 'trap', 'counter', [P.x('vô hiệu triệu hồi HOẶC hiệu ứng quái', 700), P.x('loại bỏ lá đó', 100), P.x('bỏ 3 Donate', -450)],
  { text: 'Phiên dedup đổi chi phí thành chỉ bỏ 3 Donate (5bb7503): giờ hơi yếu (−30%) và chết khi chưa có Donate. Chi phí 3 → **2** Donate (đã áp ở d303137).', p: [P.x('vô hiệu triệu hồi HOẶC hiệu ứng quái', 700), P.x('loại bỏ lá đó', 100), P.x('bỏ 2 Donate', -300)] });
m('MX4', 'Tưởng Thế Là Kinh À', 4, 1700, 900, [rep(P.atkSelf(800), 0.3 * 1.5, 'khi đối thủ ra quái ≥2000')]);
s('MX5', 'Mày Tới Số Rồi À!!!', 'spell', 'equip', [P.atkSelf(700), P.x('quái bị phá trong chiến đấu bị loại bỏ', 100)], { note: '+18%: Phép Trang bị chỉ cho Mixi; chấp nhận.' });
s('MX6', 'Ném Dép', 'spell', 'quickplay', [P.atkTurn(1000), P.x('tuỳ chọn: bỏ 3 Donate loại bỏ quái đó', 100)]);
m('MX7', 'Tộc Trưởng Say Hi', 2, 500, 500, [DN(1)], { text: 'Yếu (−31%). 500/500 → 800/600.', atk: 800, def: 600 });
m('MX8', 'Tộc Trưởng Há Hốc Mồm', 3, 1100, 1100, [rep(DN(1), 0.75, 'khi đối thủ dùng Bẫy, 1 lần/lượt')]);
m('MX9', 'Tộc Trưởng Like Mạnh', 4, 1500, 1300, [rep(P.atkTurn(300), 4, '~2 lần hồi máu × 2 quái')]);
s('MX10', 'Hăm Tơ Bán Khô Gà', 'spell', 'normal', [P.heal(1000), DN(1)], { note: 'Hơi yếu (−20%) riêng lẻ, nhưng mỗi lần hồi máu còn kích Phòng Stream (+Donate) và Like Mạnh (+ATK); giữ.' });
s('MX11', 'Phòng Stream Của Tộc Trưởng', 'spell', 'field', [rep(DN(1), 4.5, 'tối đa 2 lần/lượt × 3 lượt'), P.atkTeam(300)],
  { text: 'Máy Donate tới 2 lần mỗi lượt (+41%): đủ 3 Donate mỗi 2 lượt là loại bỏ được 1 lá. Tối đa **1** lần mỗi lượt.', p: [rep(DN(1), 3), P.atkTeam(300)] });
s('MX12', 'Donate Đi Anh Em', 'spell', 'quickplay', [P.x('đổi Donate lấy bài (giá Donate tính ở lá tạo Donate)', 300)], { note: 'Lá tiêu Donate (−33%); giữ.' });
s('MX13', 'Vui Vẻ Không Quạu Nha', 'spell', 'continuous', [rep(P.x('lần đốt đầu mỗi lượt thành hồi nửa', 430), 1.5)]);
s('MX14', 'Chúng Tôi Không Làm Gì Sai Cả', 'trap', 'normal', [rep(P.negMon(), 0.6), P.heal(500)]);
s('MX15', 'Kệ Đi', 'spell', 'quickplay', [P.x('vô hiệu 1 Phép/Bẫy Duy trì 1 lượt', 250), DN(1)]);
m('MX16', 'Nghèo Nhưng Không Hèn', 4, 1400, 1600, [rep(P.effInd(), 0.5, 'khi đang thua')]);
s('MX17', 'Âu Mài Gót', 'spell', 'quickplay', [P.heal(1000), P.x('kích Donate / Like Mạnh', 100)], { note: 'Yếu (−22%); lá kích hoạt hồi máu cho hệ, giữ.' });
s('MX18', 'Tộc Trưởng Hoá Thần Tài', 'spell', 'continuous', [rep(P.heal(300), 4), rep(DN(1), 2, 'kích Phòng Stream')]);
s('MX19', 'Thà Để Mồ Hôi Rơi Trên Sách Còn Hơn Nước Mắt Rơi Trên Bài Thi', 'spell', 'normal', [P.x('2 Tín chỉ hoặc bốc 1 (có Mixi)', 400)], { note: 'Lá nối hệ (−20%); giữ.' });
s('MX20', 'Anh Em Bộ Tộc', 'spell', 'normal', [P.token(2, 250)]);
x('MX-E1', 'Mod Bộ Tộc', 'Link-1', B.link(1), 800, 0, [rep(P.x('bỏ 1 Donate: vô hiệu hiệu ứng nhắm quái Mixi', 210), 1.5)]);
x('MX-E2', 'Bộ Tộc MixiGaming', 'Link-2', B.link(2), 1500, 0, [DN(2)], { text: 'Yếu (−18%). ATK 1500 → 1700.', atk: 1700 });
x('MX-E3', 'Mixi City', 'Link-3', B.link(3), 2300, 0, [P.x('quái Mixi được chỉ tới không chết do chiến đấu', 300), rep(P.x('bỏ 2 Donate: loại bỏ 1 Phép/Bẫy', 250), 1.5)]);
x('MX-E4', 'Tộc Trưởng', 'Link-4', B.link(4), 2800, 0, [P.x('+100/Donate (~4)', 280), rep(P.x('bỏ 3 Donate: loại bỏ 1 lá', 200), 1.5)],
  { text: 'Yếu (−23%) cho Link-4 trùm hệ. ATK 2800 → 3000; loại bỏ chỉ tốn 2 Donate.', atk: 3000, p: [P.x('+100/Donate (~4)', 280), rep(P.x('bỏ 2 Donate: loại bỏ 1 lá', 350), 1.5)] });
x('MX-E5', 'Hí Anh Em, Hẹn Mai Live', 'Link-2', B.link(2), 1400, 0, [rep(P.x('rời sân: lấy lại 1 quái Mixi + 1 Donate', 500), 0.8)], { text: 'Yếu (−18%). ATK 1400 → 1600.', atk: 1600 });
sec('Mở rộng 07 — CKG (Chicken Gang)');
m('CKG2', 'Sangtraan Phán Xét Bạn', 4, 1700, 1000, [P.x('xem 1 lá úp', 150), rep(P.destroy(1), 0.3, 'nếu là Phép')]);
s('CKG1', 'Đưa Tiền Đây', 'spell', 'normal', [P.burn(500), P.heal(500), rep(P.x('gấp đôi nếu có Sangtraan', 425), 0.4)], { note: '+19%: hút máu là trục chính của hệ; chấp nhận.' });
m('CKG3', 'Angseng', 4, 1300, 1300, [P.ssSelf(0.4)]);
m('CKG4', 'Nếu Mày Nhảy Thì Tao Nhảy', 4, 1500, 1300, [rep(P.ssHand(), 0.7)]);
m('CKG5', 'Remind Pikachu', 4, 1400, 1400, [rep(P.search(1), 0.8)]);
s('CKG6', 'Lửa', 'spell', 'quickplay', [P.burn(600), P.heal(300)]);
s('CKG7', 'Giận Dữ', 'trap', 'normal', [P.burn(800), P.heal(400)]);
m('CKG8', 'Absolute Freaky', 4, 1600, 1100, [P.pos()]);
s('CKG9', 'Bé Ngoan Đích Thực — Không Bao Giờ Đòi Intro', 'spell', 'quickplay', [P.x('Xyz Summon giữa Battle Phase', 500)]);
m('CKG10', 'Tôi Nhận Ra Mình Dễ Bị Lợi Dụng… Bỗng Nhớ Ra Mình Vô Dụng', 2, 500, 500, [P.x('tính là 2 nguyên liệu Xyz 4 sao', 600), rep(P.draw(1), 0.8, 'khi được tháo'), P.x('tag chéo', 100)],
  { text: '1 lá 2 sao = 2 nguyên liệu Xyz hạng 4, lại bốc bài khi bị tháo (+36%). Bỏ vế bốc 1.', p: [P.x('tính là 2 nguyên liệu Xyz 4 sao', 600), P.x('tag chéo', 100)] });
m('CKG11', 'I Have Two Sides', 4, 1400, 1400, [P.x('4 hoặc 8 sao cho Xyz — kho bài không có Xyz hạng 8', 0)],
  { text: '**Hiệu ứng chết** (như Big Chungus): không có quái Xyz hạng 8. Đổi thành "tính là 3 sao hoặc 4 sao", mở cả Xyz hạng 3 (Hội AE).', p: [P.x('3 hoặc 4 sao cho Xyz', 300)] });
s('CKG12', 'Quá Vô Đạo Bất Lương, Dừng Lại Đi, Quá Khủng Khiếp', 'trap', 'counter', [P.negSummon(), P.x('chỉ quái Extra Deck', 100), P.x('tháo 1 nguyên liệu Xyz CKG', -300)], { note: 'Đã áp (c245517) với chi phí tháo 1 nguyên liệu Xyz CKG thay cho trả 1000 LP: tương đương (0%), ổn.' });
s('CKG13', 'Đâu, Thằng Nào Chọc Đàn Em Của Tao?', 'trap', 'normal', [P.ssHand(), P.x('đổi mục tiêu tấn công', 300)], { note: '+18%. Gần trùng hiệu ứng với CKG17 (cùng gọi quái CKG từ tay rồi đổi mục tiêu); nên để phiên dedup xét.' });
m('CKG14', 'Longaoden Shocked', 4, 1700, 900, [rep(P.x('bị nhắm: hút 400', 340), 0.6)]);
s('CKG15', 'Anh Long Ẩm Thực', 'spell', 'normal', [P.heal(800), rep(P.x('thành nguyên liệu Xyz', 300), 0.6)], { note: 'Hơi yếu (−24%); lá hồi máu + nguyên liệu, giữ.' });
s('CKG16', 'Idol Giới Trẻ À', 'spell', 'quickplay', [rep(P.atkTurn(800), 1.5)], { note: 'Hơi yếu (−20%); giữ.' });
s('CKG17', 'Remind Sau Lưng Anh Kìa..', 'trap', 'normal', [rep(P.destroy(1), 0.7, 'Phép/Bẫy, khi bị tấn công và có quái CKG')], { note: 'Phiên dedup đổi (c245517): hết trùng CKG13. Hơi yếu (−30%) nhưng là bẫy gỡ Phép/Bẫy; giữ.' });
s('CKG18', 'Bạn Có Thấy Sangtraan Đẹp Trai, Thân Thiện…', 'trap', 'normal', [rep(P.draw(2), 0.5, 'hai bên chọn kín trùng nhau')], { note: 'Phiên dedup đổi (c245517). Hơi yếu (−27%), là lá may rủi; giữ.' });
s('CKG19', 'Tư Liệu Hiếm', 'spell', 'normal', [P.recover(1)], { text: 'Yếu (−30%). Nếu bạn điều khiển quái Xyz CKG, thêm tối đa 2.', p: [P.recover(1), rep(P.recover(1), 0.5)] });
s('CKG20', 'Gà Nhà', 'spell', 'normal', [P.token(2)], { text: '1 lá = 2 nguyên liệu Xyz hạng 4 (+20%), cùng khuôn "Gọi Sen". Thêm: lượt này chỉ triệu hồi đặc biệt từ Extra Deck quái Xyz CKG.', p: [P.token(2), P.x('Extra chỉ ra Xyz CKG', -100)] });
x('CKG-E1', 'Chicken Gang', 'Xyz R4', B.xyz(4), 2400, 2000, [rep(P.x('tháo 1: hút 500', 425), 1.5)]);
x('CKG-E2', 'CKG But Weezer', 'Xyz R4 (3 ng.liệu)', B.xyz(4, 3), 2500, 2200, [rep(P.destroy(1), 0.9 * 2, 'chỉ Phép/Bẫy'), P.x('miễn phá khi 4 nguyên liệu khác tên', 100)], { note: 'Yếu trên giấy vì công thức 3 nguyên liệu (xem budget.md); giữ.' });
x('CKG-E3', 'Sangtraan Đại Ca', 'Xyz R4', B.xyz(4), 2600, 2000, [P.x('+300/nguyên liệu (~2)', 420), P.x('tháo 2: 1 quái yếu hơn còn nửa ATK 1 lượt', 300)], { note: 'Phiên dedup đổi (c245517): không còn cướp quái.' });
x('CKG-E4', 'CKG Mất Chất', 'Xyz R2', B.xyz(2), 1200, 1200, [rep(P.draw(1), 2)], { text: 'Xyz 2 sao bốc 2 lá (+18%). 1200/1200 → 1000/1000.', atk: 1000, def: 1000 });
x('CKG-E5', 'Chiến Thắng Bữa Tối Gà', 'Xyz R4 (3 ng.liệu)', B.xyz(4, 3), 2800, 1800, [rep(P.x('tháo 1: đánh thẳng lượt này', 900), 1.5), P.x('nhân đôi sát thương trực tiếp khi đối thủ ≤2000 LP', 0)],
  { text: '**Vế nhân đôi thừa:** đối thủ ≤2000 LP thì 2800 sát thương trực tiếp đã đủ hạ gục. Combo bạn lo (CKG1/CKG6 hút máu rồi kết liễu) thật ra nằm ở vế "tháo 1: đánh thẳng" — mỗi lượt 2800 không chặn được, 3 lượt liền. Đề xuất: bỏ vế nhân đôi; vế đánh thẳng 1 lần/lượt và lượt đó các quái khác của bạn không tấn công.', note: 'Điểm thấp trên giấy (công thức 3 nguyên liệu) nhưng là đường kết liễu chính của hệ; theo dõi trong mô phỏng.', p: [rep(P.x('tháo 1: đánh thẳng (quái khác nghỉ)', 750), 1.5)] });
sec('Mở rộng 07 — PT28–PT29');
s('PT28', 'Thôi, Cho Bần Tăng Xin', 'spell', 'quickplay', [rep(P.x('cướp lá đối thủ vừa tìm (+1 bạn, −1 họ)', 800), 0.6, 'cần cùng loại lá trên sân')],
  { note: '+7%: chênh 2 lá nhưng điều kiện khó. Ghi rõ: lá bị cướp không được là lá giới hạn 1 bản hay mảnh Phong Ấn (tránh "cướp" mảnh của đối thủ để chặn bộ Phong Ấn mãi mãi).' });
m('PT29', 'Nghe Nói Mà Vã Cả Mồ Hôi', 3, 1000, 1300, [rep(P.draw(1), 0.4 * 1.5)]);

// ═════════ expansion-09 (commit f0de783, phiên vocaloid-chiikawa-sekai): Hệ Vocaloid — đề xuất chưa áp ═════════
const NH = (n = 1) => it(`${n} Nhịp`, 150 * n); // 4 Nhịp = gọi 1 quái; 2 Nhịp = bốc 1 / phá 1 Phép-Bẫy
sec('Mở rộng 09 — Vocaloid');
m('VC1', 'Miku Xoay Hành Lá', 4, 1600, 1200, [P.pend(), rep(NH(1), 2), rep(P.search(1), 0.8)], { text: 'Vừa sinh Nhịp vừa tìm bài (+22%). ATK 1600 → 1400.', atk: 1400 });
s('VC2', 'Ievan Polkka', 'spell', 'continuous', [rep(NH(1), 3), P.x('đổi 4 Nhịp lấy 1 quái từ tay/Extra', 100)]);
s('VC3', '1, 2, 3, Miku Miku Beam!!!', 'spell', 'quickplay', [rep(P.destroy(1), 0.8, 'cần lá Miku, ATK không cao hơn'), P.x('tuỳ chọn: bỏ 3 Nhịp phá thêm 1', 100)], { note: '+20%: Phép Nhanh phá quái có điều kiện; chấp nhận.' });
m('VC4', 'Kagamine Rin', 3, 1200, 1000, [P.pend(), P.atkTeam(200), P.search(1)], { text: 'Thân 3 sao + Scale tăng ATK + tìm Len (+32%). 1200/1000 → 1000/800.', atk: 1000, def: 800, note: 'Vẫn +16% vì là cặp lá mở hệ.' });
m('VC5', 'Kagamine Len', 3, 1000, 1200, [P.pend(), rep(NH(1), 1.5), rep(P.x('Rin + Len không chết do chiến đấu', 400), 0.7)], { text: 'DEF 1200 → 800 (+21%).', def: 800 });
s('VC6', 'Road Roller Da!', 'spell', 'normal', [rep(P.x('phá mọi quái thế thủ đối thủ (~1.5)', 825), 0.5, 'cần cả Rin lẫn Len')]);
m('VC7', 'Luka Vác Cá Ngừ', 5, 2000, 1500, [P.pend(), rep(P.ssGY(1), 1.5, 'Pendulum Summon thêm 1 quái từ mộ'), P.pierce()],
  { text: 'Pendulum Summon kèm 1 quái từ mộ mỗi lượt (+28%). Chỉ quái từ mộ **từ 4 sao trở xuống**; ATK 2000 → 1800.', atk: 1800, p: [P.pend(), rep(P.x('Pendulum Summon thêm 1 quái ≤4 sao từ mộ', 300), 1.5), P.pierce()] });
m('VC8', 'KAITO Và Que Kem', 4, 1500, 1500, [P.pend(), P.x('hồi 300 khi dùng lá do-ngot (tag đổi ở fe20d57)', 25), P.search(1), P.x('tag chéo', 100)],
  { text: 'Thân 4 sao tìm bài khi được **mọi** kiểu triệu hồi (+21%). 1500/1500 → 1400/1200. Tag `ngot` đã có (Hệ Ngọt).', atk: 1400, def: 1200 });
m('VC9', 'MEIKO Chị Cả', 6, 2200, 1800, [P.pend(), rep(P.atkTeam(300), 0.5), rep(P.x('triệu hồi thường không cần tế', 500), 0.6)]);
m('VC10', 'GUMI Cưỡi Cà Rốt', 4, 1400, 1600, [P.pend(), rep(P.x('bỏ 2 Nhịp: bốc 1', 100), 1.5), rep(P.draw(1), 0.6)]);
m('VC11', 'Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật', 4, 1700, 1100, [P.pend(), rep(NH(1), 1.5), rep(P.search(1), 0.8)], { text: 'ATK 1700 → 1500 (+21%).', atk: 1500 });
m('VC12', 'Akita Neru Bấm Điện Thoại', 3, 1000, 1200, [rep(P.x('xem 1 lá tay đối thủ, chặn úp Bẫy đó', 150), 1.5)]);
m('VC13', 'Hachune Miku', 1, 300, 300, [P.pend(), rep(NH(1), 1.5), rep(P.search(1), 0.8)],
  { text: 'Lá 1 sao vừa sinh Nhịp vừa tìm bài khi vào mộ (+76%, kiểu "Mặt cười :)"). 300/300 → 0/0; vế tìm bài 1 lần/lượt theo tên.', atk: 0, def: 0, note: 'Vẫn +12%.' });
m('VC14', 'Mikudayo', 5, 0, 2500, [rep(P.x('Lật: úp mọi quái đối thủ', 1500), 0.6, 'phải úp rồi sống sót tới lúc lật'), P.x('tag chéo', 100)],
  { note: 'Thấp trên giấy (−22%): 5 sao cần tế, 0 ATK, hiệu ứng Lật chậm. Hiệu ứng thật mạnh (Book of Moon cả sân) nhưng bị chậm bù lại; **đừng hạ xuống 4 sao**. Theo dõi.' });
s('VC15', 'Miku Cầm Bình Xịt Muỗi', 'trap', 'normal', [rep(P.x('mỗi quái vừa ra −800 (~2) + đốt 500', 780), 0.5, 'chỉ khi đối thủ gọi ≥2 quái cùng lúc'), P.x('tag chéo', 50)], { note: 'Phiên dedup đổi điều kiện (da831b5). Hơi yếu (−20%), là lá khắc bộ gọi đông (Hội AE, Pendulum); giữ.' });
s('VC16', 'World is Mine', 'spell', 'continuous', [rep(NH(1), 3), P.untargetable(), rep(P.x('Liên khúc: không bị chọn tấn công', 300), 0.4)],
  { text: '+34%. Bỏ vế Liên khúc.', p: [rep(NH(1), 3), P.untargetable()] });
s('VC17', 'Senbonzakura', 'spell', 'continuous', [rep(NH(1), 3), rep(P.x('bỏ 2 Nhịp: phá 1 Phép/Bẫy', 200), 2)],
  { text: 'Máy phá Phép/Bẫy mỗi lượt (+31%), trùng vai với "Senbonzakura Miku". Cần bỏ 3 Nhịp.', p: [rep(NH(1), 3), rep(P.x('bỏ 3 Nhịp: phá 1 Phép/Bẫy', 50), 2)] });
s('VC18', 'Triple Baka', 'spell', 'normal', [P.x('bốc = số nhóm Miku/Teto/Neru (~2–3)', 900)],
  { text: 'Bốc 2–3 lá từ 1 lá (+80%). Bốc số lá bằng con số đó **trừ 1**; đủ cả 3 nhóm thì bốc thêm 1 rồi bỏ 1.', p: [P.x('bốc (số nhóm − 1) ≈ 1–2', 500)] });
m('VC19', 'Rolling Girl', 4, 1400, 1000, [P.pend(), rep(P.ssGY(1), 1.5, 'tự quay lại mỗi Standby'), P.x('tag chéo', 100)], { note: '+15%: đúng ngưỡng; theo dõi.' });
s('VC20', 'Mesmerizer', 'spell', 'quickplay', [P.x('chọn lại mục tiêu tấn công của 1 quái đối thủ (kể cả quái phe họ)', 400), rep(P.control(), 0.2, 'có Miku + Teto: cướp thay vào đó')], { note: 'Phiên dedup đổi (da831b5): đổi mục tiêu thay cho vô hiệu. +11%, ổn.' });
s('VC21', 'Tetoris', 'spell', 'continuous', [rep(P.x('phá 1–2 lá mỗi lần Pendulum Summon ≥3 quái', 660), 2)],
  { text: 'Phá 1–2 lá **mỗi lần** Pendulum Summon (+103%); cùng "Magical Mirai" (Pendulum Summon 2 lần) là phá tới 4 lá/lượt. **1 lần/lượt**; phá 1 lá; đúng 4 quái thì thêm bốc 1 ("Tetris!").', p: [rep(P.destroy(1), 1.2), rep(P.draw(1), 0.2)] });
s('VC22', 'Bad Apple!!', 'trap', 'normal', [P.x('1 quái thành quái thường 2 lượt', 500), rep(P.x('Liên khúc: thêm 1 quái', 500), 0.4)], { text: 'Bỏ vế Liên khúc (+27%).', p: [P.x('1 quái thành quái thường 2 lượt', 500)] });
s('VC23', 'Miku Expo: Biển Que Phát Sáng', 'spell', 'field', [P.atkTeam(300), rep(P.recover(1), 2, 'mỗi lượt lấy lại 1 quái Pendulum từ Extra')],
  { text: 'Phép Sân lấy lại 1 lá mỗi lượt miễn phí (+45%). Thêm chi phí: bỏ 1 Nhịp.', p: [P.atkTeam(300), rep(P.x('bỏ 1 Nhịp: lấy lại 1 quái Pendulum', 200), 2)] });
x('VC-E1', 'Miku 39 — Cảm Ơn Mọi Người', 'Xyz R4', B.xyz(4), 3200, 2000, [rep(NH(2), 2)], { note: 'ATK = 400 × số lá Vocaloid trên sân + mộ, tối đa 4000; tính trung bình 3200 (~8 lá). +13%: trần 4000 ổn.' });
x('VC-E2', 'Song Ca Kagamine', 'Fusion L6', B.fusion([3, 3], true), 2400, 2000, [P.x('đánh 2 lần', 600), P.ssGY(1)],
  { note: 'Hệ không có phép Dung hợp riêng; gọi được nhờ "Điệu Nhảy Hợp Thể" (CP27, nguyên liệu cùng sao: Rin 3 + Len 3).' });
x('VC-E3', 'Bộ Ba Ngốc Nghếch', 'Fusion L7 (3 ng.liệu)', B.fusion([4, 4, 3], true), 2600, 2200, [P.x('bốc tới 3 (~2)', 800), P.unaffTrap()],
  { text: '**Không gọi được:** hệ không có phép Dung hợp, và "Điệu Nhảy Hợp Thể" (CP27) chỉ nhận 2 nguyên liệu cùng sao. Đề xuất: cho Dung hợp tiếp xúc (đưa 3 nguyên liệu trên sân/Vùng Pendulum về Extra Deck ngửa, như Lật Kèo Vương).', kind: 'Fusion L7 tiếp xúc', budget: B.fusion([4, 4, 3], true, true), note: 'Điểm thấp trên giấy vì công thức 3 nguyên liệu.' });
x('VC-E4', 'Magical Mirai: Cả Nhà Lên Sân Khấu', 'Link-4', B.link(4), 3000, 0, [rep(P.x('Pendulum Summon thêm 1 lần', 700), 1.5), rep(P.x('Liên khúc: quái được chỉ tới miễn phá', 300), 0.5)],
  { note: '−5%: ổn khi "Tetoris" có giới hạn 1 lần/lượt (đề xuất ở VC21).' });
x('VC-E5', 'Senbonzakura Miku', 'Xyz R4', B.xyz(4), 2500, 2000, [rep(P.destroy(1), 1.5, 'Phép/Bẫy'), rep(P.destroy(1), 0.5 * 1.5, 'thêm 1 nếu có "Senbonzakura"')]);

// ═════════ expansion-07 §4 (làm lại 87207a4): Hệ Ngọt — đề xuất chưa áp ═════════
// ═════════ expansion-07 §4 (làm lại 87207a4): Hệ Ngọt — đề xuất chưa áp ═════════
const KC_NG2 = it('1 Token Kẹo Con (lên sân bạn, L1 0/0)', 250);
const ALB_NG2 = it('là 1 Album (đếm cho NG1/NG3/NG-E1/NG-E5)', 200);
sec('Mở rộng 07 — Hệ Ngọt (NG, làm lại 87207a4)');
m('NG1', 'Thắng Ngọt', 4, 1700, 1200, [KC_NG2, rep(P.atkSelf(200), 1.5, '~1.5 Album')]);
m('NG2', 'Kẹo Con', 1, 300, 300, [KC_NG2, P.x('tính là Token khi làm nguyên liệu', 50)],
  { text: 'Luật hệ: Token Kẹo Con **không làm nguyên liệu Link** (như Token các hệ khác). Không có dòng này, NG20 (gọi tới 3 quái) + token miễn phí = Link-4/5 ngay lượt 1.' });
m('NG3', "Đúng Là Con Nhỏ Kẹo Con", 3, 1000, 1000, [P.search(1), rep(P.atkSelf(300), 1.5, '~1.5 Album')],
  { text: '+19%: tìm Album + tự cộng ATK. 1000/1000 → 800/800.', atk: 800, def: 800 });
s('NG4', "Kha Khen Ông Trời", 'spell', 'normal', [rep(P.draw(2), 0.5, 'có Thắng Ngọt'), rep(P.search(1), 0.5, 'không có: tìm Thắng Ngọt')],
  { text: '+25%, và bốc 2 giúp đào bài cho bộ Phong Ấn. Vế có Thắng Ngọt bốc **1**; thêm "1 lá có tên này mỗi lượt".', p: [rep(P.draw(1), 0.5, 'có Thắng Ngọt'), rep(P.search(1), 0.5, 'không có: tìm Thắng Ngọt')] });
s('NG5', "Khum Bít Nói J", 'trap', 'normal', [rep(P.negSpell(), 0.6, 'chỉ Phép/Bẫy chọn quái Ngọt')], { note: 'Lá tech (−51%); giữ.' });
m('NG6', "Muốn Điểm Cao Thì…", 2, 600, 800, [P.x('1 Tín chỉ hoặc 1 Token Kẹo Con', 250), P.x('tag chéo sinh-vien', 100)]);
s('NG7', "Còn Lặng Nghe Tôi Làm Gì", 'spell', 'quickplay', [P.x('1 quái không tấn công được', 300), rep(P.draw(1), 0.6, 'có Token')], { note: '+20%, nhỉnh nhưng điều kiện có Token gần như luôn đúng trong hệ; chấp nhận.' });
s('NG8', "Thắng Ngọt Sybau", 'trap', 'normal', [P.x('vô hiệu 1 hiệu ứng tìm bài', 450), it('chi phí: gửi 1 Token Kẹo Con xuống mộ', -250)],
  { text: 'Bản dedup 121 (aec2d2e) giữ chi phí gửi 1 Token Kẹo Con → vẫn −64%. Giữ chi phí (đúng ý dedup), thêm: "rồi bạn bốc 1 lá" (+9%).', p: [P.x('vô hiệu 1 hiệu ứng tìm bài', 450), it('chi phí: gửi 1 Token Kẹo Con xuống mộ', -250), P.draw(1)] });
s('NG9', "Full HD Không Che", 'spell', 'normal', [P.reveal(), rep(P.draw(1), 0.5, 'tay đối thủ có Bẫy')], { note: 'Yếu (−30%); lá thông tin, giữ.' });
s('NG10', "Cuộc Sống Is Not Cuộc Đời Anymore", 'spell', 'quickplay', [P.x('đổi ATK/DEF gốc 1 quái', 300)], { note: '−33%, lá tình huống; giữ.' });
s('NG11', "Album \"Ngọt\" (2016)", 'spell', 'continuous', [P.atkTeam(300), ALB_NG2], { note: '−32%; Album chủ yếu là để đếm. Giữ.' });
s('NG12', "Album \"Ng'bthg\" (2017)", 'spell', 'continuous', [rep(P.heal(300), 2, '~2 lượt có Token'), ALB_NG2], { note: '−46%, Album yếu nhất; có thể hồi 500 thay 300 nếu muốn.' });
s('NG13', "Album \"3\" (2019)", 'spell', 'continuous', [rep(KC_NG2, 1, '~2 Token, cần ≥3 Album (×0.5)'), ALB_NG2], { note: '−31%; điều kiện ≥3 Album. Giữ.' });
s('NG14', "Album \"Gieo\" (2022)", 'spell', 'continuous', [KC_NG2, P.x('mọi Token không bị phá trong chiến đấu', 400), ALB_NG2],
  { text: '+31%, và là nửa của khoá chiến đấu: Token bất tử + NG-E3 (đối thủ chỉ đánh được NG-E3) + NG18 (đủ 3 Token thì kết thúc Battle Phase) → đối thủ gần như không đánh được. Đổi thành "lần đầu mỗi lượt, mỗi Token không bị phá trong chiến đấu".', p: [KC_NG2, P.x('mỗi Token: lần đầu mỗi lượt không bị phá trong chiến đấu', 250), ALB_NG2] });
s('NG15', "Em Dạo Này", 'spell', 'normal', [P.recover(1)], { note: '−30%; giữ.' });
s('NG16', "Cho Tôi Đi Theo", 'spell', 'quickplay', [P.atkTurn(600)],
  { text: 'Rất yếu (−60%): +300 × ~2 Token tới hết Battle Phase. +300 → +500 mỗi Token.', p: [P.atkTurn(1000)] });
s('NG17', "Lần Cuối", 'trap', 'normal', [rep(P.ssGY(1), 0.6, 'quái Ngọt vừa bị phá, loại bỏ ở End Phase')], { note: 'Yếu (−51%); giữ.' });
s('NG18', 'Thấy Chưa', 'trap', 'normal', [rep(P.x('vô hiệu đòn + kết thúc Battle Phase', 550), 0.5, 'cần 3 Token')],
  { note: '−50% trên giấy. Combo với NG14 Gieo đã xử lý ở NG14; sau sửa Gieo thì đối thủ vẫn phá được Token ở lượt sau.' });
s('NG19', "Không Làm Gì", 'spell', 'normal', [P.draw(2), P.x('bỏ Battle Phase, chỉ dùng ở MP1', -200)],
  { text: '+20%. Bốc 2 đào bài cho Phong Ấn: thêm "1 lá có tên này mỗi lượt".' });
s('NG20', "Concert Ngọt", 'spell', 'normal', [rep(P.ssHand(), 1.5, 'tối đa = số Token (≤3), thế thủ')], { note: '+5%. Ổn khi Token không làm nguyên liệu Link (xem NG2).' });
s('NG21', 'Feat.', 'spell', 'fusion', [P.x('Dung hợp', 400), P.x('dùng Token làm nguyên liệu', 100)], { note: '−29%, lá trụ của hệ; giữ.' });
x('NG-E1', "Ban Nhạc Ngọt", 'Fusion L8', B.fusion([4, 4, 4], true), 2800, 2400, [rep(P.atkSelf(300), 2.5, '~2.5 Album')],
  { note: '−44% trên giấy (3 nguyên liệu chỉ định đích danh nên ngân sách cao). Album tối đa 4 tên → trần 4000 ATK, không vượt; ổn.' });
x('NG-E2', "Cho Tôi Lang Thang", 'Fusion L6', B.fusion([4, 3]), 2300, 1800, [P.search(1)]);
x('NG-E3', "Fandom Kẹo", 'Fusion L5', B.fusion([1, 1, 1]), 2000, 2000, [P.x('đối thủ không chọn tấn công quái Ngọt khác', 300)],
  { text: '+39%: 3 Token (gần như miễn phí) ra quái 2000/2000 che cả hệ. 1600/1600.', atk: 1600, def: 1600 });
x('NG-E4', "Ở Đài Truyền Hình", 'Fusion L7', B.fusion([4, 4], true), 2500, 2000, [P.x('đối thủ không dùng Bẫy lượt này', 300)], { note: '−32% trên giấy (nguyên liệu chỉ định); giữ.' });
x('NG-E5', "Mười Năm Ngọt", 'Fusion L10', B.fusion([4, 4, 4, 4], true), 3000, 2500, [P.draw(3)], { note: '−48% trên giấy; cần 4 nguyên liệu và đủ 4 Album, lá "trùm" khó gọi. Giữ.' });
s('PT30', "Gấu Mèo Rửa Kẹo Bông", 'spell', 'quickplay', [P.x('loại bỏ 1 Token trên sân', 250)], { note: 'Lá tech chống Token (−44%); giữ.' });
s('PT31', "Ồ, Kể Tôi Nghe Thêm Đi", 'trap', 'normal', [P.x('sau khi Phép đối thủ giải quyết: họ đặt 1 lá trên tay xuống đáy bộ', 360)], { note: 'Đổi theo dedup 120 (đã đóng). −35%, lá tech; giữ.' });

// ═════════ expansion-08 (commit 051149c): Hệ F1 — đề xuất chưa áp ═════════
sec('Mở rộng 08 — Hệ F1');
m('F1-1', 'Kỹ Sư Đường Đua', 2, 800, 600, [P.search(1)], { text: 'Tuner 2 sao tìm bài (+19%). 800/600 → 600/400.', atk: 600, def: 400 });
s('F1-2', 'Box, Box', 'spell', 'quickplay', [P.x('trả 1 quái F1 về tay (né + dùng lại hiệu ứng)', 200), P.ssHand()], { note: '+22%: lá trụ "pit stop" của hệ; chấp nhận.' });
s('F1-3', 'Lốp Mềm', 'spell', 'equip', [P.x('+800 ATK ~2 lượt', 400)], { note: 'Hơi yếu (−20%), cố ý: lốp mềm mòn nhanh.' });
s('F1-4', 'Lốp Cứng', 'spell', 'equip', [P.atkSelf(300), P.x('miễn phá bởi hiệu ứng đối thủ', 400)], { note: '+22%: chấp nhận.' });
s('F1-5', 'DRS', 'spell', 'equip', [rep(P.x('đánh 2 lần', 1000), 0.5, 'chỉ khi đối thủ đông quái hơn')]);
s('F1-6', 'Safety Car', 'spell', 'quickplay', [P.x('lượt này không ai đánh trực tiếp, mỗi quái đánh 1 lần', 450)], { note: 'Phiên dedup đổi (f3d632e): không còn kết thúc Battle Phase. 0%, ổn: chặn đòn kết liễu trực tiếp và các lá đánh nhiều lần, nhưng quái vẫn đánh nhau được.' });
s('F1-7', 'We Are Checking', 'trap', 'normal', [P.x('hoãn 1 hiệu ứng quái tới End Phase (mất nhịp)', 450)], { note: 'Không quá mạnh (−18%): hiệu ứng vẫn giải quyết, chỉ trễ; mạnh nhất khi chặn combo Main Phase 1. Giữ.' });
s('F1-8', 'Plan B', 'spell', 'quickplay', [rep(P.search(1), 0.4)], { note: 'Lá tech (−60%); giữ.' });
s('F1-9', 'Ferrari Clown Pitwall', 'trap', 'continuous', [rep(P.negAny(), 2.1, 'lá thứ 2 mỗi lượt, ~3 lượt')],
  { text: 'Vô hiệu 1 lá mỗi lượt suốt ~3 lượt, kể cả lượt của bạn (+142%). Chỉ trong **lượt của đối thủ**; phá lá này ở End Phase **đầu tiên** của đối thủ.', p: [rep(P.negAny(), 0.8)] });
m('F1-10', 'Leave Me Alone, I Know What I\'m Doing', 5, 2100, 1500, [P.x('miễn mọi Phép/Bẫy trừ Lốp/DRS', 400)]);
m('F1-11', 'Bwoah', 3, 1000, 1000, [rep(P.draw(1), 0.6)]);
s('F1-12', 'Bỏ Đua Đi Du Thuyền', 'spell', 'quickplay', [P.x('cứu quái F1 về tay', 350), P.heal(1000)], { text: 'Hồi 1000 → 500 LP (+33%).', p: [P.x('cứu quái F1 về tay', 350), P.heal(500)] });
s('F1-13', 'GP2 Engine, GP2!', 'trap', 'normal', [P.x('quái tấn công còn nửa ATK gốc', 450)], { note: 'Hơi yếu (−18%); giữ.' });
m('F1-14', 'Ghế Phơi Nắng Bên Đường Đua', 4, 1200, 2000, [rep(P.heal(300), 1.5), P.x('tag chéo', 100)]);
m('F1-15', 'Smooth Operator', 4, 1700, 1100, [rep(P.x('đánh thẳng khi đối thủ toàn quái thủ', 1000), 0.3)]);
s('F1-16', 'Is It Hammer Time?', 'spell', 'quickplay', [P.atkTurn(1000), P.x('ATK gốc −500 vĩnh viễn', -350)],
  { text: 'Âm giá trị (−111%): +1000 một lượt đổi lấy −500 vĩnh viễn. +1500 ATK; hình phạt chỉ −500 ATK tới hết lượt kế tiếp.', p: [P.atkTurn(1500), P.x('−500 ATK tới hết lượt kế', -75)] });
m('F1-17', 'Simply Lovely', 7, 2700, 2000, [rep(P.draw(1), 1.05)]);
s('F1-18', 'Toto Đập Bàn', 'trap', 'normal', [rep(P.destroy(1), 0.8)], { note: 'Hơi yếu (−20%); giữ.' });
s('F1-19', 'Is That Glock?', 'spell', 'quickplay', [P.x('thêm 1 đòn đánh thẳng khi đối thủ ≤1000 LP', 300)], { note: 'Lá kết liễu hẹp (−33%); giữ.' });
m('F1-20', 'Leclerc Khóc Rồi Đua Tiếp', 4, 1500, 1300, [rep(P.ssGY(1), 0.75, '1 lần/lượt, bị phá khi đang thua: hồi sinh ở Standby kế'), P.x('tag chéo', 100)], { note: 'Phiên dedup đổi (f9ee371): bỏ +1000 ATK.' });
s('F1-21', 'Vòng Phân Hạng', 'spell', 'normal', [P.search(1), rep(P.x('triệu hồi thường không cần tế', 500), 0.5)],
  { text: 'Tìm + gọi quái 7 sao ("Simply Lovely" 2700) không cần tế ngay lượt đó (+40%). Đổi "không cần tế" thành "chỉ cần 1 vật tế".', p: [P.search(1), rep(P.x('bớt 1 vật tế', 250), 0.5)] });
x('F1-E1', 'Xe Đua Công Thức 1', 'Synchro L6', B.synchro(6), 2400, 1800, [rep(P.x('có DRS: đánh 3 lần', 800), 0.3)], { note: 'Combo DRS: 3 đòn 2400 chỉ khi đối thủ đông quái hơn, nên thường dùng để dọn sân, khó kết liễu. Giữ.' });
x('F1-E2', 'Pit Crew Hai Giây', 'Synchro L4', B.synchro(4), 1800, 1200, [rep(P.x('Nhanh: trả + gọi lại 1 quái F1 (né + dùng lại hiệu ứng)', 400), 1.5)], { text: 'Synchro 4 sao né hiệu ứng mỗi lượt (+36%). 1800/1200 → 1500/1000.', atk: 1500, def: 1000, note: 'Vẫn +18%.' });
x('F1-E3', 'Drive To Survive', 'Synchro L7', B.synchro(7), 2600, 2200, [P.recover(1), P.x('quái F1 khác không bị phá lượt này', 300)], { note: '+16%: đúng ngưỡng; giữ.' });
x('F1-E4', 'Nhà Vô Địch Thế Giới', 'Synchro L9 (3 ng.liệu)', B.synchro(9, 3), 3100, 2500, [P.x('miễn hiệu ứng quái yếu hơn của đối thủ', 400)]);
x('F1-E5', 'Cờ Ca-rô Về Đích', 'Synchro L8', B.synchro(8), 2800, 2000, [rep(P.x('khoá Bẫy khi tấn công', 300), 0.5)]);

// ═════════ expansion-13 (commit c1b0812, phiên JoJo): Hệ JoJo — đề xuất chưa áp ═════════
const GO = (n = 1) => it(`${n} ゴ`, 150 * n);
sec('Mở rộng 13 — Hệ JoJo');
m('JJ1', 'Yare Yare Daze', 4, 1600, 1200, [P.search(1)]);
m('JJ2', 'Kono Dio Da!', 4, 1200, 1500, [rep(P.x('Lật: gọi Stand từ bộ + trang bị', 600), 0.7)]);
m('JJ3', 'Oh? You\'re Approaching Me?', 4, 1500, 1500, [rep(P.x('bị đánh: gắn Stand từ tay + quái tấn công −500', 300), 0.6)]);
m('JJ4', 'NIGERUNDAYO!', 3, 1100, 900, [rep(P.x('chặn đòn, tự về tay cùng Stand', 300), 1.5), P.x('mất nhịp', -100)]);
m('JJ5', 'Câu Tiếp Theo Của Ngươi Là…', 4, 1400, 1400, [rep(P.draw(1), 0.6, 'đoán đúng loại')]);
m('JJ6', 'I, Giorno Giovanna, Have a Dream', 4, 1700, 1000, [P.ssGY(1), rep(P.atkSelf(300), 0.4)]);
m('JJ7', 'Rerorerorero', 3, 1200, 800, [rep(P.search(1), 0.75, '~50% lật trúng lá jojo')]);
m('JJ8', 'WRYYYYY', 5, 2000, 1000, [rep(P.effInd(), 0.7), rep(GO(1), 1.4)]);
m('JJ9', 'ORA ORA ORA', 4, 1500, 1000, [P.atkSelf(500), P.x('người dùng đánh quái 2 lần', 500)], { note: '+14%. Cùng Star Platinum (JJ-E2) là nguồn đánh nhiều lần chính; đề xuất siết ở JJ-E2.' });
m('JJ10', 'MUDA MUDA MUDA', 4, 1400, 1100, [P.atkSelf(400), P.x('đối thủ không phản ứng khi người dùng tấn công', 400)]);
m('JJ11', 'ZA HANDO!', 3, 1200, 600, [rep(P.bounce(1), 1.5), P.x('lượt đó không đánh thẳng', -50)]);
m('JJ12', 'Killer Queen Đã Chạm Vào Lá Đó', 4, 1300, 1100, [rep(P.destroy(1), 1.5, 'counter Bom rồi phá')]);
m('JJ13', 'Arrivederci', 4, 1400, 1200, [P.x('quái bị phá trong chiến đấu bị loại bỏ', 100)], { text: 'Yếu (−16%). Thêm: khi trang bị, người dùng +300 ATK.', p: [P.x('quái bị phá trong chiến đấu bị loại bỏ', 100), P.atkSelf(300)] });
s('JJ14', 'ゴゴゴゴ', 'spell', 'field', [P.x('quái đối thủ −100/ゴ (~3 ゴ × 2 quái)', 480)], { note: 'Hơi yếu (−26%) riêng lẻ; ゴ còn trả cho Pillar Men và Roundabout. Giữ.' });
s('JJ15', 'Toki wo Tomare', 'spell', 'normal', [rep(P.x('đối thủ không phản ứng suốt Battle Phase', 900), 0.6, 'cần ZA WARUDO'), P.x('mất Battle Phase lượt sau', -300)],
  { text: 'Điểm thấp nhưng là đường **thắng trong 1 lượt**: khoá phản ứng + Star Platinum đánh 3 lần + "ROAD ROLLER DA!". Theo gợi ý của phiên JoJo: lượt đó tổng sát thương chiến đấu bạn gây ra tối đa 4000.', note: 'Giữ "1 lần/trận" và hình phạt mất Battle Phase.' });
s('JJ16', 'ROAD ROLLER DA!', 'spell', 'normal', [rep(P.destroy(1), 0.7, 'cần người dùng đang mang Stand')], { note: 'Đã áp: phiên JoJo giữ điều kiện "người dùng mang Stand" (chặt hơn đề xuất "có quái jojo") và bỏ vế 500 sát thương. Hơi yếu (−23%), chấp nhận vì không thể bị vô hiệu sau Toki wo Tomare.' });
s('JJ17', 'JoJo Pose', 'spell', 'quickplay', [P.x('1 quái miễn mục tiêu + miễn phá 1 lượt', 500), GO(1)],
  { text: 'Phép Nhanh bảo vệ 2 lớp + thêm ゴ (+44%). Bỏ vế "không bị phá bởi hiệu ứng", giữ không bị chọn làm mục tiêu.', p: [P.x('1 quái không bị chọn làm mục tiêu 1 lượt', 300), GO(1)] });
s('JJ18', 'Giorno\'s Theme', 'spell', 'continuous', [rep(P.destroy(1), 1.8, 'mọi quái chiến đấu với người dùng mang Stand')],
  { text: 'Mỗi trận chiến với người dùng mang Stand là xoá quái đó, không giới hạn (+54%). **1 lần/lượt**.', p: [rep(P.destroy(1), 1.4)] });
s('JJ19', 'Ngươi Có Nhớ Mình Đã Ăn Bao Nhiêu Ổ Bánh Mì Không?', 'trap', 'normal', [P.x('quái tấn công −100/lá mộ đối thủ (tối đa −1500)', 450)], { note: 'Hơi yếu (−18%); giữ.' });
m('JJ20', 'Pillar Men Thức Giấc', 8, 2700, 2000, [P.x('tự gọi: tế 1 + bỏ 3 ゴ', 50), rep(P.atkTurn(300), 3)]);
s('JJ21', 'Roundabout', 'spell', 'quickplay', [rep(P.x('tìm "To be continued" / 2 ゴ + bốc 1', 450), 0.7, 'khi đang thua')], { note: 'Lá nối hệ (−27%); giữ.' });
s('JJ22', 'Is This a JoJo Reference?', 'trap', 'counter', [rep(P.negAny(), 0.7, 'bản thứ 2+ của 1 lá (bộ hay chơi 3 bản)'), P.x('loại bỏ', 50)]);
s('JJ23', 'Daga Kotowaru', 'trap', 'counter', [rep(P.x('vô hiệu bỏ bài/gửi mộ/cướp quái + bốc 1', 1000), 0.3)], { note: 'Lá tech (−40%); giữ.' });
x('JJ-E1', 'Mũi Tên Stand', 'Link-1', B.link(1), 700, 0, [P.search(1), P.x('chỉ đánh khi có người dùng được chỉ tới', -50)]);
x('JJ-E2', 'Yare Yare… Star Platinum', 'Link-2', B.link(2), 2000, 0, [P.x('đánh quái tới 3 lần (lần 2–3 −500)', 1000), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)],
  { text: 'Link-2 dọn 3 quái/lượt (+32%), và là mắt xích của combo Toki wo Tomare. Tối đa **2** lần.', p: [P.x('đánh quái tới 2 lần (lần 2 −500)', 500), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)] });
x('JJ-E3', 'ZA WARUDO', 'Link-3', B.link(3), 2500, 0, [P.x('1 lần/trận: bỏ Battle Phase đối thủ', 750), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)],
  { note: '−5%: ổn. Đồng ý gợi ý của phiên JoJo (chỉ dùng khi có người dùng ở ô mũi tên) nếu muốn khớp chất "Stand không rời người dùng"; không bắt buộc. Lưu ý cộng dồn với "To be continued", "Nói Thế Thì Chịu": mỗi lá 1 lần/trận nên chấp nhận được.' });
x('JJ-E4', 'Killer Queen Daisan no Bakudan: Bites the Dust', 'Link-3', B.link(3), 2300, 0, [P.x('1 lần/trận: tua lại lượt đối thủ', 1500), P.x('hiến 1 người dùng', -400), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)],
  { text: 'Điểm ổn (0%) nhưng "tua lại lượt" cần engine chụp toàn bộ trạng thái — lá duy nhất cần, rủi ro lỗi cao. Dùng phương án dự phòng của phiên JoJo: "triệu hồi đặc biệt tối đa 3 quái của bạn bị phá trong lượt này; trả các quái đối thủ triệu hồi trong lượt này về tay/Extra Deck".', p: [P.x('1 lần/trận: hồi tối đa 3 quái + đẩy quái mới của đối thủ về', 1350), P.x('hiến 1 người dùng', -400), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)] });
x('JJ-E5', 'Gold Experience Requiem', 'Link-4', B.link(4), 3000, 0, [rep(P.x('vô hiệu + xáo vào bộ lá nhắm nó hoặc quái được chỉ tới', 1200), 0.9, '1 lần/lượt')], { note: '−7%: ổn nhờ "1 lần/lượt"; không cần siết thêm.' });

// ═════════ expansion-10 (commit 8cb7cac, phiên vocaloid-chiikawa-sekai): Hệ Chiikawa — đề xuất chưa áp ═════════
const CO = (n = 1) => it(`${n} Cỏ`, 150 * n); // 3 Cỏ = tìm 1 quái; 2 Cỏ = tìm 1 Phép
const KHOC = it('Có thể Khóc (chặn đòn tấn công HOẶC hiệu ứng phá, 1 lần/lượt)', 450);
const KHOC_ATK = it('Có thể Khóc (chỉ chặn đòn tấn công)', 300); // theo đề xuất siết luật Khóc
sec('Mở rộng 10 — Hệ Chiikawa');
m('CW1', 'Chiikawa Khóc', 2, 500, 800, [KHOC, rep(P.draw(1), 0.6, 'làm nguyên liệu Link khi có Dũng Cảm')],
  { text: '**Luật Khóc (áp cho cả hệ):** chặn cả hiệu ứng phá thì mỗi quái 2 sao có 1 lần miễn phá mỗi lượt, kể cả trước "Chiến Tranh Meme" hay Raigeki-loại. Chỉ chặn **đòn tấn công** (hiệu ứng phá dành cho "Mắt Rưng Rưng"). Với luật đó lá này +11%.', p: [KHOC_ATK, rep(P.draw(1), 0.6)] });
m('CW2', 'Nantoka Nare! (Rồi Sẽ Ổn Thôi!)', 3, 1200, 1000, [rep(P.ssDeck(), 0.6, 'cần "Chiikawa Khóc"')]);
m('CW3', 'Hachiware Ôm Đàn Hát', 3, 1000, 1200, [rep(P.x('hồi 500 + 1 Dũng Cảm khi bạn Khóc', 225), 0.9), P.x('tag chéo meo (fe20d57): nhận hỗ trợ hệ Mèo', 100)], { note: 'Thêm tag `meo` (fe20d57): +5%, ổn; Mèo Lắc Đầu, Pate Thưởng và Synchro Mèo dùng được lá này.' });
m('CW4', 'Ura! Yaha!', 3, 1400, 600, [P.x('xúc xắc: 1/3 phá 1 quái, 1/3 bốc 1, 1/6 phá Phép/Bẫy, 1/6 tự phá', 330)],
  { note: '+7%: không quá mạnh — kỳ vọng chỉ ~0.33 quái bị phá, và 1/6 tự mất lá. Giữ.' });
m('CW5', 'Usagi Cướp Đồ Ăn', 2, 1000, 300, [rep(P.x('xúc xắc: lẻ đối thủ bỏ 1 / chẵn bạn bỏ 1', 75), 0.75)]);
m('CW6', 'Momonga Đòi Được Khen', 2, 900, 700, [KHOC, rep(P.burn(300), 0.9, 'mỗi lần Khóc'), P.x('tag chéo', 100), P.x('khó làm nguyên liệu Link', -50)],
  { text: 'Thân 2 sao 900 ATK + Khóc + đốt (+47%). 900/700 → 600/500; Khóc theo luật mới (chỉ chặn đòn tấn công).', atk: 600, def: 500, p: [KHOC_ATK, rep(P.burn(300), 0.9), P.x('tag chéo', 100), P.x('khó làm nguyên liệu Link', -50)] });
m('CW7', 'Rakko Ăn Parfait', 6, 2400, 1800, [P.ssSelf(0.6), rep(P.search(1), 0.7 * 1.5, 'mỗi lần phá quái trong chiến đấu'), P.x('tag chéo', 100)],
  { text: 'Quái 6 sao tự gọi không cần tế + tìm bài mỗi lần thắng trận (+23%). 2400/1800 → 2200/1600.', atk: 2200, def: 1600 });
m('CW8', 'Kurimanju "Puhaa!"', 4, 1200, 1600, [rep(P.heal(600), 2), P.x('2 tag chéo', 100)]);
m('CW9', 'Shisa Làm Thêm Ở Tiệm Ramen', 3, 1000, 1400, [rep(P.x('bỏ 2 Cỏ: tìm 1 Phép', 150), 1.5)]);
m('CW10', 'Kani', 1, 500, 500, [P.x('tính là 2 nguyên liệu Link', 350)],
  { text: 'Lá 1 sao = 2 nguyên liệu Link (+57%; cùng khuôn CKG10 đã bỏ vế bốc bài). 500/500 → 300/300.', atk: 300, def: 300, note: 'Vẫn +14% vì ngân sách 1 sao nhỏ.' });
m('CW11', 'Áo Giáp Lao Động', 4, 1500, 1800, [rep(P.draw(1), 1.4, 'mỗi lượt có đặt Cỏ (Nhổ Cỏ)')],
  { text: 'Cùng "Nhổ Cỏ" là bốc 1 mỗi lượt trên thân 4 sao chỉ số đầy đủ (+18%). DEF 1800 → 1400.', def: 1400 });
m('CW12', 'Kimera', 4, 1800, 0, [P.x('gửi thân 1800 ATK sang đối thủ (họ đánh / tế / làm nguyên liệu được)', -600), rep(P.draw(2), 0.6, 'bị quái Chiikawa phá trong chiến đấu')],
  { text: 'Điểm thấp (−33%) nhưng **lỗi thiết kế:** quái đặt sang sân đối thủ thì đối thủ dùng được — đánh bạn 1800, tế để Tribute Summon (Tổng Tài), làm nguyên liệu Xyz hạng 4 / Link. Thêm: "khi ở sân đối thủ, lá này không thể tấn công, không thể bị tế và không làm nguyên liệu, trừ cho quái Chiikawa". "Bốc 4 lá" mà phiên Chiikawa lo không xảy ra: 1 Kimera không thể vừa bị phá trong chiến đấu vừa làm nguyên liệu cho "Hachiware Hóa Kimera".', p: [P.x('gửi mồi 1800 ATK sang đối thủ (chỉ làm bia)', -200), rep(P.draw(2), 0.6)] });
s('CW13', 'Nhổ Cỏ', 'spell', 'continuous', [rep(CO(1), 3.9, '1–2 Cỏ mỗi lượt'), P.x('đổi 3 Cỏ lấy 1 quái', 50)]);
s('CW14', 'Kỳ Thi Thảo Phạt Cấp 5', 'spell', 'field', [P.atkTeam(500), rep(P.x('thắng quái mạnh hơn: 2 Cỏ hoặc bốc 1', 400), 1)], { text: '+500 → +300 ATK (+23%).', p: [P.atkTeam(300), P.x('thắng quái mạnh hơn: 2 Cỏ hoặc bốc 1', 400)] });
s('CW15', 'Cây Chĩa Sasumata', 'spell', 'equip', [P.atkSelf(700), rep(P.atkSelf(500), 0.5, 'thêm +500 cho quái ≤2 sao')], { text: '+700/+1200 → +500/+900 (+33%).', p: [P.atkSelf(500), rep(P.atkSelf(400), 0.5)] });
s('CW16', 'Nanka Chiisakute Kawaii Yatsu', 'spell', 'normal', [P.search(1), rep(P.search(1), 0.3, 'không có quái: tìm 2')], { note: '+17%: lá tìm bài của hệ; chấp nhận.' });
s('CW17', 'Ôm Nhau Đông Đủ', 'trap', 'normal', [rep(P.ssGY(2), 0.6)]);
s('CW18', 'Mắt Rưng Rưng', 'trap', 'counter', [rep(P.negAny(), 0.5, 'chỉ lá phá quái Chiikawa'), P.x('Dũng Cảm cho mọi quái Chiikawa (~2)', 200)]);
s('CW19', 'Ramen Rou Lấy Rồi!!', 'spell', 'normal', [P.heal(1000), rep(P.draw(1), 0.4, 'cần Shisa')], { note: 'Hơi yếu (−18%); giữ.' });
s('CW20', 'Chui Vào Chăn', 'spell', 'quickplay', [rep(P.x('1 quái về thủ + không bị phá 1 lượt', 350), 1.7)], { text: 'Bảo vệ 2 quái khỏi mọi kiểu phá (+33%). Chỉ không bị phá **bởi chiến đấu**.', p: [rep(P.x('1 quái về thủ + không chết do chiến đấu 1 lượt', 250), 2)] });
x('CW-E1', 'Đội Thảo Phạt Ba Người', 'Link-3', B.link(3), 2400, 0, [rep(P.x('quái được chỉ tới Khóc thêm 1 lần', 300), 1.5), rep(P.draw(1), 1.05)]);
x('CW-E2', 'Chiikawa Nổi Giận', 'Link-2', B.link(2), 1200, 0, [P.x('+400/Dũng Cảm của nguyên liệu (~2)', 560)], { text: 'Yếu (−20%). ATK gốc 1200 → 1400.', atk: 1400 });
x('CW-E3', 'Chiikawa Và Hachiware', 'Link-2', B.link(2), 1600, 0, [P.x('quái Chiikawa được chỉ tới không bị nhắm', 300), rep(CO(1), 2)]);
x('CW-E4', 'Rakko Hạng Nhất Bảng Thảo Phạt', 'Link-4', B.link(4), 3000, 0, [rep(P.x('đánh mọi quái đối thủ', 800), 0.5), rep(CO(2), 0.6)],
  { note: 'Thấp trên giấy (−19%) nhưng "đánh mọi quái" là dọn sân; giữ.' });
x('CW-E5', 'Hachiware Hóa Kimera', 'Link-2', B.link(2), 1800, 0, [P.x('bạn bốc 2, đối thủ bốc 1', 400)],
  { note: '0%. Ghi chú: cho đối thủ bốc 1 cũng giúp bộ Phong Ấn đối diện; chấp nhận vì nhỏ.' });

// ═════════ expansion-11 (phiên vocaloid-chiikawa-sekai): Hệ Project Sekai — đề xuất chưa áp ═════════
// 1 Combo ≈ 120 khi chỉ sinh ra; Phép Sân Event tính nửa giá (60) vì giá trị thật nằm ở lá tiêu Combo (All Perfect, bốc 2).
const CB11 = (n = 1, each = 120) => it(`${n} Combo`, each * n);
sec('Mở rộng 11 — Hệ Project Sekai');
m('PJ1', 'Hoshino Ichika', 4, 1600, 1200, [P.search(1)]);
m('PJ2', 'Tenma Saki', 3, 1200, 1000, [rep(P.draw(1), 0.6, 'khi Synchro quái leoneed')]);
m('PJ3', 'Shizuku Lạc Đường', 4, 1800, 1000, [rep(P.x('không đánh: biến mất tới Standby sau + bốc 1', 500), 0.6)], { note: 'Ổn; lưu ý lá vắng mặt suốt lượt đối thủ nên không chặn đòn được.' });
m('PJ4', 'Airi Không Bỏ Cuộc', 3, 1300, 1100, [rep(P.ssDeck(), 0.8)], { text: 'Quái 3 sao bị phá là gọi quái từ bộ (+23%). 1300/1100 → 1100/900.', atk: 1100, def: 900 });
m('PJ5', 'Akito Và Thẻ Một Sao', 4, 1700, 1000, [P.x('tính 1 hoặc 4 sao cho Synchro', 200)]);
m('PJ6', 'Toya Mất Full Combo', 4, 1500, 1500, [rep(P.x('rớt combo: tự gọi từ tay/mộ + 2 Combo', 690), 0.5)]);
m('PJ7', 'Tenma Tsukasa, Ngôi Sao Tương Lai!', 4, 1800, 800, [P.taunt(), CB11(1)]);
m('PJ8', 'Wonderhoy!', 3, 1000, 1000, [CB11(2), rep(P.search(1), 0.4, 'cần Tsukasa')]);
m('PJ9', 'Rui Và Phát Minh Nổ Tung', 4, 1400, 1400, [rep(P.x('phá 1 lá mình để phá 1 lá đối thủ (với quái "khi bị phá" thì là lợi)', 400), 1.5)],
  { text: 'Điểm ổn (+8%) nhưng có vòng lặp: phá "Airi Không Bỏ Cuộc" (PJ4, bị phá thì gọi quái từ bộ) hoặc "Toya" là mỗi lượt +1 lá. Đổi chi phí thành **gửi** 1 lá khác của bạn xuống mộ (không tính là bị phá).', p: [rep(P.x('gửi 1 lá mình xuống mộ để phá 1 lá đối thủ', 250), 1.5)] });
m('PJ10', 'Nene-Robo', 2, 0, 1800, [rep(P.x('quái wxs không chết trong chiến đấu 1 lần/lượt', 250), 1.5)]);
m('PJ11', 'Kanade Không Ngủ', 4, 1300, 1700, [CB11(6), P.x('−300 DEF mỗi End Phase', -200), rep(TC(1), 1.8, 'nếu có quái Sinh Viên'), P.x('tag chéo', 100)],
  { text: 'Đặt Combo ở End Phase của **cả hai** người (~6 Combo / 3 vòng, +22%), Full Combo quá nhanh. Chỉ End Phase **của bạn**.', p: [CB11(3), P.x('−300 DEF mỗi End Phase', -100), rep(TC(1), 0.9), P.x('tag chéo', 100)] });
m('PJ12', 'Mafuyu Mắt Vô Hồn', 4, 1600, 1600, [P.x('không chết trong chiến đấu', 400), rep(P.x('sau 3 lần: gọi Synchro niigo bỏ qua điều kiện', 1000), 0.4), P.x('tag chéo', 100)],
  { text: 'Tường không chết trong chiến đấu với chỉ số cao + gọi "25-ji" (Synchro 8 sao vô hiệu hiệu ứng) không cần Tuner (+32%). 1600/1600 → 1400/1000. **Luật:** quái Extra Deck gọi "bỏ qua điều kiện" không được tính là triệu hồi đúng cách, nên rời sân rồi thì không hồi sinh được; engine cần cờ này.', atk: 1400, def: 1000 });
m('PJ13', 'Miku Sekai Lớp Học', 2, 800, 800, [CB11(1), rep(P.draw(1), 0.8, 'làm nguyên liệu Synchro leoneed'), P.x('tag vocaloid', 100)],
  { text: 'Tuner 2 sao vừa sinh Combo vừa bốc bài (+34%). 800/800 → 500/500.', atk: 500, def: 500 });
m('PJ14', 'Miku Sekai Sân Khấu', 3, 1000, 1000, [P.ssHand(), P.x('đổi mục tiêu tấn công', 300), P.x('tag vocaloid', 100)],
  { text: 'DEF 1000 → 600 (+18%).', def: 600, note: 'Cùng khuôn "gọi từ tay + đổi mục tiêu" với CKG13 (expansion-07); phiên dedup có thể xét.' });
m('PJ15', 'Miku Sekai Đường Phố', 3, 1200, 800, [P.atkTurn(500), rep(P.atkTurn(500), 0.5, 'Full Combo: +1000'), P.x('tag vocaloid', 100)]);
m('PJ16', 'KAITO Sekai Xứ Sở Diệu Kỳ', 2, 700, 900, [rep(P.heal(500), 1.5), P.recover(1), P.x('tag vocaloid', 100)], { text: 'Tuner 2 sao hồi máu mỗi lượt + lấy lại bài (+38%). 700/900 → 500/500.', atk: 500, def: 500 });
m('PJ17', 'Miku Sekai Trống Rỗng', 1, 400, 400, [P.x('từ mộ: loại bỏ + tìm 1 Phép Sekai', 400), P.x('tag vocaloid', 100)], { text: 'Lá 1 sao (+57%, kiểu "Mặt cười :)"). 400/400 → 200/200.', atk: 200, def: 200 });
s('PJ18', 'Live! Cả Unit Lên Sân Khấu', 'spell', 'normal', [rep(P.x('gọi tới 3 quái (1 Virtual Singer từ bộ)', 1300), 0.7, 'chỉ làm nguyên liệu Synchro')],
  { text: '1 lá ra 3 thân quái (+82%). Tối đa **2** quái (1 có thể là Virtual Singer từ bộ); lượt này chỉ triệu hồi đặc biệt từ Extra Deck quái Synchro Sekai.', note: 'Vẫn +20%: lá trụ của hệ.', p: [rep(P.x('gọi tới 2 quái (1 Virtual Singer từ bộ)', 950), 0.7), P.x('Extra chỉ ra Synchro Sekai', -65)] });
s('PJ19', 'Event: Cày Rank Xuyên Đêm', 'spell', 'field', [CB11(6, 60), P.atkTeam(300), P.x('bỏ 7 Combo: bốc 2 (đổi ngang)', 0)], { note: 'Máy Combo của hệ; Combo tính nửa giá vì đã tính ở lá tiêu Combo.' });
s('PJ20', 'Gacha Lệch', 'spell', 'normal', [P.pay(1000), P.x('lật 3: lấy mọi quái Sekai (~1.5), không có thì bốc 1', 735)]);
s('PJ21', 'Rớt Combo Ở Nốt Cuối', 'trap', 'normal', [rep(P.burn(600), 0.3, 'cần chuỗi ≥3 mắt xích')],
  { text: 'Rất yếu (−80%): chuỗi 3 mắt xích hiếm. Ngưỡng 3 → 2 mắt xích.', note: 'Vẫn yếu: lá tech.', p: [rep(P.burn(600), 0.5)] });
s('PJ22', 'All Perfect!', 'spell', 'quickplay', [rep(P.x('2 Combo = phá 1 lá (6 Combo → 3 lá)', 1290), 0.7, 'cần Full Combo')],
  { text: 'Đổi Combo lấy phá bài quá rẻ: 9 Combo = 4 lá (+101%). Cứ **3** Combo phá 1 lá, **tối đa 2** lá.', p: [rep(P.x('3 Combo = phá 1 lá, tối đa 2', 740), 0.7)] });
s('PJ23', 'Chơi Ngón Cái Hay Ngón Trỏ?', 'spell', 'quickplay', [P.x('ngón cái: 1 Combo +300 / ngón trỏ: đánh thêm 1 lần', 400)]);
// expansion-11 đợt 2 (PJ24–PJ31)
m('PJ24', 'Honami Chăm Cả Nhóm', 3, 1000, 1400, [P.heal(500), rep(CB11(1), 0.5)]);
m('PJ25', 'Shiho Lạnh Lùng', 4, 1700, 900, [P.x('miễn đổi thế bởi đối thủ', 100), rep(P.atkSelf(500), 0.4, 'Synchro leoneed')]);
m('PJ26', 'Minori Không Bao Giờ Bỏ Cuộc', 3, 1100, 1100, [P.x('sắp bị phá: bỏ 3 Combo thay thế', 100)], { note: 'Phiên dedup đổi (478f881): không còn hồi sinh khi Combo về 0. −8%, ổn.' });
m('PJ27', 'Haruka, Idol Hoàn Hảo', 4, 1600, 1400, [rep(CB11(1), 0.6)]);
m('PJ28', 'Kohane Buồn Ngủ', 3, 800, 1400, [rep(CB11(1), 2)]);
m('PJ29', 'An Shiraishi', 4, 1700, 1000, [rep(CB11(2), 0.9)]);
m('PJ30', 'Ena Chụp Selfie', 4, 1500, 1300, [P.recover(1)]);
m('PJ31', 'Mizuki Giữ Bí Mật', 3, 1200, 1200, [rep(P.draw(1), 0.7, 'Lật')]);
x('PJ-E1', 'Leo/need: Ready Steady', 'Synchro L7', B.synchro(7), 2500, 2000, [P.search(1), rep(P.x('quái leoneed khác miễn phá bởi hiệu ứng', 400), 0.6)]);
x('PJ-E2', 'MORE MORE JUMP!: Thần Tượng Đứng Dậy', 'Synchro L7', B.synchro(7), 2400, 2400, [rep(P.x('quái mmj bị phá: hồi 1000 + bốc 1', 650), 0.9)]);
x('PJ-E3', 'Vivid BAD SQUAD: Vượt Qua RAD WEEKEND', 'Synchro L8', B.synchro(8), 2600, 2000, [P.x('+200/Combo (~4)', 560), rep(P.x('Full Combo: đánh 2 lần', 500), 0.5)]);
x('PJ-E4', 'Wonderlands×Showtime: Show Phải Tiếp Tục', 'Synchro L7', B.synchro(7), 2500, 2200, [rep(P.x('1 quái đối thủ không đánh 2 lượt', 400), 1.5), CB11(1, 60)]);
x('PJ-E5', '25-ji, Nightcord de.: Bài Hát Cứu Rỗi', 'Synchro L8', B.synchro(8), 2600, 2600, [rep(P.negMon(), 1.5), rep(P.destroy(1), 0.75, 'Full Combo: phá luôn')],
  { text: 'Synchro vô hiệu hiệu ứng quái mỗi lượt, lại là đích của "Mafuyu" (gọi không cần Tuner) (+23%). 2600/2600 → 2400/2000.', atk: 2400, def: 2000 });

// ═════════ expansion-12 (commit 3f9822c, phiên card-expansion-cn): Hệ Đấu Đồ + meme Trung Quốc — đề xuất chưa áp ═════════
sec('Mở rộng 12 — Hệ Đấu Đồ (DD)');
m('DD1', 'Gấu Trúc Mặt Người 熊猫头', 4, 1500, 1200, [P.pend(), rep(P.x('Scale Nhanh: nhét 1 quái Pendulum vào Extra + bốc 1', 300), 1.5), rep(P.search(1), 0.8)],
  { text: 'Vừa đào bài bằng Scale vừa tìm Phép/Bẫy khi Pendulum Summon (+30%); cùng "Nhóm Chat Đấu Đồ" là mỗi Phép/Bẫy của đối thủ cho bạn bốc 2 (đề xuất chính ở DD11). 1500/1200 → 1300/1000.', atk: 1300, def: 1000, note: 'Vẫn +12%: lá mở hệ.' });
m('DD2', 'Kim Quán Trường Cười Ha Hả 金馆长', 3, 1200, 900, [P.pend(), P.x('Scale: quái vừa Pendulum Summon không chết do chiến đấu', 200), P.x('gửi 1 quái Pendulum từ bộ vào Extra ngửa (= tìm cho Pendulum Summon)', 400)],
  { text: '"Khi được triệu hồi" (mọi kiểu) nên mỗi lần Pendulum Summon lại nhét thêm quái vào Extra (+29%). Hiệu ứng quái 1 lần/lượt theo tên; 1200/900 → 1000/800.', atk: 1000, def: 800, note: 'Vẫn +16%.' });
m('DD3', 'Tôi Là Ai? Tôi Đang Ở Đâu? Tôi Đang Làm Gì?', 2, 700, 700, [P.pend(), rep(P.x('Scale Nhanh: quái kích hoạt hiệu ứng không được tấn công', 250), 1.5), P.pos()],
  { text: 'Lá 2 sao có cả Scale Nhanh lẫn hiệu ứng khi triệu hồi (+40%). 700/700 → 300/300.', atk: 300, def: 300 });
m('DD4', 'Tôi Chỉ Ra Ngoài Mua Xì Dầu 打酱油', 1, 100, 100, [P.pend(), rep(P.heal(300), 1.5), P.untargetable()]);
m('DD5', 'Nằm Thẳng 躺平', 3, 0, 2100, [P.pend(), P.x('Scale: quái thủ +300 DEF', 100), P.x('thế thủ không chết do chiến đấu', 400)]);
m('DD6', 'City Không City? City不City', 4, 1600, 1000, [P.pend(), rep(P.atkTurn(300), 2), rep(P.x('đánh 2 lần', 500), 0.5)]);
m('DD7', 'Tôi Và Các Bạn Nhỏ Của Tôi Đều Kinh Ngạc', 4, 1400, 1400, [P.pend(), rep(P.token(1, 150), 0.7), P.token(2, 200)]);
m('DD8', 'Tôi Đã Dùng Hết Sức Mạnh Hồng Hoang 洪荒之力', 6, 2300, 1000, [P.pend(), rep(P.atkTurn(500), 1.5), rep(P.atkTurn(1000), 1.5), P.x('về thủ ở End Phase', -50)]);
m('DD9', 'Tôi Khó Quá Rồi 我太难了', 2, 600, 900, [P.pend(), rep(P.recover(1), 1.05, 'Scale Nhanh khi quái Đấu Đồ bị phá'), P.x('bị phá thì lên Vùng Pendulum', 200)],
  { text: 'Lá 2 sao có Scale lấy lại bài + tự quay về Vùng Pendulum (+40%). 600/900 → 300/600.', atk: 300, def: 600 });
m('DD10', 'Cậu Có Áp Lực, Tôi Có Áp Lực 你有壓力，我有壓力', 4, 1800, 600, [P.pend(), rep(P.burn(300), 0.9), P.x('bị đánh: mỗi bên mất 500 (đối xứng)', 0)]);
s('DD11', 'Nhóm Chat Đấu Đồ 斗图群', 'spell', 'field', [P.atkTeam(200), rep(P.draw(1), 2, 'mỗi lần rep ảnh, 1 lần/lượt')],
  { text: 'Bốc 1 mỗi lượt chỉ bằng việc nối chuỗi (+48%); cùng Scale của DD1 là mỗi Phép/Bẫy của đối thủ cho bạn bốc 2. Chỉ bốc khi lá Đấu Đồ của bạn là **rep cuối** (mắt xích cuối) của chuỗi.', p: [P.atkTeam(200), rep(P.draw(1), 1)] });
s('DD12', 'Thơm Thật! 真香', 'spell', 'quickplay', [P.x('chép 1 Phép Thường trong mộ đối thủ', 500), P.x('loại bỏ lá đó', 50)],
  { text: 'Chép được cả lá giới hạn 1 bản ("Chiến Tranh Meme" PN17, "Cân Bằng Hoàn Hảo" CP9) = thêm 1 lần dùng lá tuyệt chiêu (+22%). Không chọn được lá có giới hạn 1 bản/bộ (cùng luật đã áp cho "Rơi Não" PN7).', p: [P.x('chép 1 Phép Thường (không giới hạn 1 bản)', 450), P.x('loại bỏ lá đó', 50)] });
s('DD13', 'Duang~', 'spell', 'quickplay', [P.effInd(), P.atkTurn(500), rep(P.x('đặt 1 quái Pendulum từ bộ vào Vùng Pendulum', 450), 0.6, 'nếu là rep ảnh')],
  { text: 'Bảo vệ + tăng ATK + tìm Scale từ 1 Phép Nhanh (+82%). Bỏ +500 ATK; vế đặt Scale chỉ khi lá này là **rep cuối** (không phải chỉ rep ảnh).', note: 'Vẫn +29%: lá trụ của cơ chế rep cuối; theo dõi.', p: [P.effInd(), rep(P.x('đặt 1 quái Pendulum từ bộ vào Vùng Pendulum', 450), 0.4)] });
s('DD14', 'Giả Quân Bằng, Mẹ Cậu Gọi Về Ăn Cơm', 'spell', 'normal', [P.draw(1), P.x('quái Extra Deck của đối thủ bị "trả về tay" = về Extra (xoá)', 300)],
  { text: 'Nhìn đối xứng nhưng quái Fusion/Synchro/Xyz/Link của đối thủ bị trả về Extra Deck = bị xoá, còn quái của bạn chỉ về tay (+40%). Chỉ chọn quái **Main Deck**.', p: [P.draw(1)] });
s('DD15', 'Tỏi Chim, Tỏi Chim 蒜鸟蒜鸟', 'trap', 'counter', [P.negAttack(), P.bounce(1), P.x('trả quái của mình về tay (dùng lại được)', -150)],
  { note: '+20%. Lưu ý: nếu quái tấn công là quái Extra Deck thì "về tay" = về Extra Deck (xoá luôn); mạnh hơn điểm một chút, chấp nhận vì là Bẫy Phản 1 lần.' });
s('DD16', 'Rất Mạn Diệu 很曼妙', 'trap', 'normal', [rep(P.negMon(), 0.7), rep(P.x('úp lại dùng tiếp', 400), 0.5, 'nếu là rep cuối')]);
s('DD17', 'No Zuo No Die 不作死就不会死', 'trap', 'normal', [rep(P.x('vô hiệu + phá lá trả LP làm chi phí', 750), 0.3)], { note: 'Lá tech (−59%), khắc chế Skill issue, Ý kiến hay đấy, Ký Séc, Thẻ Đen…; giữ.' });
s('DD18', 'Đi Làm Thì Cơ Bản, Tan Làm Thì Không Cơ Bản', 'spell', 'normal', [P.x('tìm 1 (Main 1) hoặc tìm 2 bỏ 1 (Main 2)', 525)]);
s('DD19', 'Đặt Mục Tiêu Nhỏ Trước Đã…', 'spell', 'normal', [rep(P.draw(2), 0.5, 'đối thủ mất ≥1000 LP trong lượt')], { note: 'Hơi yếu (−20%); hợp bộ đốt/hút máu (Cà Khịa, CKG). Giữ.' });
s('DD20', 'Nội Quyển 内卷', 'spell', 'continuous', [rep(TC(1), 3, 'mỗi lần đối thủ tìm bài, tối đa 5'), P.x('bỏ 3: mỗi bên xáo 1 lá tay vào bộ (đối xứng)', 0)],
  { note: 'Hơi yếu (−31%), lá tech chống tìm bài. **Cách đếm Tín chỉ:** lá mang tag `sinh-vien` nên đã là "lá Sinh Viên ngửa" theo luật Sinh Viên; Tín chỉ trên nó được cộng chung như mọi Tín chỉ trên sân, không cần luật mới. Câu "Bạn có thể dùng Tín chỉ trên lá này cho hiệu ứng Sinh Viên" thừa, có thể bỏ.' });
x('DD-E1', 'Đấu Đồ Ba Trăm Hiệp', 'Xyz R4', B.xyz(4), 2400, 1800, [rep(P.negSpell(), 2), P.x('rep cuối: gắn lá bị vô hiệu làm nguyên liệu', 100)]);
x('DD-E2', 'Vua Đấu Đồ 斗图王', 'Synchro L7', B.synchro(7), 2600, 2000, [rep(P.destroy(1), 0.75, 'chuỗi ≥3, rep cuối của bạn'), P.x('bị phá: đặt Scale từ Extra', 200)]);
x('DD-E3', 'Kho Biểu Cảm 表情包', 'Link-2', B.link(2), 1500, 0, [P.untargetable(), rep(P.recover(1), 1.5)]);
x('DD-E4', 'Gấu Trúc Kim Quán Trường', 'Link-3', B.link(3), 2300, 0, [rep(P.x('Nhanh: bỏ 1 lá, vô hiệu 1 lần kích hoạt bất kỳ', 450), 1.5)],
  { note: '−10%: ổn. Vô hiệu mọi thứ mỗi lượt nhưng trả 1 lá mỗi lần là giá chuẩn; nguyên liệu chỉ định 2 lá tên riêng. Giữ, theo dõi.' });
x('DD-E5', 'Nhìn Gì? Nhìn Mày Thì Sao?', 'Xyz R4', B.xyz(4), 2500, 1600, [rep(P.x('ép chiến đấu ngay ở Main 1 (xoá 1 quái yếu hơn)', 450), 2)]);
sec('Mở rộng 12 — lá lẻ meme Trung Quốc (CN)');
s('CN1', 'Đại Sư Huynh, Sư Phụ Bị Yêu Quái Bắt Đi Rồi!', 'trap', 'normal', [rep(P.ssDeck(), 0.5, 'khi quái bị cướp/trả về/loại bỏ')], { note: 'Lá tech (−45%); giữ.' });
s('CN2', 'Bảy Mươi Hai Phép Biến Hoá', 'spell', 'quickplay', [P.x('biến 1 quái thành Brainrot + thay nguyên liệu chỉ định', 300)], { note: 'Lá nối hệ (−33%); giữ. Rủi ro: thay nguyên liệu đích danh cho "Anh Em Ném Bom" (Bombardiro + Bombombini) — chấp nhận.' });
s('CN3', 'Yêu Quái, Ăn Một Gậy Của Lão Tôn!', 'spell', 'quickplay', [P.x('lật ngửa 1 quái úp', 150), rep(P.destroy(1), 0.4, 'nếu là quái hiệu ứng')], { note: 'Hơi yếu (−18%); giữ.' });
s('CN4', 'Ăn Thịt Đường Tăng Trường Sinh Bất Lão', 'spell', 'normal', [P.heal(1500), rep(P.draw(1), 0.2)]);
s('CN5', 'Thần Thiếp Làm Không Được A!', 'trap', 'counter', [rep(P.x('hiệu ứng bỏ bài/gửi mộ/mất LP áp cả lên đối thủ', 900), 0.4)], { note: 'Lá tech (−28%); giữ.' });
s('CN6', 'Dung Ma Ma Châm Kim', 'trap', 'continuous', [rep(P.x('1 quái −300 ATK mỗi Standby đối thủ', 210), 2)],
  { text: 'Yếu (−35%): −300 mỗi lượt quá chậm. −300 → −500.', p: [rep(P.x('1 quái −500 ATK mỗi Standby đối thủ', 350), 2)] });
s('CN7', 'Thà Ngồi Khóc Trong Xe Sang Còn Hơn Cười Sau Xe Đạp', 'spell', 'normal', [P.x('hồi 1000 hoặc tìm 1 quái Tổng Tài', 450), P.x('không đánh thẳng lượt này', -50)], { note: 'Hơi yếu (−20%); giữ.' });
s('CN8', 'Bing Chilling 冰淇淋', 'spell', 'quickplay', [P.x('đóng băng LP 2 bên trước hiệu ứng tới hết lượt kế', 500)],
  { note: '+11%: ổn trung bình, nhưng là lá khoá cứng các bộ đốt/hút máu (Cà Khịa, CKG) và chặn cả "Đổi trắng thay đen". Cần ghi rõ: **chi phí trả LP vẫn trả được** (không phải hiệu ứng), và sát thương chiến đấu không bị chặn.' });

// ═════════ expansion-15 (commit 1efd116, phiên One Piece): Hệ One Piece — đề xuất chưa áp ═════════
const BT = (n = 1) => it(`${n} Truy nã (+100 ATK lâu dài, đổi được ra bài)`, 100 * n);
sec('Mở rộng 15 — Hệ One Piece');
m('OP1', 'Tôi Sẽ Trở Thành Vua Hải Tặc!', 4, 1700, 1000, [P.search(1), rep(BT(1), 0.6)]);
m('OP2', 'Thịt!!!', 3, 1200, 1200, [rep(P.x('bỏ 1 lá: +500 ATK + 1 Truy nã', 0), 1.5), P.heal(1000)]);
m('OP3', 'Nothing Happened', 4, 1600, 1600, [rep(P.x('gánh 1 lần bị phá cho quái mu-rom khác (−1000 ATK/DEF)', 270), 1.5), P.x('nối CP29', 50)]);
m('OP4', 'Nami Mắt Beri', 3, 1000, 1200, [rep(P.x('bỏ 2 Truy nã: bốc 1', 200), 1.5), rep(BT(1), 0.3)]);
m('OP5', 'Usopp, Thuyền Trưởng Của 8000 Quân', 3, 900, 1100, [P.x('2 token mồi, mỗi cái chặn 1 đòn', 600), P.x('tag chéo', 100)],
  { note: '**Vế chết:** token 1 sao không làm nguyên liệu được cho Xyz Hội Anh Em nào (hệ chỉ có hạng 3 và 4). Đổi token thành 3 sao, hoặc bỏ câu "dùng được làm nguyên liệu Xyz cho Hội Anh Em".' });
m('OP6', 'Chopper: Khen Tôi Cũng Chẳng Vui Đâu, Đồ Ngốc!', 2, 600, 800, [rep(P.heal(300), 2), rep(P.recover(1), 1.5)],
  { text: 'Lá 2 sao lấy lại 1 quái mỗi lượt (+29%). 600/800 → 400/600.', atk: 400, def: 600 });
m('OP7', 'Let Sanji Cook', 4, 1600, 1200, [rep(P.x('bỏ 1 lá: hồi 400 × số thành viên', 0), 1.5), P.x('tag chéo', 100)]);
m('OP8', 'SUPER!', 4, 1700, 1500, [rep(P.atkSelf(300), 1.5), rep(P.x('cả sân về thế công +300', 270), 1)], { text: 'Thân 4 sao chỉ số cao kèm 2 vế tăng ATK (+21%). 1700/1500 → 1600/1200.', atk: 1600, def: 1200 });
m('OP9', 'Yohohoho — Skull Joke!', 4, 1400, 1000, [P.x('1 lần/ván tự hồi sinh', 450), BT(0.7)]);
m('OP10', 'Tôi Muốn Sống!', 4, 1500, 1400, [rep(P.atkTurn(500), 0.8, 'cả băng, chỉ khi bị đối thủ đưa xuống mộ'), rep(P.ssGY(1), 0.7)]);
m('OP11', 'Cảm Ơn Vì Đã Yêu Thương Em', 4, 1900, 0, [rep(P.x('lá luffy +1000 vĩnh viễn + 2 Truy nã', 840), 0.7), P.x('tag chéo', 100)]);
m('OP12', 'Buggy Sống Sót Trước Ba Đô Đốc', 2, 500, 500, [rep(P.negMon(), 0.2, 'đồng xu, khi bị nhắm'), BT(2), P.x('tag chéo', 100)]);
m('OP13', 'Râu Đen Viết Luận', 5, 2100, 1600, [rep(P.x('bốc 1 bỏ 1 + 1 Tín chỉ', 200), 1.5), rep(P.atkSelf(500), 0.2), P.x('tag chéo', 100)]);
s('OP14', 'The One Piece Is Real!', 'spell', 'field', [P.atkTeam(200), rep(BT(1), 1.5), rep(P.search(1), 2, 'mỗi lượt tìm 1 Trái Ác Quỷ')],
  { text: 'Phép Sân tìm bài mỗi lượt (+86%, cùng khuôn "Miku Expo"). Chỉ tìm 1 Trái Ác Quỷ **khi kích hoạt**.', p: [P.atkTeam(200), rep(BT(1), 1.5), P.search(1)] });
s('OP15', 'Gomu Gomu no Mi', 'spell', 'equip', [P.atkSelf(800), rep(P.x('không chết trong chiến đấu (gần như mọi quái đối thủ không có Truy nã)', 400), 0.9), P.x('tính là 2 nguyên liệu Link khác tên', 350), P.x('Sợ nước', -50)],
  { text: 'Ba lợi trên 1 lá (+144%), và vế "2 nguyên liệu khác tên" cho ra Gear 5 (Link-4) chỉ với 3 quái từ lượt 2. Bỏ vế 2 nguyên liệu; +800 → +500 ATK.', note: 'Vẫn +32%: Trái Ác Quỷ được phép mạnh vì có Sợ nước và luật "ăn 2 trái là nổ".', p: [P.atkSelf(500), rep(P.x('không chết trong chiến đấu', 400), 0.9), P.x('Sợ nước', -50)] });
s('OP16', 'Ăn Trái Ác Quỷ Là Mất Khả Năng Bơi', 'spell', 'equip', [P.atkSelf(1000), P.unaffTrap(), P.x('Sợ nước', -50), BT(0.7)],
  { text: '+1000 ATK + miễn Bẫy (+94%). +1000 → +500 ATK.', note: 'Vẫn +24%, cùng lý do OP15.', p: [P.atkSelf(500), P.unaffTrap(), P.x('Sợ nước', -50), BT(0.7)] });
s('OP17', 'Sao Không Thả Nổi Mà Chill?', 'spell', 'quickplay', [P.x('bỏ Sợ nước + không chết trong chiến đấu 1 lượt, hoặc lấy lại 1 Trái', 400)]);
s('OP18', 'God Usopp', 'trap', 'normal', [P.reveal(), P.negAttack(), rep(BT(2), 0.4)]);
s('OP19', 'Galaxy Impact', 'spell', 'quickplay', [rep(P.x('không chết + xuyên giáp + phá được quái "không bị phá"', 700), 0.8)], { note: '+24%: Phép Nhanh chỉ cho quái one-piece; chấp nhận.' });
s('OP20', 'Shanks Haki 🥶', 'trap', 'normal', [P.x('mọi quái ≤4 sao đối thủ về thủ, khoá đổi thế tới hết lượt kế', 900), rep(P.x('có 5 Truy nã: mọi quái không phải Link', 300), 0.3)],
  { text: 'Khoá đổi thế 2 lượt = đối thủ mất trọn 1 lượt tấn công (+80%); bản 5 Truy nã gần như "Stop Defense" toàn sân. Bỏ vế "không thể đổi thế" và vế 5 Truy nã; chỉ còn đổi quái ≤4 sao về thủ.', p: [P.x('mọi quái ≤4 sao đối thủ về thế thủ', 600)] });
s('OP21', 'Truy Nã: Dead or Alive', 'spell', 'normal', [BT(2.5), P.x('không đánh thẳng lượt này', -20)],
  { text: 'Rất yếu (−54%). Số Truy nã bằng **2 ×** số thành viên.', p: [BT(5), P.x('không đánh thẳng lượt này', -20)] });
s('OP22', 'Going Merry Về Với Biển', 'spell', 'continuous', [rep(P.ssGY(2), 0.5, 'cần 3 Ký ức và bị gửi xuống mộ'), P.x('tag chéo', 50)],
  { text: '**Thiếu cách tự kích:** lá chỉ chạy "khi bị gửi xuống mộ" mà không có cách nào để bạn tự gửi nó → phụ thuộc đối thủ phá giúp. Thêm: "Khởi động, khi có từ 3 Ký ức: gửi lá này xuống mộ".', p: [rep(P.ssGY(2), 0.6), P.x('tag chéo', 50)] });
s('OP23', 'Oda Nghỉ Tuần', 'trap', 'normal', [P.x('khoá hồi sinh + hiệu ứng mộ cả hai bên tới hết lượt kế', 500)],
  { note: '−9%: ổn. Khoá cả hai bên nên tự khoá luôn hệ mộ của chính mình; khắc chế Toang/Vocaloid/Mèo mạnh nhưng chỉ 2 lượt, yếu hơn "Tắt thông báo" (khoá vĩnh viễn, 1 bên). Giữ.' });
x('OP-E1', 'Gear Second', 'Link-2', B.link(2), 2000, 0, [P.x('đánh quái 2 lần', 500), BT(0.7)], { note: '+17%: như Star Platinum sau khi siết (2 lần, chỉ vào quái); chấp nhận.' });
x('OP-E2', 'Gear Fourth: Boundman', 'Link-3', B.link(3), 2600, 0, [P.x('Nâng cấp từ Gear Second', 300), rep(P.x('bỏ 2 Truy nã: phá 1 lá', 410), 1.5)]);
x('OP-E3', 'Gear 5: Nika Cười Ha Ha Ha', 'Link-4', B.link(4), 3000, 0, [P.x('Nâng cấp từ Gear Fourth', 300), rep(P.x('Nâng cấp: mọi quái đối thủ về thủ', 400), 0.5), rep(P.x('đặt ATK 1 quái 0…2× gốc (hạ quái đối thủ về 0 hoặc tự lên 6000)', 600), 1.5), P.x('đối thủ không phản ứng khi nó tấn công', 400)],
  { text: 'Tự đặt ATK của chính nó lên 6000 + đối thủ không phản ứng khi tấn công = 1 đòn gần đủ kết liễu. Theo gợi ý của phiên One Piece: **chỉ chọn quái của đối thủ** (giữ 0…2×, dùng để hạ quái đối thủ).', p: [P.x('Nâng cấp từ Gear Fourth', 300), rep(P.x('Nâng cấp: mọi quái đối thủ về thủ', 400), 0.5), rep(P.x('đặt ATK 1 quái đối thủ 0…2× gốc', 450), 1.5), P.x('đối thủ không phản ứng khi nó tấn công', 400)] });
x('OP-E4', 'Bow Down to Shanks', 'Link-3', B.link(3), 2500, 0, [P.x('quái ≤4 sao đối thủ không tấn công được', 600), P.x('1 lần/ván: tìm Luffy + 3 Truy nã', 660)], { note: '+14%; giữ.' });
x('OP-E5', 'Sabo Còn Sống!', 'Link-2', B.link(2), 1800, 0, [rep(P.atkSelf(1000), 0.4, 'nếu Ace ở mộ'), P.x('bị phá: về Extra + gọi Luffy từ mộ', 750)], { text: 'Link-2 tự quay lại Extra Deck và còn gọi Luffy (+29%). ATK 1800 → 1500.', atk: 1500 });

// ═════════ expansion-17 (commit 4f7eaa5): Hệ VTuber — đề xuất chưa áp ═════════
const STR17 = (n = 1) => it(`${n} Stream`, 150 * n); // Stream ≈ Donate/Nhịp: 2 = chép 1 Phép, 3 = bốc 2 (Link), 5 = +1000 vĩnh viễn
sec('Mở rộng 17 — Hệ VTuber');
m('VT1', 'Peko Peko', 4, 1500, 1300, [P.pend(), rep(STR17(1), 0.5 * 2, 'khi đối thủ dùng Bẫy'), P.burn(600)]);
m('VT2', 'A', 3, 1000, 1200, [P.pend(), P.atkTeam(200), P.search(1)], { text: 'Thân 3 sao + Scale tăng ATK + tìm bài khi triệu hồi thường (+27%). 1000/1200 → 800/1000.', atk: 800, def: 1000 });
s('VT3', 'Senpai Tax', 'spell', 'quickplay', [rep(P.x('bốc 1 + đối thủ mất 500', 700), 0.5, 'phá quái sao cao hơn trong chiến đấu')], { note: 'Hơi yếu (−22%); giữ.' });
m('VT4', 'Doog', 4, 1700, 1000, [P.pend(), P.x('Scale: quái VTuber tấn công miễn Bẫy chọn mục tiêu', 150), rep(P.discardOpp(1), 0.5)]);
m('VT5', 'Ahoy!', 5, 2000, 1600, [P.pend(), P.x('lấy 1 Phép từ mộ đối thủ úp cho mình', 450)],
  { text: '+15%, đúng ngưỡng. **Cần chặn:** không được lấy lá giới hạn 1 bản/bộ (vd. "Chiến Tranh Meme", "Tuyệt đối điện ảnh", "Búng Tay") — nếu không thì lá 1 bản của đối thủ thành lá của bạn.', note: 'Giữ chỉ số.' });
m('VT6', 'Elite', 4, 1500, 1500, [P.pend(), rep(P.x('chuyển mục tiêu tấn công/hiệu ứng sang VTuber khác', 300), 1.5)], { text: 'DEF 1500 → 1200 (+16%).', def: 1200 });
m('VT7', 'Shuba Shuba', 3, 1200, 1000, [P.pend(), rep(STR17(2), 0.9)]);
m('VT8', 'Comet', 6, 2300, 1800, [P.pend(), P.x('phá 1 Phép/Bẫy khi triệu hồi', 500), rep(P.atkSelf(500), 0.6)],
  { text: 'Quái 6 sao Pendulum (gọi lại được) mỗi lần lên sân lại phá 1 Phép/Bẫy (+21%). 2300/1800 → 2100/1600.', atk: 2100, def: 1600 });
m('VT9', "I'm a Fox, Not a Cat", 4, 1600, 1200, [P.pend(), P.x('Scale: chặn hiệu ứng nhắm của quái Mèo (hẹp)', 100)]);
s('VT10', 'Ground Pound', 'spell', 'quickplay', [rep(P.destroy(1), 0.8)]);
s('VT11', '草 (Kusa)', 'trap', 'continuous', [rep(STR17(1), 4.5, '~1.5 Phép đối thủ/lượt × 3 lượt')], { note: 'Một mình ổn (+4%); vấn đề là cộng dồn với "Livestream Bắt Đầu!" — đề xuất ở VT17.' });
s('VT12', 'Superchat Đọc Tên', 'spell', 'continuous', [rep(P.x('hồi 300 + 1 Stream', 225), 2.4)], { note: 'Hơi yếu (−17%); giữ.' });
s('VT13', 'Clip Cắt Đúng Lúc', 'spell', 'quickplay', [P.x('chép hiệu ứng Phép Thường vừa dùng (~500)', 500), P.x('bỏ 2 Stream', -300)],
  { text: 'Điểm thấp (−56%) vì Stream tính tiền, nhưng rủi ro là **chép Phép bốc bài** ("Còn thở là còn gỡ", "Ghi Âm Thử Giọng…" có giới hạn "1 lá có tên này/lượt") — chép hiệu ứng không phải kích hoạt lá nên lách được giới hạn đó, thành máy đào cho bộ Phong Ấn. Thêm: không chép Phép có giới hạn theo tên mỗi lượt (ngoài giới hạn 1 bản đã có).', note: 'Giữ chi phí; sửa vì combo, không vì điểm.' });
s('VT14', 'Collab', 'spell', 'normal', [rep(P.x('Pendulum Summon thêm 1 lần', 700), 0.9)],
  { text: 'Pendulum Summon thêm cho **mọi** hệ Pendulum (Lật Kèo, Vocaloid, Đấu Đồ) (+26%). Các quái gọi bằng lần thêm này phải là quái VTuber khác tên.', p: [rep(P.x('Pendulum Summon thêm 1 lần (chỉ VTuber)', 700), 0.8)] });
s('VT15', 'Ra Mắt 3D', 'spell', 'normal', [P.x('bỏ 5 Stream', -750), P.x('+1000 ATK/DEF gốc vĩnh viễn', 1000)], { text: 'Yếu (−50%). Chi phí 5 → 3 Stream.', p: [P.x('bỏ 3 Stream', -450), P.x('+1000 ATK/DEF gốc vĩnh viễn', 1000)] });
s('VT16', 'Graduation', 'spell', 'quickplay', [P.search(1), STR17(2)], { text: 'Tìm bài + 2 Stream từ 1 Phép Nhanh (+67%). Bỏ vế đặt 2 Stream.', p: [P.search(1)] });
s('VT17', 'Livestream Bắt Đầu!', 'spell', 'field', [rep(STR17(1), 7.5, 'tới 3 lần/lượt × ~2.5 kích hoạt × 3 lượt'), P.x('+100/3 Stream, tối đa +500', 200)],
  { text: '**Lá bạn lo đúng:** tới 3 Stream/lượt, cộng Kusa và Superchat là 5+ Stream/lượt chỉ vì đối thủ chơi bài (+104%). Tối đa **1** lần mỗi lượt.', p: [rep(STR17(1), 3), P.x('+100/3 Stream, tối đa +500', 200)] });
m('VT18', 'Neuro-sama', 4, 1600, 1200, [P.x('vô hiệu lần đốt đầu mỗi lượt', 400), P.x('tag chéo', 100)]);
s('VT19', 'Heart Heart Heart', 'spell', 'normal', [P.heal(750)], { text: 'Rất yếu (−62%). Thêm: đặt 1 Stream cho mỗi quái VTuber bạn điều khiển.', p: [P.heal(750), STR17(2.5)] });
m('VT20', 'Con Rùa Lập Trình', 2, 500, 1500, [rep(P.ssGY(1), 0.4, 'chỉ khi có Neuro-sama')]);
s('VT21', 'Cover Bài Vocaloid', 'spell', 'normal', [P.search(1), P.x('tag chéo', 50)]);
s('VT22', 'Unicorn', 'trap', 'counter', [rep(P.negSummon(), 0.4, 'chỉ Fusion / nguyên liệu có Thính'), STR17(-2)],
  { text: 'Phiên dedup thêm chi phí bỏ 2 Stream: lá tech vốn đã hẹp nay âm giá trị (−104%). Chi phí chỉ **1** Stream, và phá luôn quái đó.', note: 'Vẫn −66%: lá tech đối đầu Hệ Ngọt.', p: [rep(P.x('vô hiệu + phá', 800), 0.4, 'chỉ Fusion / nguyên liệu có Thính'), STR17(-1)] });
x('VT-E1', 'Holo Collab Lớn', 'Link-3', B.link(3), 2300, 0, [STR17(3), P.x('quái VTuber được chỉ tới miễn phá bởi hiệu ứng', 300)]);
x('VT-E2', 'Superchat Đỏ', 'Link-2', B.link(2), 1500, 0, [rep(P.x('bỏ 3 Stream: bốc 2', 350), 1.5)]);
x('VT-E3', 'Đội 3D Live', 'Link-4', B.link(4), 3000, 0, [P.x('Pendulum Summon thêm 1 lần khi ra sân', 700), P.unaffTrap()],
  { note: '−10%: ổn. Pendulum Summon thêm chỉ 1 lần (khi Link Summon), và "Tetoris" đã có giới hạn 1 lần/lượt nên không thành phá hàng loạt.' });
x('VT-E4', 'Gen Cùng Debut', 'Xyz R4', B.xyz(4), 2400, 2000, [rep(P.x('tháo 1: 2 Stream + 1 quái +500', 450), 2)]);
x('VT-E5', 'Clip Viral 1 Triệu View', 'Link-2', B.link(2), 1600, 0, [rep(P.x('bỏ 4 Stream: dùng lại 1 Phép Nhanh trong mộ rồi loại bỏ', -150), 1.5)],
  { text: 'Điểm thấp (−34%) vì 4 Stream quá đắt. Chi phí 4 → 2 Stream, **1 lần/lượt**; và như VT13: không áp dụng Phép giới hạn 1 bản hoặc có giới hạn theo tên mỗi lượt.', p: [rep(P.x('bỏ 2 Stream: dùng lại 1 Phép Nhanh trong mộ', 150), 1.5)] });

sec('Mở rộng 08 — Hệ F1 (bổ sung F1-22…30)');
s('F1-22', 'We Look Like A Bunch Of W*nkers', 'spell', 'normal', [rep(P.x('đổi cả tay + bốc thêm 1', 600), 0.35, 'thua ≥3000 LP')],
  { note: 'Không mạnh (−58%): chỉ +1 lá, điều kiện khó. Với bộ Phong Ấn còn bất lợi (xáo mảnh về bộ). Giữ.' });
s('F1-23', 'No Michael, No! That Was So Not Right!', 'trap', 'counter', [rep(P.x('vô hiệu + phá lá đổi ATK/DEF trong Damage Step', 600), 0.4)], { note: 'Lá tech (−52%); giữ.' });
m('F1-24', 'Mazespin', 3, 1200, 800, [coin('+800 khi đánh / huỷ đòn và về thủ', 240, -150)]);
s('F1-25', 'Multi 21', 'spell', 'quickplay', [P.x('gộp ATK 2 quái vào 1 (mất 1 đòn đánh)', 450)],
  { text: 'Một mình ổn (0%) vì mất đòn của quái kia. Rủi ro là ghép "DRS" / "Xe Đua Công Thức 1" (đánh 2–3 lần): phần ATK cộng thêm được nhân 2–3. Thêm: lượt này quái được cộng chỉ tấn công được 1 lần.' });
s('F1-26', 'Steiner Trượt Băng', 'spell', 'continuous', [P.x('đối thủ không đổi thế trong lượt họ', 300), P.x('quái F1 miễn đổi thế bởi đối thủ', 150)], { note: 'Lá tech (−31%); giữ.' });
s('F1-27', 'Shoey', 'spell', 'normal', [rep(P.x('hồi 1000 + bốc 1', 650), 0.8)]);
s('F1-28', 'El Plan', 'spell', 'continuous', [rep(P.x('tìm 1 quái F1 + cả đội +500', 600), 0.7, 'chậm 3 lượt')],
  { text: 'Yếu (−35%), chậm. Cần 2 counter thay vì 3 (cùng cách đã sửa "Lucia Will Appreciate This").', p: [rep(P.x('tìm 1 quái F1 + cả đội +500', 600), 0.85)] });
s('F1-29', 'Bono, My Tyres Are Gone', 'trap', 'normal', [P.recover(1)], { text: 'Yếu (−36%). Đổi thành Bẫy Duy trì, 1 lần/lượt.', kind: 'Bẫy continuous', budget: SPELL_TRAP.trap.continuous, p: [rep(P.recover(1), 2)] });
s('F1-30', 'Blue Flags!', 'trap', 'continuous', [P.x('quái F1 mạnh nhất không bị quái yếu hơn đánh', 400)], { note: 'Hơi yếu (−38%); bản Bẫy của "Ảnh Thẻ Đẹp Trai Nhất Đồn". Giữ.' });

// ═════════ expansion-14 (commit 9ce6de8, phiên 500bro): Hệ 500BRO (Bomman) — đề xuất chưa áp ═════════
const BOM5 = (n = 1) => it(`${n} C4`, 150 * n); // counter C4 (trước tên "Bom", đổi ở 5d2e89d): 3 C4 = nổ (phá 1 lá), đối thủ gỡ 1 lá/lượt bằng 500 LP
const FL5 = 0.8; // hiệu ứng Lật: phải úp trước 1 lượt, chậm
sec('Mở rộng 14 — Hệ 500BRO');
m('5B1', 'Bomman — Người Mìn', 4, 1600, 1200, [rep(BOM5(1.5), FL5, 'Lật: 1 Bom, 2 nếu lá đã có Bom')],
  { note: 'Một mình ổn (−5%). Cùng "Bom Đã Được Cài Đặt" mới thành phá hàng loạt: xem 5B11.' });
m('5B2', 'Kíp Nổ', 2, 300, 1800, [rep(P.destroy(1), 0.6 * FL5, 'Lật: phá 1 lá có Bom')]);
m('5B3', 'Mìn Úp Đường', 3, 0, 2000, [P.x('bị đánh khi úp: 2 Bom lên quái tấn công', 300), rep(P.atkTurn(500), FL5)],
  { note: 'Thấp trên giấy (−26%) vì 0 ATK; thật ra là tường thủ + gần như nổ quái tấn công ở lượt sau (2 Bom + 1 Bom bất kỳ). Giữ.' });
m('5B4', 'Một Viên AWP', 4, 1900, 600, [rep(P.x('Lật: phá 1 quái có Bom, hoặc −800 ATK', 425), FL5)]);
m('5B5', 'Rush B Không Dừng', 4, 1700, 1000, [rep(P.x('Lật: +500 ATK, miễn Phép/Bẫy đối thủ 1 lượt', 300), FL5)]);
m('5B6', 'Cắm Góc', 3, 800, 2100, [P.x('khi úp: không bị phá bởi hiệu ứng', 200), rep(P.x('Lật: úp 1 quái đối thủ', 400), FL5)],
  { text: 'Tường thủ 3 sao DEF 2100 miễn phá bởi hiệu ứng khi úp, Lật còn úp quái đối thủ (+29%). DEF 2100 → 1500.', def: 1500 });
m('5B7', 'Clutch 1 Đánh 5', 4, 1800, 1000, [rep(P.x('Lật: quái duy nhất → phá tới 2 lá có Bom; không thì 1 Bom', 435), FL5)]);
m('5B8', 'Caster Giải Ao Làng', 4, 1500, 1500, [rep(P.search(1), FL5), P.x('tính là quái Mixi khi làm nguyên liệu Link', 100)]);
m('5B9', 'Kỹ Năng 1 Tâm Sự, Kỹ Năng 2 Bia Rượu', 4, 1400, 1400, [rep(P.x('Lật: chọn +1 lá chênh lệch hoặc −400 ATK cả sân 2 lượt', 400), FL5)],
  { note: 'Vế "Tâm sự" (mỗi người bốc 1, bạn bốc thêm 1) đào bài cho bộ Phong Ấn; chậm vì phải Lật, chấp nhận.' });
s('5B10', 'Cài Bom', 'spell', 'normal', [rep(BOM5(2), 1, 'cần quái úp')],
  { text: 'Yếu (−40%): 2 Bom chưa nổ, đối thủ gỡ được bằng 500 LP. Thêm: "lượt này đối thủ không thể gỡ Bom trên lá đó".', p: [BOM5(2), P.x('chặn gỡ Bom 1 lượt', 100)] });
s('5B11', 'Bom Đã Được Cài Đặt', 'spell', 'continuous', [P.x('mỗi Standby +1 Bom lên MỌI lá đang có Bom (~2 lá nổ trong 2 lượt)', 880)],
  { text: '**Phá hàng loạt chậm:** sau 5B1/5B10/5B-E1, mọi lá có Bom lên 3 Bom trong 2 Standby và nổ; đối thủ chỉ gỡ được 1 lá/lượt (+35%). Chỉ đặt lên **tối đa 2** lá đang có Bom mỗi Standby.', p: [P.x('mỗi Standby +1 Bom lên tối đa 2 lá có Bom', 650)] });
s('5B12', 'Flash Mù Mắt', 'spell', 'quickplay', [P.x('1 quái không tấn công 1 lượt', 250), rep(P.negEffTurn(), 0.5, 'nếu nó có Bom')]);
s('5B13', 'Bom Khói', 'spell', 'quickplay', [P.x('úp lại 1 quái 500BRO (dùng lại hiệu ứng Lật)', 350), P.x('quái úp không bị nhắm 1 lượt', 150)]);
s('5B14', 'Lựu Nổ Diện Rộng', 'spell', 'normal', [rep(P.atkTurn(500), 2), P.x('quái có Bom −1000 thay vì −500', 150)]);
s('5B15', 'Studio 500Bros', 'spell', 'field', [rep(P.x('1 lần/lượt úp lại 1 quái 500BRO', 350), 1.4), rep(P.draw(1), 1.2, 'lần đầu mỗi lượt 1 lá có Bom bị phá')],
  { text: 'Vừa úp lại (dùng lại Lật) vừa bốc 1 lá mỗi lượt, kể cả lượt đối thủ (+49%). Chỉ bốc trong **lượt của bạn**.', p: [rep(P.x('1 lần/lượt úp lại 1 quái 500BRO', 350), 1.4), rep(P.draw(1), 0.6)] });
s('5B16', 'Vào Đội Hình!', 'spell', 'fusion', [P.x('Dung hợp, chỉ bằng quái úp (hiệu ứng Lật không chạy)', 400)],
  { note: 'Thấp (−43%) vì ràng buộc "chỉ quái úp" nặng; là lá trụ của hệ, không cần buff. Engine cần cờ "nguyên liệu phải úp".' });
s('5B17', 'Molotov Vào Chuồng Gà', 'spell', 'quickplay', [P.x('phá tới 2 Token (trung bình mọi thế trận; với CKG ~600)', 300), P.x('mất 300/Token', -75), rep(BOM5(1), 0.4, 'nếu là Gà Chiên')],
  { note: '**Thế trận 500BRO vs CKG ≈ 55% cho 500BRO, không phải hard counter (dưới ngưỡng 60%, chưa cần nới).** Lý do: (1) 5 lá khắc đều 1 lần hoặc có chi phí: Molotov phải đánh trúng lúc Token Gà chưa thành nguyên liệu Xyz (Gà Nhà gọi rồi Xyz ngay), Caster Đọc Trận tốn 800 LP và chỉ chặn 1 hiệu ứng tháo; (2) đường thắng chính của CKG là hút LP bằng Phép (Đưa Tiền Đây, Lửa, Giận Dữ, Chicken Gang) không cần chạm tới quái úp, mà Phân Tích Sau Trận gần như vô dụng (xem 5B19); (3) 500BRO thật sự chặn được đòn kết liễu CKG-E5 (Giữ Site, Mìn Úp Đường) và Đại Chiến Hai Thế Giới ăn ATK theo nguyên liệu Xyz. Lưu ý ngược: "Absolute Freaky" (CKG8) đổi thế quái úp lên ngửa = lật → hiệu ứng Lật của 500BRO vẫn chạy. Showmatch (5B21) và Molotov là lá chỉ dùng tốt khi gặp CKG/bộ token; với bộ khác gần như chết — tốt cho việc "khắc" không lan sang hệ khác.' });
s('5B18', 'Caster Đọc Trận', 'trap', 'normal', [P.pay(800), rep(P.x('vô hiệu 1 hiệu ứng có chi phí tháo nguyên liệu Xyz', 600), 0.6, 'cần đối thủ chơi Xyz')],
  { note: 'Lá tech (−71% trung bình; gặp CKG/Hội AE ~−27%). Giữ: đúng vai "khắc có chi phí".' });
s('5B19', 'Phân Tích Sau Trận', 'trap', 'counter', [P.x('gửi 1 quái úp xuống mộ (chi phí)', -300), rep(P.x('cướp phần hồi LP của hiệu ứng hút máu', 250), 0.6)],
  { text: 'Âm giá trị: mất 1 quái úp để đổi chiều ~500 LP hồi máu (chỉ có tác dụng với CKG). Bỏ chi phí; thêm "rồi bạn bốc 1 lá".', note: 'Vẫn yếu ngoài thế trận CKG; lá tech.', p: [rep(P.x('cướp phần hồi LP + bốc 1', 650), 0.6)] });
s('5B20', 'Giữ Site', 'trap', 'normal', [P.x('gọi úp 1 quái 500BRO từ tay', 350), P.x('ép đòn đánh thẳng vào nó', 300)], { note: '+18%: chặn đúng đòn kết liễu CKG-E5; với mọi bộ khác là bẫy chặn đánh thẳng bình thường. Chấp nhận.' });
s('5B21', 'Showmatch 500Bros vs CKG', 'spell', 'normal', [rep(P.x('tháo 1 nguyên liệu + ép 2 quái đấu nhau (không sát thương)', 630), 1, 'chỉ khi đối thủ có quái ckg')],
  { note: '+26% khi gặp CKG, chết với mọi bộ khác (điều kiện "đối thủ điều khiển quái ckg"). Lá chỉ để ăn thế trận; giữ, 1 lần/lượt đã có.' });
s('5B22', 'Tăng 2 Để Hôm Sau', 'spell', 'quickplay', [P.ssGY(1), P.x('úp lại = dùng lại Lật', 100), rep(P.x('+1 Donate', 150), 0.3)],
  { text: 'Hồi sinh **mọi** quái (của bất kỳ hệ nào) bị phá trong chiến đấu (+33%). Chỉ quái 500BRO; 1 lần/lượt.', p: [rep(P.ssGY(1), 0.8), P.x('úp lại = dùng lại Lật', 100), rep(P.x('+1 Donate', 150), 0.3)] });
x('5B-E1', '500 Anh Em', 'Fusion L10 (5 quái úp)', B.fusion([4, 4, 4, 4, 4]), 3000, 2500, [P.x('ra sân: 1 Bom lên mọi lá đối thủ (~4)', 600), rep(P.x('phá mọi lá có ≥2 Bom (cùng 5B11 = dọn sân mỗi lượt)', 1100), 1.5)],
  { text: 'Công thức 5 nguyên liệu làm ngân sách vô nghĩa (11220). Nhưng định tính: ra sân đặt 1 Bom lên mọi lá, Standby sau "Bom Đã Được Cài Đặt" thêm 1 Bom → hiệu ứng "phá mọi lá có từ 2 Bom" là **dọn sạch sân đối thủ mỗi lượt**. Đổi thành "1 lần/lượt: phá **tối đa 2** lá có từ 2 Bom".', note: 'Gọi được rất khó (5 quái úp cùng lúc = đầy cả 5 ô quái); nếu mô phỏng cho thấy không ai gọi được thì có thể giữ bản gốc.', p: [P.x('ra sân: 1 Bom lên mọi lá đối thủ (~4)', 600), rep(P.x('phá tối đa 2 lá có ≥2 Bom', 900), 1.5)] });
x('5B-E2', 'Người Mìn Phát Nổ', 'Fusion L6', B.fusion([4, 4], true), 2400, 1800, [rep(P.burn(300), 2.4, '~2 lá có Bom bị phá × 2 lượt, trần 900/lượt')], { note: 'Thấp trên giấy (−28%) vì nguyên liệu chỉ định đích danh; giữ.' });
x('5B-E3', 'Hai Caster Một Trận', 'Fusion L5', B.fusion([4, 4]), 2000, 2000, [rep(P.x('bỏ 2 Bom đối thủ: vô hiệu hiệu ứng quái', 300), 1.5)], { note: 'Thấp trên giấy (−29%) vì chi phí là Bom (tài nguyên tấn công); giữ.' });
x('5B-E4', 'Ace Năm Mạng', 'Fusion L7 (3 ng.liệu)', B.fusion([4, 4, 4]), 2600, 1500, [P.x('đánh thêm tới 2 lần (quái có Bom)', 600), P.x('không đánh trực tiếp', -200)], { note: 'Thấp trên giấy (−46%) do công thức 3 nguyên liệu; để mô phỏng quyết định.' });
x('5B-E5', 'Đại Chiến Hai Thế Giới', 'Fusion L8', B.fusion([4, 4]), 2700, 2200, [P.x('+200/nguyên liệu Xyz đối thủ (gặp CKG ~+600)', 200), rep(BOM5(1), 0.6, 'lên quái Xyz đối thủ')], { note: 'Hơi yếu (−16%) ngoài thế trận Xyz; giữ.' });

// ═════════ expansion-16 (commit d06a99e, phiên acn): Hệ ACN — đề xuất chưa áp ═════════
// 1 Điểm ≈ nửa sao vật tế Nghi lễ (2 Điểm = 1 sao), lại nằm trên lá đối thủ: tính 75 điểm/Điểm.
const DIEM16 = (n = 1) => it(`${n} Điểm`, 75 * n);
sec('Mở rộng 16 — Hệ ACN');
m('ACN1', 'Anh Công Nhân', 4, 1600, 1200, [P.search(1)]);
m('ACN2', '99% Anh Em Xem Video Này Đều Là Fan Cứng', 3, 1300, 900, [DIEM16(2), rep(P.draw(1), 0.6, 'khi bị tế cho Nghi lễ ACN')]);
m('ACN3', 'Không Liên Quan Tới ACN Là Bỏ Qua', 2, 800, 700, [rep(P.negEffTurn(), 1.5, 'Nhanh, 1 lần/lượt'), DIEM16(1)],
  { text: 'Lá 2 sao vô hiệu Nhanh mỗi lượt (+35%; cùng khuôn "Seen không rep", "Gọi Mãi Không Thèm Quay Lại" đã hạ chỉ số). 800/700 → 600/500.', atk: 600, def: 500 });
m('ACN4', 'Đăng Art Lên Kênh Của Tao Xong Tự Ghi Là Tao', 4, 1400, 1300, [rep(P.x('cướp quái có Điểm cao tới End Phase (tế/làm nguyên liệu được = xoá vĩnh viễn)', 800), 0.8 * 1.5, '"Abcxyz" chấm 10 là có mục tiêu mỗi lượt')],
  { text: 'Cùng ACN10 (chấm X = 10) là mỗi lượt cướp 1 quái rồi tế luôn cho Nghi lễ ACN = xoá vĩnh viễn (+20%; lỗi như "Trà xanh" v1). Quái bị cướp không thể bị tế và không thể làm nguyên liệu.', p: [rep(P.control(), 0.8 * 1.5)] });
m('ACN5', 'Những Câu Chuyện Được Kể Bởi Chuột', 1, 200, 200, [P.x('xếp 3 lá trên cùng bộ đối thủ', 200), DIEM16(1)], { note: 'Hơi yếu (−18%); Tuner 1 sao duy nhất của hệ, giữ.' });
m('ACN6', 'Hệ Thống Phòng Không Của Kênh', 4, 0, 2000, [rep(DIEM16(2), 1.5), rep(P.destroy(1), 0.3 * 1.5, 'chỉ khi quái đó vốn đã có ≥5 Điểm')],
  { text: 'Rất yếu (−41%): quái vừa triệu hồi gần như không bao giờ có sẵn Điểm, nên vế phá hầu như không chạy. Phá nếu quái đó có **từ 4 Điểm** sau khi đặt; chỉ số 0/2000 → 1000/2000.', atk: 1000, p: [rep(DIEM16(2), 1.5), rep(P.destroy(1), 0.5 * 1.5)] });
m('ACN7', 'Tôi Chơi Minecraft Trong Elden Ring', 7, 2400, 1800, [rep(P.x('triệu hồi thường không tế (bỏ 6 Điểm trên sân đối thủ)', 550), 0.6), P.x('1 lần/trận tự hồi sinh', 450)],
  { note: '+7%, giữ. "Không cần hiến tế" có giá thật: bỏ 6 Điểm là xoá hết nhiên liệu Nghi lễ và các điều kiện Điểm cao/thấp trên sân đối thủ.' });
x('ACN8', 'Hãy Làm Người Thật Tốt', 'Nghi lễ L8', B.ritual(8), 2500, 2800, [P.heal(1000), rep(P.x('không chết do chiến đấu khi LP cao hơn', 400), 0.5), rep(P.x('Nhanh: vô hiệu hiệu ứng nhắm lá của bạn', 600), 1.5)],
  { text: 'Thân 2500/2800 + vô hiệu mọi hiệu ứng nhắm mục tiêu mỗi lượt (+17%). DEF 2800 → 2200 (gợi ý của phiên ACN).', def: 2200 });
x('ACN9', 'Tôi Đánh Giá Kiều Lương Tâm Của Bạn #32', 'Nghi lễ L6', B.ritual(6), 2300, 1600, [DIEM16(3), rep(P.x('phá 1 lá Điểm thấp (hoặc đối thủ hồi 500, bạn bốc 1)', 550), 0.6 * 1.5)]);
s('ACN10', 'Tôi Đánh Giá Abcxyz Của Bạn', 'spell', 'continuous', [rep(P.x('tự chọn X Điểm (tới 10 = 5 sao vật tế, bật mọi điều kiện Điểm cao/thấp)', 750), 1.5), rep(P.draw(1), 1.5, 'lá Điểm cao rời sân'), P.x('±500 ATK quái đối thủ theo Điểm', 0)],
  { text: 'Lá trung tâm của mọi combo (+165%): chọn X tự do là đủ 5 sao vật tế từ 1 hành động, và bật ACN4 (chấm 10 → cướp), ACN19/ACN9 (chấm 1 → phá) ngay trong lượt. X chỉ từ **1 đến 7**; lá được chấm ở lượt này không thể bị ACN4 cướp trong cùng lượt; bỏ vế bốc bài.', p: [rep(P.x('tự chọn X Điểm (1–7), lá vừa chấm không bị cướp cùng lượt', 450), 1.5)] });
s('ACN11', 'Làm Ơn ACN, Tôi Cần Nó. Hãy Ra Tiếp Phần Tôi Đánh Giá Abcxyz', 'spell', 'ritual', [P.x('Nghi lễ', 400), P.x('tế bằng Điểm trên sân đối thủ (2 Điểm = 1 sao)', 400)],
  { text: 'Tỉ lệ 2 Điểm = 1 sao **giữ được** (Tín chỉ là 1 = 1 sao nhưng sinh chậm, 1–2 mỗi lượt). Vấn đề là ACN10 sinh 10 Điểm một lần (đã sửa ở ACN10). Thêm theo gợi ý phiên ACN: Điểm chỉ thay được **tối đa một nửa** số sao cần tế.', p: [P.x('Nghi lễ', 400), P.x('tế bằng Điểm, tối đa nửa số sao', 250)] });
s('ACN12', 'Video Mà Sẽ Lãng Phí Thời Gian Của Bạn', 'spell', 'ritual', [P.x('Nghi lễ từ tay hoặc mộ', 750), P.x('tế bằng Điểm', 200), P.x('không vào Battle Phase', -150)], { note: '+14%; cùng sửa "tối đa nửa số sao bằng Điểm" như ACN11.' });
s('ACN13', 'Hóng Drama #4', 'spell', 'field', [P.x('~9 Drama/3 lượt: 3 Điểm + tìm 1 lá', 900), rep(P.burn(100), 3 * 0.3, 'có "Hóng drama" CK-08')],
  { text: 'Đối thủ chơi bài nào cũng nạp Drama (+47%); gặp hệ combo là 3 Điểm + tìm bài mỗi lượt. Tối đa **2** Drama mỗi lượt.', p: [P.x('~6 Drama/3 lượt: 3 Điểm + tìm 1 lá', 675), rep(P.burn(100), 2 * 0.3)] });
s('ACN14', 'Định Luật Bảo Toàn Túi Tiền', 'spell', 'quickplay', [rep(P.x('đảo hồi máu ↔ mất máu 1 lượt', 600), 0.5, 'chỉ khi đối thủ hồi/trả LP')], { note: 'Lá tech (−33%) khắc Mixi, CKG, Toang; giữ.' });
s('ACN15', 'Tôi Đã Xem Phim Này Để Bạn Khỏi Phải Xem', 'spell', 'quickplay', [P.x('xem 1 lá úp', 150), rep(P.x('khoá Phép/Bẫy đó 2 lượt / lật quái + 2 Điểm', 250), 1)]);
s('ACN16', 'Những Khoảnh Khắc Cắt Hoàn Hảo', 'trap', 'counter', [DIEM16(-2), rep(P.x('đặt 3 Điểm + bốc 1 (chuỗi ≥4: bốc thêm 1)', 705), 0.7, 'cần chuỗi ≥2 mắt xích')], { note: 'Phiên dedup đổi (17260bd): không còn vô hiệu. Hơi yếu (−31%), là lá lấy bài khi đối thủ nối chuỗi; giữ.' });
s('ACN17', 'Thế Là Quá Đủ Kiều Lương Tâm Cho Ngày Hôm Nay', 'trap', 'normal', [rep(P.x('khoá mọi kích hoạt còn lại của lượt', 800), 0.6, 'từ lần kích hoạt thứ 3')],
  { note: 'Không quá mạnh (−13%): bẫy thường dùng 1 lần, khoá 1 lượt. Khác "Tắt Bình Luận" (N3, Duy trì, giới hạn 2 hiệu ứng quái mỗi lượt). Gặp Đấu Đồ/JoJo thì ngột ngạt đúng 1 lượt — giữ; không cần đổi thành "chỉ hiệu ứng quái".' });
s('ACN18', 'Tôi Lại Sai Rồi', 'trap', 'normal', [rep(P.x('hồi 1000 + bốc 1', 650), 0.7)], { note: 'Hơi yếu (−17%); giữ.' });
s('ACN19', 'Tôi Không Muốn Đánh Giá ACN Meme Của Bạn Nữa', 'trap', 'normal', [P.x('phá mọi lá Điểm thấp (~2, dễ dựng bằng ACN10 chấm 1 / ACN9)', 1100), P.x('bỏ hết Điểm, hồi 300/3 Điểm', 50)],
  { text: 'Phá hàng loạt (+109%) với điều kiện tự dựng được. Phá **tối đa 2** lá; bỏ hết Điểm còn lại **không hồi LP**; 1 bản/bộ.', note: 'Vẫn +33% khi áp: chấp nhận vì 1 bản và tự xoá hết Điểm của hệ.', p: [P.x('phá tối đa 2 lá Điểm thấp (~1.6)', 880), P.x('mất hết Điểm trên sân', -150)] });
s('ACN20', 'Hãy Dừng Những Cái Meme Xe Tesla Này Lại!', 'trap', 'counter', [rep(P.x('đối thủ mất 1000 LP + 2 Điểm', 750), 0.3, 'đối thủ dùng lại lá cùng tên trong lượt')], { note: 'Phiên dedup đổi (17260bd): hết trùng JJ22. Lá tech (−55%) phạt dùng 2 bản cùng lượt; giữ.' });
s('ACN21', 'Cậu Ấy Sẽ Vượt Qua Độ Mixi', 'spell', 'normal', [P.search(1), rep(DN(1), 0.3), P.x('tag chéo', 50)]);
s('ACN22', 'Jensen Huang Thực Sự Có Con Card Khỏe Nhất Hành Tinh', 'spell', 'equip', [P.atkSelf(1000), P.x('không chết do chiến đấu', 400), rep(P.pay(500), 2, 'phí duy trì')],
  { text: 'Lá trung lập, mọi bộ dùng được: +1000 ATK và bất tử trong chiến đấu (+70%). Bỏ vế "không bị phá bởi chiến đấu".', p: [P.atkSelf(1000), rep(P.pay(500), 2)] });
x('ACN-E1', 'Tôi Đánh Giá ACMeme Của Bạn #1', 'Link-2', B.link(2), 1600, 0, [rep(DIEM16(2), 1.5), rep(P.x('quái Nghi lễ được chỉ tới miễn mục tiêu', 300), 0.5)]);
x('ACN-E2', 'Khoảnh Khắc Cắt Tóc Hoàn Hảo #15', 'Xyz R4', B.xyz(4), 2200, 2000, [rep(P.x('Nhanh: vô hiệu mắt xích ≥2', 750), 0.7 * 2), DIEM16(1)]);
x('ACN-E3', 'Xếp Hạng Tất Cả Drama Năm 2025', 'Link-3', B.link(3), 2400, 0, [P.x('Điểm lên lá đối thủ mỗi lần họ kích hoạt (~4)', 300), rep(P.destroy(1), 1.5)]);
x('ACN-E4', 'Định Luật Thứ Tư Của Newton Mà Tôi Không Giải Thích Được', 'Synchro L6', B.synchro(6), 2300, 1900, [rep(P.burn(1000), 0.4, 'quái có Điểm đánh vào bạn')]);
x('ACN-E5', 'MEGALIVE', 'Link-4', B.link(4), 2800, 0, [DIEM16(6), P.x('quái ACN +100/Điểm trên sân đối thủ (~8 × 2 quái)', 1120)],
  { note: '−1%: ổn sau khi ACN10 giới hạn X ≤7 (trước đó chấm 10 là quái ACN +1000 ATK mỗi lượt).' });

// ═════════ expansion-18 (phiên vocaloid-chiikawa-sekai): Hệ Genshin — đề xuất chưa áp ═════════
// Archon [C4]/[C6] chỉ đạt khi gọi bằng 4+ nguyên liệu 4 sao hoặc gắn bản trùng qua "Cầu Nguyện"; tách nguyên liệu làm tụt cung mệnh → tính khả năng 0.3 ([C4]) và ~0.05 ([C6]).
sec('Mở rộng 18 — Hệ Genshin');
m('GI1', 'Ehe Te Nandayo?!', 1, 300, 300, [P.search(1), rep(P.x('không bị chọn tấn công khi có quái khác', 300), 0.7)],
  { text: 'Lá 1 sao tìm bài + khó bị đánh (+59%), lại lặp được qua "Paimon Không Phải Lương Thực Khẩn Cấp!" (gửi xuống mộ → lấy về → triệu hồi lại → tìm tiếp). 300/300 → 0/0; vế tìm bài 1 lần/lượt theo tên.', atk: 0, def: 0, note: 'Còn −6%.' });
s('GI2', 'Paimon Không Phải Lương Thực Khẩn Cấp!', 'spell', 'quickplay', [P.heal(2000), P.x('gửi Paimon (lấy lại được)', -300), P.x('loại bỏ khỏi mộ: Paimon về tay', 350)],
  { note: '+22%: hồi 2000 lặp được nhưng mỗi bản chỉ lấy Paimon về 1 lần (phải loại bỏ chính nó), và vế tìm bài của Paimon đã giới hạn ở GI1. Cộng dồn với hệ hồi máu Mixi (Phòng Stream, Like Mạnh) chỉ khi ghép bộ; chấp nhận.' });
m('GI3', 'Ehe~ (Venti)', 4, 1600, 1200, [rep(P.x('bị nhắm tấn công: về tay + Dấu Phong lên quái tấn công', 350), 1.5)]);
m('GI4', 'Zhongli Quên Mang Mora', 4, 1400, 1900, [P.x('thế thủ không chết do chiến đấu', 400), rep(P.draw(1), 0.75, 'có Childe, 1 lần/lượt')],
  { text: 'Tường bất tử + bốc mỗi lượt (+22%). DEF 1900 → 1500.', def: 1500 });
m('GI5', 'Childe Bao Hết', 4, 1700, 1000, [rep(P.x('trả 500: bốc 1 (miễn phí nếu có Zhongli)', 330), 1.5)],
  { note: '+8%. Lưu ý bộ Phong Ấn: Childe + Zhongli = bốc 2 lá/lượt miễn phí, nhưng cần cả hai sống trên sân; theo dõi.' });
s('GI6', 'Hợp Đồng Của Morax', 'trap', 'continuous', [rep(P.burn(500), 2.4, 'từ lần thứ 2 mỗi lượt, tối đa 1 lần/lượt')], { note: 'Đã áp (811c397): 500 LP, tối đa 1 lần mỗi lượt.' });
s('GI7', 'Thiên Tinh!', 'spell', 'normal', [rep(P.x('phá 1 quái + khoá tấn công các quái còn lại tới hết lượt kế', 950), 0.9, 'cần quái geo')],
  { text: 'Phá 1 quái + khoá cả sân đối thủ không tấn công 1 lượt (+71%). Bỏ vế khoá tấn công.', p: [rep(P.destroy(1), 0.9)] });
m('GI8', 'Boo Tao', 4, 1800, 600, [P.x('mỗi quái đối thủ bị phá: hồi 300 + +300 ATK lâu dài (~2)', 570), rep(P.atkSelf(500), 0.4, 'khi LP ≤ nửa')]);
s('GI9', 'Musou No Hitotachi', 'spell', 'quickplay', [rep(P.destroy(1), 0.6, 'quái có Dấu, cần quái electro'), P.x('có Raiden: phá lá bất kỳ', 100)]);
m('GI10', 'Nahida Biết Hết Lore', 4, 1200, 1600, [P.reveal(), P.x('đặt Dấu Thảo', 100)]);
m('GI11', 'Furina Khóc', 4, 1500, 1500, [rep(P.x('bị sát thương: Dấu Thủy lên mọi quái chưa có Dấu', 200), 1.5)]);
m('GI12', 'Neuvillette Buồn Thì Trời Mưa', 4, 1700, 1300, [P.x('mọi quái đối thủ coi như có Dấu Thủy (mở phản ứng cho mọi đòn Hỏa/Lôi/Băng)', 400), P.x('quái hydro khác không gắn Dấu', -50)],
  { note: '+8%: ổn; vế cấm quái hydro khác gắn Dấu đã đủ chặn.' });
m('GI13', 'Kaeya Lại Trêu Diluc', 4, 1600, 1000, [rep(P.atkSelf(400), 0.4), rep(P.x('Đóng Băng không mất Dấu', 200), 0.5)]);
m('GI14', 'Diluc Chủ Tửu Trang', 5, 2200, 1400, [P.x('trả 1000 thay vật tế', 250), rep(P.draw(1), 0.9, 'mỗi lần gây phản ứng')],
  { text: 'Bốc mỗi lần gây phản ứng, không giới hạn (+17%). Thêm 1 lần/lượt.', p: [P.x('trả 1000 thay vật tế', 250), rep(P.draw(1), 0.6)] });
m('GI15', 'Klee Ném Bom Nảy Nảy', 3, 1300, 800, [P.burn(300), P.x('đặt Dấu Hỏa', 100)]);
m('GI16', 'Long Qiqi Đến Phá 50/50 Của Bạn', 4, 1200, 1800, [rep(P.ssDeck(), 0.5, 'khi Cầu Nguyện lật trượt'), rep(P.discardSelf(1), 0.8, 'rời sân: bỏ 1 lá ngẫu nhiên')]);
m('GI17', 'Hilichurl', 2, 800, 600, [rep(P.ssDeck(), 0.5), P.x('tag chéo', 100), P.x('nguyên liệu Xyz Genshin/Hội AE — nhưng chỉ 2 sao', 0)],
  { text: '**Vế nguyên liệu chết:** Archon Genshin là Xyz hạng 4, Xyz Hội AE hạng 3–4, nên quái 2 sao không làm nguyên liệu được. Thêm "khi làm nguyên liệu Xyz, lá này được tính là 4 sao", và đổi vế gọi bản sao từ **bộ** sang **tay** (nếu không, 1 lần triệu hồi thường = 2 nguyên liệu = 1 Archon ngay).', p: [rep(P.ssHand(), 0.5), P.x('tag chéo', 100), P.x('tính là 4 sao cho Xyz', 300)], note: 'Sau đó +29% vì ngân sách 2 sao nhỏ; chấp nhận.' });
s('GI18', 'Cầu Nguyện', 'spell', 'continuous', [rep(P.x('trả 500: ~½ tìm quái Genshin / ½ gửi mộ + 1 Pity', 200), 3), P.x('bảo hiểm 9 Pity, lên cung mệnh bằng bản trùng', 0)],
  { note: '−8%: 500 LP mỗi lượt không rẻ (mặt trượt chỉ là gửi 1 lá xuống mộ). Đây là đường duy nhất lên [C4]/[C6] nên giữ. Lật bộ còn có thể lật trúng mảnh Phong Ấn và gửi nó xuống mộ — bất lợi cho bộ đó, không phải lợi.' });
s('GI19', 'Tôi Thua 50/50 Cho Diluc, Kẻ Thù Truyền Kiếp', 'spell', 'normal', [P.x('½ tìm quái Genshin bất kỳ / ½ tìm Diluc hoặc Qiqi + 2 Pity', 470)]);
s('GI20', 'Genshin Không Phải Bản Sao Zelda', 'trap', 'normal', [rep(P.x('quái Genshin +ATK bằng quái đối thủ cùng sao vừa ra', 450), 0.6)], { note: 'Phiên dedup đổi (3a2c6cc): hết trùng ACN20/JJ22. Hơi yếu (−51%), lá tech; giữ.' });
m('GI21', 'Cocogoat Tăng Ca', 4, 1400, 1400, [rep(P.recover(1), 0.7, 'khi bị tế: lấy lại 1 Phép/Bẫy'), P.x('tag chéo', 100)], { note: 'Phiên dedup đổi (3a2c6cc): bỏ "tính là 2 vật tế". Lưu ý: lấy lại Phép/Bẫy từ mộ nên chặn lá giới hạn 1 bản như "Rơi Não".' });
// expansion-18 đợt 2 (GI22–GI27)
m('GI22', 'Mona Không Có Mora', 4, 1300, 1300, [P.x('không trả LP làm chi phí được', -50), rep(P.x('xếp lại 3 lá đầu bộ', 200), 1.5)], { note: 'Hơi yếu (−12%). Xếp 3 lá đầu bộ mỗi lượt giúp bộ Phong Ấn tìm mảnh nhanh hơn chút; chấp nhận.' });
m('GI23', 'Qiqi Quên Mất Rồi', 3, 900, 1500, [P.x('1 lần/ván tự hồi sinh', 450)]);
m('GI24', 'Wanderer Và Cái Mũ To', 4, 1700, 900, [P.x('miễn Phép Trang bị đối thủ', 100), rep(P.x('đánh thẳng khi mọi quái đối thủ có Dấu', 1000), 0.3)]);
m('GI25', 'Ước Gì Mình Là Slime', 1, 0, 0, [P.x('tính là 4 sao cho Xyz Genshin + chọn nguyên tố', 400)], { note: 'Yếu trên giấy (−43%) vì ngân sách 1 sao nhỏ; lá nguyên liệu, giữ.' });
m('GI26', 'Nhà Lữ Hành Đổi Nguyên Tố', 4, 1600, 1400, [P.x('đổi nguyên tố mỗi lượt (mở phản ứng)', 200)]);
s('GI27', 'Quần Ngọc Các', 'spell', 'field', [P.atkTeam(200), rep(P.x('trả 1000: tìm 1 quái Genshin 4 sao', 200), 2)]);
x('GI-E1', 'Rex Lapis, Nham Thần', 'Xyz R4', B.xyz(4), 2400, 3000, [rep(P.x('[C2] quái Genshin khác không bị phá lần đầu mỗi lượt', 500), 0.9), rep(P.x('[C4] tách 1: phá 1 + khoá tấn công', 950), 0.3 * 1.5)],
  { note: '+12%. [C4] cùng khuôn "Thiên Tinh!" (phá + khoá tấn công) nhưng cần 4 nguyên liệu và tách làm tụt cung mệnh; giữ.' });
x('GI-E2', 'Raiden Shogun, Lôi Thần', 'Xyz R4', B.xyz(4), 2600, 2000, [rep(P.x('[C2] tách 1: phá quái có Dấu', 330), 1.5), rep(P.x('[C4] đánh 2 lần', 1000), 0.3), P.x('[C6] miễn mục tiêu', 15)],
  { note: '+4%. [C4] đánh 2 lần tự giới hạn: dùng [C2] (tách nguyên liệu) là tụt khỏi [C4]; muốn giữ [C4] phải gọi bằng 4 quái 4 sao hoặc gắn 2 bản trùng qua Cầu Nguyện. Giữ.' });
x('GI-E3', 'Barbatos, Phong Thần', 'Xyz R4', B.xyz(4), 2300, 2100, [rep(P.x('[C2] Khuếch Tán không cần tấn công', 300), 1.5), rep(P.bounce(1), 0.3 * 1.5, '[C4] tách 1')]);
x('GI-E4', 'Nahida, Thảo Thần', 'Xyz R4', B.xyz(4), 2100, 2600, [P.x('[C2] quái có Dấu Thảo không kích hoạt hiệu ứng', 500), rep(P.draw(1), 0.3, '[C4]')]);
x('GI-E5', 'Furina, Thủy Thần', 'Xyz R4', B.xyz(4), 2500, 2200, [rep(P.x('[C2] hồi nửa sát thương nhận', 250), 1.5), rep(P.atkTeam(500), 0.3, '[C4]')]);

// ═════════ expansion-19 (commit c9f8641, phiên vocaloid-chiikawa-sekai): Hệ HoYoverse — đề xuất chưa áp ═════════
// Lưu ý: bản working copy của expansion-19.md đang bị ghi đè (chưa commit) bằng "Hệ Lướt Reels" của phiên ACN; chấm theo bản đã commit c9f8641.
const SB19 = (n = 1) => it(`${n} Sức Bền`, 120 * n); // trần 6, +1/Standby: tài nguyên có trần nên rẻ hơn Donate/Nhịp
sec('Mở rộng 19 — Hệ HoYoverse');
m('HY1', 'Khai Phá Giả Lục Thùng Rác', 3, 1000, 1000, [rep(P.recover(1), 1.5, '1 Phép từ mộ mỗi lượt (lượt đó không dùng được)')],
  { text: 'Điểm ổn (+7%) nhưng lấy lại được cả Phép giới hạn 1 bản (Chiến Tranh Meme, Cân Bằng Hoàn Hảo, Tuyệt đối điện ảnh). Thêm như "Rơi Não": không lấy lá có giới hạn 1 bản.' });
m('HY2', 'Kuru Kuru Kururin!', 4, 1500, 1300, [rep(P.pos(), 1.5)]);
m('HY3', 'Mommy Kafka', 5, 2100, 1500, [P.pos(), rep(P.x('dùng quái đối thủ làm nguyên liệu Synchro = xoá 1 quái', 550), 0.7)], { note: 'Phiên dedup đổi (3a2c6cc): không còn cướp quái; thay bằng dùng làm nguyên liệu Synchro trong lượt (kiểu "Thính" của Hệ Ngọt). +8%, ổn; đề xuất "quái cướp không làm nguyên liệu" cũ không còn cần.' });
m('HY4', 'Silver Wolf Hack Game', 4, 1400, 1200, [rep(P.x('ATK gốc 1 quái đối thủ thành 1000 tới hết lượt', 300), 1.5)]);
m('HY5', 'March 7th Xin Chụp Một Tấm', 4, 1300, 1500, [rep(P.negEffTurn(), 1.2, 'Nhanh, khi đối thủ triệu hồi')]);
m('HY6', 'Pom-Pom Trưởng Tàu', 2, 600, 800, [SB19(1), SB19(1)]);
m('HY7', 'Ông Nội Welt', 6, 2300, 2000, [rep(P.x('triệu hồi thường không cần tế', 500), 0.5), rep(P.atkTurn(500), 2)]);
m('HY8', 'Sparkle Là Goat', 4, 1600, 1000, [P.x('mượn tên quái HoYo khi làm nguyên liệu Synchro', 150)],
  { text: '**Hiệu ứng gần như chết:** Synchro HoYo duy nhất cần nguyên liệu đích danh là "Proxy Belle Và Wise", mà tên cần là Tuner "Bangboo"; lá này không phải Tuner nên mượn tên không giúp được. Đổi thành: "khi làm nguyên liệu Synchro cho quái HoYo, lá này có thể được coi là Tuner".', p: [P.x('coi là Tuner cho Synchro HoYo', 300)] });
m('HY9', 'Đi Đánh Bạc Thôi', 4, 1500, 1500, [rep(P.x('đồng xu: bốc 2 / gửi 2 lá trên tay', 100), 1.5), P.x('tag chéo', 100)],
  { text: 'Một mình ổn (0%), nhưng tính là Brainrot cho "Thuật Toán Đề Xuất" (chọn kết quả lần tung 1 xu) → mặt ngửa chắc chắn = bốc 2 mỗi lượt, máy đào cho bộ Phong Ấn. Ngửa: bốc 2 **rồi bỏ 1**; sấp: gửi **1** lá trên tay xuống mộ.', p: [rep(P.x('đồng xu: bốc 2 bỏ 1 / gửi 1 lá', 100), 1.5), P.x('tag chéo', 100)] });
s('HY10', 'Đoàn Tàu Astral Express', 'spell', 'field', [rep(SB19(1), 3), P.atkTeam(200)], { note: 'Hơi yếu (−20%) riêng lẻ; giá trị Sức Bền nằm ở lá tiêu (Synchro HoYo). Giữ.' });
s('HY11', 'Đi Quay Ngọc Sao', 'spell', 'normal', [P.search(1), rep(P.x('2 Pity lên "Cầu Nguyện"', 100), 0.5)]);
s('HY12', 'Thua 50/50 Cho Bailu Rồi', 'trap', 'normal', [P.draw(1), rep(P.x('3 Pity lên "Cầu Nguyện"', 300), 0.3)], { note: 'Phiên dedup đổi (cb1f789, cặp 91): hết trùng Rickroll — đối thủ giữ lá, bạn bốc 1. −11%, ổn.' });
s('HY13', 'Nhiệm Vụ Hằng Ngày', 'spell', 'continuous', [rep(P.x('bốc 1 nếu đã tiêu Sức Bền / mất 500 nếu quên', 295), 3)],
  { text: 'Bốc 1 lá mỗi lượt gần như chắc chắn, vì hệ luôn tiêu Sức Bền (+36%). Chỉ bốc nếu lượt đó bạn đã bỏ **từ 2** Sức Bền.', p: [rep(P.x('bốc 1 nếu tiêu ≥2 Sức Bền / mất 500 nếu không', 243), 3)] });
m('HY14', 'Bangboo "En Nah! Ah!"', 1, 300, 300, [P.ssSelf(0.8)], { note: '+21% vì lá 1 sao ngân sách nhỏ; Tuner tự gọi, giữ.' });
m('HY15', 'Nicole Cháy Túi', 3, 1200, 900, [rep(P.x('trả 1000: tìm 1 lá HoYo (miễn phí khi đang thua)', 325), 1.5)],
  { note: '+13%: ổn. Tìm bài miễn phí mỗi lượt khi đang thua, nhưng chỉ tìm lá HoYo (không đào Phong Ấn). Theo dõi trong mô phỏng.' });
s('HY16', 'Tiệm Băng Đĩa Random Play', 'spell', 'continuous', [rep(P.x('đổi 1 quái HoYo trên tay lấy quái khác cùng sao', 300), 3)],
  { text: 'Máy đổi bài mỗi lượt không tốn gì (+38%). Thêm chi phí: bỏ 1 Sức Bền.', p: [rep(P.x('bỏ 1 Sức Bền: đổi 1 quái HoYo trên tay', 180), 3)] });
m('HY17', 'Ellen Joe Muốn Tan Ca', 4, 1700, 900, [rep(P.atkSelf(800), 0.4, 'chỉ khi đánh quái thủ'), P.x('về thủ sau khi đánh', -100)]);
m('HY18', 'Đúng Là Billy The Kid', 4, 1600, 1100, [rep(P.burn(500), 2, '200/quái HoYo (~2.5), cả hai lượt')]);
m('HY19', 'Kiana Vung Gậy Bóng Chày', 4, 1800, 800, [rep(P.x('phá 1 Phép/Bẫy úp khi tấn công', 400), 1.5)]);
m('HY20', 'Elysia, Tiểu Tiên Hồng', 4, 1400, 1400, [rep(P.heal(900), 0.9, 'bị nhắm tấn công: hồi nửa ATK quái tấn công')], { note: 'Phiên dedup đổi hiệu ứng (3a2c6cc).' });
s('HY21', 'Kiến Thức Kì Quái Đã Được Thêm Vào', 'spell', 'quickplay', [P.banishGY(1), rep(P.x('1 Tín chỉ hoặc 1 Sức Bền', 120), 0.6)],
  { text: 'Rất yếu (−51%). Loại bỏ tối đa **2** lá trong mộ đối thủ. Cùng meme với PT20 (bản Bronya, đã ghi là lá liên kết); để phiên dedup xét.', p: [P.banishGY(2), rep(P.x('1 Tín chỉ hoặc 1 Sức Bền', 120), 0.6)] });
s('HY22', 'Người Chơi Genshin Vs Người Chơi HSR', 'spell', 'normal', [rep(P.draw(2), 0.3, 'cần cả quái Genshin lẫn HoYo'), rep(P.x('bốc 1 bỏ 1', 150), 0.7)],
  { text: 'Yếu (−31%). Vế "nếu không": chỉ bốc 1 lá (bỏ vế gửi 1 lá xuống mộ).', p: [rep(P.draw(2), 0.3), rep(P.draw(1), 0.7)] });
x('HY-E1', 'Kafka, Thợ Săn Stellaron', 'Synchro L8', B.synchro(8), 2700, 2200, [rep(P.x('bỏ 2 Sức Bền: vô hiệu 1 quái 2 lượt + ép nó tấn công', 450), 1.5)], { note: 'Phiên dedup đổi (3a2c6cc): không còn cướp quái nên hết lỗi "Trà xanh".' });
x('HY-E2', 'Herta Thật, Không Phải Con Rối', 'Synchro L7', B.synchro(7), 2500, 2000, [rep(P.x('bỏ 1 Sức Bền: đổi thế mọi quái đối thủ', 280), 1.5)]);
x('HY-E3', 'Firefly, SAM', 'Synchro L8', B.synchro(8), 2800, 1800, [rep(P.x('bỏ 3 Sức Bền: +1000 + miễn hiệu ứng đối thủ 1 lượt', 440), 1.5), rep(P.pay(1000), 0.7)]);
x('HY-E4', 'Ẩm Nguyệt', 'Synchro L9 (3 ng.liệu)', B.synchro(9, 3), 3000, 2400, [P.x('bỏ 4 Sức Bền: đánh mọi quái (~1 lần/3 lượt)', 320)],
  { note: '−7%: ổn. 4 Sức Bền = 4 Standby (hoặc 2 lượt nếu có Pom-Pom/Proxy Belle), nên chỉ dùng được khoảng 1 lần mỗi 2–3 lượt.' });
x('HY-E5', 'Proxy Belle Và Wise', 'Synchro L6 (Tuner đích danh)', Math.round(B.synchro(6) * 1.15), 2200, 2200, [SB19(2), rep(P.x('bỏ 1 Sức Bền: lấy lại 1 Tuner HoYo', 230), 1.5)]);

// ═════════ expansion-20 (commit 2c71898, phiên acn): Hệ Lướt Reels — đề xuất chưa áp ═════════
// Lướt N: bộ ~50% lá Reels → xác suất có ≥1 lá kích hoạt "Khi được lướt tới": N=1 50%, N=2 75%, N=3 ~88%; giá trị trung bình 1 lần kích hoạt ≈ 400
const LUOT20 = (n = 1) => it(`Lướt ${n}`, [0, 200, 300, 340][n]);
const GMH20 = (n = 1) => it(`${n} Giờ Màn Hình`, 100 * n); // chỉ có giá khi có Phép Sân RL15
const OL20 = it('có hiệu ứng "Khi được lướt tới"', 150);
sec('Mở rộng 20 — Hệ Lướt Reels');
m('RL1', 'Rồi Đến Rồi Đến Rồi Đến Rồi Đến…', 2, 600, 400, [OL20, LUOT20(1)]);
m('RL2', 'Meme Này Không Hề Oi Oi Oi Tí Nào', 3, 1000, 800, [LUOT20(2)]);
m('RL3', 'Meme Này Sẽ Làm Bạn Thung Thung Thung Thung Sahur', 1, 300, 300, [OL20, P.x('thay 1 nguyên liệu Dung hợp tiếp xúc Brainrot', 200), P.x('tag chéo', 100)],
  { note: '+29% vì lá 1 sao ngân sách nhỏ; Tuner nối hệ, giữ.' });
m('RL4', 'Tôi Ghét Loại Rickroll Mới Này Trên TikTok', 2, 700, 500, [rep(P.x('úp "Rickroll" từ bộ/mộ, dùng ngay', 450), 0.5, 'phải được lướt tới'), P.x('tag chéo', 100)]);
m('RL5', 'Xem Tiktok Việt Nam Vì Tôi Là Một Doomscroller Nổi Loạn', 4, 1600, 1000, [rep(LUOT20(2), 1.5)]);
m('RL6', 'Nhà Ráng Tạo Nội Dung', 4, 1500, 1300, [OL20, P.token(1)]);
m('RL7', 'Những Reels Này Không Hề Real', 3, 1200, 1000, [rep(P.token(2), 0.5, 'phải được lướt tới')]);
m('RL8', 'Tôi Không Thể Tin Vào Video Trên Reels Được Nữa', 4, 1000, 1800, [rep(P.x('quái vừa triệu hồi đặc biệt mất chỉ số cộng thêm', 250), 0.6 * 1.5)], { note: 'Phiên dedup đổi (7cbae41). −15%, ổn.' });
m('RL9', 'Những Reels Bị Tôi Lãng Quên Từ 2 Tháng Trước', 2, 800, 800, [P.x('loại bỏ từ mộ: đặt 1 lá Reels lên đỉnh bộ', 250)]);
m('RL10', 'Lớp Học Trên TikTok Là Một Thứ Gì Đó', 4, 1400, 1400, [rep(P.x('tự lên tay', 400), 0.5, 'khi được lướt tới'), P.x('1 Tín chỉ hoặc Lướt 1', 175), P.x('tag chéo', 100)]);
m('RL11', 'Tiktok Xứng Đáng Giải Nobel Khoa Học', 6, 2300, 1500, [rep(P.x('6 sao tự ra sân từ bộ, không tế', 500), 0.5, 'khi được lướt tới'), rep(P.x('Lướt 3 + 300 ATK/lá Reels (~+450 tới hết lượt)', 475), 1.5)],
  { text: 'Quái 6 sao ra sân miễn phí từ bộ qua Lướt, rồi mỗi lượt tự Lướt 3 (+18%). ATK 2300 → 2100. Không cần bỏ vế tự ra sân: phải trúng đúng lá này khi Lướt.', atk: 2100 });
m('RL12', 'Tiktok Đang Dần Trở Thành Instagram', 4, 1300, 1300, [rep(P.x('đổi cấp 1 quái Reels (chỉnh sao Synchro)', 250), 1.5)]);
m('RL13', 'Những Ngôn Ngữ Instagram Dễ Hiểu Mà Không Cần Nói Ra', 3, 1100, 900, [P.x('xem 1 lá tay đối thủ', 150), rep(P.x('khoá Phép/Bẫy đó 2 lượt', 400), 0.5, 'nếu trúng Phép/Bẫy')],
  { note: '0%: không quá mạnh — chỉ xem 1 lá ngẫu nhiên và khoá 1 lá, không bỏ bài; giữ.' });
s('RL14', 'Xem Tiktok Đã Giúp Tôi Có iPhone 16', 'spell', 'normal', [P.x('Lướt 3, hoặc lấy 1 lá Reels trong 3 lá lên tay (~88%)', 400), GMH20(1)],
  { note: 'Không quá mạnh (0%): giống "Trúng Tủ" (xem 3 lấy 1) và đã có "1 lá có tên này/lượt". Ghép RL15 chỉ thêm 1 Giờ. Chỉ lấy được lá Reels nên không đào mảnh Phong Ấn. Giữ.' });
s('RL15', 'Reels Facebook Đã Khiến Tôi Sợ Hãi', 'spell', 'field', [P.x('+100/Giờ cho cả hệ (~+400 × 2 quái)', 640), P.x('phạt ở 7 Giờ: bỏ 1 lá + reset', -100)],
  { note: 'Hơi yếu (−17%) riêng lẻ; Giờ còn trả cho RL16 và RL-E3. Giữ.' });
s('RL16', 'Quá Đủ Reels Cho Ngày Hôm Nay', 'spell', 'quickplay', [P.x('bỏ ~4 Giờ: bốc 2', 800), P.x('mất ATK cộng từ Giờ', -200), P.x('không Lướt nữa lượt này', -50)],
  { note: '+22%: lá trả thưởng của counter, cần RL15 tích Giờ trước; chấp nhận.' });
s('RL17', 'Những Video Từ Temu', 'spell', 'quickplay', [P.pay(500), P.x('2 token 0/0, cấp theo xúc xắc (nguyên liệu may rủi)', 400)], { note: 'Phiên dedup đổi (7cbae41): hết trùng CP3. Hơi yếu (−39%) vì cấp ngẫu nhiên khó khớp Synchro/Xyz; giữ.' });
s('RL18', 'Kẻ Điên Nào Đã Làm Ra Những Game Tiktok Này?', 'spell', 'normal', [P.x('cược 800 LP theo cấp lá đỉnh bộ (~+140)', 140), LUOT20(1)], { note: 'Lá may rủi (−32%); giữ.' });
s('RL19', 'Những Thứ Hài Tới Mức Khiến Bạn Không Biết Phải Đặt Tiêu Đề Cho Video Là Gì', 'spell', 'normal', [P.x('1 lá tạm không có tên', 50), LUOT20(2)], { note: 'Phiên dedup đổi (7cbae41). Hơi yếu (−30%); vế "không có tên" lách được các lá xét tên (DD12, JJ22, ACN20) nhưng chỉ trong lượt, vô hại.' });
s('RL20', 'Hình Phạt Cho Kẻ Thâu Đêm Xem Tiktok', 'trap', 'normal', [rep(P.x('đối thủ mất lần bốc ở Draw Phase kế (−1 lá)', 400), 0.4, 'đối thủ tìm bài lần 2 trong lượt')], { note: 'Phiên dedup đổi (7cbae41) và hỏi lá này có quá mạnh không: **không** (−71%). Mất 1 lần bốc = 1 lá, điều kiện hẹp (đối thủ phải tìm bài 2 lần trong lượt), bẫy dùng 1 lần. Giữ.' });
s('RL21', 'Tôi Đã Hối Hận Khi Dùng Instagram', 'trap', 'normal', [rep(P.x('quái Reels bị phá lên đỉnh bộ rồi Lướt 1 (thường ra sân lại)', 670), 0.7)]);
s('RL22', 'Đừng Dùng Instagram Việt Nam…', 'trap', 'counter', [P.x('lá đối thủ tìm bị đẩy xuống đáy bộ', 550), P.x('trả 800 LP hoặc 2 Giờ Màn Hình', -200)], { note: 'Phiên dedup thêm chi phí (7cbae41). −30%, lá tech chống tìm bài; giữ.' });
x('RL-E1', 'Những Meme Đến Từ Năm 2030', 'Synchro L7', B.synchro(7), 2500, 2000, [P.x('xếp 5 lá đỉnh bộ', 300), rep(P.x('Lướt 1, quái Reels có thể ra sân', 425), 1.5)],
  { text: 'Vừa xếp bộ vừa Lướt ra quái mỗi lượt (+19%). ATK 2500 → 2300.', atk: 2300 });
x('RL-E2', 'Meme Tiktok Mà Bạn Sẽ Thấy Ở Lần Đầu Thai Thứ 911', 'Synchro L5', B.synchro(5), 2000, 1600, [rep(P.x('bị phá: quái Reels từ mộ lên đỉnh bộ + Lướt 1', 450), 0.8)], { note: '+16%: đúng ngưỡng; giữ.' });
x('RL-E3', 'Những Meme NẶNG Nhất Internet', 'Synchro L9 (3 ng.liệu)', B.synchro(9, 3), 3000, 2500, [P.x('+200/Giờ (~4 Giờ)', 560), P.x('đối thủ không phản ứng khi nó tấn công', 400)],
  { text: '+8%, ổn. Chỉ cần ghi rõ trần: "+200 ATK cho mỗi Giờ Màn Hình, tối đa +1200" (đang không ghi; Giờ có thể tới 7 trước khi bị phạt = +1400, cộng RL15 +600 = 5000 ATK mà đối thủ không phản ứng được).' });
x('RL-E4', 'Những Thứ Mà Đến AI Cũng Không Thể Tạo', 'Synchro L6', B.synchro(6), 2300, 2000, [P.x('miễn hiệu ứng Token', 100), rep(P.x('đối thủ ra Token: phá + đốt 500', 850), 0.3 * 1.5)],
  { note: '+17%: lá khắc bộ token (Hội AE, Ngọt, CKG, Con Sen); khi không gặp token chỉ là thân 2300. Giữ.' });
x('RL-E5', 'Tiktok Đã Bị Fan MU Xâm Chiếm', 'Synchro L8', B.synchro(8), 2700, 2100, [rep(P.burn(200), 3, '~3 lần Lướt / 2 lượt'), rep(P.x('gài 1 token sang sân đối thủ', 150), 1.5)],
  { note: '+2% với ~1.5 lần Lướt mỗi lượt. Nhưng RL5 + RL14 + RL11 + RL-E1 cho 4–5 lần Lướt/lượt = 800–1000 sát thương/lượt (máy đốt như Cà Khịa trước khi nerf). Đề xuất an toàn: tối đa 600 sát thương mỗi lượt từ hiệu ứng này.' });

// ═════════ expansion-21 (commit e3822f2; BD15 bản dedup e928542): Hệ Bóng Đá Việt — đề xuất chưa áp ═════════
const BT21 = (n = 1) => it(`${n} Bàn Thắng`, 150 * n); // chỉ có khi gây sát thương trực tiếp (BD1, BD3, BD18, BD20, BD-E2) + BD15, BD16 (đồng xu)
sec('Mở rộng 21 — Hệ Bóng Đá Việt');
m('BD1', 'Quang Hải Đang Làm Thơ Trên Sân Cỏ', 4, 1700, 1000, [rep(BT21(1), 0.6, 'cần đánh trực tiếp')]);
s('BD2', 'Treo Bóng Kiểu Lá Vàng Rơi', 'spell', 'quickplay', [rep(P.burn(800), 0.7, 'quái Bóng Đá phá quái trong chiến đấu')], { note: 'Hơi yếu (−25%); giữ.' });
s('BD3', 'Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu', 'spell', 'normal', [rep(P.atkTurn(1500), 0.6, 'chỉ khi đang thua'), rep(BT21(1), 0.4)],
  { text: 'Yếu (−34%). Bỏ điều kiện "LP bạn thấp hơn đối thủ".', p: [P.atkTurn(1500), rep(BT21(1), 0.4)] });
s('BD4', 'Đứng Hình Tránh Việt Vị', 'spell', 'quickplay', [P.x('1 quái miễn mục tiêu + miễn phá 1 lượt', 700), P.x('không tấn công lượt đó', -100)],
  { text: 'Dùng trong lượt đối thủ thì hình phạt "không tấn công" mất tác dụng (+33%). Đổi thành: nó không được tấn công **tới hết lượt kế tiếp của bạn**.', p: [P.x('1 quái miễn mục tiêu + miễn phá 1 lượt', 700), P.x('không tấn công tới hết lượt kế của bạn', -250)] });
m('BD5', 'Bị Bốn Cầu Thủ Kẹp', 4, 1400, 1200, [P.x('+400/quái đối thủ (~2.5, tối đa +1600)', 700)], { note: '+8%: không quá mạnh. Đạt 3000 ATK chỉ khi đối thủ có 4 quái — đó là lá khắc bộ gọi đông, đúng ý. Giữ.' });
m('BD6', 'Thầy Park', 7, 2500, 2000, [rep(P.untargetable(), 1.5, 'cả hệ (trừ chính nó)')]);
s('BD7', 'Đừng Có Đụng Vào Học Trò Của Tôi!', 'trap', 'normal', [rep(P.x('phá quái tấn công', 850), 0.8), rep(P.burn(500), 0.3, 'có "Thầy Park"')],
  { text: 'Phá quái tấn công gần như vô điều kiện + đốt (+40%), cùng khuôn "Cái Tát Giữa Tiệc Đính Hôn" (TT-18) đã được siết. Chỉ dùng khi bạn điều khiển "Thầy Park" hoặc quái Xyz Bóng Đá; bỏ vế 500 sát thương.', p: [rep(P.x('phá quái tấn công', 850), 0.6)] });
s('BD8', 'Thầy Park Xem Trộm VAR', 'trap', 'counter', [rep(P.x('½ vô hiệu + phá lá phá quái / ½ bốc 1', 575), 0.6)], { note: 'Lá tech (−31%); giữ.' });
s('BD9', 'VAR', 'spell', 'quickplay', [P.x('trả quái vừa triệu hồi đặc biệt về tay (Extra Deck = xoá)', 550)],
  { text: 'Phép Nhanh xoá quái Extra Deck vừa ra (+22%; cùng lý do DD14). Chỉ dùng khi bạn điều khiển quái Bóng Đá.', p: [rep(P.x('trả quái vừa triệu hồi đặc biệt về tay (Extra Deck = xoá)', 550), 0.8)] });
s('BD10', 'Kim Sang-sik Nhảy Hip-hop', 'spell', 'normal', [rep(P.x('cả đội +1000 ATK 1 lượt', 900), 0.3, 'cần 3 Bàn Thắng')],
  { note: 'Không mạnh trên giấy (−46%): Bàn Thắng chỉ có khi đánh trực tiếp, nên có 3 Bàn Thắng nghĩa là bạn đã đang thắng. Cùng BD-E2 thì 1 quái lên +2000 nhưng không thắng ngay. Giữ; xem đề xuất BD18.' });
s('BD11', 'Xin Cảm Ơn, Việt Nam Vô Địch', 'spell', 'normal', [P.heal(1000), rep(P.draw(1), 0.4, 'có 2 Bàn Thắng')], { note: 'Hơi yếu (−18%); giữ.' });
s('BD12', 'Tấm Ảnh May Mắn Của Người Hâm Mộ', 'spell', 'continuous', [rep(P.heal(300), 1.5)],
  { text: 'Gần như vô dụng (−83%). Thêm: "1 lần/lượt: bỏ 1 Bàn Thắng; bốc 1 lá".', p: [rep(P.heal(300), 1.5), rep(P.x('bỏ 1 Bàn Thắng: bốc 1', 250), 1.5)], note: 'Vẫn −25%.' });
m('BD13', 'Khoảnh Khắc Chúa Hề', 3, 1100, 900, [rep(P.x('đổi thế quái thắng + đốt 300', 380), 0.6)]);
m('BD14', 'Bình Luận Cười Đau Ruột', 3, 1000, 1200, [rep(P.burn(100), 4, '~2 đòn/lượt × 2 lượt')], { note: 'Đốt nhỏ; ghép bộ đốt Cà Khịa không đáng kể (100/lần).' });
m('BD15', 'Thủ Môn Bắt Penalty', 4, 800, 2200, [rep(P.x('bị đánh: ½ chặn đòn + 1 Bàn Thắng', 450), 0.75)], { note: 'Bản dedup e928542. Một trong 2 nguồn Bàn Thắng không cần đánh trực tiếp.' });
s('BD16', 'Loạt Sút Luân Lưu', 'spell', 'normal', [P.x('mỗi bên 3 xu, bên ít ngửa mất 1000 (≈ 0)', 0), rep(BT21(1), 0.4)],
  { text: 'Gần như vô dụng (−88%): vế đặt cược cân bằng nên giá trị ≈ 0. Nếu bạn thắng: đặt 1 Bàn Thắng **và bốc 1 lá**.', p: [P.x('mỗi bên 3 xu, bên ít ngửa mất 1000 (≈ 0)', 0), rep(P.x('1 Bàn Thắng + bốc 1', 550), 0.4)], note: 'Vẫn yếu; lá may rủi.' });
s('BD17', 'Đi Bão Cả Đêm', 'spell', 'normal', [P.search(1), P.x('tag chéo', 100)],
  { note: 'Lưu ý: "Đi Bão" (N21) chỉ tác dụng lên quái Hội AE, mà hệ Bóng Đá không có quái nào mang tag `hoi-ae` → vế lấy "Đi Bão" chỉ có ích cho bộ lai Hội AE.' });
s('BD18', 'Trận Chung Kết', 'spell', 'field', [P.atkTeam(300), rep(BT21(1), 1.2, 'chỉ khi đánh trực tiếp')],
  { text: '**Lỗi cơ chế của hệ:** Bàn Thắng chỉ sinh khi gây sát thương trực tiếp, nên gặp đối thủ luôn giữ quái thì BD10, BD11, BD-E5 gần như chết. Thêm cho Phép Sân: "1 lần/lượt, khi bạn Xyz Summon quái Bóng Đá: đặt 1 Bàn Thắng lên lá này".', p: [P.atkTeam(300), rep(BT21(1), 1.2), rep(BT21(1), 1.5, 'khi Xyz Summon')] });
m('BD19', 'Tiền Vệ Kiến Tạo', 4, 1500, 1300, [P.ssHand()]);
m('BD20', 'Cầu Thủ Ghi Bàn Ăn Mừng Kiểu Ronaldo… Nhưng Trượt Chân', 4, 1600, 800, [rep(BT21(1), 0.6), P.x('về thủ sau khi ghi bàn', -20), P.x('tag chéo', 100)]);
x('BD-E1', 'U23 Thường Châu', 'Xyz R4', B.xyz(4), 2400, 2000, [rep(P.x('cả hệ không chết do chiến đấu 1 lượt', 400), 2)]);
x('BD-E2', 'Đội Tuyển Vô Địch AFF', 'Xyz R4', B.xyz(4), 2500, 2000, [rep(P.x('+1000 ATK 1 lượt (+1 Bàn Thắng nếu đánh thẳng)', 360), 2)],
  { note: 'Cùng BD10 thành 4500 ATK 1 lượt; không thắng ngay, giữ.' });
x('BD-E3', 'Thầy Park Và Các Học Trò', 'Xyz R4 (3 ng.liệu)', B.xyz(4, 3), 2300, 2300, [P.effInd(), P.atkTeam(300)], { note: 'Yếu trên giấy (−36%) vì công thức 3 nguyên liệu; giữ.' });
x('BD-E4', 'Cái Chân Trái Ma Thuật', 'Xyz R4', B.xyz(4), 2600, 1600, [P.x('tháo 2: phá 1 quái + đốt nửa ATK', 1090)], { note: '+6%: ổn vì tốn 2 nguyên liệu (1 lần dùng).' });
x('BD-E5', 'Cúp Vàng', 'Xyz R5', B.xyz(5), 2800, 2400, [P.x('không chết do chiến đấu', 400), rep(P.x('bỏ 3 Bàn Thắng: đốt 1500', 450), 1.5)],
  { note: '0%: không quá mạnh vì 3 Bàn Thắng mỗi lần rất khó gom (chỉ từ đánh trực tiếp). Nếu áp đề xuất BD18 (Bàn Thắng khi Xyz) thì theo dõi tốc độ đốt, nhất là khi ghép bộ đốt Cà Khịa. Lưu ý: kho không có quái Bóng Đá 5 sao, nên cách gọi "2 quái 5 sao" không dùng được; chỉ còn cách chồng lên Xyz hạng 4.' });

// ═════════ expansion-15 đợt 2 (commit 973b5c7): One Piece OP24–OP30 — đề xuất chưa áp ═════════
sec('Mở rộng 15 — Hệ One Piece (đợt 2: OP24–OP30)');
s('OP24', 'Bệnh "Không Thể Vào Hòn Đảo Này"', 'trap', 'counter', [rep(P.x('vô hiệu + phá Phép Sân', 550), 0.3, 'đối thủ phải có Phép Sân'), rep(P.draw(1), 0.4, 'có lá Usopp')], { note: 'Lá tech (−35%) chống Phép Sân; giữ.' });
s('OP25', 'Binks\' Sake', 'spell', 'continuous', [rep(NH(1), 3), P.x('mỗi ô nhịp: hồi 300 × thành viên (~2)', 150), rep(P.x('Brook miễn phá bởi hiệu ứng đối thủ', 400), 0.3)],
  { note: '+11%. Mang tag `vocaloid` + `bai-hat` nên tính là bài hát thứ 3 cho "Liên khúc" của Vocaloid và nhận Nhịp từ Hachune/Len; hợp lệ, không thấy combo lố.' });
m('OP26', 'Zoro Ngủ Trưa', 4, 1300, 1900, [P.x('thế thủ không chết do chiến đấu', 400), rep(P.atkSelf(800), 0.5, 'sau khi bị đánh, tới hết lượt sau')],
  { text: 'Tường thủ bất tử trong chiến đấu rồi phản đòn (+17%). DEF 1900 → 1500.', def: 1500 });
m('OP27', 'Kizaru "Ôi, Đáng Sợ Quá~"', 6, 2300, 1800, [P.x('"tấn công ngay lượt được triệu hồi" — luật gốc đã cho phép', 0), rep(P.x('bốc 1 mỗi 2 Truy nã trên quái bị phá', 400), 0.5)],
  { text: '**Vế thừa:** quái vốn đã tấn công được ngay lượt được triệu hồi (trừ lượt 1), nên "nhanh như ánh sáng" không làm gì. Đổi thành: "Khi được triệu hồi: quái đối thủ mang Truy nã −500 ATK tới hết lượt".', p: [rep(P.x('quái mang Truy nã −500 ATK 1 lượt', 300), 0.6), rep(P.x('bốc 1 mỗi 2 Truy nã trên quái bị phá', 400), 0.5)],
    note: 'Không phải hard counter: chỉ là quái 6 sao cần tế + bốc ~1 lá khi phá được quái có Truy nã; không chặn được máy Truy nã hay Gear của One Piece. Ngoài One Piece thì gần như quái thường.' });
s('OP28', 'Rượu Kết Nghĩa Ba Anh Em', 'spell', 'normal', [P.search(2), P.x('lượt này Extra chỉ ra quái one-piece', -100)],
  { text: 'Tìm 2 lá từ 1 lá (+60%), cùng khuôn "Mãi đỉnh"/"Hôn Ước Từ Nhỏ" đã thêm chi phí. Thêm: bỏ 1 lá. (Nhánh hồi sinh Sabo bỏ qua điều kiện: nhớ quái gọi kiểu này không được hồi sinh lại, như PJ12.)', p: [P.search(2), P.x('lượt này Extra chỉ ra quái one-piece', -100), P.discardSelf(1)] });
s('OP29', 'Robin, SAY YOU WANT TO LIVE!!!', 'spell', 'quickplay', [rep(P.ssGY(1), 0.6, 'cần Robin trong mộ'), P.atkTeam(300), P.x('cả băng miễn phá bởi hiệu ứng 1 lượt', 300)],
  { text: 'Phép Nhanh vừa hồi sinh vừa bảo vệ cả sân (+80%). Bỏ vế "không bị phá bởi hiệu ứng của đối thủ".', p: [rep(P.ssGY(1), 0.6), P.atkTeam(300)] });
s('OP30', 'Gear 5 Mắt Lồi', 'spell', 'quickplay', [rep(P.x('1 quái: không tấn công, vô hiệu, ATK 0 (1 lượt)', 700), 0.5, 'cần Gear 5 trên sân')], { note: 'Hơi yếu (−22%) vì cần Gear 5; lá hỗ trợ trùm, giữ.' });

// ═════════ expansion-26: Hệ Thỏ Bảy Màu — đề xuất chưa áp ═════════
// Like = Điểm của ACN (2 = 1 sao, tối đa nửa số sao): TB13 đã có trần "tối đa nửa số sao" → thống nhất luật.
const LIKE26 = (n = 1) => it(`${n} Like`, 75 * n);
sec('Mở rộng 26 — Hệ Thỏ Bảy Màu');
m('TB1', 'Thỏ Bảy Màu', 3, 1200, 1000, [LIKE26(2), rep(P.search(1), 1.5, '1 lần/lượt, mọi lượt')],
  { text: 'Máy tìm Bẫy mỗi lượt trên quái 3 sao (+33%). Chỉ tìm "khi được triệu hồi"; 1200/1000 → 1000/1000.', atk: 1000, p: [LIKE26(2), P.search(1)] });
s('TB2', 'Nghe Lời Thỏ, Kiếp Này Coi Như Bỏ', 'trap', 'counter', [rep(P.x('đối thủ phải áp cùng hiệu ứng lên 1 quái của họ (gỡ hoà)', 600), 0.7), LIKE26(1)], { note: 'Phiên dedup đổi (cặp 100–103): hết trùng PN2. −1%, ổn.' });
s('TB3', 'Nói Lại Xem Nào', 'trap', 'counter', [P.x('Phép/Bẫy đối thủ về tay sau khi giải quyết + cấm dùng lại tên đó tới hết lượt kế', 300), LIKE26(1)], { note: 'Phiên dedup đổi (cặp 100–103): không còn vô hiệu. −25%, lá tech làm chậm; giữ.' });
s('TB4', 'Đáng Ăn Đòn', 'trap', 'normal', [P.atkTurn(1000), rep(P.x('thêm 1 đòn vào quái đó', 300), 0.7), LIKE26(1)]);
s('TB5', 'Tôi Ghi Nhận Sự Nỗ Lực Của Em', 'trap', 'counter', [P.draw(1), LIKE26(2), P.x('quái Extra vừa ra không tấn công lượt này', 200)],
  { text: 'Bốc 1 + 2 Like mỗi lần đối thủ ra Extra Deck (rất thường xuyên) và còn khoá tấn công (+50%). Bỏ vế "không thể tấn công".', p: [P.draw(1), LIKE26(2)] });
s('TB6', 'Muốn Bùng Cháy', 'spell', 'quickplay', [P.atkTurn(800), rep(P.battleInd1(), 0.7)]);
m('TB7', 'Chị Xô', 4, 1600, 1400, [rep(P.x('đỡ đòn/hiệu ứng thay quái Thỏ khác', 300), 1.5), LIKE26(2)], { text: 'DEF 1400 → 1100 (+16%).', def: 1100 });
m('TB8', 'Thỏ Bảy Màu Thần Bài Miền Tây', 4, 1500, 1200, [rep(P.x('đồng xu: bốc 1 + 1 Like / bỏ 1 lá', 87), 1.5), P.x('tag chéo', 100)],
  { text: 'Mang tag `brainrot` nên "Thuật Toán Đề Xuất" cho ngửa chắc → bốc 1 mỗi lượt miễn phí (đào cho bộ Phong Ấn), cùng lỗi HY9. Ngửa: bốc 1 **rồi bỏ 1** + 1 Like.', p: [rep(P.x('đồng xu: lọc 1 lá + 1 Like / bỏ 1 lá', 0), 1.5), P.x('tag chéo', 100)] });
m('TB9', 'Thỏ Bảy Màu Làm Giang Hồ', 4, 1800, 800, [rep(P.burn(700), 0.6, 'phá quái trong chiến đấu, 300 + 100/Like'), P.x('tag chéo', 100)]);
x('TB10', 'Thỏ Bảy Màu — Timeline Của Tôi Có Gì?', 'Nghi lễ L6', B.ritual(6), 2400, 2000, [P.recover(1), rep(P.atkSelf(300), 1.5)]);
x('TB11', 'Thỏ Bảy Màu Và Những Người Nghĩ Nó Là Bạn', 'Nghi lễ L8', B.ritual(8), 2800, 2400, [rep(P.x('đổi tộc/thuộc tính 1 quái đối thủ + nó không đánh được quái Thỏ Bảy Màu tới hết lượt kế', 400), 1.5)], { note: 'Phiên dedup bỏ hẳn vế cướp quái → hết lỗi "Trà xanh". +2%, ổn.' });
s('TB12', 'Gọi Vốn Làm Phim Hoạt Hình', 'spell', 'continuous', [rep(LIKE26(1), 4), rep(P.x('bỏ 3 Like: bốc 1', 175), 2), rep(P.x('10 Like: gọi Nghi lễ bỏ qua điều kiện', 600), 0.3)],
  { text: 'Máy bốc bài của hệ (+28%). Bốc 1 cần 4 Like.', p: [rep(LIKE26(1), 4), rep(P.x('bỏ 4 Like: bốc 1', 100), 2), rep(P.x('10 Like: gọi Nghi lễ bỏ qua điều kiện', 600), 0.3)] });
s('TB13', 'Xuất Bản Sách', 'spell', 'ritual', [P.x('Nghi lễ', 400), P.x('2 Like thay 1 sao (tối đa nửa)', 200)], { note: 'Tỉ lệ 2 Like = 1 sao và trần "tối đa nửa số sao" khớp luật Điểm của ACN (đã chỉnh) → thống nhất, giữ.' });
s('TB14', 'Chiến Tranh Cầu Cá', 'spell', 'normal', [rep(P.destroy(1), 0.5, 'đối thủ tự chọn quái để so'), rep(LIKE26(2), 0.5)], { note: 'Hơi yếu (−30%): đối thủ chọn quái của họ nên thường thua; giữ.' });
m('TB15', 'Quỳnh Aka', 4, 1500, 1500, [rep(P.x('đổi ATK/DEF 1 quái 1 lượt', 300), 1.5), P.x('tự gọi Token Củ Cải', 150), rep(P.atkSelf(500), 0.7)],
  { text: 'Tự gọi token để kích +500 cho chính nó (+24%). 1500/1500 → 1400/1100.', atk: 1400, def: 1100 });
m('TB16', 'Hạt Đậu Đỏ Hiền Lành Muốn Thống Trị Cả Thế Giới', 2, 800, 600, [rep(P.atkSelf(800), 0.6, '+400/Standby, ~2 lượt sống'), rep(P.x('từ 3000 ATK: miễn hiệu ứng đối thủ', 600), 0.1)],
  { text: 'Điểm ổn (+15%) nhưng nếu sống 6 lượt là 3200 ATK miễn mọi hiệu ứng đối thủ = chỉ đánh chết được bằng chiến đấu. Đổi vế cuối: từ 3000 ATK chỉ "không bị chọn làm mục tiêu bởi hiệu ứng của đối thủ" (vẫn bị phá hàng loạt).', p: [rep(P.atkSelf(800), 0.6), rep(P.untargetable(), 0.1)] });
m('TB17', 'Nhật Kí Mèo Mốc', 3, 1000, 1000, [rep(LIKE26(1), 1), P.x('tag chéo', 100)]);
m('TB18', 'Vàng Và Xám', 4, 1400, 1800, [rep(P.x('đổi ATK/DEF chính nó', 200), 1), rep(P.burn(200), 3, 'khi ATK > DEF, mỗi lần đối thủ kích hoạt')], { note: 'Đúng ngưỡng (+14%); là máy đốt nhỏ ghép được với Cà Khịa; theo dõi.' });
m('TB19', 'Én Quên Não', 2, 600, 400, [rep(P.x('1 quái của bạn mất hiệu ứng 1 lượt', -100), 1.5), rep(P.draw(1), 1.5)],
  { text: 'Phiên dedup đổi (cặp 100–103) thành "1 quái của bạn mất hiệu ứng tới hết lượt, rồi bốc 1": chọn chính lá này thì gần như miễn phí → bốc 1 lá mỗi lượt từ 1 Tuner 2 sao, đào bài cho bộ Phong Ấn. Quái được chọn phải là **quái khác** (không phải lá này).', note: 'Đã áp ("cards: TB19 chỉ chọn quái khác"). Sửa vì combo, không vì điểm.' });
s('TB20', 'Hổ Tên Thỏ, Thỏ Tên Hổ', 'spell', 'quickplay', [P.x('đổi tên/thuộc tính/tộc 2 quái 1 lượt', 300)],
  { note: 'Lá tech (−33%). Rủi ro combo như "Giọng Trầm Bất Thường": mượn tên làm nguyên liệu chỉ định ("Thì?" cho "Thì? :)", "Uno Reverse" cho Lật Kèo Vương) hoặc làm hỏng điều kiện tag/thuộc tính của hệ khác trong 1 lượt. Theo dõi.' });
s('TB21', 'Ai Rồi Cũng Khác', 'spell', 'continuous', [rep(P.x('biến 1 quái thành quái Thường lâu dài (cộng dồn mỗi lượt)', 500), 3), rep(LIKE26(1), 3)],
  { text: '**Khoá cộng dồn:** mỗi lượt thêm 1 quái mất hiệu ứng vĩnh viễn (+165%). Bỏ lựa chọn "biến thành quái Thường"; giữ đổi thuộc tính/tộc (vẫn đủ để phá điều kiện của hệ khác, như quái Nước của One Piece).', p: [rep(P.x('đổi thuộc tính hoặc tộc 1 quái lâu dài', 100), 3), rep(LIKE26(1), 3)], note: 'Sau sửa −19%; đổi tộc/thuộc tính lâu dài vẫn là khoá mềm với hệ dựa thuộc tính — theo dõi.' });
s('TB22', 'Crossover Hai Fanpage', 'spell', 'fusion', [P.x('Dung hợp', 400), rep(LIKE26(2), 0.6)], { note: 'Lá trụ (−30%); Dung hợp của hệ cố ý không thưởng nhiều. Giữ.' });
x('TB-E1', 'Thỏ Bảy Màu Và Én Xanh', 'Fusion L6', B.fusion([3, 2], true), 2300, 2000, [rep(P.x('kích hoạt 1 Bẫy cau-che từ tay', 300), 1.5), rep(P.recover(1), 0.8)]);
x('TB-E2', 'Quỳnh Aka Và Củ Cải', 'Fusion L5', B.fusion([4, 3], true), 2100, 1900, [rep(P.x('không chết do chiến đấu khi có Củ Cải', 400), 0.6), rep(P.x('đổi ATK/DEF 1 quái đối thủ', 300), 1.5)], { note: 'Yếu trên giấy (−25%) do nguyên liệu chỉ định đích danh làm ngân sách cao; giữ.' });
x('TB-E3', 'Chị Đậu Đỏ Và Anh Đậu Xanh', 'Fusion L5', B.fusion([2, 3], true), 1800, 2200, [P.x('+400/Standby Đậu Đỏ đã qua (~2, tối đa +2000)', 560)]);
x('TB-E4', 'Hội Fanpage Truyện Tranh Việt', 'Link-3', B.link(3), 2400, 0, [P.x('quái được chỉ tới +300/fanpage (~3)', 720), rep(P.x('bỏ 2 Like: tìm 1 Bẫy cau-che', 300), 1.5)]);
x('TB-E5', 'Mèo Mốc Và Đồng Bọn', 'Xyz R3', B.xyz(3), 1900, 1500, [rep(P.x('tách: 2 Like + bốc 1 nếu là quái meo', 310), 1.5), P.x('tag chéo', 100)]);

// ═════════ expansion-22 (commit 8373d8d, phiên vocaloid-chiikawa-sekai): Hệ Pokémon — đề xuất chưa áp ═════════
// Ngân sách Nghi lễ "Tiến Hoá": tế đúng con bất kể sao nên tính như vật tế 4 sao (3 lá: quái gốc + phép + quái Nghi lễ).
const RIT22 = Math.round((BM[4] + SPELL_TRAP.spell.ritual + 400) * 0.85);
sec('Mở rộng 22 — Hệ Pokémon');
m('PK1', 'Pikachu Không Chịu Vào Bóng', 4, 1600, 1000, [P.x('miễn bị chiếm quyền', 150), rep(P.atkTurn(500), 0.5)]);
s('PK2', "Who's That Pokémon?", 'spell', 'normal', [P.draw(1), rep(P.draw(1), 0.5, 'đối thủ đoán sai')], { note: '+20%: lá bốc bài có thêm may rủi; chấp nhận.' });
m('PK3', 'Ash Mãi Mãi 10 Tuổi', 4, 1500, 1500, [rep(P.search(1), 1.5, '1 lần/lượt, mọi lượt'), P.x('miễn đổi sao', 50)],
  { text: 'Thân 4 sao tìm bài **mỗi lượt** (+19%). Chỉ tìm khi được triệu hồi (1 lần/lượt theo tên).', p: [P.search(1), P.x('miễn đổi sao', 50)] });
m('PK4', 'Magikarp Dùng Splash!', 1, 0, 0, [P.x('vật tế tiến hoá cho Gyarados', 300)], { note: 'Cố ý vô dụng (−57%); giá trị nằm ở Gyarados.' });
x('PK5', 'Gyarados Nổi Giận', 'Nghi lễ L7 (tế Magikarp)', RIT22, 2800, 2000, [P.x('phá mọi Phép/Bẫy đối thủ (~2)', 1000)],
  { text: '"Tế đúng con bất kể sao" nên Magikarp 1 sao → quái 7 sao 2800 kèm phá cả hàng Phép/Bẫy, chỉ từ 3 lá (+57% so với ngân sách tính theo vật tế 4 sao). 2800/2000 → 2200/1800; chỉ phá **1** Phép/Bẫy.', atk: 2200, def: 1800, p: [P.destroy(1)], note: 'Vẫn +18%: lá trụ, cần đúng Magikarp.' });
s('PK6', "It's Super Effective!", 'spell', 'quickplay', [rep(P.x('nhân đôi ATK khi đang khắc', 700), 0.6)]);
s('PK7', "It's Not Very Effective…", 'trap', 'normal', [P.x('giảm nửa / về 0 sát thương 1 đòn', 300)], { note: 'Lá tech (−45%); giữ.' });
m('PK8', 'Snorlax Chặn Đường', 6, 1000, 3000, [P.ssSelf(0.6), P.taunt(), P.x('đối thủ không đánh trực tiếp khi lá này thủ', 300)]);
s('PK9', "Gotta Catch 'Em All", 'spell', 'continuous', [rep(P.draw(1), 0.9, 'mỗi lần bắt bằng Poké Ball'), rep(P.atkSelf(300), 0.5)], { note: 'Hơi yếu (−28%); phụ thuộc Poké Ball, giữ.' });
m('PK10', 'Sudowoodo Giả Làm Cây', 4, 1400, 1600, [P.x('úp: miễn phá bởi hiệu ứng', 200), P.x('bị đánh lúc úp: lật + chặn đòn', 300)]);
s('PK11', 'Poké Ball', 'spell', 'normal', [rep(P.x('đối thủ chọn: bỏ 1 lá hoặc mất quái vĩnh viễn', 650), 0.8, 'điều kiện "ATK thấp hơn gốc" gần như luôn có')],
  { text: '**Lỗi combo:** "ATK hiện tại thấp hơn ATK gốc" bị thoả bởi mọi lá giảm ATK lâu dài trong kho (ゴゴゴゴ −100/ゴ, Đầm Lầy −400, Melt −500…) → bắt được cả boss đối thủ từ 1 lá. Đổi điều kiện thành "ATK hiện tại **từ một nửa ATK gốc trở xuống**, hoặc từ 1000 trở xuống". Giữ vế "thoát bóng" (đối thủ bỏ 1 lá) — đó là lý do không cần cấm làm nguyên liệu như Trà xanh/ACN4 (quái bị bắt vĩnh viễn thì tế hay giữ đều như nhau).', p: [rep(P.x('đối thủ chọn: bỏ 1 lá hoặc mất quái vĩnh viễn', 650), 0.5)], note: 'Sau sửa −35% trên giấy; chấp nhận để đổi lấy hết combo bắt boss.' });
s('PK12', 'Bóng Rung Ba Lần Rồi Vỡ', 'trap', 'counter', [rep(P.x('vô hiệu + phá lá cướp quái', 700), 0.35)], { note: 'Lá tech (−51%) chống cướp quái (Trà xanh, Hợp Đồng Hôn Nhân, ACN4, Poké Ball); giữ.' });
s('PK13', 'Tiến Hoá', 'spell', 'ritual', [P.x('Nghi lễ', 400), rep(P.x('lấy quái Nghi lễ thẳng từ bộ', 450), 0.5), P.x('tế bất kể sao', 300)],
  { text: 'Gọi quái Nghi lễ thẳng từ bộ + tế bất kể sao (+32%). Bỏ "hoặc bộ": chỉ gọi từ tay.', p: [P.x('Nghi lễ', 400), P.x('tế bất kể sao', 300)] });
s('PK14', 'Bấm B Huỷ Tiến Hoá', 'trap', 'counter', [P.negSummon(), P.x('chỉ Extra/Nghi lễ (đáng giá hơn)', 100)],
  { text: 'Vô hiệu triệu hồi + phá, không chi phí (+60%); mọi bẫy cùng loại trong kho đều có giá (CKG12 tháo nguyên liệu, Ý kiến hay đấy trả 1000 LP). Thêm chi phí: trả 1000 LP.', p: [P.negSummon(), P.x('chỉ Extra/Nghi lễ', 100), P.pay(1000)] });
s('PK15', 'Kẹo Hiếm', 'spell', 'quickplay', [P.x('+1 sao +500 ATK hoặc tìm "Tiến Hoá"', 450)]);
x('PK16', 'Charizard Không Thèm Nghe Lời', 'Nghi lễ L8 (tế 1 quái Lửa)', RIT22, 2900, 2300, [P.x('½ tự bỏ đòn tấn công', -300), P.x('miễn hiệu ứng đối thủ trong Battle Phase', 300)],
  { text: 'Quái 8 sao từ 1 quái Lửa bất kỳ (+32%). 2900/2300 → 2600/2000.', atk: 2600, def: 2000, note: 'Vẫn +18%; đồng xu tự phạt bù lại.' });
m('PK17', 'Biệt Đội Rùa Kính Râm', 3, 1300, 1100, [P.x('+300/quái Nước hoặc Hội AE khác (~1.5)', 315), P.x('tag chéo', 100)], { text: '1300/1100 → 1100/1000 (+19%).', atk: 1100, def: 1000 });
m('PK18', 'Ditto Biến Hình', 2, 0, 0, [P.x('mỗi lượt chép tên/chỉ số/hiệu ứng 1 quái tới End Phase', 1200)], { note: 'Mạnh theo thứ đối thủ có; −8% trên giấy. Khi chép "Eevee" thì làm nguyên liệu PK-E2 được (không cần luật riêng).' });
m('PK19', 'Slowpoke Phản Ứng Chậm', 3, 900, 1500, [rep(P.burn(1000), 0.6, 'nửa ATK quái tấn công, lượt sau'), P.x('tag chéo', 100)]);
m('PK20', 'Metapod Dùng Harden', 2, 0, 2000, [P.x('+500 DEF mỗi lượt', 150)]);
s('PK21', 'Giáo Sư Oak: Cháu Là Trai Hay Gái?', 'spell', 'normal', [P.search(1)]);
x('PK-E1', 'Pikachu Gigantamax', 'Xyz R4', B.xyz(4), 3000, 2000, [rep(P.destroy(1), 1.5, 'quái yếu hơn'), P.x('tự về Extra sau 3 lượt', -400)]);
x('PK-E2', 'Hệ Eevee', 'Fusion L6 tiếp xúc', B.fusion([3, 3], true, true), 2400, 2000, [P.x('1 hiệu ứng theo thuộc tính nguyên liệu (~)', 400)],
  { text: '**Quyết định "Eevee":** thêm 1 lá Main **PK22 "Eevee"** (Q L3 1000/1000, Gió): "Khi được triệu hồi thường: thêm 1 \'Tiến Hoá\' hoặc \'Kẹo Hiếm\' từ bộ lên tay." (chấm riêng bên dưới, +3%). Và vì Hệ Pokémon không có phép Dung hợp ("Tiến Hoá" là Nghi lễ; "Điệu Nhảy Hợp Thể" cần 2 nguyên liệu cùng sao), cho PK-E2 **Dung hợp tiếp xúc**: gửi "Eevee" + 1 quái từ sân xuống mộ (như Lật Kèo Vương, VC-E3). Bỏ luật tạm "coi Ditto như Eevee" — Ditto chép tên Eevee trên sân thì tự tính là Eevee.' });
m('PK22', 'Eevee (đề xuất mới)', 3, 1000, 1000, [P.search(1)], { note: 'Lá đề xuất cho PK-E2; chưa có trong expansion-22.' });
x('PK-E3', 'Mewtwo', 'Link-3', B.link(3), 2800, 0, [P.x('miễn bị chiếm quyền', 150), rep(P.negEffTurn(), 1.5)]);
x('PK-E4', 'Dragonite Đưa Thư', 'Link-2', B.link(2), 1800, 0, [rep(P.draw(1), 0.6, 'chỉ bạn bốc khi có quái đã bắt; không thì cả hai')]);

// ═════════ đợt 2 (commit d099bce): Vocaloid VC24–VC32, Chiikawa CW21–CW26, HoYoverse HY23–HY29 — đề xuất chưa áp ═════════
sec('Mở rộng 09 — Vocaloid (đợt 2: VC24–VC32)');
s('VC24', 'Melt', 'spell', 'continuous', [rep(NH(1), 3), rep(P.atkTurn(500), 1.5, 'quái đánh vào lá Miku')], { note: 'Lưu ý: −500 ATK cho quái tấn công thoả điều kiện "ATK thấp hơn gốc" của Poké Ball (PK11) — đã xử lý ở PK11.' });
s('VC25', 'Love is War', 'spell', 'quickplay', [P.x('đổi ≤4 Nhịp lấy +300 ATK/Nhịp (đổi lỗ so với 4 Nhịp = gọi 1 quái)', 150)],
  { text: 'Rất yếu (−67%): 4 Nhịp chỉ đổi được +1200 ATK một lượt. +300 → +500 ATK mỗi Nhịp.', p: [P.x('đổi ≤4 Nhịp lấy +500 ATK/Nhịp', 350)], note: 'Vẫn −22%: lá đổi tài nguyên.' });
s('VC26', 'Matryoshka', 'spell', 'normal', [P.discardSelf(1), P.x('quái Vocaloid vào mộ (nhiên liệu cho Luka)', 100), P.search(1), rep(P.search(1), 0.2, 'lặp với GUMI')], { note: 'Hơi yếu (−32%), là lá lọc bài + nuôi mộ; giữ.' });
s('VC27', 'Meltdown', 'trap', 'normal', [rep(P.x('gửi Rin: phá tối đa 2 quái đối thủ', 700), 0.7, 'cần Rin trên sân')]);
s('VC28', 'Ghost Rule', 'trap', 'normal', [rep(P.negMon(), 0.6), rep(NH(2), 0.5)]);
s('VC29', 'PoPiPo', 'spell', 'normal', [P.heal(600), rep(P.draw(1), 0.3, 'cần ≥3 Phép bài hát')],
  { text: 'Rất yếu (−46%). Hồi 500 mỗi Phép bài hát; bốc thêm khi có từ **2** bài.', p: [P.heal(1000), rep(P.draw(1), 0.6)] });
m('VC30', 'Miku Trong Fortnite', 4, 1500, 1200, [P.pend(), rep(P.heal(200), 1.5), NH(1), P.x('là lá Miku', 50)]);
s('VC31', 'Just Be Friends', 'spell', 'quickplay', [P.x('2 quái không đánh nhau 2 lượt', 200), P.draw(1)],
  { text: 'Cắt 1 trận chiến + bốc 1 (+33%). Chỉ bốc nếu quái đối thủ được chọn có ATK cao hơn quái của bạn.', p: [P.x('2 quái không đánh nhau 2 lượt', 200), rep(P.draw(1), 0.5)] });
s('VC32', 'Servant of Evil', 'trap', 'normal', [P.x('Len chết thay Rin', 100), P.x('Len rời sân', 100)],
  { text: 'Rất yếu (−64%): đổi 1 lá lấy 1 lá. Thêm "sau đó bốc 1 lá". **Lưu ý luật:** Len ngửa trên sân là quái Pendulum, rời sân thì về Extra Deck ngửa, không vào mộ — ghi "gửi xuống mộ (hoặc Extra Deck ngửa nếu là Pendulum)".', p: [P.x('Len chết thay Rin', 100), P.x('Len rời sân', 100), P.draw(1)] });

sec('Mở rộng 10 — Chiikawa (đợt 2: CW21–CW26)');
s('CW21', 'Hang Nhà Hachiware', 'spell', 'continuous', [P.x('quái Chiikawa thủ +500 DEF', 200), rep(P.heal(300), 3)],
  { text: 'Yếu (−35%). Hồi 300 → 500 LP.', p: [P.x('quái Chiikawa thủ +500 DEF', 200), rep(P.heal(500), 3)] });
s('CW22', 'Pyaa!', 'spell', 'quickplay', [rep(P.x('xúc xắc: chẵn phá 1 Phép/Bẫy, lẻ đổi thế 1 quái', 350), 0.6, 'cần Usagi')],
  { text: 'Rất yếu (−53%). Bỏ điều kiện "điều khiển Usagi"; giữ hiệu ứng xúc xắc.', p: [P.x('xúc xắc: chẵn phá 1 Phép/Bẫy, lẻ đổi thế 1 quái', 350)], note: 'Vẫn −22%.' });
m('CW23', 'Furuhonya', 4, 1300, 1500, [rep(P.x('xáo 1 lá mộ vào bộ, bốc 1', 350), 1.5)], { note: 'Bốc 1 mỗi lượt (+1 lá/lượt) — theo dõi với bộ Phong Ấn.' });
s('CW24', 'Tiệm Bánh Chiikawa', 'spell', 'normal', [P.search(1), rep(P.heal(500), 0.4), P.x('tag chéo', 100)], { note: '+20%: lá tìm bài nối hệ; chấp nhận.' });
s('CW25', 'Tiệc Ngủ Pyjama', 'spell', 'normal', [rep(P.ssGY(1), 2 * 0.9, '~2 quái ≤2 sao khác tên'), P.x('không tấn công', -100)],
  { text: '1 lá hồi sinh 2–3 thân quái = 2–3 nguyên liệu Link (+60%). Tối đa **2** quái; lượt này chỉ được triệu hồi đặc biệt từ Extra Deck quái Link Chiikawa.', p: [rep(P.ssGY(1), 1.6), P.x('không tấn công', -100), P.x('Extra chỉ ra Link Chiikawa', -100)] });
s('CW26', 'Kurimanju Và Cốc Bia', 'spell', 'quickplay', [rep(P.x('hồi 1000 + bốc 1 nếu LP cao hơn', 450), 0.5, 'cần Kurimanju')], { note: 'Lá cặp (−50%); giữ.' });

sec('Mở rộng 19 — HoYoverse (đợt 2: HY23–HY29)');
m('HY23', 'Cảnh Nguyên Ngủ Gật', 6, 2400, 2000, [P.x('+300/Sức Bền (~3)', 630), P.x('không đánh lượt ra sân', -100)],
  { text: '+300/Sức Bền tới +1800 (+16%). +200 mỗi Sức Bền, tối đa +1200.', p: [P.x('+200/Sức Bền (~3)', 420), P.x('không đánh lượt ra sân', -100)] });
m('HY24', 'Blade', 5, 2200, 1000, [rep(P.x('trả 1000: +1000 ATK 1 lượt', 50), 1.5), rep(P.x('không chết do chiến đấu khi LP ≤2000', 400), 0.3)]);
m('HY25', 'Topaz Và Numby', 4, 1500, 1200, [P.x('Token Numby (Tuner 1 sao 500/500)', 400)]);
m('HY26', 'Ruan Mei', 4, 1200, 1600, [rep(P.atkSelf(500), 0.6, 'Synchro HoYo')]);
m('HY27', 'Argenti Tặng Hoa Hồng', 4, 1700, 1000, [P.draw(1), P.x('đối thủ hồi 500', -125)]);
m('HY28', 'Robin Hát', 4, 1400, 1400, [rep(P.x('bỏ 1 Sức Bền: cả hệ +400 ATK 1 lượt', 180), 1.5)]);
s('HY29', 'Dr. Ratio: Đồ Ngốc', 'spell', 'quickplay', [P.pos(), P.x('−500 DEF', 50), rep(TC(1), 0.3), P.x('tag chéo', 50)], { note: 'Hơi yếu (−23%); lá nối hệ, giữ.' });

// ═════════ expansion-ce1 (lá vá cho 9 hệ, 6 lá mỗi hệ) — đề xuất chưa áp ═════════
sec('Mở rộng CE1 — lá vá cho các hệ');
// Brainrot
m('CE1-BR1', 'Bobrito Bandito', 4, 1600, 1000, [P.x('1 quái Brainrot trong mộ tính là nguyên liệu tiếp xúc trên sân', 300)]);
m('CE1-BR2', 'Orangutini Ananassini', 5, 1900, 1700, [P.ssSelf(0.5), coin('bốc 1 / không', 400, 0)]);
m('CE1-BR3', 'Tric Trac Baraboom', 3, 1100, 900, [rep(P.burn(450), 0.8, '300 × ~1.5 nguyên liệu khác')]);
m('CE1-BR4', 'Udin Din Din Din Dun', 2, 700, 700, [P.search(1), P.x('2 tag con', 50)], { text: 'Tuner 2 sao tìm Phép (+19%), cùng khuôn F1-1 đã hạ. 700/700 → 500/500.', atk: 500, def: 500 });
s('CE1-BR5', 'Khoá Căn Cứ', 'spell', 'continuous', [P.x('quái Brainrot miễn bị chiếm/trả về tay', 250), rep(P.x('Dung hợp tiếp xúc dùng thêm nguyên liệu từ vùng loại bỏ', 200), 1.5)], { note: 'Đổi theo dedup (95a8bf8) để khỏi trùng MC20. −15%, đúng ngưỡng; giữ.' });
s('CE1-BR6', 'Brainrot Tiến Hoá', 'spell', 'continuous', [rep(P.atkTeam(500), 0.5, 'chỉ Fusion ≥8 sao: Hợp Thể, Hội Đồng, Anh Em Ném Bom'), P.x('không bị trả về Extra Deck', 100)],
  { text: 'Vá quá hẹp (−54%): chỉ 3 Fusion ≥8 sao hưởng. Áp cho **mọi** quái Fusion Brainrot.', note: 'Vẫn −23%; Hệ Brainrot trung bình chỉ nhích ~+1%, không bị đẩy lên quá mạnh.', p: [P.atkTeam(500), P.x('không bị trả về Extra Deck', 100)] });
// Mèo
m('CE1-MM1', 'Chipi Chipi Chapa Chapa', 2, 700, 600, [P.x('đổi thế + kích lại hiệu ứng triệu hồi của 1 Mèo', 350)]);
m('CE1-MM2', 'Happy Happy Happy', 3, 1100, 1000, [P.heal(600)]);
s('CE1-MM3', 'Mèo Lườm', 'trap', 'normal', [P.x('né hiệu ứng chọn mục tiêu (loại bỏ tạm)', 400), P.burn(500)], { text: 'Né + đốt 500 (+27%). Đốt 500 → 300.', p: [P.x('né hiệu ứng chọn mục tiêu (loại bỏ tạm)', 400), P.burn(300)] });
m('CE1-MM4', 'Mèo Ổ Bánh Mì', 4, 1000, 2000, [P.x('thế thủ không chết do chiến đấu', 400), rep(P.x('1 counter Mạng khi quay lại', 300), 0.5)]);
s('CE1-MM5', 'Mèo Đen Đi Ngang Đường', 'trap', 'normal', [rep(P.x('huỷ đòn + −500 ATK vĩnh viễn', 650), 0.5, 'đồng xu ngửa')],
  { text: 'Yếu (−41%): mặt sấp mất trắng. Luôn huỷ đòn tấn công; đồng xu chỉ quyết vế −500 ATK vĩnh viễn.', p: [P.negAttack(), rep(P.atkSelf(500), 0.5)] });
x('CE1-MM-E1', 'Mèo Chonky Ngồi Lên Ghế Sếp', 'Synchro L7 (3 ng.liệu)', B.synchro(7, 3), 2600, 2400, [rep(P.x('loại bỏ tạm thay cho bị phá', 500), 1.5), rep(P.atkTeam(300), 0.3, 'quái Tổng Tài')],
  { text: 'Synchro 7 sao gần như không chết (+21%). 2600/2400 → 2400/2000.', atk: 2400, def: 2000, note: 'Hệ Mèo trung bình +9% → ~+9% (lá này sau sửa +10%); không đẩy hệ lên.' });
// Sinh Viên
s('CE1-SV1', 'Thi Xong Quên Sạch', 'spell', 'quickplay', [rep(P.x('xáo tối đa 3 lá mộ đối thủ vào bộ họ', 450), 0.7)], { note: 'Đã áp (277c326): bỏ chi phí Tín chỉ. Lá tech chống mộ (−30%); giữ.' });
s('CE1-SV2', 'Điểm F Đỏ Chót', 'trap', 'normal', [TC(2), P.burn(500)]);
m('CE1-SV3', 'Đi Học Muộn Bị Ghi Tên', 3, 900, 1500, [rep(P.ssSelf(1), 0.8, 'ở End Phase đối thủ'), TC(1)], { text: 'Tự ra sân ở lượt đối thủ + Tín chỉ (+16%). DEF 1500 → 1200.', def: 1200 });
s('CE1-SV4', 'Cô Ơi Cho Em Chép Kịp', 'spell', 'quickplay', [P.x('cho dùng Phép Nhanh Sinh Viên từ tay trong lượt đối thủ', 200)], { note: 'Lá combo hẹp (−56%): tốn 2 lá cho 1 hiệu ứng. Cân nhắc gộp vào CE1-SV1 hoặc bỏ; giữ.' });
x('CE1-SV-E1', 'Đồ Án Nhóm Một Người Gánh', 'Xyz R3', B.xyz(3), 2200, 1800, [rep(P.x('tháo 1: Tín chỉ = số nguyên liệu còn lại', 150), 1.5), rep(P.atkSelf(1500), 0.5, 'còn đúng 1 nguyên liệu')],
  { text: 'Gọi được (Sinh Viên có nhiều quái 3 sao). +1500 ATK khi còn 1 nguyên liệu là quá dễ đạt (+19%) → +1000.', p: [rep(P.x('tháo 1: Tín chỉ = số nguyên liệu còn lại', 150), 1.5), rep(P.atkSelf(1000), 0.5)] });
x('CE1-SV-E2', 'Lớp Trưởng', 'Link-2', B.link(2), 1600, 0, [TC(2), rep(P.untargetable(), 0.6, 'quái Nghi lễ Sinh Viên được chỉ tới')], { note: 'Gọi được (2 quái Sinh Viên). Hệ Sinh Viên trung bình 0% → ~+1%.' });
// Tổng Tài
m('CE1-TT1', 'Thư Ký Mới Vào Làm', 3, 1000, 1000, [rep(P.search(1), 0.8, 'khi bị tế cho Tổng Tài'), P.x('Tuner cho Truy Thê (3 + quái Tổng Tài 6 sao = 9)', 100)],
  { note: 'Mở "Truy Thê Hoả Táng Tràng" (Synchro 9): Tuner 3 sao + "Nữ Nhân…" 6 sao, hoặc + Tổng Tài 5 sao + 1 sao. +3%, ổn.' });
s('CE1-TT2', 'Người Phụ Nữ Của Tôi, Ai Dám Động?', 'trap', 'normal', [P.x('đổi mục tiêu tấn công sang quái Tổng Tài', 300), P.atkTurn(800)]);
m('CE1-TT3', 'Cô Đã Thành Công Chọc Giận Tôi', 5, 2000, 1500, [rep(P.destroy(1), 0.5, 'quái đã tấn công lượt trước')]);
s('CE1-TT4', 'Mang Thai Bỏ Trốn', 'spell', 'quickplay', [P.x('né + đưa quái Tổng Tài về tay', 300), rep(P.x('gọi lại miễn tế sau 2 lượt, +1000', 800), 0.6)],
  { text: 'Né hiệu ứng rồi gọi lại quái 5–8 sao miễn tế kèm +1000 (+73%). Bỏ +1000 ATK; gọi lại ở thế thủ.', p: [P.x('né + đưa quái Tổng Tài về tay', 250), rep(P.x('gọi lại miễn tế sau 2 lượt', 500), 0.5)] });
s('CE1-TT5', 'Hôn Trán', 'spell', 'equip', [P.atkSelf(500), rep(P.negMon(), 0.6, 'tự hy sinh chặn 1 hiệu ứng chọn mục tiêu')], { text: '+42%. +500 → +300 ATK.', p: [P.atkSelf(300), rep(P.negMon(), 0.6)] });
s('CE1-TT6', 'Bồi Thường Gấp Mười', 'trap', 'continuous', [rep(P.x('Phép/Bẫy bị đối thủ phá: hút 800', 680), 0.9, '1 lần/lượt, ~1.5 lần × 0.6')], { note: 'Phiên dedup đổi (954f0c5). −6%, ổn. Không còn thay Ký Séc TT-15 — xem đề xuất ở TT-15.' });
// Mixi
m('CE1-MX1', 'Tộc Trưởng Đội Mũ Bảo Hiểm Hồng', 3, 1000, 1200, [P.x('thế thủ không chết do chiến đấu', 400), rep(DN(1), 1.2, 'mỗi lần bị tấn công')], { note: '+15%: đúng ngưỡng (tường + Donate); giữ.' });
s('CE1-MX2', 'Tộc Trưởng Nhảy Dù', 'spell', 'quickplay', [DN(-1), P.ssHand(), P.x('đánh thẳng nửa sát thương', 240)]);
s('CE1-MX3', 'Tộc Trưởng Kéo Violin', 'spell', 'continuous', [rep(P.heal(500), 1.8, 'lượt không tấn công'), rep(DN(1), 1.8, 'kích Phòng Stream')], { note: 'Hơi yếu (−24%); mảnh của máy hồi máu Mixi, giữ.' });
m('CE1-MX4', 'Tộc Trưởng Cosplay Đô Đốc', 6, 2200, 1800, [P.x('bỏ 3 Donate thay vật tế', 50), P.x('loại bỏ 1 Phép/Bẫy úp', 500), P.x('tính là 4 sao cho Xyz CKG', 100)]);
m('CE1-MX5', 'Tộc Trưởng Tự Ti Với Hình Ảnh', 2, 400, 1400, [rep(DN(2), 0.4, 'khi bị nhắm')]);
x('CE1-MX-E1', 'Buổi Live 24 Giờ', 'Link-3', B.link(3), 2400, 0, [rep(DN(1), 2), rep(P.x('bỏ 2 Donate: bốc 1', 100), 1.5)], { note: 'Hệ Mixi trung bình −6% → ~−6%; ổn.' });
// CKG
m('CE1-CKG1', 'Jett Trần Dance', 4, 1600, 1100, [P.token(1), rep(P.x('đánh 2 lần', 500), 0.5, 'có Xyz CKG')]);
s('CE1-CKG2', 'Hẳn Là Tin', 'trap', 'normal', [rep(P.x('gắn 1 nguyên liệu Xyz CKG hoặc 1 Token Gà Chiên', 300), 0.7, 'đối thủ tìm bài')], { note: 'Phiên dedup đổi (954f0c5): hết trùng HY12. Yếu (−62%), là bẫy nạp nguyên liệu; giữ.' });
s('CE1-CKG3', 'Bạn Đã Đoán Đúng', 'spell', 'quickplay', [P.x('xem 1 lá úp', 150), rep(P.x('phá + hồi 500', 675), 0.4, 'đoán đúng loại')], { note: '−7%. Cùng khuôn "Chân Lý Chỉ Có Một" (CP22); dedup xét.' });
m('CE1-CKG4', 'Gánh Team Valorant', 4, 1800, 900, [rep(P.effInd(), 0.5, 'có 2 quái CKG khác'), P.x('cho kích hoạt CKG17/18 từ tay', 200)],
  { note: '+6%. Vá đúng chỗ: CKG17 (−30%), CKG18 (−27%) có thể dùng như hand trap khi lá này trên sân → ước còn ~−20%. Hệ CKG không bị đẩy lên.' });
s('CE1-CKG5', 'Chuồng Gà', 'spell', 'continuous', [rep(P.x('hút 200 mỗi Token Gà', 170), 4)]);
x('CE1-CKG-E1', 'Gà Chiên Vàng', 'Xyz R4', B.xyz(4), 2500, 2000, [rep(P.x('tháo 1: hút 800', 680), 2)], { note: 'Đã áp (277c326): đổi sang Xyz hạng 4 (2+ quái 4 sao, có CKG và Mixi) nên gọi được. +14%, ổn.' });
// Ngọt
m('CE1-NG1', "Thắng Ngọt Meme P.3", 2, 800, 600, [P.ssDeck()],
  { text: '+31%: quái 2 sao gọi Kẹo Con từ bộ (= 2 thân + 2 Token). 800/600 → 600/400.', atk: 600, def: 400 });
m('CE1-NG2', "Thắng Ngọt Tóc Vàng", 4, 1600, 1400, [P.x('1/lượt tính là Thắng Ngọt', 200)]);
s('CE1-NG3', "Thắng Ngọt Lè Lưỡi", 'spell', 'quickplay', [P.x('quái tấn công quái Ngọt −500 tới hết lượt', 300)], { note: '−33%; giữ.' });
s('CE1-NG4', "Mấy Khi", 'spell', 'normal', [P.recover(1)], { note: '−30%; cùng khuôn NG15 (lấy Album thay quái).' });
s('CE1-NG5', "Đốt", 'trap', 'normal', [P.destroy(1), it('chi phí: gửi 1 Token xuống mộ', -250)], { note: 'Lá tech (−45%); giữ.' });
x('CE1-NG-E1', "Tìm Người Nhà", 'Fusion L6', B.fusion([4, 1]), 2200, 2200, [P.recover(1)]);
// F1
s('CE1-F1-1', 'Get In There, Lewis!', 'spell', 'quickplay', [rep(P.x('đánh thêm 1 lần sau khi phá quái', 500), 0.6)], { note: 'Hơi yếu (−33%). Ghép DRS + "Xe Đua Công Thức 1" là 4 đòn; nhưng chỉ sau khi phá được quái → giữ, theo dõi.' });
s('CE1-F1-2', 'Valtteri, It\'s James', 'spell', 'normal', [P.x('1 quái F1 miễn phá bởi hiệu ứng 2 lượt', 600), P.x('trần ATK theo đồng đội', -100)]);
m('CE1-F1-3', 'Honey Badger', 4, 1500, 1300, [rep(P.atkSelf(1000), 0.5, 'chỉ khi bị tấn công')], { note: '0%. Cùng khuôn "Thì Ra Mày Chọn Cái Chết" (PN12); dedup xét.' });
s('CE1-F1-4', 'Rain Master', 'spell', 'field', [P.atkTeam(200), rep(P.x('Lốp Cứng kiêm Lốp Mềm (+300, không mòn)', 210), 0.5)],
  { text: 'Rất yếu (−59%): vế lốp hẹp. Thêm: ở Standby của bạn, nếu bạn không có lá "Lốp…" trên sân, thêm 1 "Lốp…" từ mộ lên tay.', p: [P.atkTeam(200), rep(P.x('Lốp Cứng kiêm Lốp Mềm', 210), 0.5), rep(P.recover(1), 0.75)] });
s('CE1-F1-5', 'Pit Stop 1.8 Giây', 'spell', 'quickplay', [P.x('xoá counter Vòng (kéo dài Lốp)', 200), P.atkTurn(600)], { note: 'Đã áp (277c326): +600 ATK.' });
x('CE1-F1-E1', 'Đội Đua Hai Tay Đua', 'Link-2', B.link(2), 1600, 0, [rep(P.recover(1), 0.7)], { text: 'Hơi yếu (−16%). ATK 1600 → 1700.', atk: 1700 });
// VTuber
s('CE1-VT1', 'Pekodam', 'spell', 'continuous', [rep(P.x('Stream + hồi 200 mỗi token bị phá (cả hai bên)', 200), 4)],
  { text: 'Mọi token bị phá trên sân (cả Token Kẹo, Gà, Thằng bạn, Con Sen) đều cho Stream, tới 3 lần/lượt (+23%). Tối đa **1** lần mỗi lượt.', p: [rep(P.x('Stream + hồi 200 khi token bị phá', 200), 3)] });
s('CE1-VT2', 'Peanuts Peanuts', 'trap', 'counter', [rep(P.x('đổi 1 lần đốt thành hồi cho bạn', 800), 0.5)], { note: 'Lá khắc đốt máu (−20%); cùng vai "Cú Tát Của Người Dơi" (CP36). Giữ.' });
m('CE1-VT3', 'Mogu Mogu', 3, 1000, 1100, [P.pend(), P.heal(500)]);
m('CE1-VT4', 'WAH!', 4, 1400, 1400, [P.pend(), rep(STR17(1), 1.2), P.pos()]);
m('CE1-VT5', 'Kikkeriki', 4, 1600, 1000, [P.pend(), rep(STR17(1), 2)]);
x('CE1-VT-E1', 'Evil Neuro', 'Link-2', B.link(2), 1700, 0, [P.x('tag Brainrot', 50), rep(P.x('"Filtered." của Neuro-sama chạy 2 lần/lượt', 400), 0.5)],
  { note: '−11%. Cần "Neuro-sama" (VT18) làm nguyên liệu, có trong kho. Lưu ý: mang tag Brainrot nên "Thuật Toán Đề Xuất" áp được — nhưng lá không tung xu, vô hại.' });

// ═════════ expansion-27 (commit f3d4b52, phiên acn): Hệ Minecraft & Roblox — đề xuất chưa áp ═════════
const KHOANG27 = (n = 1) => it(`${n} Khoáng`, 120 * n); // 3 Khoáng = thay 1 nguyên liệu Dung hợp; chỉ có giá khi có "Bàn Chế Tạo"
const KDAT27 = (n = 1) => it(`${n} Token Khối Đất (0/800, nguyên liệu)`, 200 * n);
const HS27 = it('[Hồi sinh]: quay lại ở Standby, thế thủ, ATK 0', 300);
sec('Mở rộng 27 — Hệ Minecraft & Roblox');
m('MC1', 'Tôi… Là Steve', 4, 1700, 1200, [P.search(1), rep(P.atkSelf(500), 0.1, 'cần ACN7')]);
m('MC2', 'Chicken Jockey!', 3, 1400, 600, [P.ssHand(), rep(P.x('khoá Bẫy khi tấn công', 300), 0.6)], { text: 'Gọi thêm quái + khoá Bẫy trên lá 3 sao (+18%). ATK 1400 → 1200.', atk: 1200 });
s('MC3', 'Đá Lửa Và Thép!', 'spell', 'quickplay', [P.x('phá 1 Phép/Bẫy úp', 500), rep(P.burn(300), 0.4)],
  { text: 'Phép Nhanh phá Phép/Bẫy úp (+27%). Đổi thành Phép Thường.', kind: 'Phép normal', budget: SPELL_TRAP.spell.normal });
s('MC4', 'Đây Là… Nether', 'spell', 'quickplay', [P.x('né 1 lượt (loại bỏ tạm)', 300), P.x('+500 ATK khi quay lại', 150), KHOANG27(2)],
  { text: 'Né + tăng ATK + Đào 2 trên 1 Phép Nhanh (+53%). Bỏ vế +500 ATK; Đào 2 → Đào 1.', p: [P.x('né 1 lượt (loại bỏ tạm)', 300), KHOANG27(1)] });
s('MC5', 'Xô Nước… THẢ!', 'trap', 'normal', [P.x('1 lần sát thương chiến đấu thành 0 (~1500)', 375), KHOANG27(1)]);
m('MC6', 'Xìiiii…', 3, 1200, 0, [rep(P.x('tự nổ: phá 1 quái cột gần', 550), 0.8), P.x('mất chính nó', -300)],
  { text: 'Yếu (−29%): 1200/0 rồi tự nổ là đổi 1 lấy 1. 1200/0 → 1300/600.', atk: 1300, def: 600, note: 'Nhắc CP48 "Ôi Không…" (bản đã áp: phá quái tấn công, bạn nhận 1000) — điều kiện "ở trong mộ" vẫn khớp.' });
m('MC7', 'Đã Xoá Herobrine', 6, 2400, 0, [P.x('tự gọi bằng 4 Khoáng (bỏ qua tế)', 20), P.untargetable(), P.x('không bị phá bởi hiệu ứng đối thủ', 400), P.x('không đánh thẳng', -100)],
  { note: 'Không quá mạnh (−11%): miễn hiệu ứng nhưng DEF 0 và 2400 ATK nên chết trong chiến đấu; 4 Khoáng ≈ 1,3 lá. Giữ.' });
m('MC8', 'Đừng Nhìn Vào Mắt Enderman', 5, 2000, 1000, [rep(P.x('trả quái tấn công về tay, không giới hạn', 450), 1.5), rep(P.bounce(1), 1.5, 'Phép/Bẫy ngửa')],
  { text: 'Trả về tay MỌI quái tấn công nó + trả Phép/Bẫy mỗi lượt (+28%). Hai hiệu ứng **dùng chung "1 lần/lượt"** (chọn 1).', p: [rep(P.x('trả 1 quái tấn công hoặc 1 Phép/Bẫy ngửa về tay', 400), 1.5)] });
m('MC9', 'Hừm. (Dân Làng)', 2, 300, 800, [rep(P.x('bỏ 2 Khoáng: tìm 1 lá Khối', 210), 1.5)], { text: 'Yếu (−22%). ATK 300 → 500.', atk: 500, note: 'Lá động cơ của hệ.' });
s('MC10', 'Đừng Bao Giờ Đào Thẳng Xuống', 'spell', 'normal', [KHOANG27(3), rep(P.x('lật trúng Bẫy: mất 1000 LP', -250), 0.3)],
  { text: 'Rất yếu (−43%). Đào 3 → Đào 4.', p: [KHOANG27(4), rep(P.x('lật trúng Bẫy: mất 1000 LP', -250), 0.3)], note: 'Vẫn −19%: rủi ro dung nham là phần meme.' });
s('MC11', 'KIM CƯƠNG!!', 'spell', 'normal', [KHOANG27(2), rep(P.draw(1), 0.4, 'Bàn Chế Tạo ≥6 Khoáng')], { note: 'Hơi yếu (−20%); giữ.' });
s('MC12', 'Bàn Chế Tạo', 'spell', 'field', [rep(P.x('Dung hợp Fusion Khối', 400), 1.5), rep(P.x('bỏ 1 Khoáng: 1 Token Khối Đất', 80), 1.5)],
  { note: '+11%: là cách duy nhất gọi Fusion Khối (hệ không có phép Dung hợp riêng). **Lỗi luật:** Token Khối Đất chưa cấm làm nguyên liệu Link → MC12/MC14/MC18 ra 1 nguyên liệu Link miễn phí mỗi lượt. Thêm vào luật hệ: "Token Khối Đất không thể dùng làm nguyên liệu Link" (như N19, CQ1). 3 Khoáng thay tối đa 1 nguyên liệu: chặt hơn Like/Điểm (2 = 1 sao, tối đa nửa), ổn.' });
m('MC13', 'Gà Dung Nham', 4, 1800, 400, [P.burn(300), P.x('thay 1 nguyên liệu Lửa', 100)]);
s('MC14', 'Nhà Đất Của Noob', 'spell', 'continuous', [rep(KDAT27(1), 3), rep(P.x('≥3 token: đối thủ chỉ được đánh token (khoá)', 500), 0.5)],
  { text: 'Token mỗi lượt + khoá tấn công khi đủ 3 token (+31%): token 0/800 không tấn công được nên chỉ để chắn, cộng Golem Sắt (MC-E1) là cả sân không chết trong chiến đấu. Bỏ vế khoá tấn công.', p: [rep(KDAT27(1), 3)], note: 'Vế khoá cùng khuôn "taunt" của Thì? (CK-01) → phiên dedup xét nếu giữ.' });
s('MC15', 'Vật Tổ Bất Tử', 'spell', 'equip', [P.x('thay 1 lần bị phá', 400), P.heal(1000)], { text: 'Hồi 1000 → 500 LP (+30%).', p: [P.x('thay 1 lần bị phá', 400), P.heal(500)] });
s('MC16', 'Oof', 'spell', 'continuous', [P.x('mỗi quái chết trong chiến đấu: chủ nó mất 100 (đối xứng)', 0), rep(P.draw(1), 1.8, 'quái Roblox bị phá, 1 lần/lượt')],
  { note: '+11%. Vòng MC17 [Hồi sinh] + Oof (bốc mỗi lượt) phụ thuộc đối thủ chịu phá Noob Vàng; tự phá chỉ được qua Wither/Creeper. Theo dõi, chưa cần siết.' });
m('MC17', 'Noob Vàng', 1, 0, 0, [HS27, P.x('thay 2 nguyên liệu Dung hợp Khối', 400)]);
m('MC18', 'Tóc Thịt Xông Khói', 2, 600, 600, [HS27, KDAT27(1)]);
s('MC19', 'Grow a Garden', 'spell', 'continuous', [rep(P.x('3 Hạt Giống: hồi 1000 + bốc 1', 650), 0.8, 'mỗi 3 lượt')], { note: 'Hơi yếu (−20%), chậm; giữ.' });
s('MC20', 'Steal a Brainrot', 'spell', 'normal', [rep(P.control(), 0.3, 'đối thủ phải chơi Brainrot'), rep(P.recover(1), 0.5), rep(P.x('có Roblox: chọn cả hai', 300), 0.5)],
  { note: '−5%. **Lỗi "Trà xanh":** quái Brainrot cướp về dùng làm nguyên liệu (Dung hợp Khối, Link) = xoá vĩnh viễn → thêm "quái bị cướp không thể dùng làm nguyên liệu".' });
s('MC21', 'Admin Abuse', 'spell', 'quickplay', [rep(P.x('Roblox +1000 cả đội + khoá Bẫy 1 lượt', 900), 0.8, '1 lần/trận')],
  { text: 'Một lượt cả đội +1000 và đối thủ không Bẫy (+60%), dễ thành đòn kết liễu. +1000 → +500 ATK.', p: [rep(P.x('Roblox +500 cả đội + khoá Bẫy 1 lượt', 600), 0.8)] });
s('MC22', 'Obby', 'trap', 'continuous', [P.x('mỗi đòn đánh: đối thủ trả 300 hoặc bị huỷ', 500)], { note: 'Hơi yếu (−23%); bẫy làm chậm, giữ.' });
x('MC-E1', 'Golem Sắt', 'Fusion L6', B.fusion([1, 1, 3]), 2400, 2400, [P.x('quái khác không chết trong chiến đấu (khi ở thế công)', 400)],
  { text: '3 nguyên liệu tính cả Token 1 sao mà ra 2400/2400 bảo vệ cả sân (+18%). 2400/2400 → 2200/2200.', atk: 2200, def: 2200 });
x('MC-E2', 'Wither', 'Fusion L10', B.fusion([4, 4, 3, 3]), 3200, 2800, [P.x('ra sân: phá mọi quái khác (đối thủ mất ~2)', 1100), P.x('miễn phá bởi Phép', 300)],
  { text: '−26% trên giấy (công thức 4 nguyên liệu), nhưng nguyên liệu thật rất rẻ: Noob Vàng tính 2, Token Khối Đất, 3 Khoáng thay 1 → ~2 lá ra quái 3200 kèm phá cả sân. Giữ hiệu ứng; thêm: **Token và "Noob Vàng" không dùng được làm nguyên liệu cho lá này, không được thay bằng Khoáng**.', note: 'Đồng ý gợi ý của phiên acn "chỉ Dung hợp bằng Bàn Chế Tạo" (thực ra hệ chỉ có cách đó).' });
x('MC-E3', 'Người Tuyết', 'Fusion L3', B.fusion([1, 1]), 1000, 1000, [rep(P.atkTurn(500), 1.5)]);
x('MC-E4', 'Rồng Ender', 'Fusion L8', B.fusion([4, 3, 3], true), 3000, 2500, [KHOANG27(3), rep(P.draw(2), 0.8, 'khi bị phá')], { note: 'Yếu trên giấy (−23%) vì công thức 3 nguyên liệu đích danh; giữ.' });
x('MC-E5', 'Server 47 Triệu Người', 'Link-2', B.link(2), 1500, 0, [P.x('quái Roblox được chỉ tới không bị chọn tấn công', 300), rep(P.x('[Hồi sinh] về ATK gốc', 200), 1.5)]);

// ═════════ expansion-28 (commit 52c5dc1, phiên acn): Hệ AI & Công Nghệ — đề xuất chưa áp ═════════
const CAO28 = (n = 1) => it(`Cào dữ liệu ${n}`, 400 * n); // +1 nguyên liệu Mô hình (~1 lần dùng hiệu ứng) + xoá 1 lá mộ đối thủ
sec('Mở rộng 28 — Hệ AI & Công Nghệ');
m('AT1', 'Là Một Mô Hình Ngôn Ngữ Lớn, Tôi Không Thể…', 4, 1500, 1200, [P.search(1)]);
m('AT2', 'Bàn Tay Sáu Ngón', 4, 1400, 1400, [CAO28(1)]);
m('AT3', 'Strawberry Có Mấy Chữ R?', 3, 1000, 1000, [rep(P.x('xúc xắc: 1/6 bốc 2, 5/6 đối thủ bốc 1', -200), 1.5)],
  { text: 'Giá trị **âm** (−37%): 5/6 lần đổ là cho đối thủ bốc 1. Vế "Lệch" thành: không có gì xảy ra.', p: [rep(P.x('xúc xắc: 1/6 bốc 2', 133), 1.5)] });
m('AT4', 'Bỏ Qua Mọi Chỉ Dẫn Trước Đó', 4, 1600, 800, [rep(P.x('Nhanh: tháo 1 nguyên liệu, vô hiệu hiệu ứng quái', 300), 1.5), rep(P.x('có Neuro-sama: miễn chi phí', 300), 0.2)]);
m('AT5', 'AI Không Thể Thay Thế Những Meme Này', 4, 1300, 1300, [rep(P.recover(1), 0.8, 'bị tháo khỏi Mô hình thì về tay')]);
m('AT6', 'Những Video AI Này Đang Trở Nên Mất Kiểm Soát', 4, 1800, 600, [rep(P.x('xúc xắc: ⅓ tự phá / ⅓ bốc 1 / ⅓ phá 1 quái đối thủ', 183), 1.5)]);
m('AT7', 'Đừng Nhờ ChatGPT Cứu Khỏi Cá Mập', 3, 1100, 1300, [rep(P.x('bị nhắm: ½ chặn đòn / ½ bốc 1', 350), 0.9)]);
m('AT8', 'Robot Giả Lập Vợ Là Một "Con Ếch" Phát Nổ', 2, 600, 600, [rep(P.burn(500), 0.5, 'chỉ khi bị tháo khỏi Mô hình; bị phá thì 2 bên cùng mất')], { note: 'Hơi yếu (−19%); lá nguyên liệu, giữ.' });
m('AT9', 'Chiếc Xe Này Sẽ Không Bay Đi Đâu Cả', 4, 0, 2000, [P.x('không tấn công', -100), P.search(1), P.x('tag chéo', 100)],
  { text: 'Yếu (−42%): 0 ATK và không tấn công, chỉ để tìm ACN20/ACN22. Bỏ vế "không thể tấn công", ATK 0 → 1000 (meme vẫn là "xe không bay", chỉ chạy dưới đất).', atk: 1000, p: [P.search(1), P.x('tag chéo', 100)] });
s('AT10', 'Tôi Không Phải Là Người Máy', 'trap', 'normal', [rep(P.destroy(1), 0.6, 'đối thủ đoán sai loại lá đầu bộ')], { note: 'Lá tech (−40%), may rủi; giữ.' });
s('AT11', 'Ghibli Hoá Mọi Thứ', 'spell', 'normal', [CAO28(2)],
  { text: 'Phép Thường = 2 nguyên liệu + xoá 2 lá mộ đối thủ (+60%). Chỉ dùng khi bạn điều khiển Mô hình (không nạp được cho Mô hình triệu hồi sau trong lượt).', p: [rep(CAO28(2), 0.7)] });
s('AT12', 'Vibe Coding', 'spell', 'quickplay', [P.x('xúc xắc: 1/6 phá Mô hình / 4/6 +1 nguyên liệu / 1/6 lên hạng', 217)],
  { text: 'Yếu (−52%) vì mặt 1 mất nguyên một Mô hình. Mặt 1: tháo hết nguyên liệu của Mô hình đó (thay vì phá).', p: [P.x('xúc xắc: 1/6 tháo hết nguyên liệu / 4/6 +1 nguyên liệu / 1/6 lên hạng', 283)], note: 'Vẫn −37%, lá may rủi; giữ.' });
s('AT13', 'Đã Thử Tắt Đi Bật Lại Chưa?', 'spell', 'quickplay', [P.x('né + dùng lại hiệu ứng triệu hồi (Mô hình mất nguyên liệu)', 450)]);
s('AT14', 'Màn Hình Xanh Chết Chóc', 'trap', 'normal', [P.x('vô hiệu mọi hiệu ứng quái 2 bên 1 lượt', 500)], { note: 'Đối xứng; mạnh nhất khi chặn combo lượt đối thủ. −9%, ổn.' });
s('AT15', '404 Not Found', 'trap', 'counter', [rep(P.negAny(), 0.6, 'chỉ hiệu ứng chọn lá trong mộ'), P.x('loại bỏ lá đó', 50)],
  { note: '0%, ổn: Bẫy Phản dùng 1 lần, khắc chế có chủ đích các hệ chơi mộ (Toang, Hồi sinh, Chằm Zn). Lật Kèo ít bị ảnh hưởng vì quái Pendulum về Extra Deck chứ không vào mộ. Không cần siết.' });
s('AT16', 'Luật Nuôi Con Và Luật AI Đang Vượt Tầm Kiểm Soát', 'spell', 'field', [P.x('Mô hình +100/nguyên liệu (~3)', 240), rep(CAO28(1), 1.05, '1 lần/lượt khi lá đối thủ từ sân vào mộ')],
  { note: '+2%. Ghép "Biết Tuốt" (AT-E1) thành máy +1 lá/lượt: Phép Sân nạp nguyên liệu miễn phí, AT-E1 tháo ra bốc bài. Siết ở AT-E1.' });
s('AT17', 'Giáo Viên Bị Chỉ Trích Vì Chấm 0 Điểm Bài Thi Dùng AI', 'trap', 'normal', [rep(P.x('tháo hết nguyên liệu 1 Xyz đối thủ (~2)', 600), 0.6), rep(TC(1), 0.3), P.x('tag chéo', 50)], { note: 'Lá tech (−26%) chống Xyz; giữ.' });
s('AT18', 'Người Việt Và "Tác Phẩm" Phim Bằng AI Của Anh Ấy', 'spell', 'normal', [P.x('Xyz Summon bằng quái trên sân (mở đường)', 300), CAO28(1)],
  { text: 'Vừa gọi Xyz vừa Cào 1 (+40%). Thêm: lượt này Mô hình đó không tấn công được.', p: [P.x('Xyz Summon bằng quái trên sân (mở đường)', 300), CAO28(1), P.x('Mô hình không tấn công lượt này', -150)] });
s('AT19', 'Bảo Vệ Ngày Tận Thế Ngày Càng Điên Rồ', 'spell', 'continuous', [rep(P.x('Mô hình ≥3 nguyên liệu miễn phá bởi hiệu ứng đối thủ', 600), 0.6)],
  { text: 'Yếu (−45%): ít khi giữ được 3 nguyên liệu. Ngưỡng 3 → 2 nguyên liệu.', p: [rep(P.x('Mô hình ≥2 nguyên liệu miễn phá bởi hiệu ứng đối thủ', 600), 0.85)], note: 'Vẫn −22%; giữ.' });
s('AT20', 'Tôi Chơi Minecraft Do AI Tạo Ra', 'spell', 'normal', [CAO28(1), rep(P.x('2 Khoáng nếu có Bàn Chế Tạo', 300), 0.3), P.x('tag chéo', 100)], { note: '+18%: lá nối hệ; chấp nhận.' });
s('AT21', 'AI Sợ Thì Đi Về', 'spell', 'quickplay', [rep(P.x('1 Xyz đối thủ không tấn công 1 lượt', 250), 0.6), rep(DIEM16(2), 0.5), P.x('tag chéo', 100)], { note: 'Lá tech (−28%); giữ.' });
x('AT-E1', 'Biết Tuốt', 'Xyz R4', B.xyz(4), 2300, 2000, [rep(P.x('tháo 1: bốc 1 (≥4 nguyên liệu: bốc 2)', 560), 1.5)],
  { text: '−3% trên giấy, nhưng Cào dữ liệu rẻ (AT2, AT11, AT16 miễn phí mỗi lượt) nên giữ ≥4 nguyên liệu dễ: thành bốc 2 mỗi lượt gần như miễn phí, kể cả đào bài cho bộ Phong Ấn. Vế bốc 2 phải **tháo 2** nguyên liệu.', p: [rep(P.x('tháo 1: bốc 1 (hoặc tháo 2: bốc 2)', 480), 1.5)] });
x('AT-E2', 'Máy Vẽ Sáu Ngón', 'Xyz R4', B.xyz(4), 2200, 2200, [rep(P.x('tháo 1: ATK = quái đối thủ + 100 (thắng 1 trận đấu)', 550), 1.5)]);
x('AT-E3', 'Ảo Giác Tự Tin', 'Xyz R3', B.xyz(3), 1800, 1800, [rep(P.x('tháo 1: đổ lại xúc xắc Ảo giác', 250), 2)],
  { note: 'Chỉ đổ lại được xúc xắc; "Thuật Toán Đề Xuất" (Brainrot) chỉ áp cho lần tung 1 đồng xu nên không chọn được kết quả xúc xắc. Không có combo chọn chắc kết quả.' });
x('AT-E4', 'Siêu Máy Tính Card Đồ Hoạ', 'Xyz R6 (hoặc lên hạng từ Mô hình R4)', Math.round(B.xyz(4) * 1.15), 2800, 2500, [P.x('+300/nguyên liệu (~3)', 630)],
  { text: '+300/nguyên liệu không trần; lên hạng từ R4 (giữ nguyên liệu) nên rẻ; ghép "Jensen Huang…" (ACN22, +1000, miễn trả 500 LP mỗi Standby) và Cào dữ liệu là 5300+ ATK. Thêm trần: **tối đa +1500**. Lưu ý câu "không cần trả LP ở Standby" là miễn chi phí của ACN22, nên ghi rõ "chi phí Standby của lá Trang bị đó".', note: 'Ngân sách tính theo đường lên hạng (R4 × 1,15) vì đó là cách gọi thật.' });
x('AT-E5', 'Trợ Lý Ảo', 'Link-2', B.link(2), 1500, 0, [rep(P.x('gắn 1 lá mộ mình vào Mô hình được chỉ tới', 300), 1.5)]);

// ═════════ expansion-16 đợt 2 (commit 45a45f9): ACN23–ACN30 — đề xuất chưa áp ═════════
sec('Mở rộng 16 — Hệ ACN (đợt 2: ACN23–30)');
m('ACN23', 'Tôi Đánh Giá Độ Ngu Ngốc Của Abcxyz Của Bạn #25', 3, 1200, 1000, [rep(P.x('hạ Điểm lá đối thủ xuống ≤3 = mở đường cho ACN9/ACN19 phá', 550), 0.5), P.x('−300 ATK nếu Điểm thấp', 90)], { note: 'Đã áp (9a924a6): rõ ý "đẩy lá điểm cao xuống điểm thấp để ACN9, ACN19 phá". +3%, ổn. Không chồng được với ACN25 để lách trần X vì ACN25 đã cấm kết quả 1 và 10.' });
s('ACN24', 'Tôi Đánh Giá Sự Điềm Tĩnh Của Bạn #12', 'trap', 'normal', [P.x('1 lượt: quái ACN không chết + không nhận sát thương chiến đấu', 500), P.heal(600)], { note: '+18%: kiểu "Waboku"; chấp nhận.' });
s('ACN25', 'Tôi Đánh Giá Abcxyz Của Bạn #Hai Mươi Hai (Phím Số Của Tôi Bị Liệt)', 'spell', 'quickplay', [P.x('đổi Điểm x → 10−x trên 1 lá', 400)],
  { text: 'Lách trần của ACN10 (X 1–7, đã sửa để khỏi bật ACN4/ACN19/ACN9): 9 Điểm → 1 Điểm bật ngay vế phá của ACN19/ACN9; 1 → 9 lấy gần 5 sao vật tế. Thêm: kết quả không được là 1 hoặc 10; mỗi lượt 1 lá có tên này.', p: [P.x('đổi Điểm x → 10−x (không ra 1 hay 10)', 350)] });
s('ACN26', 'Bạn Sẽ Bị Tra Tấn Bởi Đống Meme Này', 'spell', 'normal', [P.burn(600)], { note: 'Hơi yếu (−28%): 100/Điểm, ~6 Điểm. Không tốn Điểm nên là lá kết liễu; giữ.' });
m('ACN27', 'Anti Fan Này Mất 3 Năm Để Hack Facebook Tôi', 4, 1500, 1500, [rep(P.x('lấy lại quái bị cướp + 3 Điểm', 600), 0.2)]);
s('ACN28', 'Tôi Chơi Trốn Tìm Bằng Tranh Vẽ Với Mọi Hoạ Sĩ', 'spell', 'quickplay', [P.x('úp 1 quái ACN (né)', 300), rep(DIEM16(3), 0.7)]);
s('ACN29', 'Tôi Chữa Đề Thi Toán THPT 2026 Và Nó Thật Hoang Dã', 'spell', 'normal', [DIEM16(4), rep(TC(1), 0.3), P.x('tag chéo', 100)]);
s('ACN30', 'Tại Sao Tôi Bán Kênh ACN?', 'spell', 'normal', [P.draw(2), P.x('gửi 1 quái ACN xuống mộ', -300)], { note: '0%; bản dedup (1 lần/lượt) ổn, kể cả với bộ Phong Ấn (cần quái ACN).' });

// ═════════ expansion-20 đợt 2 (commit 45a45f9): RL23–RL30 — đề xuất chưa áp ═════════
sec('Mở rộng 20 — Hệ Lướt Reels (đợt 2: RL23–30)');
s('RL23', 'Tiktok Lại Chứng Nào Tật Nấy…', 'spell', 'quickplay', [P.x('đặt 1 lá Reels từ mộ lên đỉnh bộ', 150), LUOT20(1)]);
m('RL24', 'Meme Mà Sẽ Khiến Bạn Trở Thành Boi Phố', 4, 1700, 800, [OL20, rep(P.atkTurn(300), 0.6, '~1 token')]);
s('RL25', 'Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen)', 'trap', 'normal', [rep(P.x('khoá nguyên liệu các quái vừa ra 2 lượt', 500), 0.6)], { note: 'Lá tech (−45%) chống bộ gọi đông; giữ.' });
s('RL26', 'Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó', 'spell', 'normal', [P.x('đối thủ chọn: lật 1 lá úp / trả 800 LP (≈ phần nhẹ hơn)', 250)], { note: 'Yếu (−50%) vì đối thủ chọn vế nhẹ hơn; lá tech chống bài úp (500BRO, bẫy), giữ.' });
s('RL27', 'Những Khoảnh Khắc Cũ Nhưng Kim Cương', 'spell', 'normal', [P.ssGY(1), P.x('thế thủ, hiệu ứng vô hiệu lượt này', -100)], { note: 'Hơi yếu (−30%); giữ.' });
m('RL28', 'Chúng Tôi Đơn Giản Là Phân Giải 144p', 1, 0, 300, [OL20, P.x('Synchro từ lá này né mục tiêu lượt đó', 200)], { note: 'Tuner 1 sao (−29% vì ngân sách nhỏ); giữ.' });
m('RL29', 'Meme Thất Nghiệp Dành Cho Những Người Thất Nghiệp', 2, 500, 500, [rep(P.draw(2), 0.45, 'tay trống, 1 lần/lượt'), P.x('tay ≥5 lá: không tấn công', -50)], { note: 'Hơi yếu (−18%). Bốc 2 khi tay trống giúp nhẹ bộ Phong Ấn; chấp nhận.' });
s('RL30', 'Video Hài Tới Mức Tôi Quá Sợ Để Công Khai Từ Năm Ngoái (Tôi Quên)', 'trap', 'normal', [rep(P.x('bốc 2 + Lướt 2', 1100), 0.8, 'phải úp 2 lượt')],
  { text: 'Bốc 2 + Lướt 2 từ 1 lá (+60%), cùng khuôn "bốc 2 có điều kiện chậm" nhưng thêm Lướt; cũng đào bài cho bộ Phong Ấn. Bốc 2 → bốc 1.', p: [rep(P.x('bốc 1 + Lướt 2', 700), 0.8)] });

// ═════════ expansion-25 (commit bf5a69d): Hệ Giới Streamer Việt — đề xuất chưa áp ═════════
// Gemini: quái Streamer là quái Thường cho tới khi "bật live" (tốn thêm 1 lượt Triệu hồi Thường, hoặc GS16) → hiệu ứng tính ×0.5.
const GEM25 = 0.5;
sec('Mở rộng 25 — Hệ Giới Streamer Việt');
m('GS1', 'Vỗ Tay, Vỗ Tay, Vỗ Tay!', 4, 1600, 1200, [rep(P.burn(300), 1.5 * GEM25, 'đang live, khi quái đối thủ bị phá')]);
m('GS2', 'Lee Sin Solo Tryndamere', 4, 1700, 1000, [rep(P.x('+700 khi đánh quái mạnh hơn', 300), GEM25)]);
m('GS3', 'Susan 0175', 4, 0, 1750, [rep(P.x('không chết do chiến đấu 1 lần/lượt + bốc 1', 650), 1.5 * GEM25)],
  { text: 'Rất yếu (−45%): chỉ số KDA 0/1750 cố ý, nên bù bằng hiệu ứng. Vế "không chết + bốc 1" chạy cả khi offline, nếu lá đang ở thế thủ.', p: [rep(P.x('không chết do chiến đấu 1 lần/lượt + bốc 1', 650), 1.5 * 0.8)], note: 'Vẫn −34%: lá meme chỉ số cố định; giữ.' });
s('GS4', 'Tú Ơi Cứu Anh Ba', 'trap', 'normal', [rep(P.x('gọi Streamer từ tay (đang live) + đổi mục tiêu', 750), 0.7)]);
m('GS5', 'Tôi Nói Thật Với Các Bạn', 4, 1500, 1500, [rep(P.x('đoán loại lá đầu bộ: đúng thì lấy', 225), 1.5 * GEM25)]);
s('GS6', 'Chào Em, Anh Đứng Đây Từ Chiều', 'spell', 'continuous', [rep(P.atkTeam(400), 0.5, 'chỉ quái đã ở sân từ lượt trước')],
  { text: 'Rất yếu (−75%). Bỏ điều kiện "đã ở trên sân từ lượt trước"; +400 → +500 cho mọi quái Streamer.', p: [P.atkTeam(500)], note: 'Vẫn −38%: Phép Duy trì chỉ tăng ATK luôn rẻ trong bảng giá; giữ.' });
m('GS7', 'Pelu — Nhà Tiên Tri', 4, 1300, 1700, [rep(P.draw(1), 0.6 * 1.5 * GEM25, 'đoán sai thì bốc')]);
s('GS8', 'Chỉ Cần Không Bốc Vào Damwon', 'spell', 'quickplay', [P.x('đúng (~½): gửi mộ + bốc 2; sai: thêm lá đó lên tay → luôn ≥ +1 lá', 600)],
  { text: 'Không bao giờ lỗ (+33%): sai vẫn lấy lá, đúng thì bốc 2 — "bốc 2" có điều kiện trên Phép Nhanh, lại đào bài cho bộ Phong Ấn. Đúng: bốc **1** (thay vì 2); mỗi lượt 1 lá có tên này.', p: [P.x('đúng: gửi mộ + bốc 1; sai: thêm lá đó lên tay', 425)] });
s('GS9', 'Lót Chuột Pelu — Biết Chọn Ai Đây?', 'spell', 'equip', [rep(P.x('đối thủ chọn: +600 ATK / bạn bốc 1 → ≈ thắng 1 trận đấu', 300), 1.5)]);
m('GS10', 'Rap God', 4, 1800, 800, [rep(P.atkTurn(600), GEM25)]);
s('GS11', 'Thú Tượng Thạch Trái Cây', 'spell', 'quickplay', [P.x('ATK 1 quái đối thủ thành 0 + khoá đổi thế 1 lượt', 450)]);
s('GS12', 'Phân Chia Tiếng Cười', 'spell', 'normal', [P.x('mỗi bên hồi 800', 0), rep(P.draw(1), 0.5, 'chỉ khi có quái đang live')],
  { text: 'Rất yếu (−60%): hồi đối xứng không có lợi. Luôn bốc 1 lá (bỏ điều kiện đang live). Lưu ý: hồi LP cho đối thủ kích "Cà khịa đến cùng" của họ; hồi cho mình kích Mixi (Donate, Like Mạnh).', p: [P.draw(1)] });
s('GS13', 'Bản Năng Vô Dụng', 'trap', 'normal', [rep(P.x('vô hiệu hiệu ứng quái + quái đó thành quái Thường 2 lượt', 750), 0.9, 'cần quái Streamer')],
  { text: 'Vô hiệu hiệu ứng quái không chi phí (+23%); các bẫy cùng việc trong kho đều có chi phí (Skill issue trả 1000). Thêm chi phí trả 500 LP.', p: [rep(P.x('vô hiệu hiệu ứng quái + quái đó thành quái Thường 2 lượt', 750), 0.9), P.pay(500)] });
s('GS14', 'Nước Mắt MSI 2019', 'trap', 'normal', [rep(P.draw(2), 0.4, 'Streamer phá quái có ATK gốc cao hơn')], { note: 'Yếu (−42%), lá tình huống; giữ.' });
m('GS15', 'Để Tôi Kể Cho Các Ông Nghe', 3, 1200, 1200, [rep(P.search(1), 0.7 * 1.5 * GEM25)]);
s('GS16', 'Đã Lên Sóng!', 'spell', 'quickplay', [P.x('bật live 1 quái (tiết kiệm 1 lượt Triệu hồi Thường)', 400)]);
s('GS17', 'Tắt Stream Đi Ngủ', 'spell', 'normal', [rep(P.x('tắt live 1 quái để bốc 2', 600), 0.7, 'cần quái đang live'), P.x('lượt này không bật live được', -50)],
  { text: 'Gần như "bốc 2" với chi phí rẻ (tắt live rồi bật lại bằng GS16 lượt sau), đào bài cho bộ Phong Ấn. Mỗi lượt 1 lá có tên này.', note: '−26% với điều kiện cần quái đang live; ổn khi có giới hạn.' });
s('GS18', 'Văn Mẫu Streamer', 'spell', 'normal', [P.search(1)], { note: '−10%: lá tìm bài chuẩn của hệ (như "Kèo nhậu"). Chỉ tìm lá `streamer`, không đào được mảnh Phong Ấn hay lá giới hạn 1 bản; không cần chỉnh.' });
s('GS19', 'Sà Bì Chưởng', 'spell', 'continuous', [rep(P.heal(500), 2), P.recover(1), P.x('tag chéo', 100)],
  { note: '+7% riêng lẻ; trong bộ có Mixi thì mỗi lần hồi máu còn cho Donate/Like Mạnh (≈ +38%). Theo dõi khi ghép Mixi.' });
s('GS20', 'Refund Top 1 PGI 2018', 'spell', 'quickplay', [P.atkTurn(1000), P.pierce(), rep(P.draw(1), 0.4, 'có cả streamer lẫn mixi')],
  { text: '+47%: ba lợi trên một Phép Nhanh. Bỏ vế bốc 1.', p: [P.atkTurn(1000), P.pierce()] });
x('GS-E1', 'Bộ Ba Ao Làng', 'Fusion L8 (3 ng.liệu)', B.fusion([4, 4, 4], true), 2800, 2200, [rep(P.x('chọn 1: C4 / Donate / bật live', 250), 1.5), P.x('3 tag', 100)],
  { text: '**Không gọi được:** hệ không có phép Dung hợp, và "Điệu Nhảy Hợp Thể" (CP27) chỉ nhận 2 nguyên liệu. Đề xuất cho cả 5 quái "Collab" dùng **Dung hợp tiếp xúc**: gửi các nguyên liệu trên sân xuống mộ (như Lật Kèo Vương, VC-E3, PK-E2).', kind: 'Fusion L8 tiếp xúc', budget: B.fusion([4, 4, 4], true, true), note: 'Điểm thấp vì công thức 3 nguyên liệu đích danh; chỉ chơi được trong bộ trộn 3 hệ, giữ.' });
x('GS-E2', 'Thầy Ba Xin Pelu Đừng Phán Nữa', 'Fusion L7', B.fusion([4, 4], true), 2500, 2000, [rep(P.x('khoá hiệu ứng 1 loại lá của đối thủ tới hết lượt kế', 900), 1.5)],
  { text: 'Dùng mỗi lượt và kéo dài tới hết lượt kế của đối thủ → khoá liên tục 1 loại lá (tuyên bố "Bẫy" mỗi lượt là đối thủ không bao giờ dùng được Bẫy), nặng hơn GI6 (1 lá/loại/lượt) và N3 (tối đa 2 hiệu ứng quái). Theo gợi ý của phiên viết: chỉ **tới hết lượt này**.', p: [rep(P.x('khoá hiệu ứng 1 loại lá của đối thủ trong lượt của bạn', 600), 1.5)], note: 'Gọi được bằng CP27 (Susan 4 sao + Pelu 4 sao) hoặc Dung hợp tiếp xúc nếu áp đề xuất GS-E1. Điểm sau đề xuất thấp (−21%) phần lớn do ngân sách nguyên liệu đích danh.' });
x('GS-E3', 'Hai Anh Em Cơm Tấm', 'Fusion L6', B.fusion([4, 4], true), 2300, 2000, [rep(P.atkTurn(300), 2, 'mỗi lần hồi LP'), P.heal(1000), P.x('tag chéo', 100)], { note: 'Yếu trên giấy (−31%) vì nguyên liệu đích danh; giữ.' });
x('GS-E4', 'Collab Văn Mẫu', 'Fusion L8 (3 ng.liệu)', B.fusion([4, 4, 4]), 2800, 2000, [P.x('+200/Streamer khác tên trong mộ (~3)', 420), rep(P.x('bật live 1 quái', 300), 1.5)],
  { text: 'Không gọi được (3 nguyên liệu, không có phép Dung hợp) — xem GS-E1.', kind: 'Fusion L8 tiếp xúc', budget: B.fusion([4, 4, 4], false, true), note: 'Điểm thấp vì công thức 3 nguyên liệu; giữ chỉ số.' });
x('GS-E5', 'Rap God Fast Flow', 'Fusion L7', B.fusion([4, 4], true), 2600, 1600, [rep(P.x('đánh thêm 1 lần khi đã dùng 2 Phép Nhanh', 500), 0.3)],
  { text: 'Yếu (−36%). ATK 2600 → 2800, và điều kiện 2 → 1 Phép Nhanh.', atk: 2800, p: [rep(P.x('đánh thêm 1 lần khi đã dùng 1 Phép Nhanh', 500), 0.6)], note: 'Vẫn yếu trên giấy vì nguyên liệu đích danh.' });

sec('Mở rộng 14 — Hệ 500BRO (đợt 2: 5B23–5B29, 5B-E6)');
s('5B23', 'Tam Thái Tử', 'spell', 'normal', [P.token(3, 200), P.x('tag chéo', 50)],
  { text: '3 thân úp từ 1 lá (+30%): cộng 1 quái 500BRO là đủ 4 nguyên liệu úp cho "Tứ Đại Ác Nhân" (5B-E6) ngay lượt đó. Còn 2 Token.', p: [P.token(2, 200), P.x('tag chéo', 50)] });
m('5B24', '35 Tuổi Nhưng Các Thái Tử Không Cho Nghỉ Hưu', 4, 1500, 1500, [rep(P.x('xuống mộ thì tự úp lại', 450), 0.8)]);
m('5B25', 'IGL Bomman Call Team', 4, 1400, 1600, [rep(P.x('Lật: lật tới 2 quái 500BRO úp (chạy hiệu ứng Lật)', 800), FL5), P.x('chúng không tấn công lượt này', -50)],
  { note: '+12%: ổn nhờ "1 lần/lượt" và các quái được lật không tấn công. Mạnh nhất khi 2 quái úp là lá Lật đắt (Bomman Người Mìn); theo dõi cùng 5B27.' });
s('5B26', 'Phân Tích Demo', 'spell', 'quickplay', [P.x('xếp lại 3 lá đầu bộ đối thủ', 200), rep(BOM5(1), FL5, 'nếu có quái úp')], { note: 'Hơi yếu (−29%), lá tech; giữ.' });
s('5B27', 'Bác Sĩ TheAnh96 Bắt Bệnh', 'spell', 'quickplay', [P.x('xem 1 lá úp', 150), rep(BOM5(1), 0.4, 'nếu là Bẫy đối thủ'), rep(P.x('lật quái úp của mình (chạy hiệu ứng Lật)', 350), 0.5)]);
s('5B28', 'Buổi Học Tiếng Anh Loạn Lạc', 'spell', 'normal', [P.x('mỗi bên bỏ 1 bốc 1 (đối xứng)', 0), rep(P.draw(1), 0.5, 'có Token Thái Tử')],
  { text: 'Rất yếu (−60%). Bạn luôn bốc thêm 1 (bỏ điều kiện Token Thái Tử).', p: [P.draw(1)], note: 'Vẫn −20%; là lá đổi bài, giữ.' });
m('5B29', '0/11/1 Rồi Comeback', 3, 0, 1100, [rep(P.atkSelf(2500), 0.25, 'LP thấp hơn ≥3000'), rep(BOM5(1), 0.5 * FL5)],
  { text: 'Rất yếu (−45%): chỉ số KDA cố ý. Ngưỡng 3000 → 2000 LP.', p: [rep(P.atkSelf(2500), 0.4), rep(BOM5(1), 0.5 * FL5)], note: 'Vẫn −31%: lá meme; giữ.' });
x('5B-E6', 'Tứ Đại Ác Nhân', 'Fusion L8 (4 ng.liệu úp)', B.fusion([4, 4, 4, 4]), 2700, 2000, [P.x('4 lựa chọn, mỗi lựa chọn 1 lần/ván (2 C4, phá 1 lá có C4, +800, úp lại 1 quái)', 1450)],
  { note: 'Không quá mạnh: mỗi lựa chọn chỉ 1 lần/ván, tổng ~4 lần dùng cả trận. Điểm thấp (−43%) do ngân sách 4 nguyên liệu bị thổi lên. Đường gọi nhanh là "Tam Thái Tử" (3 Token úp) + 1 quái: đã đề xuất hạ Tam Thái Tử còn 2 Token. Thế trận 500BRO vs CKG sau 8 lá mới: vẫn ≈ 55% (thêm nguồn C4 và 1 lần phá, nhưng không chạm đường thắng hút LP bằng Phép của CKG); không phải hard counter.' });

// ═════════ expansion-32 (commit 111ff0e, phiên card-expansion): Hệ Minecraft (MN) — Nghi lễ "Cổng" + Ngày/Đêm + Token Khối; đề xuất chưa áp ═════════
// Lưu ý: kho đã có Hệ Minecraft & Roblox (expansion-27, mã MC…). Hai hệ dùng chung tag `minecraft`. Token Khối (0/0, tính 2 sao khi tế Nghi lễ MN) ≠ Token Khối Đất (MC, 0/800).
const TOK32 = (n = 1) => it(`${n} Token Khối (0/0, = 2 sao vật tế Nghi lễ)`, 250 * n);
sec('Mở rộng 32 — Hệ Minecraft (MN)');
m('MN1', 'Đấm Cây', 1, 300, 300, [TOK32(1)]);
s('MN2', 'Đêm Đầu Tiên', 'spell', 'normal', [rep(P.x('2 Token Khối + quái Minecraft không chết do chiến đấu 2 lượt', 900), 0.6, 'cần "Ban Đêm"')]);
s('MN3', 'Ban Ngày', 'spell', 'continuous', [P.x('undead cả hai bên −500 (hại cả undead của mình)', 0), P.x('nửa động cơ chu kỳ ngày/đêm', 150)],
  { text: 'Rất yếu (−77%) một mình: vế −500 đánh cả quái undead của chính bạn. Thêm "quái không phải undead của bạn +300 ATK" ("người chơi an toàn ban ngày"), đúng lối chơi đã mô tả.', p: [P.x('nửa động cơ chu kỳ ngày/đêm', 150), P.atkTeam(300)], note: 'Vẫn −40%: là cặp lá động cơ với "Ban Đêm"; chấm theo cặp (~1000 cho 2 lá) thì ổn.' });
s('MN4', 'Ban Đêm', 'spell', 'continuous', [rep(P.atkTeam(500), 0.6, 'undead, ~nửa thời gian vì tự đổi'), P.x('nửa động cơ chu kỳ ngày/đêm', 150)], { note: 'Yếu (−40%) một mình; là cặp động cơ với "Ban Ngày". Lưu ý: đổi ở End Phase của bạn nên "Ban Đêm" có hiệu lực xen kẽ mỗi 2 lượt của bạn.' });
m('MN5', 'Zombie Gõ Cửa', 3, 1300, 800, [rep(P.ssGY(1), 0.75, '1 lần/lượt, chỉ ban đêm')]);
m('MN6', 'Skeleton Bắn Như Aimbot', 4, 1700, 700, [rep(P.burn(400), 0.9, '1 lần/lượt, không dùng ban ngày')]);
m('MN7', 'Phantom Vì Không Chịu Ngủ', 4, 1800, 600, [rep(P.x('đánh thẳng ban đêm', 1000), 0.4)]);
s('MN8', 'Chết Vì Cát Rơi', 'trap', 'normal', [P.x('chặn + phá quái tấn công', 850), P.x('tế 1 Token Khối', -250)]);
s('MN9', 'Rơi Vào Lava Mất Hết Đồ', 'spell', 'quickplay', [P.x('phá 1 quái đang tấn công, không chi phí', 850), P.x('loại bỏ Phép Trang bị của nó', 50)],
  { text: 'Phép Nhanh phá quái tấn công không chi phí (+100%), mạnh hơn cả "Chết Vì Cát Rơi" (MN8) phải tế Token. Đổi đúng meme "mất hết đồ": nếu quái đó đang mang Phép Trang bị thì phá nó và loại bỏ các Phép đó; nếu không, nó −1000 ATK tới hết lượt.', p: [rep(P.x('phá + loại bỏ đồ', 900), 0.3, 'khi quái có Trang bị'), rep(P.atkTurn(1000), 0.7)] });
s('MN10', 'Giường Nổ Trong Nether', 'spell', 'normal', [P.x('phá mọi quái ATK ≤1500 hai bên (~1.5 của đối thủ, ~1 của bạn kể cả Token Khối 0/0)', 425), P.pay(1000)],
  { note: 'Không quá mạnh (−65%): khác "Chiến Tranh Meme" (PN17, phá MỌI quái, +80%) và "Búng Tay" (CP8, nửa số quái, +20%), lá này bỏ sót mọi quái >1500 và giết luôn Token Khối của chính hệ. Là lá khắc bộ gọi đông / token (Hội AE, Ngọt, Con Sen, Concert). Giữ 1 bản/bộ.' });
s('MN11', 'Cảm Biến Sculk', 'spell', 'ritual', [P.x('Nghi lễ', 400), P.x('Token Khối = 2 sao vật tế', 300)],
  { text: 'Token Khối tính 2 sao làm Nghi lễ gần như miễn phí: Warden 10 sao = 5 Token. Thống nhất với luật Like/Điểm (2 counter = 1 sao, **thay tối đa nửa số sao**): Token Khối chỉ được thay tối đa nửa số sao cần tế.', p: [P.x('Nghi lễ', 400), P.x('Token Khối = 2 sao, tối đa nửa số sao', 200)] });
s('MN12', 'Cổng Nether', 'spell', 'ritual', [P.x('Nghi lễ', 400), P.x('tế Token Khối trên sân đối thủ — không lá nào đặt Token Khối sang đó', 0), TOK32(1)],
  { text: '**Vế chết:** không lá MN/MC nào đặt Token Khối sang sân đối thủ. Đổi thành "tế được Token **bất kỳ** do bạn tạo ra đang ở sân đối thủ" (liên kết Hệ Ngọt: Token Kẹo); cùng giới hạn nửa số sao như MN11.', p: [P.x('Nghi lễ', 400), rep(P.x('tế Token của bạn ở sân đối thủ (Token Kẹo)', 300), 0.2), TOK32(1)], note: 'Hơi yếu (−7%) sau khi sửa; giữ.' });
x('MN13', 'Warden', 'Nghi lễ L10', B.ritual(10), 3500, 3000, [P.x('không bị chọn mục tiêu bởi hiệu ứng', 350), rep(P.atkTurn(300), 3, 'mỗi lần đối thủ kích hoạt')],
  { note: '+12% trên giấy. Rủi ro thật là giá gọi: 5 Token Khối là đủ 10 sao (xem đề xuất MN11 — Token chỉ thay tối đa nửa số sao). Không bị chọn mục tiêu nên chỉ gỡ bằng chiến đấu ≥3500 hoặc lá không chọn mục tiêu (Chiến Tranh Meme, Búng Tay, Cân Bằng Hoàn Hảo); chấp nhận cho boss 10 sao.' });
x('MN14', 'Ghast Khóc', 'Nghi lễ L7', B.ritual(7), 2500, 2000, [P.burn(800), rep(P.heal(300), 2)]);
s('MN15', 'Speedrun Any%', 'spell', 'quickplay', [rep(P.x('bốc 2 + 1 quái Minecraft đánh thẳng', 1200), 0.6, 'cần ≥3 lá Minecraft trong mộ')],
  { text: 'Phép Nhanh bốc 2 (+60%), đào bài cho bộ Phong Ấn. Bốc 1; mỗi lượt 1 lá có tên này.', p: [rep(P.x('bốc 1 + 1 quái Minecraft đánh thẳng', 800), 0.6)] });
s('MN16', '2b2t — Server Không Luật Lệ', 'spell', 'continuous', [P.x('mỗi Standby đối thủ mất 1 lá hoặc 500 LP (~3 lượt)', 900), P.x('bạn trả bằng Token Khối 0/0 (rẻ)', -300)],
  { note: '−8%. Trên giấy "đối xứng" nhưng lệch về phía MN: hệ trả mỗi lượt bằng 1 Token Khối 0/0, đối thủ trả bằng lá thật hoặc 500 LP; "Server Lâu Đời Nhất" (MN-E4) còn miễn nhiễm. Theo dõi; nếu khoá quá thì thêm "không được chọn Token".' });
s('MN17', 'Mạch Redstone', 'spell', 'continuous', [rep(P.destroy(1), 0.8, '3 counter, ~1 counter/lượt')],
  { note: 'Hơi yếu (−32%). Cần ghi rõ việc "Ban Ngày"/"Ban Đêm" tự đổi chỗ (đặt ngửa) có tính là "kích hoạt Phép Duy trì" không; nếu không thì lá gần như không có counter.' });
m('MN18', 'Alex', 4, 1600, 1000, [P.search(1)]);
m('MN19', 'Sniffer Đánh Hơi', 2, 600, 900, [P.search(1)], { note: '+15%, đúng ngưỡng. Tag `minecraft` chung nên tìm được cả lá MC (expansion-27); chấp nhận.' });
s('MN20', 'Lò Nung', 'spell', 'continuous', [rep(P.x('đổi 1 Khoáng lấy 1 Token Khối', 130), 3)], { note: 'Yếu (−40%), cần "Bàn Chế Tạo" của expansion-27 trên sân; lá nối hệ, giữ.' });
s('MN21', 'Chạy Về Nhặt Đồ Trong 5 Phút', 'spell', 'quickplay', [P.recover(1)], { note: 'Đã áp (95a8bf8): đổi tên, lấy 1 Phép Minecraft từ mộ. Hơi yếu (−22%) nhưng là Phép Nhanh; giữ. Nên chặn lá giới hạn 1 bản như "Rơi Não".' });
x('MN-E1', 'Ngôi Làng', 'Link-2', B.link(2), 1400, 0, [TOK32(2)]);
x('MN-E2', 'Raid Cướp Làng', 'Xyz R4', B.xyz(4), 2400, 1800, [rep(P.x('tháo 1: phá 1 Token + đối thủ mất 500', 400), 2)], { note: 'Nguyên liệu: chỉ có 2 quái undead 4 sao (MN6, MN7); gọi được nhưng hẹp.' });
x('MN-E3', 'Pháo Đài Nether', 'Link-3', B.link(3), 2300, 0, [rep(P.x('Nghi lễ được chỉ tới +500 ATK, miễn phá bởi hiệu ứng', 750), 0.5)], { text: 'Yếu (−19%). ATK 2300 → 2600.', atk: 2600 });
x('MN-E4', 'Server Lâu Đời Nhất', 'Link-4', B.link(4), 2800, 0, [P.x('miễn Phép Duy trì', 150), rep(P.x('tế 1 Token Khối: phá 1 lá đối thủ', 300), 1.5)], { text: 'Yếu (−23%) cho Link-4. ATK 2800 → 3000.', atk: 3000, note: 'Vẫn −18%.' });
x('MN-E5', 'Speedrunner', 'Xyz R4', B.xyz(4), 2500, 1500, [rep(P.x('tháo 1: đánh thẳng', 600), 1.5), P.x('+1000 khi đối thủ ≤2000 LP (kết liễu)', 300)],
  { note: '+5%. Cùng khuôn "Chiến Thắng Bữa Tối Gà" (CKG-E5, đã sửa thành đánh thẳng 1 lần/lượt, quái khác không tấn công) — nên áp cùng giới hạn cho nhất quán. Trùng meme speedrun với MN15 trong cùng hệ (dedup).' });

// ═════════ expansion-31: Hệ CS — Link + counter Tiền (tối đa 10), nhịp eco / full buy — đề xuất chưa áp ═════════
// Tiền rẻ hơn Donate/Nhịp: có trần 10 nhưng nguồn dồi dào (Dust 2 1–2/lượt, Eco Round 3, Đội Hình 5 Người 2).
const TIEN31 = (n = 1) => it(`${n} Tiền`, 100 * n);
sec('Mở rộng 31 — Hệ CS');
m('CS1', 'Rank Bạc Đoàn Kết', 2, 500, 500, [P.ssHand()], { note: '−15%: đúng ngưỡng; giữ.' });
m('CS2', 'Thằng Bạn Cầm P90 Chạy Thẳng', 3, 1400, 300, [rep(P.x('đánh 2 lần (lần 2 −500)', 500), 0.7)]);
m('CS3', 'Tactical Crouch', 4, 1200, 1900, [rep(P.x('về thủ, +500 DEF 2 lượt', 100), 1.5)]);
m('CS4', 'Một Phát Deagle', 4, 1600, 1000, [P.x('phá quái thủ yếu hơn ngay đầu Damage Step (né hiệu ứng Lật)', 200)]);
m('CS5', 'Ok Let\'s Go', 4, 1500, 1200, [rep(P.atkTurn(300), 2)]);
m('CS6', 'Bot Đứng Im Ở Spawn', 1, 0, 0, [rep(P.x('bỏ 2 Tiền: tự hồi sinh từ mộ', 250), 1.5), P.x('nguyên liệu duy nhất của Spinbot (CS-E5)', 100)],
  { text: 'Không giới hạn lượt: hồi sinh → làm nguyên liệu Link → vào mộ → hồi sinh lại, là nguyên liệu Link vô hạn chỉ tốn Tiền. Thêm **1 lần/lượt**.', note: 'Vẫn −32%: lá 1 sao làm nguyên liệu; giữ.' });
m('CS7', 'Smurf Ở Rank Bạc', 4, 1900, 600, [rep(P.atkTurn(1000), 0.5)]);
m('CS8', 'Đi Bộ Bằng Shift', 3, 800, 1800, [P.x('thế thủ: không bị chọn tấn công khi có quái khác', 300)]);
m('CS9', 'kennyS No-Scope', 7, 2600, 1500, [P.x('bỏ 5 Tiền thay 2 vật tế', 500), rep(P.x('phá 1 quái yếu hơn (lượt đó không đánh)', 450), 1.5)],
  { text: 'Quái 7 sao từ tay bằng 5 Tiền (≈2–3 lượt tích, hoặc Eco Round + Dust 2) rồi phá quái mỗi lượt (+20%). ATK 2600 → 2400 (vế phá chỉ nhắm quái yếu hơn nên cũng nhẹ đi).', atk: 2400, note: 'Giữ chi phí 5 Tiền.' });
m('CS10', 'Global Elite', 5, 2200, 1800, [rep(P.x('triệu hồi thường không tế khi có ≥4 Tiền (không tốn Tiền)', 500), 0.5)]);
s('CS11', 'Dust 2', 'spell', 'field', [rep(TIEN31(1), 4.2, '1–2 Tiền mỗi Standby × 3 lượt'), P.atkTeam(100)],
  { text: 'Yếu (−23%) cho Phép Sân trụ của hệ. Quái CS +100 → +200 ATK.', p: [rep(TIEN31(1), 4.2), P.atkTeam(200)] });
s('CS12', 'Eco Round', 'spell', 'normal', [TIEN31(3), P.x('lượt này không tấn công', -150)],
  { text: 'Rất yếu (−70%): đổi 1 lá + 1 lượt tấn công lấy 3 Tiền. Thêm: "rồi bốc 1 lá".', p: [TIEN31(3), P.x('lượt này không tấn công', -150), P.draw(1)] });
s('CS13', 'Full Buy', 'spell', 'normal', [TIEN31(-4), P.search(2)]);
s('CS14', 'Skin Dao Giá Bằng Một Căn Nhà', 'spell', 'equip', [P.atkSelf(500), rep(P.atkSelf(500), 0.2, 'thêm +500 nếu là Tổng Tài'), P.x('≥5 Tiền: miễn phá bởi hiệu ứng đối thủ', 100), P.x('tag chéo', 50)]);
s('CS15', 'Mở Case: Knife Pls', 'spell', 'normal', [TIEN31(-2), rep(P.search(1), 0.3, 'lật trúng Phép Trang bị'), P.mill(0.3)],
  { text: 'Âm giá trị (−104%): trả 2 Tiền + 1 lá để 30% lấy được 1 Phép Trang bị. Bỏ chi phí; lật 3 lá, thêm 1 Phép Trang bị CS trong đó lên tay, còn lại xuống đáy bộ (kiểu "Trúng Tủ").', p: [rep(P.search(1), 0.7)], note: 'Vẫn −37%: lá meme mở hòm; giữ.' });
s('CS16', 'Headshot!', 'spell', 'quickplay', [TIEN31(-3), P.destroy(1)], { text: 'Yếu (−44%). Chi phí 3 → 2 Tiền.', p: [TIEN31(-2), P.destroy(1)], note: 'Vẫn −22%: Phép Nhanh phá quái chỉ trong chiến đấu; giữ.' });
s('CS17', 'Fire In The Hole!', 'spell', 'quickplay', [TIEN31(-2), P.burn(800)],
  { note: '−38% riêng lẻ, nhưng là nguồn đốt lặp: 10 Tiền = 5 lần × 800 nếu đủ lá. Không buff; theo dõi khi ghép Cà Khịa / "Nói ít hiểu nhiều".' });
s('CS18', 'Ninja Defuse', 'trap', 'normal', [rep(P.x('vô hiệu + gỡ hết C4 của 500BRO', 700), 0.3, 'chỉ khi gặp 500BRO'), rep(P.negAttack(), 0.7, 'không có C4: chặn 1 đòn đánh thẳng')], { note: 'Lá tech khắc 500BRO (−24%); không tên trùng 500BRO (Giữ Site, Mìn Úp Đường, IGL…), giữ.' });
s('CS19', 'VAC Ban', 'trap', 'counter', [rep(P.x('vô hiệu + loại bỏ hiệu ứng thứ 3 trong lượt', 800), 0.5)],
  { note: '−20%: khắc hệ combo dài (Đấu Đồ, Vocaloid, Hội AE) là đúng thiết kế; bẫy dùng 1 lần, không cần siết. Gần khuôn "Bruh" (Q8, lá thứ 3) nhưng khác kết quả.' });
s('CS20', 'Fnatic Manager Here, Please Delete This', 'spell', 'quickplay', [P.x('quái CS mạnh hơn né tấn công + né hiệu ứng tới hết lượt kế', 500)]);
x('CS-E1', 'Đội Hình 5 Người', 'Link-2', B.link(2), 1500, 0, [TIEN31(2)], { text: 'Yếu (−23%). ATK 1500 → 1800.', atk: 1800 });
x('CS-E2', 'Counter-Terrorists Win', 'Link-3', B.link(3), 2300, 0, [P.x('quái CS được chỉ tới không chết do chiến đấu', 300), rep(P.burn(800), 1, 'đối thủ không gây được sát thương chiến đấu lượt đó')]);
x('CS-E3', 'Terrorists Win', 'Link-3', B.link(3), 2400, 0, [P.x('đánh trúng: đổi hết Tiền thành +200/Tiền (~5 Tiền → +1000)', 100)],
  { note: '−24% trên giấy. Với 10 Tiền là +2000 sát thương một đòn (lá phiên kia lo): đó là đòn kết liễu của hệ và tiêu sạch Tiền tích ~5 lượt, nên giữ; nếu mô phỏng thấy thắng quá nhanh thì đặt trần +1200.' });
x('CS-E4', 's1mple — GOAT', 'Link-4', B.link(4), 3000, 0, [rep(P.x('bỏ 3 Tiền: phá 1 lá', 250), 1.5), rep(P.atkSelf(1000), 0.3, 'chỉ khi là quái duy nhất')],
  { text: 'Yếu (−19%) cho Link-4 trùm hệ. Phá 1 lá chỉ tốn 2 Tiền.', p: [rep(P.x('bỏ 2 Tiền: phá 1 lá', 350), 1.5), rep(P.atkSelf(1000), 0.3)] });
x('CS-E5', 'Spinbot 360 Độ', 'Link-1', B.link(1), 800, 0, [rep(P.discardOpp(1), 0.6, 'khi bị phá')], { note: 'Ổn (−3%) khi "Bot Đứng Im" có 1 lần/lượt (đề xuất ở CS6); nếu không, vòng Bot → Spinbot lặp được mỗi lượt.' });

// ═════════ expansion-23 (phiên meme Trung Quốc): Hệ Hallyu — Xyz thăng hạng "Comeback!" 4 → 5 → 6 → 7; đề xuất chưa áp ═════════
const MAT23 = it('1 nguyên liệu Xyz', 300); // 1 nguyên liệu ≈ 1 lần dùng hiệu ứng tháo
sec('Mở rộng 23 — Hệ Hallyu');
m('HL1', 'Thực Tập Sinh 7 Năm Chưa Được Debut', 4, 1200, 1000, [P.ssHand()], { text: 'Hơi yếu (−18%): lá mở hệ chỉ 1200/1000. Lên 1400/1000.', atk: 1400 });
m('HL2', 'Visual Của Nhóm', 4, 1800, 800, [P.x('quái Hallyu khác không bị chọn tấn công (thế công)', 300)]);
m('HL3', 'Maknae On Top', 4, 1500, 1200, [rep(P.recover(1), 0.7, 'khi bị tháo làm chi phí: về tay')], { note: 'Bản dedup (94–96). −6%, ổn.' });
m('HL4', 'Main Vocal Lên Nốt Cao', 4, 1600, 1000, [rep(P.x('tháo 1 nguyên liệu: đốt 500', 150), 1.5)]);
m('HL5', 'Main Dancer Nhảy Không Lệch Nhịp', 4, 1700, 700, [rep(P.battleInd1(), 0.6, 'khi làm nguyên liệu Xyz Hallyu')]);
m('HL6', 'Bias Wrecker', 4, 1600, 1400, [P.ssDeck(), P.x('trả 1 quái của mình về tay', -100)], { note: 'Bản dedup (94–96). +12%, ổn.' });
m('HL7', 'Oppa, Saranghae ♡', 3, 1300, 900, [P.x('tính là 4 sao cho Xyz Hallyu', 200), P.x('1 quái đối thủ không tấn công lượt này', 250)], { note: '+16%: đúng ngưỡng; cùng khuôn "tính là n sao" (GI17, CKG11 bản sửa), giữ.' });
m('HL8', 'Fan Cứng Cầm Que Cổ Vũ', 2, 400, 400, [P.x('hy sinh thay Xyz Hallyu (từ tay hoặc sân)', 400)], { note: 'Hơi yếu (−23%); lá bảo vệ 2 sao, giữ.' });
m('HL9', 'Nam Phụ Tốt Bụng Luôn Thua', 4, 1700, 1500, [rep(P.draw(1), 0.6), P.x('tag chéo', 100)]);
m('HL10', 'Con Trai Chủ Tịch Giả Làm Nhân Viên Mới', 6, 2300, 1800, [P.x('tế bằng 1 quái Xyz', 100), P.search(1), P.x('tag chéo', 100)]);
s('HL11', 'Lightstick', 'spell', 'equip', [P.atkSelf(500), P.x('Xyz miễn Bẫy chọn mục tiêu', 150)]);
s('HL12', 'Comeback!', 'spell', 'quickplay', [P.x('thăng hạng Xyz +1, giữ nguyên liệu (= nâng 1 quái miễn phí)', 800)],
  { text: 'Thăng hạng ở tốc độ Phép Nhanh, cả trong lượt đối thủ, không tốn gì (+78%). Đổi thành **Phép Thường**; quái Xyz mới không tấn công ở lượt được thăng hạng.', kind: 'Phép normal', budget: SPELL_TRAP.spell.normal,
    note: 'Vẫn +30%: lá trụ của hệ, và là đường duy nhất lên hạng 6–7 (đã có "1 lá/lượt" nên Daesang cần 3 lượt).', p: [P.x('thăng hạng Xyz +1, giữ nguyên liệu', 800), P.x('quái mới không tấn công lượt đó', -150)] });
s('HL13', 'Showcase Debut', 'spell', 'normal', [P.x('Xyz hạng 4 thẳng từ 2 quái trên tay', 600)], { note: '+20%: vẫn tốn 2 lá trên tay, có "1 lá/lượt"; theo dõi vì mở Xyz không cần quái trên sân.' });
s('HL14', 'Đăng Fancam Dưới Mọi Bài Viết', 'spell', 'continuous', [rep(MAT23, 2.4, '1 lần/lượt, khi đối thủ dùng Phép')]);
s('HL15', 'Fan Cứng Đi Vote Đến 3 Giờ Sáng', 'spell', 'normal', [rep(MAT23, 2)], { note: '+20%: 2 nguyên liệu = 2 lần dùng hiệu ứng tháo (tìm bài, phá Phép/Bẫy); chấp nhận.' });
s('HL16', 'Oppa Gangnam Style', 'spell', 'normal', [rep(P.atkTurn(300), 3), rep(P.x('1 Xyz đánh mỗi quái đối thủ 1 lần', 600), 0.6)],
  { text: '+26%. +300 ATK chỉ cho quái Xyz được chọn, không cho cả hệ.', p: [P.atkTurn(300), rep(P.x('1 Xyz đánh mỗi quái đối thủ 1 lần', 600), 0.6)] });
s('HL17', 'Xe Tải Từ Đâu Lao Ra', 'trap', 'normal', [rep(P.destroy(1), 0.7, 'quái ≥2000 vừa triệu hồi đặc biệt'), rep(P.x('mỗi bên bốc 1 (bù nhau)', 0), 0.7)], { note: 'Đã áp: "phá quái đó, rồi mỗi người chơi bốc 1 lá" (khác Phong Sát #19). −30%, bẫy hẹp, chấp nhận.' });
s('HL18', 'Mất Trí Nhớ Tập Cuối', 'trap', 'normal', [rep(P.x('tháo hết nguyên liệu 1 Xyz đối thủ (~2)', 600), 0.6)], { note: 'Lá tech chống Xyz (−35%); giữ.' });
s('HL19', 'Ăn Mì Gói Rồi Hãy Về? 라면 먹고 갈래?', 'spell', 'normal', [P.x('cho xem 1 quái', -50), rep(P.draw(2), 0.4, 'đối thủ chọn không tấn công')],
  { text: 'Bản dedup (94–96) rất yếu (−46%): đối thủ tự chọn có cho bạn bốc hay không. Thêm: nếu họ có tấn công thì bạn bốc 1.', p: [P.x('cho xem 1 quái', -50), rep(P.draw(2), 0.4), rep(P.draw(1), 0.6)] });
s('HL20', 'Nắm Cổ Tay Kéo Đi', 'trap', 'normal', [P.x('chuyển mục tiêu tấn công sang quái thủ', 300)],
  { text: 'Yếu (−45%). Thêm: quái tấn công −500 ATK tới hết Damage Step.', p: [P.x('chuyển mục tiêu tấn công sang quái thủ', 300), P.x('quái tấn công −500', 150)] });
x('HL-E1', 'Nhóm Tân Binh Debut', 'Xyz R4', B.xyz(4), 2200, 1800, [rep(P.search(1), 2)]);
x('HL-E2', 'Lên Top 1 Show Âm Nhạc', 'Xyz R5', B.xyz(5), 2500, 2000, [rep(P.x('phá 1 Phép/Bẫy', 500), 2)],
  { note: 'Nguyên liệu ghi "2 quái 5 sao" không giới hạn hệ: hệ khác (Lật Kèo có Uno Reverse, Gậy ông…) cũng gọi được, ngang "Bị lừa rồi" (R5). Hệ Hallyu không có quái 5 sao nên chỉ lên được bằng Comeback!. Chấp nhận; nếu muốn giữ riêng cho Hallyu thì ghi "chỉ triệu hồi bằng Comeback!" như Daesang.' });
x('HL-E3', 'All-Kill Bảng Xếp Hạng', 'Xyz R6', B.xyz(6), 2800, 2200, [rep(P.x('mọi quái đối thủ −500 tới hết lượt', 300), 1.5), rep(P.untargetable(), 0.5, 'khi có ≥4 nguyên liệu')],
  { note: 'Thấp trên giấy (−22%) vì ngân sách hạng 6 tính theo 2 quái 6 sao; thực tế lên bằng Comeback! mang theo nguyên liệu cũ (thường 3–4). Giữ. "2 quái 6 sao" cũng không giới hạn hệ.' });
x('HL-E4', 'Daesang — Đại Thưởng', 'Xyz R7', B.xyz(7), 3200, 2500, [P.x('tháo 2: phá tối đa 2 lá', 1100)], { note: '−14%: ổn. Cần 3 lượt Comeback! liền (1 lá/lượt) và giữ được Xyz sống qua 3 lượt; phá 2 lá tốn 2 nguyên liệu.' });
x('HL-E5', 'Lời Nguyền Năm Thứ 7', 'Xyz R4', B.xyz(4), 2000, 2000, [rep(P.x('vào mộ: hồi sinh tối đa 2 quái Hallyu 4 sao', 900), 0.8)]);

sec('Mở rộng 12 — Hệ Đấu Đồ (đợt 2: DD21–DD28)');
m('DD21', 'Người Làm Công 打工人', 4, 1500, 1300, [P.pend(), rep(P.draw(1), 0.75, 'Scale: không tấn công thì bốc'), rep(P.heal(500), 1.5)],
  { text: '**Máy đào cho bộ Phong Ấn:** bộ Phong Ấn không bao giờ tấn công, nên Scale bốc 1 lá mỗi lượt miễn phí (+14%, nhưng lỗi combo). Scale: bốc 1 **rồi bỏ 1**.', p: [P.pend(), rep(P.x('Scale: bốc 1 bỏ 1 khi không tấn công', 150), 0.75), rep(P.heal(500), 1.5)] });
m('DD22', 'Văn Học Versailles 凡尔赛文学', 4, 1200, 1600, [P.pend(), rep(P.draw(1), 0.6, 'Scale: cho xem quái 7+ sao'), rep(P.atkSelf(800), 0.4, 'tay ≥4 lá')]);
m('DD23', 'Buông Xuôi 摆烂', 3, 600, 600, [P.pend(), rep(P.effInd(), 0.4, 'Scale: khi đang thua, quái thủ'), P.x('bị phá: mỗi người bỏ 1 lá', 0)], { text: 'Yếu (−34%). 600/600 → 800/800.', atk: 800, def: 800, note: 'Vẫn −18%: lá Scale 1 phòng thủ khi đang thua; giữ.' });
m('DD24', 'Sát Thủ Kem Que 雪糕刺客', 4, 1700, 500, [P.pend(), rep(P.burn(300), 0.75, 'Scale: khi đối thủ hồi LP'), rep(P.burn(1000), 0.5, 'chết trong chiến đấu')]);
s('DD25', 'Tuyệt Tuyệt Tử 绝绝子', 'spell', 'quickplay', [P.atkTurn(800), rep(P.battleInd1(), 0.5, 'nếu là rep cuối')], { note: 'Hơi yếu (−19%); Phép Nhanh rẻ, giữ.' });
s('DD26', 'Phá Phòng Rồi 破防了', 'trap', 'normal', [P.x('DEF quái thủ đối thủ về 0 + đổi sang thế công', 400)], { note: 'Lá tech (−27%); giữ.' });
s('DD27', 'Lùi! Lùi! Lùi! 退！退！退！', 'trap', 'normal', [rep(P.x('trả quái thứ 2+ vừa triệu hồi đặc biệt (quái Extra = xoá)', 550), 0.7)], { note: 'Lá tech chống gọi đông (−30%), cùng vai "Đừng tưởng bở" (LK-20); giữ.' });
s('DD28', 'Chết Xã Hội 社死', 'spell', 'normal', [P.reveal(), P.x('cấm 1 tên Phép/Bẫy trên tay đối thủ tới hết lượt kế', 300)], { note: 'Gần PN3 "Tam Giác Biết Tuốt" (đã ghi trong file); −10%, ổn.' });

// ═════════ expansion-24 (commit 7aed415/aca7cf7/7ce7237, phiên JoJo): Hệ Naruto — đề xuất chưa áp ═════════
const AN24 = (n = 1) => it(`${n} Ấn`, 150 * n); // 2 Ấn = +1000/phá trong chiến đấu, 3 Ấn = Dung hợp Quick, 4 Ấn = trả mọi Phép/Bẫy
sec('Mở rộng 24 — Hệ Naruto');
m('NR1', 'Dattebayo!', 4, 1600, 1200, [AN24(2), P.x('tag jinchuriki', 50)]);
m('NR2', 'Kakashi Đọc Sách', 4, 1400, 1600, [rep(P.untargetable(), 0.5, 'chỉ khi thế thủ'), rep(AN24(1), 1.5)]);
m('NR3', 'Rock Lee Tháo Tạ', 4, 1300, 1000, [rep(P.x('trả 1000: +1500 ATK + đánh quái 2 lần', 800), 1.5), P.x('khoá thế thủ lượt sau', -100)],
  { text: 'Quái 4 sao mỗi lượt lên 2800 và đánh 2 quái (+16%). Theo gợi ý của phiên: chi phí 1000 → 1500 LP.', p: [rep(P.x('trả 1500: +1500 ATK + đánh quái 2 lần', 575), 1.5), P.x('khoá thế thủ lượt sau', -100)] });
m('NR4', 'Gaara Của Làng Cát', 4, 1000, 2000, [P.battleInd1(), P.x('+300 DEF khi trả Ấn', 100), P.x('tag jinchuriki', 50)]);
s('NR5', 'Forgive Me Sasuke, Maybe Some Other Time', 'trap', 'normal', [P.negAttack(), P.draw(1)],
  { text: 'Chặn đòn + bốc 1 vô điều kiện (+27%). Chỉ bốc nếu bạn điều khiển quái `naruto`.', p: [P.negAttack(), rep(P.draw(1), 0.7)] });
m('NR6', 'Wake Up To Reality', 8, 2600, 2200, [P.x('quái đối thủ mất hiệu ứng 1 lượt', 500)]);
s('NR7', 'Shinra Tensei', 'spell', 'quickplay', [AN24(-4), P.x('trả mọi Phép/Bẫy đối thủ về tay (~2.5), cả trong lượt đối thủ', 1125)],
  { text: 'Quét sạch Phép/Bẫy ở tốc độ Quick, dùng được giữa chuỗi trong lượt đối thủ (+17%). Chỉ dùng trong lượt của bạn (giữ "trả mọi Phép/Bẫy"; bỏ đường né bẫy giữa chuỗi).', p: [AN24(-4), P.x('trả mọi Phép/Bẫy đối thủ về tay, chỉ lượt bạn', 1000)] });
m('NR8', 'SHANNARO!', 4, 1500, 1100, [rep(P.x('bỏ 1 Ấn: phá 1 quái thế thủ', 180), 1.5), rep(P.heal(500), 0.6)]);
m('NR9', 'SASUKEEE!', 4, 1700, 900, [P.search(1), rep(P.atkSelf(800), 0.6)],
  { text: 'Cặp tìm nhau + +800 khi đủ cặp (+17%). ATK 1700 → 1500; vế tìm 1 lần/lượt theo tên.', atk: 1500 });
m('NR10', 'NARUTOOO!', 4, 1700, 900, [P.search(1), rep(P.atkSelf(800), 0.6), P.x('tag jinchuriki', 50)],
  { text: 'Như SASUKEEE! (+19%). ATK 1700 → 1500; vế tìm 1 lần/lượt theo tên.', atk: 1500 });
s('NR11', 'Kết Ấn', 'spell', 'normal', [AN24(3)]);
s('NR12', 'Rasengan', 'spell', 'quickplay', [AN24(-2), P.atkTurn(1000), rep(P.destroy(1), 0.8, 'quái chiến đấu cùng nó')]);
s('NR13', 'Chidori', 'spell', 'quickplay', [AN24(-2), P.pierce(), P.x('khoá Bẫy khi nó tấn công', 300)],
  { text: 'Rất yếu (−56%): 2 Ấn cho xuyên giáp + khoá Bẫy 1 lượt. Chi phí 2 → 1 Ấn.', p: [AN24(-1), P.pierce(), P.x('khoá Bẫy khi nó tấn công', 300)] });
s('NR14', 'Thuật Thế Thân (Khúc Gỗ)', 'spell', 'quickplay', [AN24(-1), P.x('thay việc bị phá bằng Token Khúc Gỗ', 400)],
  { text: 'Rất yếu (−44%). Bỏ chi phí Ấn.', p: [P.x('thay việc bị phá bằng Token Khúc Gỗ', 400)] });
s('NR15', 'Ta Sẽ Trở Thành Hokage!', 'spell', 'continuous', [rep(AN24(1), 3), rep(P.atkTeam(500), 0.3, 'khi ≥7 Ấn')]);
m('NR16', 'Killer B: Ya Fool!', 4, 1500, 1300, [rep(AN24(2), 0.9), P.x('tag jinchuriki', 50)]);
s('NR17', 'Giải Phóng Vĩ Thú', 'spell', 'quickplay', [AN24(-3), P.x('Dung hợp ở tốc độ Quick', 600)], { note: 'Thấp trên giấy (−67%): giá trị chính nằm ở ngân sách quái Vĩ Thú. Lá trụ; giữ.' });
m('NR18', 'Tiên Nhân Cóc Jiraiya Giá Lâm!', 4, 1500, 1300, [P.search(1)]);
s('NR19', 'Sadness and Sorrow', 'spell', 'continuous', [rep(P.x('quái naruto bị phá: +1 Ấn và bốc 1', 550), 1.8, '1 lần/lượt')],
  { text: 'Mỗi lần quái naruto bị phá là bốc 1 + 1 Ấn (+52%). Bỏ vế đặt Ấn, chỉ bốc 1.', p: [rep(P.draw(1), 1.8)] });
s('NR20', 'Tsukuyomi Vô Hạn', 'trap', 'continuous', [rep(P.x('khoá tấn công của đối thủ khi ≥5 Ấn', 500), 1.5), rep(AN24(-1), 1.5, 'duy trì mỗi End Phase')],
  { text: 'Trên giấy −19%, nhưng NR15 sinh 1 Ấn mỗi End Phase bù đúng phí duy trì → khoá tấn công vĩnh viễn. Theo gợi ý của phiên: duy trì bỏ **2** Ấn mỗi End Phase.', note: 'Điểm thấp có chủ đích: lá khoá phải tự hết hạn.', p: [rep(P.x('khoá tấn công của đối thủ khi ≥5 Ấn', 500), 1.2), rep(AN24(-2), 1.2)] });
s('NR21', 'Naruto Run Đúng Chuẩn', 'spell', 'quickplay', [rep(P.search(1), 0.5, 'chỉ lấy CP25, lá yếu'), rep(AN24(1), 0.7)], { note: 'Lá nối (−27%); giữ.' });
s('NR22', 'Talk no Jutsu: Địch Thành Bạn', 'spell', 'normal', [AN24(-3), P.x('chiếm quái thế thủ ~2 lượt', 800), rep(P.x('chiếm hẳn nếu CP26 ở mộ', 600), 0.3)],
  { text: 'Quái chiếm được tế hoặc làm nguyên liệu được = xoá vĩnh viễn (lỗi "Trà xanh" v1, đã sửa ở Hợp Đồng Hôn Nhân, ACN4). Quái bị chiếm không bị tế, không làm nguyên liệu; bỏ vế chiếm hẳn (theo gợi ý phiên); bù lại chi phí 3 → 2 Ấn.', p: [AN24(-2), P.x('chiếm quái thế thủ ~2 lượt (không tế, không làm nguyên liệu)', 800)] });
x('NR-E1', 'Cửu Vĩ Kurama', 'Fusion L8', B.fusion([4, 4], true), 3000, 2500, [AN24(3), rep(P.x('bỏ 2 Ấn: phá 1 lá', 250), 1.5)], { note: '−9%: phá 1 lá mỗi lượt nhưng mỗi lần tốn 2 Ấn, nên tự giới hạn. Giữ; không cần "chỉ phá quái".' });
x('NR-E2', 'Nhất Vĩ Shukaku', 'Fusion L7', B.fusion([4, 4], true), 2200, 3000, [P.x('quái naruto khác không chết do chiến đấu', 600)], { text: 'Yếu (−23%). ATK 2200 → 2500.', atk: 2500 });
x('NR-E3', 'Bát Vĩ Gyūki', 'Fusion L8', B.fusion([4, 4], true), 2800, 2400, [P.x('đánh 2 lần', 1000), rep(AN24(1), 1.5)]);
x('NR-E4', 'Susanoo', 'Fusion L8', B.fusion([4, 4], true), 2900, 2600, [P.x('miễn phá bởi hiệu ứng đối thủ', 400), rep(P.x('bỏ 2 Ấn: 1 quái −1500 ATK', 150), 1.5)]);
x('NR-E5', 'Thập Vĩ', 'Fusion L12 (3 ng.liệu)', B.fusion([8, 8, 7], true), 4000, 4000, [P.x('phá mọi lá khác trên sân', 3000)],
  { note: 'Thấp trên giấy (−29%) vì ngân sách 3 Vĩ Thú bị thổi lên; gần như không gọi nổi (cần 3 quái Vĩ Thú trên sân + 3 Ấn). Đồng ý gợi ý của phiên "mỗi trận 1 lần" cho vế quét sân (không đổi điểm), vì quét sạch cả hai bên là kết trận.' });

sec('Mở rộng 13 — Hệ JoJo (đợt 2: JJ24–JJ31, JJ-E6)');
m('JJ24', 'My Name Is Yoshikage Kira', 4, 1400, 1400, [rep(P.draw(1), 1, 'lượt trước không tấn công'), P.x('Killer Queen đặt Bom lên 2 lá', 100)]);
s('JJ25', 'Kars Đã Ngừng Suy Nghĩ', 'trap', 'normal', [rep(P.x('loại bỏ úp quái mạnh nhất đối thủ', 650), 0.6, 'chỉ khi đang thua LP')], { note: 'Hơi yếu (−29%), chấp nhận: loại bỏ úp quái mạnh nhất là hiệu ứng nặng, điều kiện thua LP giữ nó khỏi thành lá phá bài thường.' });
s('JJ26', 'Ta Vừa Trải Qua Chuyện Gì… Không Thể Giải Thích Nổi', 'trap', 'counter', [rep(P.x('vô hiệu + phá lá khoá phase/khoá kích hoạt', 800), 0.4)], { note: 'Lá tech (−36%) chống khoá (ZA WARUDO, Tsukuyomi, Ferrari Clown Pitwall, Hợp Đồng Của Morax…); giữ.' });
m('JJ27', 'Dojyaaa~n', 5, 1800, 1600, [P.atkSelf(400), rep(P.x('thay việc bị phá: gọi người dùng cùng tên từ bộ', 600), 0.9)]);
s('JJ28', 'Đếm Số Nguyên Tố Để Bình Tĩnh', 'spell', 'quickplay', [GO(2), rep(P.draw(1), 0.6, 'nếu đúng 2, 3 hoặc 5 ゴ')], { note: '+20%; chấp nhận vì ゴ tối đa 5 nên điều kiện dễ trượt khi đã có 4 ゴ. Theo dõi.' });
m('JJ29', 'Ichiban Yori No.2', 4, 1600, 1000, [rep(P.x('+700 ATK + né mục tiêu', 790), 0.6)]);
s('JJ30', 'Đây Là Mùi Vị Của Kẻ Nói Dối', 'trap', 'normal', [P.x('xem mọi lá úp', 150), rep(P.destroy(1), 0.6, 'nếu có Bẫy'), rep(P.x('đối thủ bốc 1', -400), 0.3)], { note: 'Hơi yếu (−35%); giữ.' });
m('JJ31', 'Mày Vừa Nói Gì Về Tóc Tao?', 4, 1500, 1300, [rep(P.atkSelf(1000), 0.35, 'bị nhắm: +1000 hai lượt'), P.x('buộc tấn công', -50)]);
x('JJ-E6', 'Made in Heaven', 'Link-4', B.link(4), 2800, 0, [P.x('1 lần/trận: bốc 2 + 2 ゴ', 1100), P.x('chỉ đánh khi có người dùng được chỉ tới', -100)],
  { note: '−14%: bốc 2 + 2 ゴ chỉ 1 lần/trận, không cần hạ còn bốc 1. Đẩy nhanh JJ20 Pillar Men/JJ14 ở mức chấp nhận được.' });

// ═════════ expansion-30 (commit b5d914c, phiên card-expansion-2): Hệ League of Legends — đề xuất chưa áp ═════════
const TL30 = (n = 1, each = 250) => it(`${n} Token Lính`, each * n); // L1 300/300, vật tế + nguyên liệu; 200 nếu chỉ tế được cho quái LoL
const VANG30 = (n = 1) => it(`${n} Vàng`, 150 * n); // ≈ Donate: 3 Vàng = phá 1 lá (LL-E2)
sec('Mở rộng 30 — Hệ League of Legends');
s('LL1', 'Khe Nứt Triệu Hồi', 'spell', 'field', [rep(TL30(1), 3, '1 Token Lính mỗi Standby'), P.x('tế 1 Token đổi 1 Vàng', 0)],
  { text: '**Lỗi luật / combo chéo hệ:** Token Lính chưa bị cấm làm nguyên liệu Link (các hệ khác — Token Khối Đất, 100 Người Đấu 1 Khỉ Đột — đã cấm), nên mỗi lượt có 1 nguyên liệu Link miễn phí; và là vật tế Triệu hồi Hiến tế cho **mọi** quái, nên Phép Sân này thành máy vật tế cho bộ Tổng Tài (Thẻ Đen, Tập Đoàn). Thêm: Token Lính không làm nguyên liệu Link, và chỉ tế được để Triệu hồi Hiến tế quái LoL.', p: [rep(TL30(1, 200), 3), P.x('tế 1 Token đổi 1 Vàng', 0)] });
m('LL2', 'Captain Teemo Reporting For Duty!', 3, 1000, 800, [rep(P.burn(300), 2, 'lần đầu mỗi lượt đối thủ tấn công'), P.x('không bị chọn tấn công khi có quái khác', 300)]);
m('LL3', 'Yasuo 0/10 Power Spike', 5, 1900, 1000, [rep(P.atkSelf(1200), 0.7, '+200/quái trong mộ, ~6 quái')],
  { text: 'Điểm ổn (0%) nhưng đếm **mọi** quái trong mộ: ghép bộ Toang (tự gửi bài xuống mộ) hay "ff 15" thì lên trần 3900 ATK ngay lượt 2–3 chỉ với 1 vật tế. Chỉ đếm **quái LoL** trong mộ (giữ trần +2000).', p: [rep(P.atkSelf(600), 0.7, '+200/quái LoL trong mộ, ~3 quái')] });
m('LL4', 'What Was That?!', 4, 1800, 1200, [rep(P.x('vô hiệu hiệu ứng nhắm nó + đốt 500', 660), 0.9, '1 lần/lượt, khi bị nhắm')],
  { text: 'Thân 4 sao 1800/1200 kèm né + đốt mỗi lượt (+20%). 1800/1200 → 1600/1000.', atk: 1600, def: 1000 });
s('LL5', 'ff 15', 'spell', 'quickplay', [rep(P.x('đổi cả sân lấy bốc tới 3 + miễn sát thương 1 lượt', 600), 0.6, 'chỉ khi đang thua')],
  { note: 'Hơi yếu (−20%), lá lật kèo; giữ. Gần khuôn "Nói Thế Thì Chịu" (PT19, bỏ tay bốc 3 khi LP thấp) → để phiên dedup xét. Lưu ý: nạp mộ cho Yasuo (xem LL3).' });
s('LL6', 'Report Jungle', 'trap', 'normal', [P.x('gọi 1 jungle úp từ bộ / hồi LP bằng sát thương', 450)], { note: 'Hơi yếu (−18%); giữ.' });
s('LL7', 'All Chat Toxic', 'spell', 'continuous', [rep(P.burn(100), 9, '~3 lần kích hoạt × 3 lượt'), P.x('tag chéo', 50)],
  { text: 'Dedup giữ cặp LL7/CK-E4 (bb1a670) nhưng chỉ ra cộng dồn: LL7 (100) + "Trùm khẩu nghiệp" CK-E4 (300) = 400 sát thương mỗi lần đối thủ kích hoạt lá; gặp bộ combo 6–8 kích hoạt là 2400–3200/lượt. LL7 mang tag \`ca-khia\` nên vào thẳng bộ Cà Khịa. Đặt trần: **tối đa 500 sát thương mỗi lượt** từ lá này.', p: [rep(P.burn(100), 8, 'trần 500/lượt'), P.x('tag chéo', 50)], note: 'Điểm trung bình gần như không đổi; trần chỉ chặn trường hợp xấu.' });
m('LL8', 'Kéo Trượt Rồi', 4, 1200, 1600, [rep(P.x('ép đánh 1 quái + vô hiệu nó 1 lượt', 550), 1.5), P.x('trượt thì về thủ', -50)]);
m('LL9', 'Demacia!', 5, 2100, 1500, [rep(P.burn(400), 1.5, '200 × ~2 quái khác của đối thủ, khi tấn công')]);
m('LL10', 'Ezreal Mains', 4, 1600, 1000, [rep(P.burn(300), 1.5, 'khi tấn công'), P.x('bị nhắm tấn công: về tay (né)', 300)]);
s('LL11', 'Đồ Doran', 'spell', 'equip', [VANG30(-1), P.atkSelf(300), rep(P.heal(300), 1.5)],
  { text: 'Rất yếu (−66%): tốn 1 Vàng cho +300 ATK. Đồ khởi đầu nên rẻ: bỏ chi phí Vàng, +300 → +500 ATK.', p: [P.atkSelf(500), rep(P.heal(300), 1.5)] });
s('LL12', 'Code Mì Ống Của Riot', 'trap', 'continuous', [P.x('½ vô hiệu hiệu ứng quái đầu tiên mỗi lượt, cả hai bên', 450)],
  { note: 'Lá tech đối xứng (−31%); giữ. Lưu ý: ai kích hoạt hiệu ứng thì người đó tung xu, nên "Thuật Toán Đề Xuất" (BR-18) cho phe Brainrot chọn mặt ngửa cho hiệu ứng của mình — lệch về phía người có lá đó, chấp nhận.' });
m('LL13', 'Rengar Nhảy Từ Bụi', 4, 1700, 800, [rep(P.x('Gank +800 thay +500', 300), 0.45), P.x('phá xong lặn lại thế úp (gank tiếp)', 300)]);
s('LL14', 'Server Việt Nam', 'spell', 'continuous', [P.x('đối thủ tối đa 2 đòn mỗi Battle Phase', 400), P.x('tag chéo', 50)], { note: 'Lá tech (−31%) khắc bộ đánh nhiều lần (Hội AE, Darius, Star Platinum); giữ.' });
s('LL15', 'gg ez', 'trap', 'normal', [P.burn(700)], { note: 'Hơi yếu (−24%): 500, hoặc 1000 nếu lần phá thứ 2+; giữ.' });
s('LL16', 'Cướp Baron Bằng Q', 'spell', 'quickplay', [rep(P.destroy(1), 0.6, 'chỉ quái ≥2500 ATK'), P.x('quái LoL +500 tới hết lượt kế của bạn', 200)],
  { note: '+18%: Phép Nhanh phá quái lớn có điều kiện; chấp nhận. Nếu cần siết: +500 chỉ tới hết lượt.' });
s('LL17', 'Mua Mắt Đi!', 'trap', 'continuous', [P.x('xem quái úp đối thủ', 200), P.x('quái lật trong Battle Phase không nhận ATK cộng thêm', 200)], { note: 'Lá tech (−38%) khắc Gank / Lật (500BRO); giữ.' });
m('LL18', 'Lee Sin Đá Ngược', 4, 1600, 1200, [rep(P.bounce(1), 0.75, 'chỉ lượt đã Gank, 1 lần/lượt')]);
s('LL19', 'PENTA KILL', 'spell', 'normal', [rep(P.x('phá mọi quái đối thủ', 1100), 0.15, 'đã phá ≥3 quái bằng chiến đấu trong lượt')],
  { note: 'Không quá mạnh (−67%): khi đã phá 3 quái bằng chiến đấu thì đối thủ thường còn ít quái; là lá kết thúc hoành tráng. Ghép Darius (LL20: phá 3 trong 1 lượt) là đường dùng chính, vẫn cần đối thủ có ≥4 quái mới đáng. Giữ.' });
m('LL20', 'Darius Úp Rổ', 6, 2400, 1600, [P.x('phá quái thì đánh thêm, tối đa 2 lần', 500)], { note: '+9%. Tế được bằng Token Lính rẻ (LL1), nên ra sân sớm; ổn khi Token Lính chỉ tế cho quái LoL.' });
m('LL21', 'Katarina Mains', 4, 1700, 900, [P.x('reset: về tay rồi gọi lại khi quái đối thủ bị phá (né)', 200)]);
m('LL22', 'Yuumi Bám Đồng Đội', 1, 0, 0, [P.atkSelf(500), P.x('về tay khi đồng đội rời sân', 100), P.x('tag chéo', 100)], { note: 'Hơi yếu (−21%) vì ngân sách 1 sao nhỏ; lá trang bị dùng lại được, giữ.' });
x('LL-E1', 'Faker, Quỷ Vương Bất Tử', 'Link-3', B.link(3), 2600, 0, [P.effInd(), P.battleInd1()]);
x('LL-E2', 'Đội Hình Năm Vai', 'Link-5', 5500, 3500, 0, [P.x('quái LoL được chỉ tới +500', 400), rep(P.x('bỏ 3 Vàng: phá 1 lá', 100), 1.5)],
  { note: 'Ngân sách Link-5 tự đặt 5500 (bảng LINK chỉ tới Link-4). −26%: cần đủ 5 vai, khó gọi; giữ, theo dõi.' });
x('LL-E3', 'Rồng Ngàn Tuổi', 'Link-2', B.link(2), 2000, 0, [VANG30(2), rep(P.burn(300), 1.5, 'quái LoL gây sát thương chiến đấu')],
  { text: 'Link-2 vừa cho 2 Vàng vừa đốt thêm mỗi đòn (+17%). ATK 2000 → 1800.', atk: 1800 });
x('LL-E4', 'Baron Nashor', 'Link-4', B.link(4), 3000, 0, [TL30(2), rep(P.x('3 Token 1300 ATK đánh thẳng (~3900)', 2340), 0.7)],
  { text: 'Gọi ra là 3 Token 1300 ATK đánh thẳng (3900) cộng chính Baron 3000 = gần 7000 sát thương trong 1 lượt, từ 1 lần Link (+17% trên giấy nhưng là đòn kết liễu). Token +1000 → **+500** ATK, và lượt Baron được triệu hồi thì Baron không tấn công.', p: [TL30(2), rep(P.x('3 Token 800 ATK đánh thẳng (~2400)', 1440), 0.7)] });
x('LL-E5', 'Cúp Summoner', 'Link-4', B.link(4), 3000, 0, [P.x('bốc 1/vai khác nhau trong mộ, tối đa 3 (~2)', 800), rep(P.untargetable(), 0.3)]);

// ═════════ expansion-29 (commit c89269a, phiên card-expansion-usa): Hệ Murica — đề xuất chưa áp ═════════
const HD29 = (n = 1) => it(`${n} Hoá Đơn`, -180 * n); // trả chậm: −200 LP mỗi End Phase của bạn, ~3,6 lượt tới khi bị xoá (×0,25)
const FREE29 = it('FREEDOM! (phá 1 Phép/Bẫy Duy trì hoặc Sân; đang khoá bạn thì bốc 1)', 410);
const DDV29 = it('Đổi Đơn Vị 1 quái (×1,6 hoặc ÷1,6 tới hết lượt)', 300);
sec('Mở rộng 29 — Hệ Murica');
m('US1', "'MURICA", 4, 1700, 1000, [P.search(1), P.x('miễn bị chọn bởi Phép/Bẫy Duy trì', 100)]);
m('US2', 'Tiếng Thét Đại Bàng Hói', 3, 1200, 600, [P.ssHand(), P.x('tên tính là "Diều Hâu Đuôi Đỏ"', 50)]);
m('US3', 'Đại Bàng Hói Kêu Thật (Chíp Chíp)', 4, 800, 1600, [rep(P.atkSelf(1600), 0.5, 'ATK gốc 2400 khi có US2'), rep(P.atkSelf(500), 0.4, 'Synchro Gió dùng lá này')]);
m('US4', 'What The Hell Is A Kilometer', 4, 1600, 1200, [rep(DDV29, 1.5)]);
m('US5', 'Dùng Chuối Để So Sánh', 1, 300, 300, [P.x('Tuner tính là 1–4 sao cho mọi Synchro', 300), DDV29],
  { text: 'Tuner 1 sao tính là 1–4 sao cho **mọi** Synchro: hệ nào cũng ghép vào được (Toang, Mèo, F1, HoYoverse…) (+50%). Chỉ đổi Level khi làm nguyên liệu cho Synchro `murica`.', note: 'Vẫn +29% vì ngân sách 1 sao nhỏ; chấp nhận khi đã khoá vào hệ.', p: [P.x('Tuner 1–4 sao chỉ cho Synchro murica', 150), DDV29] });
m('US6', 'Florida Man', 4, 1500, 1500, [rep(P.x('xúc xắc mỗi Standby (trung bình 6 mặt)', 237), 1.5)],
  { note: '+4%: ổn trung bình. Nhưng mặt 3 cướp quái tới End Phase lặp lỗi "Trà xanh": thêm "quái cướp được không bị tế, không làm nguyên liệu".' });
m('US7', 'Yeehaw! 🤠', 4, 1600, 1300, [rep(P.x('khoá 1 quái đối thủ ở thế thủ 2 lượt', 300), 1.5)]);
m('US8', 'Uncle Sam: I WANT YOU', 4, 1400, 1400, [P.x('gọi 1 quái ≤4 sao từ mộ bất kỳ (vô hiệu, thế thủ)', 450), HD29(1)]);
s('US9', 'FREEDOM!', 'spell', 'quickplay', [FREE29, rep(FREE29, 0.3, 'thêm 1 lần nếu có quái murica Gió')],
  { note: '+18%: chấp nhận. Mạnh hơn "Giải Trừ Cấm Bài" (PN24, phá 1 Duy trì, ~−2%) nhờ vế Sân + bốc, nhưng chỉ đánh Duy trì/Sân.' });
s('US10', 'Đơn Vị Tự Do', 'spell', 'quickplay', [DDV29, DDV29],
  { text: 'Đổi Đơn Vị 2 quái (của mình ×1,6, của đối thủ ÷1,6) lật mọi trận chiến (+33%). Thêm: nhận 1 Hoá Đơn.', p: [DDV29, DDV29, HD29(1)] });
s('US11', 'Ngày 4 Tháng 7', 'spell', 'field', [P.atkTeam(300), rep(P.burn(300), 1.5), rep(P.draw(1), 0.6 * 1.5, 'khi lá murica phá Phép/Bẫy đối thủ')],
  { text: 'Phép Sân ba vế (+34%). Bỏ vế +300 ATK.', p: [rep(P.burn(300), 1.5), rep(P.draw(1), 0.6 * 1.5)] });
s('US12', 'Mọi Thứ Đều To Hơn Ở Texas', 'spell', 'continuous', [P.x('+1 Level (đổi phép tính Synchro)', 50), P.atkTeam(450)],
  { text: 'Yếu (−37%). +300/+300 → +500/+500.', p: [P.x('+1 Level (đổi phép tính Synchro)', 50), P.atkTeam(750)] });
s('US13', 'Hoá Đơn Viện Phí', 'spell', 'normal', [P.heal(3000), HD29(4)],
  { note: 'Trên giấy hoà vốn (−94%): hồi 3000 rồi trả lại ~2900 qua Hoá Đơn. Thành hồi máu miễn phí khi có US19 hoặc US-E5; chỉ là hồi máu nên chấp nhận.' });
s('US14', 'Bữa Sáng Kiểu Mỹ', 'spell', 'normal', [P.draw(2), HD29(2)],
  { text: 'Một mình ổn (−12%), nhưng khi "Đồng Hồ Nợ Quốc Gia" (US-E5) đang ở sân thì Hoá Đơn không mất LP → bốc 2 miễn phí, đào bài cho bộ Phong Ấn. Mỗi lượt 1 lá có tên này.', p: [P.draw(2), HD29(2)] });
s('US15', 'Quẹt Thẻ Ở Walmart', 'spell', 'normal', [P.search(1), HD29(1)], { text: 'Yếu (−46%): tìm 1 lá đã có "1 lá/lượt" mà còn thêm nợ. Bỏ vế nhận Hoá Đơn.', p: [P.search(1)] });
s('US16', 'Burger King Foot Lettuce', 'spell', 'quickplay', [P.atkTurn(800), P.x('cấm làm nguyên liệu / vật tế 2 lượt', 300)], { note: '+20%: lá tech chống Extra Deck; chấp nhận.' });
s('US17', 'Storm Area 51: Họ Không Thể Cản Tất Cả Chúng Ta', 'spell', 'normal', [P.x('gọi 2 quái murica từ tay', 700), rep(P.ssGY(1), 0.3, 'có Naruto run')],
  { text: '+2 thân quái từ 1 lá (+67%), cùng khuôn "Tập hợp anh em". Thêm: lượt này Extra Deck chỉ ra Synchro `murica`, và nhận 1 Hoá Đơn.', p: [P.x('gọi 2 quái murica từ tay', 700), rep(P.ssGY(1), 0.3), P.x('Extra chỉ ra Synchro murica', -100), HD29(1)] });
s('US18', 'Quần Đùi Cờ Mỹ', 'spell', 'equip', [P.atkSelf(500), rep(P.recover(1), 0.5, 'lấy lại lá "Kẻ Nhảy Múa"'), HD29(2)],
  { note: 'Yếu (−67%) với hệ thường. Với bộ Phong Ấn: lấy lại mảnh đối thủ đã ép bỏ (Còn cái nịt…) — giảm cách khắc chế. Chấp nhận vì tốn 2 Hoá Đơn và lá phải vào mộ; theo dõi.' });
s('US19', 'Đảo Nợ Là Stonks', 'spell', 'normal', [P.x('xoá mọi Hoá Đơn (~3)', 540), P.x('Stonks +counter / hồi 200 mỗi Hoá Đơn', 150)],
  { text: 'Xoá sạch nợ biến US13/US14/US21 thành miễn phí (+38%). 1 bản/bộ.', note: 'Giữ hiệu ứng; +38% chấp nhận khi chỉ 1 bản.' });
s('US20', 'Cho Tôi Gặp Quản Lý!', 'trap', 'counter', [P.negAny(), HD29(3)],
  { text: 'Bản đã áp giữ chi phí **3** Hoá Đơn theo dedup 118 → −58%: 3 Hoá Đơn ≈ −1800 LP trả dần, quá đắt cho 1 lần vô hiệu. Hạ xuống **2** Hoá Đơn (−22%; 1 Hoá Đơn là +14%).', p: [P.negAny(), HD29(2)] });
s('US21', 'Đừng Gọi Xe Cứu Thương!', 'trap', 'normal', [P.ssGY(1), HD29(3)], { text: 'Âm giá trị (−116%): 3 Hoá Đơn đắt hơn cả việc hồi sinh. 3 → 1 Hoá Đơn.', note: 'Vẫn −51%; lá hồi sinh có chi phí, giữ.', p: [P.ssGY(1), HD29(1)] });
s('US22', 'Bạn Muốn Tip Bao Nhiêu?', 'trap', 'continuous', [rep(P.x('đối thủ trả 500 LP mỗi Phép (hoặc bị vô hiệu)', 125), 6, '~2 Phép/lượt × 3 lượt')]);
x('US-E1', 'Đại Bàng Tự Do', 'Synchro L8', B.synchro(8), 3000, 2500, [P.x('FREEDOM! mọi Duy trì/Sân đối thủ (~1.5)', 825), P.x('miễn hiệu ứng "không thể tấn công/kích hoạt/triệu hồi"', 300), rep(P.x('1 Hoá Đơn: vô hiệu 1 Bẫy', 220), 1.5)],
  { text: 'Synchro chung (1 Tuner + 1 quái) mà dọn sạch Duy trì/Sân + miễn khoá + vô hiệu Bẫy (+34%); là lá khắc Ai Hỏi quá mạnh. FREEDOM! tối đa 2 lá; bỏ vế miễn khoá; 3000/2500 → 2700/2200.', atk: 2700, def: 2200, note: 'Vẫn +17%: boss của hệ.', p: [P.x('FREEDOM! tối đa 2 lá', 825), rep(P.x('1 Hoá Đơn: vô hiệu 1 Bẫy', 220), 1.5)] });
x('US-E2', 'Touchdown! Super Bowl', 'Synchro L7', B.synchro(7), 2600, 2000, [P.pierce(), rep(P.x('đánh trúng: +600 (+xu 100)', 390), 1.5), P.x('Nhanh lượt đối thủ: kết thúc Battle Phase, hai bên bốc 1, 1 Hoá Đơn', 520)],
  { text: 'Xuyên giáp + đốt 600 mỗi đòn + chặn Battle Phase đối thủ (+31%). ATK 2400; +600 → +300; vế kết thúc Battle Phase nhận **2** Hoá Đơn.', atk: 2400, p: [P.pierce(), rep(P.x('đánh trúng: +300 (+xu 100)', 210), 1.5), P.x('Nhanh lượt đối thủ: kết thúc Battle Phase, hai bên bốc 1, 2 Hoá Đơn', 340)] });
x('US-E3', 'Grimace Shake', 'Synchro L4', B.synchro(4), 1800, 1000, [P.recover(1), P.x('bị phá: úp 1 quái đối thủ', 300)], { text: 'Synchro 4 sao hai hiệu ứng (+33%). 1800/1000 → 1400/800.', atk: 1400, def: 800 });
x('US-E4', 'Họ Không Thể Cản Tất Cả Chúng Ta', 'Link-3', B.link(3), 2300, 0, [rep(P.x('quái được chỉ tới miễn mục tiêu đối thủ', 300), 1.5), rep(P.x('+1000 và miễn phá bởi hiệu ứng (có Naruto run)', 1100), 0.3)]);
x('US-E5', 'Đồng Hồ Nợ Quốc Gia', 'Synchro L10 (3 ng.liệu)', B.synchro(10, 3), 3500, 2500, [P.x('Hoá Đơn không mất LP khi lá này ở sân (~5 HĐ × 2 lượt)', 500), rep(P.x('rời sân: mất 500/Hoá Đơn', -625), 0.6)],
  { text: 'ATK = 2000 + 300 × Hoá Đơn, không trần (tính TB 3500 với ~5 HĐ; US13 + US14 là 6 HĐ → 3800, dễ lên 5000+). Trần: tối đa +3000 (10 Hoá Đơn); vế rời sân mất tối đa 3000 LP.', note: '−9% trên giấy; trần để chặn ATK vô hạn và cú tự sát LP khi bị gỡ.' });

// ───────────────────────── Xuất ─────────────────────────
const sum = (p) => p.reduce((a, [, v]) => a + v, 0);
const stat = (atk, def, link) => atk + (link ? 0 : def / 2);
const pc = (v, b) => Math.round(((v - b) / b) * 100);
const sg = (d) => `${d > 0 ? '+' : ''}${d}%`;
const verdict = (d) => (d > 30 ? 'RẤT MẠNH' : d > 15 ? 'mạnh' : d < -30 ? 'RẤT YẾU' : d < -15 ? 'yếu' : 'ổn');
const fmt = (p) => p.map(([l, v]) => `${l} ${v >= 0 ? '+' : ''}${v}`).join('; ');
let out = `# Điểm cân bằng — lá mở rộng\n\nSinh tự động bởi \`node docs/balance/score-expansion.mjs\` (đừng sửa tay). Công thức: \`budget.md\` (giống bộ v1).\nNguồn: \`docs/cards/expansion-01.md\` (127 lá; Brainrot dùng tên gốc từ expansion-03), \`docs/cards/expansion-02.md\` (31 lá), \`docs/cards/expansion-03.md\` (39 lá: 7 Brainrot, 21 CP, 10 RP, 1 CQ), \`docs/cards/expansion-04.md\` (40 lá: 13 Doraemon, 27 CP), \`docs/cards/expansion-05.md\` (14 lá TN — TN7 đã gỡ ở 5dfcf58; đề xuất đã áp ở 896c5c1 (TN10 ở 82ad59b); TN1, TN9, TN10, TN11 chấm theo bản dedup 28e7536), \`docs/cards/expansion-06.md\` (27 lá PT; đề xuất đã áp ở 6032c6b; PT10, PT13, PT19 chấm theo bản dedup e1ac871, đề xuất buff áp ở 1d46b2a), \`docs/cards/expansion-07.md\` (52 lá: 25 Mixi, 25 CKG, PT28–29; đề xuất đã áp ở c245517; mã CK… đổi thành CKG…), \`docs/cards/expansion-09.md\` (28 lá Vocaloid; đề xuất đã áp ở da831b5; VC15, VC20 chấm theo bản dedup), \`docs/cards/expansion-07.md\` §4 (Hệ Ngọt làm lại ở 87207a4: 26 lá NG + 6 CE1-NG + PT30/PT31; đề xuất đã áp, trừ NG8 chờ đề xuất mới), \`docs/cards/expansion-08.md\` (26 lá F1; đề xuất đã áp ở d303137), \`docs/cards/expansion-13.md\` (28 lá JoJo; đề xuất **chưa áp**). Thêm \`docs/cards/expansion-10.md\` (25 lá Chiikawa; đề xuất đã áp ở 803c091). Thêm \`docs/cards/expansion-11.md\` (36 lá Project Sekai gồm PJ24–PJ31; đề xuất đã áp ở 803c091). Thêm \`docs/cards/expansion-12.md\` (đề xuất đã áp ở 8c11e34). Thêm \`docs/cards/expansion-15.md\` (One Piece cả hai đợt; đề xuất đã áp ở 30b1543, gồm sửa OP5 token 3 sao và OP22 tự gửi xuống mộ). Thêm \`docs/cards/expansion-17.md\` (27 lá VTuber) và F1-22…F1-30 (đề xuất đã áp ở b730359). Thêm \`docs/cards/expansion-14.md\` (27 lá 500BRO; đề xuất đã áp ở 5d2e89d; counter đổi tên Bom → C4). Thêm \`docs/cards/expansion-16.md\` (27 lá ACN; đề xuất đã áp ở 77d0054; ACN16, ACN20 chấm theo bản dedup 17260bd). Thêm \`docs/cards/expansion-18.md\` (26 lá Genshin; đề xuất đã áp ở 575c4fd; GI6 áp ở 811c397; thêm GI22–GI27). Thêm \`docs/cards/expansion-19.md\` (27 lá HoYoverse; đề xuất đã áp ở 575c4fd). Thêm \`docs/cards/expansion-20.md\` (27 lá Lướt Reels; đề xuất đã áp ở 40ed11c; RL8/17/19/20/22 chấm theo bản dedup 7cbae41). Thêm \`docs/cards/expansion-21.md\` (25 lá Bóng Đá Việt; đề xuất đã áp ở c3df92a; BD-E5 giờ chỉ gọi bằng cách chồng lên Xyz Bóng Đá hạng 4 khi có ≥3 Bàn Thắng). Thêm OP24–OP30 và \`docs/cards/expansion-26.md\` (27 lá Thỏ Bảy Màu; One Piece + Thỏ Bảy Màu đã áp ở 30b1543; TB2, TB3, TB11, TB19 chấm theo bản dedup). Thêm \`docs/cards/expansion-22.md\` (Hệ Pokémon) và lá đợt 2 VC24–VC32, CW21–CW26, HY23–HY29 (đề xuất đã áp ở b82594e, kể cả PK22 Eevee). Thêm \`docs/cards/expansion-ce1.md\` (54 lá vá CE1-…; đề xuất đã áp ở 277c326). Thêm \`docs/cards/expansion-27.md\` (27 lá Minecraft & Roblox; đề xuất đã áp ở 9a924a6). Thêm \`docs/cards/expansion-28.md\` (26 lá AI & Công Nghệ), ACN23–30, RL23–30 (đề xuất đã áp ở 9a924a6). Thêm \`docs/cards/expansion-25.md\` (25 lá Giới Streamer Việt) và 500BRO đợt 2 5B23–5B29, 5B-E6 (đề xuất đã áp ở 35d8a9f). Thêm \`docs/cards/expansion-32.md\` (26 lá Minecraft MN; đề xuất đã áp ở 95a8bf8). Thêm \`docs/cards/expansion-31.md\` (25 lá CS; đề xuất đã áp ở d029aa0). Thêm \`docs/cards/expansion-23.md\` (25 lá Hallyu) và DD21–DD28 (đề xuất đã áp ở 780f575). Thêm \`docs/cards/expansion-24.md\` (27 lá Naruto) và JJ24–JJ31, JJ-E6 (đề xuất **chưa áp**). Thêm \`docs/cards/expansion-30.md\` (27 lá League of Legends; đề xuất đã áp ở 23c66a5). Thêm \`docs/cards/expansion-29.md\` (27 lá Murica; đề xuất đã áp ở 2fdb42c, US20 chờ đề xuất mới). Phiên balance **không sửa** các file đó. Với expansion-01/02 và CP1–CP21, RP1–RP3, CQ1: cột "Chỉnh sửa" đã được phiên card-expansion áp ở commit d056f37/5f8bfbc, trừ dòng ghi **Chờ áp**. Với RP4–RP10 và expansion-04: cột "Chỉnh sửa" đã được áp ở commit 84f290f (CP33, CP35 ở 74c64db); 8 lá RP4, RP9, DO6, CP24, CP33, CP34, CP35, CP47 được chấm theo bản phiên dedup sửa ở 437cad9.\n\n`;
out += `**Đơn vị mới:** 1 Tín chỉ ≈ 150 điểm (≈ 1 sao vật tế Nghi lễ). Token Con Sen (Tuner 1 sao) 300. Đồng xu tính trung bình hai mặt. Dung hợp tiếp xúc (Brainrot) dùng ngân sách Dung hợp **không** cộng phép.\n\n`;
const secs = [...new Set(ROWS.map((r) => r.sec))];
const tot = [];
for (const sc of secs) {
  const rs = ROWS.filter((r) => r.sec === sc);
  out += `## ${sc}\n\n| Mã | Lá | Loại | Ngân sách | Điểm | % | Chỉnh sửa | Điểm hiện tại | % hiện tại | Đánh giá |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  let fixed = 0, outNow = 0, outAfter = 0;
  for (const r of rs) {
    const v = Math.round(stat(r.atk, r.def, r.link) + sum(r.p)); const d = pc(v, r.budget);
    const f = r.fix ?? {};
    let cur = v, dc = d, extra = '';
    if (f.text) {
      fixed++;
      const b2 = f.budget ?? r.budget;
      const v2 = Math.round(stat(f.atk ?? r.atk, f.def ?? r.def, r.link) + sum(f.p ?? r.p)); const d2 = pc(v2, b2);
      if (f.pending) extra = ` → sau khi áp: ${v2} (${sg(d2)})`; else { cur = v2; dc = d2; }
    }
    if (Math.abs(dc) > 15) outAfter++;
    if (Math.abs(d) > 15) outNow++;
    const detail = [r.atk ? `${r.atk}/${r.link ? 'LINK' : r.def}` : '', fmt(r.p)].filter(Boolean).join(' · ');
    const prop = [f.pending ? `**Chờ áp:** ${f.text}${extra}` : f.text, f.note].filter(Boolean).join(' ');
    out += `| ${r.code} | ${r.name} | ${r.kind} | ${r.budget} | ${v} | ${sg(d)} | ${prop || '—'} | ${cur} | ${sg(dc)} | ${verdict(dc)} |\n`;
    out += ``; // chi tiết giá để dưới bảng cho gọn
    r._detail = detail; r._d = dc;
  }
  out += `\n<details><summary>Chi tiết giá ${sc}</summary>\n\n${rs.map((r) => `- **${r.code}** ${r._detail}`).join('\n')}\n\n</details>\n\n`;
  const avg = Math.round(rs.reduce((a, r) => a + r._d, 0) / rs.length);
  tot.push({ sc, n: rs.length, avg, outNow, outAfter, fixed });
}
out += `## Tổng hợp\n\n| Nhóm | Số lá | Lệch TB hiện tại | Ngoài ±15% (gốc → hiện tại) | Lá đã chỉnh |\n|---|---|---|---|---|\n`;
for (const t of tot) out += `| ${t.sc} | ${t.n} | ${sg(t.avg)} | ${t.outNow} → ${t.outAfter} | ${t.fixed} |\n`;
out += `\nTổng: ${ROWS.length} lá.\n`;
writeFileSync(new URL('./scores-expansion.md', import.meta.url), out);
console.log(`${ROWS.length} lá mở rộng · ${ROWS.filter((r) => r.fix?.text).length} đề xuất`);
