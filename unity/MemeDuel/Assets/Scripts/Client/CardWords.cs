using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace MemeDuel
{
    // Puts a card's text together in another language. The core sends the sentence as a tree of
    // phrases, one per line with the parent first: "key n", "=text", "+ n", "^ 1" or an empty line.
    // docs/rust/KIEM-NGON-NGU.md explains the templates in arena/data/i18n/card-words.json.
    internal static class CardWords
    {
        sealed class Node { public string key,raw; public Node[] kids; }
        // What the surrounding phrase asks of a word.
        struct Tone { public int gender,mood; public bool many,dative; }
        struct Said { public string text; public int gender; public bool many; }

        sealed class Writer
        {
            public Dictionary<string,string> table;
            public Func<string,string> label;
            public bool missing;

            public Said Say(Node node,Tone tone,bool name=false)
            {
                var said=new Said{text=""};
                if(node.raw!=null){
                    said.text=name?Bare(DuelLanguage.Present(node.raw)).Replace(' ',NameGap):label(node.raw);
                    said.many=int.TryParse(node.raw,out int n)&&n!=1;
                    return said;
                }
                if(node.key=="+"||node.key=="^"){
                    foreach(var kid in node.kids)said.text+=Say(kid,tone).text;
                    if(node.key=="^")said.text=Capital(said.text.TrimStart());
                    return said;
                }
                if(node.key=="")return said;
                if(!table.TryGetValue(node.key,out string form)){missing=true;return said;}
                // "@1" fixes the gender, "@p" makes it plural, "@<1" takes both from slot 1 instead of slot 0.
                int from=0,own=-1;
                for(;form[0]=='@';form=form.Substring(2)){
                    if(form[1]=='p')said.many=true;
                    else if(form[1]=='<'){from=form[2]-'0';form=form.Substring(1);}
                    else own=form[1]-'0';
                }
                int at=0;
                said.text=Fill(form,ref at,node,tone,true);
                said.many|=tone.many;
                if(from<node.kids.Length){
                    var first=Slot(node,from,tone);
                    said.gender=first.gender;
                    said.many|=first.many;
                }
                if(own>=0)said.gender=own;
                return said;
            }
            // A name with quotes of its own goes between the quotes of the phrase. A pair around the whole
            // name is dropped and any other quotes step down to the inner kind of the same language.
            static string Bare(string name)
            {
                const string open="\"“„«「",close="\"”“»」";
                int last=name.Length-1;
                if(last>0&&open.IndexOf(name[0])>=0&&close.IndexOf(name[last])>=0&&name.IndexOfAny((open+close).ToCharArray(),1)==last)
                    return name.Substring(1,last-1).Trim();
                name=name.Replace('"','\'').Replace('“','‘').Replace('”','’').Replace('„','‚').Replace('「','『').Replace('」','』');
                return Regex.Replace(Regex.Replace(name,@"«\s*","“"),@"\s*»","”");
            }
            Said Slot(Node node,int i,Tone tone)=>Say(node.kids[i],tone,node.key=="name");
            // Reads up to the end of the text or of the current choice.
            string Fill(string form,ref int at,Node node,Tone tone,bool wanted)
            {
                var text=new StringBuilder();
                while(at<form.Length&&form[at]!='|'&&form[at]!=']'){
                    if(form[at]=='{'){
                        int slot=form[at+1]-'0';
                        var inner=tone;
                        for(at+=2;form[at]!='}';at++)switch(form[at]){
                            case 's':inner.many=false;break;
                            case 'p':inner.many=true;break;
                            case 'd':inner.dative=true;break;
                            case 'm':inner.mood=form[++at]-'0';break;
                            case '<':
                                if(!wanted){at++;break;}
                                var peer=Slot(node,form[++at]-'0',tone);
                                inner.gender=peer.gender;inner.many=peer.many;
                                break;
                        }
                        at++;
                        if(wanted)text.Append(Slot(node,slot,inner).text);
                    }else if(form[at]=='['){
                        char kind=form[at+1];
                        at+=2;
                        var about=new Said{text="",gender=tone.gender,many=tone.many};
                        if(form[at]!=':'){
                            if(wanted)about=Slot(node,form[at]-'0',tone);
                            at++;
                        }
                        int pick=kind=='n'?about.many?1:0:kind=='g'?about.gender:kind=='m'?tone.mood:
                            kind=='e'?about.text.Length>0?1:0:tone.dative?1:0;
                        string chosen="";
                        for(int i=0;form[at]!=']';i++){
                            at++;
                            // The last choice stands for every later one, so look whether there is another.
                            int start=at;
                            Fill(form,ref at,node,tone,false);
                            if(wanted&&(i==pick||i<pick&&form[at]==']')){
                                at=start;
                                chosen=Fill(form,ref at,node,tone,true);
                            }
                        }
                        at++;
                        text.Append(chosen);
                    }else{
                        if(wanted)text.Append(form[at]);
                        at++;
                    }
                }
                return text.ToString();
            }
        }

        // Keeps the clean-up of spaces and joins out of card names.
        const char NameGap='\u0001';
        // Null when the table lacks a phrase: the caller then shows the whole Vietnamese sentence.
        public static string Write(string words,Dictionary<string,string> table,int language,Func<string,string> label)
        {
            if(string.IsNullOrEmpty(words))return null;
            string[] lines=words.Split('\n');
            int at=0;
            var writer=new Writer{table=table,label=label};
            string text=writer.Say(Read(lines,ref at),new Tone()).text;
            return writer.missing?null:Tidy(text,language).Replace(NameGap,' ');
        }
        static Node Read(string[] lines,ref int at)
        {
            string line=lines[at++];
            if(line.StartsWith("=",StringComparison.Ordinal))return new Node{raw=line.Substring(1)};
            int gap=line.IndexOf(' ');
            var node=new Node{key=gap<0?line:line.Substring(0,gap),
                kids=new Node[gap<0?0:int.Parse(line.Substring(gap+1),CultureInfo.InvariantCulture)]};
            for(int i=0;i<node.kids.Length;i++)node.kids[i]=Read(lines,ref at);
            // A bare "2 " + "memes" is a pick with nothing else to say, so it takes the same word order.
            if(node.key=="+"&&node.kids.Length==2&&node.kids[0].key=="count"){
                var none=new Node{key="",kids=new Node[0]};
                return new Node{key="pick",kids=new[]{node.kids[0],node.kids[1],none,none}};
            }
            return node;
        }
        // The first letter, and the one after an opening "(…) ".
        static string Capital(string text)
        {
            int cut=text.StartsWith("(",StringComparison.Ordinal)?text.IndexOf(')')+1:0;
            return cut>0?"("+Capital(text.Substring(1,cut-1))+" "+Capital(text.Substring(cut).TrimStart()):
                text.Length==0?text:char.ToUpperInvariant(text[0])+text.Substring(1);
        }

        // Words that merge with, or change before, the word after them. A theme whose name already ends
        // in the word for a monster takes it once.
        static readonly Dictionary<int,(string from,string to)[]> joins=new Dictionary<int,(string,string)[]>{
            {1,new[]{(@"\b([Aa]) other\b","$1nother"),(@"\b([Aa]) (?="")",""),(@"\b([Aa]) (?=[aeiouAEIOU])","$1n ")}},
            {2,new[]{("(自分の|相手の)\\1","$1"),("ミームのミーム","ミーム"),("(自分|相手)の場の([^、。：]+?が(?:いな|おら|い[るて]|あ[るり]))","$1の場に$2")}},
            {3,new[]{("(내 |상대 )\\1","$1"),("밈 밈","밈"),(@"(내|상대) 필드의 ([^,.:]+?이\(가\) [없있])","$1 필드에 $2"),(@"상대 (디스력 \d+ 이하인)","$1 상대"),
                ("선언한 때","선언했을 때"),("된 때","됐을 때")}},
            {4,new[]{("(自己|对手)(没有|有)(?:自己)?(场上|手牌中|墓地中)的","$1$3$2"),("并且有自己手牌中的","并且有"),("那些卡数量×1张卡","与那些卡相同数量的卡")}},
            {5,new[]{("(自己|對手)(沒有|有)(?:自己)?(場上|手牌中|墓地中)的","$1$3$2"),("並且有自己手牌中的","並且有"),("那些卡數量×1張牌","與那些卡相同數量的牌")}},
            {6,new[]{(@"\bde el\b","del"),(@"\ba el\b","al"),(@"\b(?:una?|1) (?=otr[oa]\b)","")}},
            {7,new[]{(@"\bde (?=[oa]s? |es[st][ea])","d"),(@"\bem (?=[oa]s? |es[st][ea])","n"),(@"\ba o\b","ao"),(@"\bpor o\b","pelo")}},
            {8,new[]{(@"\bde le\b","du"),(@"\bde les\b","des"),(@"\bà le\b","au"),(@"\bque (?=1\b)","qu’"),(@"\b([Ss])i il","$1’il"),(@"(Si vous [^.:;,]*?) et votre","$1 et que votre"),
                (@"\b([Dd]|[Qq]u|[Ll]|[Nn])[ea] (?=[aeiouéèêâîAEIOUÉÈÊ])","$1’")}},
            {9,new[]{(@"\bvon dem\b","vom"),(@"\bbei dem\b","beim"),(@"\bin dem\b","im"),("DJ- ","DJ-"),(",(?=[,.;:)])","")}},
            {10,new[]{(@"\bdi il\b","del"),(@"\ba il\b","al"),(@"\bda il\b","dal"),(@"\bi altri\b","gli altri"),(@"\buna altra\b","un’altra")}}};
        static string Tidy(string text,int language)
        {
            text=Regex.Replace(text," {2,}"," ");
            text=Regex.Replace(text," +(?=[,.;:)\n\u00a0])|(?<=[(\n\u00a0]) +","").Trim();
            if(joins.TryGetValue(language,out var all))foreach(var j in all)text=Regex.Replace(text,j.from,j.to);
            if(language!=3)return text;
            // A Korean particle depends on whether the word before it ends in a consonant.
            return Regex.Replace(text,@"(\w)((?:[^\w\s(]|\(""(?:(?!"" 이외\)).)*"" 이외\))*)(을\(를\)|이\(가\)|은\(는\)|과\(와\)|\(으\)로)",m=>{
                char c=m.Groups[1].Value[0];
                int tail=c>='가'&&c<='힣'?(c-'가')%28:"013678lmnrLMNR".IndexOf(c)>=0||c=='g'&&m.Index>0&&text[m.Index-1]=='n'?1:0;
                string p=m.Groups[3].Value;
                return c+m.Groups[2].Value+(p[0]=='('?tail==0||tail==8?"로":"으로":tail==0?p.Substring(2,1):p.Substring(0,1));
            });
        }
    }
}
