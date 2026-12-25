using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A QA-only pointer and frame clock. All button events use the same hit tests,
    // native session, public snapshots, camera and sound cues as the desktop player.
    internal sealed partial class DuelClient
    {
        const int movieRate=30;
        bool recording;
        float cursorOpacity;
        int tapFrame=-100;
        Vector2 tip,tapAt;
        readonly List<string> segments=new List<string>();
        void Mark(string title)
        {
            segments.Add(frame.ToString(CultureInfo.InvariantCulture)+"\t"+title);
            Debug.Log("Movie • "+frame+" • "+title);
        }
        void RecordMovieFrame()
        {
            try{
                Snap(frame.ToString("D5",CultureInfo.InvariantCulture),true);
                frame++;
                audioBus.CaptureFrame();
            }catch(Exception e){Fatal(e);}
        }
        void MovieCursor()
        {
            if(Event.current.type!=EventType.Repaint)return;
            float age=(frame-tapFrame)/11f;
            if(age>=0&&age<1f){
                float radius=Mathf.Lerp(11,42,1-(1-age)*(1-age));
                var a=tapAt+Vector2.right*radius;
                for(int n=1;n<=28;n++){
                    float r=n*(Mathf.PI*2/28);
                    var b=tapAt+new Vector2(Mathf.Cos(r),Mathf.Sin(r))*radius;
                    Line(a.x,a.y,b.x,b.y,Alpha(Sun,1-age),2.9f);
                    a=b;
                }
            }
            if(cursorOpacity<.001f)return;
            var p=tip+new Vector2(5,7);
            Diamond(p.x,p.y,21,Alpha(Ink,cursorOpacity));
            Diamond(p.x,p.y,16,Alpha(Ivory,cursorOpacity));
            Diamond(p.x,p.y,10,Alpha(Mint,cursorOpacity));
            Diamond(p.x,p.y,5,Alpha(Ink,cursorOpacity));
            Line(p.x+3,p.y+4,p.x+14,p.y+19,Alpha(Ink,cursorOpacity),7);
            Line(p.x+6,p.y+8,p.x+14,p.y+19,Alpha(Ivory,cursorOpacity),3);
        }
        IEnumerator Frames(int count)
        {
            for(int n=0;n<count;n++)yield return Drawn;
        }
        Vector2 Control(string label,int column=-1)
        {
            int i=controls.FindIndex(x=>x.label==label&&
                (column<0||column==0&&x.rect.center.x<800||column==1&&x.rect.center.x>=800));
            if(i<0)throw new InvalidOperationException("Movie missing control "+label+" at "+page+
                " • frame "+frame+" • "+string.Join(" | ",controls.ConvertAll(x=>x.label)));
            return controls[i].rect.center;
        }
        IEnumerator Follow(Vector2 target,string label,int travel=12,int hold=3,bool fade=true)
        {
            if(cursorOpacity<=0)tip=target+new Vector2(-69,39);
            var from=tip;
            for(int k=1;k<=travel;k++){
                float u=k/(float)travel;
                tip=Vector2.Lerp(from,target,Mathf.SmoothStep(0,1,u))+Vector2.up*Mathf.Sin(u*Mathf.PI)*18;
                cursorOpacity=Mathf.Min(1,cursorOpacity+.2f);
                G.Probe=tip;
                yield return Drawn;
            }
            yield return Frames(hold);
            tapFrame=frame;tapAt=target;
            G.Probe=target;G.ProbeClick=true;
            yield return Drawn;
            Verify(G.Consumed,"movie click "+label+" at "+frame);++clicks;
            if(fade){
                G.Probe=noPointer;
                for(int k=0;k<4;k++){cursorOpacity-=.25f;yield return Drawn;}
                cursorOpacity=0;
            }else yield return Drawn;
        }
        IEnumerator ShowControl(string label,int column=-1,int travel=12,int hold=3,bool fade=true)
            =>Follow(Control(label,column),label,travel,hold,fade);
        IEnumerator ShootClip(int index,bool useButton=false)
        {
            var clip=reel.clips[index];
            Mark(clipTitles[index]+" · "+clip.label);
            if(useButton)yield return ShowControl(clipTitles[index]);
            else {PlayClip(index);yield return Drawn;}
            Verify(isReview&&archivePick==index,"correct clip");
            for(int k=0;k<1800&&(playingReplay||stage.Busy);k++)yield return Drawn;
            Verify(!stage.Busy&&Board.rev==endStep&&stage.AtRest,"complete clip "+index);
            yield return Frames(Board.Over?23:8);
        }
        IEnumerator Movie()
        {
            string take=Option("-duelTake")??"demo";
            profile.shortEffects=profile.reduced=profile.muted=false;profile.coach=true;
            profile.first=0;profile.home=db.Preset("meo");profile.away=db.Preset("ai-hoi");
            profile.difficulty=1;profile.familiar=0;profile.neon=take!="demo";profile.skin=0;Apply();
            audioBus.BeginCapture(movieRate);
            stage.PrintsOnly=true; // Never include private local files in a demo export.
            recording=true;
            if(take=="chain")yield return ChainTest();
            else if(take=="controls")yield return InteractionTest();
            else if(take=="companions")yield return CompanionMovie();
            else if(take=="ornaments")yield return SceneryMovie();
            else if(take=="foils")yield return FoilReel(true);
            else if(take=="impact"||take=="festival")yield return ImpactMovie(take=="festival");
            else{
                if(take=="effects"){
                    yield return RecordProbe("hit-heavy","Mướp đỡ đòn · 3.200 công");
                    profile.neon=true;profile.skin=1;profile.familiar=3;
                    yield return RecordProbe("lp-run","Quạc trúng ba đòn · 8.000 LP về 0");
                    profile.familiar=2;
                    yield return RecordProbe("heal","Hồi phục nửa sân · 300 lên 1.700 LP");
                    profile.neon=true;profile.skin=0;profile.familiar=0;
                }
                for(int i=0;i<clipTitles.Length;i++)yield return ShootClip(i);
            }
            recording=false;
            audioBus.EndCapture(Path.Combine(audit,"audio.wav"));
            File.WriteAllLines(Path.Combine(audit,"chapters.tsv"),segments);
            Verify(frame==sampleCount&&frame>movieRate,"movie frame count");
            Debug.Log("Movie PASS • "+take+" • "+frame+" frames • "+clicks+" controls");
        }
    }
}
