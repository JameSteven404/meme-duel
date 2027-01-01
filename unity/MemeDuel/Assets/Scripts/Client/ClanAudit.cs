using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly Color32[] flags={new Color32(210,40,40,255),new Color32(40,190,60,255),new Color32(40,70,210,255),new Color32(230,200,40,255)};
        static Color32[] Pixels(Texture face)
        {
            var target=RenderTexture.GetTemporary(Prints.FaceW,Prints.FaceH,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB);
            var old=RenderTexture.active;var srgb=GL.sRGBWrite;
            GL.sRGBWrite=true;Graphics.Blit(face,target);GL.sRGBWrite=srgb;
            RenderTexture.active=target;
            var copy=new Texture2D(Prints.FaceW,Prints.FaceH,TextureFormat.RGB24,false);
            copy.ReadPixels(new Rect(0,0,Prints.FaceW,Prints.FaceH),0,0,false);
            RenderTexture.active=old;RenderTexture.ReleaseTemporary(target);
            var data=copy.GetPixels32();Destroy(copy);
            return data;
        }
        static bool InArt(int i)
        {
            int x=i%Prints.FaceW,y=i/Prints.FaceW;
            return Prints.ArtWindow.Contains(new Vector2((x+.5f)/Prints.FaceW,(y+.5f)/Prints.FaceH));
        }
        // Mean difference per channel, inside the picture or outside it.
        static float Apart(Color32[] a,Color32[] b,bool art)
        {
            long sum=0;int n=0;
            for(int i=0;i<a.Length;i++){
                if(InArt(i)!=art)continue;
                sum+=Mathf.Abs(a[i].r-b[i].r)+Mathf.Abs(a[i].g-b[i].g)+Mathf.Abs(a[i].b-b[i].b);n+=3;
            }
            return sum/(float)n;
        }
        // One flat colour per picture, so a wrong, late or stuck picture has a wrong colour.
        string WriteClip(string code,int frames,int shift=0)
        {
            var one=new Texture2D(64,64,TextureFormat.RGB24,false);
            string file=Path.Combine(Prints.MotionFolder,code+".mjpg");
            using(var output=File.Create(file))for(int n=0;n<frames;n++){
                var fill=new Color32[64*64];
                for(int i=0;i<fill.Length;i++)fill[i]=flags[(n+shift)%flags.Length];
                one.SetPixels32(fill);one.Apply();
                var bytes=one.EncodeToJPG(95);output.Write(bytes,0,bytes.Length);
            }
            Destroy(one);
            return file;
        }
        static readonly int artCentre=(int)(Prints.ArtWindow.center.y*Prints.FaceH)*Prints.FaceW+Prints.FaceW/2;
        static int Flag(Color32[] face)
        {
            var got=face[artCentre];
            return Array.FindIndex(flags,f=>Mathf.Abs(f.r-got.r)<9&&Mathf.Abs(f.g-got.g)<9&&Mathf.Abs(f.b-got.b)<9);
        }
        IEnumerator Ready(params int[] ids)
        {
            for(int k=0;k<300&&Array.Exists(ids,id=>prints.MovingFace(id,false)==null);k++)yield return Drawn;
            foreach(int id in ids)Verify(prints.ClipStep(id)>=0,"the clip got ready "+db.Name(id));
        }
        // The clip player by itself, on clips made here.
        IEnumerator ClipPlayer(int a,int b,int quiet)
        {
            string folder=Prints.MotionFolder;
            Prints.MotionFolder=Path.Combine(audit,"motion");Directory.CreateDirectory(Prints.MotionFolder);
            const int length=20;
            WriteClip(db.cards[a].original.code,length);WriteClip(db.cards[b].original.code,15,2);
            string spell=Array.Find(db.cards,c=>c.kind=="spell").original.code,trap=Array.Find(db.cards,c=>c.kind=="trap").original.code;
            foreach(string code in new[]{spell,trap,db.cards[quiet].original.code,"NOT-A-CARD"})WriteClip(code,4);
            var refused=new List<string>();
            void Listen(string text,string trace,LogType type){if(text.StartsWith("Bỏ qua ảnh động",StringComparison.Ordinal))refused.Add(text);}
            Application.logMessageReceived+=Listen;
            prints.FindClips();
            Application.logMessageReceived-=Listen;
            Verify(prints.ClipCount==2&&refused.Count==4&&refused.Exists(t=>t.Contains(" "+spell+"."))&&refused.Exists(t=>t.Contains(" "+trap+".")),
                "only a GIF monster can have a clip, one line for each other file "+prints.ClipCount+" / "+refused.Count);

            var print=Pixels(prints.Get(a));
            Verify(prints.MovingFace(a,false)==null&&prints.MovingFace(b,false)==null,"the print until the first picture is ready");
            yield return Ready(a,b);
            Verify(prints.MovingFace(quiet)==null&&prints.MovingFace(db.Id(spell))==null&&prints.MovingFace(-1)==null,"every other card stays still");
            // Two clips at once, each the right picture at every step, twice around.
            int steps=0,past=0,apart=0,last=-1,longest=0;var colours=new HashSet<int>();
            for(int k=0;k<400&&prints.ClipStep(a)<2*length+4;k++){
                var one=prints.MovingFace(a,false);var two=prints.MovingFace(b,false);
                Verify(one!=null&&two!=null&&prints.MovingFace(a,false)==one,"copies share one picture");
                int step=prints.ClipStep(a);
                if(step!=last){
                    var face=Pixels(one);int x=Flag(face),y=Flag(Pixels(two));
                    Verify(x==step%length%flags.Length&&y==(prints.ClipStep(b)%15+2)%flags.Length,"clip picture "+step+" shows "+x+" and "+y);
                    if(steps==3)Verify(Apart(print,face,false)<.5f,"the clip stays in its window");
                    if(last>=0)longest=Mathf.Max(longest,step-last);
                    steps++;if(step>=length)past++;if(x!=y)apart++;colours.Add(x);last=step;
                }
                yield return Drawn;
            }
            Debug.Log("Clip player • steps="+steps+" past the end="+past+" different="+apart+" longest skip="+longest);
            Verify(past>length/2&&colours.Count==flags.Length&&apart>steps/3,"two clips play on past their end and differ");

            // The table keeps the Vietnamese print in every language, a translated face shares the picture.
            DuelLanguage.Select("en");
            Color32[] table=null,hand=null;var listener=G.Drawn;
            // Translated words can only be set while the interface is drawn.
            G.Drawn=(source,to,at,style)=>{G.Drawn=listener;table=Pixels(prints.MovingFace(a,false));hand=Pixels(prints.MovingFace(a));};
            yield return Drawn;
            Verify(Apart(print,table,false)<.5f&&Apart(print,hand,false)>2&&Flag(table)==Flag(hand),"both languages, one picture");
            DuelLanguage.Select("vi");

            // The setting, then a card that left the screen.
            profile.stillCards=true;yield return Drawn;yield return Drawn;
            Verify(prints.MovingFace(a)==null&&!prints.Plays(a),"the setting stops every clip");
            float from=uiTime;
            for(int k=0;k<600&&prints.ClipsHeld>0;k++){prints.MovingFace(a);yield return Drawn;}
            Verify(prints.ClipsHeld==0&&uiTime-from<6,"a stopped clip is released "+(uiTime-from));
            profile.stillCards=false;yield return Drawn;yield return Drawn;
            yield return Ready(a);
            Verify(prints.ClipsHeld==1,"the setting starts the clip that is shown");
            from=uiTime;
            while(uiTime-from<3)yield return Drawn;
            Verify(prints.ClipsHeld==1,"a clip waits a little for its card");
            for(int k=0;k<600&&prints.ClipsHeld>0;k++)yield return Drawn;
            Verify(prints.ClipsHeld==0&&uiTime-from>3.9f&&uiTime-from<6,"a clip is released after its card left "+(uiTime-from));

            // A damaged or empty file must not stop the match.
            foreach(var bytes in new[]{new byte[]{1,2,0xFF,0xD9,3,4,0xFF,0xD9},Array.Empty<byte>()}){
                File.WriteAllBytes(Path.Combine(Prints.MotionFolder,db.cards[a].original.code+".mjpg"),bytes);
                prints.FindClips();
                for(int k=0;k<30;k++){Verify(prints.MovingFace(a)==null,"a damaged clip shows the print");yield return Drawn;}
            }
            Prints.MotionFolder=folder;prints.FindClips();
        }
        Color32[] Screenshot(Rect ui)
        {
            // The audits run in 16:9, without a letterbox.
            int x=Mathf.RoundToInt(ui.x*G.Scale),y=Mathf.RoundToInt(Screen.height-ui.yMax*G.Scale),w=Mathf.RoundToInt(ui.width*G.Scale),h=Mathf.RoundToInt(ui.height*G.Scale);
            var part=new Texture2D(w,h,TextureFormat.RGB24,false);
            part.ReadPixels(new Rect(x,y,w,h),0,0,false);
            var data=part.GetPixels32();Destroy(part);
            return data;
        }
        // Mean difference per channel, and the largest one.
        static (float mean,int most) Change(Color32[] a,Color32[] b)
        {
            long sum=0;int most=0;
            for(int i=0;i<a.Length;i++){
                int d=Mathf.Abs(a[i].r-b[i].r)+Mathf.Abs(a[i].g-b[i].g)+Mathf.Abs(a[i].b-b[i].b);
                sum+=d;most=Mathf.Max(most,d);
            }
            return (sum/(3f*a.Length),most);
        }
        // Reading the screen back moves one or two pixels of the reader by one level, in every build.
        static bool Same((float mean,int most) d)=>d.most<=1&&d.mean<.0001f;
        static Rect Core(Vector2 at,Vector2 size)=>new Rect(at-size*.21f,size*.42f);
        // under reads the table by itself, as its camera sees it, whatever panel lies over it.
        List<Color32[]> Shots(List<(int id,Rect at)> cards,bool under)
        {
            if(!under)return cards.ConvertAll(c=>Screenshot(c.at));
            var view=RenderTexture.GetTemporary(Screen.width,Screen.height,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB);
            var old=RenderTexture.active;var cam=stage.Camera;
            cam.targetTexture=view;cam.Render();cam.targetTexture=null;
            RenderTexture.active=view;var shots=cards.ConvertAll(c=>Screenshot(c.at));
            RenderTexture.active=old;RenderTexture.ReleaseTemporary(view);
            return shots;
        }
        // From the darkest pixel to the brightest. A card without its texture is one flat dark patch.
        static int Spread(Color32[] a)
        {
            int low=765,high=0;
            foreach(var c in a){int light=c.r+c.g+c.b;low=Mathf.Min(low,light);high=Mathf.Max(high,light);}
            return high-low;
        }
        // The same screen ten times within one second. Every rectangle lies inside one card.
        // A short clip can show one picture again exactly a second later, so one sample is not enough.
        IEnumerator Compare(string where,List<(int id,Rect at)> cards,bool playing=true,bool under=false)
        {
            var before=Shots(cards,under);Snap(where+"-a");
            var far=new (float mean,int most)[cards.Count];var when=new int[cards.Count];
            for(int k=0;k<10;k++){
                float until=uiTime+.1f;while(uiTime<until)yield return Drawn;
                var now=Shots(cards,under);
                for(int n=0;n<far.Length;n++){
                    var d=Change(before[n],now[n]);
                    if(d.most>far[n].most)when[n]=k;
                    far[n]=(Mathf.Max(far[n].mean,d.mean),Mathf.Max(far[n].most,d.most));
                }
            }
            Snap(where+"-b");
            for(int n=0;n<far.Length;n++){
                int id=cards[n].id;var d=far[n];
                bool moves=playing&&prints.Plays(id);int spread=Spread(before[n]);
                Debug.Log("One second • "+where+" "+db.cards[id].original.code+" "+db.cards[id].original.rarity+" mean="+d.mean+" most="+d.most+" at="+when[n]+" spread="+spread);
                Verify(spread>FlatPatch,"a picture and no dark patch "+where+" "+db.Name(id)+" "+spread);
                Verify(moves?d.mean>1:Same(d),(moves?"a clip plays ":"a still card is identical ")+where+" "+db.Name(id)+" "+d);
            }
        }
        const int FlatPatch=150;
        IEnumerator Waited(float seconds){for(float until=uiTime+seconds;uiTime<until;)yield return Drawn;}
        // Real clips beside still cards of every stock, in the hand, on the table and in the reader.
        IEnumerator StillAndMoving()
        {
            yield return OpeningHand();
            int ultra=db.Id("MM-E1"),super=db.Id("MM-10"),rare=db.Id("MM-05"),plain=db.Id("CE1-MM4");
            var mine=Board.sides[0];
            // Only the picture of the table changes. No move is played here.
            int[] hand={db.Id("MM-01"),super,rare,ultra,db.Id("CE1-MM1")};
            for(int i=0;i<mine.hand.Length;i++)mine.hand[i]=hand[i%hand.Length];
            int[] units={ultra,db.Id("MM-02"),super,db.Id("RL4"),plain};
            for(int i=0;i<units.Length;i++){
                var u=mine.units[i];
                u.id=units[i];u.hidden=u.guard=false;mine.units[i]=u;
            }
            stage.State(Board);G.Probe=noPointer;
            for(int k=0;k<50;k++)yield return Drawn;
            List<(int,Rect)> Shown(bool table)
            {
                var list=new List<(int,Rect)>();
                // The light around each card breathes over the edges of the two beside it.
                if(!table)for(int i=0;i<mine.hand.Length;i++){var p=HandPrint(Board,0,i).Value;list.Add((mine.hand[i],Core(p.at-new Vector2(p.size.x*.075f,0),new Vector2(p.size.x*.6f,p.size.y))));}
                else for(int i=0;i<units.Length;i++){var r=stage.PrintBounds(stage.Find(Zone.Unit,0,i),false);list.Add((units[i],Core(r.center,r.size)));}
                return list;
            }
            yield return Compare("hand",Shown(false));
            yield return Compare("table",Shown(true));
            foreach(int id in new[]{ultra,super,db.Id("MM-01")}){
                Inspect(id);for(int k=0;k<60;k++)yield return Drawn;
                yield return Compare("reader-"+db.cards[id].original.code,new List<(int,Rect)>{(id,new Rect(230,230,300,500))});
                ClosePopup();
            }
            profile.stillCards=true;Apply();for(int k=0;k<4;k++)yield return Drawn;
            yield return Compare("off-hand",Shown(false),false);
            yield return Compare("off-table",Shown(true),false);
            profile.stillCards=false;Apply();for(int k=0;k<20;k++)yield return Drawn;
            yield return Compare("on-table",Shown(true));

            // The small picture in the panel beside the table, of a clip and of a still card.
            for(int i=0;i<2;i++){
                var small=default(Rect);
                Prints.Watch=(id,at,light)=>{if(id==mine.hand[i]&&at.width<60)small=at;};
                Select(Zone.Hand,0,i);yield return Waited(.5f);
                Prints.Watch=null;
                Verify(small.width>50,"the panel shows the card "+small);
                yield return Compare("panel-"+i,new List<(int,Rect)>{(mine.hand[i],Core(small.center,small.size))});
                GUIReset();
            }
            // The stage stands still under a panel. Its clips play on, longer than an unseen one is kept.
            Pop(Overlay.Pause);yield return Waited(6);
            yield return Compare("pause",Shown(true),true,true);
            yield return Press("Giảm chuyển động");
            yield return Compare("pause-reduced",Shown(true),false,true);
            yield return Press("Giảm chuyển động");yield return Waited(.3f);
            yield return Compare("pause-again",Shown(true),true,true);
            yield return Press("Cài đặt");yield return Press("Trận đấu");
            yield return Press("Ảnh GIF trong lá");
            Verify(profile.stillCards&&!profile.reduced,"the clips go off from the pause menu");
            yield return Compare("pause-off",Shown(true),false,true);
            yield return Press("Ảnh GIF trong lá");yield return Waited(.3f);
            Verify(!profile.stillCards,"the clips go on from the pause menu");
            yield return Compare("pause-on",Shown(true),true,true);
            Back();Back();Verify(overlay==Overlay.None,"back at the table");
            yield return PausedReplay();
        }
        // A replay paused in the middle of a scene. Two clips and a still card lie on the table that the scene
        // does not show, so only the table itself can keep them running.
        IEnumerator PausedReplay()
        {
            Change(Place.Archive);PlayClip(1);
            int[] units={db.Id("BR-01"),db.Id("N15"),db.Id("AH-E1")};
            for(int k=0;k<3000&&!(stage.Busy&&!stage.FullOverlay&&!stage.Spotlight&&stage.Shot.id>=0&&prints.ClipStep(units[0])>=0&&prints.ClipStep(units[1])>=0);k++){
                foreach(int id in units)prints.Prepare(id);
                yield return Drawn;
            }
            var cards=new List<(int,Rect)>();
            for(int i=0;i<units.Length;i++){
                var u=Board.sides[1].units[i];
                // The reel changes with the cards, so a monster of the rival may lie here. A scene of the player's side does not show it.
                Verify(stage.Shot.side==0&&Array.IndexOf(Board.sides[0].hand,units[i])<0&&prints.Plays(units[i])==i<2,"a place for "+db.Name(units[i]));
                u.id=units[i];u.hidden=u.guard=false;Board.sides[1].units[i]=u;
            }
            stage.State(Board);
            for(int i=0;i<units.Length;i++){var r=stage.PrintBounds(stage.Find(Zone.Unit,1,i),false);cards.Add((units[i],Core(r.center,r.size)));}
            yield return Drawn;ToggleReview();
            float at=stage.Elapsed;
            yield return Waited(6);
            yield return Compare("replay-paused",cards,true,true);
            Verify(replayFrozen&&stage.Busy&&stage.Elapsed==at,"the scene itself waits");
            ExitReview();
        }
        // How far the framed picture on the screen is from the clip that should be in it.
        float SceneError(int id)
        {
            var art=stage.ClipArt;art=new Rect(art.position+art.size*.1f,art.size*.8f);
            var seen=Screenshot(art);
            int w=Mathf.RoundToInt(art.width*G.Scale),h=Mathf.RoundToInt(art.height*G.Scale);
            var part=Prints.ArtWindow;part=new Rect(part.position+part.size*.1f,part.size*.8f);
            var target=RenderTexture.GetTemporary(w,h,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB);
            var old=RenderTexture.active;var srgb=GL.sRGBWrite;
            GL.sRGBWrite=true;Graphics.Blit(prints.MovingFace(id),target,part.size,part.position);GL.sRGBWrite=srgb;
            RenderTexture.active=target;
            var copy=new Texture2D(w,h,TextureFormat.RGB24,false);copy.ReadPixels(new Rect(0,0,w,h),0,0,false);
            RenderTexture.active=old;RenderTexture.ReleaseTemporary(target);
            var want=copy.GetPixels32();Destroy(copy);
            // Means of 8x8 pixels: a smaller window samples fine grain differently, a wrong picture still shows.
            float far=0;int cells=0;
            for(int y=0;y+8<=h;y+=8)for(int x=0;x+8<=w;x+=8,cells++){
                int r=0,g=0,b=0;
                for(int i=0;i<64;i++){int at=(y+i/8)*w+x+i%8;r+=seen[at].r-want[at].r;g+=seen[at].g-want[at].g;b+=seen[at].b-want[at].b;}
                far+=(Mathf.Abs(r)+Mathf.Abs(g)+Mathf.Abs(b))/192f;
            }
            return far/cells;
        }
        static readonly string[] arrivals={"clip-big","clip-small","still-big","still-small"};
        bool Arrives(Packet p,Predicate<Happening> how)=>Array.Exists(p.view.events,e=>e.kind=="summoned"&&e.Card&&prints.ClipInstalled(e.id)&&how(e))&&
            Array.Exists(Told(),e=>e.kind=="summoned"&&e.Card&&prints.ClipInstalled(e.id)&&how(e));
        IEnumerator ClipArrival(int game)=>
            game==0?Before("a large summon with a clip",(_,p)=>Arrives(p,e=>db.cards[e.id].style is "fusion" or "synchro" or "xyz" or "link"),"hoi-ae"):
            Opening(game);
        // Summons as the match plays them, until each kind of arrival was seen.
        IEnumerator ClanSummons(HashSet<string> seen)
        {
            for(int game=0;game<24;game++){
                yield return ClipArrival(game);
                for(int step=0;step<320&&!Board.Over;step++){
                    for(int k=0;k<240&&!canPlay&&Board.actor==0;k++)yield return Drawn;
                    // The rival waits for this loop, so no summon passes unseen on a busy computer.
                    stage.CancelScene();
                    Verify(!stage.ClipOnScreen&&stage.ClipRect==default&&stage.ClipArt==default&&stage.BandOpacity==0,
                        "cancel clears the previous scene and leaves the controls visible");
                    FinishMoveSave();wait=600;yield return Drawn;
                    int rev=Board.rev;
                    if(canPlay){Hint();yield return Drawn;Answer(picked);}else{wait=0;Advance(1);}
                    if(Board.rev==rev)break;
                    wait=600;
                    int id=stage.Shot.id;
                    if(!stage.Busy||id<0||stage.Shot.kind!="summon"&&stage.Shot.kind!="extra"||db.cards[id].kind!="monster")continue;
                    bool gif=prints.Plays(id);
                    // The chain panel shows the same card first, before it arrives.
                    string key=(gif?"clip":"still")+(stage.PlannedSpotlight?"-big":"-small")+(gif&&stage.InPanel(id)?"-answered":"");
                    var place=stage.Find(Zone.Unit,stage.Shot.side,stage.Shot.slot);
                    if(seen.Contains(key))continue;
                    float length=stage.ContactAt,first=-1,worst=0,until=-1;int scene=0,samples=0,after=0,firstStep=-1,lastStep=-1;Rect held=default;
                    for(int k=0;k<1200&&(stage.Busy||uiTime<until);k++){
                        yield return Drawn;
                        if(stage.Busy)until=uiTime+.8f;
                        if(stage.ClipOnScreen){
                            Verify(gif&&!stage.Responding,"only a clip is shown as a scene, after the chain panel "+key);
                            if(first<0)first=stage.Elapsed;
                            scene++;
                            // Wide open and at rest: its pixels are the pixels of the clip. On its way it is turned a little.
                            bool rest=stage.ClipRect==held;held=stage.ClipRect;
                            // A figure outside its card leaves the picture window empty. BurstTest looks at that scene.
                            if(!prints.Leaps(id)&&rest&&prints.ClipStep(id)>=lastStep+4&&stage.ClipArt.width>400&&held.width>stage.ClipArt.width&&held.height>stage.ClipArt.height){
                                worst=Mathf.Max(worst,SceneError(id));samples++;
                                if(firstStep<0)firstStep=prints.ClipStep(id);
                                lastStep=prints.ClipStep(id);
                            }
                        }
                        if(!stage.Busy&&place.id==id&&!place.concealed&&place.face.enabled&&prints.ClipStep(id)>lastStep)after++;
                        if(k%(gif?2:12)==0)Snap(key+"-"+k.ToString("D3"),true);
                    }
                    // A card called off before it lands shows neither.
                    if(!place.occupied||place.concealed||place.id!=id)continue;
                    seen.Add(key);
                    Debug.Log("Clan summon • "+key+" "+db.Name(id)+" contact="+length+" scene from="+first+" frames="+scene+" error="+worst+" samples="+samples+" steps="+firstStep+".."+lastStep+" on table="+after);
                    Verify(gif==scene>0,"a clip and nothing else gets the scene "+key);
                    if(gif){
                        bool big=stage.Channel>=0;
                        Verify(first<(big?1.3f:.15f)&&(big||length>=1.1f&&length<(prints.Leaps(id)?2.4f:1.7f)),"the scene starts in time and stays short "+key+" "+first+" "+length);
                        if(!prints.Leaps(id))Verify(samples>1&&worst<2&&lastStep>firstStep,"the scene shows the running clip "+key+" "+worst);
                        Verify(after>12,"the clip goes on when the card is on the table "+key+" "+after);
                    }
                    if(Array.TrueForAll(arrivals,seen.Contains))yield break;
                }
            }
        }
        // The same large summon with the setting off, then with reduced motion.
        IEnumerator StillSummon(bool reduced)
        {
            profile.reduced=reduced;profile.stillCards=!reduced;Apply();
            bool big=false,small=false;
            // Reduced motion has neither entrance to wait for.
            for(int game=0;game<(reduced?2:12)&&!(big&&small);game++){
                yield return ClipArrival(game);
                Debug.Log("Clan still • reduced="+reduced+" game "+game+" big="+big+" small="+small);
                for(int step=0;step<120&&!(big&&small)&&!Board.Over;step++){
                    for(int k=0;k<240&&!canPlay&&Board.actor==0;k++)yield return Drawn;
                    stage.CancelScene();FinishMoveSave();wait=600;yield return Drawn;
                    if(canPlay){Hint();yield return Drawn;Answer(picked);}else{wait=0;Advance(1);}
                    wait=600;
                    bool clip=stage.Shot.id>=0&&prints.ClipInstalled(stage.Shot.id);
                    // Only the scene of a card with a clip is watched to its end.
                    for(int k=0;k<(clip?400:12)&&stage.Busy;k++){
                        yield return Drawn;
                        Verify(!stage.ClipOnScreen&&prints.ClipsHeld==0,"every picture is still "+(reduced?"in reduced motion":"when the setting is off"));
                        if(clip&&stage.ShowsCard(stage.Shot.id)){big|=stage.Spotlight;small|=!stage.PlannedSpotlight;}
                        if(clip&&stage.Spotlight&&k==110)Snap("still-scene");
                    }
                }
            }
            Verify(reduced||big&&small,"the still card takes both entrances");
            profile.reduced=profile.stillCards=false;Apply();
        }
        // The game ships one clip. The other cards of these scenes borrow it, so the test runs on the player everyone gets.
        void LendClips()
        {
            string from=Prints.MotionFolder,to=Path.Combine(audit,"lent");
            Directory.CreateDirectory(to);
            foreach(string file in Directory.GetFiles(from,"*.mjpg"))File.Copy(file,Path.Combine(to,Path.GetFileName(file)));
            foreach(var (code,_) in movers){
                string file=Path.Combine(to,code+".mjpg");
                if(!File.Exists(file))File.Copy(Path.Combine(from,"AE-04.mjpg"),file);
            }
            Prints.MotionFolder=to;prints.FindClips();
        }
        IEnumerator ClanTest()
        {
            profile.reduced=false;profile.shortEffects=false;Shader.WarmupAllShaders();
            int gifs=0,stills=0,moving=-1,other=-1,quiet=-1;
            for(int i=0;i<db.cards.Length;i++){
                var c=db.cards[i];
                Verify((Clans.Name(c).Length>0)==(c.kind=="monster"),"only a meme has a clan "+c.original.code);
                if(c.kind!="monster")continue;
                if(Clans.Moves(c)){gifs++;if(prints.Matched(i))(moving,other)=(i,moving);}else{stills++;if(quiet<0&&prints.Matched(i))quiet=i;}
            }
            Verify(gifs==Clans.Count,"every code of the list is a meme "+gifs+" / "+Clans.Count);
            Debug.Log("Clans • gif="+gifs+" still="+stills);

            for(int i=0;i<db.cards.Length;i++)if(db.cards[i].style=="link"){
                string original=DuelLanguage.Code;
                try{
                    foreach(var (code,suffix) in new[]{("vi"," • Liên kết"),("en"," • Link")})
                        Verify(DuelLanguage.Select(code)&&Clans.Line(db.cards[i],"Quái Link").EndsWith(suffix,StringComparison.Ordinal),
                            "the panel names the type as the card does in "+code);
                }finally{DuelLanguage.Select(original);}
                break;
            }

            yield return ClipPlayer(moving,other,quiet);
            LendClips();
            yield return StillAndMoving();

            Home();OpenLibrary(false);yield return Drawn;
            libraryRoom.CheckClans(gifs,stills);
            foreach(string tab in new[]{Clans.Still,Clans.Moving}){yield return Press(tab);yield return Drawn;Snap("shelf-"+(tab==Clans.Moving?"gif":"still"));}
            Home();

            var seen=new HashSet<string>();
            yield return ClanSummons(seen);
            Verify(Array.TrueForAll(arrivals,seen.Contains),"every kind of arrival: "+string.Join(" ",seen));
            yield return StillSummon(false);
            yield return StillSummon(true);
        }
    }

    internal sealed partial class CollectionRoom
    {
        internal void CheckClans(int gifs,int stills)
        {
            int Shown(int shelf,string text)
            {
                tab=shelf;query=text;Filter();
                foreach(int id in results)if(shelf==1&&Clans.Name(db.cards[id])!=Clans.Still||shelf==2&&Clans.Name(db.cards[id])!=Clans.Moving)
                    throw new Exception("Wrong clan on the shelf: "+db.Name(id));
                return results.Count;
            }
            int all=Shown(0,"meme"),gif=Shown(2,""),still=Shown(1,"");
            Debug.Log("Clan shelves • meme="+all+" gif="+gif+" still="+still);
            if(gif+still!=all||gif>gifs||still>stills||gif==0||still==0)throw new Exception("The clans do not add up");
            if(Shown(0,"meme gif")!=gif||Shown(0,"gif")!=gif||Shown(0,"meme tĩnh")!=still)throw new Exception("Search by clan");
            if(Shown(0,"gif remix")==0||Shown(0,"meme tĩnh remix")==0||Shown(0,"gif remix")>=gif)throw new Exception("Search by clan and type");
            tab=0;query="";Filter();
        }
    }
}
