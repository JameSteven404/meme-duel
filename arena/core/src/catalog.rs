//! Danh mục lá: tên, tranh, nhãn, bộ mẫu. Loại, chỉ số và chữ lấy từ kho luật (`duel::pool`).
//! Rules are assigned by code, never by localized title or incidental JSON ordering.
use crate::duel::{pool, printed};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use std::sync::OnceLock;

pub type Id = usize;
/// Số phiên bản của danh mục.
pub const RULESET: u32 = 2;

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Original {
    pub id: String,
    pub code: String,
    // Kept addressable by ID so an earlier saved match is still deterministic.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub held: bool,
    pub name: String,
    pub family: String,
    pub kind: String,
    pub art: Option<String>,
    pub rarity: String,
    pub style: String,
    pub level: i32,
    pub atk: i32,
    pub def: i32,
    pub limit: usize,
    pub reference: String,
    pub tags: Vec<String>,
    pub element: String,
    pub tuner: bool,
    pub scale: i32,
    pub arrows: Vec<String>,
    pub materials: usize,
    pub ritual: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct Card {
    pub original: Original,
    pub family_name: String,
    pub labels: Vec<String>,
    pub kind: String,
    pub style: String,
    pub theme: String,
    /// Trống ở lá chưa có luật mới.
    pub role: &'static str,
    pub title: String,
    pub text: String,
    pub speed: i32,
    pub level: i32,
    pub atk: i32,
    pub def: i32,
    pub scale: i32,
    pub tuner: bool,
    pub extra: bool,
}

impl std::ops::Deref for Card {
    type Target = Original;
    fn deref(&self) -> &Original {
        &self.original
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Deserialize, Serialize)]
pub struct Deck {
    pub id: String,
    pub name: String,
    pub main: Vec<String>,
    pub extra: Vec<String>,
}
impl Deck {
    fn has_preset_size(&self) -> bool {
        self.main.len() == 40 && self.extra.len() <= 15
    }
}

#[derive(Deserialize)]
struct Web {
    version: u32,
    aliases: BTreeMap<String, String>,
    systems: BTreeMap<String, String>,
    cards: Vec<Original>,
    decks: Vec<Deck>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Plan {
    pub id: String,
    pub theme: String,
    pub plan: String,
    pub backup: String,
}
impl Plan {
    fn read_table(data: &str) -> Result<Vec<Self>, String> {
        let mut rows = data.lines();
        if rows.next() != Some("id\tmotif\tplan\tbackup") {
            return Err("Sai tiêu đề strategy.tsv".into());
        }
        rows.enumerate()
            .map(|(i, row)| {
                let values = row.split('\t').collect::<Vec<_>>();
                if values.len() != 4 || values.iter().any(|v| v.trim().is_empty()) {
                    return Err(format!("Thiếu hoặc thừa cột chiến thuật ở dòng {}.", i + 2));
                }
                Ok(Self {
                    id: values[0].into(),
                    theme: values[1].into(),
                    plan: values[2].into(),
                    backup: values[3].into(),
                })
            })
            .collect()
    }
}
/// Free duels and private rooms can use these variants. The original deck
/// order remains stable for practice slots, saves, examples and benchmarks.
#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Curated {
    pub deck: Deck,
    pub plan: Plan,
    pub face: String,
}

#[derive(Debug, Serialize)]
pub struct Catalog {
    pub version: u32,
    pub cards: Vec<Card>,
    pub decks: Vec<Deck>,
    pub plans: Vec<Plan>,
    pub curated: Vec<Curated>,
    /// Luật mới: mã băm hiệu ứng, vị trí trong `cards` của từng lá, và bộ dựng sẵn ghi bằng mã bền.
    pub effects: String,
    pub prints: Vec<Id>,
    pub ready: Vec<Deck>,
    #[serde(skip)]
    aliases: BTreeMap<String, String>,
    #[serde(skip)]
    ids: HashMap<String, Id>,
    #[serde(skip)]
    codes: HashMap<String, Id>,
}

impl Catalog {
    pub fn read(web: &str, rules: &str) -> Result<Self, String> {
        let mut web: Web = serde_json::from_str(web).map_err(|e| e.to_string())?;
        if web.version != 1 {
            return Err("Phiên bản dữ liệu không tương thích.".into());
        }
        #[derive(Deserialize)]
        struct Revised {
            decks: Vec<Deck>,
        }
        let revised: Revised = serde_json::from_str(include_str!("../../data/presets.json"))
            .map_err(|e| e.to_string())?;
        if web
            .decks
            .iter()
            .map(|d| &d.id)
            .ne(revised.decks.iter().map(|d| &d.id))
        {
            return Err("Các bộ mẫu không trùng mã hoặc thứ tự.".into());
        }
        web.decks = revised.decks;
        let mut table = HashMap::new();
        let mut lines = rules.lines();
        if lines.next() != Some("code\tskill\troute\tstyle\ttheme\tlevel\tid\tname\tatk\tdef") {
            return Err("Sai tiêu đề rules.tsv".into());
        }
        for line in lines {
            let row: Vec<_> = line.split('\t').collect();
            if row.len() != 10 {
                return Err(format!("Sai dòng {line}"));
            }
            if table.insert(row[0], row).is_some() {
                return Err(format!("Trùng luật {line}"));
            }
        }
        let group_labels: HashMap<String, String> =
            serde_json::from_str(include_str!("../../data/tags.json"))
                .map_err(|e| e.to_string())?;
        let new = pool();
        let mut cards = Vec::new();
        let mut ids = HashMap::new();
        let mut codes = HashMap::new();
        for mut c in web.cards {
            let idx = cards.len();
            let Some(row) = table.remove(c.code.as_str()) else {
                return Err(format!("Thiếu luật {}", c.code));
            };
            if c.id != row[6]
                || c.name != row[7]
                || c.id.is_empty()
                || ids.insert(c.id.clone(), idx).is_some()
                || codes.insert(c.code.clone(), idx).is_some()
            {
                return Err(format!("Mã lá, ID hoặc tên không khớp ở {}", c.code));
            }
            let family_name = web
                .systems
                .get(&c.family)
                .ok_or_else(|| format!("Hệ lạ {}", c.family))?
                .clone();
            let labels = c
                .tags
                .iter()
                .map(|tag| {
                    web.systems
                        .get(tag)
                        .or_else(|| group_labels.get(tag))
                        .cloned()
                        .ok_or_else(|| format!("Thiếu nhãn {tag} ở {}", c.code))
                })
                .collect::<Result<Vec<_>, _>>()?;
            // Lá chưa có luật mới chỉ còn tên, tranh và khung lá.
            let number = |i: usize| {
                let n = row[i].parse::<i32>();
                n.map_err(|_| format!("Chỉ số sai ở {}", c.code))
            };
            let mut next = Card {
                kind: c.kind.clone(),
                style: row[3].into(),
                theme: row[4].into(),
                role: "",
                title: String::new(),
                text: String::new(),
                speed: 1,
                level: number(5)?,
                atk: number(8)?,
                def: number(9)?,
                scale: c.scale,
                tuner: c.tuner,
                extra: matches!(row[3], "fusion" | "link" | "synchro" | "xyz"),
                family_name,
                labels,
                original: Original::default(),
            };
            if let Some(p) = new.rules.find(&c.code) {
                let face = printed(&new.rules.rows[p as usize], &new.rules.rows);
                (c.name, c.arrows) = (face.name, face.arrows);
                (next.kind, next.style) = (face.kind.into(), face.style.into());
                (next.role, next.title, next.text) = (face.role, face.theme.clone(), face.text);
                (next.speed, next.level, next.scale) = (face.speed, face.level, 0);
                (next.atk, next.def) = (face.atk, face.def);
                (next.theme, next.tuner, next.extra) = (face.theme, face.tuner, face.extra);
            }
            next.original = c;
            cards.push(next);
        }
        if !table.is_empty() {
            return Err("Có luật dành cho lá chưa mở.".into());
        }
        let plans = Plan::read_table(include_str!("../../data/strategy.tsv"))?;
        if plans.len() != web.decks.len() {
            return Err("Số chiến thuật không khớp số bộ mẫu.".into());
        }
        let known = |code: &String| {
            let at = codes.get(code).copied();
            at.ok_or_else(|| format!("Danh mục thiếu lá {code}."))
        };
        let prints = new.rules.rows.iter().map(|r| known(&r.code));
        let prints = prints.collect::<Result<Vec<Id>, _>>()?;
        let stable = |codes: &[String]| {
            let ids = codes.iter().map(|c| Ok(cards[known(c)?].id.clone()));
            ids.collect::<Result<Vec<_>, String>>()
        };
        let mut ready = vec![];
        for d in &new.decks {
            ready.push(Deck {
                id: d.id.clone(),
                name: d.name.clone(),
                main: stable(&d.main)?,
                extra: stable(&d.extra)?,
            });
        }
        let cat = Self {
            version: RULESET,
            effects: new.effects.clone(),
            prints,
            ready,
            cards,
            plans,
            curated: serde_json::from_str(include_str!("../../data/curated.json"))
                .map_err(|e| e.to_string())?,
            decks: web.decks,
            ids,
            codes,
            aliases: web.aliases,
        };
        for deck in &cat.decks {
            if cat.plans.iter().filter(|p| p.id == deck.id).count() != 1 {
                return Err(format!("Thiếu chiến thuật {}", deck.id));
            }
        }
        let mut ids = std::collections::HashSet::new();
        for deck in cat.playable_decks() {
            if !ids.insert(&deck.id) {
                return Err(format!("Trùng mã bộ bài {}.", deck.id));
            }
            cat.validate(deck)?;
        }
        for Curated { deck, plan, face } in &cat.curated {
            let original = deck.id.strip_prefix("verified-");
            if !cat
                .decks
                .iter()
                .any(|d| Some(d.id.as_str()) == original && d.name == deck.name)
                || deck.id != plan.id
                || [&plan.theme, &plan.plan, &plan.backup]
                    .iter()
                    .any(|v| v.trim().is_empty())
                || !deck.main.iter().chain(&deck.extra).any(|id| id == face)
            {
                return Err(format!("Sai bộ chọn lọc {}.", deck.id));
            }
        }
        Ok(cat)
    }
    pub fn id(&self, id: &str) -> Option<Id> {
        if id.is_empty() {
            return None;
        }
        self.ids
            .get(id)
            .or_else(|| self.aliases.get(id).and_then(|key| self.ids.get(key)))
            .copied()
    }
    pub fn code(&self, code: &str) -> Option<Id> {
        self.codes.get(code).copied()
    }
    pub fn playable_decks(&self) -> impl Iterator<Item = &Deck> {
        self.decks
            .iter()
            .chain(self.curated.iter().map(|v| &v.deck))
    }
    pub fn preset(&self, id: &str) -> Option<&Deck> {
        self.playable_decks().find(|d| d.id == id)
    }
    /// Duyệt bộ dựng sẵn của danh mục (40 lá chính, ít nhất một quái).
    /// Bộ người chơi tự xếp đi qua [`crate::duel::Pool::deck`] theo SET-1 đến SET-4.
    pub fn validate(&self, deck: &Deck) -> Result<(), String> {
        if !deck.has_preset_size() {
            return Err("Cần đúng 40 lá chính và tối đa 15 lá phụ.".into());
        }
        let mut count = HashMap::new();
        let mut monsters = 0;
        for (extra, keys) in [(false, &deck.main), (true, &deck.extra)] {
            for key in keys {
                if key.trim().is_empty() {
                    return Err("Mã lá bài không được để trống.".into());
                }
                let i = self.id(key).ok_or_else(|| format!("Không có lá {key}."))?;
                let c = &self.cards[i];
                if c.held {
                    return Err(format!(
                        "{} đang chờ xác nhận meme. Hãy đổi lá này.",
                        c.code
                    ));
                }
                if c.extra != extra {
                    return Err(format!("{} đặt sai bộ.", c.name));
                }
                if !extra && c.kind == "monster" {
                    monsters += 1
                }
                let n = count.entry(i).or_insert(0);
                *n += 1;
                if *n > c.limit {
                    return Err(format!("{} chỉ dùng tối đa {} bản.", c.name, c.limit));
                }
            }
        }
        if monsters == 0 {
            return Err("Bộ chính cần ít nhất một quái.".into());
        }
        Ok(())
    }
}
pub fn catalog() -> &'static Catalog {
    static CAT: OnceLock<Catalog> = OnceLock::new();
    CAT.get_or_init(|| {
        Catalog::read(
            include_str!("../../data/source.json"),
            include_str!("../../data/rules.tsv"),
        )
        .expect("Kiểm tra lại dữ liệu Arena")
    })
}
pub fn card(i: Id) -> &'static Card {
    &catalog().cards[i]
}

#[cfg(test)]
mod tests {
    use super::Plan;

    #[test]
    fn malformed_strategy_rows_report_an_error_without_indexing_missing_columns() {
        let header = "id\tmotif\tplan\tbackup";
        for row in [
            "",
            "id\tmotif",
            "id\tmotif\tplan\t ",
            "id\tmotif\tplan\tbackup\textra",
        ] {
            let sample = format!("{header}\n{row}\n");
            assert!(Plan::read_table(&sample).is_err(), "{row:?}");
        }
        assert!(Plan::read_table("id\tplan\tbackup").is_err());
        let valid = format!("{header}\r\nmeo\tMèo\tGọi quái\tDùng bẫy\r\n");
        assert_eq!(Plan::read_table(&valid).unwrap()[0].theme, "Mèo");
    }
}
