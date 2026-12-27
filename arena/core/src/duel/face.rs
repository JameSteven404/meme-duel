//! Mặt lá: những gì in trên lá và hiện trong thư viện, suy hết từ một dòng `effects.jsonl`.
use super::data::*;
use super::phrase::{Say, K};
use super::text::card_say;
use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct Printed {
    pub code: String,
    pub name: String,
    pub text: String,
    /// Lời đó tách thành cụm từ, cho bản dịch (`phrase.rs`).
    pub words: String,
    /// `monster`, `spell`, `trap`.
    pub kind: &'static str,
    pub style: &'static str,
    /// Tên hệ mà chữ trên các lá khác gọi tới: "quái Ai Hỏi".
    pub theme: String,
    pub role: &'static str,
    pub speed: i32,
    pub level: i32,
    pub atk: i32,
    pub def: i32,
    pub tuner: bool,
    pub extra: bool,
    pub arrows: Vec<String>,
}

pub fn printed(r: &Row, rows: &[Row]) -> Printed {
    let kind = match r.ty.class() {
        Class::Monster => "monster",
        Class::Spell => "spell",
        Class::Trap => "trap",
    };
    let (style, speed) = match r.ty {
        Type::Normal | Type::Token | Type::Spell => ("normal", 1),
        Type::Trap => ("normal", 2),
        Type::Effect => ("effect", 1),
        Type::Ritual | Type::Rite => ("ritual", 1),
        Type::Fusion => ("fusion", 1),
        Type::Synchro => ("synchro", 1),
        Type::Xyz => ("xyz", 1),
        Type::Link => ("link", 1),
        Type::Quick => ("quickplay", 2),
        Type::Continuous => ("continuous", 1),
        Type::Lasting => ("continuous", 2),
        Type::Equip => ("equip", 1),
        Type::Field => ("field", 1),
        Type::Counter => ("counter", 3),
    };
    let arrows = r
        .arrows
        .iter()
        .map(|a| a.replace("_left", "Left").replace("_right", "Right"));
    let text = match card_say(r, rows) {
        Say::Nil => K::no_effect.into(),
        s => s,
    };
    Printed {
        code: r.code.clone(),
        name: r.name.clone(),
        text: text.text(),
        words: text.words(),
        kind,
        style,
        theme: r.theme.clone(),
        role: role(r, rows),
        speed,
        level: r.level,
        atk: r.atk,
        def: r.def,
        tuner: r.tuner,
        extra: r.ty.extra(),
        arrows: arrows.collect(),
    }
}

/// Lá này giúp gì cho bộ bài. Xếp theo việc đáng kể nhất nó làm được.
fn role(r: &Row, rows: &[Row]) -> &'static str {
    let steps: Vec<(&Effect, &Op)> =
        r.fx.iter()
            .flat_map(|e| ops(&e.run).flat_map(Op::deep).map(move |o| (e, o)))
            .collect();
    let any = |test: &dyn Fn(&Effect, &Op) -> bool| steps.iter().any(|(e, o)| test(e, o));
    let picked = |e: &Effect, s: &Sel, test: &dyn Fn(&Filter) -> bool| match s {
        Sel::Target => e.target.first().is_some_and(|p| test(&p.of)),
        Sel::Second => e.target.get(1).is_some_and(|p| test(&p.of)),
        Sel::Pick(p) => test(&p.of),
        Sel::All(f) => test(f),
        _ => false,
    };
    let from = |z: Zone| move |f: &Filter| f.at.contains(&z);
    let theirs = |f: &Filter| f.side != Side::Mine;
    // Lá thắng, và những mảnh mà lá thắng gọi tên.
    let piece = |c: &Cond| matches!(c, Cond::Have { of, .. } if of.card.as_ref() == Some(&r.code));
    let wins = |e: &Effect| e.run == [Item::Op(Op::Win)];
    let all = rows.iter().flat_map(|w| &w.fx).filter(|e| wins(e));
    if r.fx.iter().any(wins) || all.flat_map(|e| &e.cond).any(piece) {
        return "Thắng đặc biệt";
    }
    let fuses = any(&|_, o| matches!(o, Op::Fuse { .. } | Op::RiteSummon { .. }));
    if r.ty.extra() || matches!(r.ty, Type::Ritual | Type::Rite) || r.level >= 7 || fuses {
        return "Chủ lực";
    }
    let answers = |e: &Effect, _: &Op| e.kind == Kind::Quick;
    if r.ty.class() == Class::Trap || any(&answers) {
        return "Can thiệp";
    }
    if any(&|e, o| match o {
        Op::Negate(_) => true,
        Op::Destroy(s)
        | Op::Banish(s)
        | Op::ToHand(s)
        | Op::ToDeck(s)
        | Op::Control { what: s, .. } => picked(e, s, &theirs) && !picked(e, s, &from(Zone::Deck)),
        _ => false,
    }) {
        return "Can thiệp";
    }
    if any(&|e, o| match o {
        Op::Draw(_) => true,
        Op::ToHand(s) | Op::Summon { what: s, .. } => picked(e, s, &from(Zone::Deck)),
        _ => false,
    }) {
        return "Mở đường";
    }
    let extends = |e: &Effect, o: &Op| {
        matches!(o, Op::Summon { .. } | Op::Token { .. } | Op::MoreSummon(_))
            || matches!(e.on, Some(On::Used(_)))
    };
    if r.own_way.as_ref().is_some_and(|w| !w.only) || any(&extends) {
        return "Nối chuỗi";
    }
    if any(&|e, o| match o {
        Op::EndBattle => true,
        Op::Lock { who, .. } => *who != Side::Mine,
        o => o.sels().into_iter().any(|s| picked(e, s, &theirs)),
    }) {
        return "Can thiệp";
    }
    if any(&|_, o| match o {
        Op::Gain(_) | Op::ToHand(_) | Op::ToDeck(_) => true,
        Op::Give { give, .. } => give.iter().any(|g| {
            use Give::*;
            matches!(
                g,
                NoDestroy(_) | Shield(_) | Untargetable | Lure | Hidden | Def(_)
            )
        }),
        _ => false,
    }) {
        return "Bảo toàn";
    }
    let helps = |_: &Effect, o: &Op| matches!(o, Op::Give { to, .. } if *to != Sel::This);
    if r.fx.is_empty() || r.ty.class() == Class::Spell || any(&helps) {
        return "Hỗ trợ";
    }
    "Dứt điểm"
}
