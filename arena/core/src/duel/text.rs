//! Lời in sinh từ dữ liệu. Mọi `match` đều đủ nhánh: thêm từ mới mà quên lời thì không biên dịch,
//! nên lời in và việc lá bài làm không lệch nhau được. Tên riêng của game (Fan, Gắt, Lì…) do giao diện đổi ở bước hiển thị.
use super::data::*;
use super::phrase::{chain, raw, retell, say, Say, K};
use super::pool::pool;
use std::collections::HashSet;
use std::sync::OnceLock;
use Say::{Cap, Nil, Run};

struct Vi<'a> {
    rows: &'a [Row],
    this: &'a Row,
}

pub fn card_text(r: &Row, rows: &[Row]) -> String {
    card_say(r, rows).text()
}
/// Chữ ứng với `words` do máy khác gửi, nếu lõi này cũng nói được câu đó. Mảnh in nguyên văn chỉ có thể là
/// số hay tên có trong kho, nên người gửi không chèn được lời của mình.
pub fn told(words: &str) -> Option<String> {
    static NAMES: OnceLock<HashSet<String>> = OnceLock::new();
    let names = NAMES.get_or_init(|| {
        let rows = &pool().rules.rows;
        let all = rows.iter().map(|r| card_say(r, rows).words());
        let raw = |w: String| -> Vec<String> {
            let v = w.lines().filter_map(|l| l.strip_prefix('='));
            v.map(String::from).collect()
        };
        all.flat_map(raw).collect()
    });
    retell(words, |v| v.parse::<i32>().is_ok() || names.contains(v))
}
pub fn card_say(r: &Row, rows: &[Row]) -> Say {
    let vi = Vi { rows, this: r };
    let mut out = vec![];
    if r.summon_once {
        out.push(say(K::summon_once, [vi.name(&r.code)]))
    }
    if let Some(w) = &r.own_way {
        out.extend(vi.own_way(w))
    }
    if r.ty == Type::Ritual {
        out.extend(vi.rite_way())
    }
    // Chỉ gộp trên mặt in. Lõi vẫn giữ từng nguồn và từng dòng trong bảng trạng thái.
    let total = same_bonus(&r.fx);
    let effects = total.as_ref().map_or(r.fx.as_slice(), std::slice::from_ref);
    let mut first = true;
    for (i, e) in effects.iter().enumerate() {
        if let Some(line) = vi.hand_copy(e) {
            if !out.contains(&line) {
                out.push(line)
            }
            continue;
        }
        let mut lines = if e.kind == Kind::Static {
            vi.lasting(e)
        } else {
            vi.effect(e)
        };
        // Hai dòng duy trì làm cùng một việc thì cộng dồn. Nói "được thêm" để không tưởng là in trùng.
        let same = |f: &Effect| f.kind == Kind::Static && f.run == e.run;
        if e.kind == Kind::Static && effects[..i].iter().any(same) {
            let more = |s: &mut Say| s.rekey(K::gain_stat, K::gain_more);
            lines.iter_mut().for_each(more)
        }
        // Khối kích hoạt thứ hai của cùng một lá là một cách dùng khác.
        if e.kind == Kind::Activate && !lines.is_empty() {
            if !first {
                lines[0] = say(K::other_use, [lines[0].clone()])
            }
            first = false
        }
        out.extend(lines)
    }
    // Nguyên liệu đứng riêng dòng đầu, như trên lá thật.
    let needs = chain(K::plus, r.needs.iter().map(|p| vi.part(p)));
    match (needs.is_nil(), out.is_empty()) {
        (true, _) => line(out),
        (_, true) => needs,
        _ => say(K::card, [needs, line(out)]),
    }
}

/// Hai nguồn tăng công cố định cho đúng cùng một nhóm. Không gộp hai lần
/// đặt lại chỉ số, thao tác kích hoạt, hay hai nhóm có bộ lọc tộc khác nhau.
fn same_bonus(effects: &[Effect]) -> Option<Effect> {
    let [a, b] = effects else { return None };
    if a.kind != Kind::Static || !a.cond.is_empty() || !a.from.is_empty() || a != b {
        return None;
    }
    let mut total = a.clone();
    let [Item::Op(Op::Give {
        to: Sel::All(_),
        give,
        until: None,
    })] = total.run.as_mut_slice()
    else {
        return None;
    };
    let [Give::Atk(Num::N(n))] = give.as_mut_slice() else {
        return None;
    };
    if *n <= 0 {
        return None;
    }
    *n = n.checked_mul(2)?;
    Some(total)
}

fn cap(s: Say) -> Say {
    Cap(Box::new(s))
}
fn line(all: Vec<Say>) -> Say {
    chain(K::next, all.into_iter().map(|s| say(K::sentence, [cap(s)])))
}
/// Lời của riêng một hiệu ứng, cho nút kích hoạt.
pub fn effect_text(rows: &[Row], print: Print, k: usize) -> Say {
    let this = &rows[print as usize];
    // Bản sao đứng ngoài nhóm: nút chỉ hiện một hiệu ứng nên nói giới hạn của riêng nó.
    line(Vi { rows, this }.effect(&this.fx[k].clone()))
}
/// Điều một lá đang chịu, để hiện ở bảng trạng thái sân.
/// `still`: do hiệu ứng duy trì ban, không phải từ hiệu ứng đã giải.
pub(super) fn give_text(rows: &[Row], print: Print, g: &Give, still: bool) -> Say {
    let this = &rows[print as usize];
    cap(Vi { rows, this }.give(g, still))
}
/// Điều một người đang không được làm.
pub(super) fn ban_text(rows: &[Row], print: Print, no: &No) -> Say {
    let this = &rows[print as usize];
    cap(say(K::not_allowed, [Vi { rows, this }.ban(no)]))
}
/// Lời của một nhánh trong hiệu ứng "chọn một trong các việc sau".
pub fn choice_text(rows: &[Row], print: Print, k: usize, n: usize) -> Say {
    let this = &rows[print as usize];
    let e = &this.fx[k];
    let run = ops(&e.run).find_map(|o| match o {
        Op::Choose(all) => all.get(n),
        _ => None,
    });
    run.map_or(Nil, |r| line(vec![Vi { rows, this }.run(r, e)]))
}

fn or(all: impl IntoIterator<Item = Say>) -> Say {
    chain(K::or, all)
}
/// Bọc bằng một mẫu một chỗ, trống thì để trống.
fn wrap(k: K, s: Say) -> Say {
    if s.is_nil() {
        Nil
    } else {
        say(k, [s])
    }
}
/// Khoá theo phe: của bạn, của đối thủ, của cả hai.
fn by(s: Side, [mine, theirs, both]: [K; 3]) -> K {
    match s {
        Side::Mine => mine,
        Side::Theirs => theirs,
        Side::Both => both,
    }
}
/// Dạng đứng sau "bạn có thể": phải bắt đầu bằng một động từ.
fn bare(s: &mut Say) {
    if let Say::Of(k, kids) = s {
        *k = match *k {
            K::hit_you => K::hit_may,
            K::ban_you => K::ban_may,
            K::more_summon => K::more_summon_may,
            K::win => K::win_may,
            K::then | K::if_so | K::and | K::also => return bare(&mut kids[0]),
            k => k,
        }
    }
}

impl Vi<'_> {
    fn name(&self, code: &str) -> Say {
        let row = self.rows.iter().find(|r| r.code == code);
        say(K::name, [raw(row.map_or(code, |r| &r.name))])
    }
    fn part(&self, p: &Part) -> Say {
        let what = self.noun(&p.of);
        match p.n {
            [a, b] if a == b => say(K::part_is, [raw(a), what]),
            // Bàn chỉ có chừng này chỗ, nên "tới 5" nghĩa là không có trần.
            [a, b] if b >= 5 => say(K::part_up, [raw(a), what]),
            [a, b] => say(K::part_to, [raw(a), raw(b), what]),
        }
    }
    fn own_way(&self, w: &OwnWay) -> Vec<Say> {
        let mut out = vec![];
        if w.only {
            out.push(K::no_normal.into())
        }
        let cost = wrap(K::own_by, self.list(&w.cost));
        // Dấu hai chấm chỉ dành cho hiệu ứng phải kích hoạt, như chữ của Master Duel.
        let when = wrap(K::while_so, self.conds(&w.cond, false));
        let k = if w.only { K::own_only } else { K::own_may };
        out.push(say(k, [when, cost]));
        out
    }

    /// Quái Nghi lễ không gọi thường được. Phép gọi được nó là phép có hiệu ứng nhận hệ hoặc tên của nó.
    // shortcut: chỉ so hệ và tên lá, thêm điều kiện khác khi có phép Nghi lễ lọc theo cấp hay công.
    fn rite_way(&self) -> Vec<Say> {
        let calls = |o: &Op| match o {
            Op::RiteSummon { of, .. } => {
                of.theme.as_ref().is_none_or(|t| *t == self.this.theme)
                    && of.card.as_ref().is_none_or(|c| *c == self.this.code)
            }
            _ => false,
        };
        let deep = |r: &Row| {
            r.fx.iter()
                .flat_map(|e| ops(&e.run))
                .any(|o| o.deep().into_iter().any(calls))
        };
        let spells = or(self
            .rows
            .iter()
            .filter(|r| deep(r))
            .map(|r| self.name(&r.code)));
        let mut out = vec![K::no_normal.into(), wrap(K::own_rite, spells)];
        out.retain(|s| !s.is_nil());
        out
    }

    /// Dòng "được kích hoạt từ tay" chép lại một dòng thường: nói một câu như Master Duel, không in lại cả khối.
    fn hand_copy(&self, e: &Effect) -> Option<Say> {
        let twin = |f: &Effect| {
            let (from, cond) = (e.from.clone(), e.cond.clone());
            let same = f.from.is_empty() && f.cond.is_empty();
            same && Effect {
                from,
                cond,
                ..f.clone()
            } == *e
        };
        let extra = e.kind == Kind::Activate && e.from == [Zone::Hand];
        (extra && self.this.fx.iter().any(twin)).then(|| {
            // Phép nhanh vốn đã dùng được từ tay trong lượt mình, dòng này chỉ mở thêm lượt đối thủ.
            let spell = self.this.ty.class() == Class::Spell;
            let turn = spell.then_some(Cond::Turn(Side::Theirs));
            let cond: Vec<_> = turn.into_iter().chain(e.cond.iter().cloned()).collect();
            say(K::act_hand, [wrap(K::while_so, self.conds(&cond, false))])
        })
    }
    fn lasting(&self, e: &Effect) -> Vec<Say> {
        let when = wrap(K::while_so, self.conds(&e.cond, false));
        let place = if e.from.contains(&Zone::Hand) {
            say(K::mark, [K::from_hand.into()])
        } else {
            Nil
        };
        let alone = when.is_nil() && place.is_nil();
        ops(&e.run)
            .map(|o| match o {
                // Lá nói về chính nó thì bỏ chủ ngữ: "Không bị hiệu ứng phá."
                Op::Give {
                    to: Sel::This,
                    give,
                    ..
                } if alone => self.gives(give, true),
                o if alone => self.op(o, e),
                o => Run(vec![place.clone(), when.clone(), self.op(o, e)]),
            })
            .collect()
    }
    fn effect(&self, e: &Effect) -> Vec<Say> {
        if self.this.ty == Type::Equip
            && e.kind == Kind::Activate
            && e.run == [Item::Op(Op::Equip(Sel::Target))]
        {
            let only = |t: &Pick| say(K::equip_only, [self.what(&t.of, false)]);
            return e.target.iter().map(only).chain(self.price(e)).collect();
        }
        if e.run.is_empty() {
            return self.price(e).into_iter().collect();
        }
        let quick = (e.kind == Kind::Quick).then(|| K::quick.into());
        let from = e.from.iter().filter(|z| !field(**z)).map(|z| from(*z));
        let mark = wrap(K::mark, chain(K::comma, quick.into_iter().chain(from)));

        let limit = match e.limit {
            Some(Limit::Copy(n)) => Some(say(K::per_turn, [raw(n)])),
            Some(Limit::FaceUp(n)) => Some(say(K::per_face, [raw(n)])),
            // Hiệu ứng của pha chỉ phát một lần mỗi pha: nói ra, không thì đọc như lặp được.
            None if matches!(e.on, Some(On::Phase(..))) => Some(say(K::per_turn, [raw(1)])),
            Some(Limit::Use(_) | Limit::Activate(_) | Limit::Duel(_)) | None => None,
        };
        let on = e.on.as_ref().map(|on| self.on(on, e.when));
        let joined = matches!(&e.on, Some(on) if !matches!(on, On::Phase(..)));
        let when = self.conds(&e.cond, joined);
        let mut lead = chain(K::comma, limit.into_iter().chain(on));
        lead = match (lead.is_nil(), when.is_nil()) {
            (_, true) => lead,
            (true, _) => when,
            _ if when.is(K::and_if) => say(K::space, [lead, when]),
            _ => say(K::comma, [lead, when]),
        };
        if e.kind == Kind::Flip {
            lead = if lead.is_nil() {
                K::flip.into()
            } else {
                say(K::flip_on, [lead])
            }
        }
        let lead = wrap(K::colon, lead);

        let mut run = self.run(&e.run, e);
        // Lõi luôn cho bỏ qua, trừ hiệu ứng `must`. Phép, bẫy tự kích hoạt thì khỏi nói.
        let optional = e.kind != Kind::Activate && !e.must;
        if optional && e.cost.is_empty() && e.target.is_empty() {
            match e.run.first() {
                // "cấm đối thủ" là việc của người dùng, còn "cả hai không được" vẫn cần "khiến".
                Some(Item::Op(Op::Lock {
                    who: Side::Theirs, ..
                })) => run = say(K::cause_ban, [run]),
                Some(Item::Op(
                    Op::Give { .. }
                    | Op::Lock {
                        who: Side::Both, ..
                    },
                )) => run = say(K::cause_to, [run]),
                _ => bare(&mut run),
            }
        }
        let aim = chain(K::and, e.target.iter().map(|t| self.pick(t, false)));
        // Một dấu chấm phẩy: trước nó là giá và mục tiêu lúc kích hoạt, sau nó là việc lúc giải.
        let some = |all: [Say; 2]| all.into_iter().filter(|s| !s.is_nil());
        let paid = chain(K::then, some([self.list(&e.cost), wrap(K::choose, aim)]));
        let steps = chain(K::step, some([paid, run]));
        let steps = if optional {
            say(K::may, [steps])
        } else {
            steps
        };
        let mut out = vec![if mark.is_nil() && lead.is_nil() {
            steps
        } else {
            Run(vec![mark, lead, steps])
        }];
        let me = || self.name(&self.this.code);
        let (group, last) = self.shared(e);
        match e.limit {
            _ if group > 1 => {}
            Some(Limit::Use(n)) => out.push(say(K::use_turn, [me(), raw(n)])),
            Some(Limit::Activate(n)) => out.push(say(K::activate_turn, [raw(n), me()])),
            Some(Limit::Duel(n)) => out.push(say(K::use_duel, [me(), raw(n)])),
            Some(Limit::Copy(_) | Limit::FaceUp(_)) | None => {}
        }
        if group > 1 && last {
            let whose = match e.limit {
                Some(Limit::Use(_) | Limit::Activate(_)) => say(K::one_of_name, [me()]),
                _ => Nil,
            };
            out.push(say(K::one_of, [raw(group), whose]))
        }
        if e.no_reply {
            out.push(K::no_reply.into())
        }
        match e.damage_step {
            Some(true) => out.push(K::in_damage.into()),
            Some(false) => out.push(K::not_in_damage.into()),
            None => {}
        }
        out
    }
    /// Phí của khối kích hoạt không in việc làm nào.
    fn price(&self, e: &Effect) -> Option<Say> {
        (!e.cost.is_empty()).then(|| say(K::to_use, [self.list(&e.cost)]))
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
    fn list(&self, ops: &[Op]) -> Say {
        let e = none();
        chain(K::and, ops.iter().map(|o| self.op(o, &e)))
    }
    fn run(&self, run: &[Item], e: &Effect) -> Say {
        // Bộ kiểm bắt việc làm và từ nối xen kẽ nhau.
        let (mut out, mut join) = (Nil, K::and);
        for i in run {
            match i {
                Item::Join(Join::Then) => join = K::then,
                Item::Join(Join::IfSo) => join = K::if_so,
                Item::Join(Join::And) => join = K::and,
                Item::Join(Join::Also) => join = K::also,
                Item::Op(o) if out.is_nil() => out = self.op(o, e),
                Item::Op(o) => out = say(join, [out, self.op(o, e)]),
            }
        }
        if out.is_nil() {
            K::nothing.into()
        } else {
            out
        }
    }

    fn op(&self, o: &Op, e: &Effect) -> Say {
        let s = |s: &Sel| self.sel(s, e);
        match o {
            Op::Draw(d) => self.dose(
                d,
                [K::draw_you, K::draw_they, K::draw_both],
                K::unit_card,
                e,
            ),
            Op::Mill(d) => self.dose(
                d,
                [K::mill_you, K::mill_they, K::mill_both],
                K::unit_mill,
                e,
            ),
            Op::Gain(d) => self.dose(d, [K::gain_you, K::gain_they, K::gain_both], K::unit_lp, e),
            Op::Damage(d) => {
                let (n, who) = split(d, Side::Theirs);
                let k = by(who, [K::hit_you, K::hit_they, K::hit_both]);
                say(k, [self.amount(n, K::unit_damage, e)])
            }
            Op::Pay(Num::Half {
                half_lp: Side::Mine,
            }) => K::pay_half.into(),
            Op::Pay(n) => say(K::pay, [self.amount(n, K::unit_lp, e)]),
            Op::Destroy(x) => say(K::destroy, [s(x)]),
            Op::Banish(x) => say(K::banish, [s(x)]),
            Op::Send(x) => say(K::send, [s(x)]),
            Op::Discard(x) => match x {
                Sel::Pick(p) if p.by == Side::Both => say(K::discard_each, [self.pick(p, false)]),
                Sel::Pick(p) if p.by == Side::Theirs => {
                    let mut what = self.pick(p, false);
                    what.swap(K::of_they, &Nil);
                    say(K::discard_they, [what])
                }
                x => say(K::discard, [s(x)]),
            },
            Op::Tribute(x) => say(K::tribute, [s(x)]),
            Op::Detach(n) => say(K::detach, [raw(n)]),
            Op::ToHand(x) => self.to_hand(x, e),
            Op::ToDeck(x) => say(K::to_deck, [s(x)]),
            Op::ToField(x) => say(K::to_field, [s(x)]),
            Op::Reveal(x) => say(K::reveal, [s(x)]),
            Op::Summon { what, pose } => {
                let what = match what {
                    Sel::Pick(p) => self.pick(p, true),
                    Sel::All(f) => say(K::all, [self.what(f, true)]),
                    x => s(x),
                };
                let pose = pose.map_or(Nil, |p| say(K::in_pose, [stance(p)]));
                say(K::summon, [what, pose])
            }
            Op::Fuse { of, with } => say(K::fuse, [self.noun(&monster(of)), places(with)]),
            Op::RiteSummon { of, with, exact } => say(
                if *exact { K::rite_exact } else { K::rite_over },
                [self.what(&monster(of), false), places(with)],
            ),
            Op::Token { n, card } => say(K::token, [raw(n), self.name(card)]),
            Op::Negate(What::Activation) => K::negate_activation.into(),
            Op::Negate(What::Effect) => K::negate_effect.into(),
            Op::Negate(What::Summon) => K::negate_summon.into(),
            Op::Negate(What::Attack) => K::negate_attack.into(),
            Op::Give { to, give, until } => say(
                K::give,
                [
                    s(to),
                    self.gives(give, until.is_none()),
                    until.map_or(Nil, till),
                ],
            ),
            Op::Lock {
                who: Side::Both,
                no,
                until: None,
            } => say(K::ban_none, [self.ban(no)]),
            Op::Lock { who, no, until } => say(
                by(*who, [K::ban_you, K::ban_they, K::ban_both]),
                [self.ban(no), until.map_or(Nil, till)],
            ),
            Op::Turn { what, to } => match to {
                Pose::Down => say(K::turn_down, [s(what)]),
                Pose::Swap => say(K::turn_swap, [s(what)]),
                Pose::Attack | Pose::Defense => say(K::turn_to, [s(what), stance(*to)]),
            },
            Op::Control { what, until } => say(K::control, [s(what), till(*until)]),
            Op::Equip(x) => say(K::equip, [s(x)]),
            Op::Attach(x) => say(K::attach, [s(x)]),
            Op::Counter { on, name, n } => say(
                if *n < 0 {
                    K::counter_off
                } else {
                    K::counter_on
                },
                [raw(n.abs()), raw(name), s(on)],
            ),
            Op::MoreSummon(n) => say(K::more_summon, [raw(n)]),
            Op::EndBattle => K::end_battle.into(),
            Op::If { test, run } => say(K::if_then, [self.conds(test, false), self.run(run, e)]),
            Op::Coin { heads, tails } => say(K::coin, [self.run(heads, e), self.run(tails, e)]),
            Op::Choose(all) => {
                let all = all.iter().map(|r| self.run(r, e));
                say(K::choose_one, [chain(K::or_else, all)])
            }
            Op::Later { at, run } => say(K::later, [phase(*at), self.run(run, e)]),
            Op::Win => K::win.into(),
        }
    }
    /// Khoá cho "bạn", "đối thủ" và "cả hai"; không nói ai thì là bạn.
    fn dose(&self, d: &Dose, keys: [K; 3], unit: K, e: &Effect) -> Say {
        let (n, who) = split(d, Side::Mine);
        say(by(who, keys), [self.amount(n, unit, e)])
    }
    fn amount(&self, n: &Num, unit: K, e: &Effect) -> Say {
        let unit = unit.into();
        match n {
            Num::N(n) => say(K::amount, [raw(n), unit]),
            Num::Per { per, each } => say(K::amount_per, [raw(per), unit, self.what(each, false)]),
            Num::Among { per, among } => say(K::amount_per, [raw(per), unit, self.sel(among, e)]),
            Num::Half { half_lp } => {
                let k = [K::half_lp_you, K::half_lp_they, K::half_lp_both];
                say(by(*half_lp, k), [unit])
            }
            Num::Atk { atk_of, half } => say(
                if *half { K::as_half_atk } else { K::as_atk },
                [unit, self.sel(atk_of, e)],
            ),
            Num::Def { def_of } => say(K::as_def, [unit, self.sel(def_of, e)]),
        }
    }
    /// "+700 công", "mất 100 công với mỗi…".
    fn change(&self, n: &Num, stat: K) -> Say {
        let e = none();
        match n {
            Num::N(n) if *n < 0 => say(K::lose, [self.amount(&Num::N(-n), stat, &e)]),
            Num::Per { per, each } if *per < 0 => {
                let each = each.clone();
                say(
                    K::lose,
                    [self.amount(&Num::Per { per: -per, each }, stat, &e)],
                )
            }
            n => say(K::gain_stat, [self.amount(n, stat, &e)]),
        }
    }
    fn gives(&self, give: &[Give], still: bool) -> Say {
        chain(K::and, give.iter().map(|g| self.give(g, still)))
    }
    fn give(&self, g: &Give, still: bool) -> Say {
        let is = |n: &Num, stat: K| match n {
            Num::N(n) => say(K::stat_is, [stat.into(), raw(n)]),
            n => say(K::stat_as, [self.amount(n, stat, &none())]),
        };
        match g {
            Give::Atk(n) => self.change(n, K::unit_atk),
            Give::Def(n) => self.change(n, K::unit_def),
            Give::AtkIs(n) => is(n, K::unit_atk),
            Give::DefIs(n) => is(n, K::unit_def),
            Give::OriginalAtk(n) => say(K::base_atk, [raw(n)]),
            Give::OriginalTimes(n) => say(K::base_times, [raw(n)]),
            Give::AtkHalved => K::atk_halved.into(),
            Give::Swapped => K::swapped.into(),
            Give::Level(n) if *n < 0 => say(K::level_down, [raw(-n)]),
            Give::Level(n) => say(K::level_up, [raw(n)]),
            Give::NoDestroy(By::Battle) => K::safe_battle.into(),
            Give::NoDestroy(By::Effect) => K::safe_effect.into(),
            Give::NoDestroy(By::Any) => K::safe_any.into(),
            Give::Shield(by) => {
                let how = match by {
                    By::Battle => K::broken_battle,
                    By::Effect => K::broken_effect,
                    By::Any => K::broken_any,
                };
                // Từ hiệu ứng đã giải thì dùng một lần là hết.
                let which = if still {
                    K::first_each_turn
                } else {
                    K::next_time
                };
                say(K::shield, [how.into(), which.into()])
            }
            Give::Untargetable => K::untargetable.into(),
            Give::Negated => K::negated.into(),
            Give::Pierce => K::pierce.into(),
            Give::NoAttack => K::no_attack.into(),
            Give::Direct => K::direct.into(),
            Give::Attacks(n) => say(K::attacks, [raw(n)]),
            Give::Lure => K::lure.into(),
            Give::Hidden => K::hidden.into(),
        }
    }
    fn ban(&self, no: &No) -> Say {
        match no {
            No::NormalSummon => K::do_normal.into(),
            No::SpecialSummon(f) if *f == Filter::default() => K::do_special.into(),
            No::SpecialSummon(f) => {
                let zones = wrap(K::gap, or(f.at.iter().map(|z| from(*z))));
                let f = monster(f);
                say(K::do_special_of, [self.noun(&f), zones, self.except(&f)])
            }
            No::Activate(f) => say(K::do_activate, [self.what(f, false)]),
            No::Attack => K::do_attack.into(),
            No::EnterBattle => K::do_battle.into(),
            No::Search => K::do_search.into(),
        }
    }
    fn to_hand(&self, x: &Sel, e: &Effect) -> Say {
        // Lá của bộ phụ không lên tay được, lõi trả nó về bộ phụ.
        if *x == Sel::This && self.this.ty.extra() {
            return say(K::to_extra, [K::this_card.into()]);
        }
        let home = |f: &Filter| f.at.is_empty() || f.at.iter().any(|z| field(*z));
        // "Trừ lá…" đứng sau "lên tay", không đứng ngay sau danh từ.
        let place = |f: &Filter| say(K::thing, [self.noun(f), whereabouts(f, true), Nil]);
        let (what, field, tail) = match x {
            Sel::Pick(p) => (
                Run(vec![count(p), place(&p.of)]),
                home(&p.of),
                self.except(&p.of),
            ),
            Sel::All(f) => (say(K::all, [place(f)]), home(f), self.except(f)),
            x => {
                let of = match x {
                    Sel::Target => e.target.first(),
                    Sel::Second => e.target.get(1),
                    _ => None,
                };
                let home = of.map_or(!matches!(x, Sel::This), |p| home(&p.of));
                (self.sel(x, e), home, Nil)
            }
        };
        say(
            if field { K::back_to_hand } else { K::to_hand },
            [what, tail],
        )
    }

    fn sel(&self, s: &Sel, e: &Effect) -> Say {
        let many = |i: usize| e.target.get(i).is_some_and(|t| t.n > 1);
        match s {
            Sel::Target if many(0) => K::targets_it,
            Sel::Target if e.target.len() > 1 => K::target_first,
            Sel::Target => K::target_it,
            Sel::Second if many(1) => K::targets_second,
            Sel::Second => K::target_second,
            Sel::This => K::this_card,
            Sel::It => K::that_card,
            Sel::Cause => match e.on {
                Some(
                    On::Summoned(_)
                    | On::Flipped(_)
                    | On::AttackDeclared(_)
                    | On::Aimed(_)
                    | On::Fight(..)
                    | On::BeatInBattle(_),
                ) => K::that_monster,
                _ => K::that_card,
            },
            Sel::Partner if matches!(e.on, Some(On::Used(_))) => K::new_monster,
            Sel::Partner => K::its_foe,
            Sel::Answered if matches!(e.on, Some(On::Summoning(_))) => K::that_monster,
            Sel::Answered => K::that_card,
            Sel::Host => K::host,
            Sel::Paid => K::paid_card,
            Sel::Pick(p) => return self.pick(p, false),
            Sel::All(f) => {
                let mut what = self.what(f, false);
                what.swap(K::of_any, &K::of_both.into());
                return say(K::all, [what]);
            }
        }
        .into()
    }
    fn pick(&self, p: &Pick, from: bool) -> Say {
        let who = match p.by {
            Side::Theirs => K::they_choose.into(),
            Side::Mine | Side::Both => Nil,
        };
        let luck = if p.random { K::at_random.into() } else { Nil };
        let count = if p.of.cause && p.n == 1 {
            Nil
        } else {
            count(p)
        };
        say(K::pick, [count, self.what(&p.of, from), luck, who])
    }

    /// Danh từ và tính chất, chưa nói ở đâu.
    fn noun(&self, f: &Filter) -> Say {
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
        let kind = match f.class {
            _ if f.types.len() == 9 && !f.types.iter().any(|t| monsters.contains(t)) => {
                K::spell_trap.into()
            }
            _ if !f.types.is_empty() => or(f.types.iter().map(|t| kind(*t).into())),
            Some(Class::Monster) => K::monster.into(),
            Some(Class::Spell) => K::spell.into(),
            Some(Class::Trap) => K::trap.into(),
            None if support => K::spell_trap.into(),
            None if monster => K::monster.into(),
            None => K::card_any.into(),
        };
        let flag = |on: bool, k: K| if on { k.into() } else { Nil };
        let either = |v: Option<bool>, yes: K, no: K| {
            v.map_or(Nil, |v| if v { yes.into() } else { no.into() })
        };
        say(
            K::noun,
            [
                kind,
                f.theme.as_ref().map_or(Nil, |t| say(K::gap, [raw(t)])),
                either(f.tuner, K::adj_tuner, K::adj_not_tuner),
                either(f.effect, K::adj_effect, K::adj_no_effect),
                either(f.face.map(|x| x == Face::Up), K::adj_up, K::adj_down),
                f.pose.map_or(Nil, |p| say(K::in_pose, [stance(p)])),
                f.level
                    .map_or(Nil, |[a, b]| say(K::gap, [range(K::unit_level, a, b, 12)])),
                f.atk.map_or(Nil, |[a, b]| {
                    say(K::adj_having, [range(K::unit_atk, a, b, 9999)])
                }),
                // Đứng cuối: "quái khác cấp 4" đọc thành "quái không phải cấp 4".
                flag(f.other, K::adj_other),
                flag(f.cause, K::adj_that),
            ],
        )
    }
    fn except(&self, f: &Filter) -> Say {
        f.except
            .as_ref()
            .map_or(Nil, |c| say(K::except, [self.name(c)]))
    }
    /// `from`: "từ mộ của bạn" thay vì "trong mộ của bạn".
    fn what(&self, f: &Filter, from: bool) -> Say {
        say(
            K::thing,
            [self.noun(f), whereabouts(f, from), self.except(f)],
        )
    }

    fn watch(&self, w: &Watch) -> Say {
        if w.this {
            return K::this_card.into();
        }
        if w.host {
            return K::host.into();
        }
        w.of.as_ref().map_or(K::a_monster.into(), |f| {
            let what = match f.side {
                Side::Both if f.at.iter().all(|z| field(*z)) => {
                    say(K::thing, [self.noun(f), Nil, self.except(f)])
                }
                _ => self.what(f, false),
            };
            say(K::one, [what])
        })
    }
    fn on(&self, on: &On, when: bool) -> Say {
        let watch = |w: &Watch| self.watch(w);
        let from = |w: &Watch| wrap(K::gap, or(w.from.iter().map(|z| from(*z))));
        let doer = |w: &Watch| match w.by {
            Side::Mine => K::by_you.into(),
            Side::Theirs => K::by_they.into(),
            Side::Both => Nil,
        };
        let person = |s: Side| by(s, [K::you, K::they, K::someone]).into();
        let why = |w: &Watch| {
            let all = w.why.iter().map(|v| {
                match v {
                    Via::Battle => K::why_battle,
                    Via::Effect => K::why_effect,
                    Via::Cost => K::why_cost,
                    Via::Tribute => K::why_tribute,
                    Via::Material => K::why_material,
                }
                .into()
            });
            wrap(K::gap, or(all))
        };
        let event = match on {
            On::Summoned(w) => say(
                K::on_summoned,
                [watch(w), doer(w), summoned(&w.how), from(w)],
            ),
            On::Flipped(w) => say(K::on_flipped, [watch(w), doer(w)]),
            On::ToGrave(w) => say(K::on_grave, [watch(w), doer(w), from(w), why(w)]),
            On::Destroyed(w) => say(K::on_destroyed, [watch(w), doer(w), from(w), why(w)]),
            On::Left(w) => {
                let due = match w.by {
                    Side::Mine => K::due_you.into(),
                    Side::Theirs => K::due_they.into(),
                    Side::Both => Nil,
                };
                say(K::on_left, [watch(w), due, why(w)])
            }
            On::Banished(w) => say(K::on_banished, [watch(w), doer(w), from(w), why(w)]),
            On::Used(w) => {
                let roles = [
                    (Via::Material, K::as_material),
                    (Via::Tribute, K::as_tribute),
                ];
                let role = roles
                    .into_iter()
                    .filter(|(v, _)| w.why.is_empty() || w.why.contains(v))
                    .map(|(_, k)| k.into());
                let goal = if w.how.is_empty() {
                    Nil
                } else {
                    say(K::used_to, [summoned(&w.how)])
                };
                let mut place = from(w);
                place.swap(K::from_field, &K::at_field.into());
                say(K::on_used, [watch(w), place, doer(w), or(role), goal])
            }
            On::AttackDeclared(w) => say(K::on_attack, [watch(w)]),
            On::Aimed(w) => say(K::on_aimed, [watch(w)]),
            On::Fight(at, w) => {
                let at = match at {
                    FightAt::Start => K::fight_start,
                    FightAt::Before => K::fight_before,
                    FightAt::Calc => K::fight_calc,
                    FightAt::After => K::fight_after,
                    FightAt::End => K::fight_end,
                };
                say(K::on_fight, [watch(w), at.into()])
            }
            On::BeatInBattle(w) => say(K::on_beat, [watch(w)]),
            On::Damaged(side, w) => {
                let source = if w.this || w.host || w.of.is_some() {
                    say(K::due_to, [watch(w)])
                } else {
                    Nil
                };
                say(K::on_damaged, [person(*side), why(w), source])
            }
            // Ba việc dưới đây tự có lời mở đầu.
            On::Phase(p, side) => return say(K::during_of, [phase(*p), owner(*side)]),
            On::Activated(w) => {
                let class = or(w.class.iter().map(|c| {
                    match c {
                        Class::Monster => K::act_monster,
                        Class::Spell => K::act_spell,
                        Class::Trap => K::act_trap,
                    }
                    .into()
                }));
                let does = or(w.does.iter().map(|d| {
                    match d {
                        Does::Draw => K::does_draw,
                        Does::Search => K::does_search,
                        Does::Summon => K::does_summon,
                        Does::Destroy => K::does_destroy,
                        Does::Banish => K::does_banish,
                        Does::Burn => K::does_burn,
                        Does::Negate => K::does_negate,
                        Does::GraveSummon => K::does_grave_summon,
                    }
                    .into()
                }));
                let what = match (class.is_nil(), does.is_nil()) {
                    (true, true) => K::act_any.into(),
                    (true, false) => say(K::act_with, [does]),
                    (false, true) => class,
                    (false, false) => say(K::act_class_with, [class, does]),
                };
                return say(K::on_activated, [person(w.side), what]);
            }
            On::Summoning(w) => {
                let what =
                    w.of.as_ref()
                        .map_or(K::monster.into(), |f| self.what(f, false));
                return say(K::on_summoning, [person(w.by), summoned(&w.how), what]);
            }
        };
        say(if when { K::when } else { K::cond_if }, [event])
    }
    /// Lượt và pha đọc thẳng là "trong…", điều kiện khác cần "nếu", hoặc "và" khi đứng sau một sự kiện.
    fn conds(&self, c: &[Cond], joined: bool) -> Say {
        // "Bạn có" đã nói của ai rồi, nên bỏ "của bạn" ở phần nơi chốn. Vẫn nói "trên sân",
        // không thì "bạn không có quái" đọc thành cả trên tay. Ngửa, úp hay thế thì đã là trên sân.
        let thing = |f: &Filter| {
            let vague = f.at.iter().all(|z| field(*z)) && f.face.is_none() && f.pose.is_none();
            let bare = Filter {
                side: if vague || f.side == Side::Both {
                    Side::Both
                } else {
                    Side::Mine
                },
                ..f.clone()
            };
            let mut place = whereabouts(&bare, false);
            place.swap(K::of_you, &Nil);
            say(K::thing, [self.noun(f), place, self.except(f)])
        };
        let (mut times, mut facts) = (vec![], vec![]);
        for c in c {
            match c {
                Cond::Have { of, min: 1 } => {
                    let k = by(of.side, [K::has_you, K::has_they, K::has_any]);
                    facts.push(say(k, [thing(of)]))
                }
                Cond::Have { of, min } => {
                    let k = by(of.side, [K::has_n_you, K::has_n_they, K::has_n_any]);
                    facts.push(say(k, [raw(min), thing(of)]))
                }
                Cond::None(f) => {
                    let k = by(f.side, [K::lacks_you, K::lacks_they, K::lacks_any]);
                    facts.push(say(k, [thing(f)]))
                }
                Cond::Compare { more, than } => facts.push(say(
                    K::more_than,
                    [self.what(more, false), self.what(than, false)],
                )),
                Cond::Turn(s) => {
                    times.push(by(*s, [K::turn_you, K::turn_they, K::turn_any]).into())
                }
                Cond::Phase(p) => times.push(say(K::during, [or(p.iter().map(|p| phase(*p)))])),
                Cond::LpAtMost(s, n) => {
                    let k = by(*s, [K::lp_most_you, K::lp_most_they, K::lp_most_any]);
                    facts.push(say(k, [raw(n)]))
                }
                Cond::LpBehind => facts.push(K::lp_behind.into()),
            }
        }
        // "Bạn có A và có B", không lặp lại "bạn".
        for f in facts.iter_mut().skip(1) {
            if let Say::Of(k, _) = f {
                *k = match *k {
                    K::has_you => K::has_any,
                    K::has_n_you => K::has_n_any,
                    k => k,
                }
            }
        }
        let facts = chain(K::and, facts);
        let times = chain(K::comma, times);
        match (times.is_nil(), facts.is_nil()) {
            (true, true) => Nil,
            (true, false) if joined => say(K::and_if, [facts]),
            (true, false) => say(K::cond_if, [facts]),
            (false, true) => times,
            (false, false) => say(K::times_if, [times, facts]),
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
fn monster(f: &Filter) -> Filter {
    Filter {
        class: Some(Class::Monster),
        ..f.clone()
    }
}
fn count(p: &Pick) -> Say {
    say(if p.up_to { K::count_upto } else { K::count }, [raw(p.n)])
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
/// "trên tay", "trong mộ".
fn at(z: Zone) -> Say {
    match z {
        Zone::Deck => K::at_deck,
        Zone::Hand => K::at_hand,
        Zone::Monster | Zone::Support | Zone::Ground => K::at_field,
        Zone::Grave => K::at_grave,
        Zone::Out => K::at_out,
        Zone::Extra => K::at_extra,
        Zone::Under => K::at_under,
        // Quái đang chờ được gọi, chưa ở đâu cả. Không dữ liệu nào nhắc tới.
        Zone::Void => K::at_void,
    }
    .into()
}
/// "từ tay", "từ mộ".
fn from(z: Zone) -> Say {
    match z {
        Zone::Deck => K::from_deck,
        Zone::Hand => K::from_hand,
        Zone::Monster | Zone::Support | Zone::Ground | Zone::Void => K::from_field,
        Zone::Grave => K::from_grave,
        Zone::Out => K::from_out,
        Zone::Extra => K::from_extra,
        Zone::Under => K::from_under,
    }
    .into()
}
/// Ba vùng trên sân đọc như nhau thì chỉ nói một lần.
fn zones(all: &[Zone], say: fn(Zone) -> Say) -> Say {
    let mut all: Vec<Say> = all.iter().map(|z| say(*z)).collect();
    all.dedup();
    or(all)
}
fn places(f: &Filter) -> Say {
    let mut at = if f.at.is_empty() {
        K::at_field.into()
    } else {
        zones(&f.at, at)
    };
    if f.side == Side::Mine {
        at.swap(K::at_field, &K::at_field_you.into())
    }
    at
}
fn owner(s: Side) -> Say {
    match s {
        Side::Mine => K::of_you.into(),
        Side::Theirs => K::of_they.into(),
        Side::Both => Nil,
    }
}
/// " của đối thủ trên sân", " trong mộ của bạn", " trên tay".
fn whereabouts(f: &Filter, away: bool) -> Say {
    if f.at.is_empty() || f.at.iter().all(|z| field(*z)) {
        // Vùng quái là chỗ mặc định: có chủ thì khỏi nói "trên sân".
        let shown = f.side == Side::Both || f.at.iter().any(|z| *z != Zone::Monster);
        return if f.cause {
            Nil
        } else {
            let place = if shown {
                say(K::gap, [K::at_field.into()])
            } else {
                Nil
            };
            say(K::on_field, [owner(f.side), place])
        };
    }
    let whose = match f.side {
        Side::Both => K::of_any.into(),
        // Tay và bộ bài mà không nói của ai thì là của mình.
        Side::Mine
            if f.at
                .iter()
                .all(|z| matches!(z, Zone::Hand | Zone::Deck | Zone::Extra) || field(*z)) =>
        {
            Nil
        }
        s => owner(s),
    };
    say(
        K::place,
        [zones(&f.at, if away { from } else { at }), whose],
    )
}
fn range(what: K, a: i32, b: i32, top: i32) -> Say {
    let what = what.into();
    if a == b {
        say(K::range_is, [what, raw(a)])
    } else if a <= 1 {
        say(K::range_down, [what, raw(b)])
    } else if b >= top {
        say(K::range_up, [what, raw(a)])
    } else {
        say(K::range_to, [what, raw(a), raw(b)])
    }
}
fn summoned(how: &[How]) -> Say {
    if how.is_empty() {
        return K::how_any.into();
    }
    let both = how.contains(&How::Normal) && how.contains(&How::Tribute);
    let mut all: Vec<Say> = how
        .iter()
        .map(|h| {
            match h {
                How::Normal | How::Tribute if both => K::how_normal,
                How::Normal => K::how_no_tribute,
                How::Tribute => K::how_tribute,
                How::Flip => K::how_flip,
                How::Special => K::how_special,
                How::Fusion => K::how_fusion,
                How::Ritual => K::how_ritual,
                How::Synchro => K::how_synchro,
                How::Xyz => K::how_xyz,
                How::Link => K::how_link,
            }
            .into()
        })
        .collect();
    all.dedup();
    or(all)
}
fn stance(p: Pose) -> Say {
    match p {
        Pose::Attack => K::stance_attack,
        Pose::Defense => K::stance_defense,
        Pose::Down => K::stance_down,
        Pose::Swap => K::stance_swap,
    }
    .into()
}
fn till(u: Until) -> Say {
    match u {
        Until::DamageEnd => K::till_damage,
        Until::EndPhase => K::till_end_phase,
        Until::TurnEnd => K::till_turn,
        Until::NextTurnEnd => K::till_next_turn,
        Until::TheirTurnEnd => K::till_their_turn,
        Until::Forever => return Nil,
    }
    .into()
}
fn phase(p: PhaseIs) -> Say {
    match p {
        PhaseIs::Draw => K::phase_draw,
        PhaseIs::Standby => K::phase_standby,
        PhaseIs::Main => K::phase_main,
        PhaseIs::Battle => K::phase_battle,
        PhaseIs::End => K::phase_end,
    }
    .into()
}
fn kind(t: Type) -> K {
    match t {
        Type::Normal => K::type_normal,
        Type::Effect => K::type_effect,
        Type::Ritual => K::type_ritual,
        Type::Fusion => K::type_fusion,
        Type::Synchro => K::type_synchro,
        Type::Xyz => K::type_xyz,
        Type::Link => K::type_link,
        Type::Token => K::type_token,
        Type::Spell => K::type_spell,
        Type::Quick => K::type_quick,
        Type::Continuous => K::type_continuous,
        Type::Equip => K::type_equip,
        Type::Field => K::type_field,
        Type::Rite => K::type_rite,
        Type::Trap => K::type_trap,
        Type::Lasting => K::type_lasting,
        Type::Counter => K::type_counter,
    }
}
