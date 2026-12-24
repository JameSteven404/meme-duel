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
            string oldText=db.cards[db.Id("AH-02")].text;
            yield return Press("HƯỚNG DẪN CHƠI");
            Verify(page==Place.Arena&&studying&&book.lessons.Length==15&&studyPick==0&&studyStep==0,"the first press opens a real table");
            Verify(db.cards[db.Id("AH-02")].kind=="monster"&&db.cards[db.Id("AH-02")].text!=oldText,"a lesson shows the words of the rules it plays");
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
            int answers=0,steps=0;bool left=false;
            for(int i=0;i<book.lessons.Length;i++){
                var l=book.lessons[i];
                Verify(CurrentStudy==l&&studying&&studyStep==0,"open "+l.key);
                Verify(Board.sides[1].hand.Length==0||System.Array.TrueForAll(Board.sides[1].hand,x=>x==-1),"the rival's hand stays hidden");
                int shown=-1;
                while(page==Place.Arena){
                    yield return StudyReady();
                    if(page!=Place.Arena)break;
                    bool first=studyStep!=shown;
                    if(first){
                        Verify(studyStep==shown+1,"every step is played: "+l.key+" "+studyStep);
                        shown=studyStep;steps++;
                        yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                        Snap((i+1)+"-"+(shown+1));
                    }
                    if(!left&&i==4&&shown==2){
                        left=true;
                        // Leave in the middle, come back later, go over one step again.
                        Pop(Overlay.Pause);yield return new WaitForSecondsRealtime(.3f);yield return Drawn;Snap("pause");
                        yield return Press("Danh sách bài");yield return Drawn;
                        Verify(page==Place.Academy&&!studying&&ResumeStep==2,"the list remembers the step");Snap("map");
                        yield return Press("Về sảnh");
                        profile=ReadProfile();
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
                        yield return Press("Gợi ý nước đi   [H]");yield return Drawn;
                    }
                    int rev=Board.rev;
                    yield return StudyPress(first);
                    for(int k=0;k<40&&page==Place.Arena&&Board.rev==rev;k++)yield return Drawn;
                    Verify(page!=Place.Arena||Board.rev>rev,"the press plays the move: "+l.key+" "+shown);
                    answers++;
                }
                Verify(shown==l.turns.Length-1,"the last step is played: "+l.key);
                Verify(page==Place.Academy&&StudyDone(l)&&studySummary&&!showResult,"summary of "+l.key);
                if(i is 0 or 13 or 14){yield return Drawn;Snap("recap-"+(i+1));}
                yield return Press(i+1<book.lessons.Length?"BÀI TIẾP THEO":"ĐẤU TỰ DO");
            }
            Verify(page==Place.Setup,"the last lesson leads to a free match");
            Home();yield return Drawn;
            Verify(db.cards[db.Id("AH-02")].text==oldText,"other screens keep the words of their rules");
            yield return Press("HƯỚNG DẪN CHƠI");
            Verify(page==Place.Academy,"a finished course opens the list");
            yield return Press("Nâng cao");yield return Press("Bài 13");Snap("chain");
            Verify(ReadProfile().lessonsDone.Length==15,"all lessons are recorded");
            Verify(Ongoing("table")==oldFree&&Ongoing("chapter")==oldStory,"saved matches stay");
            Debug.Log("Academy • "+steps+" steps • "+answers+" answers • 15/15 lessons");
        }
    }
}
