using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A QA-only pointer and frame clock. All button events use the same hit tests,
    // native session, public snapshots, camera and sound cues as the desktop player.
    internal sealed partial class DuelClient
    {
        const int movieRate=30;
        bool recording,filmingMatch;
        float cursorOpacity;
        int tapFrame=-100,pressFrame=-100;
        Vector2 tip,tapAt;
        readonly List<string> segments=new List<string>();
        void Mark(string title)
        {
            segments.Add(frame.ToString(CultureInfo.InvariantCulture)+"\t"+title);
            Debug.Log("Movie • "+frame+" • "+title);
        }
        void RecordMovieFrame()
        {
            try{
                string Name(int n)=>n.ToString("D5",CultureInfo.InvariantCulture);
                // The test pointer presses while the screen is being drawn, and a screen that changes stops drawing there.
                // A mouse presses before that, so no player sees this frame. The places it offers next light up one frame later.
                // The film keeps the frame before both.
                if(frame>0&&frame-pressFrame is 0 or 1){File.Copy(Path.Combine(audit,Name(frame-1)+".jpg"),Path.Combine(audit,Name(frame)+".jpg"),true);sampleCount++;}
                else Snap(Name(frame),true);
                frame++;
                audioBus.CaptureFrame();
            }catch(Exception e){Fatal(e);}
        }
        void MovieCursor()
        {
            if(Event.current.type!=EventType.Repaint)return;
            float age=(frame-tapFrame)/6f;
            if(age>=0&&age<1f){
                float radius=Mathf.Lerp(11,42,1-(1-age)*(1-age));
                var a=tapAt+Vector2.right*radius;
                for(int n=1;n<=28;n++){
                    float r=n*(Mathf.PI*2/28);
                    var b=tapAt+new Vector2(Mathf.Cos(r),Mathf.Sin(r))*radius;
                    Line(a.x,a.y,b.x,b.y,Alpha(Sun,1-age),2.9f);
                    a=b;
                }
            }
            if(cursorOpacity<.001f)return;
            var p=tip+new Vector2(5,7);
            Diamond(p.x,p.y,21,Alpha(Ink,cursorOpacity));
            Diamond(p.x,p.y,16,Alpha(Ivory,cursorOpacity));
            Diamond(p.x,p.y,10,Alpha(Mint,cursorOpacity));
            Diamond(p.x,p.y,5,Alpha(Ink,cursorOpacity));
            Line(p.x+3,p.y+4,p.x+14,p.y+19,Alpha(Ink,cursorOpacity),7);
            Line(p.x+6,p.y+8,p.x+14,p.y+19,Alpha(Ivory,cursorOpacity),3);
        }
        // Cards the film has already stopped at. Null outside a filmed match.
        HashSet<int> readCards;
        // A viewer reads a card the first time it opens. Late in a long match nothing stops, so it stays under six minutes.
        IEnumerator ReadCard(int id)
        {
            if(readCards!=null&&frame<9600&&readCards.Add(id))yield return Frames(60);
        }
        IEnumerator Frames(int count)
        {
            for(int n=0;n<count;n++)yield return Drawn;
        }
        Vector2 Control(string label,int column=-1)
        {
            int i=controls.FindIndex(x=>x.label==label&&
                (column<0||column==0&&x.rect.center.x<800||column==1&&x.rect.center.x>=800));
            if(i<0)throw new InvalidOperationException("Movie missing control "+label+" at "+page+
                " • frame "+frame+" • "+string.Join(" | ",controls.ConvertAll(x=>x.label)));
            return controls[i].rect.center;
        }
        IEnumerator Follow(Vector2 target,string label,int travel=12,int hold=3,bool fade=true)
        {
            if(cursorOpacity<=0)tip=target+new Vector2(-69,39);
            var from=tip;
            // What it passes over stays dark. Only its goal lights up.
            G.Probe=noPointer;
            for(int k=1;k<=travel;k++){
                float u=k/(float)travel;
                tip=Vector2.Lerp(from,target,Mathf.SmoothStep(0,1,u))+Vector2.up*Mathf.Sin(u*Mathf.PI)*18;
                cursorOpacity=Mathf.Min(1,cursorOpacity+.2f);
                if(k==travel)G.Probe=target;
                yield return Drawn;
            }
            // A card in the hand takes a moment to rise. The ring then opens and closes on the screen that is pressed.
            yield return Frames((label.StartsWith("hand",StringComparison.Ordinal)?Mathf.Max(hold,8):hold)-4);
            tapFrame=frame;tapAt=target;
            yield return Frames(4);
            pressFrame=frame;
            G.ProbeClick=true;
            yield return Drawn;
            Verify(G.Consumed,"movie click "+label+" at "+frame);++clicks;
            if(fade){
                G.Probe=noPointer;
                for(int k=0;k<4;k++){cursorOpacity-=.25f;yield return Drawn;}
                cursorOpacity=0;
            }else yield return Drawn;
        }
        IEnumerator ShowControl(string label,int column=-1,int travel=12,int hold=3,bool fade=true)
            =>Follow(Control(label,column),label,travel,hold,fade);
        IEnumerator ShootClip(int index,bool useButton=false)
        {
            var clip=reel.clips[index];
            Mark(clipTitles[index]+" · "+clip.label);
            if(useButton)yield return ShowControl(clipTitles[index]);
            else {PlayClip(index);yield return Drawn;}
            Verify(isReview&&archivePick==index,"correct clip");
            for(int k=0;k<1800&&(playingReplay||stage.Busy);k++)yield return Drawn;
            Verify(!stage.Busy&&Board.rev==endStep&&stage.AtRest,"complete clip "+index);
            yield return Frames(Board.Over?23:8);
        }
        IEnumerator FilmWayIn()
        {
            // Use the normal lobby and the same legal input path as the player audit.
            // Only the seed and which legal action to click come from the test.
            filmingMatch=true;
            // Five turns with a win, a Remix, a Link and a chain of three.
            seedForTest=994;
            Mark("Sảnh chính");
            yield return Frames(42);
            yield return Press("ĐẤU TỰ DO");
            Verify(page==Place.Setup,"free duel lobby");
            Mark("Chọn bộ bài");
            if(!curatedMatch)yield return Press(FullArtLabel);
            yield return Frames(90);
            yield return Press("VÀO TRẬN");
            Verify(page==Place.Toss,"coin before the deal");
            Mark("Tung đồng xu");
            yield return Frames(60);
            yield return Press(CoinSides[0]);
            for(int i=0;i<150&&!CoinLanded;i++)yield return Drawn;
            Verify(CoinLanded&&toss.chooser==0,"winning coin toss");
            yield return Frames(75);
            yield return Press("ĐI TRƯỚC");
            yield return TossEnds(0);
            Mark("Mở bàn và chia bài");
            for(int i=0;i<300&&dealing;i++)yield return Drawn;
            Verify(!dealing,"the first deal ends");
        }
        // Every way from a menu to the table, and nothing of the matches themselves.
        IEnumerator EntryMovie()
        {
            yield return FilmWayIn();
            yield return Frames(70);
            Home();Mark("Vào thẳng một tập");
            yield return Frames(24);
            yield return Press("Danh sách tập");
            yield return Frames(40);
            yield return Press("Vào thẳng trận");
            for(int i=0;i<300&&(page!=Place.Arena||dealing);i++)yield return Drawn;
            Verify(page==Place.Arena&&!dealing,"a chapter opens at the table");
            yield return Frames(50);
            Home();yield return Drawn;
            Mark("Chơi tiếp ván đã lưu · giảm chuyển động");
            profile.reduced=true;
            yield return Frames(24);
            LoadGame("chapter");
            for(int i=0;i<300&&(page!=Place.Arena||dealing);i++)yield return Drawn;
            Verify(page==Place.Arena&&!dealing,"a saved match opens at the table");
            yield return Frames(50);
            filmingMatch=false;
        }
        IEnumerator FullMatchMovie()
        {
            yield return FilmWayIn();
            readCards=new HashSet<int>();
            int turn=0,answers=0;
            while(!showResult){
                Verify(frame<18000&&Board.rev<1000,"bounded match recording");
                var seen=stage.Current(Board);
                if(!seen.Over&&seen.turn!=turn){
                    turn=seen.turn;
                    Mark("Lượt "+turn+(seen.active==0?" · Bạn":" · Đối thủ"));
                }
                if(!canPlay||moveSave!=null||SkippedReply>=0){yield return Drawn;continue;}
                yield return Frames(12);
                if(!canPlay||showResult||SkippedReply>=0)continue;
                PrepareAsk();
                int n=Engine.Hint(),rev=Board.rev;
                Verify(n>=0&&n<Picks.Length,"legal advice at "+rev);
                var want=Picks[n];
                yield return PressPick(n,"",false);
                for(int k=0;k<45&&Board.rev==rev;k++)yield return Drawn;
                Verify(Board.rev>rev&&LastAnswer(rev) is int got&&(got==n||SamePick(got,want,lastPicks)),
                    "recorded click at "+rev);
                answers++;
            }
            Verify(Board.Over&&answers>0,"match played to completion");
            Mark("Kết quả");
            yield return Frames(90);
            Debug.Log("Full match PASS • "+turn+" turns • "+answers+" decisions • "+Board.reason);
            filmingMatch=false;readCards=null;
        }

        IEnumerator FilmSearch(string code)
        {
            // Simulate entering a query through the catalogue's usual filter.
            for(int i=0;i<=code.Length;i++){
                libraryRoom.SearchForMovie(code.Substring(0,i));
                yield return Frames(5);
            }
            yield return Frames(22);
            Verify(controls.Exists(c=>c.label==code),"search result "+code);
        }

        IEnumerator AlbumMovie()
        {
            Mark("Mở kho bài");
            yield return Frames(32);
            yield return Demonstrate("Kho bài");
            Verify(page==Place.Library&&examples.Count==db.Playable,"complete album in Windows player");
            yield return Frames(40);
            Mark("Tìm Lật Kèo Vương");
            yield return FilmSearch("LK-E4");
            yield return Demonstrate("Phóng to");
            int id=db.Id("LK-E4");
            Verify(libraryRoom.Showing(id),"selected fusion card");
            yield return Frames(58);
            Mark("Xem ví dụ trên sân");
            yield return Demonstrate("Xem trên sân");
            Verify(FromAlbum&&exampleId==id,"open extra-deck example");
            for(int k=0;k<1800&&(playingReplay||stage.Busy);k++)yield return Drawn;
            Verify(!playingReplay&&!stage.Busy&&Board.rev==endStep&&stage.AtRest,"complete example");
            yield return Frames(38);
            yield return Demonstrate("Về chi tiết lá");
            Verify(libraryRoom.Showing(id),"restore selected card");
            yield return Demonstrate("Về kho bài");
            Mark("Bốn bộ đủ ảnh");
            yield return Demonstrate("Tủ bộ bài");
            Verify(libraryRoom.ReviewedShelf,"default free duel shelf");
            yield return Frames(147);
            yield return Demonstrate("Mở bộ "+db.curated[0].deck.name);
            Mark("Thêm lá thứ 41 vào bộ chính");
            yield return FilmSearch("SV-11");
            Verify(libraryRoom.ValidMovieDeck(40),"untouched starter");
            var starter=libraryRoom.Draft;
            yield return Demonstrate("+ Thêm");
            Verify(libraryRoom.ValidMovieDeck(41)&&libraryRoom.HasDraft,"41st card in the editor");
            yield return Frames(48);
            Mark("Thử tay đầu từ 41 lá");
            yield return Demonstrate("Rút thử 5 lá");
            Verify(libraryRoom.ShowingSample(0)&&libraryRoom.FullyIllustratedHand,"five illustrated cards from the edited deck");
            yield return Frames(54);
            yield return Demonstrate("sample/4");
            yield return Frames(42);
            yield return Demonstrate("Quay lại");
            Mark("Hoàn tác về 40 lá");
            yield return Demonstrate("Hoàn tác");
            Verify(!libraryRoom.HasDraft&&libraryRoom.Draft==starter&&libraryRoom.ValidMovieDeck(40),"restore starter");
            yield return Frames(50);
        }

        IEnumerator AcademyMovie()
        {
            // Play two beginner lessons and jump to the reply sequence
            // as a new learner. Unlike the fast audit, let every scene finish.
            filmingMatch=true;
            Mark("Sảnh · Hướng dẫn chơi");
            yield return Frames(48);
            yield return Press("HƯỚNG DẪN CHƠI");
            foreach(int lesson in new[]{0,1,12}){
                if(lesson==12){
                    Mark("Lộ trình · Chọn bài nâng cao");
                    yield return Demonstrate("Nâng cao");
                    yield return Frames(35);
                    yield return Demonstrate("Bài 13");
                    yield return Frames(84);
                    yield return Demonstrate("VÀO BÀI HỌC");
                }
                Verify(studying&&page==Place.Arena&&studyPick==lesson,"open selected lesson");
                var item=CurrentStudy;
                int shown=-1;
                while(page==Place.Arena){
                    Verify(frame<3600,"lesson recording stalled");
                    if(!canPlay||packet.auto||!isHint||studyEnding){yield return Drawn;continue;}
                    int step=studyStep,rev=Board.rev;
                    if(shown!=step){
                        Verify(step==shown+1,"no lesson step skipped");
                        shown=step;
                        Mark("Bài "+(lesson+1)+" · "+DuelLanguage.Display(Exercise.goal));
                        yield return Frames(122);
                        if(item.key=="chain"&&shown==1){
                            Mark("Xem chuỗi · Ba lá chờ giải quyết");
                            yield return Demonstrate("Xem chuỗi");
                            yield return Frames(118);
                            Verify(overlay==Overlay.Chain&&Board.chain.Length==3,"show three pending links");
                            yield return Demonstrate("Về bàn đấu");
                            yield return Frames(55);
                        }
                    }else yield return Frames(32);
                    Verify(isHint&&canPlay&&Board.rev==rev&&packet.hint>=0,"learner still has control");
                    if(FreeTurn)yield return Press(PickLabel(packet.hint));
                    else yield return PressPick(packet.hint,"study",false);
                    for(int i=0;i<180&&page==Place.Arena&&Board.rev==rev&&!studyEnding;i++)yield return Drawn;
                    Verify(page!=Place.Arena||Board.rev!=rev||studyEnding,"lesson accepted the highlighted move");
                }
                Verify(page==Place.Academy&&studySummary&&StudyDone(item)&&shown+1==item.turns.Length,
                    "all lesson steps completed");
                Mark("Hoàn thành · "+DuelLanguage.Display(item.title));
                yield return Frames(108);
                if(lesson==0)yield return Press("BÀI TIẾP THEO");
            }
            filmingMatch=false;
        }
        IEnumerator Movie()
        {
            string take=Option("-duelTake")??"demo";
            profile.shortEffects=profile.reduced=profile.muted=false;profile.coach=true;
            opener=0;profile.home=db.Preset("meo");profile.away=db.Preset("ai-hoi");
            profile.difficulty=1;profile.familiar=0;profile.neon=take!="demo"&&take!="menus"&&take!="candidates"&&take!="themes"&&take!="book"&&take!="controls";profile.skin=0;Apply();
            stage.PrintsOnly=true; // Never include private local files in a demo export.
            // These takes cut straight to a duel. Let both halves finish loading and
            // the cat's initial greeting settle before starting either recording clock.
            if(take is "impact" or "festival" or "effects" or "showcase"){
                float ready=uiTime;
                for(int i=0;i<300&&uiTime-ready<.60f;i++){
                    yield return Drawn;
                    if(stage.Cutting)ready=uiTime;
                }
                Verify(!stage.Cutting&&uiTime-ready>=.60f,"table ready before first probe");
            }
            audioBus.BeginCapture(movieRate);
            recording=true;
            if(take=="match")yield return FullMatchMovie();
            else if(take=="menus")yield return MenuTour();
            else if(take=="entry")yield return EntryMovie();
            else if(take=="feedback")yield return FeedbackTour();
            else if(take=="themes")yield return ThemeTour();
            else if(take=="book")yield return BookTour();
            else if(take=="candidates")yield return CandidateTour();
            else if(take=="album")yield return AlbumMovie();
            else if(take=="academy")yield return AcademyMovie();
            else if(take=="chain")yield return ChainTest();
            else if(take=="controls")yield return InteractionTest();
            else if(take=="companions")yield return CompanionMovie();
            else if(take=="ornaments")yield return SceneryMovie();
            else if(take=="foils")yield return FoilReel(true);
            else if(take=="showcase")yield return ShowcaseMovie();
            else if(take=="impact"||take=="festival")yield return ImpactMovie(take=="festival");
            else{
                if(take=="effects"){
                    yield return RecordProbe("hit-heavy","Mướp đỡ đòn · 3.200 công");
                    profile.neon=true;profile.skin=1;
                    profile.familiar=2;
                    yield return RecordProbe("heal","Hồi phục nửa sân · 300 lên 1.700 Điểm sống");
                    profile.neon=true;profile.skin=0;profile.familiar=0;
                }
                for(int i=0;i<clipTitles.Length;i++)yield return ShootClip(i);
            }
            recording=false;
            audioBus.EndCapture(Path.Combine(audit,"audio.wav"));
            File.WriteAllLines(Path.Combine(audit,"chapters.tsv"),segments);
            Verify(frame==sampleCount&&frame>movieRate,"movie frame count");
            Debug.Log("Movie PASS • "+take+" • "+frame+" frames • "+clicks+" controls");
        }
    }
}
