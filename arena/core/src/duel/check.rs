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
            limits(&r.fx, i, &mut say);
            unbuilt(r, e, &mut say);
        }
        own_way(r, &mut say);
        let alone = |e: &&Effect| {
            e.kind == Kind::Activate
                && matches!(e.limit, Some(Limit::Activate(_)))
                && e.share.is_none()
        };
        if r.fx.iter().filter(alone).count() > 1 {
            say("hai khối kích hoạt cùng giới hạn theo lá thì phải `share`".into())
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
    // SUM-50: lõi chỉ xét `needs`, nên cấp phải ghi ở đó.
    if r.ty == Type::Xyz && r.needs.iter().any(|p| p.of.level != Some([r.level; 2])) {
        say("nguyên liệu Xyz phải ghi `level` đúng bằng Rank".into())
    }
    if r.ty == Type::Xyz && r.needs.iter().map(|p| u32::from(p.n[0])).sum::<u32>() < 2 {
        say("quái Xyz cần từ hai nguyên liệu".into())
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
    // Cửa sổ của lượt gọi còn treo chỉ dành cho việc vô hiệu nó (FET-21).
    if matches!(e.on, Some(On::Summoning(_)))
        && !all.iter().any(|o| matches!(o, Op::Negate(What::Summon)))
    {
        say("đáp `summoning` thì phải vô hiệu lượt gọi")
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
    // Lật tay cho xem thì mới biết tay, chưa biết bộ bài.
    let mut shown: Vec<Zone> = vec![];
    let known = |p: &Pick, shown: &[Zone]| p.of.at.iter().all(|z| shown.contains(z));
    for op in e.cost.iter().chain(all.iter().copied()) {
        if op
            .sels()
            .iter()
            .any(|s| matches!(s, Sel::Pick(p) if blind(p) && !known(p, &shown)))
        {
            say("không được chọn lá kín của đối thủ")
        }
        // Lật tay mình thì không biết gì thêm về tay đối thủ.
        if let Op::Reveal(Sel::All(f)) = op {
            if kept(f) {
                shown.extend(&f.at);
            }
        }
    }
}

fn limits(fx: &[Effect], i: usize, say: &mut impl FnMut(&str)) {
    let e = &fx[i];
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
    // Lõi đếm riêng từng loại giới hạn, và lời in nói "mỗi lượt chỉ dùng 1 trong N hiệu ứng".
    if let Some(first) = e.share.and_then(|k| fx[..i].get(k as usize)) {
        let once = matches!(
            e.limit,
            Some(Limit::Copy(1) | Limit::Use(1) | Limit::Activate(1))
        );
        if !once || first.limit != e.limit || first.share.is_some() {
            say("nhóm `share` phải cùng một giới hạn 1 lần mỗi lượt, và cùng trỏ về hiệu ứng đầu nhóm")
        }
    }
    // Trigger cần sự kiện mới và lá phép, bẫy tự tiêu, nên chỉ hai loại này tự lặp được.
    let repeats = matches!(e.kind, Kind::Ignition | Kind::Quick);
    let pays = e.cost.iter().any(|o| !matches!(o, Op::Reveal(_)));
    if repeats && e.limit.is_none() && !pays && !e.free {
        say("dùng được vô tận, thêm `limit`, phí, hoặc ghi `free` nếu cố ý")
    }
}

fn own_way(r: &Row, say: &mut impl FnMut(String)) {
    let Some(w) = &r.own_way else { return };
    if r.ty.class() != Class::Monster || r.ty.extra() {
        say("`own_way` chỉ dành cho quái Main Deck".into())
    }
    let field = |f: &Filter| f.at.is_empty() || f.at.contains(&Zone::Monster);
    if w.cost
        .iter()
        .flat_map(Op::sels)
        .any(|s| matches!(s, Sel::Pick(Pick { of, .. }) | Sel::All(of) if field(of)))
    {
        say("chưa xây: trả phí `own_way` bằng quái trên sân".into())
    }
    // Lá đang được gọi không tự trả phí cho mình được.
    let own = |f: &Filter| f.side != Side::Theirs && f.at.contains(&Zone::Hand) && !f.other;
    if w.cost
        .iter()
        .flat_map(Op::sels)
        .any(|s| matches!(s, Sel::Pick(Pick { of, .. }) | Sel::All(of) if own(of)))
    {
        say("phí `own_way` lấy từ tay phải ghi `other`".into())
    }
    price(&w.cost, false, &mut |t| say(t.into()));
    let json = serde_json::to_value(&w.cost).expect("dữ liệu thuần");
    each(&json, &mut |key, v| {
        if matches!(key, "pay" | "n") && v.as_i64().is_some_and(|n| n < 1) {
            say(format!("`{key}` quá nhỏ: {v}"))
        }
    });
}
/// COST-2: lõi xét từng khoản phí riêng, nên những dạng phí tranh nhau cùng một lá hay một dấu thì chưa nhận.
fn price(cost: &[Op], aimed: bool, say: &mut impl FnMut(&str)) {
    let picks: Vec<&Pick> = cost
        .iter()
        .flat_map(Op::sels)
        .filter_map(|s| match s {
            Sel::Pick(p) => Some(p),
            _ => None,
        })
        .collect();
    if picks.len() > 1 {
        say("chưa xây: hai khoản phí cùng phải chọn lá")
    }
    if aimed && picks.iter().any(|p| p.n > 1) {
        say("chưa xây: phí chọn từ hai lá trở lên đi cùng mục tiêu")
    }
    if cost
        .iter()
        .filter(|o| matches!(o, Op::Counter { .. }))
        .count()
        > 1
    {
        say("hai lần gỡ dấu trong một phí: gộp thành một")
    }
}

/// Những dòng đọc được mà lõi chưa chơi đúng, hoặc lời in chưa nói đúng. Cần tới thì xây luật rồi bỏ dòng chặn ở đây.
fn unbuilt(r: &Row, e: &Effect, say: &mut impl FnMut(&str)) {
    let run: Vec<&Op> = ops(&e.run).flat_map(Op::deep).collect();
    let all: Vec<&Op> = e.cost.iter().chain(run.iter().copied()).collect();
    let uses = |s: Sel| all.iter().flat_map(|o| o.sels()).any(|x| *x == s);
    let still = e.kind == Kind::Static;

    if e.cost.iter().filter(|o| matches!(o, Op::Pay(_))).count() > 1 {
        say("hai lần trả LP trong một phí: gộp thành một")
    }

    price(&e.cost, !e.target.is_empty(), say);

    // Con số
    let picks = |n: &&Num| matches!(n, Num::Among { among: s, .. } | Num::Atk { atk_of: s, .. } | Num::Def { def_of: s } if matches!(**s, Sel::Pick(_)));
    if all.iter().any(|o| o.nums().iter().any(picks)) {
        say("chưa xây: con số tính từ một lá phải chọn")
    }
    let json = serde_json::to_value(e).expect("dữ liệu thuần");
    each(&json, &mut |key, v| {
        let n = |v: &serde_json::Value| v.as_i64();
        let small = match key {
            "draw" | "mill" | "damage" | "gain" | "pay" => [Some(v), v.get("n"), v.get("per")]
                .into_iter()
                .flatten()
                .any(|v| n(v).is_some_and(|n| n < 1)),
            "n" => n(v) == Some(0),
            "detach" | "more_summon" => n(v).is_some_and(|n| n < 1),
            "attacks" | "original_times" => n(v).is_some_and(|n| n < 2),
            _ => false,
        };
        if small {
            say(&format!("`{key}` quá nhỏ: {v}"))
        }
        if matches!(key, "atk" | "level") && v.get(0).and_then(n) > v.get(1).and_then(n) {
            say(&format!("khoảng `{key}` ngược: {v}"))
        }
    });

    // Chọn lá
    if e.target.iter().any(|p| p.random || p.by != Side::Mine) {
        say("chưa xây: mục tiêu ngẫu nhiên hoặc do đối thủ chọn")
    }
    let event =
        e.kind == Kind::Flip || e.on.as_ref().is_some_and(|on| !matches!(on, On::Phase(..)));
    let mut rest = json.clone();
    let mut aimed = false;
    if let Some(t) = rest.as_object_mut().and_then(|o| o.remove("target")) {
        each(&t, &mut |k, v| aimed |= k == "cause" && v == true);
    }
    each(&rest, &mut |k, v| {
        if k == "cause" && v == true {
            say("chưa xây: `cause` trong mô tả lá chỉ dùng được ở mục tiêu")
        }
    });
    if (aimed || uses(Sel::Cause)) && !event {
        say("`cause` cần `on` là một sự kiện")
    }
    let pair = matches!(
        e.on,
        Some(
            On::Used(_)
                | On::AttackDeclared(_)
                | On::Aimed(_)
                | On::Fight(..)
                | On::BeatInBattle(_)
                | On::Destroyed(_)
                | On::ToGrave(_)
                | On::Left(_)
                | On::Banished(_)
        )
    );
    if uses(Sel::Partner) && !pair {
        say("`partner` cần `on` là sự kiện có hai lá")
    }
    let mut lost = false;
    let costs: Vec<Item> = e.cost.iter().cloned().map(Item::Op).collect();
    follows(&costs, false, &mut lost);
    follows(&e.run, false, &mut lost);
    if lost {
        say("`it` cần một bước trước đó làm việc với lá")
    }

    // Từng lệnh
    for o in &all {
        match o {
            Op::Counter {
                on: Sel::Pick(_),
                n,
                ..
            } if *n < 0 => say("chưa xây: gỡ dấu trên một lá phải chọn"),
            Op::Summon {
                pose: Some(Pose::Down | Pose::Swap),
                ..
            } => say("chưa xây: gọi đặc biệt ở thế úp"),
            // RES-4: chỉ kích hoạt được khi lượt này còn Battle Phase và quái đó còn đánh được.
            Op::Give { give, .. }
                if !still && give.iter().any(|g| matches!(g, Give::Attacks(_))) =>
            {
                say("chưa xây: cho đánh nhiều lần bằng hiệu ứng kích hoạt")
            }
            Op::Attach(Sel::Pick(p)) if p.of.at.contains(&Zone::Deck) => {
                say("chưa xây: gắn lá lấy từ bộ bài")
            }
            Op::Fuse { with, .. } | Op::RiteSummon { with, .. } if with.side != Side::Mine => {
                say("nguyên liệu phải ghi `side` là `mine`")
            }
            Op::RiteSummon { of, .. } if of.side != Side::Mine => {
                say("quái Nghi lễ phải ghi `side` là `mine`")
            }
            Op::Lock {
                no: No::Activate(f),
                ..
            } if f.at.is_empty() => say("cấm kích hoạt phải ghi `at`"),
            Op::Lock {
                no: No::SpecialSummon(f),
                ..
            } if f.pose.is_some() || f.face.is_some() => say("chưa xây: cấm gọi đặc biệt theo thế"),
            Op::Give { to, .. } if still && !matches!(to, Sel::This | Sel::Host | Sel::All(_)) => {
                say("hiệu ứng duy trì chỉ ban cho `this`, `host` hoặc `all`")
            }
            _ => {}
        }
    }
    // WIN-2, WIN-5: hai việc cùng lúc phải xét thua chung một lần.
    let at_once = |w: &[Item]| match w {
        [Item::Op(a), Item::Join(j), Item::Op(b)] => {
            let both = |f: fn(&Op) -> bool| f(a) && f(b);
            *j != Join::Then && both(|o| matches!(o, Op::Damage(_)))
                || *j == Join::And && (matches!(a, Op::Draw(_)) || matches!(b, Op::Draw(_)))
        }
        _ => false,
    };
    let inner = run.iter().flat_map(|o| o.inner());
    let runs: Vec<&[Item]> = std::iter::once(e.run.as_slice()).chain(inner).collect();
    if runs.iter().any(|r| r.windows(3).any(at_once)) {
        say("chưa xây: hai lần gây sát thương cùng lúc, hoặc rút bài nối bằng `and`")
    }
    // TRG-22: lá chắn có thể giữ quái lại lúc phá, khi vế kia đã làm rồi.
    let half = |w: &[Item]| match w {
        [Item::Op(a), Item::Join(Join::And), Item::Op(b)] => {
            matches!(a, Op::Destroy(_)) || matches!(b, Op::Destroy(_))
        }
        _ => false,
    };
    if runs.iter().any(|r| r.windows(3).any(half)) {
        say("chưa xây: phá nối với việc khác bằng `and`")
    }
    // Hiệu ứng duy trì đọc số in trên lá để không quay vòng, nên lọc theo số sẽ sai khi số đã đổi.
    let mut sized = false;
    each(&json, &mut |k, v| {
        sized |= matches!(k, "atk" | "level") && v.is_array()
    });
    if still && sized {
        say("chưa xây: hiệu ứng duy trì lọc theo công hay cấp")
    }
    if run.iter().filter(|o| matches!(o, Op::Choose(_))).count() > 1 {
        say("chưa xây: hai lần chọn một trong một hiệu ứng")
    }
    let fight = matches!(
        e.on,
        Some(On::AttackDeclared(_) | On::Aimed(_) | On::Fight(..) | On::BeatInBattle(_))
    );
    let mut short = false;
    each(&json, &mut |k, v| {
        short |= k == "until" && v == "damage_end"
    });
    if short && !fight && e.damage_step != Some(true) {
        say("`damage_end` chỉ dùng cho hiệu ứng lúc đang đánh")
    }

    // Chỗ đứng và lúc kích hoạt
    if e.from
        .iter()
        .any(|z| matches!(z, Zone::Deck | Zone::Extra | Zone::Under | Zone::Void))
    {
        say("chưa xây: hiệu ứng dùng từ bộ bài, bộ phụ hay nguyên liệu")
    }
    if still && !e.from.is_empty() && ops(&e.run).any(|o| *o != Op::Win) {
        say("chưa xây: hiệu ứng duy trì ngoài sân")
    }
    if e.must && e.kind == Kind::Trigger && e.from.contains(&Zone::Hand) {
        say("chưa xây: trigger bắt buộc trên tay")
    }
    // Rời sân thì có thể về tay, mà trigger trên tay người chơi bỏ qua được (TRG-4, DB 24174).
    if e.must && e.from.is_empty() && matches!(&e.on, Some(On::Left(w)) if w.this) {
        say("chưa xây: trigger bắt buộc nghe chính nó rời sân mà không ghi `from`")
    }
    if e.kind == Kind::Flip && !e.from.is_empty() || e.when && e.on.is_none() {
        say("`flip` không có `from`, và `when` cần `on`")
    }
    if let Some(w) = e.on.as_ref().and_then(unheard) {
        say(&format!("chưa xây: `{w}` ở loại sự kiện này"))
    }

    // Hai khối có lời in riêng thì không được giấu điều kiện hay giới hạn.
    let gear = r.ty == Type::Equip && e.run == [Item::Op(Op::Equip(Sel::Target))];
    if e.kind == Kind::Activate
        && (gear || e.run.is_empty())
        && (e.limit.is_some()
            || e.share.is_some()
            || !e.cond.is_empty()
            || e.on.is_some()
            || e.no_reply
            || e.damage_step.is_some())
    {
        say("chưa in được giới hạn hay điều kiện của khối kích hoạt này")
    }
}
/// Bộ lọc mà sự kiện này không xét hoặc không in ra.
fn unheard(on: &On) -> Option<&'static str> {
    // Được dùng: how, from, why, by.
    let (w, [how, from, why, by]) = match on {
        On::Summoned(w) => (w, [true, true, false, true]),
        On::Used(w) => (w, [true; 4]),
        On::ToGrave(w) | On::Destroyed(w) | On::Banished(w) => (w, [false, true, true, true]),
        On::Left(w) => (w, [false, false, true, true]),
        On::Flipped(w) => (w, [false, false, false, true]),
        On::Damaged(_, w) => (w, [false, false, true, false]),
        On::Summoning(w) if w.this || w.host => return Some("this"),
        On::Summoning(w) => (w, [true, false, false, true]),
        On::AttackDeclared(w) | On::Aimed(w) | On::Fight(_, w) | On::BeatInBattle(w) => {
            (w, [false; 4])
        }
        On::Phase(..) | On::Activated(_) => return None,
    };
    [
        ("how", !how && !w.how.is_empty()),
        ("from", !from && !w.from.is_empty()),
        ("why", !why && !w.why.is_empty()),
        ("by", !by && w.by != Side::Both),
        ("of", (w.this || w.host) && w.of.is_some()),
    ]
    .into_iter()
    .find_map(|(name, bad)| bad.then_some(name))
}
/// `it` có đi sau một bước làm việc với lá không. Trả về: sau dãy này đã có `it` chưa.
fn follows(run: &[Item], mut has: bool, lost: &mut bool) -> bool {
    for o in ops(run) {
        *lost |= !has && o.sels().iter().any(|s| **s == Sel::It);
        has = match o {
            // Rút bài không đặt `it`: để sau nó thì người đọc tưởng là lá vừa rút.
            Op::Draw(_) => false,
            Op::Pay(_)
            | Op::Damage(_)
            | Op::Gain(_)
            | Op::Negate(_)
            | Op::Lock { .. }
            | Op::Equip(_)
            | Op::Attach(_)
            | Op::Counter { .. }
            | Op::MoreSummon(_)
            | Op::EndBattle
            | Op::Win => has,
            // Nhánh nào cũng phải đặt thì mới chắc có.
            Op::If { .. } | Op::Later { .. } => {
                o.inner().iter().all(|r| follows(r, has, lost)) && has
            }
            Op::Coin { .. } | Op::Choose(_) => {
                let ends: Vec<bool> = o.inner().iter().map(|r| follows(r, has, lost)).collect();
                ends.iter().all(|x| *x)
            }
            Op::Mill(_)
            | Op::Destroy(_)
            | Op::Banish(_)
            | Op::Send(_)
            | Op::Discard(_)
            | Op::Tribute(_)
            | Op::Detach(_)
            | Op::ToHand(_)
            | Op::ToDeck(_)
            | Op::ToField(_)
            | Op::Reveal(_)
            | Op::Summon { .. }
            | Op::Fuse { .. }
            | Op::RiteSummon { .. }
            | Op::Token { .. }
            | Op::Give { .. }
            | Op::Turn { .. }
            | Op::Control { .. } => true,
        };
    }
    has
}
/// Mọi cặp tên và giá trị trong một cây JSON.
fn each(v: &serde_json::Value, found: &mut impl FnMut(&str, &serde_json::Value)) {
    match v {
        serde_json::Value::Object(m) => {
            for (k, v) in m {
                found(k, v);
                each(v, found)
            }
        }
        serde_json::Value::Array(a) => a.iter().for_each(|v| each(v, found)),
        _ => {}
    }
}
