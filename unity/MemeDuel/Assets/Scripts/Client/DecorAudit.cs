using System.Collections;
using UnityEngine;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // What the last picture shows in a part of the 1600x900 canvas.
        Color32[] PartOf(Rect r)
        {
            float x=(Screen.width-1600*G.Scale)*.5f,y=(Screen.height-900*G.Scale)*.5f;
            var pixels=new Color32[40*40];
            for(int j=0;j<40;j++)for(int i=0;i<40;i++)
                pixels[j*40+i]=capture.GetPixel((int)(x+(r.x+r.width*(i+.5f)/40)*G.Scale),(int)(Screen.height-1-y-(r.y+r.height*(j+.5f)/40)*G.Scale));
            return pixels;
        }
        static float Luminance(Color32[] px)
        {
            float sum=0;
            foreach(Color c in px){var l=c.linear;sum+=.2126f*l.r+.7152f*l.g+.0722f*l.b;}
            return sum/px.Length;
        }
        static float Chroma(Color32[] px)
        {
            float sum=0;
            foreach(var c in px)sum+=Mathf.Max(c.r,Mathf.Max(c.g,c.b))-Mathf.Min(c.r,Mathf.Min(c.g,c.b));
            return sum/px.Length/255;
        }
        static float Apart(Color32[] a,Color32[] b)
        {
            float sum=0;
            for(int i=0;i<a.Length;i++)sum+=Mathf.Abs(a[i].r-b[i].r)+Mathf.Abs(a[i].g-b[i].g)+Mathf.Abs(a[i].b-b[i].b);
            return sum/a.Length/3;
        }
        static int StagePictures()=>System.Linq.Enumerable.Count(Resources.FindObjectsOfTypeAll<Texture2D>(),t=>t.name.StartsWith("Stone ")||t.name.StartsWith("Cat ")||t.name.StartsWith("Badge "));
        Rect ChoiceAt(int i)=>controls.FindLast(c=>c.label==DecorName(decor,i)&&c.rect.x>1600-DuelStage.ChoicePanel).rect;
        IEnumerator DecorTest()
        {
            int stops=StoneArt.Stops;
            profile.neon=false;profile.skin=profile.stand=profile.ring=0;
            Home();Apply();SaveProfile();yield return Drawn;
            yield return Press("Linh thú");
            yield return Press("Xem thử sân");
            Verify(page==Place.Field&&Stone&&decor==DuelStage.Tables,"the room opens on the table in use");
            var near=new Color32[StoneArt.Count][];
            var far=new Color32[StoneArt.Count][];
            for(int i=0;i<StoneArt.Count;i++){
                yield return TrialStyle(StoneArt.Name(i),true);
                Verify(profile.skin==i&&!profile.neon&&ReadProfile().skin==i,"a table counts and is saved at once "+i);
                for(int j=0;j<StoneArt.Count;j++){
                    yield return TrialStyle(StoneArt.Name(j),false);
                    for(int n=0;n<90&&stage.Cutting;n++)yield return Drawn;
                    yield return Drawn;Snap("table-"+i+j,true);
                    Verify(stage.FieldSkin(0)==i&&stage.FieldSkin(1)==j&&profile.skin==i,"independent tables "+i+j);
                    Verify(stage.PodiumStyle(1)==j&&stage.RingStyle(1)==j&&stage.PodiumStyle(0)==0&&stage.RingStyle(0)==0,"the rival's stand and holes follow their table");
                    var mine=PartOf(stage.SlotBounds(stage.Find(Zone.Unit,0,2)));
                    var theirs=PartOf(stage.SlotBounds(stage.Find(Zone.Unit,1,2)));
                    if(near[i]==null){
                        // A place must stand out from the ground, and white numbers from a place.
                        var open=stage.ToUI(new Vector3(0,-.1f,-.5f));
                        float slab=Luminance(mine),ground=Luminance(PartOf(new Rect(open.x-30,open.y-14,60,28))),contrast=(slab+.05f)/(ground+.05f);
                        Debug.Log($"Contrast {StoneArt.Name(i)}: place {slab:F3}, ground {ground:F3}, {contrast:F2} to 1");
                        Verify(contrast>=2,"places read on "+StoneArt.Name(i)+" "+contrast);
                        // The colour of the default table is in its wall. The places stay quiet, so cards and lit places stand out.
                        if(i==0)Verify(Chroma(mine)<.32f,"quiet places on the default table "+Chroma(mine));
                    }
                    near[i]??=mine;far[j]??=theirs;
                    Verify(Apart(mine,near[i])<1&&Apart(theirs,far[j])<1,"one half leaves the other alone "+i+j);
                }
            }
            for(int i=0;i<StoneArt.Count;i++)for(int j=0;j<i;j++)
                Verify(Apart(near[i],near[j])>8&&Apart(far[i],far[j])>8,"tables differ on both halves "+i+j);
            for(int category=0;category<decorNames.Length;category++){
                yield return Press(decorNames[category]);
                for(float end=Time.realtimeSinceStartup+30;Time.realtimeSinceStartup<end&&!System.Linq.Enumerable.All(System.Linq.Enumerable.Range(0,DuelStage.Choices(category)),i=>stage.Photo(category,i));)yield return Drawn;
                yield return Frames(6);
                Verify(decor==category&&!profile.neon&&Stone==(category!=DuelStage.Prints2D),"category "+category);
                Snap("decor-"+category);
                for(int i=0;i<DuelStage.Choices(category);i++){
                    Verify(stage.Photo(category,i),"a picture of "+DecorName(category,i));
                    for(int j=0;j<i;j++){
                        Rect a=ChoiceAt(i),b=ChoiceAt(j);a.height=b.height=130;
                        Verify(Apart(PartOf(G.Inset(a,6)),PartOf(G.Inset(b,6)))>2,"pictures differ "+DecorName(category,i)+" / "+DecorName(category,j));
                    }
                }
                if(category!=DuelStage.Stands&&category!=DuelStage.Rings)continue;
                for(int i=DuelStage.Choices(category)-1;i>=0;i--){
                    yield return TrialStyle(DecorName(category,i),true);
                    var saved=ReadProfile();
                    bool stands=category==DuelStage.Stands;
                    Verify(i==(stands?profile.stand:profile.ring)&&i==(stands?saved.stand:saved.ring)&&i==(stands?stage.PodiumStyle(0):stage.RingStyle(0))&&
                        saved.skin==StoneArt.Count-1&&DecorChosen==i,"saved "+DecorName(category,i));
                    if(i>0){for(int n=0;n<90&&stage.Cutting;n++)yield return Drawn;yield return Drawn;Snap("choice-"+category+i);}
                }
            }
            // Looking at the other kind of field rebuilds the stage. It keeps the choice, and leaves nothing behind.
            yield return Press(decorNames[DuelStage.Tables]);yield return Frames(3);
            int held=StagePictures();
            for(int n=0;n<2;n++){
                yield return Press(decorNames[DuelStage.Prints2D]);yield return Frames(3);
                yield return Press(decorNames[DuelStage.Tables]);yield return Frames(3);
            }
            int now=StagePictures();
            Verify(nearStyle==StoneArt.Count-1&&stage.FieldSkin(0)==nearStyle&&DecorChosen==nearStyle,"back on the stone in use, not on "+StoneArt.Name(nearStyle));
            Verify(now<=held,"rebuilding the stage frees its pictures, "+held+" before and "+now+" after");
            yield return Press(decorNames[DuelStage.Prints2D]);yield return Drawn;
            // The printed fields are one more kind of table. The first press takes one, a stone takes it back.
            Verify(DecorChosen==-1,"no printed field in use yet");
            yield return TrialStyle(FieldName(2),true);
            Verify(profile.neon&&profile.skin==2&&ReadProfile().neon&&stage.FieldSkin(0)==2,"a printed field");
            yield return Press(decorNames[DuelStage.Stands]);
            Verify(!Stone&&DecorChosen==0,"stands are shown on the field in use");
            yield return Press(decorNames[DuelStage.Tables]);
            Verify(Stone&&DecorChosen==-1&&profile.neon,"looking at the stone keeps the printed field");
            StepDecor(-1);Verify(!profile.neon&&profile.skin==StoneArt.Count-1,"up from nothing takes the last");
            StepDecor(1);Verify(profile.skin==0,"the arrows go round");
            StepDecor(1);yield return Drawn;
            Verify(profile.skin==1&&ReadProfile().skin==1&&!ReadProfile().neon,"the arrows save too");
            Back();yield return Drawn;
            Verify(page==Place.Mascots&&stage.studioIndex==profile.familiar,"back in the wardrobe");
            StartGame(-1,true);yield return Frames(3);
            Verify(Stone&&stage.FieldSkin(0)==1&&stage.PodiumStyle(0)==profile.stand&&stage.RingStyle(0)==profile.ring,"the choices are on the table of a match");
            Home();profile.skin=0;SaveProfile();Apply();yield return Drawn;
            Verify(StoneArt.Stops==stops,"no choice stops the game to paint a table");
        }
    }
}
