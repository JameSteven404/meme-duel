using UnityEngine;
using static MemeDuel.DuelStage;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // Surface patterns share the slab's metre coordinates. They stay in perspective during
    // a camera move, cost no per-frame draws and can't intercept a click on the table.
    internal static partial class StoneArt
    {
        static readonly Color Brass=C(0xd7a35e),Gilt=C(0xffdf93),Enamel=C(0x30324b);

        // The two square eyes from the backs of the cards, cut out of a lozenge.
        // Negative distances are inside the mark.
        static float Eyes(float x,float z)
        {
            x=Mathf.Abs(x);
            float edge=(x+Mathf.Abs(z)-.23f)*.7071f;
            float hole=Mathf.Max(Mathf.Abs(x-.062f)-.049f,Mathf.Abs(z)-.056f);
            float pupil=Mathf.Max(Mathf.Abs(x-.047f)-.018f,Mathf.Abs(z+.011f)-.037f);
            return Mathf.Min(Mathf.Max(edge,-hole),pupil);
        }
        static float Emblem(Vector2 at,float x,float z)
        {
            if(at.y>0){x=-x;z=-z;}
            if(at.y==0){
                // Shared lane, two interlocking diamonds.
                float link=Mathf.Abs(Mathf.Abs(Mathf.Abs(x)-.092f)+Mathf.Abs(z)-.167f);
                return (link-.032f)*.7071f;
            }
            if(Mathf.Abs(at.x)>4){
                // A field spell changes the landscape.
                float ridge=Mathf.Min(Mathf.Abs(x+.069f)-.162f,Mathf.Abs(x-.105f)-.115f);
                float hill=Mathf.Max(Mathf.Max(ridge-z-.004f,ridge+z+.046f),-z-.131f);
                float disc=(x-.119f)*(x-.119f)+(z-.121f)*(z-.121f);
                return Mathf.Min(hill,(disc-.0035f)*8.5f);
            }
            if(Mathf.Abs(at.y)<2.5f)return Eyes(x,z);
            // Two tapered strokes of a bolt for the support row.
            float a=Mathf.Max(Mathf.Max(-z-.028f,z-.208f),Mathf.Max(.71f*z-x-.144f,x-.32f*z-.079f));
            float b=Mathf.Max(Mathf.Max(z-.033f,-z-.236f),Mathf.Max(.21f*z-x-.048f,x-.82f*z-.145f));
            return Mathf.Min(a,b);
        }
        static Color Carve(Color stone,Vector2 at,float x,float z,float edge)
        {
            // Contact shadow along the upper wall, reflected light on the lower bevel.
            float shade=Step(-.125f,0,edge)*(.115f+.058f*z-.035f*x);
            stone=Times(stone,1-shade);
            if(Mathf.Abs(x)<.36f&&Mathf.Abs(z)<.31f){
                float mark=Emblem(at,x,z);
                float light=Emblem(at,x-.003f,z+.024f);
                stone=Times(stone,1+.145f*Step(.01f,-.009f,light)-.26f*Step(.009f,-.009f,mark));
            }
            // Two fine alignment notches rather than text repeated across twenty cells.
            float notch=Mathf.Abs(x)+Mathf.Abs(Mathf.Abs(z)-.615f);
            return Times(stone,1-.27f*Step(.056f,.036f,notch));
        }

        static Color Meridian(Color c,float x,float z)
        {
            float ax=Mathf.Abs(x),az=Mathf.Abs(z);
            if(az<.081f){
                c=Color.Lerp(c,Deep,Within(-.066f,.054f,z));
                c=Color.Lerp(c,Gilt,Within(-.036f,.033f,z));
                c=Color.Lerp(c,Enamel,Within(-.011f,.02f,z));
            }
            if(ax>.67f||az>.67f)return c;
            float r=Mathf.Sqrt(x*x+z*z);
            // Compass and the game's two eyes. The brass is dulled so the active seal wins.
            float point=Mathf.Max(ax,az)+Mathf.Min(ax,az)*2.7f;
            c=Color.Lerp(c,Deep,Step(.66f,.64f,point));
            c=Color.Lerp(c,Gilt,Step(.59f,.57f,point));
            c=Color.Lerp(c,Deep,Step(.506f,.49f,r));
            c=Color.Lerp(c,Gilt,Step(.484f,.47f,r));
            c=Color.Lerp(c,C(0x927046),Step(.446f,.43f,r));
            c=Color.Lerp(c,C(0xdab97d),Step(.411f,.398f,r));
            c=Color.Lerp(c,C(0x9c774b),Step(.376f,.36f,r));
            float diamond=Eyes(x*.74f,z*.74f);
            c=Color.Lerp(c,C(0xfce1a6),Step(.009f,-.007f,diamond));
            return c;
        }
        static Color Inlay(Color c,float d,float x,float z,float patch,float grain)
        {
            bool near=z<0;
            float ax=Mathf.Abs(x),az=Mathf.Abs(z);
            float age=1+.065f*patch+.048f*grain;
            c=Color.Lerp(c,Deep,Within(.346f,.374f,d)*.8f);
            c=Color.Lerp(c,Times(Gilt,age),Within(.374f,.398f,d));
            c=Color.Lerp(c,Times(Enamel,age),Step(.315f,.294f,d));
            c=Color.Lerp(c,Times(Brass,age),Within(.24f,.29f,d));
            c=Color.Lerp(c,Times(Gilt,age),Within(.274f,.294f,d));
            c=Color.Lerp(c,Times(Brass,age),Within(.039f,.091f,d));
            c=Color.Lerp(c,Times(Gilt,age),Within(.069f,.088f,d));
            // Inlaid coloured glass belongs to a seat. It never lights up like a move.
            if(ax>5.47f&&az>3.06f||az>4.51f&&ax>3.84f){
                var glass=near?C(0x40bdad):C(0xd66076);
                c=Color.Lerp(c,Times(glass,age),Within(.123f,.206f,d));
            }else if(ax>5.65f||az>4.42f){
                float run=ax>5.65f?az:ax;
                float tooth=Mathf.Abs(Mathf.Repeat(run+.46f,.92f)-.46f);
                float pin=tooth+Mathf.Abs(d-.165f);
                c=Color.Lerp(c,Brass,Step(.074f,.055f,pin));
                c=Color.Lerp(c,Gilt,Step(.045f,.018f,pin));
                c=Color.Lerp(c,Brass,Within(.15f,.18f,d)*Within(.13f,.37f,tooth)*.66f);
            }
            return c;
        }
    }
}
