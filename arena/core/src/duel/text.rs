//! Lời in tiếng Việt sinh từ dữ liệu. Mọi `match` đều đủ nhánh: thêm từ mới mà quên lời thì không biên dịch,
//! nên lời in và việc lá bài làm không lệch nhau được. Tên riêng của game (Fan, Gắt, Lì…) do giao diện đổi ở bước hiển thị.
use super::data::*;

struct Vi<'a> {
    rows: &'a [Row],
    this: &'a Row,
}

pub fn card_text(r: &Row, rows: &[Row]) -> String {
    let vi = Vi { rows, this: r };
    let mut out = vec![];
    if r.summon_once {
        out.push(format!(
            "mỗi lượt chỉ gọi đặc biệt 1 lá {}",
            vi.name(&r.code)
        ))
    }
    if let Some(w) = &r.own_way {
        out.extend(vi.own_way(w))
    }
    let mut first = true;
    for e in &r.fx {
        let mut lines = if e.kind == Kind::Static {
            vi.lasting(e)
        } else {
            vi.effect(e)
        };
        // Khối kích hoạt thứ hai của cùng một lá là một cách dùng khác.
        if e.kind == Kind::Activate && !lines.is_empty() {
            if !first {
                lines[0] = format!("hoặc {}", lines[0])
            }
            first = false
        }
        out.extend(lines)
    }
    // Nguyên liệu đứng riêng dòng đầu, như trên lá thật.
    let needs: Vec<_> = r.needs.iter().map(|p| vi.part(p)).collect();
    match (needs.is_empty(), out.is_empty()) {
        (true, _) => line(&out),
        (_, true) => needs.join(" + "),
        _ => needs.join(" + ") + "\n" + &line(&out),
    }
}

fn line(s: &[String]) -> String {
    s.iter()
        .map(|s| capital(s) + ".")
        .collect::<Vec<_>>()
        .join(" ")
}
/// Lời của riêng một hiệu ứng, cho nút kích hoạt.
pub fn effect_text(rows: &[Row], print: Print, k: usize) -> String {
    let this = &rows[print as usize];
    // Bản sao đứng ngoài nhóm: nút chỉ hiện một hiệu ứng nên nói giới hạn của riêng nó.
    line(&Vi { rows, this }.effect(&this.fx[k].clone()))
}
/// Điều một lá đang chịu, để hiện ở bảng trạng thái sân.
/// `still`: do hiệu ứng duy trì ban, không phải từ hiệu ứng đã giải.
pub(super) fn give_text(rows: &[Row], print: Print, g: &Give, still: bool) -> String {
    let this = &rows[print as usize];
    capital(&Vi { rows, this }.give(g, still))
}
/// Điều một người đang không được làm.
pub(super) fn ban_text(rows: &[Row], print: Print, no: &No) -> String {
    let this = &rows[print as usize];
    capital(&format!("không được {}", Vi { rows, this }.ban(no)))
}
/// Lời của một nhánh trong hiệu ứng "chọn một trong các việc sau".
pub fn choice_text(rows: &[Row], print: Print, k: usize, n: usize) -> String {
    let this = &rows[print as usize];
    let e = &this.fx[k];
    let run = ops(&e.run).find_map(|o| match o {
        Op::Choose(all) => all.get(n),
        _ => None,
    });
    run.map_or(String::new(), |r| line(&[Vi { rows, this }.run(r, e)]))
}

/// Viết hoa chữ đầu câu, bỏ qua dấu ngoặc mở đầu.
fn capital(s: &str) -> String {
    let at = if s.starts_with('(') {
        s.find(") ").map_or(0, |i| i + 2)
    } else {
        0
    };
    let (mark, rest) = s.split_at(at);
    let mark = mark
        .strip_prefix('(')
        .map_or(String::new(), |m| "(".to_string() + &capital(m));
    let mut c = rest.chars();
    mark + &c.next().map_or(String::new(), |f| {
        f.to_uppercase().collect::<String>() + c.as_str()
    })
}
fn join(words: Vec<String>) -> String {
    words.join(" hoặc ")
}

impl Vi<'_> {
    fn name(&self, code: &str) -> String {
        format!(
            "\"{}\"",
            self.rows
                .iter()
                .find(|r| r.code == code)
                .map_or(code, |r| &r.name)
        )
    }
    fn monster(&self, f: &Filter) -> String {
        self.noun(&Filter {
            class: Some(Class::Monster),
            ..f.clone()
        })
    }
    fn part(&self, p: &Part) -> String {
        let what = self.noun(&p.of);
        match p.n {
            [a, b] if a == b => format!("{a} {what}"),
            // Bàn chỉ có chừng này chỗ, nên "tới 5" nghĩa là không có trần.
            [a, b] if b >= 5 => format!("{a} {what} trở lên"),
            [a, b] => format!("{a} tới {b} {what}"),
        }
    }
    fn own_way(&self, w: &OwnWay) -> Vec<String> {
        let mut out = vec![];
        if w.only {
            out.push("không gọi thường hay úp được".to_string())
        }
        let by = if w.cost.is_empty() {
            String::new()
        } else {
            format!(" bằng cách {}", self.list(&w.cost))
        };
        let when = self.conds(&w.cond, false);
        let lead = if when.is_empty() {
            String::new()
        } else {
            format!("{when}: ")
        };
        out.push(format!(
            "{lead}{}{by}",
            if w.only {
                "lần đầu phải gọi đặc biệt từ tay"
            } else {
                "bạn có thể gọi đặc biệt lá này từ tay"
            }
        ));
        out
    }

    fn lasting(&self, e: &Effect) -> Vec<String> {
        let when = self.conds(&e.cond, false);
        let place = if e.from.contains(&Zone::Hand) {
            "(từ tay) "
        } else {
            ""
        };
        let lead = if when.is_empty() {
            place.to_string()
        } else {
            format!("{place}{when}: ")
        };
        ops(&e.run)
            .map(|o| match o {
                // Lá nói về chính nó thì bỏ chủ ngữ: "Không bị hiệu ứng phá."
                Op::Give {
                    to: Sel::This,
                    give,
                    ..
                } if lead.is_empty() => self.gives(give, true),
                o => lead.clone() + &self.op(o, e),
            })
            .collect()
    }
    fn effect(&self, e: &Effect) -> Vec<String> {
        if self.this.ty == Type::Equip
            && e.kind == Kind::Activate
            && e.run == [Item::Op(Op::Equip(Sel::Target))]
        {
            let only = |t: &Pick| format!("chỉ trang bị cho {}", self.what(&t.of, false));
            return e.target.iter().map(only).chain(self.price(e)).collect();
        }
        if e.run.is_empty() {
            return self.price(e).into_iter().collect();
        }
        let mut marks = vec![];
        if e.kind == Kind::Quick {
            marks.push("nhanh".to_string())
        }
        marks.extend(
            e.from
                .iter()
                .filter(|z| !field(**z))
                .map(|z| zone("từ", *z)),
        );
        let mark = if marks.is_empty() {
            String::new()
        } else {
            format!("({}) ", marks.join(", "))
        };

        let mut head = vec![];
        match e.limit {
            Some(Limit::Copy(n)) => head.push(format!("mỗi lượt {n} lần")),
            Some(Limit::FaceUp(n)) => head.push(format!("{n} lần khi lá này còn ngửa trên sân")),
            Some(Limit::Use(_) | Limit::Activate(_) | Limit::Duel(_)) | None => {}
        }
        head.extend(e.on.as_ref().map(|on| self.on(on, e.when)));
        let joined = matches!(&e.on, Some(on) if !matches!(on, On::Phase(..)));
        let when = self.conds(&e.cond, joined);
        let mut lead = head.join(", ");
        if !when.is_empty() {
            if !lead.is_empty() {
                lead += if when.starts_with("và ") { " " } else { ", " }
            }
            lead += &when
        }
        if e.kind == Kind::Flip {
            lead = if lead.is_empty() {
                "LẬT".into()
            } else {
                format!("LẬT, {lead}")
            }
        }
        if !lead.is_empty() {
            lead += ": "
        }

        let mut steps = vec![];
        if !e.cost.is_empty() {
            steps.push(self.list(&e.cost))
        }
        if !e.target.is_empty() {
            steps.push(format!(
                "chọn {}",
                e.target
                    .iter()
                    .map(|t| self.pick(t, false))
                    .collect::<Vec<_>>()
                    .join(" và ")
            ))
        }
        steps.push(self.run(&e.run, e));
        let optional = matches!(e.kind, Kind::Trigger | Kind::Flip) && !e.must;
        if optional && steps.len() == 1 {
            // Sau "bạn có thể" phải là một động từ.
            let act = steps[0].clone();
            steps[0] = match e.run.first() {
                Some(Item::Op(
                    Op::Give { .. }
                    | Op::Lock {
                        who: Side::Theirs | Side::Both,
                        ..
                    },
                )) => format!("khiến {act}"),
                _ => act
                    .strip_prefix("bạn ")
                    .or(act.strip_prefix("được "))
                    .unwrap_or(&act)
                    .to_string(),
            }
        }
        let may = if optional { "bạn có thể " } else { "" };
        let mut out = vec![format!("{mark}{lead}{may}{}", steps.join("; "))];
        let me = self.name(&self.this.code);
        let (group, last) = self.shared(e);
        match e.limit {
            _ if group > 1 => {}
            Some(Limit::Use(n)) => {
                out.push(format!("chỉ dùng hiệu ứng này của {me} {n} lần mỗi lượt"))
            }
            Some(Limit::Activate(n)) => out.push(format!("mỗi lượt chỉ kích hoạt {n} lá {me}")),
            Some(Limit::Duel(n)) => {
                out.push(format!("chỉ dùng hiệu ứng này của {me} {n} lần mỗi ván"))
            }
            Some(Limit::Copy(_) | Limit::FaceUp(_)) | None => {}
        }
        if group > 1 && last {
            let by_name = matches!(e.limit, Some(Limit::Use(_) | Limit::Activate(_)));
            let whose = if by_name {
                format!(" của {me}")
            } else {
                String::new()
            };
            out.push(format!(
                "mỗi lượt chỉ dùng 1 trong {group} hiệu ứng trên{whose}"
            ))
        }
        if e.no_reply {
            out.push("đối thủ không được đáp lại".into())
        }
        match e.damage_step {
            Some(true) => out.push("dùng được trong lúc tính sát thương".into()),
            Some(false) => out.push("không dùng được trong lúc tính sát thương".into()),
            None => {}
        }
        out
    }
    /// Phí của khối kích hoạt không in việc làm nào.
    fn price(&self, e: &Effect) -> Option<String> {
        (!e.cost.is_empty()).then(|| format!("{} để kích hoạt lá này", self.list(&e.cost)))
    }
    /// Cỡ nhóm hiệu ứng dùng chung giới hạn với `e`, và `e` có đứng cuối nhóm không.
    fn shared(&self, e: &Effect) -> (usize, bool) {
        let fx = &self.this.fx;
        let Some(at) = fx.iter().position(|f| std::ptr::eq(f, e)) else {
            return (1, true);
        };
        let key = |i: usize| fx[i].share.map_or(i, usize::from);
        let all: Vec<_> = (0..fx.len()).filter(|&i| key(i) == key(at)).collect();
        (all.len(), all.last() == Some(&at))
    }
    fn list(&self, ops: &[Op]) -> String {
        let e = none();
        ops.iter()
            .map(|o| self.op(o, &e))
            .collect::<Vec<_>>()
            .join(" và ")
    }
    fn run(&self, run: &[Item], e: &Effect) -> String {
        if run.is_empty() {
            return "không có gì".into();
        }
        run.iter()
            .map(|i| match i {
                Item::Join(Join::Then) => ", rồi ".into(),
                Item::Join(Join::IfSo) => ", nếu làm được thì ".into(),
                Item::Join(Join::And) => " và ".into(),
                Item::Join(Join::Also) => ", đồng thời ".into(),
                Item::Op(o) => self.op(o, e),
            })
            .collect()
    }

    fn op(&self, o: &Op, e: &Effect) -> String {
        let s = |s: &Sel| self.sel(s, e);
        match o {
            Op::Draw(d) => self.dose(d, Side::Mine, "rút", "lá", e),
            Op::Mill(d) => self.dose(d, Side::Mine, "đưa", "lá trên cùng của bộ bài xuống mộ", e),
            Op::Damage(d) => {
                let (n, who) = split(d, Side::Theirs);
                match who {
                    Side::Theirs => format!("gây {}", self.amount(n, "sát thương", e)),
                    Side::Mine => format!("bạn chịu {}", self.amount(n, "sát thương", e)),
                    Side::Both => format!("cả hai chịu {}", self.amount(n, "sát thương", e)),
                }
            }
            Op::Gain(d) => self.dose(d, Side::Mine, "hồi", "LP", e),
            Op::Pay(Num::Half {
                half_lp: Side::Mine,
            }) => "trả nửa LP".into(),
            Op::Pay(n) => format!("trả {}", self.amount(n, "LP", e)),
            Op::Destroy(x) => format!("phá {}", s(x)),
            Op::Banish(x) => format!("loại bỏ {}", s(x)),
            Op::Send(x) => format!("đưa {} xuống mộ", s(x)),
            Op::Discard(x) => match x {
                Sel::Pick(p) if p.by == Side::Both => {
                    format!("mỗi người bỏ {}", self.pick(p, false))
                }
                Sel::Pick(p) if p.by == Side::Theirs => format!(
                    "đối thủ bỏ {}",
                    self.pick(p, false).replace(" của đối thủ", "")
                ),
                x => format!("bỏ {}", s(x)),
            },
            Op::Tribute(x) => format!("hiến tế {}", s(x)),
            Op::Detach(n) => format!("tháo {n} nguyên liệu của lá này"),
            Op::ToHand(x) => self.to_hand(x, e),
            Op::ToDeck(x) => format!("xáo {} vào bộ bài", s(x)),
            Op::ToField(x) => format!("đưa {} trở lại sân", s(x)),
            Op::Reveal(x) => format!("lật cho cả hai xem {}", s(x)),
            Op::Summon { what, pose } => {
                let what = match what {
                    Sel::Pick(p) => self.pick(p, true),
                    Sel::All(f) => format!("mọi {}", self.what(f, true)),
                    x => s(x),
                };
                format!(
                    "gọi đặc biệt {what}{}",
                    pose.map_or(String::new(), |p| format!(" ở {}", stance(p)))
                )
            }
            Op::Fuse { of, with } => format!(
                "gọi Dung hợp 1 {}, dùng nguyên liệu {}",
                self.monster(of),
                places(with)
            ),
            Op::RiteSummon { of, with, exact } => format!(
                "gọi Nghi lễ 1 {}, hiến tế quái {} có tổng cấp {} cấp của nó",
                self.what(
                    &Filter {
                        class: Some(Class::Monster),
                        ..of.clone()
                    },
                    false
                ),
                places(with),
                if *exact {
                    "đúng bằng"
                } else {
                    "bằng hoặc hơn"
                }
            ),
            Op::Token { n, card } => format!("gọi đặc biệt {n} token {}", self.name(card)),
            Op::Negate(What::Activation) => "vô hiệu kích hoạt đó".into(),
            Op::Negate(What::Effect) => "vô hiệu hiệu ứng đó".into(),
            Op::Negate(What::Summon) => "vô hiệu lượt gọi đó".into(),
            Op::Negate(What::Attack) => "chặn đòn đánh đó".into(),
            Op::Give { to, give, until } => {
                format!(
                    "{} {}{}",
                    s(to),
                    self.gives(give, until.is_none()),
                    until.map_or("", till)
                )
            }
            Op::Lock {
                who: Side::Both,
                no,
                until: None,
            } => format!("không ai được {}", self.ban(no)),
            Op::Lock { who, no, until } => format!(
                "{} không được {}{}",
                match who {
                    Side::Mine => "bạn",
                    Side::Theirs => "đối thủ",
                    Side::Both => "cả hai",
                },
                self.ban(no),
                until.map_or("", till)
            ),
            Op::Turn { what, to } => match to {
                Pose::Down => format!("úp {} xuống", s(what)),
                Pose::Swap => format!("đổi thế của {}", s(what)),
                Pose::Attack | Pose::Defense => {
                    format!("chuyển {} sang {} ngửa", s(what), stance(*to))
                }
            },
            Op::Control { what, until } => {
                format!("chiếm quyền điều khiển {}{}", s(what), till(*until))
            }
            Op::Equip(x) => format!("trang bị lá này cho {}", s(x)),
            Op::Attach(x) => format!("gắn {} làm nguyên liệu của lá này", s(x)),
            Op::Counter { on, name, n } if *n < 0 => format!("gỡ {} dấu {name} khỏi {}", -n, s(on)),
            Op::Counter { on, name, n } => format!("đặt {n} dấu {name} lên {}", s(on)),
            Op::MoreSummon(n) => format!("được gọi thường thêm {n} lần trong lượt này"),
            Op::EndBattle => "kết thúc giao tranh".into(),
            Op::If { test, run } => format!("{} thì {}", self.conds(test, false), self.run(run, e)),
            Op::Coin { heads, tails } => format!(
                "tung đồng xu, ngửa thì {}, sấp thì {}",
                self.run(heads, e),
                self.run(tails, e)
            ),
            Op::Choose(all) => format!(
                "chọn một: {}",
                all.iter()
                    .map(|r| self.run(r, e))
                    .collect::<Vec<_>>()
                    .join("; hoặc ")
            ),
            Op::Later { at, run } => format!("tới {}, {}", phase(*at), self.run(run, e)),
            Op::Win => "bạn thắng".into(),
        }
    }
    fn dose(&self, d: &Dose, usual: Side, verb: &str, unit: &str, e: &Effect) -> String {
        let (n, who) = split(d, usual);
        let who = match who {
            Side::Mine => "",
            Side::Theirs => "đối thủ ",
            Side::Both => "cả hai ",
        };
        format!("{who}{verb} {}", self.amount(n, unit, e))
    }
    fn amount(&self, n: &Num, unit: &str, e: &Effect) -> String {
        match n {
            Num::N(n) => format!("{n} {unit}"),
            Num::Per { per, each } => format!("{per} {unit} với mỗi {}", self.what(each, false)),
            Num::Among { per, among } => format!("{per} {unit} với mỗi {}", self.sel(among, e)),
            Num::Half { half_lp } => format!("{unit} bằng nửa LP{}", owner(*half_lp)),
            Num::Atk { atk_of, half } => format!(
                "{unit} bằng {}công của {}",
                if *half { "nửa " } else { "" },
                self.sel(atk_of, e)
            ),
            Num::Def { def_of } => format!("{unit} bằng thủ của {}", self.sel(def_of, e)),
        }
    }
    /// "+700 công", "mất 100 công với mỗi…".
    fn change(&self, n: &Num, stat: &str) -> String {
        let e = none();
        match n {
            Num::N(n) if *n < 0 => format!("mất {} {stat}", -n),
            Num::Per { per, each } if *per < 0 => format!(
                "mất {}",
                self.amount(
                    &Num::Per {
                        per: -per,
                        each: each.clone()
                    },
                    stat,
                    &e
                )
            ),
            n => format!("được +{}", self.amount(n, stat, &e)),
        }
    }
    fn gives(&self, give: &[Give], still: bool) -> String {
        give.iter()
            .map(|g| self.give(g, still))
            .collect::<Vec<_>>()
            .join(" và ")
    }
    fn give(&self, g: &Give, still: bool) -> String {
        let is = |n: &Num, stat: &str| match n {
            Num::N(n) => format!("có {stat} thành {n}"),
            n => format!("có {}", self.amount(n, stat, &none())),
        };
        match g {
            Give::Atk(n) => self.change(n, "công"),
            Give::Def(n) => self.change(n, "thủ"),
            Give::AtkIs(n) => is(n, "công"),
            Give::DefIs(n) => is(n, "thủ"),
            Give::OriginalAtk(n) => format!("có công gốc thành {n}"),
            Give::OriginalTimes(n) => format!("có công gấp {n} lần công gốc"),
            Give::AtkHalved => "bị giảm nửa công".into(),
            Give::Swapped => "bị đổi công với thủ".into(),
            Give::Level(n) if *n < 0 => format!("giảm {} cấp", -n),
            Give::Level(n) => format!("tăng {n} cấp"),
            Give::NoDestroy(By::Battle) => "không bị phá trong giao tranh".into(),
            Give::NoDestroy(By::Effect) => "không bị hiệu ứng phá".into(),
            Give::NoDestroy(By::Any) => "không bị phá".into(),
            Give::Shield(by) => format!(
                "thoát lần bị {} {}",
                match by {
                    By::Battle => "phá trong giao tranh",
                    By::Effect => "hiệu ứng phá",
                    By::Any => "phá",
                },
                // Từ hiệu ứng đã giải thì dùng một lần là hết.
                if still {
                    "đầu tiên mỗi lượt"
                } else {
                    "kế tiếp"
                }
            ),
            Give::Untargetable => "không bị đối thủ chọn làm mục tiêu".into(),
            Give::Negated => "bị vô hiệu hiệu ứng".into(),
            Give::Pierce => "xuyên thủ".into(),
            Give::NoAttack => "không tấn công được".into(),
            Give::Direct => "đánh trực tiếp được".into(),
            Give::Attacks(n) => format!("đánh được {n} lần mỗi lượt"),
            Give::Lure => "buộc đối thủ phải đánh nó trước".into(),
            Give::Hidden => "không bị chọn để đánh".into(),
        }
    }
    fn ban(&self, no: &No) -> String {
        match no {
            No::NormalSummon => "gọi thường".into(),
            No::SpecialSummon(f) if *f == Filter::default() => "gọi đặc biệt".into(),
            No::SpecialSummon(f) => {
                let f = Filter {
                    class: Some(Class::Monster),
                    ..f.clone()
                };
                let from = if f.at.is_empty() {
                    String::new()
                } else {
                    format!(" {}", join(f.at.iter().map(|z| zone("từ", *z)).collect()))
                };
                format!("gọi đặc biệt {}{from}{}", self.noun(&f), self.except(&f))
            }
            No::Activate(f) => format!("kích hoạt {}", self.what(f, false)),
            No::Attack => "tấn công".into(),
            No::EnterBattle => "vào giao tranh".into(),
            No::Search => "thêm lá từ bộ bài lên tay".into(),
        }
    }
    fn to_hand(&self, x: &Sel, e: &Effect) -> String {
        let home = |f: &Filter| f.at.is_empty() || f.at.iter().any(|z| field(*z));
        let (what, field, tail) = match x {
            Sel::Pick(p) => (
                self.count(p) + &self.place_first(&p.of),
                home(&p.of),
                self.except(&p.of),
            ),
            Sel::All(f) => (
                "mọi ".to_string() + &self.place_first(f),
                home(f),
                self.except(f),
            ),
            x => {
                let of = match x {
                    Sel::Target => e.target.first(),
                    Sel::Second => e.target.get(1),
                    _ => None,
                };
                (
                    self.sel(x, e),
                    of.map_or(!matches!(x, Sel::This), |p| home(&p.of)),
                    String::new(),
                )
            }
        };
        format!(
            "{} {what} lên tay{tail}",
            if field { "trả" } else { "thêm" }
        )
    }

    fn sel(&self, s: &Sel, e: &Effect) -> String {
        let many = |i: usize| e.target.get(i).is_some_and(|t| t.n > 1);
        match s {
            Sel::Target if many(0) => "các mục tiêu đó".into(),
            Sel::Target => "mục tiêu đó".into(),
            Sel::Second if many(1) => "các mục tiêu thứ hai".into(),
            Sel::Second => "mục tiêu thứ hai".into(),
            Sel::This => "lá này".into(),
            Sel::It => "lá đó".into(),
            Sel::Cause => match e.on {
                Some(
                    On::Summoned(_)
                    | On::Flipped(_)
                    | On::AttackDeclared(_)
                    | On::Aimed(_)
                    | On::Fight(..)
                    | On::BeatInBattle(_),
                ) => "quái đó",
                _ => "lá đó",
            }
            .into(),
            Sel::Partner if matches!(e.on, Some(On::Used(_))) => "quái vừa gọi".into(),
            Sel::Partner => "quái giao tranh với nó".into(),
            Sel::Answered if matches!(e.on, Some(On::Summoning(_))) => "quái đó".into(),
            Sel::Answered => "lá đó".into(),
            Sel::Host => "quái được trang bị".into(),
            Sel::Paid => "lá đã trả phí".into(),
            Sel::Pick(p) => self.pick(p, false),
            Sel::All(f) => {
                format!("mọi {}", self.what(f, false)).replace("của bất kỳ ai", "của cả hai")
            }
        }
    }
    fn count(&self, p: &Pick) -> String {
        format!("{}{} ", if p.up_to { "tối đa " } else { "" }, p.n)
    }
    fn pick(&self, p: &Pick, from: bool) -> String {
        let who = match p.by {
            Side::Theirs => " do đối thủ chọn",
            Side::Mine | Side::Both => "",
        };
        let luck = if p.random { " ngẫu nhiên" } else { "" };
        let count = if p.of.cause && p.n == 1 {
            String::new()
        } else {
            self.count(p)
        };
        format!("{count}{}{luck}{who}", self.what(&p.of, from))
    }

    /// Danh từ và tính chất, chưa nói ở đâu.
    fn noun(&self, f: &Filter) -> String {
        if let Some(c) = &f.card {
            return self.name(c);
        }
        let support = !f.at.is_empty()
            && f.at
                .iter()
                .all(|z| matches!(z, Zone::Support | Zone::Ground));
        let monster = f.at.is_empty()
            || f.at == [Zone::Monster]
            || f.level.is_some()
            || f.atk.is_some()
            || f.tuner.is_some()
            || f.effect.is_some();
        let monsters = [
            Type::Normal,
            Type::Effect,
            Type::Ritual,
            Type::Fusion,
            Type::Synchro,
            Type::Xyz,
            Type::Link,
            Type::Token,
        ];
        let mut out = match f.class {
            _ if f.types.len() == 9 && !f.types.iter().any(|t| monsters.contains(t)) => {
                "lá phép, bẫy".into()
            }
            _ if !f.types.is_empty() => {
                join(f.types.iter().map(|t| kind(*t).to_string()).collect())
            }
            Some(Class::Monster) => "quái".into(),
            Some(Class::Spell) => "lá phép".into(),
            Some(Class::Trap) => "lá bẫy".into(),
            None if support => "lá phép, bẫy".into(),
            None if monster => "quái".into(),
            None => "lá".to_string(),
        };
        let mut add = |t: String| {
            out.push(' ');
            out += &t
        };
        if let Some(t) = &f.theme {
            add(t.clone())
        }
        match f.tuner {
            Some(true) => add("Tuner".into()),
            Some(false) => add("không phải Tuner".into()),
            None => {}
        }
        match f.effect {
            Some(true) => add("có hiệu ứng".into()),
            Some(false) => add("không có hiệu ứng".into()),
            None => {}
        }
        match f.face {
            Some(Face::Up) => add("ngửa".into()),
            Some(Face::Down) => add("úp".into()),
            None => {}
        }
        if let Some(p) = f.pose {
            add(format!("ở {}", stance(p)))
        }
        if let Some([a, b]) = f.level {
            add(range("cấp", a, b, 12))
        }
        if let Some([a, b]) = f.atk {
            add(format!("có {}", range("công", a, b, 9999)))
        }
        // Đứng cuối: "quái khác cấp 4" đọc thành "quái không phải cấp 4".
        if f.other {
            add("khác".into())
        }
        if f.cause {
            add("đó".into())
        }
        out
    }
    fn except(&self, f: &Filter) -> String {
        f.except
            .as_ref()
            .map_or(String::new(), |c| format!(", trừ {}", self.name(c)))
    }
    /// `from`: "từ mộ của bạn" thay vì "trong mộ của bạn".
    fn what(&self, f: &Filter, from: bool) -> String {
        let place = if from {
            self.place_first(f)
        } else {
            format!("{}{}", self.noun(f), whereabouts(f, false))
        };
        place + &self.except(f)
    }
    fn place_first(&self, f: &Filter) -> String {
        format!("{}{}", self.noun(f), whereabouts(f, true))
    }

    fn watch(&self, w: &Watch) -> String {
        if w.this {
            return "lá này".into();
        }
        if w.host {
            return "quái được trang bị".into();
        }
        w.of.as_ref().map_or("một quái".into(), |f| match f.side {
            Side::Both if f.at.iter().all(|z| field(*z)) => {
                format!("một {}{}", self.noun(f), self.except(f))
            }
            _ => format!("một {}", self.what(f, false)),
        })
    }
    fn on(&self, on: &On, when: bool) -> String {
        let lead = if when { "khi" } else { "nếu" };
        let from = |w: &Watch| {
            if w.from.is_empty() {
                String::new()
            } else {
                format!(" {}", join(w.from.iter().map(|z| zone("từ", *z)).collect()))
            }
        };
        let by = |w: &Watch| match w.by {
            Side::Mine => "bạn ",
            Side::Theirs => "đối thủ ",
            Side::Both => "",
        };
        let why = |w: &Watch| {
            if w.why.is_empty() {
                String::new()
            } else {
                format!(
                    " {}",
                    join(
                        w.why
                            .iter()
                            .map(|v| match v {
                                Via::Battle => "trong giao tranh",
                                Via::Effect => "bởi hiệu ứng",
                                Via::Cost => "để trả phí",
                                Via::Tribute => "để hiến tế",
                                Via::Material => "làm nguyên liệu",
                            }
                            .to_string())
                            .collect()
                    )
                )
            }
        };
        match on {
            On::Summoned(w) => format!(
                "{lead} {} được {}{}{}",
                self.watch(w),
                by(w),
                summoned(&w.how),
                from(w)
            ),
            On::Flipped(w) => format!("{lead} {} được {}lật ngửa", self.watch(w), by(w)),
            On::ToGrave(w) => format!(
                "{lead} {} bị {}đưa{} xuống mộ{}",
                self.watch(w),
                by(w),
                from(w),
                why(w)
            ),
            On::Destroyed(w) => format!(
                "{lead} {} bị {}phá{}{}",
                self.watch(w),
                by(w),
                from(w),
                why(w)
            ),
            On::Left(w) => format!(
                "{lead} {} rời sân{}{}",
                self.watch(w),
                if w.by == Side::Both {
                    String::new()
                } else {
                    format!(" do {}", by(w).trim())
                },
                why(w)
            ),
            On::Banished(w) => format!(
                "{lead} {} bị {}loại bỏ{}{}",
                self.watch(w),
                by(w),
                from(w),
                why(w)
            ),
            On::Used(w) => {
                let as_what = join(
                    [
                        (Via::Material, "nguyên liệu"),
                        (Via::Tribute, "vật hiến tế"),
                    ]
                    .iter()
                    .filter(|(v, _)| w.why.is_empty() || w.why.contains(v))
                    .map(|(_, t)| t.to_string())
                    .collect(),
                );
                let goal = if w.how.is_empty() {
                    String::new()
                } else {
                    format!(" để {}", summoned(&w.how))
                };
                format!(
                    "{lead} {}{} được {}dùng làm {as_what}{goal}",
                    self.watch(w),
                    from(w).replace(" từ sân", " trên sân"),
                    by(w)
                )
            }
            On::AttackDeclared(w) => format!("{lead} {} tuyên bố tấn công", self.watch(w)),
            On::Aimed(w) => format!("{lead} {} bị chọn để đánh", self.watch(w)),
            On::Fight(at, w) => format!(
                "{lead} {} giao tranh, {}",
                self.watch(w),
                match at {
                    FightAt::Start => "lúc đòn đánh bắt đầu",
                    FightAt::Before => "trước khi tính sát thương",
                    FightAt::Calc => "đúng lúc tính sát thương",
                    FightAt::After => "sau khi tính sát thương",
                    FightAt::End => "lúc đòn đánh kết thúc",
                }
            ),
            On::BeatInBattle(w) => {
                format!("{lead} {} phá một quái trong giao tranh", self.watch(w))
            }
            On::Damaged(side, w) => {
                let who = match side {
                    Side::Mine => "bạn",
                    Side::Theirs => "đối thủ",
                    Side::Both => "một người chơi",
                };
                let source = if w.this || w.host || w.of.is_some() {
                    format!(" do {}", self.watch(w))
                } else {
                    String::new()
                };
                format!("{lead} {who} chịu sát thương{}{source}", why(w))
            }
            On::Phase(p, side) => format!("trong {}{}", phase(*p), owner(*side)),
            On::Activated(w) => {
                let who = match w.side {
                    Side::Mine => "bạn",
                    Side::Theirs => "đối thủ",
                    Side::Both => "một người chơi",
                };
                let class = join(
                    w.class
                        .iter()
                        .map(|c| {
                            match c {
                                Class::Monster => "hiệu ứng quái",
                                Class::Spell => "phép",
                                Class::Trap => "bẫy",
                            }
                            .to_string()
                        })
                        .collect(),
                );
                let does = join(
                    w.does
                        .iter()
                        .map(|d| {
                            match d {
                                Does::Draw => "rút bài",
                                Does::Search => "thêm lá từ bộ bài lên tay",
                                Does::Summon => "gọi đặc biệt",
                                Does::Destroy => "phá lá",
                                Does::Banish => "loại bỏ lá",
                                Does::Burn => "gây sát thương",
                                Does::Negate => "vô hiệu",
                                Does::GraveSummon => "gọi đặc biệt từ mộ",
                            }
                            .to_string()
                        })
                        .collect(),
                );
                let what = match (class.is_empty(), does.is_empty()) {
                    (true, true) => "lá hoặc hiệu ứng".into(),
                    (true, false) => format!("hiệu ứng có {does}"),
                    (false, true) => class,
                    (false, false) => format!("{class} có {does}"),
                };
                format!("khi {who} kích hoạt {what}")
            }
            On::Summoning(w) => {
                let who = match w.by {
                    Side::Mine => "bạn",
                    Side::Theirs => "đối thủ",
                    Side::Both => "một người chơi",
                };
                let how = if w.how.is_empty() {
                    "gọi".into()
                } else {
                    summoned(&w.how)
                };
                format!(
                    "khi {who} sắp {how} {}",
                    w.of.as_ref().map_or("quái".into(), |f| self.what(f, false))
                )
            }
        }
    }
    /// Lượt và pha đọc thẳng là "trong…", điều kiện khác cần "nếu", hoặc "và" khi đứng sau một sự kiện.
    fn conds(&self, c: &[Cond], joined: bool) -> String {
        let has = |f: &Filter, yes: &str| {
            let bare = Filter {
                side: if f.side == Side::Both {
                    Side::Both
                } else {
                    Side::Mine
                },
                ..f.clone()
            };
            let what = format!(
                "{}{}{}",
                self.noun(f),
                whereabouts(&bare, false).replace(" của bạn", ""),
                self.except(f)
            );
            format!(
                "{}{yes} {what}",
                match f.side {
                    Side::Mine => "bạn ",
                    Side::Theirs => "đối thủ ",
                    Side::Both => "",
                }
            )
        };
        let (mut times, mut facts) = (vec![], vec![]);
        for c in c {
            match c {
                Cond::Have { of, min: 1 } => facts.push(has(of, "có")),
                Cond::Have { of, min } => facts.push(has(of, &format!("có từ {min}"))),
                Cond::Compare { more, than } => facts.push(format!(
                    "số {} nhiều hơn số {}",
                    self.what(more, false),
                    self.what(than, false)
                )),
                Cond::None(f) => facts.push(has(f, "không có")),
                Cond::Turn(s) => times.push(
                    match s {
                        Side::Mine => "trong lượt của bạn",
                        Side::Theirs => "trong lượt của đối thủ",
                        Side::Both => "trong lượt của bất kỳ ai",
                    }
                    .to_string(),
                ),
                Cond::Phase(p) => times.push(format!(
                    "trong {}",
                    join(p.iter().map(|p| phase(*p).to_string()).collect())
                )),
                Cond::LpAtMost(s, n) => facts.push(format!(
                    "{} còn {n} LP trở xuống",
                    match s {
                        Side::Mine => "bạn",
                        Side::Theirs => "đối thủ",
                        Side::Both => "một người chơi",
                    }
                )),
                Cond::LpBehind => facts.push("bạn ít LP hơn đối thủ".into()),
            }
        }
        let facts = facts.join(" và ").replace(" và bạn có ", " và có ");
        let times = times.join(", ");
        match (times.is_empty(), facts.is_empty()) {
            (true, true) => String::new(),
            (true, false) if joined => format!("và {facts}"),
            (true, false) => format!("nếu {facts}"),
            (false, true) => times,
            (false, false) => format!("{times}, nếu {facts}"),
        }
    }
}

fn none() -> Effect {
    Effect {
        kind: Kind::Ignition,
        from: vec![],
        on: None,
        when: false,
        must: false,
        cond: vec![],
        cost: vec![],
        target: vec![],
        run: vec![],
        limit: None,
        share: None,
        no_reply: false,
        damage_step: None,
        free: false,
    }
}
fn split(d: &Dose, usual: Side) -> (&Num, Side) {
    match d {
        Dose::Usual(n) => (n, usual),
        Dose::To { n, who } => (n, *who),
    }
}
fn field(z: Zone) -> bool {
    matches!(z, Zone::Monster | Zone::Support | Zone::Ground)
}
/// `lead` là "từ" hoặc rỗng: "từ tay", "trên tay".
fn zone(lead: &str, z: Zone) -> String {
    let (at, name) = match z {
        Zone::Deck => ("trong", "bộ bài"),
        Zone::Hand => ("trên", "tay"),
        Zone::Monster | Zone::Support | Zone::Ground => ("trên", "sân"),
        Zone::Grave => ("trong", "mộ"),
        Zone::Out => ("trong", "khu loại"),
        Zone::Extra => ("trong", "bộ phụ"),
        Zone::Under => ("trong", "nguyên liệu"),
        // Quái đang chờ được gọi, chưa ở đâu cả. Không dữ liệu nào nhắc tới.
        Zone::Void => ("ngoài", "sân"),
    };
    format!("{} {name}", if lead.is_empty() { at } else { lead })
}
fn places(f: &Filter) -> String {
    let mut all: Vec<String> = f.at.iter().map(|z| zone("", *z)).collect();
    if all.is_empty() {
        all.push("trên sân".into())
    }
    all.dedup();
    join(all)
}
fn owner(s: Side) -> &'static str {
    match s {
        Side::Mine => " của bạn",
        Side::Theirs => " của đối thủ",
        Side::Both => "",
    }
}
/// " của đối thủ trên sân", " trong mộ của bạn", " trên tay".
fn whereabouts(f: &Filter, from: bool) -> String {
    let lead = if from { "từ" } else { "" };
    let whose = owner(f.side);
    if f.at.is_empty() || f.at.iter().all(|z| field(*z)) {
        // Vùng quái là chỗ mặc định: có chủ thì khỏi nói "trên sân".
        let shown = f.side == Side::Both || f.at.iter().any(|z| *z != Zone::Monster);
        return if f.cause {
            String::new()
        } else {
            format!("{whose}{}", if shown { " trên sân" } else { "" })
        };
    }
    let mut all: Vec<String> = f.at.iter().map(|z| zone(lead, *z)).collect();
    all.dedup();
    let whose = match f.side {
        Side::Both => " của bất kỳ ai",
        // Tay và bộ bài mà không nói của ai thì là của mình.
        Side::Mine
            if f.at
                .iter()
                .all(|z| matches!(z, Zone::Hand | Zone::Deck | Zone::Extra) || field(*z)) =>
        {
            ""
        }
        _ => whose,
    };
    format!(" {}{whose}", join(all))
}
fn range(what: &str, a: i32, b: i32, top: i32) -> String {
    if a == b {
        format!("{what} {a}")
    } else if a <= 1 {
        format!("{what} {b} trở xuống")
    } else if b >= top {
        format!("{what} {a} trở lên")
    } else {
        format!("{what} {a} tới {b}")
    }
}
fn summoned(how: &[How]) -> String {
    if how.is_empty() {
        return "gọi".into();
    }
    let both = how.contains(&How::Normal) && how.contains(&How::Tribute);
    let mut all: Vec<String> = how
        .iter()
        .map(|h| {
            match h {
                How::Normal | How::Tribute if both => "gọi thường",
                How::Normal => "gọi thường không hiến tế",
                How::Tribute => "gọi hiến tế",
                How::Flip => "gọi lật",
                How::Special => "gọi đặc biệt",
                How::Fusion => "gọi Dung hợp",
                How::Ritual => "gọi Nghi lễ",
                How::Synchro => "gọi Đồng bộ",
                How::Xyz => "gọi Xyz",
                How::Link => "gọi Link",
            }
            .to_string()
        })
        .collect();
    all.dedup();
    join(all)
}
fn stance(p: Pose) -> &'static str {
    match p {
        Pose::Attack => "thế công",
        Pose::Defense => "thế thủ",
        Pose::Down => "thế úp",
        Pose::Swap => "thế ngược lại",
    }
}
fn till(u: Until) -> &'static str {
    match u {
        Until::DamageEnd => " tới hết đòn đánh này",
        Until::EndPhase => " tới pha Kết thúc",
        Until::TurnEnd => " tới cuối lượt này",
        Until::NextTurnEnd => " tới cuối lượt sau",
        Until::TheirTurnEnd => " tới hết lượt kế tiếp của đối thủ",
        Until::Forever => "",
    }
}
fn phase(p: PhaseIs) -> &'static str {
    match p {
        PhaseIs::Draw => "pha Rút",
        PhaseIs::Standby => "pha Chờ",
        PhaseIs::Main => "pha Chính",
        PhaseIs::Battle => "giao tranh",
        PhaseIs::End => "pha Kết thúc",
    }
}
fn kind(t: Type) -> &'static str {
    match t {
        Type::Normal => "quái Thường",
        Type::Effect => "quái Hiệu ứng",
        Type::Ritual => "quái Nghi lễ",
        Type::Fusion => "quái Dung hợp",
        Type::Synchro => "quái Đồng bộ",
        Type::Xyz => "quái Xyz",
        Type::Link => "quái Link",
        Type::Token => "token",
        Type::Spell => "phép thường",
        Type::Quick => "phép nhanh",
        Type::Continuous => "phép liên tục",
        Type::Equip => "phép trang bị",
        Type::Field => "phép sân",
        Type::Rite => "phép Nghi lễ",
        Type::Trap => "bẫy thường",
        Type::Lasting => "bẫy liên tục",
        Type::Counter => "bẫy phản công",
    }
}
