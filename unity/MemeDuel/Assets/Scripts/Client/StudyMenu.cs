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
                int step=StepFor(profile,topic);
                var tag=step>0?"Đang học • Bước "+step:
                    done?"Đã hoàn thành":topic.turns.Length+" bước thực hành";
                Text(R(b.x+81,b.y+42,388,30),tag,17,done?Mint:Pale,Face.Plain,TextAnchor.MiddleLeft,false,14);
                if(done&&step==0){
                    Line(b.x+464,b.y+41,b.x+470,b.y+47,Mint,3);
                    Line(b.x+470,b.y+47,b.x+482,b.y+33,Mint,3);
                }else if(chosen)Chevron(new Vector2(b.x+480,b.center.y),1,tone,7);
                if(Hit(b,"Bài "+(i+1))){ChooseLesson(i);return;}
            }
            if(Button(R(48,784,144,64),"Về sảnh",null,true,18)){Home();return;}
            if(Button(R(208,784,352,64),"Đấu tự do",null,true,19)){GoSetup(OpenVerified);return;}
            Border(R(584,136,968,712),Panel,Thin,17);
            Box(R(616,184,5,72),tone,2);
            Text(R(640,176,576,32),"BÀI "+(studyPick+1).ToString("00")+"    /    "+Levels[l.level].ToUpperInvariant(),18,tone,Face.Bold);
            Text(R(640,208,584,56),l.title,35,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,21);
            int cover=db.Id(l.card);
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
            Para(R(640,296,560,200),l.intro,24,Ivory,Face.Plain,18);
            Text(R(640,520,568,40),"THAO TÁC",18,tone,Face.Bold);
            Para(R(640,560,560,112),"Bài học chơi ngay trên bàn đấu. Lá cần dùng sáng vàng: bấm lá rồi bấm lệnh hiện ra. Đi sai thì được đi lại.",21,Pale,Face.Plain,17);
            float segment=864f/l.turns.Length;
            for(int i=0;i<l.turns.Length;i++){
                bool past=StudyDone(l)&&!resume||resume&&i<ResumeStep;
                bool current=resume?i==ResumeStep:!StudyDone(l)&&i==0;
                Box(R(640+i*segment,682,segment-8,6),past?tone:current?Sun:Thin,3);
            }
            if(Button(R(640,712,856,64),resume?"HỌC TIẾP • BƯỚC "+(ResumeStep+1):StudyDone(l)?"Tập lại bài này":"VÀO BÀI HỌC",Sun,true,22,true)){
                StartStudy(Math.Max(0,ResumeStep));return;
            }
            if(ResumeStep>0&&Button(R(640,792,240,48),"Tập lại bài này",null,true,17)){StartStudy(0,true);return;}
            Right(R(904,792,592,48),l.turns.Length+" bước",18,Pale);
        }
        void StudyRecap()
        {
            var topic=CurrentStudy;
            int next=FollowingStudy();
            bool story=StoryNext;
            string lessons=next<0?"ĐẤU TỰ DO":"BÀI TIẾP THEO";
            Text(R(640,288,560,40),"ĐÃ HOÀN THÀNH",24,Mint,Face.Smash);
            Para(R(640,344,568,168),topic.summary,23,Ivory,Face.Bold,18);
            Text(R(640,528,568,40),next>=0?"Tiếp theo":"Đã hoàn thành cả lộ trình",20,StudyColor,Face.Bold);
            Text(R(640,568,568,72),story?season.episodes[0].title:next>=0?book.lessons[next].title:"Tự thử một ván với máy",30,Ivory,Face.Smash,TextAnchor.MiddleLeft,true,19);
            Para(R(640,664,856,80),story?season.episodes[0].pitch:next>=0?book.lessons[next].intro:
                "Bạn đã nắm đủ luật. Chọn một bộ bài rồi vào ván thật.",20,Pale,Face.Plain,16);
            var main=R(640,760,408,64);
            if(Button(main,story?RouteLabel(Route.Story):lessons,Sun,true,21,true)){StudyOnward();return;}
            if(Button(R(1064,760,216,64),"Tập lại bài này")){StartStudy(0);return;}
            if(!Button(R(1296,760,200,64),story?lessons:"Xem lộ trình"))return;
            if(story)NextStudy();else ChooseLesson(studyPick);
        }
    }
}
