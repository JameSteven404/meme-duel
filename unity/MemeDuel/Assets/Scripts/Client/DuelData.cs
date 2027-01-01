using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using ThinkClock=System.Diagnostics.Stopwatch;
using UnityEngine;
using System.IO;

namespace MemeDuel
{
    // These names are the on-the-wire contract of arena/core/src/{bridge,view,catalog}.rs.
    // Indices only apply to one observation. Persistent decks and replay tapes use stable IDs.
#pragma warning disable CS0649
    [Serializable] internal sealed class PrintInfo
    {
        public string id, code, name, family, kind, art, rarity, style, reference;
        public int level, atk, def, limit;
        public bool held;
        public string[] arrows, tags;
    }
    [Serializable] internal sealed class Entry
    {
        public PrintInfo original;
        public string family_name, kind, style, theme, role, title, text, words;
        public int atk, def, level, speed, scale;
        public bool extra, tuner;
        public string[] labels;
        public string GroupNames => labels!=null&&labels.Length>0?string.Join(" · ",labels):family_name;

        // Keep the same three alternatives, including the neutral exception, as Card::related.
        public string Connection(Entry other)
        {
            if(theme!="Trung lập"&&theme==other.theme)return "Chủ đề " + theme;
            if(original.family!="trung-lap"&&original.family==other.original.family)return "Hệ " + family_name;
            if(original.tags==null||other.original.tags==null)return null;
            for(int i=0;i<original.tags.Length;i++){
                var tag=original.tags[i];
                if(tag!="trung-lap"&&Array.IndexOf(other.original.tags,tag)>=0)
                    return "Nhóm "+(labels!=null&&i<labels.Length?labels[i]:tag);
            }
            return null;
        }
        public string Name => original.name;
        // The printed name before the rename, for the album search. Decks and tapes store IDs, never names.
        [NonSerialized] public string former;
        public string SpellSpeed => DuelLanguage.Exact("Tốc độ")+" "+speed;
        public string Kind => kind=="monster" ? "Quái" : kind=="trap" ? "Bẫy" : "Phép";
    }
    [Serializable] internal sealed class Deck
    {
        public string id, name;
        public string[] main, extra;
        public Deck Copy() => new Deck { id=id, name=name, main=(string[])main.Clone(), extra=(string[])extra.Clone() };
    }
    [Serializable] internal sealed class Plan { public string id, theme, plan, backup; }
    [Serializable] internal sealed class Curated { public Deck deck; public Plan plan; public string face; }
    [Serializable] internal sealed class Library
    {
        public int version;
        public Entry[] cards;
        public int Playable { get; private set; }
        public Deck[] decks,ready;
        public int[] prints;
        public Plan[] plans;
        public Curated[] curated;
        // Only free matches and LAN use the combined list. Story, deck editor and
        // practice still store positions in the original ordered list.
        public int PlayCount=>decks.Length+curated.Length;
        public bool IsCurated(int index)=>index>=decks.Length&&index<PlayCount;
        public Deck PlayDeck(int index)=>IsCurated(index)?curated[index-decks.Length].deck:decks[index];
        // Some decks hold other cards by the new rules.
        Deck Ready(Deck old)=>Array.Find(ready,d=>d.id==old.id)??throw new InvalidOperationException("Thiếu bộ "+old.name+" cho luật mới.");
        public Plan PlayPlan(int index)=>IsCurated(index)?curated[index-decks.Length].plan:plans[index];
        public int PlayIndex(string id)
        {
            for(int i=0;i<PlayCount;i++)if(PlayDeck(i).id==id)return i;
            return -1;
        }
        Dictionary<string,int> ids;
        MemeSource[] evidence;
        public MemeSource Evidence(int index)
        {
            if(evidence==null)evidence=MemeSource.Read(this);
            return evidence[index];
        }
        public void Index()
        {
            ids=new Dictionary<string,int>(StringComparer.Ordinal);
            if(curated==null||curated.Length==0)throw new InvalidOperationException("Thiếu bộ chọn lọc. Hãy kiểm tra bản cài đặt.");
            decks=Array.ConvertAll(decks,Ready);
            foreach(var row in curated)row.deck=Ready(row.deck);
            Playable=0;
            // A card without a rule yet is put away: its name and picture stay.
            var ruled=new HashSet<int>(prints);
            for (int n=0;n<cards.Length;n++) {
                cards[n].original.held|=!ruled.Contains(n);
                if(!cards[n].original.held)Playable++;
                ids[cards[n].original.id]=n;
                ids[cards[n].original.code]=n;
            }
        }
        public int Id(string id) => !string.IsNullOrEmpty(id) && ids.TryGetValue(id,out var n) ? n : -2;
        public int Preset(string id) => Mathf.Max(0,Array.FindIndex(decks,x=>x.id==id));
        // For places that measure, cut or draw a name word for word. Everywhere else the label is translated as it is drawn.
        public string Shown(int id) => DuelLanguage.CardName(Name(id));
        public string Name(int id) => id>=0 && id<cards.Length ? cards[id].Name : id==-1 ? "Lá úp" : "Ô trống";
    }
    [Serializable] internal struct Move
    {
        public string verb;
        public bool guard;
    }
    [Serializable] internal sealed class Tape
    {
        public const int Current=4;
        public int version, first;
        public ulong seed;
        public Deck[] decks;
        // The number of each answer, and a mark of the cards the match was played with.
        public string data;
        public bool decoy;
        // Whoever had to answer after the last of them ran out of time.
        public bool late;
        // The player gave up after the last of them.
        public bool quit;
        public int[] picks;
        // Below zero when there is nothing to play: no answers, or a file of the rules before these.
        public int Length=>version==Current&&picks!=null?picks.Length:-1;
    }
    [Serializable] internal sealed class Moment { public string key,label,goal; public string[] codes,shown; public int step; public Tape tape; }
    [Serializable] internal sealed class Highlights { public Moment[] clips; }
    [Serializable] internal sealed class Episode
    {
        public string title,away,card,scene,prize,motif,pitch,a,ar,b,br,lose;
        public int seed;
        public string[] intro,win,echo;
    }
    [Serializable] internal sealed class Season { public Episode[] episodes; }
    [Serializable] internal struct Offering { public int id,slot; }
    [Serializable] internal struct Cue
    {
        // Said: the words of an effect that no panel has shown.
        public string kind,text,entry,way,said;
        public Offering[] paid;
        // By: the link that did it, counted through the match. 0: the rules, a price or a blow.
        public int side,slot,id,n,dest,target,by;
        // Where it lay and where it goes, when that is not a monster slot and a hand.
        public Zone zone,to;
        // What the effect points at.
        public Spot[] aims;
    }
    // What acts on a monster or a player, in words. A negative id: an effect that has already resolved.
    [Serializable] internal struct Mark { public int id; public string text,words; public string Told=>DuelLanguage.Sentence(text,words); }
    [Serializable] internal struct Fighter
    {
        public int id,atk,def;
        public bool guard,hidden,used,muted;
        public Mark[] marks;
        public int[] overlay;
    }
    [Serializable] internal struct Support { public int id; public bool hidden; }
    [Serializable] internal sealed class Side
    {
        public int lp,deck,normal,ground;
        public bool groundHidden;
        public int[] hand,extra,grave,@out;
        public Mark[] bans;
        public Fighter[] units;
        public Support[] supports;
        public Side Copy()=>(Side)MemberwiseClone();
    }
    [Serializable] internal struct ChainLink
    {
        public int side,id,from;
        // Its number among the links of the match, and where the card lay when it was used.
        public int n;
        public Zone zone;
        // The only link so far, and not one to answer: the card tells it on the table, without the panel.
        public bool quiet;
        // Its work, which a question can cut in two. 0: still to come, 1: begins in this step, 2: goes on in this step, -1: seen before.
        public int acts;
        // The effect being used, in the words of its card.
        public string verb,text,words;
        public Spot[] aims;
        // It points at its targets once, when its work begins.
        public Spot[] Points=>acts==1?aims:null;
        public string Said=>string.IsNullOrEmpty(text)?"":DuelLanguage.Sentence(text,words);
    }
    [Serializable] internal struct ResolvedLink
    {
        public ChainLink link;
        public string outcome;
        public int cause;
        // Applied, but all it met was a shield that held. See ChainShield.
        public bool blocked;
    }
    [Serializable] internal sealed class Board
    {
        public int rev,turn,active,actor,winner;
        public string phase,reason;
        public Side[] sides;
        public ChainLink[] chain;
        public ResolvedLink[] resolution;
        public Move[] actions;
        public Cue[] cues;
        public bool Over => winner!=-2;
        public Board Copy()=>(Board)MemberwiseClone();
    }
    [Serializable] internal sealed class Packet
    {
        public Board state;
        public int hint;
        // Only a lesson: the step now asked for, and whether the hint is an answer the player need not see.
        public int step;
        public bool auto;
        // Only a replay: how many of the events the player has already seen.
        public int told;
        // The player took back the step they were in, and then or otherwise began a new one.
        public bool undone,fresh;
        [NonSerialized] public Position view;
        [NonSerialized] internal bool thought;
    }
    [Serializable] internal class Failure { public string error; }
#pragma warning restore CS0649

    internal static partial class Engine
    {
        [DllImport("meme_duel_core", CallingConvention=CallingConvention.Cdecl)]
        static extern IntPtr md_request([In] byte[] request);
        [DllImport("meme_duel_core", CallingConvention=CallingConvention.Cdecl)]
        static extern void md_release(IntPtr result);

        // The UI owns the single outstanding preparation. Every request
        // which could observe, save or replace this table joins it first.
        static Task<(string reply,long ticks)> pendingThought;
        static BotFrameRecorder thoughtRecorder;

        internal static void FinishThought()
        {
            var job=pendingThought;
            if(job==null)return;
            var record=thoughtRecorder;
            pendingThought=null;
            thoughtRecorder=null;
            long begin=ThinkClock.GetTimestamp();
            var result=job.GetAwaiter().GetResult();
            record?.CompletedThought(result.ticks,ThinkClock.GetTimestamp()-begin);
            CheckedResponse(result.reply);
        }
        static string Send(string request,BotFrameRecorder probe=null)
        {
            FinishThought();
            return CheckedResponse(InvokeCore(request,probe));
        }
        // This part uses only managed buffers and the native bridge. Keep
        // JsonUtility and the QA recorder on the thread that sent the request.
        static string InvokeCore(string request,BotFrameRecorder probe)
        {
            var bytes=Encoding.UTF8.GetBytes(request+'\0');
            probe?.BeginRequest();
            var pointer=md_request(bytes);
            if(pointer==IntPtr.Zero)throw new InvalidOperationException("Lõi trận đấu không gửi được dữ liệu.");
            string response;
            try { probe?.BeginDecode();response=Marshal.PtrToStringUTF8(pointer); }
            finally { md_release(pointer); }
            if(response==null)throw new InvalidDataException("Không đọc được phản hồi.");
            return response;
        }
        static string CheckedResponse(string response)
        {
            if(response.StartsWith("{\"error\"",StringComparison.Ordinal))
                throw new InvalidOperationException(JsonUtility.FromJson<Failure>(response).error);
            return response;
        }
        static Packet Run(string data,BotFrameRecorder probe=null) => Read(Send(data,probe),probe);
        internal static string LibraryJson()=>Send("{\"op\":\"library\"}");
        public static Library Load()
        {
            var db=JsonUtility.FromJson<Library>(LibraryJson());
            db.Index();library=db;Pool();
            foreach(var card in db.cards){
                string name=SummonNames.CardTitle(card.original.code,card.Name);
                if(name!=card.Name){card.former=card.Name;card.original.name=name;}
            }
            return db;
        }
        public static void Validate(Deck deck) =>
            Send("{\"op\":\"validate\",\"rules\":"+Tape.Current+",\"deck\":"+JsonUtility.ToJson(deck)+"}");
        public static Packet Start(Library db, int home, int away, uint seed, int first, Deck custom)
        {
            var payload="{\"op\":\"start\",\"rules\":"+Tape.Current+",\"home\":\""+db.PlayDeck(home).id+"\",\"away\":\""+db.PlayDeck(away).id+
                "\",\"seed\":"+seed+",\"first\":"+first;
            if(custom!=null)payload+=",\"custom\":"+JsonUtility.ToJson(custom);
            return Run(payload+"}");
        }
        public static Packet Play(int rev,int index) => Run("{\"op\":\"play\",\"rev\":"+rev+",\"index\":"+index+"}");
        // Acknowledgement only. A move, the resulting state and the visible
        // events still arrive together through Bot at the original time.
        internal static void Think(int rev,int level,BotFrameRecorder probe=null)
        {
            FinishThought();
            string request="{\"op\":\"think\",\"rev\":"+rev+",\"level\":"+level+"}";
            pendingThought=Task.Run(()=>{
                long begin=ThinkClock.GetTimestamp();
                string reply=InvokeCore(request,null);
                return (reply,ThinkClock.GetTimestamp()-begin);
            });
            thoughtRecorder=probe;
        }
        public static Packet Bot(int rev,int level)=>Bot(rev,level,null);
        internal static Packet Bot(int rev,int level,BotFrameRecorder probe)=>
            Run("{\"op\":\"bot\",\"rev\":"+rev+",\"level\":"+level+"}",probe);
        public static string Save() => Send("{\"op\":\"save\"}");
        public static Packet Resume(Tape tape) => Run("{\"op\":\"resume\",\"tape\":"+Wire(tape)+"}");
        // `by` walks on from that step, or back, to the nearest one that changed the table.
        public static Packet Review(Tape tape,int step,int by=0) =>
            Run("{\"op\":\"review\",\"step\":"+step+",\"by\":"+by+",\"tape\":"+Wire(tape)+"}");
    }

    // Hand and catalogue textures are streamed on demand. Give visible 3D meshes a pin for
    // the current frame and trim on page transitions so studying all 933 never loads an atlas.
    internal sealed partial class Prints
    {
        readonly Library library;
        readonly Dictionary<int,Texture2D> cache=new Dictionary<int,Texture2D>();
        readonly Dictionary<int,int> touched=new Dictionary<int,int>();
        readonly List<int> victims=new List<int>();
        [Serializable] sealed class Pictures
        {
            public string[] pending=Array.Empty<string>(), expanded=Array.Empty<string>(), light=Array.Empty<string>();
        }
        readonly HashSet<int> pending=new HashSet<int>(), expanded=new HashSet<int>(), light=new HashSet<int>();
        public Prints(Library db)
        {
            library=db;
            var art=Resources.Load<TextAsset>("GameArt/illustrations");
            if(art!=null){
                var index=JsonUtility.FromJson<Pictures>(art.text);
                foreach(string code in index.pending??Array.Empty<string>())pending.Add(db.Id(code));
                foreach(string code in index.expanded??Array.Empty<string>())expanded.Add(db.Id(code));
                foreach(string code in index.light??Array.Empty<string>())light.Add(db.Id(code));
            }
            ReadFrames();FindClips();FindFigures();
        }
        public bool LightBackground(int id)=>light.Contains(id);
        public bool Pending(int id)=>id>=0&&pending.Contains(id)&&!Customized(id);
        public bool Expanded(int id)=>id>=0&&expanded.Contains(id);
        // Keep the reference print separate only when the player actually
        // changed that face. Both versions share the same eviction budget.
        // -1 is the common back. The second range holds bundled originals.
        internal int PrintSlots=>library.cards.Length*2+1;
        public Texture2D Get(int id)=>id<0&&sleeve>0?Sleeve(sleeve):ReadPrint(id,false);
        public Texture2D Reference(int id)=>ReadPrint(id,Customized(id));
        Texture2D ReadPrint(int id,bool reference)
        {
            if(id<0)id=-1;
            int slot=reference?id+library.cards.Length:id;
            if(unusedFaces.Count!=0)unusedFaces.Remove(slot);
            touched[slot]=Time.frameCount;
            if(cache.TryGetValue(slot,out var tex))return tex;
            bool personalize=!reference&&Customized(id);
            var tag=id<0?"back":library.cards[id].original.code;
            var file=Path.Combine(Application.streamingAssetsPath,"Print",tag+".jpg");
            var bytes=File.Exists(file)?File.ReadAllBytes(file):null;
            tex=new Texture2D(4,4,TextureFormat.RGB24,true,false);
            SetupFace(tex,tag);
            try{
                if(bytes==null || !tex.LoadImage(bytes,!personalize))
                    throw new FileNotFoundException("Thiếu mặt bài "+tag+". Hãy tải lại bản game đầy đủ.");
            }catch{
                UnityEngine.Object.Destroy(tex);
                throw;
            }
            if(personalize)tex=Personalize(id,tex);
            cache[slot]=tex;
            return tex;
        }
        public void Trim()
        {
            // The grid has its own small textures. Keep fewer full inspector
            // faces while paging, preserving the board's existing budget.
            bool gallery=thumbnails.Trim()&&room==0;
            CompletePreview(gallery);
            if(cache.Count<(gallery?16:82))return;
            victims.Clear();
            foreach(var entry in touched)
                if(entry.Value<Time.frameCount-2)victims.Add(entry.Key);
            victims.Sort((a,b)=>touched[a].CompareTo(touched[b]));
            foreach(int id in victims){
                if(cache.Count<(gallery?9:56))break;
                Evict(id);
            }
        }
        void Evict(int id)
        {
            FreeSubject(id);
            UnityEngine.Object.Destroy(cache[id]);
            cache.Remove(id);
            touched.Remove(id);
        }
    }
}
