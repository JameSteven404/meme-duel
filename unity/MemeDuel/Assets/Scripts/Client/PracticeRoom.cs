using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A lesson fixes the opening draw. The player still submits an ordinary legal action
    // on every step. Putting the goal on the field in the first turn unlocks the mark of that deck.
    internal sealed partial class DuelClient
    {
        bool Training=>!isReview&&episode<0&&!string.IsNullOrEmpty(match?.practice);
        int trainingPick;
        bool resumeTraining,olderTraining;
        string trainingNotice;
        string PracticeFile(int index)=>"practice-"+db.decks[index].id;
        bool Learned(int index)=>profile.learned!=null && Array.IndexOf(profile.learned,db.decks[index].id)>=0;

        void ReadPractice()
        {
            practice=JsonUtility.FromJson<Highlights>(Resources.Load<TextAsset>("GameArt/practice").text);
            if(practice?.clips==null||practice.clips.Length!=db.decks.Length)
                throw new InvalidOperationException("Bài tập không khớp với danh sách bộ mẫu.");
            var done=new List<string>();
            for(int i=0;i<db.decks.Length;i++){
                var line=practice.clips[i];
                if(line.key!=db.decks[i].id||line.tape.version!=Tape.Current||line.tape.first!=0||
                    line.tape.decks[0].id!=line.key||db.Id(line.goal)<0||
                    line.codes.Length<1||line.codes.Length>7||line.shown==null||line.shown.Length<line.codes.Length||
                    Array.Exists(line.shown,c=>db.Id(c)<0)||Array.Exists(line.codes,c=>Array.IndexOf(line.shown,c)<0))
                    throw new InvalidOperationException("Lỗi bài tập "+db.decks[i].name);
                if(Learned(i))done.Add(line.key);
            }
            profile.learned=done.ToArray();
        }

        void ShowTraining(int index)
        {
            trainingPick=index;
            var prior=OngoingMatch(PracticeFile(index));
            resumeTraining=prior!=null;
            olderTraining=resumeTraining&&prior.tape.seed!=practice.clips[index].tape.seed;
            Pop(Overlay.Training);
        }

        void PracticeSheet()
        {
            var line=practice.clips[trainingPick];var t=line.tape;
            Sheet(R(176,40,1248,808),"TẬP MỞ MÀN    /    "+t.decks[0].name);
            Text(R(224,152,848,64),line.label,37,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,20);
            Right(R(1064,152,312,64),(Learned(trainingPick)?"Đã tập    /    ":"")+"Lượt đầu",21,Mint,Face.Bold);
            Para(R(224,224,1144,72),GoalText(line),21,Pale,Face.Plain,16);
            float spacing=Mathf.Min(205,1158f/line.codes.Length);
            float width=Mathf.Min(166,spacing-14), height=width*Prints.FaceH/Prints.FaceW;
            for(int i=0;i<line.codes.Length;i++){
                int id=db.Id(line.codes[i]);
                float x=800+spacing*(i-(line.codes.Length-1)*.5f);
                var face=R(x-.5f*width,576-height,width,height);
                if(Hot(face))Border(R(face.x-4,face.y-4,width+8,height+8),Panel,Mint,11,3);
                prints.DrawFace(face,id,7);
                SummaryText(R(x-spacing*.5f+6,578,spacing-12,44),db.Name(id),16,Ivory,Face.Bold,12,TextAnchor.MiddleCenter);
                if(Hit(face,"Đọc "+line.codes[i])){Inspect(id);return;}
            }
            Box(R(224,624,1152,2),Thin);
            Text(R(224,640,1152,48),"Bạn đi trước    /    Máy dùng bộ "+t.decks[1].name,18,Mint,Face.Bold,TextAnchor.MiddleLeft,false,15);
            Text(R(224,688,1152,40),olderTraining
                ?"Ván đã lưu dùng bài cũ. Chọn Tiếp tục để giữ tay bài ấy, hoặc Tập lại để học bài đang xem."
                :"Enter để theo gợi ý. Bạn có thể đổi nước hoặc đấu tiếp với máy sau bài tập.",18,olderTraining?Sun:Pale,Face.Plain,TextAnchor.MiddleLeft,false,14);
            if(Button(R(224,752,176,64),"Quay lại")){ClosePopup();return;}
            if(resumeTraining&&Button(R(728,752,216,64),"Tập lại từ đầu",null,true,18)){
                Pop(Overlay.ConfirmTraining);return;
            }
            if(Button(R(960,752,416,64),resumeTraining?"Tiếp tục ván tập":"Bắt đầu bài tập",Sun,true,21,true)){
                // The passage to the table waits while a panel is open.
                ClosePopup();
                if(resumeTraining)LoadGame(PracticeFile(trainingPick));
                else StartPractice(trainingPick);
            }
        }
        string GoalText(Moment line)=>"Đưa "+db.Name(db.Id(line.goal))+" ra sân ở mặt ngửa ngay lượt đầu.";

        void StartPractice(int index)
        {
            var line=practice.clips[index];
            var t=line.tape;
            int other=db.Preset(t.decks[1].id);
            if(Enter(()=>StartPractice(index),profile.familiar,RivalPet(profile.familiar,other)))return;
            try{
                Packet head=Engine.Start(db,index,other,checked((uint)t.seed),0,null);
                episode=-1;queuedAnswer=0;trainingPick=index;
                match=new MatchFile{
                    episode=-1,first=0,mine=profile.familiar,rival=RivalPet(profile.familiar,other),
                    level=profile.difficulty,home=db.decks[index].name,away=db.decks[other].name,practice=line.key
                };
                SaveProfile();
                OpenMatch(head,false);
                SaveGame();
                BeginDeal();
            }catch(Exception e){Tell("Không mở được bài tập. "+e.Message);}
        }

        // A tactical hint optimizes the duel, not necessarily the exercise.
        // Follow the authored opening only while the entire live prefix agrees.
        int PracticeHint()
        {
            if(!Training||match.openingCompleted||Board.turn!=1)return Engine.Hint();
            var demo=practice.clips[db.Preset(match.practice)].tape;
            var live=match.tape;
            int at=Board.rev;
            if(live==null||live.Length!=at||at>=demo.Length||live.seed!=demo.seed||
                live.data!=demo.data||live.first!=demo.first||live.decoy!=demo.decoy)
                return Engine.Hint();
            for(int i=0;i<at;i++)
                if(live.picks[i]!=demo.picks[i])return Engine.Hint();
            int hint=demo.picks[at];
            return (uint)hint<Picks.Length?hint:Engine.Hint();
        }

        void Learned(string key)
        {
            if(Array.IndexOf(profile.learned,key)>=0)return;
            profile.learned=new List<string>(profile.learned){key}.ToArray();SaveProfile();
        }
        Board coached;
        // Between two films: hint every answer of the opening, and notice when the goal stands on the field.
        void Coach()
        {
            if(!Training)return;
            // The match may have been saved when the profile could not be.
            if(match.openingCompleted){Learned(match.practice);return;}
            if(!canPlay||Carrying||coached==Board)return;
            var line=practice.clips[db.Preset(match.practice)];
            if(match.tape.seed!=line.tape.seed)return;
            if(Board.turn>1){
                // Say it once, in the match where the opening was missed.
                if(coached!=null)trainingNotice="Qua lượt mở màn mà lá chủ lực chưa ra sân. Mở Tạm dừng để đấu lại từ đầu.";
                coached=null;return;
            }
            int goal=db.Id(line.goal);
            bool stands=Array.Exists(Board.sides[0].units,u=>u.id==goal&&!u.hidden);
            // A hint must not close what the player has just opened.
            if(!stands&&(pendingDrop!=null||hasChoice))return;
            coached=Board;
            if(!stands){Suggest();return;}
            match.openingCompleted=true;
            Learned(line.key);
            SaveGame();
            trainingNotice="Đã tập xong bộ "+db.PlayDeck(db.Preset(line.key)).name+". Bạn có thể đánh tiếp với máy.";
        }
    }
}
