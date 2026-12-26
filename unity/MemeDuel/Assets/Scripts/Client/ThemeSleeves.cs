using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        // One back for every concealed card in this local view. Never encode
        // a grade, an identity, or a private change in a sleeve or its cache key.
        internal int sleeve;
        readonly Texture2D[] sleeves=new Texture2D[5];
        internal Texture2D Sleeve(int style)
        {
            if(style<=0||style>=sleeves.Length)return ReadPrint(-1,false);
            if(sleeves[style])return sleeves[style];
            const int w=288,h=408;
            var pixels=new Color32[w*h];
            var line=Swatch.C(style==1?0xffd692:style==2?0xb5cfff:style==3?0x8aefbe:0xffeca5);
            var ink=Swatch.C(style==1?0x401b21:style==2?0x171c48:style==3?0x073c39:0x381755);
            var accent=Swatch.C(style==1?0xc85032:style==2?0x5454ce:style==3?0x129a78:0xd74893);
            // Distances in the half-card's coordinate system. Each crest is
            // deliberately symmetric after a 180 degree turn on the table.
            float Crest(float x,float y)
            {
                float a=Mathf.Abs(x),b=Mathf.Abs(y);
                if(style==1){
                    float sun=Mathf.Abs(Mathf.Sqrt(x*x+y*y)-32)-2.8f;
                    float peak=Mathf.Abs(b-.55f*a-5)-3;
                    if(a>35)peak=100;
                    return Mathf.Min(sun,peak);
                }
                if(style==2){
                    float star=a+b*.58f-21;
                    float rim=Mathf.Abs(a+b*.58f-31)-1.6f;
                    return Mathf.Min(star,rim);
                }
                if(style==3){
                    float heart=Mathf.Max(a-12,a+b-23);
                    float prism=Mathf.Abs(a*.89f+b*.62f-26)-2;
                    return Mathf.Min(heart,prism);
                }
                return Mathf.Min(Mathf.Max(a-7,b-34),Mathf.Max(b-7,a-34));
            }
            for(int j=0,k=0;j<h;j++)for(int i=0;i<w;i++,k++){
                float x=i+.5f-w*.5f,y=j+.5f-h*.5f;
                float ax=Mathf.Abs(x),ay=Mathf.Abs(y);
                float r=Mathf.Sqrt(x*x+y*y);
                float edge=Mathf.Min(w*.5f-ax,h*.5f-ay);
                float diamond=ax+ay*.78f;
                float stripes=Mathf.Abs(((i+j)%18)-9);
                float tile=Mathf.Min(stripes,Mathf.Abs(((w-1-i+j)%18)-9));
                float shade=Mathf.Clamp01(.88f-r*.0036f+(tile<.8f?.055f:0));
                var color=Color.Lerp(ink,accent,shade);
                if(edge<10||diamond<70)color=ink;
                float d=Mathf.Min(Mathf.Abs(edge-13)-1.4f,Mathf.Abs(edge-18)-.75f);
                d=Mathf.Min(d,Mathf.Abs(diamond-74)-2);
                d=Mathf.Min(d,Mathf.Abs(diamond-81)-.55f);
                d=Mathf.Min(d,Mathf.Abs(ax-105)+Mathf.Abs(ay-165)-11);
                d=Mathf.Min(d,ax+Mathf.Abs(ay-146)*.56f-8);
                if(ay>=119&&ay<=169)d=Mathf.Min(d,ax-.96f);
                if(ay<60&&ax<60)d=Mathf.Min(d,Crest(x,y));
                pixels[k]=Color.Lerp(color,line,Mathf.Clamp01(.5f-d));
            }
            var tex=new Texture2D(w,h,TextureFormat.RGBA32,true,false){
                wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear,anisoLevel=4,name="Sleeve "+style
            };
            tex.SetPixels32(pixels);tex.Apply(true,true);
            return sleeves[style]=tex;
        }
        internal void ReleaseSleeves()
        {
            for(int i=1;i<sleeves.Length;i++)if(sleeves[i])Object.Destroy(sleeves[i]);
        }
    }
}
