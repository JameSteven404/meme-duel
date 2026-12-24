using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly string[] Syllabi={
            "Từ lá đầu tiên đến đòn kết thúc",
            "Chọn nguyên liệu và gọi quái từ bộ phụ",
            "Đọc tình huống và tính thứ tự ra đòn"
        };
        string StudyIntroduction=>CurrentStudy.intro;
        bool FirstStudyRecap=>studySummary&&CurrentStudy.Token=="duo-0"&&FollowingStudy()>=0;
        bool StudyPracticeButton(Rect r,bool primary=false)
        {
            const string label="Tập đấu với máy";
            bool over=Hot(r);
            var tone=primary?Ink:Mint;
            Border(r,primary?Sun:over?Card:Panel,over?Ivory:primary?Sun:Mint,10,2);
            Text(R(r.x+16,r.y+3,r.width-53,31),label,20,primary?Ink:Ivory,Face.Bold,TextAnchor.MiddleLeft,false,15);
            Text(R(r.x+16,r.y+33,r.width-53,26),StudyDeck?.name??"Đấu tự do",17,tone,Face.Bold,TextAnchor.MiddleLeft,false,13);
            Chevron(new Vector2(r.xMax-23,r.center.y),1,tone,9);
            if(!Hit(r,label))return false;
            ShowStudyPractice();
            return true;
        }
        void StudyMenu()
        {
            Header("HƯỚNG DẪN CHƠI");
            if(page!=Place.Academy)return;
            var l=CurrentStudy;
            int count=0;
            foreach(var topic in book.lessons)if(StudyDone(topic))count++;
            var tone=StudyColor;
            Text(R(48,136,232,40),"LỘ TRÌNH",27,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,19);
            Right(R(280,136,280,40),count+" / "+book.lessons.Length+" bài đã xong",18,tone,Face.Bold,15);
            for(int i=0;i<book.lessons.Length;i++){
                var item=book.lessons[i];
                var dot=item.level==0?Mint:item.level==1?Sky:Sun;
                Box(R(48+(512+5f)/book.lessons.Length*i,184,(512+5f)/book.lessons.Length-5,6),StudyDone(item)?dot:Card,3);
            }
            for(int i=0;i<3;i++){
                if(Tab(R(48+(496/3f+8)*i,208,496/3f,48),Levels[i],l.level==i)){
                    int pick=Array.FindIndex(book.lessons,t=>t.level==i&&!StudyDone(t));
                    ChooseLesson(pick>=0?pick:Array.FindIndex(book.lessons,t=>t.level==i));return;
                }
            }
            Text(R(48,264,512,48),Syllabi[l.level],19,Pale,Face.Bold,TextAnchor.MiddleLeft,true,15);
            int row=0;
            for(int i=0;i<book.lessons.Length;i++){
                var topic=book.lessons[i];
                if(topic.level!=l.level)continue;
                bool chosen=studyPick==i;
                var b=R(48,320+row++*92,512,84);
                Border(b,chosen?Color.Lerp(Panel,tone,.135f):Hot(b)?Card:Panel,chosen?tone:Thin,11,chosen?2:1);
                var ink=chosen?tone:Ivory;
                Mid(R(b.x+10,b.y+8,61,65),(i+1).ToString("00"),35,chosen?tone:Mute,Face.Number);
                Text(R(b.x+80,b.y+7,395,34),topic.title,22,ink,Face.Bold,TextAnchor.MiddleLeft,false,15);
                bool done=StudyDone(topic);
                var tag=topic.Token==profile.lastLesson&&profile.nextExercise>0?"Đang học • Bước "+profile.nextExercise:
                    done?"Đã hoàn thành":topic.turns.Length+" bước thực hành";
                Text(R(b.x+81,b.y+42,388,30),tag,17,done?Mint:Pale,Face.Plain,TextAnchor.MiddleLeft,false,14);
                if(chosen)Box(R(b.x+480,b.y+31,8,20),tone,4);
                if(Hit(b,"Bài "+(i+1))){ChooseLesson(i);return;}
            }
            if(Button(R(48,784,144,64),"Về sảnh",null,true,18)){Home();return;}
            var practiceButton=R(208,784,352,64);
            if(studySummary&&(FollowingStudy()<0||FirstStudyRecap)){
                if(Button(practiceButton,"Đấu tự do",null,true,19,true)){GoSetup();return;}
            }else if(StudyPracticeButton(practiceButton))return;
            Border(R(584,136,968,712),Panel,Thin,17);
            Box(R(616,184,5,72),tone,2);
            Text(R(640,176,576,32),"BÀI "+(studyPick+1).ToString("00")+"    /    "+Levels[l.level].ToUpperInvariant(),18,tone,Face.Bold);
            Text(R(640,208,584,56),l.title,35,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,21);
            int cover=-1;
            foreach(var t in l.turns)if(!string.IsNullOrEmpty(t.code)){cover=db.Id(t.code);break;}
            if(cover>=0){
                var face=R(1272,188,218,218*Prints.FaceH/Prints.FaceW);
                Border(Inset(face,-6),Ink,Alpha(tone,.45f),13,2);
                prints.DrawFace(face,cover,9);
                Text(R(1232,552,304,64),db.Name(cover),19,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,14);
                if(Hit(face,"Phóng to lá mẫu")){Inspect(cover);return;}
                Mid(R(1240,616,280,32),"Bấm lá để đọc chi tiết",17,Pale,Face.Plain,13);
            }
            if(studySummary){StudyRecap();return;}
            bool resume=ResumeStep>=0;
            // The optional quiz never hides or disables the play button.
            if(studyQuiz)StudyQuestion();
            else{
                Para(R(640,296,560,200),StudyIntroduction,24,Ivory,Face.Plain,18);
                Text(R(640,520,568,40),"THAO TÁC",18,tone,Face.Bold);
                Para(R(640,560,560,112),"Bấm lá rồi chọn lệnh. Để kéo thả, giữ lá, kéo tới ô sáng rồi thả. Bấm lệnh hiện ra để xác nhận.",21,Pale,Face.Plain,17);
            }
            Box(R(640,688,856,1),Thin);
            if(Button(R(640,712,408,64),resume?"HỌC TIẾP • BƯỚC "+(ResumeStep+1):StudyDone(l)?"Tập lại bài này":"VÀO BÀI HỌC",Sun,true,22,true)){
                StartStudy(Math.Max(0,ResumeStep));return;
            }
            if(Button(R(1064,712,432,64),studyQuiz?"Xem nội dung bài":"Ôn bằng câu hỏi",null,true,20)){
                studyQuiz=!studyQuiz;quizChoice=-1;return;
            }
            if(ResumeStep>0&&Button(R(640,792,240,48),"Tập lại bài này",null,true,17)){StartStudy(0);return;}
            if(l.key=="chain"&&ResumeStep<=0&&Button(R(640,792,240,48),"Thử đáp trả",Mint,true,17)){StartChainStudy();return;}
            Right(R(904,792,592,48),l.turns.Length+" bước  •  Có gợi ý",18,Pale);
        }
        void StudyQuestion()
        {
            var l=CurrentStudy;
            Text(R(640,280,560,32),"THỬ TRẢ LỜI",18,StudyColor,Face.Bold);
            Text(R(640,312,568,96),l.question,22,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,16);
            for(int i=0;i<l.choices.Length;i++){
                var choice=R(640,420+i*56,568,48);
                bool picked=quizChoice==i,correct=quizChoice>=0&&i==l.answer;
                Color col=correct?Mint:picked?Sun:Hot(choice)?Sky:Pale;
                Border(choice,picked||correct?Color.Lerp(Ink,col,.13f):Hot(choice)?Card:Night,picked||correct?col:Thin,8,picked||correct?2:1);
                Mid(R(choice.x+7,choice.y+4,42,41),(i+1).ToString(),22,col,Face.Count);
                Text(R(choice.x+54,choice.y+1,508,47),l.choices[i],19,picked||correct?col:Ivory,Face.Bold,TextAnchor.MiddleLeft,true,14);
                if(Hit(choice,"Đáp án "+(i+1)))quizChoice=i;
            }
            var detail=quizChoice<0?"Chọn một câu trả lời. Bạn có thể thử lại bao nhiêu lần tùy thích.":l.feedback[quizChoice];
            Text(R(640,584,568,96),detail,19,quizChoice<0?Pale:quizChoice==l.answer?Mint:Sun,Face.Plain,TextAnchor.MiddleLeft,true,15);
        }
        void StudyRecap()
        {
            var topic=CurrentStudy;
            int next=FollowingStudy();
            Text(R(640,288,560,40),"ĐÃ HOÀN THÀNH",24,Mint,Face.Smash);
            Para(R(640,344,568,168),topic.summary,23,Ivory,Face.Bold,18);
            Text(R(640,528,568,40),next>=0?"Tiếp theo":"Đã hoàn thành cả lộ trình",20,StudyColor,Face.Bold);
            Text(R(640,568,568,72),next>=0?book.lessons[next].title:"Tự thử một ván với máy",30,Ivory,Face.Smash,TextAnchor.MiddleLeft,true,19);
            if(FirstStudyRecap){
                // Offer a real opening directly beside the next lesson. Keep
                // Enter on the lesson path, and never replace a training save.
                if(StudyPracticeButton(R(640,672,344,64)))return;
                Text(R(1008,656,488,88),"Dùng bộ vừa học để tập mở màn. Sau các nước gợi ý, bạn có thể đấu tiếp với máy.",
                    18,Pale,Face.Plain,TextAnchor.MiddleLeft,true,14);
            }else if(topic.key=="chain"){
                if(Button(R(640,664,288,64),"Thử đáp trả",Mint,true,19)){StartChainStudy();return;}
                Text(R(944,664,560,72),"Thử cả hai cách đáp trả cùng một lần gọi quái.",18,Pale,Face.Bold,TextAnchor.MiddleLeft,true,14);
            }else Para(R(640,664,856,80),next>=0?"Mở bài tiếp theo hoặc chọn bất kỳ bài nào bên trái để luyện lại.":
                "Dùng bộ vừa học để tập mở màn. Sau các nước gợi ý, bạn có thể đấu tiếp với máy.",20,Pale,Face.Plain,16);
            var main=R(640,760,408,64);
            if(next<0){
                if(StudyPracticeButton(main,true))return;
            }else if(Button(main,"BÀI TIẾP THEO",Sun,true,21,true)){NextStudy();return;}
            if(Button(R(1064,760,216,64),"Tập lại bài này")){StartStudy(0);return;}
            if(Button(R(1296,760,200,64),"Xem lộ trình"))ChooseLesson(studyPick);
        }
    }
}
