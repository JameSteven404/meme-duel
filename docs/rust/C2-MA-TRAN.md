# C2 · Ma trận sự kiện

22815 ván, hạt từ 0. Trong 5940 ô có 574 ô gặp trong ván, 1837 ô chỉ thử riêng, 3529 ô bị loại.

Mỗi cặp là bên đang lượt / bên kia. Số là hạt nhỏ nhất tái hiện trong kho thật, kể cả số 0. K là phép thử riêng về cách nhận và truyền sự kiện, chưa chứng minh có thể đi tới đó trong ván. Mọi ô có số cũng chạy phép thử riêng. [Cách đọc và tái hiện](C2-SOAT-CHEO.md).

Trong 2411 ô thử riêng ở cả hai ghế, 782 ô có ít nhất một điều kiện được `hears` nhận. 1629 ô còn lại chỉ kiểm từ chối ở hàm này. Mọi ô đã thử đều kiểm thông tin hiển thị của hai bên.

Chặng lấy khi ghi sự kiện. Vùng và bên lấy theo vị trí lá ngay sau sự kiện. Với Lp, bên là người đổi điểm, vùng là chỗ lá gây ra. Shuffled dùng chủ bộ bài. Enter dùng người đang lượt. Dấu ∅ là sự kiện không kèm lá, khác với Void.

| Mã | Vì sao không xảy ra trong lõi này |
| --- | --- |
| C | Enter và Shuffled không mang lá. |
| N | Nơi phát cần có lá. Mọi lần đổi LP đang dùng đều có nguồn. |
| M | Với kho hiện tại, chỉ xảy ra với quái ở vùng quái. |
| S | Úp bài xuống sân cần vùng quái, phép bẫy hoặc sân. |
| L | Người đang lượt đổi chặng, úp bài và tấn công. Chỉ quái bên kia là đích của đòn. |
| P | Lệnh úp bài chỉ có ở Main1 và Main2. |
| A | Tuyên bố đòn hoặc chọn lại đích ở BattleStep. |
| D | Fight chỉ ghi trong năm nhịp sát thương. |
| B | Beat chỉ có lúc dọn quái đã thua, kể cả khi hiệu ứng dừng giao chiến sau tính sát thương. |
| T | TurnEnd chỉ sửa tay, hết hạn hiệu ứng, trả quái, dọn sân và chuyển lượt. Không mở chuỗi. |

## Moved

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | 22/37 | 0/0 | 11/220 | 0/40 | K/K | 0/0 | 2305/5 | 5/51 | K/K | K/K | N/N |
| Standby | 26/200 | 1/0 | 2/53 | 1/566 | K/K | 1/5 | 315/81 | 207/274 | K/K | K/K | N/N |
| Main1 | 14/271 | 0/0 | 0/444 | 0/80 | 0/K | 0/0 | 4/6 | 22/20 | 5/K | 0/K | N/N |
| BattleStart | 883/9961 | 81/35 | 412/3012 | 79/K | K/K | 35/169 | 2096/81 | 1529/3486 | K/K | K/K | N/N |
| BattleStep | 541/2364 | 2/2 | 175/6 | 12/247 | K/K | 7/2 | 7361/1791 | 2/1280 | K/K | K/K | N/N |
| DmgStart | K/K | 904/1630 | K/K | 904/K | K/K | 904/1630 | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | 108/78 | K/K | 209/K | K/K | 108/2 | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | 29/0 | K/K | K/K | K/K | 0/0 | K/K | 20/99 | K/K | K/K | N/N |
| BattleEnd | 3107/199 | 103/2 | 174/97 | 103/K | K/K | 97/2 | K/4645 | 8422/4429 | K/K | K/K | N/N |
| Main2 | 29/2029 | 0/2 | 0/348 | 1/134 | 12/K | 0/2 | 6/7 | 0/127 | 9/K | 0/K | N/N |
| End | 395/4883 | 331/220 | 53/331 | 14/K | K/K | 14/63 | 1485/8409 | 362/1349 | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | 0/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |

## Used

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | 15154/K | 500/K | K/K | K/K | 0/K | K/K | K/K | 5/K | K/K | N/N |
| BattleStart | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | K/K | K/K | K/K | K/K | 0/K | K/K | K/K | 9/K | K/K | N/N |
| End | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Summoned

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | M/M | M/M | 11/220 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Standby | M/M | M/M | 2/53 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main1 | M/M | M/M | 0/444 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStart | M/M | M/M | 412/3012 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStep | M/M | M/M | 175/6 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgStart | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgBefore | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgCalc | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgAfter | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgEnd | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleEnd | M/M | M/M | 174/97 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main2 | M/M | M/M | 0/348 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| End | M/M | M/M | 53/331 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| HandLimit | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Set

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| Standby | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| Main1 | S/L | S/L | 0/L | 0/L | 0/L | S/L | S/L | S/L | S/L | S/L | N/L |
| BattleStart | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| BattleStep | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| DmgStart | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| DmgBefore | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| DmgCalc | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| DmgAfter | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| DmgEnd | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| BattleEnd | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| Main2 | S/L | S/L | 3/L | 1/L | 12/L | S/L | S/L | S/L | S/L | S/L | N/L |
| End | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| HandLimit | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P | P/P |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Flipped

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Standby | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main1 | M/M | M/M | 0/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStart | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStep | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgStart | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgBefore | M/M | M/M | K/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgCalc | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgAfter | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgEnd | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleEnd | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main2 | M/M | M/M | 0/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| End | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| HandLimit | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Turned

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | M/M | M/M | 14/8 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Standby | M/M | M/M | 39/25 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main1 | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStart | M/M | M/M | 39/658 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleStep | M/M | M/M | 14/89 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgStart | M/M | M/M | 1787/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgBefore | M/M | M/M | 20049/1637 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgCalc | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgAfter | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgEnd | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleEnd | M/M | M/M | 221/2014 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| Main2 | M/M | M/M | 2/1 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| End | M/M | M/M | 89/341 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| HandLimit | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| TurnEnd | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |

## Attack

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| Standby | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| Main1 | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| BattleStart | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| BattleStep | M/L | M/L | 0/L | M/L | M/L | M/L | M/L | M/L | M/L | M/L | N/L |
| DmgStart | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| DmgBefore | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| DmgCalc | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| DmgAfter | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| DmgEnd | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| BattleEnd | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| Main2 | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| End | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| HandLimit | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L | A/L |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Aimed

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| Standby | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| Main1 | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| BattleStart | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| BattleStep | L/M | L/M | L/0 | L/M | L/M | L/M | L/M | L/M | L/M | L/M | L/N |
| DmgStart | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| DmgBefore | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| DmgCalc | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| DmgAfter | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| DmgEnd | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| BattleEnd | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| Main2 | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| End | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| HandLimit | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A | L/A |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Targeted

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | K/K | 4/1 | 0/0 | 207/0 | 6/114 | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | K/K | 14/5 | 80/94 | 113/1265 | 2/53 | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | K/K | 2/0 | 0/3 | 0/12 | 0/344 | K/K | K/K | K/K | K/K | N/N |
| BattleStart | K/K | K/K | 39/79 | 35/4873 | 1223/19588 | 327/2631 | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | K/K | 6/89 | 121/14 | 6898/8409 | 175/6 | K/K | K/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | 1630/904 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | 3795/2 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | K/K | 350/7 | K/K | K/K | 55/12 | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | 130/298 | 7187/11260 | K/K | 103/97 | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | K/K | 0/1 | 83/13 | 2666/166 | 8/97 | K/K | K/K | K/K | K/K | N/N |
| End | K/K | K/K | 63/14 | 281/1719 | 11807/20956 | 53/331 | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Beat

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| Standby | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| Main1 | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| BattleStart | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| BattleStep | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| DmgStart | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| DmgBefore | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| DmgCalc | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| DmgAfter | M/M | M/M | K/K | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgEnd | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleEnd | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| Main2 | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| End | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| HandLimit | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B | B/B |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Fight

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| Standby | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| Main1 | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| BattleStart | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| BattleStep | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| DmgStart | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgBefore | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgCalc | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgAfter | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| DmgEnd | M/M | M/M | 0/0 | M/M | M/M | M/M | M/M | M/M | M/M | M/M | N/N |
| BattleEnd | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| Main2 | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| End | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| HandLimit | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D | D/D |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Lp

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | K/K | 78/1449 | 2/1 | K/K | 80/176 | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | K/K | 5193/8146 | 11/11 | K/K | 2457/2457 | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | 743/429 | 3/0 | 0/1 | K/K | 7/155 | 4177/22546 | K/K | K/K | K/K | N/N |
| BattleStart | K/K | K/K | 8967/3012 | 81/603 | K/K | 9977/K | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | 8515/K | 3/45 | 3/2 | K/K | 4377/199 | K/K | K/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | 2647/11596 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | 948/2 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | 0/0 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | K/K | K/K | 34/319 | K/K | 3/84 | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | 103/938 | 35/199 | K/K | K/9111 | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | 12825/227 | 15/6 | 2/0 | K/K | 35/198 | K/K | K/K | K/K | K/K | N/N |
| End | K/K | K/K | 10539/6130 | 104/189 | K/K | 410/12377 | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Activated

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | K/K | 78/349 | 0/0 | K/K | 1037/80 | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | K/K | 1/53 | 1/0 | K/K | 1522/1755 | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | 10029/K | 0/786 | 0/0 | 0/K | 0/0 | K/K | K/K | K/K | K/K | N/N |
| BattleStart | K/K | K/K | 1591/3012 | 79/35 | K/K | K/9977 | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | K/K | 16/3 | 2/2 | K/2 | 38/232 | K/K | K/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | 904/1630 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | 108/2 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | 46/16 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | K/K | 55/12 | 34/319 | K/K | 7/0 | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | 938/1851 | 97/83 | K/K | 9111/K | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | K/K | 0/3281 | 0/2 | 1/K | 6/2 | K/K | K/K | K/K | K/K | N/N |
| End | K/K | K/K | 889/2307 | 14/15 | K/K | 967/410 | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Resolved

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | 1284/2042 | 78/349 | 0/0 | K/K | 17/80 | K/K | K/498 | K/K | K/K | N/N |
| Standby | K/K | 2552/6775 | 1/53 | 1/0 | K/K | 1424/1755 | K/K | K/18751 | K/K | K/K | N/N |
| Main1 | K/K | 62/54 | 0/786 | 0/0 | 0/K | 0/0 | 266/K | 30/1751 | K/K | K/K | N/N |
| BattleStart | K/K | K/K | 1591/3012 | 79/35 | K/K | 8421/9977 | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | 38/778 | 16/3 | 2/2 | K/2 | 199/232 | K/21297 | 71/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | 904/1630 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | 108/2 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | 46/16 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | 29/18 | 55/12 | 34/319 | K/K | 7/0 | K/K | 20/99 | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | 938/103 | 97/2 | K/2 | 9111/16342 | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | 84/2226 | 0/3281 | 0/2 | 1/K | 6/2 | 7202/K | 17258/2465 | K/K | K/K | N/N |
| End | K/K | K/K | 889/2307 | 14/15 | K/K | 967/410 | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Enter

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| Standby | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| Main1 | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| BattleStart | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| BattleStep | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| DmgStart | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| DmgBefore | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| DmgCalc | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| DmgAfter | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| DmgEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| BattleEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| Main2 | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| End | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| HandLimit | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |
| TurnEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/L |

## Shuffled

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/37 |
| Standby | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 1/200 |
| Main1 | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/6 |
| BattleStart | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 176/7550 |
| BattleStep | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 38/25 |
| DmgStart | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | K/K |
| DmgBefore | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | K/K |
| DmgCalc | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | K/K |
| DmgAfter | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | K/K |
| DmgEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 29/0 |
| BattleEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 971/199 |
| Main2 | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 0/1124 |
| End | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | 395/4883 |
| HandLimit | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | K/K |
| TurnEnd | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | C/C | T/T |

## Shown

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | 0/349 | K/K | K/1088 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | 1/1087 | K/K | K/9071 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | 0/6 | K/K | 9897/0 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleStart | K/K | 176/7550 | K/K | K/2059 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | 38/25 | K/K | 100/9081 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | 29/0 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | 971/2208 | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | 0/1124 | K/K | K/21 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| End | K/K | 785/12892 | K/K | K/20742 | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |

## Tossed

| Chặng | Deck | Hand | Monster | Support | Ground | Grave | Out | Extra | Under | Void | ∅ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draw | K/K | 15397/K | 2235/6569 | 31/131 | K/K | 5159/K | K/K | K/K | K/K | K/K | N/N |
| Standby | K/K | K/K | 10259/203 | 443/144 | K/K | 3317/K | K/K | K/K | K/K | K/K | N/N |
| Main1 | K/K | 2164/K | 2/12344 | 2/5529 | K/K | 587/K | 5113/K | K/K | K/K | K/K | N/N |
| BattleStart | K/K | K/K | 1591/K | 1401/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleStep | K/K | 2940/K | 16/53 | 2900/K | K/K | 2088/K | K/K | 1069/K | K/K | K/K | N/N |
| DmgStart | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgBefore | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgCalc | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgAfter | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| DmgEnd | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| BattleEnd | K/K | K/K | 1386/20540 | 3536/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| Main2 | K/K | 11404/K | 19/20032 | 2/K | K/K | 10766/K | K/K | K/K | K/K | K/K | N/N |
| End | K/K | K/K | 11663/K | 1083/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| HandLimit | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | K/K | N/N |
| TurnEnd | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T | T/T |
