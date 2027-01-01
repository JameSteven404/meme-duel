using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly Vector2 noPointer=new Vector2(1,1);
        int clicks;
        uint? seedForTest;
        IEnumerator HitPoint(Vector2 at,string label)
        {
            if(filmingMatch){yield return Follow(at,label,10,5);yield break;}
            G.Probe=at;
            G.ProbeClick=true;
            yield return Drawn;
            if(!G.Consumed){
                Snap("unclicked");
                throw new InvalidOperationException("Click missed "+label+" at "+at+" page="+page+" over="+overlay);
            }
            ++clicks;
            G.Probe=noPointer;
            yield return Drawn;
        }
        // A double click: the second press comes down where the first one may have put something else.
        IEnumerator HitTwice(Vector2 at,string label)
        {
            yield return HitPoint(at,label);
            probeRepeat=true;
            yield return HitPoint(at,label+" again");
            probeRepeat=false;
        }
        IEnumerator Press(string label,int column=-1,bool prefix=false)
        {
            var i=controls.FindLastIndex(x=>(prefix?x.label.StartsWith(label,StringComparison.Ordinal):x.label==label)&&
                (column<0||column==0&&x.rect.center.x<800||column==1&&x.rect.center.x>=800));
            // The ways out of a phase open on the phase disc, the wide view in the pause sheet.
            if(i<0&&page==Place.Arena&&overlay==Overlay.None&&!PhaseMenu){
                bool way=SealReady&&(NextPhase()>=0&&PickLabel(NextPhase())==label||Verb("end")>=0&&PickLabel(Verb("end"))==label);
                if(way||label=="Góc toàn sân"){
                    yield return HitPoint(way?Seal:Gear.center,way?"phase disc":"menu");
                    yield return Press(label);yield break;
                }
            }
            if(i<0){
                Snap("missing");
                throw new InvalidOperationException("Control unavailable • "+label+" page="+page+" popup="+overlay+
                    " rev="+(Board?.rev??-1)+" busy="+(stage.Busy?"true":"false"));
            }
            yield return HitPoint(controls[i].rect.center,label);
            // A match opens only once its page is covered.
            while(passage?.enter!=null)yield return Drawn;
        }
        IEnumerator WaitForHuman(bool allowResult=true)
        {
            for(int k=0;k<9000;k++){
                if((canPlay && !stage.Busy && moveSave==null) || (allowResult && showResult)){yield return Drawn;yield break;}
                yield return Drawn;
            }
            throw new Exception("Did not return to player on move "+Board.rev);
        }
        IEnumerator CheckAlbum()
        {
            libraryRoom.CheckQueries();
            yield return Drawn;
            yield return Press("Phóng to");
            Snap("printInfo");
            yield return Press("Lật lá");yield return Press("Lật lá");
            yield return Press("Lá phối hợp");
            libraryRoom.CheckConnections();
            Snap("affinity");
            yield return Press("Cùng MM-01",-1,true);
            libraryRoom.CheckQueries();
            yield return Drawn;
        }
        IEnumerator ClickTest()
        {
            yield return Press("Kho bài");
            Verify(page==Place.Library,"enter collection");Snap("library");
            yield return CheckAlbum();
            yield return Press("Chờ ảnh",-1,true);Snap("filter");
            yield return Press("Căn ảnh");
            Verify(framer!=null&&framer.IsWaiting,"edit waiting art from filtered collection");
            yield return Press("Trước");
            yield return Press("Chờ ảnh",-1,true);
            yield return Press("MM-01");
            yield return Press("Căn ảnh");
            Verify(framer.id==db.Id("MM-01"),"edit correct print");
            yield return Press("+");
            yield return Press("Ẩn lưới");Snap("edit");
            yield return Press("LƯU ẢNH");
            Verify(prints.Customized(db.Id("MM-01")),"store crop");
            yield return Press("Căn ảnh");yield return Press("Đặt lại");
            yield return Press("KHÔI PHỤC BẢN IN");
            Verify(!prints.Customized(db.Id("MM-01")),"reset crop");
            yield return Press("Ghim lá");yield return Press("Về kho bài");
            yield return Press("SỬA BỘ");Snap("editdeck");
            yield return Press("Lưu bản sao");yield return Press("Tủ bộ bài");Snap("shelf");
            Back();yield return Drawn;
            if(page==Place.Library){Back();yield return Drawn;}
            if(page==Place.Library){Back();yield return Drawn;}
            Verify(page==Place.Home,"return from collection");
            yield return Press("Linh thú");
            yield return Press("Thử Yuzu");
            yield return Press(DuelStage.AllDecor||Won(0)?"CHỌN YUZU":"Xem cách mở");
            int equipped=profile.familiar;
            if(DuelStage.AllDecor||Won(0))Verify(equipped==2,"use companion");
            else{
                Verify(page==Place.Themes&&equipped!=2&&pendingOutfit==null,"locked companion remains a preview");
                Back();yield return Drawn;
                Verify(page==Place.Mascots,"back to the companion room");
            }
            yield return Press("Đấu tự do");
            Verify(curatedMatch,"wardrobe keeps the new player default");
            yield return Press(StockLabel);
            yield return Press("Bộ của máy");yield return Press("deck 0");
            yield return Press("Bộ của bạn");yield return Press("deck 6");
            yield return Press("Cao thủ");
            Verify(profile.difficulty==2,"expert level");Snap("expert");
            yield return Press("Chiến thuật");
            Verify(profile.difficulty==1,"tactician level");Snap("tactics");
            yield return Press("Tập sự");
            Verify(profile.difficulty==3&&profile.away==0&&profile.home==6,"setup");
            Snap("easy");
            seedForTest=105;
            yield return Press("VÀO TRẬN");
            Verify(page==Place.Arena&&!isReview&&match.level==3&&Board.rev==0,"new duel");
            Verify(Journal.Read<Profile>("player").difficulty==3,"remember difficulty on entry");
            for(int k=0;k<180&&dealing&&dealClock<1;k++)yield return Drawn;
            if(dealing){Snap("deal");yield return Press("Bỏ qua   [Space]");}
            yield return WaitForHuman();
            yield return Press("Tạm dừng");yield return Press("Cài đặt");
            yield return Press("Đã xong");
            yield return Press("TIẾP TỤC");
            Verify(overlay==Overlay.None&&profile.skin==0,"pause and settings");
            yield return Press("Bộ phụ");Snap("extra");yield return Press("Quay lại");
            yield return Press("Nhật ký");yield return Press("Quay lại");
            int count=0,saved=-1;bool cut=false;
            while(!showResult&&count<450){
                yield return WaitForHuman();
                if(showResult)break;
                if(saved==-1&&Board.rev>=1){
                    saved=Board.rev;
                    string state=JsonUtility.ToJson(packet.view);
                    yield return Press("Tạm dừng");
                    yield return Press("LƯU VÀ VỀ SẢNH");
                    Verify(Journal.Has("table")&&page==Place.Home,"saved to home");
                    yield return Press("TIẾP TỤC ĐẤU TỰ DO");
                    Verify(match.level==3&&Board.rev==saved&&JsonUtility.ToJson(packet.view)==state,"resume exact state and level");
                }
                int revision=Board.rev;
                int advice=Engine.Hint();
                yield return Press("Gợi ý nước đi   [H]");
                Verify(advice>=0&&isHint,"valid tactical suggestion");
                if(count==1)Snap("hint");
                // The first answers are real presses. The rest of the match only has to end.
                if(count<24){GUIReset();yield return Drawn;PrepareAsk();yield return PressPick(advice,"",false);yield return Drawn;}
                else Answer(advice);
                Verify(Board.rev>revision,"click advanced engine");
                if(!cut&&stage.Spotlight){
                    for(int j=0;j<300&&stage.Spotlight&&stage.Elapsed<2.02f;j++)yield return Drawn;
                    if(stage.Spotlight){cut=true;Snap("cutin");yield return Press("Bỏ qua   [Space]");Verify(!stage.Spotlight,"skip ends the scene");}
                }
                if(count==2){
                    if(stage.Busy)stage.CancelScene();
                    yield return Drawn;
                    yield return Press("Tạm dừng");yield return Press("Cài đặt");
                    yield return Press("Giảm chuyển động");yield return Press("Đã xong");yield return Press("TIẾP TỤC");
                }
                count++;
            }
            Verify(count<450&&showResult&&Board.Over&&Journal.Has("last")&&saved>0,"finish from real controls");
            Snap("result");
            var goal=Board.winner;
            yield return Press("Xem lại ván này");
            Verify(isReview&&playingReplay&&Board.rev<=1,"watch last game");
            yield return Press("Tạm dừng");
            Verify(!playingReplay,"pause replay");
            yield return Press("Sau");
            int step=Board.rev;
            yield return Press("Trước");
            Verify(step>0&&Board.rev<step,"step back");
            yield return Press("Khoảnh khắc khác");
            Verify(page==Place.Archive&&!isReview,"return to archive");Snap("archive");
            yield return Press("Ván đã chơi");
            Verify(recorded.Count==1&&recorded[0].outcome==goal,"recent shelf stores one record");
            Snap("recorded");
            var priorDraw=G.Drawn;
            bool captionDrawn=false,captionClear=true;
            try{
                G.Drawn=(source,text,r,style)=>{
                    priorDraw?.Invoke(source,text,r,style);
                    if(source!="PHÁT LẠI"||r.y>100||G.HudAlpha<=0)return;
                    captionDrawn=true;
                    captionClear&=GUI.color.a+.01f>=G.HudAlpha;
                };
                yield return Press("Ván 1");
                yield return Drawn;
            }finally{G.Drawn=priorDraw;}
            Verify(captionDrawn&&captionClear,"turn tint leaves replay title as opaque as the HUD");
            Snap("record-start");
            Verify(page==Place.Arena&&playingReplay&&ReplayName==RecordingTime(recorded[0]),"play selected recording with its own timestamp");
            for(int k=0;k<900&&Board.rev<endStep;k++)Step(1);
            stage.CancelScene();yield return Drawn;
            Verify(Board.Over&&Board.winner==goal&&!stage.Busy,"replay final result");
            Snap("archive-end");
            // The labels come from the actual repaint. Exercise the final
            // hold while the next automatic update has not yet run.
            Verify(CanRestartReplay,"single replay ready to restart");
            playingReplay=true;wait=.34f;
            yield return Press("Xem lại");
            Verify(isReview&&playingReplay&&!replayFrozen&&Board.rev==clipStart,"one click restarts the final hold");
            Snap("restarted");
            yield return Press("Khoảnh khắc khác");
            yield return Press("Trước");
            Verify(page==Place.Home&&!freePending&&profile.familiar==equipped,"completed slot");
            for(int chapter=0;chapter<8;chapter++)for(int mine=0;mine<DuelFamiliar.Count;mine++){
                int rival=StoryRival(mine,chapter);
                Verify(rival!=mine&&DuelFamiliar.Valid(rival)&&!Array.Exists(season.episodes,e=>
                    Array.Exists(e.intro,s=>s.StartsWith(DuelStage.Names[rival]+"|",StringComparison.Ordinal))||
                    Array.Exists(e.win,s=>s.StartsWith(DuelStage.Names[rival]+"|",StringComparison.Ordinal))),
                    "nobody of the story sits opposite: episode "+(chapter+1)+", "+DuelStage.Names[mine]+" meets "+DuelStage.Names[rival]);
            }
            yield return Press("Danh sách tập");
            yield return Press("VÀO TẬP 1");
            for(int k=0;k<20&&!deciding;k++)yield return Press("Tiếp lời");
            Verify(deciding&&part==0,"story choice");
            Snap("dialog");
            yield return Press(Current.b);
            yield return Press("Vào trận");
            FinishMoveSave();
            Verify(page==Place.Arena&&episode==0&&match.level==0&&match.answer==2&&Journal.Read<MatchFile>("chapter").answer==2,"start story");
            Verify(match.rival==StoryRival(match.mine,0)&&companions[1]==match.rival,"the far seat of the first episode");
            EndDeal();yield return WaitForHuman(false);
            yield return Press("Tạm dừng");yield return Press("LƯU VÀ VỀ SẢNH");
            queuedAnswer=1; // stale value from another game, as after a program restart
            yield return Press("TIẾP TỤC CÂU CHUYỆN");
            Verify(queuedAnswer==2&&match.answer==2,"choice survives reopening");
            yield return Press("Tạm dừng");yield return Press("Đấu lại từ đầu");
            yield return Press("Chơi ván mới");
            Verify(match.answer==2&&Board.rev==0,"choice survives restart");
            for(int k=0;k<12&&Board.winner!=0;k++){
                if(k>0){RestartMatch(true);EndDeal();}
                yield return PlayHints(k==0);
            }
            Verify(Board.winner==0&&showResult&&profile.unlocked==1,"new player reaches chapter 2");
            Snap("chapter1");yield return Press("XEM ĐOẠN KẾT");
            Verify(dialogue[0]==Current.echo[1]&&(profile.choiceFlags&1)==1,"answer B acknowledged");
            Snap("echo");for(int i=0;page==Place.Lines&&i<30;i++)yield return Press("Tiếp lời");
            Verify(page==Place.Chapters&&chaptersPick==1,"new chapter visible");
            Snap("firstwin");
            Verify(!controls.Exists(c=>c.label=="XEM ĐOẠN KẾT"),"no ending before the win");
            yield return Press("Tập 1");yield return Drawn;Snap("won-episode");
            yield return Press("XEM ĐOẠN KẾT");
            Verify(page==Place.Lines&&part==1&&dialogue[0]==Current.echo[1],"the ending again, with the answer given then");
            for(int i=0;page==Place.Lines&&i<30;i++)yield return Press("Tiếp lời");
            Verify(page==Place.Chapters&&chaptersPick==0&&overlay==Overlay.None,"back at the same episode");
            yield return Press("Tập 2");
            yield return Press("Kỷ vật   ",-1,true);
            Verify(overlay==Overlay.Souvenirs&&tokenPick==0&&PrizeCount()==1,"first prize");
            Snap("earned");
            yield return Press("Kỷ vật 8");
            Verify(tokenPick==7&&!Won(tokenPick),"locked prize");
            yield return Press("Kỷ vật 1");
            yield return Press("Đeo khi vào trận");Snap("worn");
            Verify(profile.badge==1&&Journal.Read<Profile>("player").badge==1,"equip and save");
            yield return Press("Về danh sách tập");
            yield return Press("Vào thẳng trận");
            Verify(episode==1&&match.answer==0,"skipping dialogue");
            EndDeal();yield return WaitForHuman(false);Snap("badge");
            yield return Press("Tạm dừng");yield return Press("LƯU VÀ VỀ SẢNH");
            yield return Press("TIẾP TỤC CÂU CHUYỆN");
            Verify(episode==1&&Board.rev==0&&profile.badge==1,"continue with badge");
            Debug.Log("Click PASS • "+clicks+" controls • free result="+goal+" hands="+count+" • chapter 1 win");
        }
        // Follows every hint to the end of the match.
        IEnumerator PlayHints(bool photos=false)
        {
            int shown=0;
            for(int k=0;!showResult;k++){
                Verify(k<20000&&Board.rev<4000,"finite game");
                if(human&&canPlay&&SkippedReply<0){
                    if(photos&&shown<2){Hint();yield return Drawn;yield return Drawn;Snap("coach"+shown++);}
                    Answer(Engine.Hint());
                }
                stage.CancelScene();wait=0;waitingForSeal=false;
                yield return Drawn;
            }
        }
        IEnumerator LongTest()
        {
            // Fast-forward the same C# move handlers and native DLL. Render and inspect
            // a representative subset; the click and clip tests cover wall-clock timing.
            int played=0,hints=0,restored=0,chains=0,steps=0,won=0,lost=0,draws=0;
            var acts=new HashSet<string>();
            var cues=new HashSet<string>();
            var counts=new List<string>{"scenario,home,away,difficulty,first,winner,turn,answers,reason"};
            var decks=db.decks.Length;
            int runs=int.TryParse(Option("-rounds"),out var groups)?Mathf.Clamp(groups,1,6):1;
            profile.shortEffects=false;
            for(int run=0;run<8+3*decks*runs;run++){
                bool story=run<8;
                int free=Math.Max(0,run-8);
                profile.home=story?db.Preset("meo"):free%decks;
                profile.away=(free*11+5+free/decks)%decks;
                opener=story?0:(free/decks+free)%2;
                profile.difficulty=story?1:new[]{3,1,2}[free/decks%3];
                profile.reduced=run%5==1;
                profile.neon=true;profile.skin=run%DuelStage.FieldCount;profile.familiar=run%DuelFamiliar.Count;profile.custom=null;
                seedForTest=unchecked((uint)(53511619+free*313721));
                StartGame(story?run:-1,true);EndDeal();
                Verify(page==Place.Arena&&Board.rev==0&&!isReview,"fresh match "+run);
                Verify(match.level==(story&&run<2?0:profile.difficulty),"match difficulty "+run);
                Verify(Board.sides[1].hand.Length>=5&&Board.sides[0].hand.Length>=5,"initial hand");
                // A chapter may be lost. Following the hints has to win it within a few tries.
                for(int tries=1;;tries++){
                    int stuck=0;
                    while(!Board.Over){
                        stage.CancelScene();wait=0;waitingForSeal=false;
                        int rev=Board.rev;
                        Verify(rev<4000,"finite game");
                        Verify(Array.TrueForAll(Board.sides[1].hand,x=>x==-1),"private hand");
                        if(rev>0&&steps%97==0){
                            FinishMoveSave();
                            var tape=Journal.Read<MatchFile>(ActiveFile);
                            Verify(tape.tape.Length==rev&&tape.level==match.level&&tape.episode==episode,"the file holds every answer");
                            Verify(JsonUtility.ToJson(Engine.Resume(tape.tape).view)==JsonUtility.ToJson(packet.view),"identical resume");
                            restored++;
                        }
                        if(human&&canPlay&&SkippedReply<0){
                            for(int i=0;i<Picks.Length;i++){acts.Add(packet.view.ask.kind+"/"+Picks[i].act);Verify(PickLabel(i).Length>0,"a name for "+Picks[i].act);}
                            Hint();Verify(isHint,"a hint at "+rev);hints++;
                            Answer(Engine.Hint());
                        }else Advance(1);
                        if(Board.rev==rev){Verify(++stuck<3000,"the match goes on from "+rev);yield return Drawn;continue;}
                        stuck=0;steps++;
                        if(Board.resolution.Length>1)chains++;
                        foreach(var e in Board.cues)cues.Add(e.kind);
                        FinishMoveSave();
                        Verify(!needsSave&&saveIssue==null&&match.tape.Length==Board.rev,"durable save rev "+Board.rev);
                        if(steps%29==0)yield return Drawn;
                    }
                    stage.CancelScene();wait=0;waitingForSeal=false;Advance(.1f);
                    Verify(showResult&&stage.AtRest,"result visible");
                    if(!story||Board.winner==0){if(story)Debug.Log("Chapter "+(run+1)+" won at try "+tries);break;}
                    Verify(tries<12,"chapter "+(run+1)+" can be won with the hints");
                    ulong lastSeed=match.tape.seed;
                    BeginLines(episode,2);TalkNext();EndDeal();
                    Verify(page==Place.Arena&&Board.rev==0&&match.tape.seed!=lastSeed&&
                        CompatibleSlot("chapter",match),"loss dialogue deals a new chapter hand");
                }
                if(story)Verify((profile.completed&(1<<run))!=0,"walkthrough "+run);
                var end=Journal.Read<MatchFile>("last");
                var view=Engine.Review(end.tape,end.tape.Length);
                Verify(view.state.winner==Board.winner&&view.state.reason==Board.reason,"recorded result");
                if(Board.winner==0)won++;else if(Board.winner==1)lost++;else draws++;
                counts.Add(string.Join(",",story?"ep"+(run+1):"free",end.tape.decks[0].id,end.tape.decks[1].id,
                    match.level,match.first,Board.winner,Board.turn,Board.rev,Board.reason.Replace(",", " ")));
                if(story||run==decks||run%41==0){
                    yield return Drawn;Snap("result"+run);
                }
                played++;
                Home();
                if(run%15==0){yield return Drawn;Debug.Log("Progress games="+played+" steps="+steps);}
            }
            Verify(profile.completed==255&&profile.unlocked==7,"all story chapters available");
            Verify(won>0&&lost>0&&chains>0&&restored>0,"win/loss/response/resume");
            RefreshRecordings();
            Verify(recorded.Count==RecordLimit&&invalidRecords==0,"twelve available recordings");
            for(int i=1;i<recorded.Count;i++)Verify(recorded[i-1].closedUtc>recorded[i].closedUtc,"unique descending history");
            Change(Place.Archive);clipPage=RecordingShelf;yield return Drawn;yield return Drawn;Snap("records");
            yield return Press("Ván 2");
            Verify(isReview&&match==recorded[1]&&ReplayName==RecordingTime(recorded[1]),"second recording uses its own timestamp");
            Snap("record-two");
            ExitReview();
            Verify(recordingCaption==null,"leaving the shelf clears the caption");
            File.WriteAllLines(Path.Combine(audit,"matches.csv"),counts);
            Change(Place.Chapters);chaptersPick=7;yield return Drawn;yield return Drawn;Snap("unlocked");
            Home();BeginLines(7,1);Back();
            Verify(page==Place.Chapters&&overlay==Overlay.Souvenirs,"leaving the last ending early shows the prizes, too");ClosePopup();
            Home();BeginLines(7,1);while(page==Place.Lines)TalkNext();
            Verify(page==Place.Chapters&&overlay==Overlay.Souvenirs&&tokenPick==7&&PrizeCount()==8,"the last ending shows every prize");
            yield return Drawn;yield return Drawn;Snap("trophies");ClosePopup();
            BeginLines(7,1);while(page==Place.Lines)TalkNext();
            Verify(page==Place.Chapters&&overlay==Overlay.None,"seen again, it only returns to the list");
            Debug.Log("Long PASS • games="+played+" steps="+steps+" hints="+hints+" loads="+restored+
                " chains="+chains+" wins="+won+" losses="+lost+" draws="+draws);
            Debug.Log("Action coverage • "+string.Join(", ",acts));
            Debug.Log("Events • "+string.Join(", ",cues));
        }
    }

    internal sealed partial class CollectionRoom
    {
        internal void CheckFirstShelf()
        {
            if (results.Count!=db.Playable||isEditor)throw new Exception("Default shelf hides cards");
            for(int n=0;n<18;n++){
                int id=results[n];
                if (counts[id]==0||!prints.Matched(id)||prints.Pending(id))
                    throw new Exception("Unexpected cat shelf entry "+n+": "+db.Name(id));
            }
        }

        internal void CheckQueries()
        {
            var off = new System.Collections.Generic.List<string>();
            void Find(string text, int count)
            {
                query = text;
                Filter();
                if(results.Count != count) off.Add(text + " " + results.Count + "/" + count);
            }
            if (affinity >= 0) throw new Exception("Affinity filter did not clear");
            Find("TUNER", 27); Find("Pendulum", 0);
            Find("Phép liên tục", 50); Find("bay lien tuc", 23);
            Find("LINK", 29); Find("đồng bộ", 24); Find("synchro", 24);
            Find("Link 3", 10); Find("Xyz 4", 15); Find("thang", 15);
            Find("Bộ phụ", 96); Find("tốc độ 2", 207); Find("Quái Nghi lễ", 4); Find("Nghi lễ", 6);
            Find("Bẫy phản công", 28); Find("Mèo “Hả?”", 1); Find("N4", 0); Find("N22", 0);
            Find("Công 2.300", 8); Find("ATK 2,300", 8); Find("Thắng", 5);
            Find("Ricardo Milos", 6);
            Find("tay trai ke nhay mua", 1);
            if(selected!=db.Id("X3"))throw new Exception("Left arm matches a leg via the word hand");
            Find("Vũ Công Người Brazil", 5);
            Find("Kẻ Nhảy Múa", 5); Find("ke nhay mua", 5);
            for(int piece=1;piece<=5;piece++){
                int id=db.Id("X"+piece);
                if(results.Count<piece||results[piece-1]!=id)throw new Exception("Incomplete legacy print search X"+piece);
            }
            for(int piece=1;piece<=5;piece++){
                int id=db.Id("X"+piece);
                Find(db.Evidence(id).alias,1);
                if(selected!=id)throw new Exception("Wrong legacy piece X"+piece);
            }
            Find("Confused Nick Young", 1);
            Find("MM-01", 1); Find("mm01", 1);
            if(selected!=db.Id("MM-01"))throw new Exception("Compact search mismatch");
            var two = db.cards[db.Id("PT27")];
            if(two.Connection(db.cards[db.Id("AE-01")])!="Nhóm Hội Anh Em")throw new Exception("Cross-group labels mismatch");
            Find("BR-13", 0); Find("BR-12", 0);
            // A whole title also finds the longer ones, and a number after a filter counts.
            Find("Thỏ Bảy Màu", 3); Find("Thắng Ngọt", 5); Find("Tuner 3", 7);
            // Words an effect prints, though alone each is a filter.
            foreach (var (text, code) in new[] { ("phép, bẫy", "PT23"), ("+300 công", "N19"), ("+300 công", "AE-16"), ("2 quái cấp 4", "AE-E4"), ("1 meme DJ", "TG-E2") })
            {
                query = text; Filter();
                if (!results.Contains(db.Id(code))) off.Add(text + " lacks " + code);
            }
            query = "đồng xu"; Filter();
            int loose = results.FindIndex(id => !HasWords(id, "dong xu"));
            if (loose < 1 || results.FindLastIndex(id => HasWords(id, "dong xu")) > loose) off.Add("đồng xu, exact words first");
            Find("", db.Playable);
            if (off.Count > 0) throw new Exception("Search counts, found/expected: " + string.Join(", ", off));
            Select(db.Id("MM-01"), false);
        }

        internal void CheckVerified()
        {
            if(results.Count!=verifiedCount||verifiedCount<500||!results.Contains(db.Id("X1"))||
                results.Contains(db.Id("VT9"))||results.Exists(id=>!prints.Matched(id)||prints.Pending(id)))
                throw new Exception("Identity filter mismatch");
        }

        internal void CheckConnections()
        {
            if(affinity!=db.Id("MM-01")||results.Count!=46||results.Contains(affinity)||!results.Contains(db.Id("MM-03")))
                throw new Exception("MM-01 connections " + affinity + " / " + results.Count);
        }
    }
}
