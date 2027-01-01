using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        // The outline and paper stock are independent. Up to three small
        // swatches are reused by every card in hand, plus one inspection pass.
        readonly RenderTexture[] foilMaps=new RenderTexture[4];
        readonly int[] foilSteps={-1,-1,-1,-1};
        Material coating;
        int inspectionTier,inspected=-1,lastFaceFrame=-5;
        Vector2 inspectedView;
        bool heldToInspect,dragToInspect,reduceFoil;
        Vector2 grabbedAt,view,viewTarget;
        // The coat catches one fixed light. Only a tilt in the reader moves it.
        const float phase=.72f;
        static readonly int FoilProperty=Shader.PropertyToID("_FoilView");
        static readonly int LightProperty=Shader.PropertyToID("_DuelLightPhase");
        public bool HeldToInspect=>heldToInspect;
        public int Stock(int id)
        {
            if(id<0||id>=library.cards.Length||Pending(id))return 0;
            switch(library.cards[id].original.rarity){
                case "R":return 1;
                case "SR":return 2;
                case "UR":return 3;
                default:return 0;
            }
        }
        internal bool ClipsOn=>clipsOn;
        public void LightTick(float clock,float dt,bool reduced,bool playClips)
        {
            reduceFoil=reduced;
            clipsOn=playClips;TickClips(clock);RefreshTable();
            Shader.SetGlobalFloat(LightProperty,phase);
            if(Time.frameCount>lastFaceFrame+2)ReleaseInspection();
            float response=1-Mathf.Exp(-dt*(heldToInspect?22f:12f));
            view=reduceFoil?viewTarget:Vector2.Lerp(view,viewTarget,response);
            if(!heldToInspect&&view.sqrMagnitude<.00001f)view=Vector2.zero;
        }
        public void ReleaseInspection()
        {
            heldToInspect=dragToInspect=false;
            view=viewTarget=Vector2.zero;
            inspected=-1;
        }
        internal EventType inspectProbe=EventType.Ignore;
        bool WatchFace(Rect rect,bool canFlip)
        {
            var e=Event.current;
            // A scripted pointer owns the whole gesture. Desktop mouse events
            // arriving between its frames cannot inject a second release.
            if(Probe.HasValue&&e.type!=EventType.Repaint)return false;
            bool test=Probe.HasValue&&inspectProbe!=EventType.Ignore;
            EventType kind=test?inspectProbe:e.type;
            if(canFlip&&Probe.HasValue&&kind==EventType.Repaint&&Hit(rect,"Lật lá"))return true;
            if(Block||Consumed)return false;
            bool flip=false;
            if(kind==EventType.MouseDown&&(test||e.button==0)&&!heldToInspect&&Hot(rect)){
                grabbedAt=Mouse;heldToInspect=true;dragToInspect=false;
                GUI.FocusControl(null);
            }else if(heldToInspect){
                if(kind==EventType.MouseLeaveWindow||kind==EventType.Ignore||kind==EventType.MouseDown&&e.button!=0){
                    ReleaseInspection();
                }else if(kind==EventType.MouseDrag||kind==EventType.MouseUp){
                    Vector2 delta=Mouse-grabbedAt;
                    if(delta.sqrMagnitude>49)dragToInspect=true;
                    if(dragToInspect)viewTarget=Vector2.ClampMagnitude(delta/(rect.width*.49f),1);
                    if(kind==EventType.MouseUp){
                        flip=canFlip&&!dragToInspect&&Hot(rect);
                        heldToInspect=dragToInspect=false;viewTarget=Vector2.zero;
                        if(flip)G.Touch?.Invoke();
                    }
                }else return false;
            }else return false;
            ConsumePointer();
            if(test)inspectProbe=EventType.Ignore;
            else if(kind!=EventType.Ignore)e.Use();
            return flip;
        }
        readonly CardStage stage=new CardStage();
        // Enough for every material of a summon.
        sealed class TypesetFace { public RenderTexture face; public Texture print; public int id=-1,code,used; }
        readonly TypesetFace[] typeset=new TypesetFace[12];
        Texture PrintInLanguage(int id)
        {
            Texture print=Get(id);
            if(DuelLanguage.Native)return print;
            if(!print)return print;
            TypesetFace slot=null;
            for(int i=0;i<typeset.Length;i++){
                var t=typeset[i]??=new TypesetFace();
                if(t.id==id){slot=t;break;}
                if(slot==null||t.used<slot.used)slot=t;
            }
            slot.used=Time.frameCount;
            if(slot.id==id&&slot.face&&slot.face.IsCreated()&&slot.print==print&&slot.code==DuelLanguage.Current)return slot.face;
            if(!slot.face)slot.face=new RenderTexture(FaceW,FaceH,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB){
                name="Meme Duel • typeset face",wrapMode=TextureWrapMode.Clamp,useMipMap=true,autoGenerateMips=true
            };
            var translation=slot.face;
            translation.filterMode=print.filterMode;
            translation.anisoLevel=print.anisoLevel;
            translation.mipMapBias=print.mipMapBias;
            var old=RenderTexture.active;
            var saved=GUI.matrix;
            var srgb=GL.sRGBWrite;
            // The face is kept for later, so it must not take on the fade of this moment.
            float hud=G.HudAlpha;
            GL.PushMatrix();
            try{
                G.HudAlpha=1;
                GL.sRGBWrite=QualitySettings.activeColorSpace==ColorSpace.Linear;
                Graphics.Blit(print,translation);
                // The text and boxes are already in display colours, as on the table.
                GL.sRGBWrite=false;
                RenderTexture.active=translation;
                GL.LoadPixelMatrix(0,FaceW,FaceH,0);
                GUI.matrix=Matrix4x4.identity;
                DrawCardLanguage(new Rect(0,0,FaceW,FaceH),id);
                slot.id=id;slot.code=DuelLanguage.Current;slot.print=print;
            }finally{
                G.HudAlpha=hud;
                GUI.matrix=saved;
                GL.PopMatrix();
                GL.sRGBWrite=srgb;
                RenderTexture.active=old;
            }
            return translation;
        }
        public bool InspectFace(Rect rect,int id,bool canFlip)
        {
            if(inspected!=id){ReleaseInspection();inspected=id;}
            lastFaceFrame=Time.frameCount;
            bool flip=WatchFace(rect,canFlip);
            if(Event.current.type!=EventType.Repaint)return flip;
            int grade=Stock(id);
            // The raised outline belongs to the still picture.
            var moved=MovingFace(id);
            Texture image=moved??PrintInLanguage(id);
            Texture mask=grade>1&&moved==null?Subject(id):null;
            if(!stage.Draw(rect,image,mask,grade,view,phase))
                DrawFace(rect,id,rect.width*.052f);
            return flip;
        }
        readonly Texture[] foilFaces=new Texture[4];
        readonly (Texture,int,int,bool)[] foilSource=new (Texture,int,int,bool)[4];
        RenderTexture Surface(int grade,int id,bool large,Vector2 angle,bool raised=true,Texture moved=null,bool letters=true)
        {
            if(grade<=0)return null;
            int slot=large?3:grade-1;
            if(!coating){
                var shader=Resources.Load<Shader>("Studio/Print");
                if(!shader||!shader.isSupported)return null;
                coating=new Material(shader);
                coating.SetFloat("_Mode",4);
            }
            var rt=foilMaps[slot];
            bool fresh=!rt||!rt.IsCreated();
            if(fresh){
                if(!rt)foilMaps[slot]=rt=new RenderTexture(large?660:220,large?1062:354,0,
                    RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB){
                    useMipMap=true,autoGenerateMips=true,filterMode=FilterMode.Trilinear,
                    wrapMode=TextureWrapMode.Clamp,name="Meme Duel • Paper "+slot};
                if(!rt.Create())return null;
            }
            int step=moved==null?0:ClipStep(id);
            // The silver name follows the letters of the print it is made from. A thumbnail keeps the Vietnamese
            // print, and its foil name goes where a translated name lies over it.
            Texture image=moved??(large?PrintInLanguage(id):Get(id));
            // A changed photo is redrawn into the same translated face, so the print itself is part of the key.
            var source=((Texture)Get(id),id,DuelLanguage.Current,letters);
            if(!fresh&&foilFaces[slot]==image&&foilSource[slot]==source&&step==foilSteps[slot]&&(!large||grade==inspectionTier&&angle==inspectedView))return rt;
            if(large){inspectionTier=grade;inspectedView=angle;}
            foilFaces[slot]=image;foilSource[slot]=source;
            foilSteps[slot]=step;
            var prev=RenderTexture.active;var srgb=GL.sRGBWrite;
            try{
                Texture mask=grade>1&&moved==null?Subject(id):null;
                coating.SetFloat("_Relief",raised?1:0);
                coating.SetFloat("_Lettering",letters?1:0);
                coating.SetTexture("_Subject",mask);
                coating.SetFloat("_HasSubject",mask?1:0);
                coating.SetVector(FoilProperty,new Vector4(grade,angle.x,angle.y,phase));
                GL.sRGBWrite=QualitySettings.activeColorSpace==ColorSpace.Linear;
                Graphics.Blit(image,rt,coating);
            }finally{RenderTexture.active=prev;GL.sRGBWrite=srgb;}
            return rt;
        }
        void DrawPaper(Rect rect,int id,float opacity,Vector2 angle,Texture moved)
        {
            if(id<0||rect.width<58||opacity<=.42f)return;
            int grade=Stock(id);
            if(grade<=0)return;
            var texture=Surface(grade,id,rect.width>=205,angle,true,moved,
                DuelLanguage.Native||moved!=null||rect.width<90||rect.width>=205);
            float amount=opacity*Mathf.Lerp(.55f,1,Mathf.InverseLerp(80,240,rect.width));
            Picture(rect,texture,Alpha(Color.white,amount));
        }
        void ReleasePaper()
        {
            stage.Dispose();
            FreeSubjects();
            foreach(var t in typeset)if(t?.face){t.face.Release();Object.Destroy(t.face);}
            if(coating)Object.Destroy(coating);
            foreach(var map in foilMaps)if(map){map.Release();Object.Destroy(map);}
        }
    }
}
