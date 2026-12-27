using System;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // HandLayout says where every card belongs and where a click counts. The print eases
    // towards that place, so raising a card or closing a gap never moves it in one frame.
    internal sealed partial class DuelClient
    {
        readonly List<DuelStage.Pose>[] handPoses={new List<DuelStage.Pose>(),new List<DuelStage.Pose>()};
        Board handBoard;
        float handTime;
        // Nine tenths of the way in a tenth of a second.
        const float HandSpeed=23;
        DuelStage.Pose HandGoal(int seat,int index,bool raised)
        {
            int n=Board.sides[seat].hand.Length;
            var r=HandLayout.Bounds(seat,n,index,isReview,raised,profile.reduced);
            float turn=seat==0&&(raised||profile.reduced)?0:HandLayout.Angle(seat,n,index);
            return new DuelStage.Pose(r.center,r.size,turn,Board.sides[seat].hand[index]<0);
        }
        DuelStage.Pose? HandPrint(Board board,int seat,int index)=>
            board==handBoard&&page==Place.Arena&&(uint)index<(uint)handPoses[seat].Count?handPoses[seat][index]:(DuelStage.Pose?)null;
        void MoveHands(int hover)
        {
            if(Event.current.type!=EventType.Repaint)return;
            float dt=Mathf.Clamp(uiTime-handTime,0,.05f);handTime=uiTime;
            bool still=profile.reduced||handBoard==null||Math.Abs(handBoard.rev-Board.rev)>1||handBoard.sides[0].hand.Length==0;
            for(int seat=0;seat<2;seat++){
                var poses=handPoses[seat];
                var hand=Board.sides[seat].hand;
                if(still||handBoard!=Board){
                    var old=still?Array.Empty<int>():handBoard.sides[seat].hand;
                    var kept=poses.ToArray();
                    poses.Clear();
                    // The hand keeps its order. A card that is missing from the old one is new.
                    for(int i=0,j=0;i<hand.Length;i++){
                        int k=j;
                        while(k<old.Length&&k<kept.Length&&old[k]!=hand[i])k++;
                        if(k<old.Length&&k<kept.Length){poses.Add(kept[k]);j=k+1;}
                        else poses.Add(HandGoal(seat,i,false));
                    }
                }
                for(int i=0;i<poses.Count;i++){
                    var goal=HandGoal(seat,i,seat==0&&(i==hover&&Lifts(i)||selectedZone==Zone.Hand&&selectedIndex==i));
                    bool away=still||stage.HideDraw(seat,i)||seat==0&&HiddenByDrag(i);
                    poses[i]=away?goal:DuelStage.Pose.Mix(poses[i],goal,1-Mathf.Exp(-dt*HandSpeed));
                }
            }
            handBoard=Board;
        }
    }
}
