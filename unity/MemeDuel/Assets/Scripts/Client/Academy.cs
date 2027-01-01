using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
#pragma warning disable CS0649
    [Serializable] internal sealed class StudyBook { public StudyLesson[] lessons; }
    [Serializable] internal sealed class StudyLesson
    {
        public int level;
        public string key,title,intro,summary,card;
        public StudyTask[] turns;
    }
    [Serializable] internal sealed class StudyTask { public string goal,why; public string[] picks; }
#pragma warning restore CS0649

    // A lesson is a real duel by the new core, on the duel's own table. The core knows the script:
    // it refuses any other move and names the next one, so this side only shows words and the hint.
    internal sealed partial class DuelClient
    {
        StudyBook book;
        int studyPick,studyStep;
        // On the table now, its last move on show, and its summary on the list.
        bool studying,studyEnding,studySummary;
        // The hint opens by itself once for each question. After that the learner may put it away to look around.
        Board studyHinted;
        StudyLesson CurrentStudy=>book.lessons[studyPick];
        StudyTask Exercise=>CurrentStudy.turns[studyStep];
        Color StudyColor=>CurrentStudy.level==0?Mint:CurrentStudy.level==1?Sky:Sun;
        static readonly string[] Levels={"Cơ bản","Phối hợp","Nâng cao"};

        bool StudyDone(StudyLesson item)=>Array.IndexOf(profile.lessonsDone,item.key)>=0;
        int ResumeStep=>StepFor(profile,CurrentStudy)-1;
        int FirstStudy()
        {
            int cursor=Array.FindIndex(book.lessons,t=>t.key==profile.lastLesson);
            if(cursor>=0&&(profile.nextExercise>0||!StudyDone(book.lessons[cursor])))return cursor;
            int next=Array.FindIndex(book.lessons,t=>!StudyDone(t));
            return next<0?Math.Max(0,cursor):next;
        }
        void LoadStudyBook()
        {
            book??=JsonUtility.FromJson<StudyBook>(Engine.BookJson());
            profile.lessonsDone??=Array.Empty<string>();
            ChooseLesson(FirstStudy());
        }
        void OpenAcademy()
        {
            LoadStudyBook();
            // Learning starts with the next playable move.
            if(StudyDone(CurrentStudy)&&ResumeStep<0)Change(Place.Academy);
            else StartStudy(Math.Max(0,ResumeStep));
        }
        void ChooseLesson(int index){studyPick=index;studySummary=false;}
        void StudyBack()
        {
            if(studySummary)ChooseLesson(studyPick);
            else Home();
        }
        void LeaveStudy(bool finished)
        {
            stage.CancelScene();waitingForSeal=false;
            match=null;packet=null;studySummary=finished;
            Change(Place.Academy);
        }
        void StudyKeys()
        {
            bool enter=Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter);
            if(studySummary){
                if(enter)StudyOnward();
                return;
            }
            if(Input.GetKeyDown(KeyCode.UpArrow)&&studyPick>0)ChooseLesson(studyPick-1);
            if(Input.GetKeyDown(KeyCode.DownArrow)&&studyPick+1<book.lessons.Length)ChooseLesson(studyPick+1);
            if(enter)StartStudy(Math.Max(0,ResumeStep));
        }
        void StartStudy(int step,bool revisit=false)
        {
            Packet opened;
            try{opened=Engine.Lesson(studyPick,step);}
            catch(InvalidOperationException e){Tell(e.Message,5);return;}
            if(page!=Place.Arena&&Enter(()=>StartStudy(step,revisit),profile.familiar,RivalPet(profile.familiar)))return;
            episode=runAt=exampleId=-1;
            match=new MatchFile{home="Bạn",away="Máy tập",mine=profile.familiar,rival=RivalPet(profile.familiar)};
            studying=true;studyEnding=studySummary=false;studyStep=step;
            OpenMatch(opened,false);
            // A notice of the lobby, like the first warning of flashes, does not fit beside the table and would
            // stand where the opening words of the lesson go.
            toastEnd=0;
            // Going over a finished lesson again leaves it finished.
            if(!revisit&&(ResumeStep>=0||!StudyDone(CurrentStudy)))RememberStudy(studyPick,step+1);
        }
        void RememberStudy(int pick,int next)
        {
            SaveStep(profile,book.lessons[pick].key,next);
            SaveProfile();
        }
        // Runs between two films. True when the lesson is over and nothing more may be answered.
        bool StudyAdvance()
        {
            if(!studying)return false;
            if(packet.step>=CurrentStudy.turns.Length){
                // The last result stays on the table for a moment before the summary.
                if(!studyEnding){studyEnding=true;wait=1.2f;FinishStudy();}
                else LeaveStudy(true);
                return true;
            }
            if(packet.step!=studyStep){
                studyStep=packet.step;
                // Repeating a previous step must not move the resume point back.
                if(ResumeStep>=0&&ResumeStep<studyStep)RememberStudy(studyPick,studyStep+1);
            }
            if(canPlay&&!packet.auto&&studyHinted!=Board&&!Carrying&&pendingDrop==null&&!hasChoice){studyHinted=Board;Suggest();}
            return false;
        }
        // Written before that moment, so that leaving during it loses nothing.
        void FinishStudy()
        {
            if(!StudyDone(CurrentStudy))profile.lessonsDone=new List<string>(profile.lessonsDone){CurrentStudy.key}.ToArray();
            SaveStep(profile,CurrentStudy.key,0);
            int next=FollowingStudy();
            if(next>=0)SaveStep(profile,book.lessons[next].key,StepFor(profile,book.lessons[next]));
            SaveProfile();
        }
        int FollowingStudy()
        {
            var marks=profile.bookmarks;
            for(int i=(marks?.Length??0)-1;i>=0;i--){
                int j=Array.FindIndex(book.lessons,l=>l.key==marks[i].key);
                if(j>=0&&j!=studyPick&&StepFor(profile,book.lessons[j])>0)return j;
            }
            for(int i=1;i<book.lessons.Length;i++){
                int k=(studyPick+i)%book.lessons.Length;
                if(!StudyDone(book.lessons[k]))return k;
            }
            return -1;
        }
        // With the basics done and no episode won, the story comes first. The lobby offers the same.
        bool StoryNext=>profile.unlocked==0&&Array.TrueForAll(book.lessons,l=>l.level>0||StudyDone(l));
        void StudyOnward(){if(StoryNext)OpenRoute(Route.Story);else NextStudy();}
        void NextStudy()
        {
            int next=FollowingStudy();
            if(next<0){GoSetup(OpenVerified);return;}
            ChooseLesson(next);
            StartStudy(Math.Max(0,ResumeStep));
        }
        // Right of every pile, between the last event and the tools. It stands where a duel has its reply switch.
        static readonly Rect StudyArea=R(1344,488,248,296);
        StudyTask measuredStep;
        int measuredLanguage;
        float measuredScale;
        (Rect goal,int size,Rect why) studyText;

        // A full name can spill onto a third line by a single syllable. Try
        // two slightly smaller sizes before giving that line to the title.
        static (Rect goal,int size,Rect why) StudyText(StudyTask task)
        {
            var r=StudyArea;
            var title=R(r.x+12,r.y+48,r.width-24,84);
            var content=new GUIContent(DuelLanguage.Display(task.goal));
            const TextAnchor anchor=TextAnchor.UpperLeft;
            var style=FitText(title,content,21,Face.Bold,anchor,true,15);
            float height=style.CalcHeight(content,title.width);
            if(height>60&&style.fontSize==21){
                int script=DuelLanguage.Script(content.text);
                for(int size=20;size>=19;size--){
                    var compact=TextStyle(size,Face.Bold,anchor,true,script);
                    float shorter=compact.CalcHeight(content,title.width);
                    if(height-shorter<15)continue;
                    style=compact;height=shorter;break;
                }
            }
            title.height=Mathf.Min(title.height,Mathf.Ceil(height)+2);
            float next=title.yMax+4;
            return (title,style.fontSize,R(title.x,next,title.width,r.yMax-52-next));
        }

        void StudyPanel()
        {
            var tone=StudyColor;var r=StudyArea;var task=Exercise;
            int steps=CurrentStudy.turns.Length;
            float x=r.x+12,w=r.width-24,span=(w+4)/steps;
            // No summary comes before the first lesson, and the way into the story takes its place after the basics.
            // Those opening words wait where the last event will stand.
            if((studyPick==0||StoryNext)&&Board.rev==0&&!HasToast){
                var opening=R(r.x,384,r.width,98);
                Pane(opening);
                Para(R(opening.x+10,opening.y+5,opening.width-20,opening.height-10),CurrentStudy.intro,16,Ivory,Face.Plain,13);
            }
            Pane(r);
            Text(R(x,r.y+8,w,24),"BÀI "+(studyPick+1).ToString("00")+"  /  BƯỚC "+(studyStep+1)+" TRÊN "+steps,15,tone,Face.Bold,TextAnchor.MiddleLeft,false,12);
            for(int i=0;i<steps;i++)Box(R(x+span*i,r.y+36,span-4,6),i<studyStep?Mint:i==studyStep?Sun:Card,3);
            if(Event.current.type==EventType.Repaint){
                if(task!=measuredStep||measuredLanguage!=DuelLanguage.Current||measuredScale!=G.Scale){
                    studyText=StudyText(task);
                    measuredStep=task;measuredLanguage=DuelLanguage.Current;measuredScale=G.Scale;
                }
                Text(studyText.goal,task.goal,studyText.size,Ivory,Face.Bold,TextAnchor.UpperLeft,true,15);
                Para(studyText.why,task.why,17,Pale,Face.Plain,14);
            }
            if(Button(R(x,r.yMax-48,100,40),"Bước trước",null,studyStep>0,14)){StartStudy(studyStep-1,true);return;}
            if(Button(R(x+108,r.yMax-48,w-108,40),"Tập lại bước",null,true,14))StartStudy(studyStep,true);
        }
    }
}
