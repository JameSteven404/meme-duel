using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        IEnumerator PracticeTest()
        {
            profile.reduced=true;profile.away=1;profile.custom=null;
            opener=0;seedForTest=981;
            foreach(int target in new[]{0,-1}){
                StartGame(target,true);EndDeal();stage.CancelScene();
                Answer(Engine.Hint());FinishMoveSave();SaveGame();Home();
            }
            var table=File.ReadAllText(Journal.PathOf("table"));
            var chapter=File.ReadAllText(Journal.PathOf("chapter"));
            int count=0,reloads=0;
            for(int n=0;n<db.decks.Length;n++){
                profile.home=n;opener=1;profile.difficulty=n%3+1;
                GoSetup();
                yield return Drawn;yield return Drawn;
                if(n==6)Snap("setup");
                yield return Press("Học cách đánh");
                var line=practice.clips[n];
                Verify(overlay==Overlay.Training&&!resumeTraining,"new practice "+line.key);
                Verify(practiceMatches[n]>=0&&practiceMatches[n]<=line.shown.Length,"practice face count "+line.key);
                if(n==0){
                    int clean=0;
                    for(int k=0;k<practice.clips.Length;k++)
                        if(practiceMatches[k]==practice.clips[k].shown.Length)clean++;
                    Verify(clean==practice.clips.Length,"each practice opening uses verified pictures, "+clean);
                    var seen=new System.Collections.Generic.HashSet<int>();
                    for(int j=0;j<clean;j++){
                        Verify(practiceMatches[trainingPick]==practice.clips[trainingPick].shown.Length&&seen.Add(trainingPick),
                            "verified lesson order "+j);
                        yield return Press("Bài khác đã khớp ảnh");
                    }
                    Verify(trainingPick==n&&profile.home==n&&!resumeTraining,"lesson cycle without changing free play");
                    Snap("checked-openings");
                    Debug.Log("Checked lesson art • "+clean+" / "+practice.clips.Length);
                }
                if(n==6||line.codes.Length>=6||n==db.decks.Length-1||n==10||n==20||n==27){
                    Snap("intro-"+n);
                    yield return Press("Đọc "+line.codes[0]);
                    Verify(inspectId==db.Id(line.codes[0])&&overlay==Overlay.Inspect,"see starter");
                    yield return Press("Quay lại");
                    Verify(overlay==Overlay.Training,"return to instructions");
                }
                yield return Press("Bắt đầu bài tập");
                Verify(match.level==profile.difficulty&&match.practice==line.key&&match.first==0&&ActiveFile==PracticeFile(n),"practice settings");
                int goal=db.Id(line.goal);
                bool reloaded=n%6!=0;
                for(int step=0;!match.openingCompleted;step++){
                    yield return WaitForHuman(false);
                    for(int k=0;k<240&&!isHint&&!match.openingCompleted;k++)yield return Drawn;
                    if(match.openingCompleted)break;
                    Verify(step<60&&Board.turn==1&&!Learned(n),"still the opening of "+line.key+" at "+step);
                    Verify(isHint,"every answer is shown "+line.key+" "+step);
                    if(n==6)Snap("teach-"+step);
                    if(step==1&&!reloaded){
                        reloaded=true;reloads++;
                        string before=JsonUtility.ToJson(packet.view);
                        Home();yield return Drawn;
                        profile.home=n;GoSetup();yield return Drawn;yield return Drawn;
                        yield return Press("Học cách đánh");
                        Verify(resumeTraining&&!olderTraining,"practice save found");
                        yield return Press("Tập lại từ đầu");
                        yield return Press("Quay lại");
                        Verify(overlay==Overlay.Training,"still in practice sheet");
                        yield return Press("Tiếp tục ván tập");
                        Verify(before==JsonUtility.ToJson(packet.view),"restore "+line.key);
                        continue;
                    }
                    Verify((uint)picked<Picks.Length&&picked==PracticeHint(),"play the visible practice hint "+line.key+" "+step);
                    Answer(picked);count++;
                }
                Verify(Learned(n)&&Array.Exists(Board.sides[0].units,u=>u.id==goal&&!u.hidden)&&Board.turn==1,"the goal stands on the field "+line.key);
                yield return WaitForHuman(false);
                Verify(Journal.Read<MatchFile>(PracticeFile(n)).openingCompleted,"kept "+line.key);
                if(n==6){yield return Drawn;Snap("complete");}
                // The match goes on against the computer.
                for(int k=0;k<4000&&Board.turn<2&&!Board.Over;k++){
                    stage.CancelScene();
                    if(human&&SkippedReply<0&&canPlay)Answer(Engine.Hint());
                    yield return Drawn;
                }
                Verify(Board.turn>=2,"bot continues "+line.key);
                Home();
            }
            Verify(profile.learned.Length==db.decks.Length&&Journal.Read<Profile>("player").learned.Length==db.decks.Length,"completed every lesson");
            // Ending the first turn without the goal is said once, and the match goes on.
            profile.home=6;StartPractice(6);
            for(int k=0;k<6000&&toast!="Qua lượt mở màn mà lá chủ lực chưa ra sân. Mở Tạm dừng để đấu lại từ đầu."&&!Board.Over;k++){
                stage.CancelScene();
                if(human&&SkippedReply<0&&canPlay&&(Board.turn<2?coached!=null:Board.turn%2==0)){int end=Verb("end");Answer(end>=0?end:Engine.Hint());}
                yield return Drawn;
            }
            Verify(toast=="Qua lượt mở màn mà lá chủ lực chưa ra sân. Mở Tạm dừng để đấu lại từ đầu."&&coached==null&&!Journal.Read<MatchFile>(PracticeFile(6)).openingCompleted,"a missed opening is said • turn "+Board.turn+" rev "+Board.rev+" • "+toast+" • "+(coached==null));
            yield return Drawn;Snap("missed");Home();
            // A practice match left behind by the rules before these is not opened, and its file is kept.
            {
                var old=JsonUtility.FromJson<MatchFile>(File.ReadAllText(Journal.PathOf(PracticeFile(6))));
                old.tape.version=Tape.Current-1;
                string bytes=JsonUtility.ToJson(old);
                foreach(string end in new[]{"",".bak"})File.WriteAllText(Journal.PathOf(PracticeFile(6))+end,bytes);
                profile.home=6;GoSetup();yield return Drawn;yield return Drawn;
                yield return Press("Học cách đánh");
                Verify(!resumeTraining,"an older practice match is not offered");
                yield return Press("Bắt đầu bài tập");yield return Drawn;
                Verify(page==Place.Arena&&Board.rev==0&&match.tape.version==Tape.Current,"a new one begins");
                Verify(Array.Exists(Directory.GetFiles(Journal.Root,"practice-"+db.decks[6].id+".json.old-*.json"),p=>File.ReadAllText(p)==bytes),"the older file is kept");
                Home();
            }
            Verify(table==File.ReadAllText(Journal.PathOf("table"))&&chapter==File.ReadAllText(Journal.PathOf("chapter")),
                "kept free and story saves intact");
            Debug.Log("Practice • "+db.decks.Length+" decks, "+count+" answers, "+reloads+" reloads, independent saves");
        }
    }
}
