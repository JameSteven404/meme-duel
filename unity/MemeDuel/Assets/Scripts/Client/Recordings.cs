using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        const int RecordLimit=12, PerPage=6;
        readonly List<MatchFile> recorded=new List<MatchFile>();
        int recordPage,invalidRecords;
        bool inShelf;

        static string RecordingKey(int i)=>"replay-"+(i+1).ToString("00");
        enum ResultPart { Table, Last, Lock, Replay }
        sealed class ResultWrite
        {
            public readonly string file,json,receipt;
            public readonly MatchFile game;
            public readonly Board state;
            public ResultPart part;
            public bool secured;
            public FileStream shelf;

            public ResultWrite(string file,MatchFile game,Board state)
            {
                this.file=file;this.game=game;this.state=state;
                json=JsonUtility.ToJson(game);
                var key=LocalWinKey(file,game,state);
                if(key==null)return;
                receipt=PendingName(key);
                json=Journal.MarkWin(json,receipt);
            }
        }
        ResultWrite resultWrite;
        void LastCopyWarning()=>Tell("Đã lưu kết quả. Chưa cập nhật được nút xem ván gần nhất.");
        void RecordingWarning()=>Tell("Đã lưu kết quả. Chưa ghi được vào tủ phát lại.");

        // Called on Unity's thread, only after the primary file is durable.
        // The shelf lock covers both slot selection and replacement, even
        // when two games end together in different windows.
        void FinishResultPart(Task done,bool failed)
        {
            var job=resultWrite;
            try{
                if(job.part==ResultPart.Table){
                    job.part=ResultPart.Last;
                    try{moveSave=Journal.StoreMove("last",job.json,job.secured?job.receipt:null);return;}
                    catch(Exception){failed=true;}
                }
                if(job.part==ResultPart.Last){
                    if(failed)LastCopyWarning();
                    if(recordedAtEnd)return;
                    job.part=ResultPart.Lock;
                    moveSave=Journal.LockAsync("recordings");
                    return;
                }
                if(job.part==ResultPart.Lock){
                    if(failed)return;
                    job.shelf=((Task<FileStream>)done).Result;
                    if(!RecordingSlot(job.game,job.state,out var slot))return;
                    if(slot==null){recordedAtEnd=true;return;}
                    if(Journal.NeedsRecovery(slot)){
                        Journal.Store(slot,job.game);
                        recordedAtEnd=true;
                        return;
                    }
                    job.part=ResultPart.Replay;
                    moveSave=Journal.StoreMove(slot,job.game);
                    return;
                }
                recordedAtEnd=!failed;
            }catch(Exception){recordedAtEnd=false;}
            finally{
                if(moveSave==null){
                    resultWrite=null;
                    job.shelf?.Dispose();
                    if(recordedAtEnd)inShelf=false;else RecordingWarning();
                }
            }
        }

        bool SaveRecording()
        {
            using(Journal.Lock("recordings")){
                if(!RecordingSlot(match,Board,out var slot))return false;
                if(slot!=null)Journal.Store(slot,match);
                inShelf=false;
                return true;
            }
        }
        static bool UsableRecording(MatchFile item)=>item?.tape!=null&&item.tape.Length>=0&&
            item.KnownCompanions&&item.closedUtc>0&&item.closedUtc<=DateTime.MaxValue.Ticks&&
            item.outcome>=-1&&item.outcome<=1;

        // Playing a tape through takes a moment, so each is tried once.
        static readonly Dictionary<long,bool> opens=new Dictionary<long,bool>();
        static bool Opens(MatchFile m)
        {
            if(opens.TryGetValue(m.closedUtc,out bool known))return known;
            try{Engine.Review(m.tape,m.tape.Length);known=true;}catch(Exception){}
            return opens[m.closedUtc]=known;
        }

        // True with no destination means this exact save is already present.
        static bool RecordingSlot(MatchFile game,Board state,out string slot)
        {
            slot=null;
            string empty=null,stale=null,replace=null;
            var whole=new List<(string file,MatchFile saved)>();
            // The clock of the machine can be wrong, so the order they came in goes before the time.
            (long order,long closed) oldest=(long.MaxValue,long.MaxValue);
            long newest=0;
            var times=new HashSet<long>();
            for(int i=0;i<RecordLimit;i++){
                var file=RecordingKey(i);
                if(!Journal.Has(file)){empty??=file;continue;}
                try{
                    var old=Journal.Read<MatchFile>(file);
                    if(old==null){empty??=file;continue;}
                    // No version of the game after the new rules can play this one.
                    if(old.tape!=null&&old.tape.version>0&&old.tape.version<Tape.Current){stale??=file;continue;}
                    if(!UsableRecording(old))continue;
                    times.Add(old.closedUtc);
                    if(old.closedUtc==game.closedUtc&&old.outcome==state.winner&&
                       JsonUtility.ToJson(old.tape)==JsonUtility.ToJson(game.tape))return true;
                    whole.Add((file,old));
                    newest=Math.Max(newest,old.order);
                    var age=(old.order,old.closedUtc);
                    if(age.CompareTo(oldest)<0){oldest=age;replace=file;}
                }catch(Exception){
                    // Leave a damaged file intact. Other slots and "last" are independent.
                    continue;
                }
            }
            // Cards can change under a tape of this version too. What no longer opens goes first.
            if(empty==null&&stale==null)stale=whole.Find(e=>!Opens(e.saved)).file;
            slot=empty??stale??replace;
            if(slot==null)return false;
            // Two distinct results can share the same coarse system tick.
            if(game.closedUtc<=0||game.closedUtc>DateTime.MaxValue.Ticks||times.Contains(game.closedUtc)){
                game.closedUtc=DateTime.UtcNow.Ticks;
                while(times.Contains(game.closedUtc))game.closedUtc++;
            }
            game.order=newest+1;
            game.outcome=state.winner;
            game.turns=state.turn;
            game.result=state.reason;
            return true;
        }
        void RefreshRecordings()
        {
            recorded.Clear();invalidRecords=recordPage=0;
            for(int i=0;i<RecordLimit;i++){
                var file=RecordingKey(i);
                if(!Journal.Has(file))continue;
                try{
                    // A tape of older rules is whole, only unplayable. Its backup would be another match.
                    var item=Journal.Read<MatchFile>(file,m=>UsableRecording(m)||m.tape?.version is >0 and <Tape.Current);
                    if(!UsableRecording(item))throw new FormatException("replay");
                    recorded.Add(item);
                }catch(Exception){invalidRecords++;}
            }
            recorded.Sort((a,b)=>(b.order,b.closedUtc).CompareTo((a.order,a.closedUtc)));
            inShelf=true;
        }
        // Use the same local timestamp on the shelf and on the table.
        // Seconds distinguish consecutive recordings made within one minute.
        static string RecordingTime(MatchFile m)=>
            new DateTime(m.closedUtc,DateTimeKind.Utc).ToLocalTime().ToString("dd/MM   HH:mm:ss");

        void Recordings()
        {
            if(!inShelf)RefreshRecordings();
            int total=recorded.Count;
            int pages=Math.Max(1,(total+PerPage-1)/PerPage);
            if(total==0){
                Border(R(48,200,1504,560),Panel,Thin,16);
                // Keep a first visit useful even if there isn't a single replay.
                // The three covers are from the same public set as free duel.
                for(int i=-1;i<=1;i++){
                    int n=i==0?0:i<0?1:2;
                    if(n>=db.curated.Length)continue;
                    float edge=i==0?160:116;
                    var tile=R(800+154*i-edge/2,360-edge/2,edge,edge);
                    var prev=GUI.matrix;
                    G.Rotate(i*10,tile.center);
                    Border(Inset(tile,-7),Night,i==0?Sun:Thin,8,3);
                    prints.Artwork(tile,db.Id(db.curated[n].face));
                    GUI.matrix=prev;
                }
                Mid(R(168,476,1264,64),"Chưa có ván nào trong tủ",36,Ivory,Face.Smash,24);
                Mid(R(144,544,1312,44),"Chơi xong một ván để xem lại từng nước đi ở đây.",21,Pale,Face.Plain,16);
                if(Button(R(344,632,432,64),"Xem triệu hồi",null,true,19,true)){clipPage=0;return;}
                if(Button(R(792,632,464,64),freePending?"TIẾP TỤC ĐẤU TỰ DO":"Đấu tự do",Sun,true,21,true)){
                    OpenRoute(Route.Free);return;
                }
            }else{
                for(int i=0;i<PerPage;i++){
                    int n=recordPage*PerPage+i;
                    if(n>=total)break;
                    var m=recorded[n];
                    var y=200+i*88;
                    var r=R(48,y,1504,80);
                    Color tint=m.outcome==0?Mint:m.outcome==1?Rose:Sun;
                    Border(r,Hot(r)?Lit:Panel,Hot(r)?tint:Thin,12);
                    Box(R(69,y+13,5,52),tint,2);
                    Mid(R(85,y+10,116,57),m.outcome==0?"Thắng":m.outcome==1?"Thua":"Hòa",22,tint,Face.Smash);
                    string when=RecordingTime(m);
                    Text(R(206,y+5,198,34),when,17,Ivory,Face.Bold);
                    Text(R(206,y+37,196,33),m.episode>=0?"Câu chuyện  /  "+(m.episode+1):string.IsNullOrEmpty(m.practice)?"Đấu tự do":"Tập mở màn",15,Pale);
                    SummaryText(R(422,y+6,660,34),DuelLanguage.DeckName(m.home)+"   /   "+DuelLanguage.DeckName(m.away),20,Ivory,Face.Bold,13,TextAnchor.MiddleLeft,true);
                    SummaryText(R(422,y+39,660,29),m.result,15,Pale,Face.Plain,12);
                    Right(R(1090,y+7,176,33),m.turns+" lượt",18,Ivory);
                    Right(R(1090,y+37,176,32),m.tape.Length+" nước",15,Pale);
                    Mid(R(1313,y+13,153,52),"Phát lại",19,tint);
                    Chevron(new Vector2(1501,y+39),1,tint);
                    if(Hit(r,"Ván "+(n+1))){
                        try{LoadReplay(m,when);}catch(Exception ex){Tell("Không phát được ván. "+ex.Message);}
                        return;
                    }
                }
            }
            if(pages>1){
                recordPage=G.Page(R(48,Foot-56,256,48),recordPage,pages);
                recordPage=G.Scroll(R(48,200,1504,520),recordPage,pages);
            }
            string note="Giữ "+RecordLimit+" ván gần nhất trên máy. Tủ đầy sẽ thay ván cũ nhất.";
            if(invalidRecords>0)note+=" Có "+invalidRecords+" tệp chưa đọc được.";
            float start=pages>1?336:Edge;
            Text(R(start,Foot-72,(total==0?1552:1120)-start,80),note,17,Pale,Face.Plain,total==0?TextAnchor.MiddleCenter:TextAnchor.MiddleLeft,true,14);
            if(total>0&&Button(R(1152,Foot-64,400,64),"Đấu tự do",null,true,21,true))GoSetup(OpenVerified);
        }
    }
}
