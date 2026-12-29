using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        Episode Current=>season.episodes[episode];
        string[] dialogue;
        int speaker,lineNumber,part,lineChoice;
        string who,line;
        // The ending of a won episode, opened again from the list.
        bool deciding,rerun;
        float lineAge;
        string ChapterDeck(int chapter)
        {
            if(storyPending&&chapter==SavedChapter&&menuStory!=null){
                var saved=menuStory.tape?.decks;
                if(saved!=null&&saved.Length>0&&!string.IsNullOrEmpty(saved[0]?.name))return DuelLanguage.DeckName(saved[0].name);
                if(!string.IsNullOrEmpty(menuStory.home))return DuelLanguage.DeckName(menuStory.home);
            }
            return chapter==0?DuelLanguage.Display("Mèo Meme  •  Hướng dẫn"):
                DuelLanguage.DeckName(profile.custom?.name??db.decks[profile.home].name);
        }
        // The first two episodes meet an easier bot than any on the free duel page.
        int StoryLevel(int chapter)=>chapter<2?0:profile.difficulty;
        static string BotLabel(int level)=>DuelLanguage.Exact("Máy")+"  •  "+
            DuelLanguage.Exact(level==0?"Dễ":level==3?"Tập sự":level==2?"Cao thủ":"Chiến thuật");
        const string ClockNotice="Mỗi bên có 5 phút để nghĩ. Hết giờ là thua.";
        void Chapters()
        {
            Header("Danh sách tập");
            if(page!=Place.Chapters)return;
            var e=season.episodes[chaptersPick];
            Text(R(48,136,352,38),"MÙA 01     /     8 TẬP",18,Mint,Face.Bold);
            for(int i=0;i<season.episodes.Length;i++)
                Box(R(48+48*i,178,42,6),Won(i)?Mint:i==chaptersPick?Sun:Thin,2);
            if(Button(R(456,136,256,48),"Kỷ vật   "+PrizeCount()+" / 8",null,true,17,true)){
                OpenSouvenirs(chaptersPick);return;
            }
            for(int i=0;i<season.episodes.Length;i++){
                float y=200+82*i;
                bool done=(profile.completed&(1<<i))!=0,open=i<=profile.unlocked;
                var rect=R(48,y,664,74);
                bool active=i==chaptersPick;
                Border(rect,active?Band:Hot(rect)?Lit:Panel,active?Mint:Thin,10,active?2:1);
                Mid(R(64,y,64,74),(i+1).ToString("00"),30,open?active?Mint:Ivory:Steel,Face.Number);
                Text(R(144,y,432,74),season.episodes[i].title,20,open?Ivory:Mute,Face.Bold,TextAnchor.MiddleLeft,false,15);
                if(storyPending&&i==SavedChapter){
                    Box(R(578,y+16,112,42),Sun,4);
                    Mid(R(590,y+16,88,42),"Đang đấu",16,Ink,Face.Bold,13);
                }else if(done){
                    Picture(R(640,y+9,56,56),Award(i));
                    if(profile.badge==i+1)Mid(R(544,y,88,74),"Đang đeo",13,Sun);
                }
                else if(!open)Right(R(560,y,136,74),"Chưa mở",14,Mute);
                else Chevron(new Vector2(684,y+37),1,Sun);
                if(Hit(rect,"Tập "+(i+1))){
                    if(!open)Tell("Thắng tập "+i+" để mở chặng này.");
                    else {chaptersPick=i;e=season.episodes[i];}
                }
            }
            Border(R(736,136,816,552),Panel,Thin,17);
            Box(R(736,160,6,104),Mint,2);
            Box(R(760,288,768,2),Thin);
            Box(R(756,492,492,180),C(0x172142),6);
            Text(R(768,160,752,40),"TẬP "+(chaptersPick+1).ToString("00")+"    /    "+e.scene.ToUpperInvariant(),17,Mint,Face.Bold);
            Text(R(768,200,752,80),e.title,42,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,23);
            var cardId=db.Id(e.card);
            Para(R(768,304,464,120),e.pitch,24,Ivory,Face.Bold,18);
            Text(R(768,504,464,40),"Gặp  •  "+db.decks[db.Preset(e.away)].name,19,Rose,Face.Bold);
            Picture(R(768,560,48,48),Award(chaptersPick));
            Text(R(832,564,400,40),(Won(chaptersPick)?"Đã có":"Thắng nhận")+"  •  "+e.prize,
                17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13);
            if(Hit(R(768,560,464,48),"Xem kỷ vật")){OpenSouvenirs(chaptersPick);return;}
            bool currentSave=storyPending&&chaptersPick==SavedChapter&&menuStory!=null;
            Text(R(768,428,464,26),BotLabel(currentSave?menuStory.level:StoryLevel(chaptersPick)),17,Sun,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            if(!profile.untimed)Text(R(768,454,464,26),ClockNotice,16,Pale,Face.Plain,TextAnchor.MiddleLeft,false,12);
            string deckCaption=DuelLanguage.Exact(currentSave?"Bộ trong ván đã lưu":"Bộ của bạn");
            SummaryText(R(768,617,464,56),deckCaption+"  •  "+ChapterDeck(chaptersPick),16,currentSave?Sun:Mint,Face.Bold,14,TextAnchor.MiddleLeft,true);
            var art=R(1284,304,208,335);
            var original=GUI.matrix;
            G.Rotate(4,art.center);
            Border(Inset(art,-7),Night,Won(chaptersPick)?Sun:Thin,9,2);
            prints.DrawFace(art,cardId,10);
            GUI.matrix=original;
            if(Hit(art,"Lá của tập"))Inspect(cardId);
            if(storyPending){
                if(Button(R(736,704,816,64),"TIẾP TỤC TẬP "+(SavedChapter+1),Sun,true,23,true)){LoadGame("chapter");return;}
            }else if(Button(R(736,704,816,64),"VÀO TẬP "+(chaptersPick+1),Sun,true,23,true)){ChooseChapter(true);return;}
            bool ending=Won(chaptersPick);
            int pitch=832/(2+(storyPending?1:0)+(ending?1:0)),x=736;
            Rect Next(){x+=pitch;return R(x-pitch,784,pitch-16,64);}
            if(storyPending&&Button(Next(),"VÀO TẬP "+(chaptersPick+1),null,true,18)){ChooseChapter(true);return;}
            if(Button(Next(),"Chọn bộ bài",null,chaptersPick!=0)){OpenLibrary(false);return;}
            if(ending&&Button(Next(),"XEM ĐOẠN KẾT")){BeginLines(chaptersPick,1);return;}
            if(Button(Next(),"Vào thẳng trận",null,true,17,true))ChooseChapter(false);
        }
        void BeginLines(int chapter,int phase,string accepted=null)
        {
            if(ViewingOnly())return;
            acceptedChapter=accepted;
            episode=chapter;part=phase;
            rerun=part==1&&page==Place.Chapters;
            lineChoice=part==0?0:!rerun?match?.answer??0:(profile.answered&(1<<chapter))==0?0:(profile.choiceFlags&(1<<chapter))!=0?2:1;
            dialogue=part==0?Current.intro:part==1?Current.win:new[]{Current.lose};
            if(part==1&&lineChoice>=1&&lineChoice<=2){
                dialogue=new string[Current.win.Length+1];
                dialogue[0]=Current.echo[lineChoice-1];
                Array.Copy(Current.win,0,dialogue,1,Current.win.Length);
            }
            lineNumber=0;deciding=false;
            Change(Place.Lines);stage.spin=0;
            // Both decks are known by now, so the hand is ready before it is dealt.
            var mine=episode==0?db.PlayDeck(db.Preset("meo")):profile.custom??db.PlayDeck(profile.home);
            if(part==0)prints.PrepareFaces(mine,db.PlayDeck(db.Preset(season.episodes[episode].away)));
            Speak(dialogue[0]);
        }
        void Speak(string sentence)
        {
            lineAge=0;
            var split=sentence.IndexOf('|');
            who=sentence.Substring(0,split);
            line=sentence.Substring(split+1);
            speaker=Array.IndexOf(Names,who);
            stage.studioIndex=speaker;
            var which=speaker>=0?speaker:1;
            if(speaker==-1)audioBus.Cue("flip");
            else{
                string cue=part==2?"lose":line.Contains("!")?"extra":line.Contains("?")?"trap":part==1?"win":"tap";
                stage.Preview(which,cue);
                audioBus.Cue("move");
            }
            if(speaker!=1&&line.Contains("Bit"))stage.Preview(1,"tap");
            // Use the original punctuation for acting and sound cues.
            string translated=DuelLanguage.Exact(sentence);
            line=translated.Substring(translated.IndexOf('|')+1);
            if(part==1&&episode==7&&lineNumber==dialogue.Length-1)
                for(int i=0;i<4;i++)stage.Preview(i,i==0?"damage":"win");
        }
        void TalkTick(float dt){lineAge+=dt;}
        void TalkNext()
        {
            if(deciding)return;
            if(lineNumber+1<dialogue.Length){Speak(dialogue[++lineNumber]);return;}
            if(part==0 && lineNumber==dialogue.Length-1){deciding=true;return;}
            EndTalk();
        }
        void Answer(bool second)
        {
            lineChoice=second?2:1;
            deciding=false;lineNumber=dialogue.Length;
            Speak(second?Current.br:Current.ar);
        }
        void EndTalk()
        {
            // A loss offers another deal. Pause and the original chapter entry
            // still let the player practise the exact same opening.
            if(part==2)RestartMatch(true);
            else if(part==0)StartGame(episode,false,lineChoice,acceptedChapter);
            else{
                if(!rerun)chaptersPick=Math.Min(episode+1,7);
                Change(Place.Chapters);
                // The season is over: all its prizes on one page.
                if(!rerun&&episode==7)OpenSouvenirs(7);
            }
        }
        void Talk()
        {
            if(Arrow(R(48,32,48,48),-1))Back();
            Text(R(120,32,264,48),"TẬP "+(episode+1).ToString("00")+"     /     "+Current.scene.ToUpperInvariant(),15,Mint,Face.Bold,TextAnchor.MiddleLeft,false,12);
            if(Button(R(1320,32,232,48),part==0?"Bỏ qua đoạn thoại":"Về danh sách tập",null,true,15)){
                if(part==0||part==1&&episode==7){EndTalk();return;}
                Change(Place.Chapters);return;
            }
            Mid(R(384,28,832,56),Current.title,41,Ivory,Face.Smash,23);
            float percent=deciding?1:Mathf.Min(1,(lineNumber+1f)/dialogue.Length);
            Box(R(480,96,640,3),Thin);Box(R(480,96,640*percent,3),Mint);
            // A new player comes here straight from the lobby, without the list of episodes.
            if(part==0)Text(R(384,106,832,32),BotLabel(StoryLevel(episode))+(profile.untimed?"":"     /     "+DuelLanguage.Exact(ClockNotice)),
                17,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,13,true);
            if(speaker>=0){
                var at=stage.StudioPos(speaker);
                Diamond(at.x,196+(profile.reduced?0:Mathf.Sin(uiTime*5)*5),17,Pet(speaker));
            }else Picture(R(751,148,98,98),Tile("mark"));
            var tint=speaker>=0?Pet(speaker):Sun;
            float y=640+(profile.reduced?0:9*(1-Mathf.Clamp01(lineAge/.18f)));
            Border(R(48,y,1504,208),Panel,tint,15,2);
            Box(R(96,y-24,224,48),tint,6);
            Mid(R(96,y-24,224,48),deciding?"BẠN":who.ToUpperInvariant(),22,Ink,Face.Smash);
            if(deciding){
                Text(R(96,y+36,1140,43),"Bạn sẽ làm gì?",24,Pale,Face.Bold);
                if(Button(R(96,y+112,696,64),Current.a,Mint,true,20,true))Answer(false);
                if(Button(R(808,y+112,696,64),Current.b,Sun,true,20,true))Answer(true);
            }else{
                Text(R(96,y+32,1092,144),line,31,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,DuelLanguage.Native?23:16,true);
                bool last=lineNumber>=dialogue.Length-1;
                string label=last?part==0?lineNumber==dialogue.Length?"Vào trận":"Trả lời":part==1?"Danh sách tập":"Thử lại":"Tiếp";
                if(Button(R(1236,y+72,268,64),label,Sun,true,21,true))TalkNext();
                if(Hit(R(90,157,1420,451),"Tiếp lời",true))TalkNext();
            }
        }
    }
}
