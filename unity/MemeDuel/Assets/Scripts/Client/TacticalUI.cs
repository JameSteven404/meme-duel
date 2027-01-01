using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        string PhaseWait=>Board.Over?"Đã phân thắng bại":
            NetworkMatch?RoomWait:"Đối thủ đang chọn…";
        void AskEnd(int n)
        {
            if(Array.Exists(Picks,p=>p.Card&&p.act!="set"&&p.act!="flip"&&p.act!="turn"))Pop(Overlay.EndTurn);else Answer(n);
        }
        void OpenChain()
        {
            chainPage=(Board.chain.Length-1)/LinksPerPage;Pop(Overlay.Chain);
        }
        const int StackLinks=5;
        // In lessons the whole right column belongs to the rival, notices and
        // instructions. Use the space below the player's companion and reader.
        int VisibleLinks=>studying?4:StackLinks;
        float LinkPitch=>studying?38:54;
        Rect ChainStack(int count)
        {
            float height=34+LinkPitch*Mathf.Min(count,VisibleLinks);
            return studying?R(ReaderFrame.x,744-height,ReaderFrame.width,height):R(1384,744-height,208,height);
        }
        // The open chain stands beside the table, link 1 on top, while someone thinks about a reply.
        void ChainCounter()
        {
            int n=Board.chain.Length,first=Mathf.Max(0,n-VisibleLinks);
            var area=ChainStack(n);
            Pane(area);
            Text(R(area.x+10,area.y+1,area.width-20,32),DuelLanguage.Exact("Xem chuỗi")+(first>0?"  +"+first:""),16,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,11,true);
            for(int i=first;i<n;i++){
                var link=Board.chain[i];
                float y=area.y+34+LinkPitch*(i-first),h=LinkPitch-3;
                bool last=i==n-1;
                Box(R(area.x+3,y,area.width-6,h),last?Band:Card,4);
                Box(R(area.x+3,y,4,h),OwnerInk(link.side));
                Mid(R(area.x+9,y,26,h),(i+1).ToString(),20,OwnerText(link.side),Face.Number,13);
                float art=h-6,left=studying?64:75;
                prints.DrawFace(R(area.x+37,y+3,art*(30.8f/45),art),link.id,3);
                SummaryText(R(area.x+left,y+2,area.width-left-7,h-4),db.Name(link.id),16,Ivory,Face.Bold,12);
            }
            if(Hit(area,"Xem chuỗi"))OpenChain();
        }
        // Right of the deck. It keeps its place over a chain, a strike and a summon.
        static readonly Rect ReplayBar=R(1376,764,208,120);
        bool ReplayDone=>Board.rev>=endStep&&!stage.Busy&&!waitingForSeal;
        bool CanRestartReplay=>ReplayDone&&!NextScene;
        // The snapshot already points at the last state while its animation
        // is playing. A forward step here used to restart the entire replay.
        bool CanSeekAhead=>Board.rev<endStep;
        // The words about a replay stand on the free ground left of the table, above the companion.
        // Above the own companion's head, as wide as the card reader.
        static readonly Rect ReplaySide=R(16,88,228,308);
        bool ReplayWon=>ReplayDone&&Board.Over;
        bool ReplayNote=>FromAlbum||ReplayWon;
        // Keep the turn strip clear of the deck and the clock. The adjacent
        // example panel has room for the translated name on several lines.
        bool LongExampleName=>FromAlbum&&Width(DuelLanguage.Display(db.Name(exampleId)),11,Face.Plain)>TurnStripArea.width-59;
        string ReplayName=>LongExampleName?db.cards[exampleId].original.code:
            (runAt>=0?runAt+1+" / "+clipTitles.Length+"  •  ":"")+DuelLanguage.Display(
                FromAlbum?db.Name(exampleId):archivePick<reel.clips.Length?reel.clips[archivePick].label:recordingCaption??probeName??"Ván gần nhất");
        bool ReplayKey(Rect r,string key,Color tone,bool words=false)
        {
            Place(r,key);
            bool hot=Hot(r);
            Border(r,hot?Bright:Band,hot?Ivory:tone,4,2);
            if(words)Label(r,key,14,Ivory);
            else if(hot){
                var tip=R(ReplayBar.x,ReplayBar.y-42,145,36);
                Pane(tip);
                Mid(R(tip.x+3,tip.y+2,87,32),key,16,Ivory,Face.Bold,11);
                Border(R(tip.x+92,tip.y+6,48,24),Card,Thin,3,2);
                Mid(R(tip.x+92,tip.y+6,48,24),"Space",13,Mint,Face.Bold,11);
            }
            return Hit(r,key);
        }
        void Transport()
        {
            var r=ReplayBar;
            bool scene=stage.FullOverlay||stage.Spotlight;
            Pane(r);
            float y=r.y+8,at=(Board.rev-clipStart)/Mathf.Max(1f,endStep-clipStart);
            Color progress=replayFrozen?Sun:Mint;
            Box(R(r.x+8,r.y+112,192,4),Thin);
            Box(R(r.x+8,r.y+112,192*at,4),progress);
            Box(R(r.x+8+184*at,r.y+110,8,8),progress,3);
            if(Arrow(R(r.x+8,y,40,48),-1,Board.rev>clipStart)){Step(-1);return;}
            var play=R(r.x+56,y,40,48);
            bool again=CanRestartReplay;
            if(ReplayKey(play,again?"Xem lại":playingReplay?"Tạm dừng":"Phát",progress)){ToggleReview();return;}
            float cx=play.center.x,cy=play.center.y;
            if(!again&&playingReplay){Box(R(cx-8,cy-9,6,18),Ivory,1);Box(R(cx+2,cy-9,6,18),Ivory,1);}
            else{
                // Forward to play, back to the start to see it again.
                float d=again?-1:1;
                if(again)Box(R(cx-11,cy-9,4,18),Ivory,1);
                for(int k=0;k<9;k++)Box(R(cx+d*(k*1.7f-6)-(d<0?1.7f:0),cy-9+k,1.8f,18-2*k),Ivory);
            }
            if(Arrow(R(r.x+104,y,40,48),1,CanSeekAhead)){Step(1);return;}
            if(Button(R(r.x+152,y,48,48),RateLabel(),null,true,15))NextRate();
            y+=56;
            Mid(R(r.x+8,y,56,44),(Board.rev-clipStart)+" / "+(endStep-clipStart),20,Pale,Face.Count,12);
            // The last key does what Esc does.
            string leave=scene?"Bỏ qua   [Esc]":FromAlbum?"Về chi tiết lá":fromClipRoom?"Căn lại clip X1":"Khoảnh khắc khác";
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
            if(FromAlbum)ExamplePanel();
            else if(ReplayWon){
                var r=R(ReplaySide.x,ReplaySide.y,ReplaySide.width,144);
                Border(r,Panel,Sun,6,2);
                string victor=Board.winner==0?match.home:match.away;
                Text(R(r.x+12,r.y+12,r.width-24,72),Board.winner<0?DuelLanguage.Exact("Hòa"):DuelLanguage.Native?DuelLanguage.DeckName(victor)+" thắng":
                    DuelLanguage.Exact("Thắng")+"  •  "+DuelLanguage.DeckName(victor),24,Sun,Face.Smash,TextAnchor.MiddleLeft,true,14,true);
                Text(R(r.x+12,r.y+92,r.width-24,40),VictoryLabel(Board),16,Ivory,Face.Bold,TextAnchor.UpperLeft,true,11);
            }
        }
        // A strong card that is special summoned was not advanced for: the title says how it came.
        string SummonTitle=>"Triệu hồi "+(stage.Channel==6&&stage.Shot.way=="special"?"đặc biệt":Styles[stage.Channel]);
        int materialNoteVersion=-1;
        string materialNoteLanguage,materialNote;
        DuelStage materialNoteStage;
        string MaterialNames()
        {
            if(materialNoteStage==stage&&materialNoteVersion==stage.MaterialVersion&&materialNoteLanguage==DuelLanguage.Code)
                return materialNote;
            var materials=stage.Materials;
            var names=new string[materials.Count];
            for(int i=0;i<names.Length;i++)
                names[i]=materials[i]<0?DuelLanguage.Exact("Lá úp"):db.Name(materials[i]);
            materialNote=string.Join("    +    ",names);
            materialNoteStage=stage;materialNoteVersion=stage.MaterialVersion;materialNoteLanguage=DuelLanguage.Code;
            return materialNote;
        }
        // A stack gets two lines. Keep the live values beside the rank and
        // code: the printed values on the face can already be out of date.
        void StackCaption(float y,string name,string detail,string values,Color accent)
        {
            float info=Width(detail,18,Face.Bold)+8,points=Width(values,29,Face.Count)+8;
            float want=Mathf.Max(Width(name,36,Face.Smash)+56,info+points+80);
            float span=Mathf.Clamp(want,488,isReview?784:1012);
            float fit=Mathf.Min(1,(span-80)/(info+points));
            info*=fit;points*=fit;
            float start=800-(info+points+32)*.5f;
            Box(R(800-span*.5f,y,span,108),C(0x040924,.969f),10);
            Mid(R(820-span*.5f,y+2,span-40,58),name,36,Ivory,Face.Smash,20);
            Mid(R(start,y+60,info,42),detail,18,accent,Face.Bold,14);
            Box(R(start+info+15,y+69,2,24),accent);
            Mid(R(start+info+32,y+60,points,42),values,29,Ivory,Face.Count,18);
        }
        void SummonCaption()
        {
            var cue=stage.Shot;
            int n=stage.Channel;float t=stage.ArtClock;
            var accent=Color.Lerp(StylesColor[n],Ivory,n==4?.42f:.16f);
            var card=db.cards[cue.id];
            string rank=card.style=="link"?"LINK "+card.level:card.style=="xyz"?"HẠNG "+card.level:"CẤP "+card.level;
            if(t<1.21f){
                float p=Mathf.Clamp01(t/.27f);
                HudAlpha=Mathf.Min(Mathf.Clamp01(t/.2f),Mathf.Clamp01((1.21f-t)/.15f));
                string title=SummonTitle.ToUpperInvariant();
                float cap=n==2?Mathf.Clamp(Width(title,24,Face.Smash)+56,248,552):492;
                var rect=R(800-cap*.5f,52-(1-p)*45,cap,n==2?48:62);
                if(n==2)Box(rect,Fade,6);else Border(rect,Fade,accent,8,2);
                Mid(Inset(rect,2),title,n==2?24:25,accent,Face.Smash,17);
                // Only visible faces contribute to the material readout.
                if(stage.Materials.Count>=2&&t<1.07f){
                    string list=MaterialNames();
                    // Leave the replay bar, its keyboard tip and the skip key
                    // clear, even when every material has a long name.
                    float words=Width(list,20,Face.Bold);
                    float width=Mathf.Clamp(words+48,320,2*(ReplayBar.x-816));
                    float rows=Mathf.Max(1,Mathf.Ceil(words/(width-32)));
                    HudAlpha=Mathf.Min(Mathf.Clamp01(t/.2f),Mathf.Clamp01((1.07f-t)/.15f));
                    var band=R(800-width*.5f,748,width,Mathf.Min(132,24+28*rows));
                    Box(band,Fade,8);
                    Text(R(band.x+12,band.y+4,width-24,band.height-8),list,20,Ivory,Face.Bold,TextAnchor.MiddleCenter,rows>1,13);
                }
                HudAlpha=1;
            }else if(t<3.07f){
                float p=Mathf.Min(Mathf.Clamp01((t-1.21f)/.25f),Mathf.Clamp01((3.07f-t)/.21f));
                float y=704+221*(1-p)*(1-p);
                var method=n==6&&cue.way=="special"?SummonTitle:Styles[n];
                var kind=card.style=="link"?rank:method.ToUpperInvariant()+"   /   "+rank;
                string detail=kind+"   /   "+card.original.code;
                string value="ATK "+stage.LiveAttack;
                if(card.style!="link")value+="      DEF "+stage.LiveGuard;
                if(stage.NameOnBand){}
                else if(n==2)StackCaption(y+12,card.Name,detail,value,accent);
                else{
                    // In a replay the plate ends before the transport bar.
                    float span=Mathf.Clamp(Width(card.Name,42,Face.Smash)+173,635,isReview?784:1012);
                    float x=800-span*.5f;
                    Box(R(x,y,span,142),C(0x040924,.969f),13);
                    Box(R(x+30,y+1,span-60,4),accent,2);
                    Racing(x+20,y+34,14,accent);
                    Racing(x+span-53,y+34,14,accent);
                    Mid(R(x+62,y+6,span-124,64),card.Name,42,Ivory,Face.Smash,20);
                    Mid(R(x+20,y+67,span-40,28),detail,17,accent,Face.Bold);
                    Mid(R(x+16,y+94,span-32,42),value,31,Ivory,Face.Count);
                }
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
        // Who played, what was left, and a crown for the winner. The own side is always on the left.
        void FinalPlate(int seat,float y)
        {
            var r=R(seat==0?452:808,y,340,64);
            bool won=Board.winner==seat;
            Box(r,Panel,4);
            var face=stage.Badge(seat);
            if(face)Picture(R(r.x+8,r.y+2,60,60),face);
            Text(R(r.x+76,r.y+4,204,26),DuelLanguage.DeckName(seat==0?match.home:match.away),17,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
            float unit=Mathf.Clamp(Width(DuelLanguage.Display("LP"),16,Face.Bold)+6,38,108);
            Text(R(r.x+76,r.y+32,unit,28),"LP",16,OwnerText(seat),Face.Bold,TextAnchor.MiddleLeft,false,12);
            Text(R(r.x+76+unit,r.y+28,204-unit,34),Board.sides[seat].lp.ToString(),29,won?Color.white:Pale,Face.Count,TextAnchor.MiddleLeft,false,18);
            if(won)Crown(new Vector2(r.xMax-34,r.center.y));
        }
        static void Crown(Vector2 c)
        {
            var peaks=new[]{new Vector2(-18,-9),new Vector2(-9,3),new Vector2(0,-15),new Vector2(9,3),new Vector2(18,-9)};
            for(int i=0;i<4;i++)Line(c.x+peaks[i].x,c.y+peaks[i].y,c.x+peaks[i+1].x,c.y+peaks[i+1].y,Sun,5);
            Line(c.x-18,c.y-9,c.x-14,c.y+9,Sun,5);Line(c.x+18,c.y-9,c.x+14,c.y+9,Sun,5);
            Box(R(c.x-16,c.y+6,32,8),Sun,2);
            for(int i=0;i<5;i+=2)Diamond(c.x+peaks[i].x,c.y+peaks[i].y-2,5,Ivory);
        }
        // Enter presses the coloured button, on the next repaint only.
        bool resultEnter;
        bool MainButton(Rect r,string label,Color tone,bool enabled,int size)
        {
            if(Button(r,label,tone,enabled,size,true))return true;
            if(!resultEnter||!enabled||Block||Event.current.type!=EventType.Repaint)return false;
            resultEnter=false;G.Touch?.Invoke();
            return true;
        }
        // The result stands where the half of the loser fell: above the cards that won, or below them.
        void ResultView()
        {
            // A room also has a deck to choose, so it stays in the middle.
            float top=NetworkMatch||Board.winner<0?248:Board.winner==0?24:464;
            bool whole=!stage.TableGone(0)&&!stage.TableGone(1);
            if(whole)Box(R(0,0,1600,900),C(0x020617,.4f));
            if(NetworkMatch){
                Box(R(0,192,1600,512),Alpha(Ink,.8f));
                Mid(R(445,204,710,28),DuelLanguage.Exact("VÁN")+" "+roomRound,17,Pale);
            }else if(whole)Box(R(0,top-24,1600,392),Alpha(Ink,.8f));
            string word=Board.winner==0?"BẠN THẮNG!":Board.winner==1?"THUA RỒI":"HÒA";
            // Taller than its letters, for the two marks over one capital.
            var area=R(300,top-24,1000,200);
            var level=GUI.matrix;
            G.Rotate(-4,area.center);
            Mid(R(area.x+7,area.y+8,area.width,area.height),word,96,Ink,Face.Title,32);
            Mid(area,word,96,Board.winner==0?Mint:Board.winner==1?Rose:Sun,Face.Title,32);
            GUI.matrix=level;
            // A completed chapter can still have a pending album credit.
            // Its dialogue and replay remain available while the proof waits.
            bool retryWin=FreeWinPending;
            bool notice=retryWin||winReceiptPending&&savedAtEnd&&episode>=0&&!isReview&&!NetworkMatch&&Board.winner==0;
            bool prize=episode>=0&&Board.winner==0&&!needsSave&&!notice;
            Mid(R(435,top+146,730,34),VictoryLabel(Board),23,Ivory,Face.Bold,15);
            if(!needsSave&&!notice){FinalPlate(0,top+184);FinalPlate(1,top+184);}
            if(NetworkMatch){NextRoundPanel();return;}
            bool story=episode>=0;
            if(needsSave&&!string.IsNullOrEmpty(saveIssue)){
                Text(R(442,top+184,717,64),saveIssue,17,Sun,Face.Bold,TextAnchor.MiddleCenter,true,13);
                if(MainButton(R(452,top+256,340,64),"Thử lưu kết quả",Sun,true,20))SaveGame();
                if(Button(R(808,top+256,340,64),"Rời không lưu"))Pop(Overlay.Abandon);
                return;
            }
            if(notice)Text(R(442,top+184,717,64),PendingWinMessage,17,Sun,Face.Bold,TextAnchor.MiddleCenter,true,13);
            if(prize){
                Picture(R(240,top+24,144,144),Award(episode));
                Text(R(180,top+176,264,48),Current.prize,18,Sun,Face.Bold,TextAnchor.UpperCenter,true,13);
            }
            // A card in the middle of the table can lie behind this line.
            if(paidGame==match)Outlined(R(435,top+328,730,32),PaidLine(),20,Sun,Face.Bold,min:13,verbatim:true);
            if(MainButton(R(452,top+256,340,64),story?(Board.winner==0?"XEM ĐOẠN KẾT":"THỬ LẠI"):"ĐẤU LẠI",Sun,true,23)){
                if(story)BeginLines(episode,Board.winner==0?1:2);
                else if(Training)RestartMatch(false);
                else if(RematchAllowed())OpenToss(()=>RestartMatch(true));
                return;
            }
            if(Button(R(808,top+256,166,64),retryWin?"Thử lưu kết quả":"Xem lại ván này")){
                if(retryWin)RetryFreeWin();else LoadReplay(match);
                return;
            }
            if(Button(R(982,top+256,166,64),"Về sảnh"))LeaveResult();
        }
        // The buttons of the result and Escape go the same way: ask first when something is not saved.
        void LeaveResult(){if(needsSave&&!string.IsNullOrEmpty(saveIssue)||FreeWinPending)Pop(Overlay.Abandon);else Home();}
    }
}
