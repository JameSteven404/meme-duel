using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The library stores legal moves and stable preset identifiers only. Like any
    // replay, the visual state is always reconstructed by Rust with both hands private.
    internal sealed class AlbumExamples
    {
#pragma warning disable CS0649
        [Serializable] sealed class Bundle { public int version; public Line[] lines; }
        [Serializable] sealed class Line
        {
            public string code,home,away;
            public string data,how,support;
            public bool add_extra;
            public int first,step,seed;
            public int[] picks;
        }
#pragma warning restore CS0649
        readonly Library db;
        readonly Dictionary<int,Line> rows;
        public int Count=>rows.Count;
        public bool Has(int id)=>rows.ContainsKey(id);

        public AlbumExamples(Library cards)
        {
            db=cards;
            rows=new Dictionary<int,Line>(cards.Playable);
            var asset=Resources.Load<TextAsset>("GameArt/album-lines");
            if(!asset)return;
            var bundle=JsonUtility.FromJson<Bundle>(asset.text);
            Resources.UnloadAsset(asset);
            if(bundle?.version!=Tape.Current||bundle.lines==null)return;
            // At first open we only need to validate the two preset IDs in
            // each example. Resolve the actual decks on playback.
            var presetIds=new HashSet<string>(StringComparer.Ordinal);
            for(int n=0;n<db.PlayCount;n++)presetIds.Add(db.PlayDeck(n).id);
            foreach(var row in bundle.lines){
                if(row==null||row.picks==null||row.step<0||row.step>=row.picks.Length||row.picks.Length>3000||
                    row.first<0||row.first>1||row.seed<0)continue;
                int id=db.Id(row.code);
                if(id<0||db.cards[id].original.held||db.cards[id].original.code!=row.code||rows.ContainsKey(id))continue;
                if(!presetIds.Contains(row.home)||!presetIds.Contains(row.away))continue;
                rows.Add(id,row);
            }
        }

        public bool Summoned(int id)=>rows[id].how!="effect";
        // How the card shows itself: the way it is summoned, or its effect.
        public string Heading(int id)=>rows[id].how switch{
            "effect"=>"Dùng hiệu ứng","normal"=>"Triệu hồi thường","tribute"=>"Triệu hồi hiến tế","special"=>"Triệu hồi đặc biệt",
            "fusion"=>"Triệu hồi Dung hợp","synchro"=>"Triệu hồi Đồng bộ","xyz"=>"Triệu hồi Xyz",
            "ritual"=>"Triệu hồi Nghi lễ","link"=>"Triệu hồi Link",_=>"Ra sân"
        };
        public Tape Example(int id,out int step)
        {
            var row=rows[id];
            step=row.step;
            var home=db.PlayDeck(db.PlayIndex(row.home));
            if(row.add_extra){
                // A demonstration may borrow one extra card. Never mutate the
                // shared preset, the player's draft, or the live match.
                if(!db.cards[id].extra||home.extra.Length>=15||Array.Exists(home.extra,key=>db.Id(key)==id))
                    throw new InvalidOperationException("Bộ minh họa không hợp lệ: "+row.code);
                home=home.Copy();
                Array.Resize(ref home.extra,home.extra.Length+1);
                home.extra[home.extra.Length-1]=row.code;
                if(!string.IsNullOrEmpty(row.support)){
                    Array.Resize(ref home.main,home.main.Length+1);
                    home.main[home.main.Length-1]=row.support;
                }
                Engine.Validate(home);
            }
            return new Tape{
                version=Tape.Current,data=row.data,first=row.first,seed=checked((ulong)row.seed),
                decks=new[]{home,db.PlayDeck(db.PlayIndex(row.away))},
                picks=row.picks
            };
        }
    }

    internal sealed partial class DuelClient
    {
        AlbumExamples examples;
        int exampleId=-1,exampleStart;
        bool FromAlbum=>isReview&&exampleId>=0;
        string exampleLabel;
        void ShowExample(int id)
        {
            if(page!=Place.Library||examples==null||!examples.Has(id))return;
            try{
                var tape=examples.Example(id,out int step);
                // Check the entire sequence before leaving the album or the deck editor.
                Engine.Review(tape,tape.Length);
                var initial=Engine.Review(tape,step);
                exampleId=id;exampleStart=clipStart=step;endStep=tape.Length;
                archivePick=reel.clips.Length;runAt=-1;episode=-1;
                match=new MatchFile{tape=tape,mine=profile.familiar,rival=RivalPet(profile.familiar,1),
                    home=tape.decks[0].name,away=tape.decks[1].name};
                playingReplay=true;
                OpenMatch(initial,true);
                exampleLabel=examples.Heading(id);
                wait=1.42f;
            }catch(Exception e){
                if(isAudit)throw;
                if(FromAlbum)ExitReview();
                Tell("Chưa mở được ví dụ. "+e.Message);
            }
        }
        void RewindExample(int step)
        {
            var initial=Engine.Review(match.tape,step);
            stage.CancelScene();
            packet=initial;ForgetScenes();stage.ResetCompanions();stage.State(Board);
            clipStart=step;
            GUIReset();history.Clear();logFocus=chainFocus=-1;Record(Board);
            replayFrozen=false;playingReplay=true;wait=1.1f;
        }
        // The last few things that happened, oldest first.
        string ExampleStory()
        {
            string story="";
            for(int n=history.Count-1,left=4;n>=0&&left>0;n--)
                if(history[n].side>=0){story="• "+DuelLanguage.Display(history[n].label)+(story==""?"":"\n")+story;left--;}
            return story;
        }
        void ExamplePanel()
        {
            var c=db.cards[exampleId];
            bool done=Board.rev>=endStep&&!stage.Busy;
            var r=ReplaySide;
            if(exampleStart==0)r.height-=48;
            Pane(r);
            float x=r.x+12,w=r.width-24,y=r.y+12,right=x+80;
            var face=R(x,y,72,72*Prints.FaceH/(float)Prints.FaceW);
            prints.DrawFace(face,exampleId,5);
            if(LongExampleName){
                Text(R(right,y,w-80,face.height-45),db.Name(exampleId),15,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,11);
            }else{
                Text(R(right,y,w-80,20),c.original.code,14,Pale,Face.Bold,TextAnchor.MiddleLeft,false,11);
                Text(R(right,y+20,w-80,40),done?"KẾT QUẢ":"DIỄN BIẾN",14,Mint,Face.Bold,TextAnchor.UpperLeft,true,11);
            }
            if(Button(R(right,face.yMax-40,w-80,40),"Đọc lá",null,true,15)){Inspect(exampleId);return;}
            Text(R(x,face.yMax+8,w,44),exampleLabel,17,Sun,Face.Bold,TextAnchor.MiddleLeft,true,12);
            Text(R(x,face.yMax+54,w,76),ExampleStory(),14,Ivory,Face.Bold,TextAnchor.UpperLeft,true,10,true);
            if(exampleStart>0&&Button(R(x,r.yMax-52,w,40),clipStart==0?"Đến nước minh họa":"Xem từ đầu ván",null,true,15))
                RewindExample(clipStart==0?exampleStart:0);
        }
    }
}
