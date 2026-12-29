using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Waits for the next question that a learner sees. Returns early when the lesson is over.
        IEnumerator StudyReady()
        {
            for(int k=0;k<6000&&page==Place.Arena&&!(canPlay&&!packet.auto&&isHint&&!studyEnding);k++){
                stage.CancelScene();yield return Drawn;
            }
            yield return Drawn;yield return Drawn;
        }
        // The hint has already opened the card or the way out of the phase, so one press is enough.
        IEnumerator StudyPress(bool photo)
        {
            int n=packet.hint;
            Verify(picked==n||faces.IndexOf(n)==reply&&faces.Count>0,"the hint shows the expected move");
            if(FreeTurn){
                yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
                yield return Press(PickLabel(n));
            }else yield return PressPick(n,"study",photo);
            yield return Drawn;
        }
        IEnumerator AcademyTest()
        {
            var oldFree=Ongoing("table");var oldStory=Ongoing("chapter");
            Snap("home");
            var read=new System.Collections.Generic.HashSet<string>();
            var listener=G.Drawn;
            G.Drawn=(source,shown,area,style)=>{read.Add(source);listener?.Invoke(source,shown,area,style);};
            yield return Press("HƯỚNG DẪN CHƠI");
            Verify(page==Place.Arena&&studying&&book.lessons.Length==15&&studyPick==0&&studyStep==0,"the first press opens a real table");
            Verify(db.cards[db.Id("AH-02")].kind=="monster","a lesson shows the words of the rules it plays");
            Verify(!SaveGame(),"a lesson is not saved as a match");
            yield return StudyReady();
            // The hint steps aside when asked, so the table can be read and the menu opened.
            Back();yield return Drawn;yield return Drawn;yield return Drawn;
            Verify(!isHint&&!hasChoice,"the hint can be put away");
            Back();yield return Drawn;
            Verify(overlay==Overlay.Pause,"Escape opens the menu in a lesson");
            yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
            yield return Press("Góc toàn sân");yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
            Verify(WithoutPanels,"the whole table stays in view");
            Back();yield return Drawn;yield return Press("Gợi ý nước đi   [H]");yield return Drawn;
            Verify(isHint,"the hint comes back when asked");
            // Setting another card is legal in a duel, but not what this step teaches.
            int wrong=System.Array.FindIndex(Picks,p=>p.act=="set"&&p.Where==Zone.Hand&&p.slot!=Picks[packet.hint].slot);
            Verify(wrong>=0,"another legal move");
            yield return PointAt(Picks[wrong]);yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
            yield return Press(PickLabel(wrong));yield return Drawn;
            Verify(Board.rev==0&&HasToast,"another move is refused in words");Snap("refused");
            yield return StudyReady();
            Verify(isHint&&picked==packet.hint,"the hint comes back");
            int answers=0,steps=0,revisited=0,chainSteps=0;bool left=false,readChain=false;
            for(int i=0;i<book.lessons.Length;i++){
                var l=book.lessons[i];
                Verify(CurrentStudy==l&&studying&&studyStep==0,"open "+l.key);
                if(StoryNext)yield return StudyReady();
                Verify(read.Contains(l.intro),"the opening words come before the first move of "+l.key);
                Verify(Board.sides[1].hand.Length==0||System.Array.TrueForAll(Board.sides[1].hand,x=>x==-1),"the rival's hand stays hidden");
                int shown=-1,furthest=-1;
                while(page==Place.Arena){
                    yield return StudyReady();
                    if(studyEnding)Verify(StudyDone(l)&&System.Array.IndexOf(ReadProfile().lessonsDone,l.key)>=0,"a finished lesson is written before its last moment");
                    if(page!=Place.Arena)break;
                    bool first=studyStep!=shown;
                    if(first){
                        Verify(studyStep==shown+1,"every step is played: "+l.key+" "+studyStep);
                        shown=studyStep;
                        bool again=shown<=furthest;
                        if(again)revisited++;
                        else{furthest=shown;steps++;}
                        yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                        Snap((i+1)+"-"+(shown+1)+(again?"-again":""));
                        if(Board.chain.Length>0){
                            var list=controls.Find(c=>c.label=="Xem chuỗi").rect;
                            var largest=ChainStack(StackLinks);
                            Verify(list==ChainStack(Board.chain.Length)&&!list.Overlaps(StudyArea)&&
                                !largest.Overlaps(StudyArea)&&!largest.Overlaps(ToastArea)&&
                                !largest.Overlaps(ClockArea(1))&&!largest.Overlaps(ClockArea(0))&&
                                !largest.Overlaps(ReaderFrame)&&!largest.Overlaps(RefusalArea),
                                l.key+": replies leave the instructions and controls clear");
                            for(int seat=0;seat<2;seat++){
                                var pet=stage.DefendedUI(seat);
                                Verify(!largest.Overlaps(new Rect(pet.x-45,pet.y-80,90,140))&&
                                    (seat==0||!largest.Overlaps(StrikeWords(pet))),
                                    l.key+": pending replies stay clear of companion "+seat);
                            }
                            chainSteps++;
                            if(l.key=="chain"&&shown==1){
                                int before=Board.rev;
                                yield return Press("Xem chuỗi");
                                yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                                Verify(overlay==Overlay.Chain&&Board.chain.Length==3,"read all three pending links");
                                Snap("chain-details");
                                yield return Press("Về bàn đấu");yield return StudyReady();
                                Verify(Board.rev==before&&studyStep==shown&&isHint,"reading a chain preserves the lesson");
                                readChain=true;
                            }
                        }
                    }
                    if(!left&&i==4&&shown==2){
                        left=true;
                        // Leave in the middle, come back later, go over one step again.
                        Pop(Overlay.Pause);yield return new WaitForSecondsRealtime(.3f);yield return Drawn;Snap("pause");
                        yield return Press("Danh sách bài");yield return Drawn;
                        Verify(page==Place.Academy&&!studying&&ResumeStep==2,"the list remembers the step");Snap("map");
                        yield return Press("Về sảnh");
                        profile=ReadProfile();yield return Drawn;
                        Verify(Routes[0]==Route.Lesson&&Learning,"keep the lesson in the primary slot");
                        Snap("resume-lobby");
                        yield return Press("HƯỚNG DẪN CHƠI");
                        Verify(studying&&studyPick==4&&studyStep==2,"resume at the same step");
                        yield return StudyReady();
                        yield return Press("Bước trước");yield return StudyReady();
                        Verify(studyStep==1&&ResumeStep==2,"going back keeps the place");
                        yield return Press("Tập lại bước");yield return StudyReady();
                        Verify(studyStep==1,"the same step again");
                        shown=1;
                    }
                    if(i==1&&shown==0&&first){
                        Back();yield return Drawn;yield return Drawn;
                        Verify(!PhaseMenu&&!PhaseHint,"the phase ring closes, so the cards can be read");
                        Verify(NextPrompt()==PhaseAction,"the strip names the phase button while no card is lit");
                        yield return Press("Gợi ý nước đi   [H]");yield return Drawn;
                    }
                    if(FreeTurn){
                        var taught=Picks[packet.hint];
                        for(int k=0;k<Board.sides[0].hand.Length;k++)
                            Verify((Usable(Zone.Hand,k)||Activates(Zone.Hand,k))==(taught.Card&&taught.side==0&&taught.Where==Zone.Hand&&taught.slot==k),
                                "only the taught card of the hand is lit: "+l.key+" "+shown+" "+k);
                        Verify(sealRim==(taught.Card?CoolLine:PhaseGold),"the phase button is gold only when the step teaches it: "+l.key+" "+shown);
                    }
                    int rev=Board.rev;
                    yield return StudyPress(first);
                    for(int k=0;k<40&&page==Place.Arena&&Board.rev==rev;k++)yield return Drawn;
                    Verify(page!=Place.Arena||Board.rev>rev,"the press plays the move: "+l.key+" "+shown);
                    answers++;
                }
                Verify(shown==l.turns.Length-1&&furthest==shown,"the last step is played: "+l.key);
                Verify(page==Place.Academy&&StudyDone(l)&&studySummary&&!showResult,"summary of "+l.key);
                bool basics=l.level==0&&book.lessons[i+1].level>0;
                if(basics||i is 0 or 13 or 14){yield return Drawn;Snap("recap-"+(i+1));}
                string story=RouteLabel(Route.Story);
                Verify(controls.Exists(c=>c.label==story)==(profile.unlocked==0&&(basics||l.level>0)),"the story follows the basics: "+l.key);
                if(basics&&StoryNext&&!storyPending){
                    yield return Press(story);
                    Verify(page==Place.Lines&&episode==0&&part==0,"the gold button opens the first episode");
                    Change(Place.Academy);studySummary=true;yield return Drawn;yield return Drawn;
                }
                yield return Press(i+1<book.lessons.Length?"BÀI TIẾP THEO":"ĐẤU TỰ DO");
            }
            Verify(page==Place.Setup&&curatedMatch==OpenVerified,"the last lesson opens the preferred free duel");
            Home();yield return Drawn;
            yield return Press("HƯỚNG DẪN CHƠI");
            Verify(page==Place.Academy,"a finished course opens the list");
            G.Drawn=listener;
            yield return Press("Nâng cao");yield return Press("Bài 13");Snap("chain");
            yield return Press("Tập lại bài này");yield return StudyReady();
            Verify(studying&&StudyDone(CurrentStudy)&&StepFor(profile,CurrentStudy)==0,"going over a finished lesson leaves it finished");
            LeaveStudy(false);yield return Drawn;
            Verify(ReadProfile().lessonsDone.Length==15,"all lessons are recorded");
            Verify(Ongoing("table")==oldFree&&Ongoing("chapter")==oldStory,"saved matches stay");
            Verify(left&&revisited>0,"resume and replay are covered separately");
            Verify(readChain&&chainSteps>=2,"both chain steps are playable");
            Debug.Log("Lesson reply lists • "+chainSteps+" steps • details opened and closed");
            Debug.Log("Academy • "+steps+" steps • "+revisited+" revisited • "+answers+" answers • 15/15 lessons");
        }
    }
}
