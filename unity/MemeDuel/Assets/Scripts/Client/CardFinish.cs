using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        readonly RenderTexture[] trims=new RenderTexture[2];

        // Pass the id that is actually visible. A common back never reveals the grade.
        public int Finish(int id)
        {
            if(id<0||id>=library.cards.Length)return 0;
            switch(library.cards[id].original.rarity){
                case "SR":return 1;
                case "UR":return 2;
                default:return 0;
            }
        }
        // The card each face on the table was last given.
        readonly Dictionary<Renderer,int> tableFaces=new Dictionary<Renderer,int>();
        public void TintFace(Renderer face,int visibleId){tableFaces[face]=visibleId;Paint(face,visibleId);}
        // Every frame, also while a dialog or a paused replay stops the stage. A clip on the table plays on,
        // and a texture that goes away is replaced before the table is drawn again.
        void RefreshTable()
        {
            Renderer gone=null;
            foreach(var shown in tableFaces)
                if(!shown.Key)gone=shown.Key;
                else if(shown.Key.enabled&&shown.Key.gameObject.activeInHierarchy)Paint(shown.Key,shown.Value);
            // A new stage brings its own faces.
            if(!ReferenceEquals(gone,null))tableFaces.Remove(gone);
        }
        void Paint(Renderer face,int visibleId)
        {
            int grade=Stock(visibleId);
            // The raised outline belongs to the still picture. It would stand over the moving one.
            var moved=MovingFace(visibleId,false);
            StudioModel.Tint(face,Color.white,moved??Get(visibleId),Finish(visibleId),grade,grade>1&&moved==null?Subject(visibleId):null);
        }
        public static System.Action<int,Rect,float> Watch;
        public void DrawFace(Rect bounds,int visibleId,float radius,float opacity=1,Vector2 tilt=default)
        {
            if(Event.current.type!=EventType.Repaint||opacity<=0)return;
            Watch?.Invoke(visibleId,bounds,opacity);
            var tint=Swatch.Alpha(Color.white,opacity);
            // A face that turns or fades is one finished picture, so its edges stay smooth
            // and the words of the old print never show through.
            bool whole=visibleId>=0&&bounds.width>=90&&(opacity<.95f||GUI.matrix.m01!=0);
            // Nobody can follow a clip on a thumbnail.
            var moved=bounds.height<Smallest?null:MovingFace(visibleId);
            G.Picture(bounds,moved??(whole?PrintInLanguage(visibleId):Get(visibleId)),tint,radius);
            if(!whole&&moved==null)DrawCardLanguage(bounds,visibleId,opacity);
            int grade=Finish(visibleId);
            // The two layers overlap. Fade the metal first so it cannot linger over the portrait.
            if(grade>0&&opacity>.56f){
                tint.a*=Mathf.SmoothStep(0,1,Mathf.InverseLerp(.56f,1,opacity));
                G.Picture(bounds,Trim(grade),tint,radius);
            }
            DrawPaper(bounds,visibleId,opacity,tilt,moved);
        }
        // Share two small, mipmapped textures across the entire library. Never bake into a print.
        RenderTexture Trim(int grade)
        {
            var trim=trims[grade-1];
            if(trim&&trim.IsCreated())return trim;
            var shader=Resources.Load<Shader>("Studio/Print");
            if(!shader||!shader.isSupported)return null;
            if(!trim){
                trim=new RenderTexture(422,618,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB){
                    name=grade==1?"SR trim":"UR trim",filterMode=FilterMode.Trilinear,
                    wrapMode=TextureWrapMode.Clamp,useMipMap=true,autoGenerateMips=true
                };
                trims[grade-1]=trim;
            }
            var material=new Material(shader);
            var target=RenderTexture.active;
            var srgb=GL.sRGBWrite;
            try{
                material.SetFloat("_Mode",3);
                material.SetFloat("_Finish",grade);
                GL.sRGBWrite=QualitySettings.activeColorSpace==ColorSpace.Linear;
                Graphics.Blit(Texture2D.whiteTexture,trim,material);
            }finally{
                RenderTexture.active=target;
                GL.sRGBWrite=srgb;
                Object.Destroy(material);
            }
            return trim;
        }
        public void ReleaseFinishes()
        {
            ReleasePaper();ReleaseClips();
            foreach(var trim in trims)if(trim){
                trim.Release();
                Object.Destroy(trim);
            }
        }
    }
}
