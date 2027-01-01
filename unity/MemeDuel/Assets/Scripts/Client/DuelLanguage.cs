using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace MemeDuel
{
    // Translation is the last step before measuring or drawing a label. ID,
    // move, replay, network and QA data never depend on the screen language.
    internal static class DuelLanguage
    {
        public static readonly string[] Codes={"vi","en","ja","ko","zh-Hans","zh-Hant","es-419","pt-BR","fr","de","it"};
        public static readonly string[] Names={"Tiếng Việt","English","日本語","한국어","简体中文","繁體中文",
            "Español (Latinoamérica)","Português (Brasil)","Français","Deutsch","Italiano"};
        public static int Current {get;private set;}
        public static string Code=>Codes[Current];
        public static bool Native=>Current==0;

#pragma warning disable CS0649
        [Serializable] sealed class DictionaryFile { public string code; public Pair[] lines,words,names; public Pattern[] formats; }
        [Serializable] sealed class Pair { public string source,value; }
        // The Rust feed stays Vietnamese in every locale. Parse only complete,
        // known formats. Values such as deck names, card names and table hashes
        // must pass through whole, even if they include spaces or braces.
        [Serializable] sealed class Pattern
        {
            public string[] chunks,kinds;
            public string value;

            static bool Digits(string text,int start,int end)
            {
                for(int i=start;i<end;i++){
                    char ch=text[i];
                    if(ch>='0'&&ch<='9')continue;
                    if(ch!='.'||i==start||(end-i)%4!=0)return false;
                }
                return true;
            }

            public string Match(string text,int depth)
            {
                int count=kinds.Length;
                string first=chunks[0],last=chunks[count];
                if(text.Length<first.Length+last.Length+count||
                    !text.StartsWith(first,StringComparison.Ordinal)||!text.EndsWith(last,StringComparison.Ordinal))return null;
                int pos=first.Length;
                object[] args=null;
                for(int i=0;i<count;i++){
                    string next=chunks[i+1];
                    // Only the raw first field can include the separator itself
                    // (e.g. a player-provided name containing a bullet).
                    int end=i+1==count?text.Length-last.Length:
                        kinds[i] is "raw" or "name"?text.LastIndexOf(next,StringComparison.Ordinal):text.IndexOf(next,pos,StringComparison.Ordinal);
                    if(end<=pos||end>text.Length-last.Length)return null;
                    if(kinds[i]=="num"&&!Digits(text,pos,end))return null;
                    string item=text.Substring(pos,end-pos);
                    switch(kinds[i]){
                        case "num":
                            if(item.IndexOf('.')>=0&&Current!=7&&Current!=9&&Current!=10)
                                item=item.Replace('.',Current==8?' ':',');
                            break;
                        case "coin":
                            // A second sentence can also start with "Rút". Only a
                            // coin result is a valid prefix of a coin summary.
                            if(item!="Mặt ngửa"&&item!="Mặt sấp")return null;
                            goto case "label";
                        case "zone":
                            if(item.StartsWith("ô quái ",StringComparison.Ordinal)||item.StartsWith("ô chung ",StringComparison.Ordinal))
                                item="Ô"+item.Substring(1);
                            goto case "label";
                        case "label":
                            item=Translate(item,depth+1);
                            break;
                        case "deck":
                            item=DeckName(item);
                            break;
                        // The player's own words, even where a card has the same name.
                        case "name":
                            break;
                        case "raw":
                            item=Present(item);
                            break;
                    }
                    if(args==null)args=new object[count];
                    args[i]=item;
                    pos=end+next.Length;
                }
                return string.Format(System.Globalization.CultureInfo.InvariantCulture,value,args);
            }
        }
#pragma warning restore CS0649

        static Pattern[] formats=Array.Empty<Pattern>();
        static readonly Dictionary<string,string> labels=new Dictionary<string,string>(StringComparer.Ordinal);
        static readonly Dictionary<string,string> composed=new Dictionary<string,string>(StringComparer.Ordinal);
        static readonly Dictionary<char,List<Pair>> phrases=new Dictionary<char,List<Pair>>();
        static readonly HashSet<string> fixedNames=new HashSet<string>(StringComparer.Ordinal);
        // The core reports a renamed card by the name it had before.
        static readonly Dictionary<string,string> former=new Dictionary<string,string>(StringComparer.Ordinal);
        // What each card is called in the language on screen, by its Vietnamese name. A language can lack one.
        static readonly Dictionary<string,string> named=new Dictionary<string,string>(StringComparer.Ordinal);
        static readonly HashSet<string> translations=new HashSet<string>(StringComparer.Ordinal);
        static readonly HashSet<string> stockDecks=new HashSet<string>(StringComparer.Ordinal);
        static readonly HashSet<string> kept=new HashSet<string>(StringComparer.Ordinal);
        // The phrases of card texts, and the cards that use them. See CardWords.
        static readonly Dictionary<string,string> phrasebook=new Dictionary<string,string>(StringComparer.Ordinal);
        static Entry[] printed=Array.Empty<Entry>();
        public static int LabelCount=>labels.Count;
        internal static int ComposedCount=>composed.Count;

        public static void Register(Library library)
        {
            fixedNames.Clear();former.Clear();printed=library.cards;
            foreach(var card in library.cards){
                fixedNames.Add(card.Name);
                if(card.former!=null)former[card.former]=card.Name;
            }
            foreach(var code in Names)fixedNames.Add(code);
            stockDecks.Clear();
            foreach(string name in new[]{"Bạn","Máy tập","Bộ của tôi"})stockDecks.Add(name);
            for(int i=0;i<library.PlayCount;i++)stockDecks.Add(library.PlayDeck(i).name);
        }

        public static bool Select(string code)
        {
            int index=Array.IndexOf(Codes,code);
            if(index<0)index=0;
            if(index==Current)return index!=0||code=="vi";
            DictionaryFile input=null;
            if(index!=0){
                var file=Resources.Load<TextAsset>("GameArt/lang-"+Codes[index]);
                if(file==null)return false;
                try{input=JsonUtility.FromJson<DictionaryFile>(file.text);}
                catch(ArgumentException){return false;}
                finally{Resources.UnloadAsset(file);}
                if(input==null||input.code!=code||input.lines==null||input.lines.Length==0||input.words==null)return false;
            }
            labels.Clear();composed.Clear();phrases.Clear();translations.Clear();phrasebook.Clear();named.Clear();
            formats=input?.formats??Array.Empty<Pattern>();
            Current=index;
            if(index==0)return true;
            // Up to 1.7 s on one core, and the game stands still meanwhile.
            SummonNames.Apply(index,"x","x");
            System.Threading.Tasks.Parallel.ForEach(input.lines,p=>p.value=SummonNames.Apply(index,p.source,p.value));
            foreach(var f in formats)f.value=SummonNames.Apply(index,string.Concat(f.chunks),f.value);
            // Whole messages take precedence. Also keep variants for all-caps
            // headings and labels that surround a number, card name or shortcut.
            foreach(var p in input.lines){
                Add(p.source,p.value);
                string a=p.source.Trim(),b=p.value.Trim();
                if(a.Length>0&&a!=p.source)Add(a,b);
            }
            foreach(var p in input.lines){
                string a=p.source.Trim(),b=p.value.Trim();
                if(a.Length>0&&a.Length<80)Add(a.ToUpperInvariant(),b.ToUpperInvariant());
            }
            // The file goes by card code: the names are free to change in either language.
            var byCode=new Dictionary<string,string>(StringComparer.Ordinal);
            foreach(var p in input.names??Array.Empty<Pair>())byCode[p.source]=p.value;
            foreach(var card in printed)if(byCode.TryGetValue(card.original.code,out string called)){named[card.Name]=called;translations.Add(called);}
            // Typed straight into the code, so no language file has them.
            foreach(string stat in new[]{"ATK","DEF","LP"})Add(stat,SummonNames.Apply(index,stat,stat));
            string link=Exact("Link"),prefix=index==1?"":"x";
            for(int n=1;n<=8;n++){
                Add("Link "+n,link+" "+prefix+n);
                foreach(string gap in new[]{" ","   "})Add("LINK"+gap+n,link.ToUpperInvariant()+gap+prefix+n);
            }
            // The message that quotes a deck name, which can hold any word.
            // A quoted limit must match before the old unquoted pattern:
            // only the title inside the outer quotes goes to Present.
            var translationsFromFile=formats;
            int at=0;
            formats=new Pattern[translationsFromFile.Length+(index==1?8:1)];
            formats[at++]=new Pattern{chunks=new[]{"Đã chọn bộ ","."},kinds=new[]{"deck"},value=Exact("Đã chọn bộ")+" {0}."};
            // Saved decks can fail legal_deck even if the current editor
            // prevents making that change. A quoted name may contain quotes.
            if(index==1){
                formats[at++]=new Pattern{chunks=new[]{"Main Deck có "," lá, phải từ 40 tới 60."},kinds=new[]{"num"},
                    value=Exact("Bộ chính")+": {0} (40–60 required)."};
                formats[at++]=new Pattern{chunks=new[]{"Extra Deck có "," lá, tối đa 15."},kinds=new[]{"num"},
                    value=Exact("Bộ phụ")+": {0} (maximum 15)."};
                formats[at++]=new Pattern{chunks=new[]{"Bộ bài có "," lá \"","\", tối đa 3."},kinds=new[]{"num","raw"},
                    value=Exact("Bộ bài")+": {0} copies of “{1}”. Maximum: 3."};
                Add("Bộ bài có lá không tồn tại.","This deck contains an unknown card.");
                formats[at++]=new Pattern{chunks=new[]{"\"","\" chỉ dùng tối đa "," bản."},kinds=new[]{"raw","num"},
                    value="“{0}” • Maximum of {1} in this deck."};
                formats[at++]=new Pattern{chunks=new[]{"\"","\" không nằm trong Main Deck được."},kinds=new[]{"raw"},
                    value="“{0}” cannot go in the "+Exact("Bộ chính")+"."};
                formats[at++]=new Pattern{chunks=new[]{"\"","\" không nằm trong Extra Deck được."},kinds=new[]{"raw"},
                    value="“{0}” cannot go in the "+Exact("Bộ phụ")+"."};
                formats[at++]=new Pattern{chunks=new[]{"\"","\" chưa dùng được ở luật mới."},kinds=new[]{"raw"},
                    value="“{0}” is unavailable under the current rules."};
            }
            translationsFromFile.CopyTo(formats,at);
            foreach(var p in labels){
                if(p.Key.Length<2||p.Key.Length>200||p.Key==p.Value||fixedNames.Contains(p.Key))continue;
                char first=p.Key[0];
                if(!phrases.TryGetValue(first,out var list))phrases.Add(first,list=new List<Pair>());
                list.Add(new Pair{source=p.Key,value=p.Value});
            }
            // Keep card and language names as single units in mixed labels.
            // Otherwise e.g. the last word in "Mèo Cau Có" becomes "Yes".
            void Name(string name,string shown)
            {
                if(string.IsNullOrWhiteSpace(name)||name.Length<2)return;
                if(!phrases.TryGetValue(name[0],out var list))phrases.Add(name[0],list=new List<Pair>());
                list.Add(new Pair{source=name,value=shown});
            }
            foreach(string name in fixedNames)Name(name,CardName(name));
            foreach(var p in former)Name(p.Key,CardName(p.Value));
            // A rendered event can go through Display again when it reaches
            // the log. Match the whole title before a term inside it (Thang
            // Ngot) or a shorter title it contains (Menacing ゴゴゴゴ).
            if(index==1)foreach(string name in named.Values)
                if(!fixedNames.Contains(name)&&!former.ContainsKey(name)&&!labels.ContainsKey(name))Name(name,name);
            foreach(var list in phrases.Values)list.Sort((x,y)=>y.source.Length.CompareTo(x.source.Length));
            foreach(var p in input.words)phrasebook[p.source]=index==1?SummonNames.Apply(index,p.source,p.value):p.value;
            var told=new string[printed.Length];
            System.Threading.Tasks.Parallel.For(0,told.Length,i=>told[i]=CardWords.Write(printed[i].words,phrasebook,index,Known));
            for(int i=0;i<told.Length;i++)Add(printed[i].text,told[i]);
            return true;
        }
        // A deck named by the player keeps the words the player typed. Only a deck that comes
        // with the game has a translated name. Draw the result verbatim.
        public static string DeckName(string name)=>!stockDecks.Contains(name)?name:Exact(name);
        // A card's name on screen. Data, saved decks and the network keep the Vietnamese one. Draw the result verbatim.
        public static string CardName(string name)=>name!=null&&named.TryGetValue(name,out string shown)?shown:name;
        internal static bool Named(string name)=>named.ContainsKey(name);
        // The same from the core, which writes the name a card had before.
        internal static string Present(string name)=>CardName(former.TryGetValue(name,out string now)?now:name);
        static string Known(string name)=>name!=null&&labels.TryGetValue(name,out string value)?value:name;
        // The same for a whole message that quotes such a name.
        public static string Keep(string message){kept.Add(message);return message;}
        static string Rename(string text)
        {
            if(kept.Contains(text))return text;
            if(composed.TryGetValue(text,out string shown))return shown;
            if(composed.Count>=2048)composed.Clear();
            return composed[text]=SummonNames.Apply(0,text,text);
        }
        static void Add(string source,string value)
        {
            if(string.IsNullOrWhiteSpace(source)||string.IsNullOrEmpty(value)||labels.ContainsKey(source))return;
            labels.Add(source,value);
            translations.Add(value);
        }
        public static string Exact(string key)
        {
            if(Native)return string.IsNullOrEmpty(key)?key:Rename(key);
            return Known(key);
        }
        // A sentence of the rules core. Without a translation of every phrase it stays whole in Vietnamese.
        public static string Sentence(string text,string words)
        {
            if(Native||string.IsNullOrEmpty(words)||translations.Contains(text)||labels.ContainsKey(text))return Exact(text);
            string told=CardWords.Write(words,phrasebook,Current,Known);
            if(told==null)translations.Add(text);else Add(text,told);
            return told??text;
        }
        public static string Display(string source)=>Translate(source,0);
        static string Translate(string source,int depth)
        {
            if(string.IsNullOrEmpty(source))return source;
            if(fixedNames.Contains(source))return CardName(source);
            if(Wordless(source))return source;
            if(Native)return Rename(source);
            if(labels.TryGetValue(source,out string label))return label;
            if(translations.Contains(source))return source;
            if(composed.TryGetValue(source,out label))return label;
            if(depth>=3)return source;
            // The bounded cache keeps transient LP and countdown values from
            // accumulating across duels. Do not translate substrings of words.
            if(composed.Count>=2048)composed.Clear();
            string result=Compose(source,depth);
            if(depth==0)composed[source]=result;
            return result;
        }
        // Numbers and signs read the same in every language. Life points that count down would fill the bounded cache,
        // and every label on the screen is made again in the frame that empties it.
        static bool Wordless(string text)
        {
            foreach(char c in text)if(char.IsLetter(c))return false;
            return true;
        }
        static string FormatLine(string text,int depth)
        {
            foreach(var f in formats){
                string translated=f.Match(text,depth);
                if(translated!=null)return translated;
            }
            return null;
        }
        static string Compose(string text,int depth)
        {
            if(depth<3&&text.Length<=512){
                string line=FormatLine(text,depth);
                if(line!=null)return line;
                // Some on-field examples append the result of a triggered
                // draw or heal. Try the complete sentence first in case the
                // localized outcome needs its clauses in a different order.
                int cut=text.LastIndexOf(". ",StringComparison.Ordinal);
                if(cut>0&&cut+2<text.Length){
                    string tail=FormatLine(text.Substring(cut+2),depth+1);
                    if(tail!=null){
                        string head=Translate(text.Substring(0,cut+1),depth+1);
                        return head+(Current==2||Current==4||Current==5?"":" ")+tail;
                    }
                }
            }
            StringBuilder result=null;
            int cursor=0;
            for(int i=0;i<text.Length;i++){
                if(!phrases.TryGetValue(text[i],out var group))continue;
                if(i>0&&(char.IsLetter(text[i])&&char.IsLetter(text[i-1])||char.IsDigit(text[i])&&char.IsDigit(text[i-1])))continue;
                foreach(var p in group){
                    int end=i+p.source.Length;
                    if(end>text.Length||end<text.Length&&char.IsLetter(text[end-1])&&char.IsLetter(text[end]))continue;
                    if(string.CompareOrdinal(text,i,p.source,0,p.source.Length)!=0)continue;
                    if(p.source==p.value){i=end-1;break;}
                    if(result==null)result=new StringBuilder(text.Length+16);
                    result.Append(text,cursor,i-cursor).Append(p.value);
                    cursor=end;i=end-1;
                    break;
                }
            }
            return result==null?text:result.Append(text,cursor,text.Length-cursor).ToString();
        }
        // Script detection also covers the language list while the interface
        // itself uses Latin characters. Only the fonts needed here are loaded.
        public static int Script(string text)
        {
            if(string.IsNullOrEmpty(text))return 0;
            int punctuation=0;
            for(int i=0;i<text.Length;i++){
                char c=text[i];
                if(c<'\u3000')continue;
                // Some lines contain only a Latin name and a full-width
                // question mark. An explicit script later in the line wins.
                if(c>='\uff01'&&c<='\uff60'&&Current>=2&&Current<=5)punctuation=Current;
                if(c>='\uac00'&&c<='\ud7af')return 3;
                if(c>='\u3040'&&c<='\u30ff')return 2;
                if(c>='\u3400'&&c<='\u9fff'){
                    if(text==Names[2])return 2;
                    if(text==Names[4])return 4;
                    if(text==Names[5])return 5;
                    return Current>=2&&Current<=5?Current:4;
                }
            }
            return punctuation;
        }
    }
}
