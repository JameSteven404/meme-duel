using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using Tune=MemeDuel.DuelAudio.Tune;

namespace MemeDuel
{
    // The sounds and songs the owner heard and approved are the ones that play, each at its own moment.
    internal sealed partial class DuelClient
    {
        static readonly (string cue,int variant,string file)[] approvedSounds={
            ("tap",0,"nut"),("skip",0,"nut"),("draw",0,"rut"),("move",0,"rut"),("flip",0,"up"),("shatter",0,"la-vo"),
            ("summon",0,"goi-thuong"),("tribute",0,"goi"),("special",0,"goi-dac-biet"),("reveal",0,"lat-len"),
            ("boss",0,"goi-boss"),("invade",0,"goi-db-lon"),("fusion",0,"dung-hop"),("ritual",0,"nghi-le"),("synchro",0,"dong-bo"),("xyz",0,"xep-chong"),("link",0,"lien-ket"),
            ("fusion-near",0,"dung-hop-ngan"),("ritual-near",0,"nghi-le-ngan"),("synchro-near",0,"dong-bo-ngan"),("xyz-near",0,"xep-chong-ngan"),("link-near",0,"lien-ket-ngan"),
            ("chain",0,"hieu-ung"),("trap",0,"hieu-ung"),
            ("linkup",0,"chuoi-1"),("linkup",1,"chuoi-2"),("linkup",2,"chuoi-3"),("linkup",3,"chuoi-4"),("linkup",7,"chuoi-4"),
            ("succeed",0,"giai"),("negated",0,"vo-hieu"),("attack",0,"lao"),("slam",0,"trung"),
            ("directHit",0,"danh-thang"),("finishHit",0,"danh-thang"),("damage",0,"mat-diem"),("heal",0,"hoi-diem"),
            ("coin",0,"tung-xu"),("coinland",0,"xu-roi"),("turn",0,"den-luot"),("clock",0,"sap-het-gio"),("quake",0,"san-sup"),
            ("cadence",0,"nhac-vu-cong"),("win",0,"thang"),("lose",0,"thua"),("tie",0,"hoa"),
            ("horn",0,"m-coi"),("companion",0,"m-meo")};
        // Every way to summon and what it must sound like, in the full scene and without it.
        static readonly (string way,string big,string small)[] voices={
            ("normal","boss","summon"),("tribute","boss","tribute"),("special","invade","special"),("flip","reveal","reveal"),
            ("fusion","fusion","fusion-near"),("ritual","ritual","ritual-near"),("synchro","synchro","synchro-near"),("xyz","xyz","xyz-near"),("link","link","link-near")};
        static float[] PackedSound(string file)
        {
            var bytes=File.ReadAllBytes(Path.Combine(Application.streamingAssetsPath,"Sound",file+".wav"));
            int channels=BitConverter.ToInt16(bytes,22),frames=(bytes.Length-44)/2/channels;
            Verify(BitConverter.ToInt32(bytes,24)==48000&&BitConverter.ToInt16(bytes,34)==16,"format "+file);
            var pcm=new float[frames*2];
            for(int i=0;i<pcm.Length;i++)pcm[i]=BitConverter.ToInt16(bytes,44+2*(channels==2?i:i/2))/32768f;
            return pcm;
        }
        static void SameSound(AudioClip clip,string file)
        {
            var want=PackedSound(file);
            var got=new float[clip.samples*2];
            Verify(clip.frequency==48000&&clip.channels==2&&got.Length==want.Length&&clip.GetData(got,0),"shape of "+file);
            for(int i=0;i<got.Length;i++)if(Math.Abs(got[i]-want[i])>.0001f)throw new InvalidDataException(file+" differs at "+i);
        }
        IEnumerator SoundTest()
        {
            var heard=new List<string>();
            audioBus.Heard=heard.Add;
            foreach(var (cue,variant,file) in approvedSounds){
                AudioSource voice=null;
                for(int wait=0;wait<3;wait++)yield return Drawn;
                audioBus.Cue(cue,variant);
                voice=Array.Find(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.isPlaying&&s.clip&&s.clip.name.StartsWith(file+"-")&&char.IsDigit(s.clip.name[file.Length+1]));
                Verify(voice!=null,cue+" plays "+file);
                SameSound(voice.clip,voice.clip.name);
                sampleCount++;
            }
            var takes=new List<string>();
            for(int i=0;i<6;i++){
                audioBus.Cue("summon");
                takes.Add(Array.Find(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.isPlaying&&s.clip.name.StartsWith("goi-thuong-")).clip.name);
                audioBus.Cue("turn");
            }
            Verify(new HashSet<string>(takes.GetRange(0,3)).Count==3&&takes[0]==takes[3]&&takes[1]==takes[4],"takes alternate "+string.Join(",",takes));
            // No two ways may share a file, in the scene or out of it.
            var owners=new Dictionary<string,string>();
            foreach(var (way,big,small) in voices)foreach(string cue in new[]{big,small}){
                Verify(DuelAudio.Arrival(way,cue==big)==cue,"voice of "+way+" "+cue);
                if(cue!="boss"&&cue!="reveal")Verify(owners.TryAdd(Array.Find(approvedSounds,a=>a.cue==cue).file,cue),"shared voice "+cue);
            }
            // The jokes share one voice and leave each other room.
            heard.Clear();
            audioBus.nextJoke=0;
            foreach(string joke in new[]{"boom","scratch","trombone"})audioBus.Cue(joke);
            Verify(heard.Count==1&&heard[0]=="boom","jokes stay rare "+string.Join(",",heard));

            for(int wait=0;wait<900&&!audioBus.MusicReady;wait++)yield return Drawn;
            foreach(Tune tune in Enum.GetValues(typeof(Tune))){
                audioBus.Playing=tune;
                for(int wait=0;wait<40;wait++)yield return Drawn;
                var songs=Array.FindAll(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.loop&&s.isPlaying);
                Verify(songs.Length==1&&songs[0].volume>0,"one song at a time "+tune+" "+songs.Length);
                SameSound(songs[0].clip,"nhac-"+tune switch{Tune.Menu=>"sanh",Tune.Duel=>"tran",Tune.Tense=>"cang",_=>"boss"});
                sampleCount++;
            }
            Verify(DuelAudio.TuneFor(false,8000,Tune.Duel)==Tune.Duel&&DuelAudio.TuneFor(false,2000,Tune.Duel)==Tune.Tense&&
                DuelAudio.TuneFor(false,2900,Tune.Tense)==Tune.Tense&&DuelAudio.TuneFor(false,3100,Tune.Tense)==Tune.Duel&&
                DuelAudio.TuneFor(false,2900,Tune.Duel)==Tune.Duel&&DuelAudio.TuneFor(true,500,Tune.Boss)==Tune.Boss,"song follows the lowest points");

            profile.shortEffects=profile.reduced=false;
            // Points only sink here, so the song may only grow tenser until the table is quiet again.
            foreach(string key in new[]{"hit-heavy","hit-final","heal"}){
                heard.Clear();profile.familiar=0;
                OpenProbe(key);
                int cued=-1,met=-1,n=0;
                for(;n<1350&&(playingReplay||stage.Busy);n++){
                    int before=heard.Count;
                    yield return Drawn;
                    for(int i=before;i<heard.Count;i++)if(heard[i] is "directHit" or "finishHit")cued=n;
                    if(met<0&&stage.DirectContact)met=n;
                    if(stage.Busy&&!Board.Over){
                        int low=Mathf.Min(stage.Points(0,Board.sides[0].lp),stage.Points(1,Board.sides[1].lp));
                        if(low<=2000)Verify(audioBus.Playing==Tune.Tense,"tense at "+low);
                    }
                }
                string all=string.Join(" ",heard);
                Debug.Log("SOUND "+key+" • "+all+" • cue "+cued+" • contact "+met);
                foreach(string old in new[]{"coil","rush","drop","charge","impact","tick","stop","empty","resolve","land"})
                    Verify(!heard.Contains(old),"retired "+old+" in "+key);
                if(key=="heal"){Verify(heard.Contains("heal")&&!heard.Contains("damage"),"heal: "+all);continue;}
                // The blow in the file lands 0.19 s after it starts, on the frame the card arrives.
                Verify(cued>=0&&met-cued is >=4 and <=8,"blow on contact "+key+" "+cued+"/"+met);
                Verify(heard.Contains("attack")&&heard.Contains("damage"),"strike: "+all);
                bool last=key=="hit-final";
                Verify(heard.Contains("horn")==last&&heard.Contains("quake")==last&&heard.Contains("lose")==last,"only the last blow is a finish: "+all);
                if(last)Verify(audioBus.Playing==Tune.Duel,"calm after the end");
            }
            // Each way to summon, filmed on its own: one voice, the right one, and its blow falls when the card lands.
            foreach(var (way,big,title) in callings){
                heard.Clear();
                OpenProbe(Arriving(way,big,title));
                var own=Array.Find(voices,v=>v.way==way);
                string want=big?own.big:own.small;
                float lands=-1;string caption=null;
                for(int k=0;k<1800&&(playingReplay||stage.Busy||k==0);k++){
                    int before=heard.Count;
                    yield return Drawn;
                    for(int h=before;h<heard.Count;h++)if(heard[h]==want){lands=stage.LandsIn;caption=big?SummonTitle:null;}
                }
                var called=heard.FindAll(c=>Array.Exists(voices,v=>v.big==c||v.small==c));
                Debug.Log("SOUND "+way+(big?" big":"")+" • "+string.Join(" ",heard)+" • lands in "+lands);
                Verify(called.Count==1&&called[0]==want,"one voice for "+title+": "+string.Join(" ",called));
                Verify(way=="flip"||lands>(big?.90f:.16f)&&lands<(big?.98f:.24f),want+" is late or early "+lands);
                Verify((caption=="Triệu hồi đặc biệt")==(big&&way=="special"),"title of "+title+": "+caption);
            }
            heard.Clear();
            for(int i=0;i<clipTitles.Length;i++){
                int from=heard.Count;
                PlayClip(i);
                for(int k=0;k<1800&&(playingReplay||stage.Busy||k==0);k++)yield return Drawn;
                Debug.Log("SOUND clip "+reel.clips[i].key+" • "+string.Join(" ",heard.GetRange(from,heard.Count-from)));
            }
            foreach(string cue in new[]{"slam","shatter","linkup","succeed"})Verify(heard.Contains(cue),"never heard "+cue);
            // One cue of each kind on a quiet table. An empty answer means the scene itself makes the sound later.
            stage.CancelScene();
            Board.resolution=Array.Empty<ResolvedLink>();
            foreach(var (kind,sound) in new[]{("setunit","flip"),("set","flip"),("draw","draw"),("roll","coinland"),("spell","chain"),("trap","trap"),("effect",""),("damage",""),("heal",""),("break","")}){
                heard.Clear();
                Board.cues=new[]{new Cue{kind=kind,text="",entry="",side=0,slot=-1,id=-1,dest=0,target=-1,paid=Array.Empty<Offering>()}};
                stage.Play(Board,Board,true);
                Verify(string.Join(" ",heard)==sound,"cue "+kind+": "+string.Join(" ",heard));
                stage.CancelScene();
            }
            // A long result stays with its match, and the decorating screen belongs to the lobby.
            audioBus.Cue("lose");
            Home();
            Verify(!Array.Exists(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.isPlaying&&s.clip.name=="thua-1"),"result sound left behind");
            Change(Place.Field);Verify(audioBus.Playing==Tune.Menu,"song of the decorating screen");Home();
            // Reduced effects only calm the picture.
            heard.Clear();profile.reduced=true;
            OpenProbe("hit-final");
            for(int n=0;n<900&&(playingReplay||stage.Busy||n==0);n++)yield return Drawn;
            Debug.Log("SOUND reduced • "+string.Join(" ",heard));
            // A reduced replay has no ending scene, so the result sound is not expected here.
            foreach(string cue in new[]{"attack","damage","horn"})Verify(heard.Contains(cue),"reduced effects lost "+cue);
            profile.reduced=false;
            audioBus.Heard=null;
        }
    }
}
