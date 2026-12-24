using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        string PendulumWindow()
        {
            var supports=Board.sides[0].supports;
            int Scale(Support s)=>s.id<0||s.hidden?0:db.cards[s.id].scale;
            int l=Scale(supports[0]),r=Scale(supports[supports.Length-1]);
            int lo=Math.Min(l,r)+1,hi=Math.Max(l,r)-1;
            if(l==0||r==0||hi<lo)return "";
            return lo==hi?"Gọi cấp "+lo:"Gọi cấp "+lo+"–"+hi;
        }
        string PhaseWait=>Board.Over?"Đã phân thắng bại":
            NetworkMatch?RoomWait:"Đối thủ đang chọn…";
        void AskEnd(int n)
        {
            bool left=activations.Count>0;
            foreach(var a in Board.actions)if(a.verb=="summon"||a.verb=="attack"||a.verb=="fuse"||a.verb=="ritual"||a.verb=="merge"||
                a.verb=="special"||a.verb=="pendulum"){
                left=true;break;
            }
            if(Fresh)left=Array.Exists(Picks,p=>p.Card&&p.act!="set"&&p.act!="flip"&&p.act!="turn");
            if(left)Pop(Overlay.EndTurn);else Do(n);
        }
        void OpenChain()
        {
            chainPage=0;Pop(Overlay.Chain);
        }
        void ChainCounter()
        {
            int n=Board.chain.Length;
            // One link is already on the table, and the reply panel has its own way into a longer chain.
            if(Duelling&&(n==1||DrawerOpen&&!DrawerFolded&&!choosingTarget))return;
            var link=Board.chain[n-1];
            var area=RecentArea;
            Border(area,Panel,OwnerInk(link.side),9);
            Text(R(area.x+11,area.y+1,area.width-50,21),DuelLanguage.Exact("Xem chuỗi")+"  #"+n,16,OwnerText(link.side),Face.Bold,TextAnchor.MiddleLeft,false,11,true);
            SummaryText(R(area.x+11,area.y+21,area.width-46,25),db.Name(link.id),16,Ivory,Face.Bold,14);
            Chevron(new Vector2(area.xMax-19,area.center.y),1,OwnerInk(link.side),6);
            if(Hit(area,"Xem chuỗi"))OpenChain();
        }
        // Right of the deck. It keeps its place over a chain, a strike and a summon.
        static readonly Rect ReplayBar=R(1376,764,208,120);
        bool ReplayDone=>Board.rev>=endStep&&!stage.Busy&&!waitingForSeal;
        bool StudyChoice=>ChainStudyActive&&Board.rev>=chainStudy.prefix.moves.Length&&!stage.Busy;
        // The words about a replay stand on the free ground left of the table, above the companion.
        // Above the own companion's head, as wide as the card reader.
        static readonly Rect ReplaySide=R(16,88,228,308);
        bool ReplayWon=>ReplayDone&&Board.Over;
        bool ReplayNote=>FromAlbum||StudyChoice||ReplayWon;
        string ReplayName=>(runAt>=0?runAt+1+" / "+clipOrder.Length+"  •  ":"")+DuelLanguage.Display(
            ChainStudyActive?"Cùng tình huống, hai kết quả":FromAlbum?db.Name(exampleId):archivePick<reel.clips.Length?reel.clips[archivePick].label:probeName??"Ván gần nhất");
        bool ReplayKey(Rect r,string key,Color tone,bool words=false)
        {
            Place(r,key);
            bool hot=Hot(r);
            Border(r,hot?C(0x2b3769):Card,hot?Ivory:tone,4,2);
            if(words)Label(r,key,14,Ivory);
            else if(hot){
                var tip=R(ReplayBar.x,ReplayBar.y-40,136,32);
                Pane(tip);Mid(Inset(tip,4),key,16,Ivory,Face.Bold,11);
            }
            return Hit(r,key);
        }
        void Transport()
        {
            var r=ReplayBar;
            bool done=ReplayDone,scene=stage.FullOverlay||stage.Spotlight;
            Pane(r);
            float y=r.y+8,at=(Board.rev-clipStart)/Mathf.Max(1f,endStep-clipStart);
            Box(R(r.x+8,r.y+112,192,3),Thin);Box(R(r.x+8,r.y+112,192*at,3),Mint);
            if(Arrow(R(r.x+8,y,40,48),-1,Board.rev>clipStart)){Step(-1);return;}
            var play=R(r.x+56,y,40,48);
            bool again=done&&!NextScene;
            if(ReplayKey(play,again?"Xem lại":playingReplay?"Tạm dừng":"Phát",Mint)){ToggleReview();return;}
            float cx=play.center.x,cy=play.center.y;
            if(!again&&playingReplay){Box(R(cx-8,cy-9,6,18),Ivory,1);Box(R(cx+2,cy-9,6,18),Ivory,1);}
            else{
                // Forward to play, back to the start to see it again.
                float d=again?-1:1;
                if(again)Box(R(cx-11,cy-9,4,18),Ivory,1);
                for(int k=0;k<9;k++)Box(R(cx+d*(k*1.7f-6)-(d<0?1.7f:0),cy-9+k,1.8f,18-2*k),Ivory);
            }
            if(Arrow(R(r.x+104,y,40,48),1,!done)){Step(1);return;}
            if(Button(R(r.x+152,y,48,48),RateLabel(),null,true,15))NextRate();
            y+=56;
            Mid(R(r.x+8,y,56,44),(Board.rev-clipStart)+" / "+(endStep-clipStart),20,Pale,Face.Count,12);
            // The last key does what Esc does.
            string leave=scene?"Bỏ qua   [Esc]":ChainStudyActive?"Quay lại":FromAlbum?"Về chi tiết lá":fromClipRoom?"Căn lại clip X1":"Khoảnh khắc khác";
            if(!ReplayKey(R(r.x+72,y,128,44),leave,scene?Ivory:Thin,true))return;
            if(scene){stage.CancelScene();replayFrozen=false;}else ExitReview();
        }
        void ReplayControls()
        {
            float hud=HudAlpha;
            HudAlpha*=1-stage.BandOpacity;
            StoneSeal(SealArea,C(0xb99a62),false);
            HudAlpha=hud;
            var shown=Board;
            Transport();
            if(!isReview||Board!=shown)return;
            if(StudyChoice)ChainStudyControls();
            else if(FromAlbum)ExamplePanel();
            else if(ReplayWon){
                var r=R(ReplaySide.x,ReplaySide.y,ReplaySide.width,144);
                Border(r,Panel,Sun,6,2);
                string victor=Board.winner==0?match.home:match.away;
                Text(R(r.x+12,r.y+12,r.width-24,72),Board.winner<0?DuelLanguage.Exact("Hòa"):DuelLanguage.Native?DuelLanguage.DeckName(victor)+" thắng":
                    DuelLanguage.Exact("Thắng")+"  •  "+DuelLanguage.DeckName(victor),24,Sun,Face.Smash,TextAnchor.MiddleLeft,true,14,true);
                Text(R(r.x+12,r.y+92,r.width-24,40),VictoryLabel(Board),16,Ivory,Face.Bold,TextAnchor.UpperLeft,true,11);
            }
        }
        void SummonCaption()
        {
            var cue=stage.Shot;
            int n=stage.Channel;float t=stage.Elapsed;
            var accent=Color.Lerp(StylesColor[n],Ivory,n==4?.42f:.16f);
            var card=db.cards[cue.id];
            string rank=card.style=="link"?"LINK "+card.level:card.style=="xyz"?"HẠNG "+card.level:"CẤP "+card.level;
            if(t<1.21f){
                float p=Mathf.Clamp01(t/.27f);
                HudAlpha=Mathf.Min(Mathf.Clamp01(t/.2f),Mathf.Clamp01((1.21f-t)/.15f));
                var rect=R(554,52-(1-p)*45,492,62);
                Border(rect,Fade,accent,8,2);
                Mid(rect,("Triệu hồi "+Styles[n]).ToUpperInvariant(),25,accent,Face.Smash);
                // Only visible faces contribute to the material readout.
                var materials=stage.Materials;
                var names=new System.Collections.Generic.List<string>(materials.Count);
                foreach(int id in materials)names.Add(id<0?"Lá úp":db.Name(id));
                if(names.Count>=2 && t<1.07f){
                    string list=string.Join("    +    ",names);
                    float width=Mathf.Clamp(Width(list,20,Face.Bold)+86,336,1412);
                    HudAlpha=Mathf.Min(Mathf.Clamp01(t/.2f),Mathf.Clamp01((1.07f-t)/.15f));
                    var band=R(800-width*.5f,757,width,58);
                    Box(band,Fade,11);
                    Mid(Inset(band,14),list,20,Ivory,Face.Bold,12);
                }
                HudAlpha=1;
            }else if(t<3.07f){
                float p=Mathf.Min(Mathf.Clamp01((t-1.21f)/.25f),Mathf.Clamp01((3.07f-t)/.21f));
                float y=704+221*(1-p)*(1-p);
                // In a replay the plate ends before the transport bar.
                float span=Mathf.Clamp(Width(card.Name,42,Face.Smash)+173,635,isReview?784:1012);
                float x=800-span*.5f;
                Box(R(x,y,span,142),C(0x040924,.969f),13);
                Box(R(x+30,y+1,span-60,4),accent,2);
                Racing(x+20,y+34,14,accent);
                Racing(x+span-53,y+34,14,accent);
                Mid(R(x+62,y+6,span-124,64),card.Name,42,Ivory,Face.Smash,20);
                var kind=card.style=="link"?rank:Styles[n].ToUpperInvariant()+"   /   "+rank;
                Mid(R(x+20,y+67,span-40,28),kind+"   /   "+card.original.code,17,accent,Face.Bold);
                string value="ATK "+stage.LiveAttack;
                if(card.style!="link")value+="      DEF "+stage.LiveGuard;
                Mid(R(x+16,y+94,span-32,42),value,31,Ivory,Face.Count);
                HudAlpha=p;
                var tag=R(16,16,216,48);
                Box(tag,Fade,6);Diamond(40,40,11,Team(cue.side));
                Text(R(64,16,160,48),cue.side==0?"BÊN BẠN":"ĐỐI THỦ",16,Ivory,Face.Bold);
                HudAlpha=1;
            }
            CutsceneKeys(accent);
        }
        // The button that skips crosses over with the round tools it covers. A strike or an ending keeps it.
        bool SkipStays=>isReview||stage.Finale||stage.Shot.kind=="attack";
        void CutsceneKeys(Color accent)
        {
            if(stage.Responding){
                int id=stage.PickChainPrint();
                if(id>=0){Inspect(id);return;}
            }
            if(isReview)Transport();
            else{
                HudAlpha=SkipStays?1:stage.CoverOpacity;
                bool skip=Button(R(1384,812,200,48),"Bỏ qua   [Space]",null,true,14);
                HudAlpha=1;
                if(skip)stage.CancelScene();
            }
            Box(R(0,895,1600*stage.BeatProgress,5),accent);
        }
        void ResultView()
        {
            Box(R(0,0,1600,900),C(0x020617,.71f));
            Color key=Board.winner==0?Mint:Board.winner==1?Rose:Sun;
            Border(R(386,145,828,587),Panel,key,21,2);
            Mid(R(445,189,710,49),"LƯỢT "+Board.turn+"     /     "+Board.rev+" NƯỚC ĐI",17,Pale);
            Mid(R(422,242,758,126),Board.winner==0?"BẠN THẮNG!":Board.winner==1?"THUA RỒI":"HÒA",71,key,Face.Smash);
            Mid(R(435,373,730,55),VictoryLabel(Board),23,Ivory,Face.Bold,15);
            if(!needsSave&&(episode<0||Board.winner!=0))Mid(R(451,448,698,46),Board.sides[0].lp+" LP      /      "+Board.sides[1].lp+" LP",31,Pale,Face.Number);
            if(NetworkMatch){NextRoundPanel();return;}
            bool story=episode>=0;
            if(needsSave&&!string.IsNullOrEmpty(saveIssue)){
                Text(R(442,429,717,75),saveIssue,17,Sun,Face.Bold,TextAnchor.MiddleCenter,true,13);
                if(Button(R(452,528,696,64),"Thử lưu kết quả",Sun,true,20,true))SaveGame();
                if(Button(R(452,608,696,48),"Rời không lưu"))Pop(Overlay.Abandon);
                return;
            }
            if(story&&Board.winner==0){
                Picture(R(390,137,144,144),Award(episode));
                Mid(R(528,422,574,41),"Đã nhận   /   "+Current.prize,21,Sun,Face.Bold,16);
                Mid(R(524,467,574,38),Board.sides[0].lp+" LP      /      "+Board.sides[1].lp+" LP",25,Pale,Face.Number);
            }
            if(Button(R(452,528,696,64),story?(Board.winner==0?"XEM ĐOẠN KẾT":"THỬ LẠI"):"ĐẤU LẠI",Sun,true,23,true)){
                if(story)BeginLines(episode,Board.winner==0?1:2);
                else RestartMatch(!Training);
                return;
            }
            if(Button(R(452,608,340,48),"Xem lại ván này",null,!Fresh)){LoadReplay(match);return;}
            if(Button(R(808,608,340,48),"Về sảnh"))Home();
        }
    }
}
