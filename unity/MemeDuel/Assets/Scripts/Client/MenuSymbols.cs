using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Menu symbols use the same strokes as the stage HUD.
        // No extra font atlas or texture is needed for a new locale.
        static void MenuSymbol(int icon,float x,float y,Color ink,Color fill)
        {
            if(Event.current.type!=EventType.Repaint)return;
            void Stroke(float a,float b,float c,float d,float w=3)=>Line(x+a,y+b,x+c,y+d,ink,w);
            void Frame(float a,float b,float w,float h,float radius=3)=>Border(R(x+a,y+b,w,h),fill,ink,radius,3);
            void Dot(float a,float b,float size)=>Box(R(x+a-size/2,y+b-size/2,size,size),ink,size*.5f);
            switch(icon){
                case 14: // foil pack, with a torn seam and a four-point mark
                    Frame(-13,-17,26,34,2);
                    Stroke(-12,-11,12,-11,2);Stroke(-12,11,12,11,2);
                    Diamond(x,y,10,ink);Diamond(x+15,y-11,6,ink);break;
                case 0: // album
                    Frame(-17,-14,34,28);Stroke(-8,-13,-8,13);Diamond(x+4,y,9,ink);
                    Stroke(-20,-6,-13,-6);Stroke(-20,6,-13,6);break;
                case 1: // paw
                    Dot(-14,-3,8);Dot(-6,-12,9);Dot(6,-12,9);Dot(14,-3,8);
                    Box(R(x-12,y+3,24,12),ink,6);Dot(0,5,17);break;
                case 2: // table
                    Stroke(-18,0,0,-13);Stroke(0,-13,18,0);Stroke(-18,0,0,13);Stroke(0,13,18,0);
                    Diamond(x,y,9,ink);break;
                case 3: // burst
                    Stroke(0,-18,0,18,4);Stroke(-18,0,18,0,4);Diamond(x,y,16,ink);
                    Diamond(x,y,8,fill);Diamond(x+13,y-13,6,ink);Diamond(x-12,y+12,5,ink);break;
                case 4: // recorded games
                    Frame(-18,-14,36,28,5);Stroke(-4,-7,7,0);Stroke(7,0,-4,7);Stroke(-4,-7,-4,7);break;
                case 5: // chapters
                    for(int i=-1;i<=1;i++){Dot(-14,11*i,5);Stroke(-6,11*i,17,11*i,4);}break;
                case 6: // decks
                    var previous=GUI.matrix;
                    G.Rotate(-17,new Vector2(x,y));Frame(-14,-13,19,27);
                    GUI.matrix=previous;Frame(-4,-15,20,29);Diamond(x+6,y,8,ink);break;
                case 7: // magnifier
                    Frame(-16,-16,26,26,13);Stroke(6,6,17,17,5);Stroke(-9,-3,3,-3);break;
                case 8: // lesson
                    Stroke(-18,-4,0,-14);Stroke(0,-14,18,-4);Stroke(18,-4,0,6);Stroke(0,6,-18,-4);
                    Stroke(-11,0,-11,8);Stroke(-11,8,0,14);Stroke(0,14,11,8);Stroke(11,8,11,0);Stroke(17,-4,17,10);break;
                case 9: // story
                    Frame(-17,-12,18,25);Frame(-1,-12,18,25);Stroke(0,9,0,16);
                    Stroke(-12,-5,-5,-5,2);Stroke(5,-5,12,-5,2);Stroke(5,1,12,1,2);break;
                case 10: // duel
                    Stroke(-15,-15,15,15,4);Stroke(15,-15,-15,15,4);
                    Stroke(-15,4,-4,15);Stroke(4,15,15,4);break;
                case 11: // friends
                    Dot(-8,-7,14);Dot(9,-7,12);
                    Box(R(x-19,y+3,22,12),ink,6);Box(R(x+5,y+3,15,12),ink,6);break;
                case 12: // sound levels
                    for(int i=-2;i<=2;i++){
                        float h=14-4*Mathf.Abs(i);
                        Stroke(i*7,-h,i*7,h,4);
                    }
                    break;
                case 13: // monitor
                    Frame(-17,-14,34,23,4);Stroke(0,9,0,14);Stroke(-9,14,9,14);break;
            }
        }
    }
}
