//! Bộ kiểm dữ liệu lá, mục 4.2 của bản thiết kế. Trả về mọi lỗi cùng lúc, kèm mã lá.
use super::{card_text, data::*};
use std::collections::{BTreeMap, BTreeSet};

pub const ARROWS: [&str; 8] = [
    "top_left",
    "top",
    "top_right",
    "left",
    "right",
    "bottom_left",
    "bottom",
    "bottom_right",
];

pub fn read(text: &str) -> Result<Vec<Row>, Vec<String>> {
    let (mut rows, mut bad) = (vec![], vec![]);
    for (i, line) in text
        .lines()
        .enumerate()
        .filter(|(_, l)| !l.trim().is_empty())
    {
        match serde_json::from_str::<Row>(line) {
            Ok(r) => rows.push(r),
            Err(e) => bad.push(format!("dòng {}: {e}", i + 1)),
        }
    }
    bad.extend(check(&rows));
    if bad.is_empty() {
        Ok(rows)
    } else {
        Err(bad)
    }
}

/// SET-1, SET-2, SET-4.
pub fn legal_deck(main: &[&Row], extra: &[&Row]) -> Result<(), String> {
    if !(40..=60).contains(&main.len()) {
        return Err(format!(
            "Main Deck có {} lá, phải từ 40 tới 60.",
            main.len()
        ));
    }
    if extra.len() > 15 {
        return Err(format!("Extra Deck có {} lá, tối đa 15.", extra.len()));
    }
    if let Some(r) = main.iter().find(|r| r.ty.extra() || r.ty == Type::Token) {
        return Err(format!("\"{}\" không nằm trong Main Deck được.", r.name));
    }
    if let Some(r) = extra.iter().find(|r| !r.ty.extra()) {
        return Err(format!("\"{}\" không nằm trong Extra Deck được.", r.name));
    }
    let mut count = BTreeMap::new();
    for r in main.iter().chain(extra) {
        *count.entry(&r.name).or_insert(0) += 1;
    }
    match count.into_iter().find(|(_, n)| *n > 3) {
        Some((name, n)) => Err(format!("Bộ bài có {n} lá \"{name}\", tối đa 3.")),
        None => Ok(()),
    }
}

pub fn check(rows: &[Row]) -> Vec<String> {
    let mut bad = vec![];
    let codes: BTreeMap<&str, &Row> = rows.iter().map(|r| (r.code.as_str(), r)).collect();
    let themes: BTreeSet<&str> = rows.iter().map(|r| r.theme.as_str()).collect();
    let (mut seen, mut names, mut deeds) = (BTreeSet::new(), BTreeSet::new(), BTreeMap::new());
    for r in rows {
        let mut say = |t: String| bad.push(format!("{}: {t}", r.code));
        if !seen.insert(&r.code) {
            say("trùng mã".into())
        }
        if !names.insert(r.name.to_lowercase()) {
            say(format!("trùng tên \"{}\"", r.name))
        }
        let json = serde_json::to_value(r).expect("dữ liệu thuần");
        mentions(&json, &mut |key, word| match key {
            "card" | "except" if !codes.contains_key(word) => say(format!("mã lạ {word}")),
            "theme" if !themes.contains(word) => say(format!("hệ lạ {word}")),
            _ => {}
        });
        shape(r, &mut say);
        for (i, e) in r.fx.iter().enumerate() {
            let mut say = |t: &str| say(format!("hiệu ứng {}: {t}", i + 1));
            kind(r, e, &mut say);
            steps(r, e, &mut say);
            limits(e, i, &mut say);
        }
        for op in r.fx.iter().flat_map(|e| ops(&e.run)).flat_map(Op::deep) {
            if let Op::Token { card, .. } = op {
                if codes
                    .get(card.as_str())
                    .is_some_and(|c| c.ty != Type::Token)
                {
                    say(format!("{card} không phải token"))
                }
            }
        }
        let long = card_text(r, rows).chars().count();
        if long > 420 {
            say(format!("lời in dài {long} ký tự, tối đa 420"))
        }
        if !r.fx.is_empty() || r.own_way.is_some() {
            // Hành vi của một lá: mọi thứ trừ tên, hệ và chỉ số.
            let deed = serde_json::to_string(&(r.ty, &r.needs, &r.own_way, r.summon_once, &r.fx))
                .expect("dữ liệu thuần");
            if let Some(other) = deeds.insert(deed, &r.code) {
                say(format!("trùng hiệu ứng với {other}"))
            }
        }
    }
    bad
}

/// Đi trên JSON để không lệnh mới nào bị bỏ sót khi tìm mã lá và tên hệ.
pub(super) fn mentions(v: &serde_json::Value, found: &mut impl FnMut(&str, &str)) {
    match v {
        serde_json::Value::Object(m) => m.iter().for_each(|(k, v)| match v.as_str() {
            Some(word) => found(k, word),
            None => mentions(v, found),
        }),
        serde_json::Value::Array(a) => a.iter().for_each(|v| mentions(v, found)),
        _ => {}
    }
}

fn shape(r: &Row, say: &mut impl FnMut(String)) {
    let monster = r.ty.class() == Class::Monster;
    if monster && !(1..=12).contains(&r.level) {
        say("quái phải có cấp từ 1 tới 12".into())
    }
    if !monster && (r.level, r.atk, r.def) != (0, 0, 0) {
        say("phép và bẫy không có cấp, công, thủ".into())
    }
    if r.ty.extra() == r.needs.is_empty() {
        say("quái Extra Deck phải có `needs`, lá khác thì không".into())
    }
    if r.needs.iter().any(|p| p.n[1] == 0 || p.n[0] > p.n[1]) {
        say("số nguyên liệu sai".into())
    }
    if r.arrows.len()
        != if r.ty == Type::Link {
            r.level as usize
        } else {
            0
        }
    {
        say("số mũi tên phải bằng Link Rating, lá khác thì không có".into())
    }
    for (i, a) in r.arrows.iter().enumerate() {
        if !ARROWS.contains(&a.as_str()) || r.arrows[..i].contains(a) {
            say(format!("mũi tên lạ {a}"))
        }
    }
    if matches!(r.ty, Type::Normal | Type::Token) && !r.fx.is_empty() {
        say("quái thường và token không có hiệu ứng".into())
    }
    if !monster && !r.fx.iter().any(|e| e.kind == Kind::Activate) {
        say("phép và bẫy cần một khối `activate`, `do` có thể rỗng".into())
    }
    if r.fx.len() > 8 {
        say("quá 8 hiệu ứng".into())
    }
}

fn kind(r: &Row, e: &Effect, say: &mut impl FnMut(&str)) {
    let monster = r.ty.class() == Class::Monster;
    let fast = e.speed(r.ty) > 1;
    match e.kind {
        Kind::Activate if monster => say("quái không dùng `activate`"),
        Kind::Activate if e.on.is_some() && !fast => say("lá này quá chậm để đáp trả"),
        Kind::Trigger if e.on.is_none() => say("`trigger` cần `on`"),
        Kind::Flip if !monster => say("chỉ quái có `flip`"),
        Kind::Ignition | Kind::Static | Kind::Flip if e.on.is_some() => {
            say("loại này không có `on`")
        }
        _ => {}
    }
    match e.on {
        Some(On::Activated(_) | On::Summoning(_)) if !fast => {
            say("chỉ hiệu ứng nhanh và bẫy đáp được việc còn treo")
        }
        Some(On::Phase(..)) if e.kind != Kind::Trigger => say("`phase` chỉ đi với `trigger`"),
        _ => {}
    }
    if e.must && !matches!(e.kind, Kind::Trigger | Kind::Flip) {
        say("`must` chỉ đi với `trigger` và `flip`")
    }
    if e.must && e.when {
        say("hiệu ứng bắt buộc không lỡ thời điểm, bỏ `when`")
    }
    if r.ty == Type::Equip && e.kind == Kind::Activate && e.target.is_empty() {
        say("trang bị phải chọn mục tiêu")
    }
    if e.kind == Kind::Static {
        if !e.cost.is_empty() || !e.target.is_empty() || e.limit.is_some() {
            say("hiệu ứng duy trì không có phí, mục tiêu hay giới hạn")
        }
        if ops(&e.run).any(|o| !matches!(o, Op::Give { .. } | Op::Lock { .. } | Op::Win)) {
            say("hiệu ứng duy trì chỉ gồm `give`, `lock` hoặc `win`")
        }
        if e.from.contains(&Zone::Hand) && ops(&e.run).any(|o| *o != Op::Win) {
            say("hiệu ứng duy trì ở tay chỉ được chứa `win`")
        }
    }
}

fn steps(r: &Row, e: &Effect, say: &mut impl FnMut(&str)) {
    let all: Vec<&Op> = ops(&e.run).flat_map(Op::deep).collect();
    for run in std::iter::once(e.run.as_slice()).chain(all.iter().flat_map(|o| o.inner())) {
        if run.windows(2).any(|p| {
            matches!(
                p,
                [Item::Op(_), Item::Op(_)] | [Item::Join(_), Item::Join(_)]
            )
        }) {
            say("giữa hai bước cần đúng một từ nối")
        }
        if matches!(run.first(), Some(Item::Join(_))) || matches!(run.last(), Some(Item::Join(_))) {
            say("từ nối đứng lẻ")
        }
    }
    let uses = |s: Sel| all.iter().flat_map(|o| o.sels()).any(|x| *x == s);
    if uses(Sel::Target) == e.target.is_empty() {
        say("`target` khai và `target` dùng phải đi cùng nhau")
    }
    if uses(Sel::Second) != (e.target.len() > 1) {
        say("`second` khai và `second` dùng phải đi cùng nhau")
    }
    if e.target.len() > 2 {
        say("tối đa hai nhóm mục tiêu")
    }
    for op in &all {
        if let Op::Give { until, .. } | Op::Lock { until, .. } = op {
            match (until, e.kind == Kind::Static) {
                (None, false) => say("thiếu `until`"),
                (Some(_), true) => say("hiệu ứng duy trì không ghi `until`"),
                _ => {}
            }
        }
    }
    for op in &e.cost {
        let pays = match op {
            Op::Pay(_)
            | Op::Discard(_)
            | Op::Send(_)
            | Op::Tribute(_)
            | Op::Banish(_)
            | Op::Detach(_) => true,
            Op::Reveal(_) | Op::ToDeck(_) | Op::ToHand(_) => true,
            Op::Counter { n, .. } => *n < 0,
            _ => false,
        };
        if !pays {
            say("bước này không dùng làm phí được")
        }
        if op
            .sels()
            .iter()
            .any(|s| matches!(s, Sel::Target | Sel::Second))
        {
            say("phí được trả trước khi có mục tiêu")
        }
    }
    let pending = matches!(e.on, Some(On::Activated(_) | On::Summoning(_)));
    let meets = |w: &What| match w {
        What::Activation | What::Effect => matches!(e.on, Some(On::Activated(_))),
        What::Summon => matches!(e.on, Some(On::Summoning(_))),
        What::Attack => matches!(e.on, Some(On::AttackDeclared(_) | On::Aimed(_))),
    };
    if all.iter().any(|o| matches!(o, Op::Negate(w) if !meets(w))) {
        say("không có gì để vô hiệu, `on` phải là việc bị vô hiệu")
    }
    if uses(Sel::Answered) && !pending {
        say("không có gì để đáp, `answered` cần `on` là việc còn treo")
    }
    if uses(Sel::Host) && r.ty != Type::Equip {
        say("chỉ trang bị có `host`")
    }
    hidden(e, &all, say)
}

/// Chọn lá kín của đối thủ thì phải ngẫu nhiên, do đối thủ chọn, hoặc sau khi đã lật cho xem.
fn hidden(e: &Effect, all: &[&Op], say: &mut impl FnMut(&str)) {
    let kept = |f: &Filter| {
        f.side != Side::Mine
            && f.at
                .iter()
                .any(|z| matches!(z, Zone::Hand | Zone::Deck | Zone::Extra))
    };
    let blind = |p: &Pick| p.by == Side::Mine && !p.random && kept(&p.of);
    if e.target.iter().any(blind) {
        say("không được chọn lá kín của đối thủ")
    }
    let mut shown = false;
    for op in e.cost.iter().chain(all.iter().copied()) {
        if !shown
            && op
                .sels()
                .iter()
                .any(|s| matches!(s, Sel::Pick(p) if blind(p)))
        {
            say("không được chọn lá kín của đối thủ")
        }
        shown |= matches!(op, Op::Reveal(Sel::All(f)) if kept(f));
    }
}

fn limits(e: &Effect, i: usize, say: &mut impl FnMut(&str)) {
    match e.limit {
        // shortcut: mỗi hiệu ứng chỉ có một bit "đã dùng" trên lá, đổi thành số đếm khi có lá cần 2 lần
        Some(Limit::Copy(n) | Limit::FaceUp(n)) if n != 1 => say("giới hạn này chỉ nhận 1"),
        Some(Limit::Use(0) | Limit::Activate(0) | Limit::Duel(0)) => {
            say("giới hạn này chỉ nhận 1 trở lên")
        }
        _ => {}
    }
    if e.share.is_some_and(|k| k as usize >= i) {
        say("`share` phải trỏ về hiệu ứng trước")
    }
    // Trigger cần sự kiện mới và lá phép, bẫy tự tiêu, nên chỉ hai loại này tự lặp được.
    let repeats = matches!(e.kind, Kind::Ignition | Kind::Quick);
    let pays = e.cost.iter().any(|o| !matches!(o, Op::Reveal(_)));
    if repeats && e.limit.is_none() && !pays && !e.free {
        say("dùng được vô tận, thêm `limit`, phí, hoặc ghi `free` nếu cố ý")
    }
}
