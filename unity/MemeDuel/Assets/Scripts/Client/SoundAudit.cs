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
            ("boss",0,"goi-boss"),("invade",0,"goi-db-lon"),("leap",0,"vot-ra"),("fusion",0,"dung-hop"),("ritual",0,"nghi-le"),("synchro",0,"dong-bo"),("xyz",0,"xep-chong"),("link",0,"lien-ket"),
            ("fusion-near",0,"dung-hop-ngan"),("ritual-near",0,"nghi-le-ngan"),("synchro-near",0,"dong-bo-ngan"),("xyz-near",0,"xep-chong-ngan"),("link-near",0,"lien-ket-ngan"),
            ("chain",0,"hieu-ung"),("trap",0,"hieu-ung"),
            ("linkup",0,"chuoi-1"),("linkup",1,"chuoi-2"),("linkup",2,"chuoi-3"),("linkup",3,"chuoi-4"),("linkup",7,"chuoi-4"),
            ("succeed",0,"giai"),("negated",0,"vo-hieu"),("attack",0,"lao"),("slam",0,"trung"),
            ("directHit",0,"danh-thang"),("finishHit",0,"danh-thang"),("damage",0,"mat-diem"),("heal",0,"hoi-diem"),
            ("coin",0,"tung-xu"),("coinland",0,"xu-roi"),("passage",0,"vao-tran"),("table",0,"mo-san"),("turn",0,"den-luot"),("clock",0,"sap-het-gio"),("quake",0,"san-sup"),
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
        // Four destinations in quick succession. The next song takes a share of the
        // previous mix, even if the last two have not finished their crossfade.
        IEnumerator CheckSongLevels()
        {
            var tracks=Array.FindAll(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.loop);
            audioBus.SetVolume(.5f,.5f);
            try{
                foreach(var tune in new[]{Tune.Duel,Tune.Tense,Tune.Menu,Tune.Boss}){
                    audioBus.Playing=tune;
                    for(int step=0;step<5;step++){
                        yield return Drawn;
                        float power=0;
                        foreach(var s in tracks)if(s.isPlaying)power+=s.volume*s.volume;
                        Verify(Mathf.Abs(power-.25f)<.001f,"music dipped on rapid switch to "+tune+" "+power);
                    }
                }
            }finally{ApplyAudioSettings();}
        }

        void CheckSoundTransport()
        {
            var sources=audioBus.GetComponentsInChildren<AudioSource>();
            AudioSource Live(string name)=>Array.Find(sources,s=>s.isPlaying&&s.clip&&s.clip.name.StartsWith(name));
            var heard=audioBus.Heard;
            audioBus.SetBattle(true);audioBus.SetVolume(0,.5f);
            try{
                audioBus.Cue("attack");audioBus.Cue("summon");
                audioBus.MateCue(1,0);audioBus.Cue("companion",1);
                var attack=Live("lao-");var arrival=Live("goi-thuong-");
                Verify(attack!=null&&arrival!=null,"attack and summon started");
                var original=arrival.clip;
                audioBus.SetPlayback(true,2,0);
                Verify(!attack.isPlaying&&!arrival.isPlaying&&attack.pitch==2,"attack follows pause");
                Verify(audioBus.Preview("summon")&&audioBus.PreviewPlaying&&!audioBus.Preview("summon"),"one tap one preview");
                var audition=Live("goi-thuong-");
                Verify(audition!=null&&audition!=arrival&&audition.pitch==1&&arrival.clip==original,"preview owns its voice");
                Verify(audioBus.Preview("slam")&&Live("goi-thuong-")==null,"preview changes immediately");
                audioBus.StopPreview();
                audioBus.SetPlayback(false,1.5f,0);
                Verify(!audioBus.PreviewPlaying&&attack.isPlaying&&attack.pitch==1.5f&&arrival.isPlaying,"resume after audition");
                Verify(Live("mate 1")!=null&&Live("companion 1")!=null,"resume suspended pet after audition");
                audioBus.Cue("lose");audioBus.DropAction();
                Verify(!attack.isPlaying&&Live("thua-")!=null,"skip leaves the result intact");
                audioBus.ResetReplaySound();
                Verify(Live("thua-")==null,"seek clears the result");
                audioBus.Cue("coin");audioBus.Cue("coinland");
                Verify(Live("tung-xu-")==null&&Live("xu-roi-")!=null,"early landing ends the throw");
                audioBus.SetPlayback(false,1,0);
                int buttons=0;
                audioBus.Heard=cue=>{if(cue=="tap"||cue=="skip")buttons++;};
                audioBus.SetVolume(0,0);audioBus.Cue("tap");audioBus.Cue("skip");
                Verify(buttons==0,"muted button and skip");
                audioBus.SetVolume(0,.5f);audioBus.Cue("summon");
                audioBus.Cue("tap");audioBus.Cue("skip");
                Verify(buttons==1&&Live("nut-")!=null&&Live("goi-thuong-")==null,"one button sound and full skip cleanup");
                audioBus.SetVolume(0,0);audioBus.SetVolume(0,.5f);audioBus.Cue("skip");
                Verify(buttons==2&&Live("nut-")!=null,"keyboard skip after unmuting");
                Verify(Mathf.Abs(Live("nut-").volume-.21f)<.0001f,"a button stays under the table");
                audioBus.MateCue(1,0);audioBus.Cue("companion",1);audioBus.Cue("clock");audioBus.Cue("hover");
                Verify(Live("mate 1")!=null&&Live("companion 1")!=null&&Live("hover ")!=null,"wardrobe and menu tails");
                Verify(audioBus.Preview("flip",inWardrobe:true)&&Live("nut-")==null&&Live("hover ")==null&&
                    Live("mate 1")==null&&Live("companion 1")==null&&Live("sap-het-gio-")!=null,"clean audition, live warning");
                Verify(Live("sap-het-gio-").volume==.5f&&Live("up-").volume==.5f,"the warning and an audition keep their level");
                audioBus.Heard=heard;
                CheckSoundCapture();
                CheckMuteEdges();
            }finally{
                audioBus.Heard=heard;
                audioBus.SetPlayback(false,1,0);
                audioBus.ResetReplaySound();audioBus.StopPreview();ApplyAudioSettings();
            }
        }

        // New headphones restart the sound engine. Every song and sound must be made again.
        IEnumerator CheckDeviceChange()
        {
            Verify(AudioSettings.Reset(AudioSettings.GetConfiguration()),"sound engine restarted");
            yield return Drawn;
            for(int wait=0;wait<900&&!audioBus.MusicReady;wait++)yield return Drawn;
            for(int wait=0;wait<3;wait++)yield return Drawn;
            var songs=Array.FindAll(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.loop&&s.isPlaying);
            Verify(songs.Length==1&&songs[0].clip,"music after a device change "+songs.Length);
            SameSound(songs[0].clip,songs[0].clip.name);
            audioBus.Cue("turn");
            var voice=Array.Find(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.isPlaying&&s.clip&&s.clip.name=="den-luot-1");
            Verify(voice!=null,"cue after a device change");
            SameSound(voice.clip,"den-luot-1");
        }

        static double CutWeight(int distance)
        {
            const int edge=3*48000/1000;
            if(distance>=edge)return 1;
            double t=distance/(double)(edge-1);
            return t*t*(3-2*t);
        }

        // Read actual output, not the list of scheduled cues. The audition at frame
        // three stays at normal speed while the battle is frozen in the middle of a hit.
        void CheckSoundCapture()
        {
            const int block=48000/movieRate;
            var attack=PackedSound("lao-1");var flip=PackedSound("up-1");var button=PackedSound("nut-2");
            var rates=new[]{1f,1f,0f,0f,2f,2f,.75f,0f,0f,1f,1f};
            string path=Path.Combine(audit,"sound-transport.wav");
            audioBus.BeginCapture(movieRate);
            try{
                audioBus.Cue("attack");
                for(int n=0;n<rates.Length;n++){
                    if(n==2)audioBus.SetPlayback(true,2,0);
                    if(n==3){
                        audioBus.Cue("tap");audioBus.Cue("hover");
                        Verify(audioBus.Preview("flip")&&audioBus.PreviewPlaying,"preview in movie");
                    }
                    if(n==4){audioBus.StopPreview();audioBus.SetPlayback(false,2,0);}
                    if(n==6)audioBus.SetPlayback(false,.75f,0);
                    if(n==7)audioBus.DropAction();
                    if(n==9)audioBus.Cue("tap");
                    audioBus.CaptureFrame();
                }
            }finally{audioBus.EndCapture(path);}
            var wav=File.ReadAllBytes(path);
            Verify(wav.Length==44+4*block*rates.Length,"transport movie length");
            double at=0;
            // The end of a recording fades out, so its last frame is not compared.
            for(int n=0;n<rates.Length-1;n++){
                for(int i=0;i<block;i++,at+=rates[n]){
                    for(int ch=0;ch<2;ch++){
                        int pos=(int)at*2+ch;
                        double value=n==9 ? button[i*2+ch]*.42 : n==3 ? flip[i*2+ch] : rates[n]==0 ? 0 :
                            attack[pos]+(attack[pos+2]-attack[pos])*(at-(int)at);
                        if(n is 1 or 3 or 6)value*=CutWeight(block-1-i);
                        if(n==4)value*=CutWeight(i);
                        int got=BitConverter.ToInt16(wav,44+4*(n*block+i)+2*ch);
                        if(Math.Abs(got-value*.5*32767)>2)
                            throw new InvalidDataException("Audio transport mismatch at "+n+"/"+i+"/"+ch);
                    }
                }
            }
            Debug.Log("SOUND • pause, preview, resume, 2×, 0.75×, cancel • "+(2*block*rates.Length)+" PCM samples");
        }

        // Exercise both mute boundaries, a skip followed by a seek and a paused
        // audition. The loop keeps its exact position through every silent frame.
        void CheckMuteEdges()
        {
            const int block=48000/movieRate,edge=48000/200,frames=91;
            string path=Path.Combine(audit,"sound-mute.wav");
            audioBus.SetBattle(true);audioBus.SetVolume(0,0);
            audioBus.BeginCapture(movieRate);
            try{
                for(int n=0;n<frames;n++){
                    switch(n){
                        case 0:case 1:case 80:case 81:case 84:audioBus.SetVolume(0,0);break;
                        case 18:audioBus.SetVolume(.25f,.5f);audioBus.Cue("lose");break;
                        case 21:audioBus.DropAction();audioBus.Cue("skip");break;
                        case 35:audioBus.ResetReplaySound();break;
                        case 46:audioBus.SetPlayback(true,2,0);audioBus.Preview("slam");break;
                        case 51:case 56:case 61:case 66:case 71:audioBus.Preview("slam");break;
                        case 77:audioBus.StopPreview();break;
                        case 82:audioBus.SetPlayback(false,.75f,0);audioBus.SetVolume(.25f,.5f);break;
                        case 85:audioBus.SetVolume(.25f,.5f);break;
                        // The music can fade out and back without softening a fresh attack.
                        case 87:audioBus.SetVolume(0,.5f);break;
                        case 88:audioBus.SetPlayback(false,1,0);audioBus.Cue("attack");break;
                        case 89:audioBus.SetVolume(.25f,.5f);break;
                    }
                    Verify(audioBus.ClipGain==0,"private clip blocked while recording");
                    audioBus.CaptureFrame();
                }
            }finally{audioBus.EndCapture(path);}
            var wav=File.ReadAllBytes(path);
            Verify(wav.Length==44+frames*block*4&&audioBus.ClipGain==.5f,"mute length and restored effects gain");
            var song=PackedSound("nhac-tran");var result=PackedSound("thua-1");var hit=PackedSound("trung-1");
            var attack=PackedSound("lao-1");
            for(int n=0;n<frames-1;n++){
                bool silent=n<18||n is 80 or 81 or 84 or 87;
                if(!silent&&n is not (34 or 45 or 49 or 50 or 51 or 76 or 79 or 82 or 83 or 85 or 86 or 88 or 89))continue;
                for(int i=0;i<block;i++)for(int ch=0;ch<2;ch++){
                    int p=2*(n*block+i)+ch;
                    // The result survives skip until the seek at 35. Replacing a preview
                    // at 51 only softens the old tail. By 76 the music must be back.
                    double want=silent||n==88?0:song[p]*.25*(n is 34 or 49 or 50 or 51 ? .7 : 1);
                    double release=CutWeight(block-1-i);
                    if(n==34)want+=result[p-2*18*block]*.5*release;
                    if(n is 49 or 50 or 51 or 76){
                        int first=n==76?71:n==51?51:46;
                        want+=hit[p-2*first*block]*.5*(n is 50 or 76?release:1);
                    }
                    if(n==86)want*=release;
                    if(n==89)want*=CutWeight(i);
                    if(n is 88 or 89)want+=attack[p-2*88*block]*.5;
                    if(n is 79 or 83)want*=Math.Min(1,(block-1-i)/(double)edge);
                    if(n is 82 or 85)want*=Math.Min(1,i/(double)edge);
                    int actual=BitConverter.ToInt16(wav,44+2*p);
                    if(Math.Abs(actual-32767*want)>(silent?0:2))
                        throw new InvalidDataException("Music or mute mismatch at "+n+"/"+i+"/"+ch);
                }
            }
            Debug.Log("SOUND • cut, pause, music slider, consecutive mutes • 3 ms channel / 5 ms master");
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
            float until=audioBus.nextJoke;
            audioBus.SetBattle(true);audioBus.Cue("boom");
            audioBus.ResetReplaySound();audioBus.Cue("scratch");
            audioBus.SetVolume(0,0);ApplyAudioSettings();audioBus.Cue("trombone");
            Verify(heard.Count==1&&heard[0]=="boom"&&audioBus.nextJoke==until,"one joke across clips, seek and mute "+string.Join(",",heard));
            audioBus.Cue("horn");audioBus.Cue("boom");
            Verify(heard.Count==2&&heard[1]=="horn","terminal horn overrides the gap");
            audioBus.SetBattle(false);

            for(int wait=0;wait<900&&!audioBus.MusicReady;wait++)yield return Drawn;
            foreach(Tune tune in Enum.GetValues(typeof(Tune))){
                audioBus.Playing=tune;
                // One song hands over to the next in 1.7 s of real time.
                for(float end=Time.unscaledTime+2;Time.unscaledTime<end;)yield return Drawn;
                var songs=Array.FindAll(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.loop&&s.isPlaying);
                Verify(songs.Length==1&&songs[0].volume>0,"one song at a time "+tune+" "+songs.Length);
                SameSound(songs[0].clip,"nhac-"+tune switch{Tune.Menu=>"sanh",Tune.Duel=>"tran",Tune.Tense=>"cang",_=>"boss"});
                sampleCount++;
            }
            yield return CheckSongLevels();
            Verify(DuelAudio.TuneFor(false,8000,Tune.Duel)==Tune.Duel&&DuelAudio.TuneFor(false,2000,Tune.Duel)==Tune.Tense&&
                DuelAudio.TuneFor(false,2900,Tune.Tense)==Tune.Tense&&DuelAudio.TuneFor(false,3100,Tune.Tense)==Tune.Duel&&
                DuelAudio.TuneFor(false,2900,Tune.Duel)==Tune.Duel&&DuelAudio.TuneFor(true,500,Tune.Boss)==Tune.Boss,"song follows the lowest points");

            profile.shortEffects=profile.reduced=false;
            // Points only sink here, so the song may only grow tenser until the table is quiet again.
            foreach(string key in new[]{"hit-heavy","hit-final","heal"}){
                heard.Clear();profile.familiar=0;
                OpenProbe(key);
                int launched=-1,cued=-1,met=-1,points=-1,still=-1,horn=-1,n=0;
                float thud=0;
                for(;n<1350&&(playingReplay||stage.Busy);n++){
                    int before=heard.Count;
                    yield return Drawn;
                    for(int i=before;i<heard.Count;i++){
                        if(heard[i]=="attack")launched=n;
                        if(heard[i]=="damage"){
                            points=n;
                            string clip=Array.Find(audioBus.GetComponentsInChildren<AudioSource>(),
                                s=>s.isPlaying&&s.clip&&(s.clip.name=="mat-diem-1"||s.clip.name.StartsWith("count ")))?.clip.name;
                            Verify(clip!=null,"no counter sound in "+key);
                            thud=(7+(clip[0]=='c'?int.Parse(clip.Substring(6)):0))*DuelAudio.CountTick;
                        }
                        if(heard[i]=="horn")horn=n;
                        if(heard[i] is "directHit" or "finishHit")cued=n;
                    }
                    if(met<0&&stage.DirectContact)met=n;
                    if(points>=0&&still<0&&(stage.Striking||stage.Finale)&&stage.CounterTime>=1)still=n;
                    if(stage.Busy&&!Board.Over){
                        int low=Mathf.Min(stage.Points(0,Board.sides[0].lp),stage.Points(1,Board.sides[1].lp));
                        if(low<=2000)Verify(audioBus.Playing==Tune.Tense,"tense at "+low);
                    }
                }
                string all=string.Join(" ",heard);
                Debug.Log("SOUND "+key+" • "+all+" • attack "+launched+" • cue "+cued+" • contact "+met);
                foreach(string old in new[]{"coil","rush","drop","charge","impact","tick","stop","empty","resolve","land"})
                    Verify(!heard.Contains(old),"retired "+old+" in "+key);
                bool Music()=>Array.Exists(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.loop&&s.volume>0);
                if(key=="heal"){
                    Verify(heard.Contains("heal")&&!heard.Contains("damage"),"heal: "+all);
                    Verify(Music(),"the next table has music again");
                    continue;
                }
                // The blow in the file lands 0.19 s after it starts, on the frame the card arrives.
                Verify(cued>=0&&met-cued is >=4 and <=8,"blow on contact "+key+" "+cued+"/"+met);
                Verify(heard.FindAll(c=>c=="attack").Count==1&&launched>=0&&launched<cued&&met-launched is >=8 and <=10,
                    "one swoosh before impact "+key+" "+launched+"/"+cued+"/"+met);
                Verify(heard.Contains("damage"),"strike: "+all);
                bool last=key=="hit-final";
                Verify(heard.FindAll(k=>k=="damage").Count==1&&Math.Abs(points-met-(last?33:36))<=1,
                    "count cue follows the hit "+key+" "+points+"/"+met);
                Verify(still>points&&Mathf.Abs((still-points)/30f-thud)<.06f,"the thud falls as the points stand still "+key+" "+points+"/"+still+" "+thud);
                Verify(heard.FindAll(k=>k=="finishHit").Count==(last?1:0)&&
                    heard.FindAll(k=>k=="directHit").Count==(last?0:1),"one battle voice "+all);
                Verify(heard.Contains("horn")==last&&heard.Contains("quake")==last&&heard.Contains("lose")==last,"only the last blow is a finish: "+all);
                if(last){
                    Verify(heard.FindAll(k=>k=="horn").Count==1&&Math.Abs(horn-met-9)<=1&&points-horn>=21,
                        "one short answer between impact and count "+met+"/"+horn+"/"+points);
                    Verify(audioBus.Playing==Tune.Duel,"calm after the end");
                    yield return Frames(20);
                    Verify(!Music(),"no music after the verdict");
                }
            }
            // Each way to summon, filmed on its own: one voice, the right one, and its blow falls when the card lands.
            foreach(var (way,big,title) in callings){
                heard.Clear();
                OpenProbe(Arriving(way,big,title));
                var own=Array.Find(voices,v=>v.way==way);
                string want=big?own.big:own.small;
                float lands=-1,chord=100;int slams=0,shape=0;string caption=null;
                for(int k=0;k<1800&&(playingReplay||stage.Busy||k==0);k++){
                    int before=heard.Count;
                    yield return Drawn;
                    for(int h=before;h<heard.Count;h++){
                        if(heard[h]==want){lands=stage.LandsIn;caption=big?SummonTitle:null;}
                        if(heard[h]=="slam"){
                            slams++;shape=stage.ImpactVoice;chord=stage.LandingIn;
                        }
                    }
                }
                var called=heard.FindAll(c=>Array.Exists(voices,v=>v.big==c||v.small==c));
                Debug.Log("SOUND "+way+(big?" big":"")+" • "+string.Join(" ",heard)+" • lands in "+lands);
                Verify(called.Count==1&&called[0]==want,"one voice for "+title+": "+string.Join(" ",called));
                Verify(way=="flip"||lands>(big?.90f:.16f)&&lands<(big?.98f:.24f),want+" is late or early "+lands);
                if(big){
                    Verify(slams==1&&shape>0&&Mathf.Abs(chord)<.035f,"visible landing and voice on the same frame "+title);
                    Debug.Log("SOUND landing "+way+" • voice "+shape+" • residual "+chord);
                }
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
            // The cat of the last film may still be chewing, and it would close its mouth here.
            stage.CancelScene();stage.ResetCompanions();
            Board.resolution=Array.Empty<ResolvedLink>();
            foreach(var (kind,sound) in new[]{("setunit","flip"),("set","flip"),("draw","draw"),("roll","coinland"),("spell","chain"),("trap","trap"),("effect",""),("damage",""),("heal",""),("break","")}){
                heard.Clear();
                Board.cues=new[]{new Cue{kind=kind,text="",entry="",side=0,slot=-1,id=-1,dest=0,target=-1,paid=Array.Empty<Offering>()}};
                stage.Play(Board,Board,true);
                // A card that is set knocks when it is down, not when it leaves the hand.
                bool laid=kind is "setunit" or "set";
                Verify(!laid||heard.Count==0,"early knock of "+kind);
                for(int n=0;laid&&heard.Count==0&&n<30;n++)stage.Tick(1/30f);
                Verify(string.Join(" ",heard)==sound,"cue "+kind+": "+string.Join(" ",heard));
                Verify(!laid||stage.LandsIn is >.05f and <.12f,"knock of "+kind+" "+stage.LandsIn);
                stage.CancelScene();
            }
            // The card drawn at the start of a turn is heard too, after the turn itself.
            heard.Clear();
            Board.sides[1].hand=new[]{-1};
            Board.cues=Array.ConvertAll(new[]{"turn","draw"},kind=>
                new Cue{kind=kind,text="",entry="",side=1,slot=-1,id=-1,dest=1,target=-1,paid=Array.Empty<Offering>()});
            stage.Play(Board,Board,true);
            Verify(string.Join(" ",heard)=="turn","the turn comes first: "+string.Join(" ",heard));
            for(int n=0;heard.Count<2&&n<30;n++)stage.Tick(1/30f);
            Verify(string.Join(" ",heard)=="turn draw","draw of a new turn: "+string.Join(" ",heard));
            stage.CancelScene();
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
            // Reduced hits still communicate contact before life loss, without a late swish.
            Verify(!heard.Contains("attack")&&heard.FindAll(c=>c=="slam").Count==1&&
                heard.IndexOf("damage")>heard.IndexOf("slam")&&heard.IndexOf("horn")>heard.IndexOf("damage"),
                "reduced direct strike before the meter and horn");
            foreach(var (lead,other,want) in new[]{("turn","draw","turn draw"),("effect","return","move"),("effect","exile","move"),("return","effect","move")}){
                heard.Clear();
                Board.cues=Array.ConvertAll(new[]{lead,other},kind=>
                    new Cue{kind=kind,text="",entry="",side=1,slot=-1,id=-1,dest=1,target=-1,paid=Array.Empty<Offering>()});
                stage.Play(Board,Board,true);
                Verify(string.Join(" ",heard)==want,"reduced "+lead+" "+other+": "+string.Join(" ",heard));
                stage.CancelScene();
            }
            foreach(float speed in new[]{.75f,2f}){
                heard.Clear();
                OpenProbe(Fight("fight-won",false,true));
                rate=speed;
                int impact=-1,broken=-1;
                bool table=false;
                for(int n=0;n<900&&(playingReplay||stage.Busy||n==0);n++){
                    int old=heard.Count;
                    yield return Drawn;
                    for(int i=old;i<heard.Count;i++){
                        if(heard[i]=="slam"){
                            impact=n;
                            table=Array.Exists(audioBus.GetComponentsInChildren<AudioSource>(),
                                s=>s.isPlaying&&s.clip&&s.clip.name.StartsWith("strike "+StrikeSound.Card+"-"));
                        }
                        if(heard[i]=="shatter")broken=n;
                    }
                }
                Debug.Log("SOUND reduced clash • "+speed+"x • "+string.Join(" ",heard)+" • "+impact+"/"+broken);
                Verify(table&&impact>=0&&impact==broken&&!heard.Contains("attack")&&heard.FindAll(c=>c=="slam").Count==1&&
                    heard.FindAll(c=>c=="shatter").Count==1,"reduced break on contact at "+speed);
            }
            rate=1;
            profile.reduced=false;
            audioBus.Heard=null;
            CheckSoundTransport();
            yield return CheckDeviceChange();
        }
    }
}
