# Khoảng trống engine — những gì `effects-v1.json` cần mà kế hoạch 1 chưa có

Sinh tự động bởi `build.mjs`: so từng CardDef với các kiểu trong `docs/superpowers/plans/2026-12-01-engine-core.md` Task 2. Lá nào dùng mục dưới đây thì engine cần thêm mục đó trước khi nạp được lá.

**Quy ước dùng trong effects-v1.json** (đề xuất, chưa có trong kế hoạch):
- Action không có `target` thì tác động lên `ctx.targets` (mục tiêu chọn lúc kích hoạt qua `effect.target`).
- `effect.from`: vùng mà hiệu ứng kích hoạt được (`hand`, `gy`; mặc định là sân). Cần cho hand trap, tự triệu hồi từ tay, hiệu ứng mộ.
- `action.condition`: chỉ chạy action đó khi điều kiện đúng (xúc xắc, "nếu là quái Fusion"…).
- `oncePerTurn: "name"` = giới hạn theo tên cho Phép/Bẫy ("mỗi lượt chỉ kích hoạt 1 lá có tên này"); `oncePerDuel` = 1 lần/trận.
- `grantStatic`: trao static tạm thời (`static`, `duration`, `target` hoặc `side`).
- Lá Extra Deck có `materials`; Pendulum có `pendulumScale` + `pendulumEffects`; Xyz dùng `rank`, Link dùng `linkRating` + `linkArrows` (theo spec mục 7). Lá Nghi lễ có `ritualSpell`.
- Token "Thằng bạn" mang thêm `tags` để tính là quái Hội AE.
- Id lá đổi do đổi tên: bộ lá test của kế hoạch 1 dùng `ai-hoi-trap` → nay là `bo-dep`.
- Bộ Phong Ấn dùng trigger `standby` từ tay (luật mới, xem changelog), không dùng `checkAlways`.
- `Filter.zone: "mmz"` = quái **trên sân**, gồm cả Extra Monster Zone (engine kế hoạch 2, commit 3e68405). Không lá nào trong bộ v1 cần đúng nghĩa "chỉ Main Monster Zone": lá duy nhất nói tới ô Main Monster Zone là "Không Ai Hỏi", và lá đó dùng static riêng `lockOppZonesInArrowColumns` chứ không qua Filter.

Đánh dấu ⏭ = có trong spec mục 7 hoặc thuộc kế hoạch 2–4 (Dung hợp/Nghi lễ/Synchro/Xyz/Pendulum/Link), không phải thiếu sót của kế hoạch 1.

## Action

| Mục | Số lá | Lá |
|---|---|---|
| `grantStatic` | 17 | Đang soạn tin…, Im lặng là vàng, Đổi trắng thay đen, Plot armor, Đỉnh nóc kịch trần bay phấp phới, Mãi đỉnh, Nói ít hiểu nhiều, Cứu, Tập hợp anh em, Đi đâu cũng có nhau, Đại ca khu phố, Ae mình cứ thế thôi, Trà xanh, Tổng tài, Ight imma head out, It's over 9000, Gigachad |
| `detachMaterial` ⏭ | 8 | Bị lừa rồi, Đông như kiến, Hội Anh Em Cột Chèo, Đại ca khu phố, Ae mình cứ thế thôi, Tiệc tất niên, Tổng tài, Gigachad |
| `placeInPendulumZone` | 2 | Quay xe, Cú lừa |
| `cannotActivate` | 1 | Ai hỏi? |
| `negateSummon` | 1 | Ý kiến hay đấy nhưng… |
| `lookTopDeck` | 1 | Tôi biết nhưng không thể chứng minh |
| `skipPhase` ⏭ | 1 | Đổi trắng thay đen |
| `swapCurrentAtkWithTarget` | 1 | Quay xe 180° |
| `fusionSummon` ⏭ | 1 | Cà khịa |
| `ritualSummon` ⏭ | 1 | Lễ cúng deadline |
| `attach` ⏭ | 1 | Anh em chí cốt |
| `extraAttack` | 1 | Tới luôn bác tài |

## Trường của ActionDef

| Mục | Số lá | Lá |
|---|---|---|
| `static` | 17 | Đang soạn tin…, Im lặng là vàng, Đổi trắng thay đen, Plot armor, Đỉnh nóc kịch trần bay phấp phới, Mãi đỉnh, Nói ít hiểu nhiều, Cứu, Tập hợp anh em, Đi đâu cũng có nhau, Đại ca khu phố, Ae mình cứ thế thôi, Trà xanh, Tổng tài, Ight imma head out, It's over 9000, Gigachad |
| `condition` | 11 | Gáy sớm, Quay đầu là bờ, Đừng tưởng bở, Khẩu nghiệp, Đỉnh nóc kịch trần bay phấp phới, Thứ Hai, Thôi xong, Tôi hỏi, 6-7, Đen thôi đỏ quên đi, Skill issue |
| `filter` | 3 | Cà khịa, Lễ cúng deadline, Ae mình cứ thế thôi |
| `optional` | 1 | Ai mượn? |
| `chooser` | 1 | Hỏi lắm thế |
| `then` | 1 | Tôi biết nhưng không thể chứng minh |
| `phase` | 1 | Đổi trắng thay đen |
| `turn` | 1 | Đổi trắng thay đen |
| `max` | 1 | Ván này tui gánh |
| `materialsFrom` | 1 | Cà khịa |
| `value` | 1 | Nói ít hiểu nhiều |
| `uses` | 1 | Nói ít hiểu nhiều |
| `tributesFrom` | 1 | Lễ cúng deadline |
| `from` | 1 | Anh em chí cốt |

## Sự kiện (GameEventType)

| Mục | Số lá | Lá |
|---|---|---|
| `linkSummoned` | 6 | Phòng chat bị khoá, Seen 9 giờ trước, Rep tin nhắn, Hội Đồng Không Ai Hỏi, Cú lừa, Bạn bè xã giao |
| `usedAsMaterial` | 3 | Đang soạn tin…, Đại đại đi, Thằng bạn thân |
| `battleDamageDealt` | 3 | Còn cái nịt, Thì? Max cấp, Còn cái nịt Tối Thượng |
| `pendulumSummoned` | 2 | Tới công chuyện, Chọn sai nền văn minh |
| `fusionSummoned` | 2 | Còn cái nịt Tối Thượng, Anti-fan cứng |
| `summonAttempt` | 1 | Ý kiến hay đấy nhưng… |
| `effectDamageIncoming` | 1 | Gậy ông đập lưng ông |
| `damageTaken` | 1 | Ván này tui gánh |
| `ritualSummoned` | 1 | Hồi sinh sau deadline |
| `synchroSummoned` | 1 | Toang Toàn Tập |
| `xyzSummoned` | 1 | Group Zalo 100 người |
| `directAttackLethal` | 1 | To be continued |

## Condition

| Mục | Số lá | Lá |
|---|---|---|
| `damagedPlayer` | 3 | Uno Reverse, Ăn hành, Ván này tui gánh |
| `milledTag` | 2 | Thứ Hai, Thôi xong |
| `roll` | 2 | 6-7, Đen thôi đỏ quên đi |
| `controlNone` | 1 | Ủa alo? |
| `materialsInclude` | 1 | Rep tin nhắn |
| `fromZone` | 1 | Quay xe |
| `eventAmountAtLeast` | 1 | Ăn hành |
| `chainLinkCardKind` | 1 | Gáy sớm |
| `targetFromExtra` | 1 | Đừng tưởng bở |
| `targetTag` | 1 | Đỉnh nóc kịch trần bay phấp phới |
| `summonedFrom` | 1 | Ra đê mà ở |
| `chainLinkCardTag` | 1 | Tôi hỏi |
| `moreCardsThanOpponent` | 1 | Ratio |
| `oppActivationsThisTurnEquals` | 1 | Bruh |
| `cardsSentToGYThisTurn` | 1 | Task failed successfully |
| `oppEffectDrawsThisTurnAtLeast` | 1 | Not stonks |

## Trường Filter

| Mục | Số lá | Lá |
|---|---|---|
| `targets` | 3 | Bộ trưởng trả lời?, Ai Hỏi – Bộ Trưởng, Gáy sớm |
| `pendulum` | 3 | Tưởng thế nào, Quay đầu là bờ, Cú lừa |
| `level` | 3 | Gét gô, Anh em ơi, Tẻn tẻn |
| `monsterType` | 3 | Khẩu nghiệp, Anh em chí cốt, Tới luôn bác tài |
| `fromZone` | 2 | Tưởng ngon, Rickroll |
| `linkRatingMin` | 1 | Phòng chat bị khoá |
| `notByDraw` | 1 | Hỏi lắm thế |
| `summonedThisTurn` | 1 | Đừng tưởng bở |
| `nthThisTurn` | 1 | Làm gì khó coi vậy trời |
| `notSameName` | 1 | Tôi ổn :) |
| `tuner` | 1 | Đi làm như đi đày |
| `sameLevel` | 1 | Tập hợp anh em |
| `isNegationEffect` | 1 | Tôi hỏi |
| `mentions` | 1 | Mặt cười :) |
| `hasArchetypeTag` | 1 | Gọi đồng bọn |
| `byEffect` | 1 | Rickroll |

## StaticDef

| Mục | Số lá | Lá |
|---|---|---|
| `cannotBeDestroyed` | 2 | Plot armor, Cứu |
| `cannotActivateTraps` | 1 | Im lặng là vàng |
| `lockOppZonesInArrowColumns` | 1 | Không Ai Hỏi |
| `reflectFirstEffectDamage` | 1 | Uno Reverse |
| `noEffectDamage` | 1 | Đổi trắng thay đen |
| `pendulumSummonedBattleIndestructibleThisTurn` | 1 | Sân khấu lật kèo |
| `extraPendulumSummon` | 1 | Sân khấu lật kèo |
| `reflectFirstDamageEachTurn` | 1 | Lật Kèo Vương |
| `linkedZonesAllowPendulumFromExtra` | 1 | Thánh lật kèo |
| `fusionSubstitute` | 1 | Gà |
| `effectDamageBonus` | 1 | Nói ít hiểu nhiều |
| `oppCannotBanishMyGY` | 1 | Phòng trọ 8 mét vuông |
| `extraDeckOnlyXyz` | 1 | Tập hợp anh em |
| `tokensCannotBeDestroyedByBattle` | 1 | Anh em bốn bể |
| `cannotBeDestroyedByEffect` | 1 | Đại ca khu phố |
| `destroyTokenInstead` | 1 | Ae mình cứ thế thôi |
| `rightScaleIs7` | 1 | 6-7 |
| `extraNormalSummonLevel4OrLowerBothPlayers` | 1 | Phiên chợ đông |
| `cannotBeMaterial` | 1 | Trà xanh |
| `cannotBeDestroyedByEffectOncePerTurn` | 1 | Thì? :) |
| `myMonstersCannotBeTargetedByOpponent` | 1 | Ight imma head out |
| `noBattleDamageToOpponent` | 1 | It's over 9000 |

## Trường của EffectDef

| Mục | Số lá | Lá |
|---|---|---|
| `from` | 10 | Bộ trưởng trả lời?, Ủa alo?, Plot twist, Ăn hành, Chằm Zn, Deadline, Cứu, Ae mình cứ thế thôi hẹ hẹ, Tôi hỏi, Kẻ Nhảy Múa Bị Phong Ấn |
| `oncePerTurn:"name"` | 6 | Còn thở là còn gỡ, Khẩu nghiệp, Toang rồi, Nghỉ việc, Mặt cười :), Emotional damage |
| `materialFor` | 3 | Đang soạn tin…, Đại đại đi, Thằng bạn thân |
| `oncePerDuel` | 2 | Đổi trắng thay đen, To be continued |
| `filter` | 1 | Gà |
| `chooser` | 1 | Trollface |

## TargetSpec.select

| Mục | Số lá | Lá |
|---|---|---|
| `chainLinkCard` | 4 | Bơ đẹp, Gáy sớm, Tôi hỏi, Skill issue |
| `summonedWithMaterial` | 2 | Đang soạn tin…, Đại đại đi |
| `attacker` | 2 | Đánh hội đồng, Dính chiêu 2 Điêu Thuyền |
| `battleOpponent` | 1 | Chết chùm |
| `summonedByThis` | 1 | Đi đâu cũng có nhau |

## Amount.per

| Mục | Số lá | Lá |
|---|---|---|
| `eventAmount` | 2 | Uno Reverse, Cà khịa đến cùng |
| `materialsUsed` | 1 | Cà khịa |
| `monstersInMyGY` | 1 | Deadline Vô Tận |
| `materialsAttached` | 1 | Đông như kiến |
| `eventCardBaseAtk` | 1 | Coffin dance |

## Trường Amount

| Mục | Số lá | Lá |
|---|---|---|
| `max` | 4 | Cà khịa, Deadline Vô Tận, Emotional damage, Stonks |
| `floor` | 1 | Stonks |

## Thời hạn (duration)

| Mục | Số lá | Lá |
|---|---|---|
| `untilNextTurnEnd` | 3 | Ai hỏi?, Đổi trắng thay đen, Tưởng ngon |

## Trường CardDef

| Mục | Số lá | Lá |
|---|---|---|
| `materials` ⏭ | 30 | Seen 9 giờ trước, Rep tin nhắn, Ai Hỏi – Bộ Trưởng, Không Ai Hỏi, Hội Đồng Không Ai Hỏi, Cú lừa, Quay xe 180°, Bị lừa rồi, Lật Kèo Vương, Thánh lật kèo, Thì? Max cấp, Còn cái nịt Tối Thượng, Báo thủ vô đối, Trùm khẩu nghiệp, Anti-fan cứng, Toang Toàn Tập, Chằm Zn Cuối Tuần, Ổn mà :), Đi làm như đi đày, Deadline Vô Tận, Đông như kiến, Hội Anh Em Cột Chèo, Đại ca khu phố, Ae mình cứ thế thôi, Tiệc tất niên, Thì? :), Bạn bè xã giao, Tổng tài, Hội người ổn, Gigachad |
| `pendulumScale` ⏭ | 10 | Quay xe, Uno Reverse, Plot twist, Hú hồn chim én, Tới công chuyện, Tôi biết nhưng không thể chứng minh, Gậy ông đập lưng ông, Chọn sai nền văn minh, 6-7, Mission failed |
| `pendulumEffects` ⏭ | 10 | Quay xe, Uno Reverse, Plot twist, Hú hồn chim én, Tới công chuyện, Tôi biết nhưng không thể chứng minh, Gậy ông đập lưng ông, Chọn sai nền văn minh, 6-7, Mission failed |
| `linkRating` ⏭ | 8 | Seen 9 giờ trước, Rep tin nhắn, Ai Hỏi – Bộ Trưởng, Không Ai Hỏi, Hội Đồng Không Ai Hỏi, Cú lừa, Thánh lật kèo, Bạn bè xã giao |
| `linkArrows` ⏭ | 8 | Seen 9 giờ trước, Rep tin nhắn, Ai Hỏi – Bộ Trưởng, Không Ai Hỏi, Hội Đồng Không Ai Hỏi, Cú lừa, Thánh lật kèo, Bạn bè xã giao |
| `rank` ⏭ | 8 | Bị lừa rồi, Đông như kiến, Hội Anh Em Cột Chèo, Đại ca khu phố, Ae mình cứ thế thôi, Tiệc tất niên, Tổng tài, Gigachad |
| `ritualSpell` ⏭ | 2 | Cột sống của team, Hồi sinh sau deadline |

## Trường token

| Mục | Số lá | Lá |
|---|---|---|
| `tags` | 4 | Gọi hội, Thằng bạn thân, Ae đâu hết rồi, Hội Anh Em Cột Chèo |

## Ưu tiên (mở khoá nhiều lá nhất)

1. Action `grantStatic` — 17 lá
2. Trường của ActionDef `static` — 17 lá
3. Trường của ActionDef `condition` — 11 lá
4. Trường của EffectDef `from` — 10 lá
5. Sự kiện (GameEventType) `linkSummoned` — 6 lá
6. Trường của EffectDef `oncePerTurn:"name"` — 6 lá
7. TargetSpec.select `chainLinkCard` — 4 lá
8. Trường Amount `max` — 4 lá
9. Trường token `tags` — 4 lá
10. Thời hạn (duration) `untilNextTurnEnd` — 3 lá
11. Trường Filter `targets` — 3 lá
12. Trường của EffectDef `materialFor` — 3 lá

## Tóm tắt

- 166 lá trong effects-v1.json; 56 lá biểu diễn được bằng đúng kiểu của kế hoạch 1 (không tính phần ⏭).
- 110 lá cần ít nhất một mục mới ở trên.

## Lượt 13a

Đã có 272/680 định nghĩa trong 16 bản mở rộng. Có 240 lá trong kho chơi và 32 lá có tag Tổng Tài hoặc ACN được kiểm riêng khi hai hệ còn ẩn. [Bảng theo từng bản và danh sách 408 lá chờ](engine-gaps-13a.md)

## Lượt 13b

### 17 · VTuber (10/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| VT3 Senpai Tax, VT4 Doog, VT8 Comet | Ghi nguồn sát thương và quái thắng trận đánh. VT3 còn cần so sánh số sao, VT4 cần miễn chọn mục tiêu riêng đối với Bẫy trong đòn tấn công. |
| VT5 Ahoy! | Úp Phép lấy từ mộ đối thủ, lọc lá giới hạn một bản và khoá kích hoạt đến lượt sau. |
| VT6 Elite | Đổi mục tiêu của đòn đánh hoặc của hiệu ứng đã chọn mục tiêu. |
| VT9 I'm a Fox, Not a Cat | Phản ứng với hiệu ứng của quái Mèo chọn VTuber và quy tắc không bao giờ nhận tag Mèo. |
| VT10 Ground Pound | Giới hạn số sao của mục tiêu theo quái vừa bị phá. |
| VT11 草 (Kusa), VT12 Superchat Đọc Tên | Giữ từng lần kích hoạt trong một chain và chuyển cả sự kiện của hiệu ứng quái được xếp từ trigger. |
| VT13 Clip Cắt Đúng Lúc, VT-E5 Clip Viral 1 Triệu View | Sao lại hiệu ứng Phép, theo dõi lần dùng gần nhất và giới hạn gốc của lá. |
| VT14 Collab, VT-E3 Đội 3D Live | Thêm lượt Pendulum với bộ lọc khác tên hoặc triệu hồi ngay giữa lúc giải quyết. |
| VT16 Graduation | Sự kiện về Extra Deck ngửa và lọc lá khác tên lá vừa rời sân. |
| VT18 Neuro-sama, VT20 Con Rùa Lập Trình | Tự vô hiệu hiệu ứng gây sát thương đầu tiên mỗi lượt, sau đó mới đưa lá hồi sinh đích danh Neuro-sama vào bộ bài. |
| VT22 Unicorn | Cần làm rõ cửa sổ vô hiệu Dung hợp. Triệu hồi do Phép Dung hợp giải quyết không có cửa sổ chèn Bẫy vào giữa hiệu ứng. |

### 33 · Wrapped (25/25 lá)

Đã đưa cả năm quái Xyz và 20 lá Main Deck vào kho game. Playtest lấy hiệu ứng Wrapped từ `CARD_DB`. Có test tháo The Deep Diver để hồi sinh The Nomad và kiểm tra các mức 600 LP, 1000 ATK đã duyệt.

Lượt playtest sau VTuber và Wrapped hoàn tất 2.000/2.000 ván ở seed `120001–122000`, tổng 702.771 nước đi, phủ 41 nhóm bộ bài và cả sáu kiểu triệu hồi. Không thấy ván lỗi hoặc kẹt. Wrapped có 1.123 lần triệu hồi Xyz và 1.405 lần tháo nguyên liệu.

### 21 · Bóng Đá Việt (20/25 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| BD3 Siêu Phẩm Giữa Trời Tuyết Trắng Thường Châu, BD-E2 Đội Tuyển Vô Địch AFF | Gắn hiệu ứng thưởng Bàn Thắng lên đúng quái đã được tăng ATK trong lượt đó. |
| BD4 Đứng Hình Tránh Việt Vị | Chặn chọn mục tiêu từ cả hai bên và duy trì riêng lệnh cấm tấn công đến hết lượt kế tiếp của người dùng lá. |
| BD8 Thầy Park Xem Trộm VAR | Xác định hiệu ứng đang chờ có thực sự phá quái Bóng Đá, kể cả phá không chọn mục tiêu và có điều kiện. |
| BD16 Loạt Sút Luân Lưu | So kết quả hai lượt tung xu độc lập và phân nhánh thắng, thua, hoà. |

### 19 · HoYoverse (22/34 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| HY1 Khai Phá Giả Lục Thùng Rác | Loại lá giới hạn một bản khỏi tìm kiếm và khoá kích hoạt Phép theo tên vừa lấy. |
| HY3 Mommy Kafka, HY7 Ông Nội Welt | Dùng quái đối thủ làm nguyên liệu Synchro theo điều kiện và thủ tục triệu hồi thường không tế theo thế sân. |
| HY9 Đi Đánh Bạc Thôi | Chỉ tính tag Brainrot trong hiệu ứng liên quan tới tung đồng xu. |
| HY16 Tiệm Băng Đĩa Random Play | Cho xem lá trên tay, tìm quái cùng sao khác tên, rồi xáo đúng lá đã cho xem. |
| HY17 Ellen Joe Muốn Tan Ca | So tư thế quái đỡ đòn khi tính sát thương và theo dõi quái đã tấn công khi đến End Phase. |
| HY21 Kiến Thức Kì Quái Đã Được Thêm Vào, HY29 Dr. Ratio: Đồ Ngốc | Xét loại các lá thật sự đã bị loại bỏ, chọn nơi nhận Tín chỉ và lọc ATK tương đối với cả sân HoYo. |
| HY26 Ruan Mei | Tăng ATK lâu dài cho quái Synchro được gọi khi Ruan Mei có mặt hoặc được dùng làm nguyên liệu. |
| HY-E1 Kafka, Thợ Săn Stellaron | Bắt buộc tấn công nếu có thể và giữ hiệu lực đến cuối lượt kế tiếp của đối thủ. |
| HY-E3 Firefly, SAM | Hẹn trừ LP ở End Phase theo từng lần dùng hiệu ứng, kể cả khi lá nguồn đã rời sân. |
| HY-E4 Ẩm Nguyệt | Theo dõi từng quái đã bị tấn công trong lượt để giới hạn mỗi mục tiêu một lần. |

HY-E5 có dữ liệu hiệu ứng và công thức nguyên liệu theo bảng. Bộ riêng các lá HoYoverse hiện có thiếu tổ hợp đúng 6 sao với Bangboo và các quái `zzz` không phải Tuner.

### 22 · Pokémon (15/26 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| PK2 Who's That Pokémon? | Úp quái bằng hiệu ứng rồi hỏi đối thủ đoán thuộc tính trước khi cho xem. |
| PK3 Ash Mãi Mãi 10 Tuổi, PK15 Kẹo Hiếm | Thay đổi số sao và miễn thay đổi số sao trong mọi thủ tục triệu hồi. |
| PK6 It's Super Effective!, PK7 It's Not Very Effective… | Nhân ATK có điều kiện và giảm hoặc chặn sát thương của đúng đòn đang giải quyết. |
| PK10 Sudowoodo Giả Làm Cây | Bảo vệ quái đang úp và tự lật để chặn đòn trước tính sát thương. |
| PK12 Bóng Rung Ba Lần Rồi Vỡ, PK19 Slowpoke Phản Ứng Chậm | Hẹn trả quái hoặc gây sát thương theo đúng quái liên quan và pha đã ấn định. |
| PK14 Bấm B Huỷ Tiến Hoá | Cần làm rõ cách vô hiệu Nghi lễ vốn diễn ra trong lúc giải quyết hiệu ứng. |
| PK18 Ditto Biến Hình, PK-E2 Hệ Eevee | Đổi tên, chỉ số, thuộc tính hoặc hiệu ứng theo lá được chọn hay nguyên liệu. |

Pikachu Gigantamax mang thuộc tính Ánh sáng như Pikachu. Mewtwo và Dragonite dùng Gió vì bảng Extra Deck không ghi thuộc tính và bảng khắc hệ không quy định hệ Tâm linh hay Rồng riêng.

### 23 · Hallyu (15/25 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| HL2 Visual Của Nhóm | Giới hạn mục tiêu tấn công theo tag Hallyu và tư thế công của lá bảo vệ. |
| HL4 Main Vocal Lên Nốt Cao | Cần cho chọn nguyên liệu trả chi phí từ một Xyz khác. |
| HL5 Main Dancer Nhảy Không Lệch Nhịp, HL8 Fan Cứng Cầm Que Cổ Vũ | Thay lần phá đầu tiên khi nguyên liệu còn gắn và chọn lá đỡ phá từ tay hay sân. |
| HL6 Bias Wrecker, HL7 Oppa, Saranghae ♡ | Dùng tên và số sao của lá vừa trả tay để lọc bộ bài và đổi số sao riêng khi dùng làm nguyên liệu Xyz Hallyu. |
| HL10 Con Trai Chủ Tịch Giả Làm Nhân Viên Mới | Cần làm rõ ý nghĩa tế đúng một Xyz so với Triệu hồi Hiến tế thông thường của quái 6 sao. Lá liên kết Tổng Tài đang tạm ẩn. |
| HL16 Oppa Gangnam Style | Ghi từng quái bị tấn công để mỗi quái chỉ được chọn một lần và cấm tấn công trực tiếp. |
| HL19 Ăn Mì Gói Rồi Hãy Về?, HL20 Nắm Cổ Tay Kéo Đi | Hẹn bốc bài theo số lần đối thủ tấn công, hoặc đổi mục tiêu của một đòn đang diễn ra và giảm 500 ATK. |

Giữ giới hạn hai bản Comeback! và điều kiện Daesang chỉ lên từ All-Kill. Đường đi từ hạng 4 đến hạng 7 cần dùng lại Comeback! hoặc bắt đầu ở hạng cao hơn.


### 25 · Streamer (14/25 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| GS2 Lee Sin Solo Tryndamere, GS3 Susan 0175, GS4 Tú Ơi Cứu Anh Ba | So ATK trong đúng Damage Step, bốc khi thay phá lần đầu, hoặc giữ bảo vệ cho đúng đòn hiện tại. |
| GS5 Tôi Nói Thật Với Các Bạn | Loại của lá gửi xuống mộ trở thành điều kiện chọn lá lấy lại. |
| GS9 Lót Chuột Pelu — Biết Chọn Ai Đây? | Đối thủ chọn phần thưởng của hiệu ứng Trang bị và lượt tăng ATK kết thúc cùng Pha Chiến đấu. |
| GS14 Nước Mắt MSI 2019 | So ATK gốc của hai quái trong sự kiện phá bởi chiến đấu. |
| GS15 Để Tôi Kể Cho Các Ông Nghe | Chọn trong ba lá đỉnh bộ và tự xếp thứ tự các lá còn lại xuống đáy. |
| GS19 Sà Bì Chưởng | Đếm End Phase tính từ lúc kích hoạt chính lá Duy trì, kể cả khi lá đã được úp sẵn. |
| GS-E1 Bộ Ba Ao Làng | Cần GS5 làm nguyên liệu đích danh, trạng thái C4 và cây hiệu ứng liên kết Mixi, 500BRO. |
| GS-E2 Thầy Ba Xin Pelu Đừng Phán Nữa | Khoá kích hoạt mọi hiệu ứng đối thủ theo một loại lá vừa tuyên bố. |
| GS-E5 Rap God Fast Flow | Cho đúng một đòn bổ sung dựa vào lần kích hoạt Phép Nhanh trong lượt. |


### 24 · Naruto (19/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| NR3 Rock Lee Tháo Tạ | Theo dõi hai đòn chỉ đánh quái và bắt buộc đổi thế, khoá đổi thế theo lượt sau lần kích hoạt. |
| NR5 Forgive Me Sasuke, Maybe Some Other Time | Hẹn kiểm tra sân ở Standby kế tiếp của đúng người chơi, kể cả sau khi Bẫy về mộ. |
| NR12 Rasengan | Trao hiệu ứng phá đúng quái đã đấu ở cuối Damage Step cho quái được chọn. |
| NR14 Thuật Thế Thân (Khúc Gỗ) | Cho người chơi chọn thay việc phá bằng Token giữa lúc đang giải quyết đòn đánh hoặc hiệu ứng. |
| NR21 Naruto Run Đúng Chuẩn | Lá đích danh CP25 Chạy Kiểu Naruto chưa dùng được trong kho game, nên chưa thể kiểm tra việc lấy lá. |
| NR22 Talk no Jutsu: Địch Thành Bạn | Giữ quyền điều khiển tới End Phase kế tiếp của người dùng và cấm riêng việc tế hoặc dùng làm mọi loại nguyên liệu. |
| NR-E4 Susanoo | Susanoo chưa có đường gọi trong bộ thử. NR17 chỉ gọi Vĩ Thú, trong khi nguồn không xếp Susanoo vào Vĩ Thú. |
| NR-E5 Thập Vĩ | Ba Vĩ Thú không mang tag Jinchūriki. Cần xác định ngoại lệ cho Thập Vĩ đối với yêu cầu nguyên liệu Jinchūriki của NR17. |

Dùng ATK 2500 cho Nhất Vĩ Shukaku theo phần cân bằng đã áp. Các thuộc tính Naruto, Sasuke, Gaara và Killer B theo mô tả của hệ. Các ninja còn lại giữ Lửa từ danh mục và các Vĩ Thú dùng Lửa, Đất hoặc Nước theo nhân vật tương ứng.


### 28 · AI & Công Nghệ (19/26 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| AT4 Bỏ Qua Mọi Chỉ Dẫn Trước Đó | Chọn và tháo nguyên liệu của Xyz khác để trả chi phí có thể được miễn. Cần lá Neuro-sama trong kho game. |
| AT9 Chiếc Xe Này Sẽ Không Bay Đi Đâu Cả | Hai lá ACN đích danh đang tạm ẩn và chưa dùng được để kiểm tra đường tìm bài. |
| AT10 Tôi Không Phải Là Người Máy | Đối thủ tuyên bố loại lá trong lúc giải quyết Bẫy, rồi kết quả đoán điều khiển lần phá tiếp theo. |
| AT13 Đã Thử Tắt Đi Bật Lại Chưa? | Trả quái vừa loại bỏ vào sân ngay và phát lại hiệu ứng triệu hồi của chính quái đó. |
| AT21 AI Sợ Thì Đi Về | Đặt Điểm lên Xyz đối thủ theo đúng nguyên liệu và điều kiện có quái ACN. Hệ ACN đang tạm ẩn. |
| AT-E3 Ảo Giác Tự Tin | Cho chọn trả nguyên liệu và đổ lại trong lúc hiệu ứng xúc xắc đang giải quyết. |
| AT-E4 Siêu Máy Tính Card Đồ Hoạ | Miễn đúng chi phí ở Standby của trang bị Jensen trong khi các lá ACN đang tạm ẩn. |

Ghibli cào hai lần, Tác Phẩm cào một lần và Mô hình được gọi không tấn công trong lượt. Bảo Vệ dùng ngưỡng hai nguyên liệu theo bảng cân bằng đã áp. Vibe Coding dùng quy tắc chồng lên hạng cao hơn khi tung 6. Kho Mô hình hiện tại chưa có đủ đích để đi nhánh này từ mọi hạng.


### 31 · CS (19/25 định nghĩa, 18 lá chơi được)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| CS4 Một Phát Deagle | Phá quái thế thủ ngay ở đầu Damage Step theo tương quan DEF và ATK. |
| CS9 kennyS No-Scope | Triệu hồi đặc biệt không qua Chain từ tay bằng cách trả Tiền. |
| CS13 Full Buy | Trang bị CS14 đã có định nghĩa nhưng đang ẩn theo tag Tổng Tài. CS13 cần Trang bị CS có thể lấy được trong game. |
| CS15 Mở Case: Knife Pls | Cho chọn trong ba lá đỉnh bộ rồi xáo đúng phần còn lại. |
| CS18 Ninja Defuse | Nhận biết cả hiệu ứng đặt và bỏ C4 trước khi giải quyết để vô hiệu đúng link trong chain. |
| CS20 Fnatic Manager Here, Please Delete This | So hai mục tiêu cùng lúc và trao bảo vệ đúng quái có ATK cao hơn, kèm xử lý ATK hoà. |

Tiền nằm trên Dust 2 và quái Link CS, trần 10 trên toàn sân. Global Elite vẫn có thể Triệu hồi Hiến tế theo thủ tục thường khi đủ điều kiện. VAC Ban chỉ phản hồi lần kích hoạt thứ ba theo chữ hiệu ứng.


### 27 · Khối · Minecraft & Roblox (18/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| MC4 Đây Là… Nether | Hẹn trả quái ở Standby kế tiếp của chính người dùng và Đào khi đúng lá đó trở về. |
| MC5 Xô Nước… THẢ! | Đưa sát thương của đúng đòn đang tính về 0 trước khi trừ LP. |
| MC7 Đã Xoá Herobrine | Triệu hồi đặc biệt không qua Chain từ tay và cấm Triệu hồi Thường cho riêng lá này. |
| MC10 Đừng Bao Giờ Đào Thẳng Xuống | Lật lá đầu bộ, trừ LP theo loại lá rồi đưa chính lá đó xuống đáy. |
| MC15 Vật Tổ Bất Tử | Dùng Phép Trang bị thay cho lần phá đầu tiên của quái được trang bị và hồi LP sau thay thế. |
| MC16 Oof | Đếm từng quái bị phá trong một bước chiến đấu và gây mất LP cho đúng chủ của từng lá. |
| MC17 Noob Vàng | Dùng một bản Noob như hai nguyên liệu Dung hợp khác nhau trong cùng tổ hợp. |
| MC20 Trộm Brainrot Về Căn Cứ | Cấm mọi cách tế và dùng quái bị cướp làm nguyên liệu, đồng thời cho chọn cả hai nhánh khi đủ điều kiện. |
| MC22 Obby | Hỏi đối thủ trả LP ở cửa sổ tấn công, nếu họ từ chối thì vô hiệu đúng đòn đó. |

Bàn Chế Tạo giữ tối đa 10 Khoáng. Tổ hợp Dung hợp có thể dùng ít hơn một lá nếu trả 3 Khoáng. Wither cần đủ bốn quái thực, có Lửa hoặc Bóng tối, và loại Token cùng Noob Vàng. Gà Dung Nham mang Lửa theo dòng combo đã ghi.


### 32 · Khối · Ngày và đêm (24/26 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| MN9 Rơi Vào Lava Mất Hết Đồ | Giữ danh sách các Trang bị gắn vào đúng quái tấn công trước khi phá quái, rồi loại bỏ các lá đó khỏi mộ. |
| MN16 2b2t — Server Không Luật Lệ | Hỏi người đang có Standby Phase chọn phá lá của mình hay mất LP, gồm cả lượt đối thủ của người điều khiển. |

Dùng chung Token Khối Đất và Bàn Chế Tạo của 27. Thay phiên Ban Ngày và Ban Đêm bằng cách đặt ngửa, nên lượt đổi tự động không tính là kích hoạt lá Phép.


### 26 · Truyện Tranh Mạng (14/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| TB2 Nghe Lời Thỏ, Kiếp Này Coi Như Bỏ, TB3 Nói Lại Xem Nào | Sửa mục tiêu của link đang chờ, đổi nơi lá đi sau khi giải quyết và khóa lần kích hoạt theo tên xuyên lượt. |
| TB4 Đáng Ăn Đòn | Theo dõi quái đã kích hoạt hiệu ứng trong lượt và cấp đòn phụ chỉ nhắm đúng một mục tiêu. |
| TB6 Muốn Bùng Cháy, TB11 Thỏ Bảy Màu Và Những Người Nghĩ Nó Là Bạn, TB20 Hổ Tên Thỏ, Thỏ Tên Hổ, TB21 Ai Rồi Cũng Khác | Đổi thuộc tính, tộc hoặc tên có thời hạn và cập nhật các hiệu ứng dựa trên đặc điểm đã đổi. |
| TB7 Chị Xô | Chuyển mục tiêu một đòn hoặc hiệu ứng đang chờ sang Chị Xô. |
| TB8 Thỏ Bảy Màu Thần Bài Miền Tây | Tag Brainrot chỉ có hiệu lực trong các điều kiện liên quan đến tung đồng xu. |
| TB14 Chiến Tranh Cầu Cá | Hỏi hai người chọn quái riêng, rồi so ATK và giải quyết phá đồng thời khi hoà. |
| TB-E1 Thỏ Bảy Màu Và Én Xanh | Mở lượt đáp bằng Bẫy Câu châm biếm từ tay trong chain đang có hiệu ứng đối thủ. |
| TB-E3 Chị Đậu Đỏ Và Anh Đậu Xanh | Giữ số Standby Phase nguyên liệu Đậu Đỏ đã trải qua trước khi nó rời sân để Dung hợp. |
| TB-E5 Mèo Mốc Và Đồng Bọn | Giữ danh tính nguyên liệu vừa tháo để trả chi phí và kiểm tra đúng tag Mèo. |

Xuất Bản Sách dùng hai Like thay một sao và tối đa nửa số sao cần. Gọi Vốn có thể lách yêu cầu Phép Nghi lễ cho quái trên tay. Quái ở mộ vẫn phải từng được Triệu hồi Nghi lễ đúng cách.


### 29 · Murica (18/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| US6 Florida Man, US16 Burger King Foot Lettuce, US17 Storm Area 51: Họ Không Thể Cản Tất Cả Chúng Ta | Các nhánh cấm Hiến tế, cấm dùng làm nguyên liệu hoặc khoá Extra Deck theo hệ cần kiểm tra ở mọi thủ tục triệu hồi. |
| US9 FREEDOM!, US-E1 Đại Bàng Tự Do | FREEDOM! phải nhận ra đúng Phép/Bẫy đang cấm triệu hồi, tấn công hoặc kích hoạt để thưởng bốc bài. |
| US10 Đơn Vị Tự Do | Mỗi mục tiêu cần được chọn riêng hệ số nhân hoặc chia trong cùng một hiệu ứng. |
| US12 Mọi Thứ Đều To Hơn Ở Texas | Tăng Level hiệu lực của mọi quái Murica được điều khiển và dùng con số đó trong mọi luật liên quan. |
| US22 Bạn Muốn Tip Bao Nhiêu? | Hỏi đối thủ trả LP trong cửa sổ phản hồi rồi vô hiệu đúng hiệu ứng Phép nếu họ từ chối. |
| US-E3 Grimace Shake | Đặt quái ngửa sang thế thủ úp, gỡ Trang bị và xử lý các trạng thái phụ thuộc vào việc ngửa. |

Hoá Đơn lưu trên từng người chơi và tính lãi khi vào End Phase. Đồng Hồ Nợ Quốc Gia chặn khoản lãi này khi hiệu ứng còn hiệu lực. Bản Đổi Đơn Vị lấy ATK hiện tại và làm tròn xuống bội số 100. Chuối giữ Level 1 ngoài thủ tục Synchro Murica.


### 30 · Liên Minh (22/27 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| LL5 ff 15 | Cần đếm số quái thực sự gửi được và ngăn mọi sát thương từ một người chơi đến hết lượt. |
| LL6 Report Jungle | Cần triệu hồi từ Deck ở thế úp và lấy lại lượng sát thương từ đúng sự kiện chiến đấu. |
| LL8 Kéo Trượt Rồi | Cần ép cả bên chọn một mục tiêu tấn công và kiểm ở End Phase xem mục tiêu ấy đã bị phá chưa. |
| LL12 Code Mì Ống Của Riot | Cần áp đồng xu cho lần kích hoạt đầu của từng bên và theo dõi ba Standby kể từ lúc kích hoạt. |
| LL17 Mua Mắt Đi! | Cần cho riêng người điều khiển xem quái úp liên tục và bỏ phần ATK cộng cho quái vừa lật trong Battle Phase. |

Darius dùng hai vật tế theo combo Farm rồi tế. Đồ Doran lấy hiệu ứng ở dòng LL11, dòng đó không ghi số Vàng phải trả.


### 18 · Genshin (29/32 định nghĩa, 28 lá chơi được)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| GI6 Hợp Đồng Của Morax | Cần lưu loại lá đã tuyên bố cho mỗi bản Hợp Đồng và đếm đúng lần kích hoạt thứ hai của loại đó. |
| GI10 Nahida Biết Hết Lore | Cần cho riêng một người xem toàn bộ tay đối thủ trước khi đặt Dấu Thảo. |
| GI20 Genshin Không Phải Bản Sao Zelda | Cần lựa chọn quái mình theo cấp của quái vừa triệu hồi và lấy ATK của đúng quái trong sự kiện. |

Cầu Nguyện gắn trùng theo tên nguyên liệu Xyz. Dấu từ hai nguyên tố khác nhau bị tiêu thụ, nếu cặp có trong bảng thì áp phản ứng tương ứng. Nếu Phong và Nham gặp nhau, dùng phản ứng của nguyên tố vừa gắn. Quá Tải phá sau tính sát thương của đòn đang diễn ra, hoặc phá ngay nếu không có đòn tương ứng. Slime chọn nguyên tố khi được triệu hồi, nên định nghĩa không gán thuộc tính cố định. GI21 có định nghĩa và đang ẩn theo tag Tổng Tài.


### 20 · Lướt Reels (25/35 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| RL8 Tôi Không Thể Tin Vào Video Trên Reels Được Nữa | Cần lọc theo lần triệu hồi đặc biệt và chỉ loại phần tăng chỉ số trên một lá. |
| RL12 Tiktok Đang Dần Trở Thành Instagram | Cần cập nhật Level hiện tại của lá qua các cách triệu hồi, bộ lọc và trạng thái hiển thị. |
| RL13 Những Ngôn Ngữ Instagram Dễ Hiểu Mà Không Cần Nói Ra | Cần cho riêng người xem biết một lá tay ngẫu nhiên của đối thủ và khóa đúng bản đó. |
| RL18 Kẻ Điên Nào Đã Làm Ra Những Game Tiktok Này? | Cần lật đồng thời hai đỉnh bộ, so cấp và ghép nhánh Lướt với việc đưa cả hai lá xuống đáy. |
| RL19 Những Thứ Hài Tới Mức Khiến Bạn Không Biết Phải Đặt Tiêu Đề Cho Video Là Gì | Cần bỏ tên của một lá trong mọi phép so tên đến hết lượt. |
| RL20 Hình Phạt Cho Kẻ Thâu Đêm Xem Tiktok | Cần đếm lần thêm bài theo sự kiện ngoài Draw Phase và thay đúng một lần bốc bắt buộc. |
| RL21 Tôi Đã Hối Hận Khi Dùng Instagram, RL22 Đừng Dùng Instagram Việt Nam… | Cần thay thế đích di chuyển trước khi quái vào mộ hoặc lá từ Deck lên tay. Thêm chi phí chọn một trong hai loại cho RL22. |
| RL25 Meme Mà Sẽ Khiến Cho Kênh Bạn Bay Màu (Đúng Theo Nghĩa Đen) | Cần lưu các bản đã được triệu hồi trong lượt và chặn chúng khỏi mọi nhóm nguyên liệu qua lượt kế tiếp. |
| RL26 Video Này Rất Meme Chỉ Là Tôi Không Chứng Minh Được Điều Đó | Cần hỏi đối thủ lật lá úp hoặc trả LP, gồm cả xử lý Phép/Bẫy lộ mặt. |

Lá được chọn để dùng hiệu ứng ở lại trên đỉnh bộ nếu hiệu ứng đó không di chuyển nó. Bài kiểm Synchro dùng Tuner 2 sao, Nhà Ráng Tạo 4 sao và Clip Ngắn 1 sao để gọi quái 7 sao. Dòng combo ví dụ cho quái 5 sao cần đổi cấp trước khi gọi.


### ce1 · Bổ sung chín hệ (43/54 lá)

| Lá chờ | Cơ chế còn thiếu |
|---|---|
| CE1-BR5 Khoá Căn Cứ | Cần mở nhóm nguyên liệu từ vùng loại bỏ cho đúng một lần Dung hợp tiếp xúc và khóa đồng thời trả về tay cùng chiếm quyền. |
| CE1-MM-E1 Mèo Chonky Ngồi Lên Ghế Sếp | Cần thay sự kiện bị phá bằng loại bỏ tạm, gồm cả chiến đấu, rồi giữ lịch trả về đúng bản lá. |
| CE1-SV4 Cô Ơi Cho Em Chép Kịp | Cần đưa một Phép Nhanh từ tay vào chính chain đang giải quyết theo thời điểm đặc biệt của lá này. |
| CE1-TT4 Mang Thai Bỏ Trốn | Cần theo dõi đúng lá đã về tay qua hai Standby của chủ và xác nhận lá chưa đổi vùng trước khi gọi lại. |
| CE1-MX2 Tộc Trưởng Nhảy Dù | Cần chọn ô quái khi giải quyết Phép Nhanh và giảm riêng sát thương của lá vừa gọi. |
| CE1-CKG3 Bạn Đã Đoán Đúng | Cần xem riêng một lá úp trong lúc giải quyết và so loại với lựa chọn đã tuyên bố. |
| CE1-F1-2 Valtteri, It's James | Cần trần ATK động theo mức ATK cao nhất của các quái F1 khác. |
| CE1-F1-4 Rain Master | Cần để Lốp Cứng đồng thời có hiệu ứng Lốp Mềm mà bỏ giới hạn mòn của nó. |
| CE1-F1-E1 Đội Đua Hai Tay Đua | Cần chụp ô được mũi tên Link trỏ tới tại thời điểm quái bị phá. |
| CE1-VT2 Peanuts Peanuts | Cần thay đúng lượng sát thương khi giải quyết chain bằng hồi LP mà vẫn giữ các vế còn lại. |
| CE1-VT-E1 Evil Neuro | Cần mở đúng lượt dùng thứ hai cho Filtered. của Neuro-sama, lá gốc còn chờ ở expansion-17. |

## Task 23 · Kiểm kê lúc bắt đầu

Hai lượt 13a và 13b để lại 557 mã lá trong bảng chờ. Bảng dưới đếm mỗi mã một lần theo nhóm cơ chế chính trong ghi chú. Một lá có thể còn phụ thuộc vào cơ chế của nhóm khác. Các mục dành cho hai hệ tạm ẩn được xử lý sau cùng.

| Nhóm cơ chế | Mã chờ ban đầu |
|---|---:|
| Vật liệu, Token, triệu hồi và trang bị | 144 |
| Chiến đấu, chỉ số và bảo vệ | 118 |
| Sự kiện, hẹn giờ và thay thế | 75 |
| Lựa chọn, thông tin ẩn và thao tác bộ bài | 70 |
| Quyền kích hoạt và giới hạn triệu hồi | 50 |
| Tổng Tài, ACN | 42 |
| C4, quái úp và Dung hợp 500BRO | 33 |
| Dấu, counter và tài nguyên theo lá | 25 |
| **Tổng** | **557** |

Đối chiếu ID trong kho bài với `CARD_DB` tại `8ed1731` ghi nhận **709/1.289 lá đang hiện có định nghĩa chạy**. Trong 580 lá đang hiện còn thiếu, 61 lá thuộc bộ gốc. Bảng chờ 557 mã ở trên chỉ tính dữ liệu mở rộng, gồm cả hai hệ đang ẩn. Dùng ID của kho đang hiện để kiểm tra mốc 100%.

### Đợt C4 và quái úp 500BRO

| Hệ | Thêm định nghĩa | Mã xử lý | Còn chờ trong file |
|---|---:|---|---:|
| 500BRO (`14`) | 21 | 5B1–7, 5B10–16, 5B18, 5B20, 5B26, 5B-E1–E4 | 8 |
| CS (`31`) | 1 | CS18 Ninja Defuse | 5 |

- C4 có thể nằm trên cả lá úp và Token. Mốc 3 C4 phá lá ngay trong lần xử lý đang diễn ra. Sự kiện phá ghi số counter trước khi lá rời sân để Studio 500Bros và Người Mìn Phát Nổ nhận đúng sự kiện.
- Gỡ C4 dùng thao tác **Kích hoạt** trên lá đang mang C4 ở Pha Chính. Thao tác luật trả 500 LP và bỏ toàn bộ C4 trên lá đó. Cài Bom có một lựa chọn khóa thao tác này trong lượt.
- **Rush B Không Dừng** nhận riêng sự kiện Triệu hồi Lật. **Giữ Site** đưa quái vào thế thủ úp rồi chuyển đòn đang đánh sang quái đó. [Luật về Triệu hồi Lật và Triệu hồi Đặc biệt](https://www.yugioh-card.com/ygo_cms/ygo/all/uploads/Rulebook_v9_en.pdf#page=25)
- **Ninja Defuse** chặn ngay mắt xích khai báo đặt hoặc bỏ C4. Viết lại thời điểm phản hồi để có thể vô hiệu trước khi C4 được đặt.
- Tám lá 500BRO đang hiện còn cần cơ chế riêng. 5B17 đếm Token thực sự bị phá và nhận đúng Gà Chiên sau khi Token biến mất. 5B19 đổi người nhận hồi LP trong mắt xích. 5B21 chiến đấu bằng hiệu ứng. 5B22 hẹn hồi sinh úp. 5B23 cần quy tắc cho Token. 5B27 cần cho một người xem lá úp. 5B-E5 cần thêm nguyên liệu Dung hợp ngoài số tối thiểu. 5B-E6 giới hạn từng lựa chọn một lần mỗi ván. Hai mã 5B24 và 5B29 nằm trong danh sách ẩn của `f7adae1`.
- Đối chiếu bản sao `0df6a0f` với các tệp của đợt này cho kết quả **731/1.287 lá đang hiện nạp được**, gồm **25/33** lá 500BRO. Bộ test đạt 916 bài, bỏ qua 2 bài mô phỏng opt-in. Typecheck và build Pages đạt trên bản sao.
- Dải seed `120001–122000` hoàn tất **2.000/2.000 ván** và 809.936 nước đi ở cấu hình trước khi đổi danh sách ẩn. Ván dài nhất có 904 nước. Vitest báo quá giới hạn 15 phút sau khi lượt gộp đã xuất kết quả. Đối chiếu bản cuối cho thấy 1.912 cấu hình ván giống hệt và 88 cấu hình thay đổi. Đã chạy lại đủ 88 ván thay đổi với cùng các phép kiểm. Cả 2.000 seed của bản cuối đều có kết quả hoàn tất và không ghi lỗi hay kẹt.

### Đợt Level và số lượng nguyên liệu Xyz

- Nạp 11 lá dùng Level hoặc nguyên liệu theo hệ gồm RP4, CP12, DO11, CKG10, CKG11, PJ5, RL12, PK3, PK15, HL7 và US12. Các bộ lọc số sao, Synchro, Xyz và Nghi lễ dùng Level hiệu lực của quái. Level tạm hết hạn hoặc mất khi lá úp lại hay rời sân.
- Tám lá dùng lại cơ chế có sẵn gồm Brainrot 10, LC5, PN9, PN12, PN27, BR-22, CP17 và DO1. Đèn Pin Thu Nhỏ chọn quái có Level. Mèo Cầu Vồng Bánh Quy quay về ở End Phase.
- Sau đợt C4 (`f61f5be`) và đợt này, **750/1.287 lá đang hiện nạp được**. Bản sao kiểm đạt 919 test, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đều đạt.
- Bốn dải seed `120001–122000` qua đủ **2.000/2.000 ván**, 804.218 nước và 75 nhóm bộ bài. Có đủ sáu kiểu triệu hồi. Ván dài nhất có 887 nước. Không ghi nhận ván lỗi hay kẹt.

Trong 43 định nghĩa có 38 lá trong kho chơi và 5 lá Tổng Tài được kiểm bằng kịch bản riêng khi hệ còn ẩn. Gánh Team Valorant nhận đúng hai tên Bẫy. CKG18 còn chờ định nghĩa trong hệ CKG gốc. Pit Stop xóa counter Vòng ở các Trang bị Lốp, hiệu ứng tự sinh Vòng của Lốp còn chờ trong hệ F1 gốc.

### Đợt lá bộ gốc V1

- Nạp lại 35 lá V1 bằng định nghĩa hợp lệ, đối chiếu từng ID với tập bài gốc. Năm bài kiểm tra hành vi chạy qua các thao tác bình thường của ván đấu: vô hiệu Phép, phá quái trong lần triệu hồi bị vô hiệu, bỏ bài do sát thương chiến đấu, chặn kích hoạt từ mộ và đánh dấu quái không thể tấn công sau khi hồi sinh. Có kiểm tra riêng cho phép cộng nhiều lần hồi LP trong một nhóm sự kiện.
- Kiểm kê trên bản sao `9a0930d` có các tệp của đợt này cho kết quả **785/1.186 lá đang hiện**, còn 401 lá, trong đó 24 lá thuộc V1. Mẫu số thay đổi do cập nhật danh sách ẩn tại `dd88b1d`. Bỏ bản nháp Quán Nhậu Vỉa Hè vì ID đã nằm trong danh sách ẩn.
- Bộ test đạt 928 bài, bỏ qua 2 bài mô phỏng opt-in ở lượt mặc định. Typecheck và build Pages đều đạt. Bốn dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 815.477 nước đi, 75 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 887 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt hiệu ứng hẹn pha và Token

- Nạp 19 lá gồm N7, N13, N19, PN26, RP3, CP31, TN8, MX1, F1-20, DD7, DD8, 5B22, 5B23, HY17, HY-E3, PK19, NR5, Sen Hầu Hạ và Hoàng Thượng. Hiệu ứng hẹn theo Pha Chuẩn bị hoặc Pha Kết thúc giữ lần di chuyển của mục tiêu. Remember November kiểm đúng Pha Chuẩn bị thứ hai và kiểm lá Phép còn ngửa ở lần đặt gốc.
- **Tam Thái Tử (5B23)** gọi Token thế thủ ngửa theo luật Token. Token vẫn làm nguyên liệu Dung hợp, không thể dùng để hiến tế và được hẹn phá cuối lượt sau. **Tăng 2 Để Hôm Sau (5B22)** chỉ chọn quái 500BRO còn trong mộ từ lần bị phá do chiến đấu trong lượt. [Luật Monster Tokens của Konami](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf#page=27)
- Sau đợt này có **804/1.186 lá đang hiện nạp được**, gồm đủ **27/27** lá 500BRO đang hiện. Còn 382 lá trên toàn kho hiện. Bộ test đạt 934 bài, bỏ qua 2 bài mô phỏng opt-in. Typecheck và build Pages đạt.
- Bốn dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 820.898 nước đi, 75 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 858 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt giới hạn Triệu hồi Đặc biệt

- Nạp 13 lá, gồm sáu lá mở rộng và bảy lá bộ gốc. Giới hạn từ Extra Deck dùng cùng phép kiểm cho Dung hợp, Synchro, Xyz, Link, Pendulum và Triệu hồi bằng hiệu ứng. Kiểm cả lần triệu hồi đã thành công trước khi lá đặt giới hạn được dùng, cùng các lần triệu hồi sau đó trong lượt.
- Tập Hợp Anh Em chỉ chấp nhận lựa chọn quái cùng Level. Điệu Nhảy Hợp Thể lọc đúng hai nguyên liệu cùng Level trong các công thức Dung hợp hợp lệ. Ai Hỏi? khóa đúng lá úp đã chọn tới hết lượt kế tiếp.
- Kiểm kê trên bản sao `a6c0ec6` có các tệp của đợt này cho kết quả **817/1.186 lá đang hiện**, còn 369 lá và 17 lá V1 trong số đó. Bộ test đạt 938 bài, bỏ qua 2 bài mô phỏng opt-in. Typecheck và build Pages đạt.
- Tám dải seed liền nhau từ `120001–122000` hoàn tất **2.000/2.000 ván**, 824.147 nước đi, đủ 75 nhóm bộ bài và sáu kiểu triệu hồi. Ván dài nhất 858 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt sát thương và thay đổi LP

- Nạp 14 lá hiện có. Luồng tính sát thương xử lý chặn, giảm, chuyển người nhận, chia sát thương và đổi sang hồi LP. Phản Dame tính trần theo sát thương đã áp vào đối thủ. Gậy Ông Đập Lưng Ông chuyển vế sát thương trong đúng mắt xích. Mỗi lần sát thương chỉ đi qua một vế chuyển hoặc chia, phần đến người nhận mới vẫn có thể bị giảm hoặc chặn.
- Bing Chilling giữ LP trước thay đổi do hiệu ứng, cả khi Thiêu Đốt tới hạn. Chi phí LP, Hoá Đơn theo luật của hệ và sát thương chiến đấu tiếp tục đi qua luồng riêng. Hai lá khắc hệ Pokémon dùng thuộc tính cùng bộ quy tắc với tính sát thương. Đồng bộ thuộc tính Nước của Slowpoke với dữ liệu Pokémon hiện có.
- Kho hiện có **831/1.186 lá nạp được**, còn 355 lá, gồm 12 lá V1. Bộ test đạt 945 bài, bỏ qua 2 bài mô phỏng opt-in. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 826.245 nước đi, 75 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 930 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt xem, lật và chọn bài

- Nạp 16 lá. Trung Tự, Để Tôi Kể Cho Các Ông Nghe và Mở Case chọn trong ba lá đầu. Lá còn lại được xáo hoặc đưa xuống đáy theo quy tắc từng lá. Test kiểm người xem nhận đúng danh tính bài, còn đối thủ không thấy tên hoặc danh sách lựa chọn của lần xem riêng.
- Khoe Profile giới hạn tìm kiếm bằng Level của lá đã công khai. Tôi Không Phải Là Người Máy trao quyền tuyên bố loại lá cho đối thủ và xét đúng quái vừa được triệu hồi. Các hiệu ứng nhìn lá trên tay có thể khóa lần úp hoặc lần kích hoạt của chính lá nhìn thấy.
- Kho hiện có **847/1.186 lá nạp được**, còn 339 lá, trong đó 12 lá V1. Bộ test đạt 951 bài, bỏ qua 2 bài mô phỏng opt-in. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 817.071 nước đi, 75 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 916 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt counter và sự kiện trên sân

- Nạp 28 lá. Hiệu ứng đọc đúng số counter tại lúc kích hoạt hoặc lúc lá rời sân. Các lá có thể giới hạn số counter Mạng trên quái và bảo vệ quái bằng cách trừ một counter. Ném Dép cho chọn dùng hoặc giữ 3 Donate sau khi hiệu ứng được giải quyết.
- Bổ sung theo dõi lần triệu hồi thành công trong lượt, giữ bài trên tay trước hiệu ứng bắt bỏ của đối thủ và chặn kích hoạt Bẫy khi quái đang tấn công có hiệu ứng tương ứng. Test fuzz bắt được trường hợp Token tấn công biến mất giữa trận đánh. Phép xét quyền kích hoạt kiểm tra quái vẫn còn trên sân trước khi đọc hiệu ứng.
- Kho hiện có **875/1.186 lá nạp được**, còn 311 lá, gồm 10 lá V1. Bộ test đạt 956 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` chạy lại sau bản sửa, hoàn tất **2.000/2.000 ván**, 822.173 nước đi, 76 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 987 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt quy tắc tấn công

- Nạp 24 lá, gồm 3 lá V1. Oppa Gangnam Style nhớ từng quái đã đánh trong lần quái đó có mặt trên sân. Rock Lee có đòn thứ hai chỉ đánh quái và chuyển sang thế thủ cuối lượt. Bẫy Tỏi Chim trả đúng hai quái trong đòn bị vô hiệu. Tộc Trưởng Nhảy Dù cho chọn ô quái trống và tính một nửa sát thương.
- Đòn trực tiếp thêm của Is That Glock? mở sau các đòn thông thường. Multi 21 và Fnatic Manager áp phần hiệu ứng theo ATK cao hơn hoặc thấp hơn khi hai chỉ số khác nhau. Với hai quái bằng ATK, không có quái cao hơn hay thấp hơn. Sudowoodo dùng thuộc tính Đất như dòng loại quái trong thiết kế.
- Kho hiện có **899/1.186 lá nạp được**, còn 287 lá, gồm 7 lá V1. Bộ test đạt 964 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 827.984 nước đi, 76 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 912 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt thủ tục triệu hồi và số lần trong lượt

- Nạp 20 lá, gồm 4 lá V1. Tách số lần Triệu hồi Đặc biệt khỏi số quái được gọi. Hai Token của Gọi Sen tính một lần triệu hồi và hai quái. Một Con Khỉ Đột và Herobrine có thủ tục triệu hồi từ tay với cửa sổ vô hiệu trước khi thành công.
- Phiên Chợ Đông chỉ cho dùng thêm một lần Triệu hồi thường quái tối đa 4 sao. Not Stonks chỉ đếm lá bốc bởi hiệu ứng. Lật Kèo Vương dùng đúng tên nguyên liệu từ sân hoặc Vùng Pendulum. Quạ vỗ đạo chọn một nguyên liệu từ Xyz CKG để trả phí.
- Bấm B, Unicorn và Quạ vỗ đạo phản hồi vào cửa sổ triệu hồi khi có thủ tục gốc. Với Phép Dung hợp hoặc Nghi lễ phù hợp, chúng nối vào kích hoạt dẫn tới triệu hồi. Bài kiểm riêng cho Hachune Miku đã rời mộ, mục tiêu Lật sau tính sát thương, Standby lượt đầu và quyền chọn của đối thủ. [Luật cập nhật năm 2021 của Konami](https://www.yugioh-card.com/en/play/2021_rules_update/)
- Kho hiện có **919/1.186 lá nạp được**, còn 267 lá, gồm 3 lá V1. Bộ test đạt 976 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 826.790 nước đi, 76 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 843 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt chiếm quyền, khóa nguyên liệu và vùng bài

- Nạp 17 lá, gồm Trà Xanh và Phòng Trọ 8 Mét Vuông của V1. Lá bị chiếm bởi Trà Xanh trở về tại End Phase. Phép kiểm nguyên liệu dùng chung cho Dung hợp, Nghi lễ, Synchro, Xyz, Link và Hiến tế. Lá Reels khóa nguyên liệu của các quái đối thủ đã triệu hồi đặc biệt trong lượt, kể cả ở nhiều lần triệu hồi.
- Phòng Trọ chặn đối thủ loại bỏ lá trong mộ chủ sân. Oda Nghỉ Tuần chặn cả hai bên kích hoạt và triệu hồi từ mộ tới hết lượt đối thủ kế tiếp. Box Box giữ Level ở thời điểm trả bài. Đây Là Nether chỉ Đào khi quái về đúng Standby. Bóng Rung trả quái trước khi tính mất LP ở End Phase.
- Kho hiện có **936/1.186 lá nạp được**, còn 250 lá, gồm 1 lá V1. Bộ test đạt 984 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 814.655 nước đi, 77 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 846 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt thay thế khi bị phá

- Nạp 17 lá. Engine xử lý riêng việc ngăn phá và đổi nơi đến của lá đã bị phá. Patapim về bộ rồi cho bốc. Chằn Tinh hạ ATK để giữ mình lần đầu trong lượt. Rolling Girl và Tôi Khó Quá Rồi chuyển vào Vùng Pendulum khi còn ô. Fan Cứng có thể thế thân từ tay. Nguyên liệu Main Dancer bảo vệ Xyz Hallyu một lần mỗi lượt.
- Thi Online chỉ được miễn phá trong đòn vừa lật. Mafuyu tích đủ 3 Gánh Nặng trước khi phá mình và gọi Synchro niigo. Lá được gọi theo cách này vẫn phải tuân theo điều kiện hồi sinh. Bạn Cùng Phòng bảo vệ hai quái khi trên sân có đúng một quái Sinh Viên khác.
- Kho hiện có **953/1.186 lá nạp được**, còn 233 lá, gồm 1 lá V1. Bộ test đạt 991 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 832.376 nước đi, 78 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 855 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt Damage Step và thế thân bằng Token

- Nạp 13 lá, gồm Ae mình cứ thế thôi, lá V1 cuối còn thiếu định nghĩa. Người điều khiển có thể chọn một Token Thằng bạn hoặc bỏ qua khi quái Hội AE sắp bị phá. Bài kiểm bao phủ hiệu ứng trong chuỗi, phá do chiến đấu và C4. Luồng phá của hiệu ứng hẹn pha còn cần nối vào cùng lựa chọn thế thân.
- Thêm mốc bắt đầu, trước tính, sau tính và cuối Damage Step. Một Phát Deagle phá quái thế thủ trước khi tính sát thương. Xô Nước Thả chặn sát thương sắp nhận rồi Đào. Senpai Tax và Nước Mắt MSI so chỉ số của hai quái ngay trước khi lá bị phá đổi vùng.
- Kho hiện có **966/1.186 lá nạp được**, còn 220 lá mở rộng. Bộ test đạt 1.000 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 840.522 nước đi, 79 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 843 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt ghi nhận Chuỗi và ràng buộc mục tiêu

- Nạp 21 lá. Rớt Combo Ở Nốt Cuối xét đúng chuỗi có tối thiểu ba mắt xích và giữ lại các vế khác khi vô hiệu phần bốc. Rep Cuối Giúp Tui và Lãnh Địa theo dõi số mắt xích đã giải quyết. Chuột xét đúng mắt xích liền trước và chỉ tự úp lại khi đứng cuối chuỗi.
- Nhiệt kế lưu đúng bản thể lá đã chọn. Mèo Ngồi Lên Laptop yêu cầu chính người điều khiển chọn lá úp cần vô hiệu. Mở Link-3 Đấu Đồ bằng hai nguyên liệu ghi tên và các ô mũi tên hiện có. Thắng Ngọt SYBAU tính việc gửi Token vào mộ trên chữ lá thành hiến tế, do Token biến mất khi rời sân.
- Kho hiện có **987/1.186 lá nạp được**, còn 199 lá mở rộng. Bộ test đạt 1.006 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 837.277 nước đi, 79 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 843 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt hẹn theo pha và lịch sử LP

- Nạp 19 lá. Shizuku về ở Standby của người điều khiển rồi mới cho bốc. Đám Tang Giả giữ đúng lá đã gửi, kể cả Pendulum đi vào Extra Deck ngửa. Mục Tiêu Nhỏ cộng LP đã mất dù sau đó có hồi. Wubba Lubba Dub Dub chỉ tính sát thương thực nhận trong lượt trước.
- Hiệu ứng phá hẹn End Phase đã hỏi thế thân bằng Token của Ae mình cứ thế thôi. Hai nhánh chọn và bỏ qua đều hoàn tất tác vụ và ghi sự kiện vào pha đúng một lần. Dung Ma Ma dùng lá đã chọn để giảm ATK và tự phá khi lá ấy rời sân. 2b2t giao việc chọn cho người đang có lượt.
- Kho hiện có **1.006/1.186 lá nạp được**, còn 180 lá mở rộng. Bộ test đạt 1.014 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 834.610 nước đi, 79 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 859 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt thứ tự kích hoạt và chuyển sát thương

- Nạp 19 lá. Pitwall, Morax, Code Mì Ống và Neuro-sama xét thứ tự ngay lúc kích hoạt. Tip hỏi chính người chơi vừa kích hoạt Phép. Nhật ký ghi lựa chọn trả LP và bỏ qua vì menu hiện tại dùng nhãn theo số. Kermit chặn phần sát thương nhằm vào cả hai và bốc tối đa hai lần khi đối thủ tự mất LP do hiệu ứng của họ.
- We Are Checking lưu mắt xích có đủ chi phí, mục tiêu và chế độ, rồi giải quyết cả hiệu ứng tại End Phase. Lựa chọn còn thiếu được hỏi ở End Phase. Quái đã rời sân thì mắt xích bị huỷ. Peanuts chuyển riêng các vế sát thương thành hồi LP.
- Kho hiện có **1.025/1.186 lá nạp được**, còn 161 lá mở rộng. Lượt đầu phát hiện ba lỗi tương thích về sự kiện sát thương, Stonks, Ban Ngày/Ban Đêm. Lượt chạy lại đạt 1.021 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 833.301 nước đi, 79 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 859 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt Stand và dừng thời gian

- Nạp 27 lá mã JJ. Stand dùng chung giới hạn gắn từ tay một lần mỗi lượt, mỗi Người dùng mang tối đa một Stand. Link Stand dùng đúng Người dùng cùng Stand đang gắn và gửi cả hai làm nguyên liệu. ORA và Star Platinum xét lượt tấn công thứ hai. Dojyaaa~n cho chọn quái cùng tên từ bộ để đổi Người dùng, hoặc dùng luật Stand thế thân khi bỏ qua.
- Toki wo Tomare khoá kích hoạt tới hết Battle Phase, giữ trần 4.000 sát thương chiến đấu trong lượt và đặt lịch bỏ Battle Phase kế tiếp của người dùng. Khi Killer Queen gắn vào Kira, chọn tối đa hai lá trong cùng lần đặt Bom để giữ giới hạn mỗi lượt. Bites the Dust triệu hồi lại quái đã bị phá trong lượt và trả các quái đối thủ vừa triệu hồi về đúng vùng.
- Kho hiện có **1.052/1.186 lá nạp được**, còn 134 lá mở rộng. Bộ test đạt 1.027 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 830.049 nước đi, 80 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 840 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt Truy nã, Trái Ác Quỷ và mũi tên One Piece

- Nạp 18 lá, gồm các lá One Piece còn chờ và Kiếm Sĩ Lạc Đường. Truy nã cộng ATK thống nhất. Thành viên được đếm theo tên nhân vật, kể cả Kiếm Sĩ Lạc Đường khi có Nothing Happened. Kiếm Sĩ Lạc Đường trao việc chọn đích tấn công cho đối thủ.
- Luật Sợ nước tắt phần thưởng của Trái Ác Quỷ và trừ 500 ATK trong Damage Step khi đấu quái Nước. Gắn trái thứ hai gây phá. Nika nhận nguyên Truy nã từ lá dùng nâng cấp và cho chọn từng chữ số của mức ATK. Bài kiểm nâng cấp dùng Gear Fourth dựng trong fixture vì mã OP-E2 nằm trong danh sách loại. Đường triệu hồi Nika bằng bốn thành viên dùng được trong kho chơi.
- Kho hiện có **1.070/1.186 lá nạp được**, còn 116 lá mở rộng. Bộ test đạt 1.033 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 825.389 nước đi, 81 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 837 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt tay bài, khóa tên và chỉ số

- Nạp 24 định nghĩa mới. Mở Cửa, FBI Đây! xác định đúng lá thứ hai từ bộ lên tay và trả lá đã loại bỏ úp ở End Phase. Hình Phạt Thâu Đêm đếm riêng ngoài Draw Phase. Chết Xã Hội, Rơi Não và Khai Phá Giả áp khóa theo tên. Lá Sangtraan hỏi kín từng người và chỉ bốc khi hai câu trả lời trùng nhau.
- Đưa lại Cocogoat Tăng Ca và Skin Dao Giá Bằng Một Căn Nhà vào kho chơi theo hệ chính. Tag Tổng Tài của hai lá vẫn có hiệu lực trong luật. Trí Tưởng Tượng làm tròn xuống khi chia đôi chỉ số của Token. Khi đối thủ chọn cho xem Phép/Bẫy úp của Video Này Rất Meme, lá được công khai thông tin. Nếu là quái, nó chuyển sang thủ ngửa.
- Kho hiện có **1.096/1.186 lá nạp được**, còn 90 lá mở rộng. Bộ test đạt 1.038 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 824.993 nước đi, 81 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 837 nước. Không ghi nhận ván lỗi hoặc kẹt.

### Đợt nhận dạng lá, thuộc tính và hiệu ứng sao chép

- Nạp 25 lá. Ditto nhận tên, chỉ số và hiệu ứng đã sao chép, rồi trả lại khi hết lượt. Hổ Tên Thỏ đổi đồng thời tên, thuộc tính và tộc của đúng hai quái. Ai Rồi Cũng Khác cho chọn thuộc tính hoặc một tộc đã có trong kho. Hỏi Câu giữ vô hiệu trên đúng mục tiêu khi quái mang hiệu ứng còn ngửa.
- Bài Bẫy Của Tao dùng thông tin thế úp và bên gây ra lúc rời sân để quyết định kích hoạt. Doog bảo vệ quái đang tấn công khỏi bị Bẫy chọn. Chi phí tháo nguyên liệu giữ thông tin tên lá đã tháo để Mèo Mốc xử lý phần bốc.
- Kho hiện có **1.121/1.186 lá nạp được**, còn 65 lá mở rộng. Bộ test đạt 1.043 bài, bỏ qua 2 bài mô phỏng opt-in trong lượt mặc định. Typecheck và build Pages đạt.
- Tám dải seed `120001–122000` hoàn tất **2.000/2.000 ván**, 831.132 nước đi, 81 nhóm bộ bài và đủ sáu kiểu triệu hồi. Ván dài nhất 837 nước. Không ghi nhận ván lỗi hoặc kẹt.

### 23 · Đợt 21 — Nhịp, Pit Stop và thế thân

| Cơ chế | Mã | Số lá |
| --- | --- | ---: |
| Thế thân có lựa chọn, miễn hiệu ứng theo loại, lốp mưa, giới hạn ATK | F1-10, F1-12, F1-21, F1-22, F1-26, F1-29, CE1-F1-2, CE1-F1-4 | 8 |
| Nhịp, dùng thêm Pendulum từ mộ, đổi mục tiêu tấn công, giữ tên hoặc cặp mục tiêu | 12 mã Vocaloid trong `rhythm-and-racing.json` | 12 |

- Servant of Evil hỏi chọn Len hoặc bỏ qua trước khi Rin bị phá. Len Pendulum trên sân chuyển lên Extra Deck ngửa. Lệnh thay thế dùng lá đã úp đủ lượt và giải quyết ngay tại lúc thay thế. Luka chỉ thêm một quái từ mộ vào nhóm Pendulum đã chọn từ tay hoặc Extra Deck.
- Mesmerizer có thể buộc quái đánh sang một quái khác cùng phe. Bộ kiểm bot phân biệt lần chọn mục tiêu ban đầu với Replay do sân thay đổi và vẫn kiểm tra Replay không phát lại tuyên bố tấn công. Lốp bị rút khỏi kho vẫn tuân theo trạng thái trong danh mục chung.
- Đối chiếu danh mục ghi **1.141/1.186 lá hiện đã nạp**, 45 lá còn chờ. Kết quả 1.048 test đạt, 2 test skip, typecheck và build Pages đạt. Playtest hoàn tất **2.000/2.000** ván, 834.467 nước, dài nhất 827 nước, 82 hồ sơ, không lỗi hoặc kẹt.

### 23 · Đợt 22 — Nguyên liệu, xúc xắc và lượt chiến đấu

| Cơ chế | Mã | Số lá |
| --- | --- | ---: |
| Nguyên liệu từ tay, quái mượn đúng hệ và lịch sử nguyên liệu | 13, 19, LC1, HY3, MC17, TB-E3 | 6 |
| Khóc, Dũng Cảm, Kimera, mặt xúc xắc và Combo về 0 | CW3, CW6, CW12, CW-E2, CW-E5, CW22, PJ6 | 7 |
| Đồng xu, ATK về 0, Battle Phase thêm, Damage Step từ hiệu ứng và hiệu ứng trang bị | LC4, HY9, PT22, TN11, DD-E5, BD3, HL10, TB4, LL17, MN9 | 10 |
| FREEDOM!, chọn chiều đổi đơn vị, Hoá Đơn | US9, US10, US-E1 | 3 |

- Brainrot Lây Lan giữ đúng lần di chuyển của quái đã buộc và trả nguyên liệu về bộ chủ lá. Kimera chuyển sang sân đối thủ với chủ lá cũ. Link lưu Dũng Cảm trước khi gửi nguyên liệu và Đậu Đỏ giữ số Standby Phase đã trải qua từ lần vào sân.
- Mèo Brainrot Lai trả lá tạm loại về vùng hợp lệ. Phép Trang bị chỉ trở lại khi vật chủ cũ còn hợp lệ. Đòn Nhìn Gì dùng Damage Step trong Main 1, không đếm thành tuyên bố tấn công thường. Rơi Vào Lava xác định nhánh theo trang bị có mặt lúc giải quyết.
- Lượt kiểm kê đạt **1.167/1.186 lá hiện**, còn 19 lá. Kết quả 1.056 test đạt, 2 test skip, typecheck và build Pages đạt. Playtest hoàn tất **2.000/2.000** ván, 833.687 nước, dài nhất 834 nước, 82 hồ sơ, không lỗi hoặc kẹt.

### 23 · Đợt 23 — Phản ứng theo mắt xích và đủ lá hiện

| Cơ chế | Mã | Số lá |
| --- | --- | ---: |
| Phản ứng vào đúng mắt xích, đổi mục tiêu, bốc hoặc trả lá sau khi giải quyết | PN25, CP2, PT13, PT28, PT29, PT31, CN5, VT6, TB2, TB3 | 10 |
| Xong chuỗi và quyền kích hoạt từ tay, thay thế phá huỷ, sao chép Phép | DD12, RL21, TB-E1, CE1-SV4 | 4 |
| Chuyển quyền điều khiển, hết hạn, khóa tên, mục tiêu tấn công và cầu nối ACN | DO4, CP47, PT10, LL8, AT9 | 5 |

- Lá chuyển sang tay người chơi khác giữ nguyên chủ gốc. Khi lá đó rời tay vào mộ, bộ bài hoặc vùng loại bỏ, engine dùng vùng của chủ gốc. Thơm Thật chọn lại chế độ và mục tiêu của Phép được sao chép, áp dụng phần hiệu ứng rồi loại bỏ lá gốc. Riêng Bót Biến Chế Nhạo nhại phần sát thương thực nhận, tối đa 1.000.
- Quyền kích hoạt từ tay của Thỏ và Sinh Viên có hiệu lực cho một mắt xích sau khi xác nhận lá mở quyền. Với Reels, thay thế xảy ra lúc quái sắp bị phá và Lướt được xếp sau đó. AT9 đã có bộ lọc tìm hai mã ACN theo tên.
- Ván 121706 bắt được lỗi khi trả một lá Pendulum bị loại tạm sau khi ô cũ đã bị lấp. Engine trả vào Vùng Pendulum hợp lệ còn trống và gửi xuống mộ khi cả hai ô đã kín. Chạy lại riêng seed đạt 390 nước và tăng phạm vi test cho cả hai tình huống.
- Kiểm kê đủ **1.186/1.186 lá hiện**, còn 0 lá chờ. Kết quả cuối của đợt đạt 1.067 test, 2 test skip, typecheck và build Pages. Playtest hoàn tất **2.000/2.000** ván, 836.854 nước, dài nhất 840 nước, 82 hồ sơ, không lỗi hoặc kẹt.

### 23 · Đợt 24 — Tổng Tài và ACN

| Hệ tạm ẩn | Định nghĩa đã có | Bổ sung | Định nghĩa hợp lệ cuối đợt | Xuất hiện trong kho công khai |
| --- | ---: | ---: | ---: | ---: |
| Tổng Tài | 18 | 13 | 31 | 0 |
| ACN | 11 | 18 | 29 | 0 |
| **Tổng** | **29** | **31** | **60** | **0** |

- Tổng Tài có Triệu hồi hiến tế bằng hiệu ứng trong lượt đối thủ, lượt Hiến tế thêm, mốc ATK để khoá hiệu ứng và phần thưởng cho quái còn lại của một cặp. ACN có Nghi lễ từ mộ dùng Điểm, trần Drama theo lượt, Điểm phân bổ từng lá và hai vế chuyển LP có kiểm soát để tránh áp lặp.
- Cập nhật ô thông tin để Mua Mắt Đi cho đúng người xem danh tính quái úp. Câu mô tả Bót Biến Chế Nhạo ghi rõ phần được nhại là sát thương thực nhận của mắt xích đối thủ.
- Đối chiếu bản game, kho và các bộ mẫu. **1.186/1.186 lá hiện**, 0 lá hiện thiếu định nghĩa và 0 lá của hai hệ ẩn lọt vào kho hoặc bộ mẫu.
- Kết quả 1.077 test đạt, 2 test skip, typecheck và build Pages đạt. Lượt công khai hoàn tất **2.000/2.000** ván, 836.854 nước, dài nhất 840 nước, đủ 82 hồ sơ. Lượt riêng của hai hệ ẩn hoàn tất **200/200** ván, 98.798 nước, dài nhất 724 nước, 386 lần Triệu hồi Nghi lễ. Không có ván lỗi hoặc kẹt trong hai lượt.
