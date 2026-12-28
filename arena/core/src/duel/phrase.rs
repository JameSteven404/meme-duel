//! Lời in là cây cụm từ. Chữ tiếng Việt và danh sách mảnh cho bản dịch cùng sinh từ một cây, nên không lệch nhau.
//! Khoá đã phát hành thì không đổi tên: mười bảng dịch bên giao diện trỏ tới nó.
use std::fmt::Display;

macro_rules! phrases {
    ($($k:ident $vi:literal)*) => {
        #[allow(non_camel_case_types)]
        #[derive(Clone, Copy, PartialEq, Eq, Debug)]
        pub enum K { $($k),* }
        /// Khoá và mẫu câu. `{0}` là mảnh con đầu tiên. Khoảng trắng ở hai đầu là một phần của mẫu.
        pub const PHRASES: &[(&str, &str)] = &[$((stringify!($k), $vi)),*];
    };
}

#[derive(Clone, PartialEq, Debug)]
pub enum Say {
    Nil,
    /// Số, tên lá, tên hệ, tên dấu đếm: in nguyên văn ở mọi ngôn ngữ.
    Raw(String),
    Run(Vec<Say>),
    /// Viết hoa chữ đầu câu.
    Cap(Box<Say>),
    Of(K, Vec<Say>),
}
use Say::*;

/// Trần cho lời của máy khác. Lời trong kho lồng nhau sâu nhất 15 tầng.
const DEEPEST: usize = 24;

impl From<K> for Say {
    fn from(k: K) -> Self {
        say(k, [])
    }
}
pub fn say<const N: usize>(k: K, kids: [Say; N]) -> Say {
    debug_assert_eq!(slots(PHRASES[k as usize].1), N, "{k:?}");
    Of(k, kids.into())
}
pub fn raw(v: impl Display) -> Say {
    Raw(v.to_string())
}
/// Nối nhiều mảnh bằng một mẫu hai chỗ: "a hoặc b hoặc c".
pub fn chain(k: K, all: impl IntoIterator<Item = Say>) -> Say {
    all.into_iter().reduce(|a, b| say(k, [a, b])).unwrap_or(Nil)
}
/// Số mảnh con mà mẫu câu cần.
pub fn slots(vi: &str) -> usize {
    (0..10)
        .take_while(|i| vi.contains(&format!("{{{i}}}")))
        .count()
}

impl Say {
    pub fn is_nil(&self) -> bool {
        *self == Nil
    }
    pub fn is(&self, k: K) -> bool {
        matches!(self, Of(x, _) if *x == k)
    }
    /// Đổi mọi mảnh `old` không có mảnh con.
    pub fn swap(&mut self, old: K, new: &Say) {
        if self.is(old) {
            *self = new.clone();
            return;
        }
        match self {
            Run(v) | Of(_, v) => v.iter_mut().for_each(|s| s.swap(old, new)),
            Cap(s) => s.swap(old, new),
            Nil | Raw(_) => {}
        }
    }
    /// Đổi mẫu câu của mọi mảnh `old`, giữ nguyên mảnh con.
    pub fn rekey(&mut self, old: K, new: K) {
        match self {
            Of(k, v) => {
                if *k == old {
                    *k = new
                }
                v.iter_mut().for_each(|s| s.rekey(old, new))
            }
            Run(v) => v.iter_mut().for_each(|s| s.rekey(old, new)),
            Cap(s) => s.rekey(old, new),
            Nil | Raw(_) => {}
        }
    }
    pub fn text(&self) -> String {
        match self {
            Nil => String::new(),
            Raw(v) => v.clone(),
            Run(v) => v.iter().map(Self::text).collect(),
            Cap(s) => capital(&s.text()),
            Of(k, v) => fill(PHRASES[*k as usize].1, |i| v[i].text()),
        }
    }
    /// Mỗi dòng một mảnh, cha trước con: `khoá n`, `=giá trị`, dòng rỗng, `+ n`, `^ 1`.
    pub fn words(&self) -> String {
        let mut out = vec![];
        self.lines(&mut out);
        out.join("\n")
    }
    fn lines(&self, out: &mut Vec<String>) {
        let (head, kids) = match self {
            Nil => (String::new(), &[][..]),
            Raw(v) => (format!("={v}"), &[][..]),
            Run(v) => (format!("+ {}", v.len()), &v[..]),
            Cap(s) => ("^ 1".into(), std::slice::from_ref(&**s)),
            Of(k, v) if v.is_empty() => (PHRASES[*k as usize].0.into(), &[][..]),
            Of(k, v) => (format!("{} {}", PHRASES[*k as usize].0, v.len()), &v[..]),
        };
        out.push(head);
        kids.iter().for_each(|s| s.lines(out));
    }
}
/// Mẫu câu với từng mảnh con đặt vào chỗ của nó.
fn fill(mut form: &str, kid: impl Fn(usize) -> String) -> String {
    let mut out = String::new();
    while let Some((plain, more)) = form.split_once('{') {
        let (i, more) = more.split_once('}').expect("mẫu câu");
        out += plain;
        let kid = kid(i.parse().expect("mẫu câu"));
        // Chỉ mẫu `name` có nháy đứng ngay trước chỗ trống.
        out += &if plain.ends_with('"') {
            bare(&kid)
        } else {
            kid
        };
        form = more;
    }
    out + form
}
/// Tên lá để đặt giữa nháy kép: cặp nháy bọc cả tên thì bỏ, nháy kép bên trong thành nháy đơn.
pub(super) fn bare(name: &str) -> String {
    name.strip_prefix('"')
        .and_then(|s| s.strip_suffix('"'))
        .filter(|s| !s.contains('"'))
        .unwrap_or(name)
        .replace('"', "'")
}
/// Chữ mà `words` của máy khác nói ra, ngược với [`Say::words`]. Mảnh lạ, sai số chỗ, thừa dòng hay lồng
/// quá sâu thì không nhận. `known` xét mảnh in nguyên văn.
pub(super) fn retell(words: &str, known: impl Fn(&str) -> bool) -> Option<String> {
    let mut lines = words.split('\n');
    let text = piece(&mut lines, &known, DEEPEST)?;
    lines.next().is_none().then_some(text)
}
fn piece<'a>(
    lines: &mut impl Iterator<Item = &'a str>,
    known: &impl Fn(&str) -> bool,
    deep: usize,
) -> Option<String> {
    let line = lines.next()?;
    if let Some(v) = line.strip_prefix('=') {
        return known(v).then(|| v.into());
    }
    let (key, n) = line.split_once(' ').unwrap_or((line, "0"));
    let (n, deep) = (n.parse::<usize>().ok()?, deep.checked_sub(1)?);
    let kids = (0..n).map(|_| piece(lines, known, deep));
    let kids: Vec<String> = kids.collect::<Option<_>>()?;
    match key {
        "" if n == 0 => Some(String::new()),
        "+" => Some(kids.concat()),
        "^" if n == 1 => Some(capital(&kids[0])),
        _ => {
            let form = PHRASES.iter().find(|p| p.0 == key)?.1;
            (slots(form) == n).then(|| fill(form, |i| kids[i].clone()))
        }
    }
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

phrases! {
    // Khung của cả lá.
    card "{0}\n{1}"
    next "{0} {1}"
    sentence "{0}."
    no_effect "Quái không có hiệu ứng."
    plus "{0} + {1}"
    summon_once "mỗi lượt chỉ gọi đặc biệt 1 lá {0}"
    other_use "hoặc {0}"
    name "\"{0}\""

    // Nối và mở đầu.
    or "{0} hoặc {1}"
    and "{0} và {1}"
    comma "{0}, {1}"
    space "{0} {1}"
    gap " {0}"
    then "{0}, rồi {1}"
    if_so "{0}, nếu làm được thì {1}"
    also "{0}, đồng thời {1}"
    step "{0}; {1}"
    or_else "{0}; hoặc {1}"
    colon "{0}: "
    while_so "{0}, "
    mark "({0}) "
    quick "nhanh"

    // Số lượng nguyên liệu.
    part_is "{0} {1}"
    part_up "{0} {1} trở lên"
    part_to "{0} tới {1} {2}"

    // Tự gọi từ tay.
    no_normal "không gọi thường hay úp được"
    own_only "{0}lần đầu phải gọi đặc biệt từ tay{1}"
    own_may "{0}bạn có thể gọi đặc biệt lá này từ tay{1}"
    own_by " bằng cách {0}"
    own_rite "lần đầu phải gọi Nghi lễ bằng {0}"

    // Khung của một hiệu ứng.
    equip_only "chỉ trang bị cho {0}"
    act_hand "{0}bạn có thể kích hoạt lá này từ tay"
    to_use "{0} để kích hoạt lá này"
    per_turn "mỗi lượt {0} lần"
    per_face "{0} lần khi lá này còn ngửa trên sân"
    flip "LẬT"
    flip_on "LẬT, {0}"
    choose "chọn {0}"
    cause_to "khiến {0}"
    cause_ban "{0}"
    may "bạn có thể {0}"
    use_turn "chỉ dùng hiệu ứng này của {0} {1} lần mỗi lượt"
    use_duel "chỉ dùng hiệu ứng này của {0} {1} lần mỗi ván"
    activate_turn "mỗi lượt chỉ kích hoạt {0} lá {1}"
    one_of "mỗi lượt chỉ dùng 1 trong {0} hiệu ứng trên{1}"
    one_of_name " của {0}"
    no_reply "đối thủ không được đáp lại"
    in_damage "dùng được trong lúc tính sát thương"
    not_in_damage "không dùng được trong lúc tính sát thương"

    // Việc làm. Đuôi `_may` là dạng đứng sau "bạn có thể".
    nothing "không có gì"
    draw_you "rút {0}"
    draw_they "đối thủ rút {0}"
    draw_both "cả hai rút {0}"
    mill_you "đưa {0}"
    mill_they "đối thủ đưa {0}"
    mill_both "cả hai đưa {0}"
    gain_you "hồi {0}"
    gain_they "đối thủ hồi {0}"
    gain_both "cả hai hồi {0}"
    hit_you "bạn chịu {0}"
    hit_may "chịu {0}"
    hit_they "gây {0}"
    hit_both "cả hai chịu {0}"
    pay_half "trả nửa LP"
    pay "trả {0}"
    destroy "phá {0}"
    banish "loại bỏ {0}"
    send "đưa {0} xuống mộ"
    discard "bỏ {0}"
    discard_they "đối thủ bỏ {0}"
    discard_each "mỗi người bỏ {0}"
    tribute "hiến tế {0}"
    detach "tháo {0} nguyên liệu của lá này"
    to_hand "thêm {0} lên tay{1}"
    back_to_hand "trả {0} lên tay{1}"
    to_extra "trả {0} về bộ phụ"
    to_deck "xáo {0} vào bộ bài"
    to_field "đưa {0} trở lại sân"
    reveal "cho cả hai xem {0}"
    summon "gọi đặc biệt {0}{1}"
    in_pose " ở {0}"
    fuse "gọi Dung hợp 1 {0}, dùng nguyên liệu {1}"
    rite_exact "gọi Nghi lễ 1 {0}, hiến tế quái {1} có tổng cấp đúng bằng cấp của nó"
    rite_over "gọi Nghi lễ 1 {0}, hiến tế quái {1} có tổng cấp bằng hoặc hơn cấp của nó"
    token "gọi đặc biệt {0} token {1}"
    negate_activation "vô hiệu kích hoạt đó"
    negate_effect "vô hiệu hiệu ứng đó"
    negate_summon "vô hiệu lượt gọi đó"
    negate_attack "chặn đòn đánh đó"
    give "{0} {1}{2}"
    ban_none "không ai được {0}"
    ban_you "bạn không được {0}{1}"
    ban_may "không được {0}{1}"
    ban_they "cấm đối thủ {0}{1}"
    ban_both "cả hai không được {0}{1}"
    turn_down "úp {0} xuống"
    turn_swap "đổi thế của {0}"
    turn_to "chuyển {0} sang {1} ngửa"
    control "chiếm quyền điều khiển {0}{1}"
    equip "trang bị lá này cho {0}"
    attach "gắn {0} làm nguyên liệu của lá này"
    counter_off "gỡ {0} dấu {1} khỏi {2}"
    counter_on "đặt {0} dấu {1} lên {2}"
    more_summon "được gọi thường thêm {0} lần trong lượt này (mỗi lượt chỉ được thêm 1 lần)"
    more_summon_may "gọi thường thêm {0} lần trong lượt này (mỗi lượt chỉ được thêm 1 lần)"
    end_battle "kết thúc pha giao tranh"
    if_then "{0} thì {1}"
    coin "tung đồng xu (ngửa: {0}; sấp: {1})"
    choose_one "chọn một: {0}"
    later "tới {0}, {1}"
    win "bạn thắng"
    win_may "thắng"

    // Số lượng: đơn vị rồi cách tính.
    unit_card "lá"
    unit_mill "lá trên cùng của bộ bài xuống mộ"
    unit_damage "sát thương"
    unit_lp "LP"
    unit_atk "công"
    unit_def "thủ"
    unit_level "cấp"
    amount "{0} {1}"
    amount_per "{0} {1} với mỗi {2}"
    half_lp_you "{0} bằng nửa LP của bạn"
    half_lp_they "{0} bằng nửa LP của đối thủ"
    half_lp_both "{0} bằng nửa LP"
    as_atk "{0} bằng công của {1}"
    as_half_atk "{0} bằng nửa công của {1}"
    as_def "{0} bằng thủ của {1}"

    // Điều một lá đang chịu.
    lose "mất {0}"
    gain_stat "được +{0}"
    gain_more "được thêm +{0}"
    stat_is "có {0} thành {1}"
    stat_as "có {0}"
    base_atk "có công gốc thành {0}"
    base_times "có công gấp {0} lần công gốc"
    atk_halved "bị giảm nửa công"
    swapped "bị đổi công với thủ"
    level_down "giảm {0} cấp"
    level_up "tăng {0} cấp"
    safe_battle "không bị phá trong giao tranh"
    safe_effect "không bị hiệu ứng phá"
    safe_any "không bị phá"
    shield "thoát lần bị {0} {1}"
    broken_battle "phá trong giao tranh"
    broken_effect "hiệu ứng phá"
    broken_any "phá"
    first_each_turn "đầu tiên mỗi lượt"
    next_time "kế tiếp"
    untargetable "không bị hiệu ứng của đối thủ chọn làm mục tiêu"
    negated "bị vô hiệu hiệu ứng"
    pierce "xuyên thủ"
    no_attack "không tấn công được"
    direct "đánh trực tiếp được"
    attacks "đánh được {0} lần mỗi lượt"
    lure "quái của đối thủ nếu tấn công thì phải tấn công lá này"
    hidden "không bị chọn để đánh"

    // Điều bị cấm.
    not_allowed "không được {0}"
    do_normal "gọi thường"
    do_special "gọi đặc biệt"
    do_special_of "gọi đặc biệt {0}{1}{2}"
    do_activate "kích hoạt {0}"
    do_attack "tấn công"
    do_battle "vào giao tranh"
    do_search "thêm lá từ bộ bài lên tay"

    // Lá nào.
    targets_it "các mục tiêu đó"
    target_it "mục tiêu đó"
    target_first "mục tiêu thứ nhất"
    targets_second "các mục tiêu thứ hai"
    target_second "mục tiêu thứ hai"
    this_card "lá này"
    that_card "lá đó"
    that_monster "quái đó"
    new_monster "quái vừa gọi"
    its_foe "quái giao tranh với nó"
    host "quái được trang bị"
    paid_card "lá đã trả phí"
    all "mọi {0}"
    one "một {0}"
    a_monster "một quái"
    count "{0} "
    count_upto "tối đa {0} "
    pick "{0}{1}{2}{3}"
    at_random " ngẫu nhiên"
    they_choose " do đối thủ chọn"
    // Danh từ, vùng, rồi "trừ lá…".
    thing "{0}{1}{2}"
    except ", trừ {0}"
    // Loại, hệ, Tuner, có hiệu ứng, ngửa úp, thế, cấp, công, "khác", "đó".
    noun "{0}{1}{2}{3}{4}{5}{6}{7}{8}{9}"
    monster "quái"
    spell "lá phép"
    trap "lá bẫy"
    spell_trap "lá phép, bẫy"
    card_any "lá"
    adj_tuner " Tuner"
    adj_not_tuner " không phải Tuner"
    adj_effect " có hiệu ứng"
    adj_no_effect " không có hiệu ứng"
    adj_up " ngửa"
    adj_down " úp"
    adj_having " có {0}"
    adj_other " khác"
    adj_that " đó"
    range_is "{0} {1}"
    range_down "{0} {1} trở xuống"
    range_up "{0} {1} trở lên"
    range_to "{0} {1} tới {2}"
    type_normal "quái Thường"
    type_effect "quái Hiệu ứng"
    type_ritual "quái Nghi lễ"
    type_fusion "quái Dung hợp"
    type_synchro "quái Đồng bộ"
    type_xyz "quái Xyz"
    type_link "quái Link"
    type_token "token"
    type_spell "phép thường"
    type_quick "phép nhanh"
    type_continuous "phép liên tục"
    type_equip "phép trang bị"
    type_field "phép sân"
    type_rite "phép Nghi lễ"
    type_trap "bẫy thường"
    type_lasting "bẫy liên tục"
    type_counter "bẫy phản công"

    // Ở đâu, của ai.
    on_field "{0}{1}"
    place " {0}{1}"
    of_you " của bạn"
    of_they " của đối thủ"
    of_any " của bất kỳ ai"
    of_both " của cả hai"
    at_deck "trong bộ bài"
    at_hand "trên tay"
    at_field "trên sân"
    at_field_you "trên sân của bạn"
    at_grave "trong mộ"
    at_out "trong khu loại"
    at_extra "trong bộ phụ"
    at_under "trong nguyên liệu"
    at_void "ngoài sân"
    from_deck "từ bộ bài"
    from_hand "từ tay"
    from_field "từ sân"
    from_grave "từ mộ"
    from_out "từ khu loại"
    from_extra "từ bộ phụ"
    from_under "từ nguyên liệu"

    // Khi nào.
    when "khi {0}"
    cond_if "nếu {0}"
    and_if "và {0}"
    times_if "{0}, nếu {1}"
    during "trong {0}"
    during_of "trong {0}{1}"
    turn_you "trong lượt của bạn"
    turn_they "trong lượt của đối thủ"
    turn_any "trong lượt của bất kỳ ai"
    phase_draw "pha Rút"
    phase_standby "pha Chờ"
    phase_main "pha Chính"
    phase_battle "giao tranh"
    phase_end "pha Kết thúc"
    till_damage " tới hết đòn đánh này"
    till_end_phase " tới pha Kết thúc"
    till_turn " tới cuối lượt này"
    till_next_turn " tới cuối lượt sau"
    till_their_turn " tới hết lượt kế tiếp của đối thủ"

    // Điều kiện.
    has_you "bạn có {0}"
    has_they "đối thủ có {0}"
    has_any "có {0}"
    has_n_you "bạn có từ {0} {1}"
    has_n_they "đối thủ có từ {0} {1}"
    has_n_any "có từ {0} {1}"
    lacks_you "bạn không có {0}"
    lacks_they "đối thủ không có {0}"
    lacks_any "không có {0}"
    more_than "số {0} nhiều hơn số {1}"
    lp_most_you "bạn còn {0} LP trở xuống"
    lp_most_they "đối thủ còn {0} LP trở xuống"
    lp_most_any "một người chơi còn {0} LP trở xuống"
    lp_behind "bạn ít LP hơn đối thủ"

    // Sự kiện.
    you "bạn"
    they "đối thủ"
    someone "một người chơi"
    by_you "bạn "
    by_they "đối thủ "
    due_you " do bạn"
    due_they " do đối thủ"
    due_to " do {0}"
    why_battle "trong giao tranh"
    why_effect "bởi hiệu ứng"
    why_cost "để trả phí"
    why_tribute "để hiến tế"
    why_material "làm nguyên liệu"
    on_summoned "{0} được {1}{2}{3}"
    on_flipped "{0} được {1}lật ngửa"
    on_grave "{0} bị {1}đưa{2} xuống mộ{3}"
    on_destroyed "{0} bị {1}phá{2}{3}"
    on_left "{0} rời sân{1}{2}"
    on_banished "{0} bị {1}loại bỏ{2}{3}"
    on_used "{0}{1} được {2}dùng làm {3}{4}"
    as_material "nguyên liệu (trừ gọi Xyz)"
    as_tribute "vật hiến tế"
    used_to " để {0}"
    on_attack "{0} tuyên bố tấn công"
    on_aimed "{0} bị chọn để đánh"
    on_fight "{0} giao tranh, {1}"
    fight_start "lúc đòn đánh bắt đầu"
    fight_before "trước khi tính sát thương"
    fight_calc "đúng lúc tính sát thương"
    fight_after "sau khi tính sát thương"
    fight_end "lúc đòn đánh kết thúc"
    on_beat "{0} phá một quái trong giao tranh"
    on_damaged "{0} chịu sát thương{1}{2}"
    on_activated "khi {0} kích hoạt {1}"
    act_any "lá hoặc hiệu ứng"
    act_with "hiệu ứng có {0}"
    act_class_with "{0} có {1}"
    act_monster "hiệu ứng quái"
    act_spell "lá phép"
    act_trap "lá bẫy"
    does_draw "rút bài"
    does_search "thêm lá từ bộ bài lên tay"
    does_summon "gọi đặc biệt"
    does_destroy "phá lá"
    does_banish "loại bỏ lá"
    does_burn "gây sát thương"
    does_negate "vô hiệu"
    does_grave_summon "gọi đặc biệt từ mộ"
    on_summoning "khi {0} sắp {1} {2}"
    how_any "gọi"
    how_normal "gọi thường"
    how_no_tribute "gọi thường không hiến tế"
    how_tribute "gọi hiến tế"
    how_flip "gọi lật"
    how_special "gọi đặc biệt"
    how_fusion "gọi Dung hợp"
    how_ritual "gọi Nghi lễ"
    how_synchro "gọi Đồng bộ"
    how_xyz "gọi Xyz"
    how_link "gọi Link"
    stance_attack "thế công"
    stance_defense "thế thủ"
    stance_down "thế úp"
    stance_swap "thế ngược lại"
}
