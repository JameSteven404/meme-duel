using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The turn holder and the next player allowed to respond need not match.
        // On LAN, both fields are already rotated into the local player's view.
        static string OwnerLabel(int owner)=>owner==0?"LƯỢT CỦA BẠN":"LƯỢT ĐỐI THỦ";
        static Color OwnerInk(int owner)=>owner==0?Mint:C(0xff7297);
        static readonly Color RoseText=C(0xff8fab);
        // A live duel shows only what the next move needs. Lessons and replays keep their captions.
        bool Duelling=>page==Place.Arena&&!isReview;
        static Color OwnerText(int owner)=>owner==0?Mint:RoseText;
        // The open chain and its result take turns on the free bricks right of the table.
        static readonly Rect RecentArea=R(1352,392,232,48);
        static void VerticalPointer(float x,float y,bool down,Color color,float size,float weight)
        {
            float dy=(down?1:-1)*size*.63f;
            Line(x-size,y-dy*.4f,x,y+dy*.6f,color,weight);
            Line(x-.3f,y+dy*.6f,x+size,y-dy*.4f,color,weight);
        }
        // A lesson shows the same phase disc as a duel, so the player learns to read it.
        void LessonSeal()
        {
            if(Board!=null&&!Board.Over)StoneSeal(R(1035,stage.ToUI(Vector3.zero).y-65,130,130),C(0xb99a62),false);
        }

        void RecentEvent()
        {
            if(stage.Busy||Board.rev==0||history.Count==0||ChainOpen||HasToast)return;
            int end=history.Count-1;
            var info=history[end].label;
            int who=history[end].side;
            if(string.IsNullOrEmpty(info))return;
            bool chain=history[end].side==ChainEvent&&history[end].resolution?.Length>0;
            if(Duelling&&!chain){
                // With reduced motion no card flies in to name the last move, so one line does.
                if(!profile.reduced)return;
                foreach(var c in Board.cues)if(c.kind=="attack"||c.kind=="spell"||c.kind=="trap"){info=c.text;who=c.side;break;}
            }
            var r=RecentArea;
            if(chain)Border(r,Hot(r)?C(0x283159):Panel,Sun,9);
            else Box(r,C(0x040924,.94f),9);
            Diamond(r.x+15,r.center.y,8,who<0?Sun:Team(who));
            Text(R(r.x+29,r.y+1,r.width-(chain?60:39),r.height-2),info,15,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12);
            if(chain)Chevron(new Vector2(r.xMax-17,r.center.y),1,Sun,6);
            if(Hit(r,chain?"Xem chuỗi vừa giải":"Xem nhật ký")){
                OpenLog();
                if(chain)chainFocus=end;
            }
        }
    }
}
