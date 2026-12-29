using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // Only an actual crossing to zero, in the full attack shot. The loser
        // may be the attacker. A response, a seal, a tie or a heal never warns.
        internal bool FinishingStrike=>Striking&&strike.Last;
        internal float FinishWarning=>FinishingStrike?
            Ease(-.61f,-.45f,StrikeAge)*(1-Ease(-.126f,-.015f,StrikeAge)):0;

        // The strips along the edges stay until the card is about to land.
        internal float LastCall=>FinishingStrike?1-Ease(-.126f,-.015f,StrikeAge):0;

        void WarnOfFinish()
        {
            float amount=FinishWarning;
            if(amount<.002f)return;
            // A single narrowing banner, clear of both nameplates. Do not
            // light the field or leave text over the collision.
            float y=46-12*(1-amount);
            float half=175+31*(1-amount);
            var trim=C(0xffc469,.94f*amount);
            Box(R(800-half,y-27,2*half,54),C(0x230a13,.97f*amount),6);
            Box(R(800-half+5,y-22,2*half-10,44),C(0x852032,.78f*amount),4);
            for(int sign=-1;sign<=1;sign+=2){
                float x=800+sign*half;
                float edge=y+sign*24;
                Line(x-sign*8,edge,x-sign*224,edge,trim,2);
                Chevron(new Vector2(x-sign*20,y),-sign,trim,11);
                Chevron(new Vector2(x+sign*12,y),-sign,C(0xfe4a38,amount),17);
            }
            Mid(R(662,y-23,276,46),"Đòn quyết định",27,Alpha(Ivory,amount),Face.Smash,16);
        }

        // Printed boards put the companion close to the edge. Ease the lens
        // out during the brace so the ears stay in frame during recoil.
        float BraceLens(float age)=>Stone||reduced?0:
            .058f*Shake*Throb(age,-.47f,-.021f,Mathf.Min(.73f,Remaining));
    }
}
