using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // Display indices live for one catalogue load. Only stable card IDs go to disk or to Rust.
    internal sealed partial class CollectionRoom
    {
        [Serializable] sealed class Album
        {
            public string[] pins = Array.Empty<string>();
            public Deck[] slots = Array.Empty<Deck>();
        }

        enum Window { None, Inspect, Filter, Shelf, Confirm, Sample }
        enum DeckShelf { Stock, Reviewed, Saved }
        enum ArtFilter { All, Pending, Expanded, Animated, Verified }
        const string FileKey = "collection";
        const string SearchField = "collection-search", NameField = "collection-name";
        const int ShelfSize = 9, MaxName = 48;
        const float Ratio = 708f / 440f;
        static readonly Color Slab = Panel, Rail = Thin,
            Warning = C(0xff91ae), Candy = C(0xff79af);
        static readonly string[] Tabs = { "Tất cả", Clans.Still, Clans.Moving, "Phép", "Bẫy", "Bộ phụ", "Trong bộ" };
        static readonly string[] Orders = { "Ưu tiên bộ", "Tên A–Z", "Theo mã", "Công cao", "Cấp cao" };
        static readonly string[] Types = {
            "Tất cả", "Quái thường", "Hiệu ứng", "Tuner", "Nghi lễ",
            "Dung hợp", "Đồng bộ", "Xyz", "Link", "Phép nhanh", "Phép trang bị",
            "Phép sân", "Liên tục", "Bẫy phản công", "Phép thường", "Bẫy thường"
        };

        readonly Library db;
        readonly Prints prints;
        readonly string[] names, codes, index;
        readonly string[] themes, roles;
        readonly Dictionary<string,string> exact = new Dictionary<string,string>();
        readonly List<(string words, string token, string typed)> aliases = new List<(string, string, string)>();
        readonly int[] counts, priority, sortRank;
        readonly List<int> results;
        readonly List<int> main = new List<int>(), extra = new List<int>();
        readonly List<Deck> slots = new List<Deck>(), undo = new List<Deck>();
        readonly Dictionary<Deck, string> shelfIssues = new Dictionary<Deck, string>();
        readonly Dictionary<Deck, (int cover, int pending)> shelfArt = new Dictionary<Deck, (int, int)>();
        readonly HashSet<int> pins = new HashSet<int>();
        // Pins of cards this version does not have. They stay in the file for the one that does.
        readonly List<string> strayPins = new List<string>();
        readonly Dictionary<(string, int, int, bool), string> captions = new Dictionary<(string, int, int, bool), string>();
        readonly Dictionary<int, float> ellipsisWidths = new Dictionary<int, float>();
        float captionScale;

        Window modal, underneath;
        // For the guard against double clicks. A new deck on the shelf counts, or one double click saves two copies.
        internal object PressLayer => (modal, isEditor, sourceVisible, slots.Count);
        Action confirmed;
        string confirmTitle, confirmBody, confirmButton;
        string query = "", notice, issue;
        float noticeUntil;
        bool warning, readOnly, isEditor, onExtra, fromDeck, flipped, dirty, blur;
        bool focusSearch, searchInputStarted;
        string focusedInput;
        Func<string> readComposition = () => Input.compositionString;
        DeckShelf shelf;
        bool allowReviewed;
        int page, shelfPage, selected = -1, deckPick = -1;
        int tab, theme, role, type, order, monsters, spells, traps;
        bool pinsOnly, sourceVisible;
        int sourceSelection = -1;
        void ShowSource(bool show)
        {
            sourceVisible = show;
            sourceSelection = show ? selected : -1;
            flipped = false;
        }
        int affinity = -1;
        ArtFilter artFilter;
        int pendingCount, expandedCount, animatedCount, verifiedCount, countedRevision = -1;
        Deck draft, saved;
        // The list in use, as far as this editor knows.
        internal Deck Played { get; private set; }
        readonly GUIStyle[] inputStyles = new GUIStyle[6];
        public bool HasDraft => isEditor && dirty;
        int Columns => isEditor ? 4 : 6;
        int Capacity => Columns * 3;
        List<int> Rows => onExtra ? extra : main;
        List<int> Navigation => fromDeck ? Rows : results;
        int FilterCount => (theme > 0 ? 1 : 0) + (role > 0 ? 1 : 0) + (type > 0 ? 1 : 0) +
            (artFilter == ArtFilter.All ? 0 : 1) + (affinity >= 0 ? 1 : 0);

        readonly AlbumExamples examples;
        readonly Action<int> showExample;
        readonly Action openSeal;
        // Offers a saved deck, and whether it is legal, to the profile. False when the deck in use keeps its older list.
        internal Func<Deck, bool, bool> RefreshOwn;
        internal Func<int, string> GradeOf;

        // These two keys depend only on the bundled catalogue. Never read
        // private artwork, deck slots, the translated rules or the save here.
        internal sealed class TitleKeys
        {
            internal readonly Library source;
            internal readonly string[] names, codes;
            internal int Count { get; private set; }
            internal bool Ready => Count == names.Length;

            internal TitleKeys(Library db)
            {
                source = db;
                names = new string[db.cards.Length];
                codes = new string[db.cards.Length];
            }

            internal void Advance(bool finish)
            {
                if (Ready) return;
                int end = finish ? names.Length : Math.Min(names.Length, Count + 24);
                long until = finish ? 0 : System.Diagnostics.Stopwatch.GetTimestamp() + System.Diagnostics.Stopwatch.Frequency / 1000;
                while (Count < end)
                {
                    Entry card = source.cards[Count];
                    names[Count] = Fold(card.Name);
                    codes[Count] = Fold(card.original.code).Replace(" ", "");
                    Count++;
                    if (!finish && System.Diagnostics.Stopwatch.GetTimestamp() >= until) break;
                }
            }
        }

        public CollectionRoom(Library db, Prints prints, AlbumExamples examples = null, Action<int> showExample = null,
            Action openSeal = null, TitleKeys prepared = null)
        {
            this.db = db;
            this.prints = prints;
            this.examples = examples;
            this.showExample = showExample;
            this.openSeal = openSeal;
            int n = db.cards.Length;
            results = new List<int>(n);
            var titles = prepared?.source == db ? prepared : new TitleKeys(db);
            titles.Advance(finish: true);
            names = titles.names;
            codes = titles.codes;
            localNames = new string[n];
            index = new string[n];
            priority = new int[n];
            sortRank = new int[n];
            counts = new int[n];
            var groups = new HashSet<string>(StringComparer.CurrentCulture);
            var jobs = new HashSet<string>(StringComparer.CurrentCulture);
            for (int i = 0; i < n; i++)
            {
                Entry c = db.cards[i];
                string alias = db.Evidence(i).alias;
                if (!string.IsNullOrEmpty(alias))
                {
                    // "Tay trái" also matches the word for hand in X5's rules.
                    // A full old title, with or without "của", names one print.
                    string key = Fold(alias);
                    exact[key] = exact[key.Replace(" cua ", " ")] = "@id:" + codes[i];
                }
                if (c.former != null) exact[Fold(c.former)] = "@id:" + codes[i];
                // A card put away offers no filter of its own.
                if (c.original.held) continue;
                groups.Add(c.theme);
                jobs.Add(c.role);
            }
            themes = Options(groups);
            roles = Options(jobs);
            // The word on the card finds the same cards as the old one.
            foreach (var name in groups) exact[Fold(SummonNames.Apply(0, name, name))] = exact[Fold(name)] = "@theme:" + name;
            foreach (var name in jobs) exact[Fold(SummonNames.Apply(0, name, name))] = exact[Fold(name)] = "@role:" + name;
            var words = Resources.Load<TextAsset>("GameArt/search");
            string search = words.text;
            Resources.UnloadAsset(words);
            // The clans come first, before "meme" alone is taken as a type.
            foreach (var row in ("gif|" + Clans.Moving + "|quái gif|gif monster|gif\nstill|" + Clans.Still + "|quái tĩnh|still monster|still meme\n" + SummonNames.Search + "\n" + search).Split('\n'))
            {
                string[] columns = row.Trim().Split('|');
                for (int i=1; i<columns.Length; i++) aliases.Add((" " + Fold(columns[i]) + " ", " @" + columns[0] + " ", null));
            }
            // Without its accents a short new word reads like an ordinary one ("đỉnh" and "định").
            foreach (string word in new[] { "gắt", "lì", "đỉnh", "mạng" })
            {
                string folded = " " + Fold(word) + " ";
                for (int i=0; i<aliases.Count; i++)
                    if (aliases[i].words == folded) aliases[i] = (aliases[i].words, aliases[i].token, word);
            }
        }

        int nextRule, rulesLocale = -1;
        string[] localRules;
        // The names on screen. The Vietnamese ones in names still find the card.
        readonly string[] localNames;
        void SelectSearchLocale()
        {
            // Returning from Settings keeps the Vietnamese index, but only
            // one translated index. A partially warmed locale is disposable.
            if (rulesLocale == DuelLanguage.Current) return;
            rulesLocale = DuelLanguage.Current;
            nextRule = 0;
            localRules = DuelLanguage.Native ? null : new string[index.Length];
            for (int i = 0; i < localNames.Length; i++)
            {
                string shown = db.Shown(i);
                localNames[i] = shown == db.cards[i].Name ? names[i] : Fold(shown);
            }
        }

        // Search synchronously only for cards that reach a text predicate.
        // Exact IDs, titles, seal pieces and numeric stats need no rule text.
        string RuleText(int id)
        {
            if (index[id] != null) return index[id];
            if (!checkedPack && (ruleRequest == null || ruleRequest.isDone))
            {
                checkedPack = true;
                packed = AlbumIndex.Load(db, ruleRequest);
                ruleRequest = null;
            }
            return index[id] = packed == null ? FoldCard(id) : packed[id];
        }

        string FoldCard(int id)
        {
            Entry c = db.cards[id];
            var source = db.Evidence(id);
            string groups = c.GroupNames, typeLabel = TypeLabel(c);
            return names[id] + " " + codes[id] + " " + FoldRule(string.Join(" ",
                c.original.code, c.former, source.meme, source.alias, c.family_name, groups, c.theme, c.role, c.title, c.text, Shown(c.text),
                Shown(c.title), Shown(c.role), Shown(c.theme), Shown(groups), Shown(typeLabel), c.Kind, c.style, typeLabel, c.tuner ? "tuner" : "", c.scale > 0 ? "pendulum con lắc" : ""));
        }

        // Reuse Vietnamese display substitutions across cards. Only the bundled
        // catalogue reaches this cache, never queries or translated user text.
        readonly Dictionary<string, string> searchLabels = new Dictionary<string, string>(StringComparer.Ordinal);
        string Shown(string rule)
        {
            if (string.IsNullOrEmpty(rule)) return "";
            if (searchLabels.TryGetValue(rule, out string shown)) return shown;
            shown = SummonNames.Apply(0, rule, rule);
            return searchLabels[rule] = shown == rule ? "" : shown;
        }

        string TranslatedRule(int id)
        {
            if (localRules[id] != null) return localRules[id];
            Entry c = db.cards[id];
            return localRules[id] = FoldRule(string.Join(" ", db.Shown(id), DuelLanguage.Exact(c.text),
                DuelLanguage.Exact(c.title), DuelLanguage.Exact(c.theme), DuelLanguage.Exact(c.role)));
        }

        void PrepareSearch(int batch)
        {
            SelectSearchLocale();
            if (nextRule >= index.Length) return;
            // Also limit work by time on slower CPUs. Finish the current
            // card even if that single card takes more than one millisecond.
            long stop = System.Diagnostics.Stopwatch.GetTimestamp() + System.Diagnostics.Stopwatch.Frequency / 1000;
            int end = Math.Min(nextRule + batch, index.Length);
            while (nextRule < end)
            {
                int id = nextRule++;
                if (db.cards[id].original.held) continue;
                RuleText(id);
                if (localRules != null) TranslatedRule(id);
                if (System.Diagnostics.Stopwatch.GetTimestamp() >= stop) break;
            }
        }

        // Printed ATK or LP may contain grouping marks (2.000, 2,000).
        // Normalize both the pasted query and the effect being indexed.
        static readonly Regex Thousands = new Regex(@"(?<=\d)[.,](?=\d{3}(?!\d))");
        static string FoldRule(string text) => Fold(text.IndexOf('.') < 0 && text.IndexOf(',') < 0
            ? text : Thousands.Replace(text, ""));

        static string[] Options(IEnumerable<string> source)
        {
            var list = new List<string> { "Tất cả" };
            list.AddRange(source);
            list.Sort(1, list.Count - 1, StringComparer.CurrentCulture);
            return list.ToArray();
        }

        // Fold punctuation as well as accents. Keep a compact code so MM01 can find MM-01.
        static string Fold(string text)
        {
            if (string.IsNullOrEmpty(text)) return "";
            var b = new StringBuilder(text.Length);
            bool space = false;
            foreach (char ch in text.Normalize(NormalizationForm.FormD))
            {
                // Most characters in a decomposed Vietnamese title are ASCII.
                if (ch < 128)
                {
                    bool upper = ch >= 'A' && ch <= 'Z';
                    if (!upper && (ch < 'a' || ch > 'z') && (ch < '0' || ch > '9'))
                    { space = b.Length > 0; continue; }
                    if (space) b.Append(' ');
                    space = false;
                    b.Append(upper ? (char)(ch + 32) : ch);
                    continue;
                }
                if (CharUnicodeInfo.GetUnicodeCategory(ch) == UnicodeCategory.NonSpacingMark) continue;
                if (!char.IsLetterOrDigit(ch)) { space = b.Length > 0; continue; }
                if (space) b.Append(' ');
                space = false;
                b.Append(ch == 'Đ' || ch == 'đ' ? 'd' : char.ToLowerInvariant(ch));
            }
            return b.ToString();
        }

        static string OrderLabel(int sort, int filter)
        {
            if (sort != 4 || DuelLanguage.Current > 1) return Orders[sort];
            return Types[filter] switch {
                "Xyz" => SummonNames.HighRank[DuelLanguage.Current],
                "Link" => SummonNames.HighLink[DuelLanguage.Current],
                _ => Orders[sort]
            };
        }

        static string TypeLabel(Entry c)
        {
            switch (c.style)
            {
                case "fusion": return "Dung hợp";
                case "synchro": return "Đồng bộ";
                case "xyz": return "Xyz";
                case "link": return "Link";
                case "effect": return "Quái hiệu ứng";
                case "ritual": return Prints.TypeLabel(c);
                case "continuous": return c.Kind + " liên tục";
                case "counter": return "Bẫy phản công";
                case "quickplay": return "Phép nhanh";
                case "equip": return "Phép trang bị";
                case "field": return "Phép sân";
                default: return c.Kind + " thường";
            }
        }

        static bool HasType(Entry c, int pick)
        {
            switch (pick)
            {
                case 1: return c.kind == "monster" && c.style == "normal";
                case 2: return c.style == "effect";
                case 3: return c.tuner;
                case 4: return c.style == "ritual";
                case 5: return c.style == "fusion";
                case 6: return c.style == "synchro";
                case 7: return c.style == "xyz";
                case 8: return c.style == "link";
                case 9: return c.style == "quickplay";
                case 10: return c.style == "equip";
                case 11: return c.style == "field";
                case 12: return c.style == "continuous";
                case 13: return c.style == "counter";
                case 14: return c.style == "normal" && c.kind == "spell";
                case 15: return c.style == "normal" && c.kind == "trap";
                default: return true;
            }
        }

        public void Open(int preset, Deck custom, bool editing = false, bool reviewed = false)
        {
            if (!checkedPack && ruleRequest == null) ruleRequest = AlbumIndex.Request();
            modal = Window.None;
            sourceVisible = false;
            confirmed = null;
            blur = true;
            notice = null;
            order = 0;
            CountArt();
            ResetFilters();
            LoadAlbum();
            allowReviewed = reviewed;
            Deck start = db.PlayDeck(Mathf.Clamp(preset, 0, (reviewed ? db.PlayCount : db.decks.Length) - 1));
            if (custom != null)
            {
                if (Compatible(custom)) start = custom;
                else Note("Bộ đã chọn có lá không hợp lệ. Đang xem bộ mẫu.", true);
            }
            LoadDeck(start, editing);
        }

        public bool Escape(bool fromKey = true)
        {
            // Back runs in Update, outside OnGUI. Use the last painted field and
            // let the IME dismiss its candidates before leaving the edit.
            bool editing = fromKey && modal == Window.None && (focusedInput != null || focusSearch);
            if (editing && focusedInput != null && !string.IsNullOrEmpty(readComposition())) return true;
            blur = true;
            if (editing)
            {
                focusSearch = false;
                focusedInput = null;
                return true;
            }
            if (modal == Window.Inspect && sourceVisible) { ShowSource(false); return true; }
            if (modal != Window.None)
            {
                modal = modal == Window.Confirm ? underneath : Window.None;
                confirmed = null;
                flipped = false;
                return true;
            }
            if (!isEditor) return false;
            if (dirty)
                Ask("Rời bàn sửa bộ?", "Các thay đổi chưa lưu sẽ bị bỏ. Bạn vẫn có thể quay lại sửa và lưu bộ.",
                    "Bỏ thay đổi", () => LoadDeck(saved, false));
            else LoadDeck(saved, false);
            return true;
        }

        void Note(string message, bool isWarning = false)
        {
            notice = message;
            warning = isWarning;
            noticeUntil = Time.unscaledTime + (isWarning ? 4.2f : 2.1f);
        }

        bool Sound(Album data)
        {
            var ids = new HashSet<string>(StringComparer.Ordinal);
            return (data.pins != null || data.slots != null) &&
                Array.TrueForAll(data.slots ?? Array.Empty<Deck>(), deck => deck?.main != null && deck.extra != null &&
                    !string.IsNullOrEmpty(deck.id) && ids.Add(deck.id));
        }

        // The number of decks on the shelf after reading it again, or -1 if it cannot be read.
        internal int ReadAgain(){LoadAlbum();return readOnly?-1:slots.Count;}

        void LoadAlbum()
        {
            pins.Clear();
            strayPins.Clear();
            slots.Clear();
            shelfIssues.Clear();
            readOnly = Journal.ViewOnly;
            try
            {
                Album data = Journal.Read<Album>(FileKey, Sound);
                if (data == null)
                {
                    if (Journal.Has(FileKey)) throw new FormatException();
                    return;
                }
                foreach (string key in data.pins ?? Array.Empty<string>())
                    if (db.Id(key) >= 0) pins.Add(db.Id(key)); else strayPins.Add(key);
                slots.AddRange(data.slots ?? Array.Empty<Deck>());
            }
            catch (Exception e)
            {
                readOnly = true;
                Debug.LogWarning("Meme Duel • collection: " + e.Message);
                Note("Không đọc được tủ bài. Tệp cũ sẽ được giữ nguyên.", true);
            }
        }

        bool Store()
        {
            if (Journal.ViewOnly) { Note(Journal.ViewOnlyText, true); return false; }
            if (readOnly) { Note("Tủ bài đang ở chế độ chỉ đọc để giữ dữ liệu cũ.", true); return false; }
            try
            {
                var ids = new List<string>(strayPins);
                foreach (int id in pins) ids.Add(db.cards[id].original.id);
                ids.Sort(StringComparer.Ordinal);
                string json = JsonUtility.ToJson(new Album { pins = ids.ToArray(), slots = slots.ToArray() });
                // Respect Journal.Read's size cap before replacing the last readable copy.
                if (Encoding.UTF8.GetByteCount(json) > 4 * 1024 * 1024)
                {
                    Note("Tủ bài đã đầy. Xóa một bộ cũ trước khi lưu.", true);
                    return false;
                }
                Journal.Store(FileKey, json);
                return true;
            }
            catch (Exception e)
            {
                Debug.LogWarning("Meme Duel • collection: " + e.Message);
                Note("Không ghi được tủ bài. Thay đổi vẫn còn trên bàn sửa.", true);
                return false;
            }
        }

        void TogglePin()
        {
            if (selected < 0) return;
            int id = selected;
            bool add = pins.Add(id);
            if (!add) pins.Remove(id);
            if (!Store())
            {
                if (add) pins.Remove(id); else pins.Add(id);
                return;
            }
            if (pinsOnly)
            {
                int pos = results.IndexOf(id);
                Filter(true);
                if (!add && pos >= 0 && !fromDeck && results.Count > 0)
                    Select(results[Math.Min(pos, results.Count - 1)], false);
                if (selected < 0) modal = Window.None;
            }
        }

        void ResetFilters()
        {
            query = "";
            tab = theme = type = role = 0;
            affinity = -1;
            pinsOnly = false;
            artFilter = ArtFilter.All;
        }

        // A role or summon type is a filter when typed as a word. A Synchro recipe which
        // mentions Tuner, or a stat modifier which mentions Link, isn't a type match.
        string[] Keywords(string phrase)
        {
            if (phrase.Length==0) return Array.Empty<string>();
            if (phrase=="ke nhay mua" || phrase=="vu cong nguoi brazil" || phrase=="phong an" || phrase=="pha dao") return new[] { "@seal" };
            // "Thắng" is a name. Without the accent, "thang" also finds "thằng" and "tháng".
            if (phrase=="thang" && query.Trim().Normalize().ToLowerInvariant()=="thắng")
                return new[] { "@thangName" };
            string compact = phrase.Replace(" ", "");
            if (Array.IndexOf(codes,compact)>=0) return new[] { "@id:" + compact };
            if (exact.TryGetValue(phrase, out var field)) return new[] { field };
            if (Array.IndexOf(names,phrase)>=0) return new[] { "@name:" + phrase };
            string q = " " + phrase + " ";
            string typed = query.Normalize().ToLowerInvariant();
            foreach (var alias in aliases)
                if (alias.typed == null || typed.Contains(alias.typed) || Regex.IsMatch(q, alias.words + @"\d"))
                    q = q.Replace(alias.words, alias.token);
            var tokens = q.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            // No card is two kinds at once. "Phép, bẫy" quotes what an effect prints.
            return Array.FindAll(new[] { "@monster", "@spell", "@trap" }, kind => Array.IndexOf(tokens, kind) >= 0).Length > 1
                ? phrase.Split(' ') : tokens;
        }

        bool HasWords(int id, string words) => RuleText(id).Contains(words) ||
            localRules != null && TranslatedRule(id).Contains(words);

        bool Word(int id, string token, int number)
        {
            Entry c=db.cards[id];
            if (token.Length == 0 || token[0] != '@')
                return HasWords(id, token);
            switch(token)
            {
                case "@thangName": return c.Name.Normalize().ToLowerInvariant().Contains("thắng");
                case "@extra": return c.extra && (number<0||c.level==number);
                case "@main": return !c.extra && (number<0||c.level==number);
                case "@gif": return Clans.Name(c) == Clans.Moving;
                case "@still": return Clans.Name(c) == Clans.Still;
                case "@tuner": return c.tuner && (number<0||c.level==number);
                case "@seal": return db.Evidence(id).SealPiece;
                case "@monster": case "@spell": case "@trap": return token.Substring(1)==c.kind;
                case "@speed": return number<0 || c.speed==number;
                case "@level": return c.kind=="monster" && c.style!="xyz" && c.style!="link" && (number<0||c.level==number);
                case "@rank": return c.style=="xyz" && (number<0||c.level==number);
                case "@atk": return number<0 ? RuleText(id).Contains("cong") : c.kind=="monster" && c.atk==number;
                // A whole word here, or every "thường" on a Spell or Trap would count.
                case "@def": return number<0 ? RuleText(id).Contains(" thu ") : c.kind=="monster" && c.style!="link" && c.def==number;
                default:
                    if (token.StartsWith("@id:", StringComparison.Ordinal)) return codes[id]==token.Substring(4);
                    if (token.StartsWith("@name:", StringComparison.Ordinal)) return (" "+names[id]+" ").Contains(" "+token.Substring(6)+" ");
                    if (token.StartsWith("@theme:", StringComparison.Ordinal)) return c.theme==token.Substring(7);
                    if (token.StartsWith("@role:", StringComparison.Ordinal)) return c.role==token.Substring(6);
                    return c.style==token.Substring(1) && (number<0||c.level==number);
            }
        }

        bool Matches(int id, string[] tokens, string literal)
        {
            Entry c = db.cards[id];
            if (c.original.held || pinsOnly && !pins.Contains(id)) return false;
            if (affinity >= 0 && (id == affinity || c.Connection(db.cards[affinity]) == null)) return false;
            if (artFilter == ArtFilter.Verified && !prints.Matched(id) ||
                artFilter == ArtFilter.Pending && !prints.Pending(id) ||
                artFilter == ArtFilter.Expanded && !prints.Expanded(id) ||
                artFilter == ArtFilter.Animated && !prints.ClipInstalled(id)) return false;
            if ((tab == 1 || tab == 2) && Clans.Name(c) != Tabs[tab] || tab == 3 && c.kind != "spell" ||
                tab == 4 && c.kind != "trap" || tab == 5 && !c.extra ||
                tab == 6 && counts[id] == 0) return false;
            if (theme > 0 && c.theme != themes[theme] || role > 0 && c.role != roles[role] ||
                !HasType(c, type)) return false;
            // An effect can literally say "destroy 1 monster" on a Spell.
            // Keep standalone type shortcuts, but accept the full effect too.
            if (literal != null && HasWords(id, literal)) return true;
            for (int i=0;i<tokens.Length;i++)
            {
                string word=tokens[i];
                int value=-1;
                if (i+1<tokens.Length && word[0]=='@' && word!="@monster" && word!="@spell" && word!="@trap" && word!="@gif" && word!="@still" &&
                    int.TryParse(tokens[i+1],NumberStyles.None,CultureInfo.InvariantCulture,out int n))
                {
                    value=n;
                    ++i;
                }
                if (!Word(id,word,value)) return false;
            }
            return true;
        }

        void Filter(bool keep = false)
        {
            string phrase = query.Length == 0 ? "" : FoldRule(query);
            // Searches learned from older prints still work.
            phrase = Regex.Replace(phrase, @"^((?:meme |quai )?(?:lap )?group) x(\d)$", "$1 $2");
            phrase = Regex.Replace(phrase, @"\b(?:mang|net speed) ([345])g\b", found => "toc do " + (found.Groups[1].Value[0] - '2'));
            phrase = phrase.Replace("luong rep","chuoi").Replace("xuyen li","xuyen thu").Replace("spell speed","toc do");
            if (phrase is "fan" or "diem song") phrase = "lp";
            string code = phrase.Replace(" ", "");
            var tokens = Keywords(phrase);
            SelectSearchLocale();
            // Typed words outside every filter. A filter and its number read no rule text.
            // A leading number is a word: "2 quái cấp 4" is how a card prints its recipe.
            bool words = tokens.Length > 0 && tokens[0][0] != '@' ||
                Array.Exists(tokens, token => char.IsLetter(token[0]));
            string literal = words && Array.Exists(tokens, token => token[0] == '@') ? phrase : null;
            results.Clear();
            int Rank(int id)
            {
                if (code.Length == 0) return 0;
                if (codes[id] == code) return 0;
                if (names[id] == phrase || localNames[id] == phrase) return 1;
                if (codes[id].StartsWith(code, StringComparison.Ordinal)) return 2;
                if (names[id].IndexOf(phrase, StringComparison.Ordinal) >= 0 || localNames[id].IndexOf(phrase, StringComparison.Ordinal) >= 0) return 3;
                return words && !HasWords(id, phrase) ? 5 : 4;
            }
            int Shelf(int id)
            {
                // Keep in-deck results first and avoid a screen of empty slots on
                // first open. Exact searches and the editable recipe keep their order.
                return (counts[id] == 0 ? 2 : 0) + (prints.Matched(id) ? 0 : 1);
            }
            int Compare(int a, int b)
            {
                int rank = sortRank[a].CompareTo(sortRank[b]);
                if (rank != 0) return rank;
                switch (order)
                {
                    case 0:
                        rank = priority[a].CompareTo(priority[b]);
                        break;
                    case 2: rank = string.CompareOrdinal(codes[a], codes[b]); break;
                    case 3: rank = db.cards[b].atk.CompareTo(db.cards[a].atk); break;
                    case 4: rank = db.cards[b].level.CompareTo(db.cards[a].level); break;
                }
                if (rank == 0) rank = string.CompareOrdinal(localNames[a], localNames[b]);
                return rank == 0 ? a.CompareTo(b) : rank;
            }
            // Reading the local art state or searching a title once per card keeps
            // sorting independent of disk state and the number of comparisons.
            bool byShelf = order == 0 && !isEditor && code.Length == 0;
            bool byPiece = order == 0 && tokens.Length == 1 && tokens[0] == "@seal";
            for (int i = 0; i < db.cards.Length; i++)
            {
                if (!Matches(i, tokens, literal)) continue;
                sortRank[i] = byShelf ? Shelf(i) : byPiece ? codes[i][1] : Rank(i);
                results.Add(i);
            }
            results.Sort(Compare);
            int at = keep ? results.IndexOf(selected) : -1;
            page = Math.Max(0, at) / Capacity;
            if (!(keep && fromDeck && Rows.Contains(selected)))
                Select(results.Count == 0 ? -1 : results[Math.Max(0, at)], false);
        }

        void Select(int id, bool deck)
        {
            selected = id;
            sourceVisible = false;
            fromDeck = deck;
            if (deck) deckPick = id;
            flipped = false;
            int pos = Navigation.IndexOf(id);
            if (pos >= 0 && !deck) page = pos / Capacity;
        }

        void Browse(int delta)
        {
            int pos = Navigation.IndexOf(selected) + delta;
            if (pos >= 0 && pos < Navigation.Count) Select(Navigation[pos], fromDeck);
        }

        void SetPage(int next)
        {
            int max = Math.Max(0, (results.Count - 1) / Capacity);
            next = Mathf.Clamp(next, 0, max);
            if (next == page) return;
            page = next;
            Select(results[page * Capacity], false);
        }


        static string NewId() => "collection-" + Guid.NewGuid().ToString("N");

        bool Compatible(Deck deck)
        {
            if (deck?.main == null || deck.extra == null) return false;
            bool Valid(string key, bool aux)
            {
                int id = db.Id(key);
                return id >= 0 && db.cards[id].extra == aux;
            }
            return Array.TrueForAll(deck.main, key => Valid(key, false)) &&
                Array.TrueForAll(deck.extra, key => Valid(key, true));
        }

        void LoadDeck(Deck deck, bool edit)
        {
            // Start with a private snapshot. Editing a preset or cancelling must not mutate a match.
            var next = deck.Copy();
            foreach (var zone in new[] { next.main, next.extra })
                for (int i = 0; i < zone.Length; i++)
                    zone[i] = db.cards[db.Id(zone[i])].original.id;
            // A deck with a stock name opens under the name the shelf shows.
            if (DuelLanguage.Native) next.name = DuelLanguage.DeckName(next.name);
            next.name = Clean(next.name ?? "", MaxName);
            isEditor = edit;
            saved = Played = next.Copy();
            draft = next;
            dirty = false;
            onExtra = fromDeck = false;
            deckPick = -1;
            undo.Clear();
            CountDeck();
            Filter();            modal = Window.None;
            blur = true;
        }

        void CountDeck()
        {
            Array.Fill(priority, int.MaxValue);
            Array.Clear(counts, 0, counts.Length);
            main.Clear();
            extra.Clear();
            monsters = spells = traps = 0;
            foreach (var key in draft.main)
            {
                int id = db.Id(key);
                if (counts[id]++ == 0) main.Add(id);
                switch (db.cards[id].kind)
                {
                    case "monster": monsters++; break;
                    case "spell": spells++; break;
                    case "trap": traps++; break;
                }
            }
            foreach (var key in draft.extra)
            {
                int id = db.Id(key);
                if (counts[id]++ == 0) extra.Add(id);
            }
            for (int i = 0; i < main.Count; i++) priority[main[i]] = i;
            for (int i = 0; i < extra.Count; i++) priority[extra[i]] = i + main.Count;
            issue = DeckIssue(draft);
        }

        static string DeckIssue(Deck deck)
        {
            try { Engine.Validate(deck); return null; }
            catch (InvalidOperationException e)
            {
                // Give an actionable count for an unfinished main deck. Use
                // Rust's exact reason for limits, held prints and other errors.
                return deck.main.Length < 40 && deck.extra.Length <= 15
                    ? "Thiếu " + (40 - deck.main.Length) + " lá chính" : e.Message;
            }
            catch (System.IO.InvalidDataException e) { return e.Message; }
        }

        string ShelfIssue(Deck deck)
        {
            // Slots are immutable snapshots. Only validate the visible ones
            // once, and never persist the result across catalogue revisions.
            if (!shelfIssues.TryGetValue(deck, out var reason))
                shelfIssues[deck] = reason = DeckIssue(deck);
            return reason;
        }

        static bool Same(string[] a, string[] b)
        {
            if (a.Length != b.Length) return false;
            for (int i = 0; i < a.Length; i++) if (a[i] != b[i]) return false;
            return true;
        }

        void Changed()
        {
            dirty = draft.name != saved.name || !Same(draft.main, saved.main) || !Same(draft.extra, saved.extra);
        }

        const int MainCapacity = 60;
        bool CanAdd(int id, bool exchange)
        {
            if (id < 0 || db.cards[id].original.held || counts[id] >= db.cards[id].original.limit) return false;
            return exchange || (db.cards[id].extra ? draft.extra.Length < 15 : draft.main.Length < MainCapacity);
        }

        // Exchange is atomic and retains the card's original position in the list.
        void Edit(int remove, int add)
        {
            if (remove == add || remove >= 0 && counts[remove] == 0) return;
            bool aux = db.cards[remove >= 0 ? remove : add].extra;
            if (add >= 0 && (!CanAdd(add, remove >= 0) || db.cards[add].extra != aux)) return;
            var data = new List<string>(aux ? draft.extra : draft.main);
            int pos = remove < 0 ? data.Count : data.LastIndexOf(db.cards[remove].original.id);
            if (pos < 0) return;
            undo.Add(draft.Copy());
            if (undo.Count > 50) undo.RemoveAt(0);
            if (remove >= 0) data.RemoveAt(pos);
            if (add >= 0) data.Insert(pos, db.cards[add].original.id);
            onExtra = aux;
            int place = Math.Max(0, Rows.IndexOf(remove));
            if (aux) draft.extra = data.ToArray(); else draft.main = data.ToArray();
            CountDeck();
            Changed();
            if (tab == 6) Filter(true);
            if (fromDeck && (!Rows.Contains(selected) || add >= 0))
                Select(add >= 0 ? add : Rows.Count > 0 ? Rows[Math.Min(place, Rows.Count - 1)] : remove,
                    add >= 0 || Rows.Count > 0);
            if (add >= 0) deckPick = add;
            else if (counts[deckPick < 0 ? remove : deckPick] == 0) deckPick = Rows.Count > 0 ? Rows[Math.Min(place, Rows.Count - 1)] : -1;
            if (remove >= 0 && add >= 0)
                Note(db.cards[remove].original.code + "   →   " + db.cards[add].original.code);
        }

        void UndoEdit()
        {
            if (undo.Count == 0) return;
            int i = undo.Count - 1;
            var previous = undo[i];
            undo.RemoveAt(i);
            draft.main = previous.main;
            draft.extra = previous.extra;
            CountDeck();
            Changed();
            Filter(true);
        }

        string FreshName(string name)
        {
            string candidate = name;
            int n = 1;
            while (slots.Exists(d => string.Equals(DuelLanguage.DeckName(d.name), DuelLanguage.DeckName(candidate), StringComparison.OrdinalIgnoreCase)))
            {
                string suffix = " (" + (++n) + ")";
                candidate = Clean(name, MaxName - suffix.Length).TrimEnd() + suffix;
            }
            return candidate;
        }

        void SaveSlot(bool copy, bool replace = false)
        {
            if (string.IsNullOrWhiteSpace(draft.name)) { Note("Nhập tên bộ trước khi lưu.", true); return; }
            int at = copy ? -1 : slots.FindIndex(d => d.id == draft.id);
            Deck old = at < 0 ? null : slots[at];
            if (old != null && !replace && (DuelLanguage.DeckName(old.name) != DuelLanguage.DeckName(saved.name) ||
                !Same(old.main, saved.main) || !Same(old.extra, saved.extra)))
            {
                Ask("Ghi đè bản trong tủ?", "Bộ đã chọn và bộ trong tủ khác nhau. Chọn Hủy rồi Lưu bản sao để giữ cả hai.",
                    "Ghi đè", () => SaveSlot(false, true));
                return;
            }
            var next = draft.Copy();
            next.name = next.name.Trim();
            if (at < 0)
            {
                // A deck used before it was ever saved keeps its ID, so the shelf and the profile still mean the same one.
                if (copy || string.IsNullOrWhiteSpace(next.id) || db.PlayIndex(next.id) >= 0) next.id = NewId();
                next.name = FreshName(next.name);
                slots.Add(next);
            }
            else slots[at] = next;
            if (!Store())
            {
                if (at < 0) slots.RemoveAt(slots.Count - 1); else slots[at] = old;
                return;
            }
            if (old != null) shelfIssues.Remove(old);
            shelfIssues[next] = issue;
            draft = next.Copy();
            saved = next.Copy();
            dirty = false;
            undo.Clear();
            if (RefreshOwn != null && !RefreshOwn(next, issue == null))
            {
                Note("Đã lưu vào tủ. Khi vào trận, bộ này vẫn là bản cũ.", true);
                return;
            }
            Played = saved;
            Note(issue == null ? "Đã lưu vào tủ bài" : "Đã lưu bản nháp. Hoàn thiện bộ để thi đấu.");
        }

        void Choose(Action<Deck> choose)
        {
            if (string.IsNullOrWhiteSpace(draft.name)) { Note("Đặt tên bộ trước khi vào trận.", true); return; }
            Deck chosen = draft.Copy();
            chosen.name = chosen.name.Trim();
            // A preset ID tells the lobby to use the stock list, including the stock name.
            int position = db.PlayIndex(chosen.id);
            Deck preset = position >= 0 ? db.PlayDeck(position) : null;
            if (string.IsNullOrWhiteSpace(chosen.id) || preset != null &&
                (chosen.name != preset.name && chosen.name != DuelLanguage.DeckName(preset.name) || !Same(chosen.main, preset.main) || !Same(chosen.extra, preset.extra)))
                chosen.id = NewId();
            try { Engine.Validate(chosen); }
            catch (Exception e) { Note(e.Message, true); return; }
            choose(chosen);
        }

        void Ask(string title, string message, string action, Action accept)
        {
            underneath = modal;
            modal = Window.Confirm;
            confirmTitle = title;
            confirmBody = message;
            confirmButton = action;
            confirmed = accept;
            blur = true;
        }

        void RequestDeck(Deck deck)
        {
            if (!Compatible(deck))
            {
                Note("Bộ cũ chứa lá không hợp lệ. Dữ liệu trong tủ vẫn được giữ.", true);
                return;
            }
            void OpenDraft()
            {
                ResetFilters();
                order = 0;
                LoadDeck(deck, true);
            }
            if (dirty) Ask("Đổi bộ đang sửa?", DuelLanguage.Keep("Mở bộ khác sẽ bỏ thay đổi chưa lưu trong “" + DuelLanguage.DeckName(draft.name) + "”."),
                "Mở bộ khác", OpenDraft);
            else OpenDraft();
        }

        void DeleteSlot(Deck deck)
        {
            Ask("Xóa bộ đã lưu?", DuelLanguage.Keep("Xóa “" + DuelLanguage.DeckName(deck.name) + "” khỏi tủ bài trên máy này. Bộ bạn đã chọn để đấu vẫn được giữ."),
                "Xóa bộ", () =>
                {
                    int at = slots.IndexOf(deck);
                    if (at < 0) return;
                    slots.RemoveAt(at);
                    if (!Store()) slots.Insert(at, deck);
                    else
                    {
                        shelfIssues.Remove(deck);
                        shelfPage = Math.Min(shelfPage, Math.Max(0, (slots.Count - 1) / ShelfSize));
                        Note("Đã xóa bộ khỏi tủ bài");
                    }
                });
        }


        public void Draw(Action exit, Action<Deck> choose, Action<int> openFraming = null)
        {
            gridProbe?.Invoke("layout");
            RefreshFraming();
            if (blur) { GUI.FocusControl(null); blur = focusSearch = false; focusedInput = null; }
            bool blocked = G.Block;
            if (!blocked) Keys();
            G.Block = blocked || modal != Window.None;
            Background();
            Header(exit);
            gridProbe?.Invoke("header");
            Preview(openFraming);
            gridProbe?.Invoke("details");
            Gallery();
            gridProbe?.Invoke("pager");
            if (isEditor) Editor(choose);
            if (Event.current.type == EventType.Repaint)
                focusedInput = G.Block ? null : FocusedInput();
            G.Block = blocked;
            if (modal != Window.None)
            {
                Box(R(0, 0, 1600, 900), C(0x020719, .89f));
                switch (modal)
                {
                    case Window.Inspect: Inspect(openFraming); break;
                    case Window.Filter: Filters(); break;
                    case Window.Shelf: Shelf(); break;
                    case Window.Confirm: Confirm(); break;
                    case Window.Sample: SamplePanel(); break;
                }
            }
            if (notice != null && Time.unscaledTime < noticeUntil)
            {
                // Keep undo and all adjacent header actions live and fully visible.
                var r = modal != Window.None ? R(104, 854, 472, 40) : isEditor ? R(568, 24, 456, 64) : R(104, 24, affinity >= 0 ? 264 : 368, 64);
                Border(r, Ink, warning ? Warning : Mint, 10, 2);
                Text(Inset(r, 6), notice, 16, Ivory, Face.Bold, TextAnchor.MiddleCenter, true, 11);
            }
        }

        string FocusedInput()
        {
            string field = GUI.GetNameOfFocusedControl();
            return field == SearchField || (isEditor && field == NameField) ? field : null;
        }

        void Keys()
        {
            var e = Event.current;
            if (e.type != EventType.KeyDown) return;
            if (modal == Window.Sample)
            {
                if (e.keyCode == KeyCode.LeftArrow) sampleAt = Math.Max(0, sampleAt - 1);
                else if (e.keyCode == KeyCode.RightArrow) sampleAt = Math.Min(sample.Length - 1, sampleAt + 1);
                else return;
                e.Use();
                return;
            }
            if (modal != Window.None && modal != Window.Inspect) return;
            if (modal == Window.Inspect && sourceVisible)
            {
                if (e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter) ShowSource(false);
                else if (e.keyCode != KeyCode.F) return;
                e.Use();
                return;
            }
            bool editing = FocusedInput() != null;
            bool enter = e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter;
            bool tabKey = e.keyCode == KeyCode.Tab && !e.alt && !e.control && !e.command;
            bool find = e.keyCode == KeyCode.F && e.control && !e.alt;
            if (editing && (enter || tabKey || find) && !string.IsNullOrEmpty(readComposition()))
            {
                // Leave Return to the IME. Prevent focus traversal or SelectAll
                // from replacing the composition in either field.
                if (!enter) e.Use();
                return;
            }
            // The deck editor lets IMGUI move between both fields, including Shift+Tab.
            if (find || (tabKey && modal == Window.None && !isEditor && !editing))
            {
                if (modal == Window.None) focusSearch = true;
                e.Use();
                return;
            }
            if (focusSearch || editing)
            {
                if (enter)
                {
                    focusSearch = false;
                    focusedInput = null;
                    GUI.FocusControl(null);
                    e.Use();
                }
                return;
            }
            switch (e.keyCode)
            {
                case KeyCode.LeftArrow: Browse(-1); break;
                case KeyCode.RightArrow: Browse(1); break;
                case KeyCode.PageUp: SetPage(page - 1); break;
                case KeyCode.PageDown: SetPage(page + 1); break;
                case KeyCode.Return:
                case KeyCode.KeypadEnter:
                    ShowSource(false);
                    if (selected >= 0) modal = modal == Window.Inspect ? Window.None : Window.Inspect;
                    break;
                case KeyCode.F: if (!sourceVisible) TogglePin(); break;
                case KeyCode.Z:
                    if (!e.control || !isEditor || modal != Window.None) return;
                    UndoEdit();
                    break;
                case KeyCode.S:
                    if (!e.control || !isEditor || modal != Window.None) return;
                    SaveSlot(false);
                    break;
                default: return;
            }
            e.Use();
        }

        static void Background()
        {
            Picture(R(0, 0, 1600, 900), StoneArt.Wall());
            Box(R(0, 0, 1600, 112), C(0x101629, .92f));
        }

        void Header(Action exit)
        {
            var back = R(48, 32, 48, 48);
            bool hot = Hot(back);
            Keycap(back, hot);
            Chevron(back.center, -1, Ivory, 9);
            if (Hit(back, "Quay lại") && !Escape(false)) exit();
            string name = isEditor ? "SỬA BỘ BÀI" : "KHO BÀI";
            float room = isEditor ? 432 : 288;
            int size = 40;
            while (size > 20 && Width(name, size, Face.Title) > room - 3) size--;
            Text(R(120, 12, room, 88), name, size, Ivory, Face.Title);
            if (!isEditor)
            {
                Text(R(144 + Width(name, size, Face.Title), 34, 128, 48), db.Playable + " LÁ", 18, Pale, Face.Bold);
                DrawSampleButton();
                if (Button(R(1352, 32, 200, 48), "SỬA BỘ", Sun, true, 20, true))
                {
                    isEditor = true;
                    Filter(true);
                }
            }
            else
            {
                Right(R(568, 32, 456, 48), dirty ? "Chưa lưu thay đổi" : "Đang sửa trên bản riêng",
                    16, dirty ? Sun : Pale, Face.Plain);
                if (Button(R(1040, 32, 144, 48), "Hoàn tác", null, undo.Count > 0)) UndoEdit();
                if (Button(R(1352, 32, 200, 48), "Lưu bản sao", null, !readOnly)) SaveSlot(true);
            }
            if (affinity >= 0 && Button(R(568, 32, 176, 48), "Cùng " + db.cards[affinity].original.code + "  ×", Mint, true, 16))
            {
                affinity = -1;
                Filter(true);
            }
            if (Button(R(1192, 32, 152, 48), "Tủ bộ bài"))
            {
                // Saves, private art and cropping may have changed since the last visit.
                shelfArt.Clear();
                shelf = slots.Count > 0 ? DeckShelf.Saved :
                    allowReviewed && db.IsCurated(db.PlayIndex(draft.id)) ? DeckShelf.Reviewed : DeckShelf.Stock;
                shelfPage = 0;
                modal = Window.Shelf;
            }
        }

        // TextField counts UTF-16 units. Pasting at the limit must not leave a split surrogate.
        static string Clean(string value, int limit)
        {
            if (value.Length > limit) value = value.Substring(0, limit);
            for (int i = 0; i < value.Length; i++)
            {
                if (char.IsSurrogatePair(value, i)) { i++; continue; }
                if (char.IsSurrogate(value[i]) || char.IsControl(value[i])) value = value.Remove(i--, 1);
            }
            return value;
        }

        // The first GUI.TextField builds a TextEditor even for an empty, unfocused box.
        // Give IMGUI the original press so it can place the caret and start a drag.
        // Once started, keep the control in the event stream for selection and IME.
        bool NeedsSearchInput(Rect field, bool focused, Event e) =>
            searchInputStarted || focusSearch || focused || isEditor ||
            e.type == EventType.MouseDown && e.button == 0 && field.Contains(e.mousePosition);

        GUIStyle InputStyle(int script)
        {
            var style = inputStyles[script];
            if (style == null)
            {
                inputStyles[script] = style = new GUIStyle(TextStyle(17, Face.Plain, TextAnchor.MiddleLeft, false, script));
                style.normal.textColor = style.focused.textColor = Ivory;
            }
            return style;
        }

        // A name may begin with 「 or α before there is any CJK text to detect.
        // Keep Latin, Vietnamese (including combining marks) and ASCII on the normal path.
        bool RegionalGlyph(int locale, char c)
        {
            if (c < '\u0370' || (c >= '\u1e00' && c <= '\u1eff') || char.IsSurrogate(c)) return false;
            var latin = InputStyle(0).font;
            if (!latin || latin.HasCharacter(c)) return false;
            var regional = InputStyle(locale).font;
            return regional && regional.HasCharacter(c);
        }

        // IMGUI checks the current font before inserting a character. The old
        // value can be empty or selected for replacement in a different script.
        int InputScript(string value, bool focused, Event e)
        {
            int locale = DuelLanguage.Current;
            bool regional = locale >= 2 && locale <= 5;
            if (focused && e.type == EventType.KeyDown)
            {
                char c = e.character;
                if (c >= '\u0300' && c <= '\u036f') return 0; // Vietnamese combining marks
                if (c >= '\u3000')
                {
                    int script = DuelLanguage.Script(c.ToString());
                    if (script != 0) return script;
                }
                if (regional && RegionalGlyph(locale, c)) return locale;
            }
            int current = DuelLanguage.Script(value);
            if (regional && current == 0)
                foreach (char c in value)
                    if (RegionalGlyph(locale, c)) return locale;
            return current;
        }

        string InputField(Rect r, string value, string control, string hint, int limit)
        {
            bool focused = !G.Block && GUI.GetNameOfFocusedControl() == control;
            Border(r, Night, focused ? Mint : Hot(r) ? Sky : Rail, 9, focused ? 2 : 1);
            bool search = control == SearchField;
            if (search)
            {
                float x = r.x + 21, y = r.center.y - 2;
                Border(R(x - 8, y - 8, 16, 16), Night, focused ? Mint : Pale, 8, 2);
                Line(x + 5, y + 5, x + 12, y + 12, focused ? Mint : Pale, 2);
            }
            float start = search ? 43 : 12;
            Rect field = R(r.x + start, r.y + 4, r.width - start - (search ? 39 : 12), r.height - 8);
            var shortcut = R(r.xMax - 54, r.y + 10, 46, 28);
            if (search)
            {
                bool offerShortcut = !isEditor && !focused && !focusSearch && string.IsNullOrEmpty(value);
                if (Hit(R(r.x, r.y, start, r.height), "Tìm kiếm") || (offerShortcut && Hit(shortcut, "Ctrl+F")))
                    focusSearch = true;
                // A replayed pointer clicks during repaint, with no native MouseDown.
                if (G.Probe.HasValue && Hit(field, quiet: true)) focusSearch = true;
            }

            if (G.Block || (search && !NeedsSearchInput(field, focused, Event.current)))
            {
                if (search) gridProbe?.Invoke("search");
                Text(field, value, 17, Ivory, verbatim: true);
                if (search) gridProbe?.Invoke("input");
            }
            else
            {
                if (search) searchInputStarted = true;
                var searchStyle = InputStyle(InputScript(value, focused, Event.current));
                GUI.SetNextControlName(control);
                if (search) gridProbe?.Invoke("search");
                string input = GUI.TextField(field, value, limit, searchStyle);
                gridProbe?.Invoke(search ? "input" : "name");
                if (input != value) value = Clean(input, limit);
                if (search && focusSearch)
                {
                    GUI.FocusControl(control);
                    focused = GUI.GetNameOfFocusedControl() == control;
                    if (focused)
                    {
                        focusSearch = false;
                        var editor = (TextEditor)GUIUtility.GetStateObject(typeof(TextEditor), GUIUtility.keyboardControl);
                        editor.SelectAll();
                    }
                }
            }
            if (!focused && string.IsNullOrEmpty(value))
            {
                if (search && !isEditor)
                {
                    field.width -= 20;
                    Border(shortcut, Card, Rail, 4);
                    Mid(shortcut, "Ctrl+F", 12, Pale);
                }
                Text(field, hint, 16, Pale, Face.Plain, TextAnchor.MiddleLeft, false, 13);
            }
            if (search && value.Length > 0)
            {
                Rect clear = R(r.xMax - 38, r.y + 4, 34, r.height - 8);
                Cross(clear.center, Hot(clear) ? Warning : Pale);
                if (Hit(clear, "Xóa tìm kiếm")) return "";
            }
            return value;
        }

        static void Cross(Vector2 at, Color c)
        {
            Line(at.x - 6, at.y - 6, at.x + 6, at.y + 6, c, 2.6f);
            Line(at.x + 6, at.y - 6, at.x - 6, at.y + 6, c, 2.6f);
        }

        static string CardStats(Entry c, string gap = "     ")
        {
            if (c.kind != "monster") return c.SpellSpeed;
            string stats = (c.style == "xyz" ? "Hạng " : c.style == "link" ? "Link " : "Cấp ") + c.level;
            if (c.tuner) stats += "     Tuner";
            if (c.scale > 0) stats += "     Thang " + c.scale;
            // A narrow column keeps a number beside its name.
            return stats + gap + "ATK " + c.atk + (c.style == "link" ? "" : "     DEF " + c.def);
        }

        static Color Tone(Entry c)
        {
            if (c.kind == "spell") return Mint;
            if (c.kind == "trap") return Candy;
            if (c.style == "link" || c.style == "synchro") return Sky;
            if (c.extra || c.style == "ritual") return Violet;
            return Sun;
        }

        void Artwork(Rect r, int id) => prints.Artwork(r,id);

        void Print(Rect rect, int id, bool reference = false)
        {
            if (Event.current.type != EventType.Repaint) return;
            Box(R(rect.x + 4, rect.y + 7, rect.width, rect.height), C(0x010616, .72f), rect.width * .055f);
            if(reference){
                Picture(rect,prints.MovingFace(id,false)??prints.Reference(id),null,rect.width*.055f);
                if(DuelLanguage.Native)prints.DrawCardLanguage(rect,id);
            }
            else prints.DrawFace(rect,id,rect.width*.055f);
        }

        // A translated CJK subtitle stays in one piece. In the narrow grid,
        // skip measuring the suffix when the primary label already fills it.
        // Detail, deck names and the search index keep the source string.
        internal static int Subtitle(string text)
        {
            for (int i = 2; i < text.Length; i++)
                if (text[i] >= '\u3400' && text[i] <= '\u9fff' && char.IsWhiteSpace(text[i - 1]))
                    return i;
            return -1;
        }

        // Mono's StringInfo already protects base + accent and surrogate
        // pairs. Also keep emoji joined by ZWJ, modifiers and flag pairs whole.
        internal static int[] LabelStops(string text, out int count)
        {
            int[] stops = StringInfo.ParseCombiningCharacters(text);
            count = 0;
            int flags = 0;
            for (int i = 0; i < stops.Length; i++)
            {
                int at = stops[i];
                int code = char.IsSurrogatePair(text, at) ? char.ConvertToUtf32(text, at) : text[at];
                bool flag = code >= 0x1f1e6 && code <= 0x1f1ff;
                bool join = code == 0x200d || (at > 0 && text[at - 1] == '\u200d') ||
                            (code >= 0x1f3fb && code <= 0x1f3ff) ||
                            (code >= 0xfe00 && code <= 0xfe0f) || (flag && flags % 2 == 1);
                if (!join || count == 0) stops[count++] = at;
                flags = flag ? flags + 1 : 0;
            }
            return stops;
        }

        string Caption(string text, int size, int width, bool card = true)
        {
            if (Event.current.type != EventType.Repaint || string.IsNullOrEmpty(text)) return "";
            if (captionScale != G.Scale)
            {
                captionScale = G.Scale;
                captions.Clear();
                ellipsisWidths.Clear();
            }
            var key = (text, size, width, card);
            if (captions.TryGetValue(key, out var cached)) return cached;
            int sub = card ? Subtitle(text) : -1;
            if (sub > 0)
            {
                string primary = text.Substring(0, sub).TrimEnd();
                float extent = Width(primary, size, Face.Bold);
                if (extent <= width)
                {
                    // Prefer a complete alternate name to a clipped translation.
                    bool room = extent + (text.Length - sub) * size <= width;
                    return captions[key] = room && Width(text, size, Face.Bold) <= width ? text : primary;
                }
                text = primary;
            }
            else if (Width(text, size, Face.Bold) <= width) return captions[key] = text;
            int[] stops = LabelStops(text, out int count);
            int lo = 0, hi = count - 1;
            if (!ellipsisWidths.TryGetValue(size, out float ellipsis))
                ellipsisWidths[size] = ellipsis = Width("…", size, Face.Bold);
            if (ellipsis > width) return captions[key] = "";
            while (lo < hi)
            {
                int n = (lo + hi + 1) / 2;
                string candidate = text.Substring(0, stops[n]).TrimEnd() + "…";
                if (Width(candidate, size, Face.Bold) <= width) lo = n;
                else hi = n - 1;
            }
            return captions[key] = text.Substring(0, stops[lo]).TrimEnd() + "…";
        }

        void NavigationBar(Rect r)
        {
            int at = Navigation.IndexOf(selected);
            if (Arrow(R(r.x, r.y, r.height, r.height), -1, at > 0)) Browse(-1);
            if (Arrow(R(r.xMax - r.height, r.y, r.height, r.height), 1, at >= 0 && at + 1 < Navigation.Count)) Browse(1);
            if (selected < 0) return;
            var c = db.cards[selected];
            float available = r.width - r.height * 2 - 4;
            float left = r.x + r.height + 2;
            string grade = GradeOf?.Invoke(selected) ?? c.original.rarity;
            Color paper = DuelClient.AlbumTone(Array.IndexOf(AlbumRules.Powers, grade));
            var tag = R(left + 10, r.center.y - 14, 41, 28);
            Border(tag, C(0x0b1533), paper, 7);
            Mid(tag, grade, 16, paper, Face.Smash);
            Mid(R(left + 58, r.y, available - 62, r.height),
                c.original.code + "   /   " + c.family_name, 17, Tone(c), Face.Bold, 11);
        }

        void CountArt()
        {
            if (countedRevision == prints.ArtRevision) return;
            countedRevision = prints.ArtRevision;
            pendingCount = expandedCount = animatedCount = verifiedCount = 0;
            for (int i = 0; i < db.cards.Length; i++)
            {
                if (db.cards[i].original.held) continue;
                if (prints.Matched(i)) verifiedCount++;
                if (prints.Pending(i)) pendingCount++;
                if (prints.Expanded(i)) expandedCount++;
                if (prints.ClipInstalled(i)) animatedCount++;
            }
        }

        string ArtLabel(int id)
        {
            if (db.cards[id].original.held) return "Chờ duyệt";
            if (prints.NeedsRepair(id)) return "Cần lưu lại";
            if (prints.Customized(id)) return prints.IsPrivate(id) ? "Ảnh riêng" : "Đã căn";
            return prints.Pending(id) ? "Chờ ảnh" : null;
        }

        internal void AnimatedArt()
        {
            artFilter = ArtFilter.Animated;
            Filter();
        }

        void ArtFilters(Rect row)
        {
            string pending = "Chờ ảnh  " + pendingCount, expanded = "Mở rộng  " + expandedCount,
                animated = "Tranh động  " + animatedCount, verified = "Đã khớp  " + verifiedCount;
            var (cells, size) = Spread(row, 16, pending, expanded, animated, verified);
            ArtOption(cells[0], ArtFilter.Pending, pending, pendingCount, size);
            ArtOption(cells[1], ArtFilter.Expanded, expanded, expandedCount, size);
            ArtOption(cells[2], ArtFilter.Animated, animated, animatedCount, size);
            ArtOption(cells[3], ArtFilter.Verified, verified, verifiedCount, size);
        }

        void ArtOption(Rect r, ArtFilter option, string title, int count, int size)
        {
            bool active = artFilter == option;
            if (!(active ? Tab(r, title, true, size) : Button(r, title, null, count > 0, size))) return;
            artFilter = active ? ArtFilter.All : option;
            Filter();
        }

        void FrameButton(Rect r, Action<int> openFraming)
        {
            if (!Button(r, "Căn ảnh", null, openFraming != null, 16)) return;
            openFraming(selected);
        }

        // The framing dialog may finish after this Draw call. Keep counts and active filters current.
        void RefreshFraming()
        {
            if (countedRevision == prints.ArtRevision) return;
            CountArt();
            Filter(true);
        }

        void Preview(Action<int> openFraming)
        {
            float w = isEditor ? 336 : 432;
            Rect panel = R(48, 128, w, 720);
            Box(panel, Slab, 4);
            NavigationBar(R(64, 136, w - 32, 40));
            if (selected < 0)
            {
                float emptyWidth = isEditor ? 280 : 336;
                var empty = R(panel.center.x - emptyWidth / 2, 184, emptyWidth, emptyWidth * Ratio);
                Print(empty, -1);
                Mid(R(64, empty.yMax + 16, w - 32, 40), "Chọn một lá để xem", 17, Pale);
                return;
            }
            float width = isEditor ? 152 : 184;
            Rect image = R(64, 184, width, width * Ratio);
            Entry c = db.cards[selected];
            if (Hot(image)) Box(Inset(image, -3), Tone(c), 19);
            Print(image, selected);
            gridProbe?.Invoke("print");
            if (Hit(image, "Phóng to " + c.original.code)) { flipped = false; modal = Window.Inspect; }
            PreviewDetails(image, panel, c);
            float inner = w - 32;
            // One row of three in the editor. The library adds the example and has two rows of two.
            Rect Action(int n) => isEditor ? R(64 + (n - 1) * 104, 704, 96, 40) : R(64 + n % 2 * 204, 744 + n / 2 * 48, 196, 40);
            bool direct = examples != null && examples.Has(selected) && showExample != null;
            if (!isEditor && Button(Action(0), "Xem trên sân", direct ? Mint : (Color?)null, direct, 16))
            {
                flipped = false;
                modal = Window.Inspect;
                showExample(selected);
                return;
            }
            if (Button(Action(1), "Phóng to", null, true, 16)) { flipped = false; modal = Window.Inspect; }
            FrameButton(Action(2), openFraming);
            PinButton(Action(3));
            if (isEditor && selected >= 0)
            {
                float half = (inner - 8) / 2;
                bool room = CanAdd(selected, false);
                // One line says how many copies are in, or why another one does not fit.
                string message = room || counts[selected] == 0 && db.cards[selected].original.held ?
                    (db.cards[selected].extra ? "Bộ phụ" : "Bộ chính") + "   ·   Đã có " + counts[selected] + " bản" :
                    counts[selected] >= db.cards[selected].original.limit ? "Đủ số bản cho phép" : "Bộ đầy. Dùng nút Đổi bên phải";
                Text(R(64, 746, inner, 36), message, 16, room ? Pale : Sun, Face.Bold, TextAnchor.MiddleCenter, true, 11);
                if (Button(R(64, 784, half, 48), "− Bớt", null, counts[selected] > 0)) Edit(selected, -1);
                if (Button(R(72 + half, 784, half, 48), "+ Thêm", Mint, room)) Edit(-1, selected);
            }
        }

        void PinButton(Rect r)
        {
            bool pinned = pins.Contains(selected);
            if (Button(r, pinned ? "Bỏ ghim" : "Ghim lá", null, !readOnly, 16)) TogglePin();
        }

        void Gallery()
        {
            float x = isEditor ? 408 : 504;
            float width = isEditor ? 656 : 1048;
            float end = x + width;
            // The narrow editor keeps the picture filters in the filter dialog.
            float field = isEditor ? 256 : 264;
            string q = InputField(R(x, 128, field, 48), query, SearchField, "Tên, mã, hiệu ứng", 70);
            if (q != query) { query = q; Filter(); }
            if (!isEditor) ArtFilters(R(x + field + 16, 128, 544, 48));
            gridProbe?.Invoke("filters");
            if (Button(isEditor ? R(end - 392, 128, 136, 48) : R(end - 136, 184, 136, 40), OrderLabel(order, type), null, true, 16))
            {
                order = (order + 1) % Orders.Length;
                Filter();
            }
            if (Button(isEditor ? R(end - 248, 128, 104, 48) : R(end - 208, 128, 88, 48), FilterCount == 0 ? "Bộ lọc" : "Lọc (" + FilterCount + ")",
                FilterCount > 0 ? Sky : (Color?)null, true, 16)) modal = Window.Filter;
            if (Tab(isEditor ? R(end - 136, 128, 136, 48) : R(end - 112, 128, 112, 48), "Đã ghim " + pins.Count, pinsOnly))
            {
                pinsOnly = !pinsOnly;
                Filter();
            }
            var (kinds, letters) = Spread(R(x, 184, width - (isEditor ? 0 : 152), 40), 16, Tabs);
            for (int i = 0; i < Tabs.Length; i++)
                if (Tab(kinds[i], Tabs[i], i == tab, letters)) { tab = i; Filter(); }

            gridProbe?.Invoke("tabs");
            float cell = (width + 8) / Columns;
            var area = R(x, 240, width, 552);
            int pages = Math.Max(1, (results.Count + Capacity - 1) / Capacity);
            SetPage(Scroll(area, page, pages));
            if (results.Count == 0)
            {
                Border(area, Night, Rail, 13);
                Picture(R(area.center.x - 38, 400, 76, 76), Tile("mark"));
                Mid(R(x, 481, width, 44), pinsOnly && pins.Count == 0 ? "Chưa ghim lá nào" : "Không tìm thấy lá phù hợp", 23, Ivory);
                string hint = pinsOnly && pins.Count == 0 ? "Bỏ lọc Đã ghim rồi nhấn chuột phải vào lá yêu thích." :
                    "Thử tên ngắn hơn, mã lá hoặc bỏ bớt bộ lọc.";
                Mid(R(x, 533, width, 36), hint, 16, Pale, Face.Plain, 12);
            }
            for (int k = 0; k < Capacity && page * Capacity + k < results.Count; k++)
            {
                int id = results[page * Capacity + k];
                Rect r = R(x + k % Columns * cell, 240 + k / Columns * 187, cell - 8, 179);
                TileCard(r, id, k == 0);
                if (k == 0) gridProbe?.Invoke("tile1");
            }
            gridProbe?.Invoke("tiles");
            PrepareNextGrid((int)(cell - 8) - 13);
            float center = area.center.x;
            int lo = results.Count == 0 ? 0 : page * Capacity + 1;
            int hi = Math.Min((page + 1) * Capacity, results.Count);
            Text(R(x, 808, width / 2 - 120, 40), lo + "–" + hi + "  /  " + results.Count + " lá", 16, Pale, Face.Bold);
            SetPage(Page(R(center - 104, 808, 208, 40), page, pages));
            bool active = tab != 0 || FilterCount > 0 || pinsOnly || query.Length != 0;
            if (Button(R(end - 152, 808, 152, 40), "Xóa bộ lọc", null, active, 15)) { ResetFilters(); Filter(); }
        }

        int lastGrid = -1, lastPaint = -1, direction = 1, settled, nextThumb;
        bool prepareFirst;
        int firstOnGrid = -1, nextGridStart = -1;

        // Use the reader's pause to prepare just one adjacent page in the
        // current direction. Never do speculative work on a fast scroll, a
        // hidden gallery, or for private images. A miss still paints normally.
        void PrepareNextGrid(int width)
        {
            if (Event.current.type != EventType.Repaint || isEditor || G.Block ||
                modal != Window.None || results.Count == 0 || TileArt * G.Scale > 224) return;
            int frame = Time.frameCount;
            if (lastPaint == frame) return;
            int first = page * Capacity;
            if (first >= results.Count) return;
            if (lastGrid != page) direction = lastGrid <= page ? 1 : -1;
            int start = first + direction * Capacity;
            if (start >= results.Count || start < 0) start = first - direction * Capacity;
            if (start < 0 || start >= results.Count) return;
            if (lastPaint != frame - 1 || lastGrid != page || firstOnGrid != results[first] ||
                nextGridStart != results[start])
            {
                settled = frame;
                prepareFirst = true;
                nextThumb = start;
                lastGrid = page;
                firstOnGrid = results[first];
                nextGridStart = results[start];
            }
            lastPaint = frame;
            if (frame - settled < 2) return;
            PrepareSearch(DuelLanguage.Native ? 24 : 12);
            int end = Math.Min(results.Count, start + Capacity);
            if (prepareFirst && !prints.Preparing)
            {
                // Only the selected card needs a full print in the side panel.
                prepareFirst = false;
                prints.PrepareFace(results[start]);
            }
            if (prints.PreviewUploaded) return;
            for (int i = 0; i < 4 && nextThumb < end; i++)
            {
                int id = results[nextThumb++];
                prints.TryThumbnail(id, TileArt * G.Scale, out _, true);
                TileName(db.Shown(id), width, out _);
            }
        }

        const float TileArt = 136;
        // One line when the name fits, else two smaller ones.
        string TileName(string name, int width, out bool two)
        {
            string line = Caption(name, 14, width);
            two = line.EndsWith("…", StringComparison.Ordinal);
            return two ? Caption(name, 13, width * 2 - 32) : line;
        }
        void TileCard(Rect r, int id, bool first)
        {
            bool active = id == selected;
            bool hover = Hot(r);
            Entry c = db.cards[id];
            Border(r, active ? Band : hover ? Card : Slab,
                active ? Mint : hover ? Sky : Rail, 6, 2);
            var art = R(r.center.x - TileArt / 2, r.y + 4, TileArt, TileArt);
            Artwork(art, id);
            if (first) gridProbe?.Invoke("art");
            Box(R(art.x, art.yMax, art.width, 2), Tone(c));
            string name = TileName(db.Shown(id), (int)r.width - 13, out bool two);
            Text(R(r.x + 6, art.yMax + 3, r.width - 12, 33), name, two ? 13 : 15, Ivory, Face.Bold, TextAnchor.MiddleCenter, two, two ? 11 : 14, true);
            // Copies and the state of the art sit in the corners of the picture. The name has the foot to itself.
            void Tag(string text, Color ink, bool right, bool low)
            {
                float w = Width(text, 12, Face.Bold) + 12;
                var tag = R(right ? art.xMax - w : art.x, low ? art.yMax - 20 : art.y, w, 20);
                Box(tag, Alpha(Ink, .88f), 3);
                Mid(tag, text, 12, ink);
            }
            if (counts[id] != 0) Tag("×" + counts[id], Mint, true, true);
            string status = ArtLabel(id);
            // The stand-in for a missing picture already says that it is missing.
            if (status != null && status != "Chờ ảnh") Tag(status,
                prints.PrivateArt(id) ? Sun : prints.Customized(id) ? Mint : prints.Pending(id) ? Sun : Sky, false, false);
            if (pins.Contains(id))
            {
                Box(R(art.xMax - 20, art.y, 20, 20), Alpha(Ink, .88f), 3);
                Diamond(art.xMax - 10, art.y + 10, 8, Sun);
            }
            if (Hit(r, c.original.code))
            {
                if (active) { flipped = false; modal = Window.Inspect; }
                else Select(id, false);
            }
            if (Hit(r, null, false, 1))
            {
                Select(id, false);
                TogglePin();
            }
        }


        void Editor(Action<Deck> choose)
        {
            Box(R(1088, 128, 464, 720), Slab, 4);
            const float x = 1104, w = 432;
            string value = InputField(R(x, 144, 248, 48), draft.name, NameField, "Tên bộ bài", MaxName);
            if (value != draft.name) { draft.name = value; Changed(); }
            if (Button(R(x + 256, 144, 176, 48), DrawFive, null, issue == null, 16)) DealSample();
            if (Tab(R(x, 200, 212, 40), "Bộ chính   " + draft.main.Length + "/" + MainCapacity, !onExtra)) DeckTab(false);
            if (Tab(R(x + 220, 200, 212, 40), "Bộ phụ   " + draft.extra.Length + "/15", onExtra)) DeckTab(true);
            string summary = onExtra ? "Dung hợp   /   Đồng bộ   /   Xyz   /   Link" :
                monsters + " Quái      " + spells + " Phép      " + traps + " Bẫy";
            Mid(R(x, 240, w, 32), summary, 15, Pale, Face.Bold, 12);

            var grid = R(x, 272, w, 376);
            if (DeckGrid(grid)) return;
            if (Rows.Count == 0)
            {
                var note = R(x + 32, 400, w - 64, 112);
                Border(note, Night, Rail, 6, 2);
                Mid(R(note.x + 16, 416, note.width - 32, 40), onExtra ? "Chưa có lá bộ phụ" : "Bắt đầu bằng lá bạn thích", 22, Ivory);
                Mid(R(note.x + 16, 456, note.width - 32, 40), "Chọn lá trong kho rồi nhấn + Thêm.", 16, Pale, Face.Plain);
            }
            else if (DeckTools(R(x, 656, w, 48), Chosen)) return;
            bool named = !string.IsNullOrWhiteSpace(draft.name);
            bool ready = named && issue == null;
            if (!ready) Mid(R(x, 712, w, 32), named ? issue : "Nhập tên để lưu bộ", 18, Warning, Face.Bold, 12);
            string hint = Rows.Count == 0 ? "Bạn có thể lưu bộ chưa đủ lá để sửa tiếp." :
                selected >= 0 && db.cards[selected].extra != onExtra ?
                "Chọn đúng bộ chính hoặc bộ phụ để đổi lá." : "Bấm lá trong bộ, bấm lá thay trong kho rồi nhấn Đổi.";
            Mid(R(x, 744, w, 24), hint, 15, Pale, Face.Plain, 12);
            if (Button(R(x, 784, 176, 48), ready ? "Lưu bộ" : "Lưu nháp", null, named && !readOnly)) SaveSlot(false);
            if (Button(R(x + 184, 784, 248, 48), "DÙNG BỘ NÀY", Sun, ready, 19, true)) Choose(choose);
        }

        // The deck card the tools under the grid work on. Browsing the library does not change it.
        int Chosen => deckPick >= 0 && counts[deckPick] > 0 && db.cards[deckPick].extra == onExtra ? deckPick : Rows[0];

        // The whole deck at once, every copy its own tile. Empty places show how many are missing.
        bool DeckGrid(Rect area)
        {
            int lines = onExtra ? 3 : 5, slots = onExtra ? 15 : 40;
            int total = Math.Max(slots, onExtra ? draft.extra.Length : draft.main.Length);
            int columns = (total + lines - 1) / lines;
            float w = (area.width - (columns - 1) * 8) / columns, h = (area.height - (lines - 1) * 8) / lines;
            Rect Place(int n) => R(area.x + n % columns * (w + 8), area.y + n / columns * (h + 8), w, h);
            int at = 0;
            foreach (int id in Rows)
                for (int copy = counts[id]; copy > 0; copy--)
                    if (DeckTile(Place(at++), id)) return true;
            for (; at < slots; at++) Border(Place(at), Alpha(Night, .6f), Alpha(Rail, .5f), 4);
            return false;
        }

        bool DeckTile(Rect r, int id)
        {
            Entry c = db.cards[id];
            bool active = id == Chosen, hover = Hot(r);
            Border(r, active ? Band : hover ? Card : Night, active ? Mint : hover ? Ivory : Alpha(Tone(c), .6f), 4, 2);
            // A stand-in picture is too small to read here, so its code takes its place.
            if (prints.Pending(id)) Mid(R(r.x + 2, r.y + 2, r.width - 4, r.width - 4), c.original.code, 13, Pale, Face.Bold, 9);
            else Artwork(R(r.x + 2, r.y + 2, r.width - 4, r.width - 4), id);
            Mid(R(r.x + 2, r.y + r.width - 2, r.width - 4, r.height - r.width), c.kind == "monster" ? c.atk.ToString() : c.kind == "spell" ? "Phép" : "Bẫy",
                onExtra ? 18 : 15, active ? Ivory : Tone(c), Face.Count, 11);
            if (Hit(r, "Xem " + c.original.code))
            {
                if (id == selected && fromDeck) { flipped = false; modal = Window.Inspect; }
                else Select(id, true);
            }
            if (!Hit(r, null, false, 1)) return false;
            Edit(id, -1);
            return true;
        }

        bool DeckTools(Rect r, int id)
        {
            Entry c = db.cards[id];
            Text(R(r.x, r.y, 208, 24), Caption(db.Shown(id), 16, 206), 16, Ivory, Face.Bold, verbatim: true);
            Text(R(r.x, r.y + 24, 104, 24), c.original.code, 14, Tone(c), Face.Bold);
            Right(R(r.x + 104, r.y + 24, 104, 24), "×" + counts[id] + " / " + c.original.limit, 14, Pale);
            if (Button(R(r.xMax - 208, r.y, 48, 48), "−", null, true, 21)) { Edit(id, -1); return true; }
            if (Button(R(r.xMax - 152, r.y, 48, 48), "+", null, CanAdd(id, false), 21)) { Edit(-1, id); return true; }
            bool exchange = id != selected && CanAdd(selected, true) && db.cards[selected].extra == onExtra;
            if (!Button(R(r.xMax - 96, r.y, 96, 48), "Đổi", exchange ? Sky : (Color?)null, exchange, 16)) return false;
            Edit(id, selected);
            return true;
        }

        void DeckTab(bool aux)
        {
            if (onExtra == aux) return;
            onExtra = aux;
            if (fromDeck)
            {
                if (Rows.Count > 0) Select(Rows[0], true);
                else Select(results.Count > 0 ? results[page * Capacity] : -1, false);
            }
        }

        // A dialog here opens like every other dialog of the game.
        static void Framed(Rect panel) => Box(panel, Slab, 4);
        // The close button ends where the content ends.
        void CloseButton(Rect panel, float right, float down = 13)
        {
            var close = R(right - 48, panel.y + down, 48, 48);
            Keycap(close, Hot(close));
            Mid(close, "×", 34, Ivory, Face.Bold);
            if (Hit(close, "Đóng") || !panel.Contains(Mouse) && Hit(R(0, 0, 1600, 900), bars: true)) Escape();
        }

        void Inspect(Action<int> openFraming)
        {
            if (selected < 0) { modal = Window.None; return; }
            var panel = R(172, 38, 1256, 810);
            Box(panel, Slab, 4);
            if (!sourceVisible) NavigationBar(R(742, 96, 556, 40));
            else Text(R(742, 96, 556, 40), "GỐC MEME", 26, Ivory, Face.Smash);
            // Browsing another printed fragment must not switch the actual
            // selection or edit target outside the current filter.
            int displayed = sourceVisible ? sourceSelection : selected;
            var c = db.cards[displayed];
            var face = R(221, 65, 436, 436 * Ratio);
            if (sourceVisible || flipped)
            {
                Print(face, flipped ? -1 : displayed, sourceVisible);
                if (Hit(face, "Lật lá")) flipped = !flipped;
            }
            else if (prints.InspectFace(face,displayed,true)) flipped = true;
            bool customized = prints.Customized(displayed);
            bool pending = prints.Pending(displayed);
            string state = sourceVisible ? "Bản đi kèm" : prints.NeedsRepair(displayed) ? "Cần lưu lại" : customized ? (prints.IsPrivate(displayed) ? "Ảnh riêng" : "Đã căn") : pending ? "Chờ ảnh từ bạn" :
                prints.Expanded(displayed) ? "Ảnh đã mở rộng" : "Ảnh gốc";
            Text(R(221, 772, 163, 26), state + "  ·  " + c.original.code, 16,
                customized ? Mint : pending ? Sun : Sky, Face.Bold, TextAnchor.MiddleLeft, false, 12);
            Text(R(221, 797, 163, 41), sourceVisible || flipped ? Caption(db.Shown(displayed), 14, 161) : "Kéo nghiêng · Bấm lật", 14, Ivory, Face.Bold, TextAnchor.MiddleLeft, true, 11);
            if (!sourceVisible && Button(R(392, 776, 128, 48), "Gốc meme", null, true, 16))
            {
                ShowSource(true);
                return;
            }
            if (!sourceVisible) FrameButton(R(528, 776, 129, 48), openFraming);
            else
            {
                Box(R(707, 85, 2, 739), Rail);
                var evidence = db.Evidence(displayed);
                if (openSeal != null && evidence.SealPiece &&
                    Button(R(392, 776, 265, 48), "Xem năm lá và clip X1", Sun, true, 17, true))
                {
                    openSeal();
                    return;
                }
                int piece = evidence.Draw(742, 144, 619, 597, db, prints, displayed);
                if (piece != displayed)
                {
                    sourceSelection = piece;
                    flipped = false;
                    return;
                }
                if (Button(R(742, 776, 620, 48), "Về chi tiết lá", null, true, 17)) ShowSource(false);
                CloseButton(panel, 1362, 54);
                return;
            }
            Color accent = Tone(c);
            // Click the print to turn it over.
            Box(R(707, 85, 2, 739), Rail);
            Text(R(742, 140, 619, 104), c.Name, 36, Ivory, Face.Smash, TextAnchor.MiddleLeft, true, 22);
            // A short effect is set larger, and the room it still leaves goes between the groups.
            float frame = enlargedRules.Fit(displayed, c, CurrentReaderScale), air = Mathf.Min(24, (340 - frame) / 4);
            Text(R(742, 248 + air, 193, 38), Clans.Line(c, TypeLabel(c)), 20, accent, Face.Bold, TextAnchor.MiddleLeft, false, 13, true);
            // These shortcuts jump from a card directly to compatible themes or similar roles.
            if (Trait(R(943, 247 + air, 202, 39), "Chủ đề", c.theme, themes, true)) return;
            if (Trait(R(1157, 247 + air, 205, 39), "Vai trò", c.role, roles, false)) return;
            Text(R(742, 290 + air, 620, 36), CardStats(c), 19, Pale, Face.Bold, TextAnchor.MiddleLeft, false, 14);
            Text(R(742, 326 + air, 620, 32), c.GroupNames, 17, Mint, Face.Bold, TextAnchor.MiddleLeft, false, 12);
            float top = 364 + 2 * air;
            Border(R(742, top, 620, frame + 16), Night, Rail, 6, 2);
            enlargedRules.Draw(displayed, c, CurrentReaderScale, 2 * air);
            Text(R(742, top + frame + 24 + air, 620, 36), (c.extra ? "Bộ phụ" : "Bộ chính") + "     /     Đang có " + counts[selected] +
                " trên " + c.original.limit + " bản cho phép", 16, Pale, Face.Bold);
            bool playable = examples != null && examples.Has(selected) && showExample != null;
            string leave = isEditor ? "Tiếp tục sửa" : "Về kho bài";
            var (keys, letters) = playable ? Spread(R(742, 776, 620, 48), 16, "Xem trên sân", "Lá phối hợp", "Ghim lá", leave) :
                Spread(R(742, 776, 620, 48), 16, "Lá phối hợp", "Ghim lá", leave);
            int at = keys.Length - 3;
            if (playable && Button(keys[0], "Xem trên sân", Sun, true, letters))
            {
                showExample(selected);
                return;
            }
            if (Button(keys[at], "Lá phối hợp", null, true, letters))
            {
                ResetFilters();
                affinity = selected;
                Escape();
                Filter();
                return;
            }
            PinButton(keys[at + 1]);
            if (Button(keys[at + 2], leave, null, true, letters)) Escape();
            CloseButton(panel, 1362, 54);
        }

        bool Trait(Rect r, string label, string value, string[] options, bool byTheme)
        {
            bool hover = Hot(r);
            Border(r, hover ? Rail : Night, hover ? Mint : Rail, 8);
            Text(R(r.x + 12, r.y, r.width - 36, r.height), label + " · " + value, 15, hover ? Mint : Pale, Face.Bold, TextAnchor.MiddleCenter, true, 11);
            Chevron(new Vector2(r.xMax - 15, r.center.y), 1, hover ? Mint : Pale, 5);
            if (!Hit(r, "Lọc " + label + " " + value)) return false;
            int current = selected;
            int option = Array.IndexOf(options, value);
            ResetFilters();
            if (byTheme) theme = option; else role = option;
            Filter();
            Select(current, false);
            Escape();
            return true;
        }

        void Filters()
        {
            Rect panel = R(48, 80, 1504, 744);
            Framed(panel);
            Text(R(88, 84, 160, 64), "BỘ LỌC", 26, Ivory, Face.Bold);
            ArtFilters(R(264, 96, 736, 40));
            Right(R(1008, 96, 440, 40), "Chọn một mục ở mỗi nhóm", 16, Pale, Face.Plain);
            float y = OptionsGrid(156, "Chủ đề", themes, ref theme);
            y = OptionsGrid(y, "Vai trò trong bộ", roles, ref role);
            OptionsGrid(y, "Loại lá", Types, ref type);
            if (Button(R(88, 752, 200, 48), "Bỏ tất cả"))
            {
                ResetFilters();
                Filter();
            }
            Mid(R(304, 752, 896, 48), results.Count == 0 ? "Thử bỏ bớt điều kiện đang chọn" :
                "Kết hợp với ô tìm kiếm và thẻ đang mở", 16, Pale, Face.Plain, 12);
            if (Button(R(1216, 752, 296, 48), "Xem " + results.Count + " lá", Mint, true, 18, true)) Escape();
            CloseButton(panel, 1512);
        }

        float OptionsGrid(float y, string heading, string[] labels, ref int chosen)
        {
            Text(R(88, y, 1424, 32), heading, 20, Ivory, Face.Bold);
            y += 36;
            const int cols = 8;
            const float pitch = 1432f / cols;
            for (int i = 0; i < labels.Length; i++)
            {
                Rect cell = R(88 + i % cols * pitch, y + i / cols * 48, pitch - 8, 40);
                if (Tab(cell, labels[i], chosen == i))
                {
                    chosen = chosen == i ? 0 : i;
                    Filter();
                }
            }
            return y + ((labels.Length + cols - 1) / cols) * 48 + 16;
        }


        void Shelf()
        {
            Rect panel = R(144, 72, 1312, 752);
            Framed(panel);
            Text(R(184, 76, 432, 64), "TỦ BỘ BÀI", 26, Ivory, Face.Bold);
            Right(R(656, 88, 696, 40), "Mở bộ để sửa hoặc chọn vào trận", 17, Pale, Face.Plain);
            if (Tab(R(184, 160, 248, 48), "Bộ mẫu   " + db.decks.Length, shelf == DeckShelf.Stock))
            {
                shelf = DeckShelf.Stock;
                shelfPage = 0;
            }
            if (Tab(R(440, 160, 248, 48), "Đã lưu   " + slots.Count, shelf == DeckShelf.Saved))
            {
                shelf = DeckShelf.Saved;
                shelfPage = 0;
            }
            if (allowReviewed && Tab(R(696, 160, 304, 48), db.curated.Length + " bộ đủ ảnh", shelf == DeckShelf.Reviewed))
            {
                shelf = DeckShelf.Reviewed;
                shelfPage = 0;
            }
            if (Button(R(1160, 160, 256, 48), "+   Tạo bộ trống", Sun))
            {
                RequestDeck(new Deck { id = NewId(), name = "Bộ của tôi", main = Array.Empty<string>(), extra = Array.Empty<string>() });
                return;
            }
            int total = shelf == DeckShelf.Saved ? slots.Count : shelf == DeckShelf.Reviewed ? db.curated.Length : db.decks.Length;
            if (shelf == DeckShelf.Reviewed && total > 0 && total <= 4)
            {
                // With room for all four lists, show how each one plays before
                // the player commits to leaving the editor or replacing a draft.
                for (int i = 0; i < total; i++)
                    if (ReviewedCard(R(184 + i % 2 * 624, 232 + i / 2 * 284, 608, 268), db.curated[i])) return;
                CloseButton(panel, 1416);
                return;
            }
            int pages = Math.Max(1, (total + ShelfSize - 1) / ShelfSize);
            var list = R(184, 232, 1232, 488);
            shelfPage = Scroll(list, shelfPage, pages);
            if (total == 0)
            {
                Border(list, Night, Rail, 10);
                Mid(R(184, 408, 1232, 64), "Chưa lưu bộ nào", 27, Ivory);
                Mid(R(184, 480, 1232, 48), "Chọn bộ mẫu hoặc tạo bộ trống rồi lưu bản riêng vào đây.", 19, Pale, Face.Plain);
            }
            for (int k = 0; k < ShelfSize && shelfPage * ShelfSize + k < total; k++)
            {
                int i = shelfPage * ShelfSize + k;
                Deck deck = shelf == DeckShelf.Saved ? slots[i] : shelf == DeckShelf.Reviewed ? db.curated[i].deck : db.decks[i];
                if (ShelfCard(R(184 + k % 3 * 416, 232 + k / 3 * 168, 400, 152), deck)) return;
            }
            shelfPage = Page(R(688, 744, 224, 48), shelfPage, pages);
            CloseButton(panel, 1416);
        }

        internal static Rect ReviewedPlan(Rect r) => R(r.x + 196, r.y + 106, r.width - 216, r.height - 118);

        bool ReviewedCard(Rect r, Curated item)
        {
            var deck = item.deck;
            bool active = draft.id == deck.id, hover = Hot(r);
            Border(r, hover ? Card : Night, active ? Mint : hover ? Sky : Rail, 12, active ? 2 : 1);
            float x = r.x + 20, left = r.x + 196;
            Artwork(R(x, r.y + 20, 156, 156), db.Id(item.face));
            var action = R(x, r.y + 192, 156, 52);
            Box(action, active ? Mint : hover ? Sky : Card, 7);
            var ink = active || hover ? Ink : Mint;
            Text(R(x + 13, action.y, 116, 52), active ? "Đang mở" : "Mở bộ", 17, ink, Face.Bold, TextAnchor.MiddleLeft, false, 12);
            Chevron(new Vector2(action.xMax - 16, action.center.y), 1, ink, 5);
            var plan = ReviewedPlan(r);
            Text(R(left, r.y + 13, plan.width, 44), DuelLanguage.DeckName(deck.name), 26, Ivory, Face.Bold, TextAnchor.MiddleLeft, false, 16, true);
            Text(R(left, r.y + 56, plan.width, 34), item.plan.theme + "    /    " + deck.main.Length + " chính    /    " + deck.extra.Length + " phụ",
                17, Pale, Face.Bold, TextAnchor.MiddleLeft, false, 12);
            Box(R(left, r.y + 94, plan.width, 1), Rail);
            Para(plan, item.plan.plan, 18, Ivory, Face.Plain, 14);
            if (!Hit(r, "Mở bộ " + deck.name)) return false;
            RequestDeck(deck);
            return true;
        }

        (int cover, int pending) ShelfArt(Deck deck)
        {
            if (shelfArt.TryGetValue(deck, out var cached)) return cached;
            int first = -1, cover = -1, pending = 0;
            void Count(string[] cards)
            {
                foreach (string key in cards)
                {
                    int id = db.Id(key);
                    if (id < 0) continue;
                    if (first < 0) first = id;
                    // Count copies in both zones, just like the deck totals.
                    if (prints.Pending(id)) pending++;
                    else if (cover < 0) cover = id;
                }
            }
            Count(deck.main);
            Count(deck.extra);
            return shelfArt[deck] = (cover < 0 ? first : cover, pending);
        }

        bool ShelfCard(Rect r, Deck deck)
        {
            bool onShelf = shelf == DeckShelf.Saved;
            var (id, pending) = ShelfArt(deck);
            bool active = draft.id == deck.id;
            bool hover = Hot(r);
            string reason = onShelf ? ShelfIssue(deck) : null;
            string count = deck.main.Length + " chính   /   " + deck.extra.Length + " phụ";
            Border(r, hover ? Card : Night, active ? Mint : hover ? Sky : reason != null ? Sun : Rail, 12, active ? 2 : 1);
            var art = reason == null ? R(r.x + 15, r.y + 16, 117, 117) : R(r.x + 13, r.y + 10, 66, 66);
            if (id >= 0) Artwork(art, id);
            else Picture(Inset(art, 12), Tile("mark"));
            if (reason == null)
            {
                float left = r.x + 149;
                Text(R(left, r.y + 12, 231, pending > 0 ? 42 : 55), DuelLanguage.DeckName(deck.name), 19, Ivory, Face.Bold, TextAnchor.UpperLeft, true, 12, true);
                Text(R(left, r.y + (pending > 0 ? 54 : 70), 233, 24), count, 15, Pale, Face.Plain, TextAnchor.MiddleLeft, false, 11);
                if (pending > 0)
                    Text(R(left, r.y + 78, 233, 24), "Chờ ảnh  " + pending, 15, Sun, Face.Bold);
                Text(R(left, r.y + 103, 134, 32), active ? "Đang mở" : "Mở bộ", 16, Mint, Face.Bold);
            }
            else
            {
                Text(R(r.x + 92, r.y + 6, 294, 42), DuelLanguage.DeckName(deck.name), 17, Ivory, Face.Bold, TextAnchor.MiddleLeft, true, 12, true);
                Text(R(r.x + 92, r.y + 49, 105, 25), deck.main.Length < 40 ? "Bản nháp" : "Cần sửa",
                    15, Sun, Face.Bold, TextAnchor.MiddleLeft, false, 11);
                Right(R(r.x + 201, r.y + 49, 184, 25), count, 14, Pale, Face.Plain, 11);
                Box(R(r.x + 14, r.y + 81, r.width - 28, 1), Rail);
                Text(R(r.x + 14, r.y + 85, 295, 58), reason, 15, Warning, Face.Plain, TextAnchor.MiddleLeft, true, 11);
            }
            if (onShelf && Button(R(r.xMax - 88, r.y + 96, 72, 40), "Xóa", null, !readOnly, 14))
            {
                DeleteSlot(deck);
                return true;
            }
            if (!onShelf) Chevron(new Vector2(r.xMax - 30, r.y + 120), 1, Pale);
            if (!Hit(r, "Mở bộ " + deck.name)) return false;
            RequestDeck(deck);
            return true;
        }

        void Confirm()
        {
            Rect panel = R(448, 296, 704, 312);
            Framed(panel);
            Text(R(488, 300, 616, 64), confirmTitle, 26, Ivory, Face.Bold);
            Para(R(488, 392, 624, 104), confirmBody, 19, Pale, Face.Plain, 14);
            if (Button(R(488, 520, 264, 48), "Hủy", Mint)) { Escape(); return; }
            if (Button(R(768, 520, 344, 48), confirmButton))
            {
                var action = confirmed;
                Escape();
                action?.Invoke();
            }
        }
    }
}
