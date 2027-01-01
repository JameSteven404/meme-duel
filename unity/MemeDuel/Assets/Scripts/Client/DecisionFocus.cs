using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Keep numbered effects apart. The complete text lives in the left reader.
        int AskPageSize=>5;
        readonly List<int> answerOrder=new List<int>();
        Board paintedQuestion;
        Pick paintedPick;
        int paintedAnswer=-1;

        readonly List<string> effectNumbers=new List<string>();
        readonly HashSet<int> numberedEffects=new HashSet<int>();
        // Only an identified card at a concrete own position can be grouped.
        // Extra/deck choices have no public slot, and an identical print can
        // belong to another copy. A plain flip is not a second effect.
        static bool NumberableEffect(Pick p)=>p.act=="activate"&&p.side==0&&p.id>=0&&p.slot>=0&&
            p.effect>=0&&!string.IsNullOrEmpty(p.text)&&(p.OnTable||p.Where is Zone.Hand or Zone.Grave or Zone.Out);
        void NumberEffects()
        {
            effectNumbers.Clear();
            if(!ByEffect||faces.Count<2)return;
            for(int i=0;i<faces.Count;i++){
                effectNumbers.Add(null);
                var p=Picks[faces[i]];
                if(!NumberableEffect(p))continue;
                numberedEffects.Clear();
                int at=0;
                for(int j=0;j<faces.Count;j++){
                    var q=Picks[faces[j]];
                    if(!SameCard(p,q)||!NumberableEffect(q))continue;
                    if(!numberedEffects.Add(q.effect)){at=0;break;}
                    if(i==j)at=numberedEffects.Count;
                }
                if(at>0&&numberedEffects.Count>1)effectNumbers[i]=at+"/"+numberedEffects.Count;
            }
        }

        // The far player's columns have already been mirrored by Spot.Turn.
        // Card IDs and the order the engine found targets are not screen positions.
        static (int row,int column) TargetPosition(Pick p)
        {
            if(p.act=="slot")return (0,p.n);
            if(p.Where==Zone.Hand)return (5,p.slot);
            if(p.Where==Zone.Back)return (p.side==1?0:4,p.slot);
            if(p.Where==Zone.Unit&&p.slot>=5)return (2,p.slot);
            int column=p.Where==Zone.Ground?(p.side==1?5:-1):p.slot;
            return (p.side==1?1:3,column);
        }
        static void InsertTarget(List<int> order,int first,Pick[] list,int n)
        {
            int at=order.Count;
            var pos=TargetPosition(list[n]);
            while(at>first&&TargetPosition(list[order[at-1]]).CompareTo(pos)>0)at--;
            order.Insert(at,n);
        }

        // Keep Rust indices throughout. Within a sheet the order follows its faces
        // (including the "only flip" choices moved to the end), then the buttons.
        // On the board a slot or an eligible card is already marked by GuideMark/AimTag.
        void OrderAnswers()
        {
            answerOrder.Clear();
            answerOrder.AddRange(faces);
            for(int n=0;n<Picks.Length;n++){
                var p=Picks[n];
                if(p.act=="slot"||p.Card&&!faces.Contains(n))InsertTarget(answerOrder,faces.Count,Picks,n);
            }
            answerOrder.AddRange(keys);
        }

        bool DecisionKeys()
        {
            // Moving and confirming at the same time never commits the new focus.
            if(Input.GetKeyDown(KeyCode.LeftArrow)||Input.GetKeyDown(KeyCode.UpArrow))DecisionKey(KeyCode.LeftArrow);
            else if(Input.GetKeyDown(KeyCode.RightArrow)||Input.GetKeyDown(KeyCode.DownArrow))DecisionKey(KeyCode.RightArrow);
            else if(Input.GetKeyDown(KeyCode.Tab))DecisionKey(KeyCode.Tab,Input.GetKey(KeyCode.LeftShift)||Input.GetKey(KeyCode.RightShift));
            else if(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter))DecisionKey(KeyCode.Return);
            else return false;
            return true;
        }

        // Only keyboard submissions need a tap here. Pointer presses have
        // already sounded in G.Hit before reaching ChooseAction.
        void CommandKey(KeyCode key)
        {
            if(!canPlay||!clickableBoard||WithoutPanels||prints.HeldToInspect||carry!=null||pendingDrop!=null)return;
            int before=picked;
            if(key==KeyCode.H){
                if(!FreeTurn&&!DrawerOpen)return;
                if(DrawerOpen&&DrawerFolded)Unfold();
                Hint();
            }else if(key==KeyCode.Return||key==KeyCode.KeypadEnter){
                if(!FreeTurn||(uint)picked>=Picks.Length)return;
                if(methods.Count==0){if(!PhaseHint)return;}
                else if((uint)moveGroup>=methods.Count||methods[moveGroup]!=picked)return;
                G.Touch?.Invoke();
                ChooseAction(moveGroup);
                return;
            }else if(key==KeyCode.RightArrow||key==KeyCode.LeftArrow){
                if(!FreeTurn||methods.Count<2)return;
                int step=key==KeyCode.RightArrow?1:methods.Count-1;
                SetMethod((moveGroup+step)%methods.Count);
            }else{
                int hand=(int)key-(int)KeyCode.Alpha1;
                if((uint)hand>=9||hand>=Board.sides[0].hand.Length)return;
                // A key has no place on the table, so it is never the second press of a double click.
                answeredAt=Vector2.negativeInfinity;
                if(!FreeTurn&&Touch(Zone.Hand,0,hand))return;
                Select(Zone.Hand,0,hand);
            }
            if(selectedId>=0){
                pointerAtSelection=Mouse;
                preview=(-2,-1,0);approachUntil=0;
            }
            if(picked>=0&&picked!=before)FeedbackFocus();
        }

        bool Painted(int n)=>paintedQuestion==Board&&paintedAnswer==n&&
            (uint)n<Picks.Length&&Picks[n]==paintedPick;
        void DecisionKey(KeyCode key,bool reverse=false)
        {
            if(!DrawerOpen||!clickableBoard||WithoutPanels||trayBoard!=Board)return;
            if(DrawerFolded){if(FieldStrip)GUIReset();Unfold();return;}
            PrepareAsk();
            bool enter=key==KeyCode.Return||key==KeyCode.KeypadEnter;
            // Browsing another page never silently changes the selected copy.
            // Match "Show selected card": return first, then wait for its paint.
            if(enter&&picked<0&&MarkedReply>=0){
                int marked=MarkedReply;
                int face=faces.IndexOf(marked);
                if(face<0)return;
                GUIReset();reply=face;picked=marked;paintedAnswer=-1;
                PinReply(Picks[marked]);FeedbackFocus();
                return;
            }
            if(enter&&picked>=0){
                // Never play through a freshly opened question, a folded sheet or
                // a changed suggestion. A choice must reach the screen first.
                if(!Painted(picked)||!TraySettled)return;
                if(faces.Contains(picked)){
                    if((uint)reply>=faces.Count||faces[reply]!=picked)return;
                    if(MarkedReply!=picked){
                        if(!MarkReply(picked))return;
                        PinReply(Picks[picked]);paintedAnswer=-1;
                        return;
                    }
                }
                G.Touch?.Invoke();
                Answer(picked);
                return;
            }
            OrderAnswers();
            int count=answerOrder.Count;
            if(count==0)return;
            int at=answerOrder.IndexOf(picked);
            // A wrong lesson card can be read but cannot be submitted. Keep
            // the browsing position so Tab can move on to the next face.
            if(!enter&&at<0&&studying&&(uint)reply<faces.Count&&replyFocus==Picks[faces[reply]]&&
               faces[reply]!=packet.hint)at=reply;
            bool back=key==KeyCode.LeftArrow||key==KeyCode.UpArrow||key==KeyCode.Tab&&reverse;
            int next=at<0?(back?count-1:faces.Count>0?reply:0):(at+(back?count-1:1))%count;
            if(next==at)return;
            if(isHint&&drawerFolded&&drawerBoard==Board)Unfold();
            GUIReset();
            picked=answerOrder[next];paintedAnswer=-1;
            if(next<faces.Count){
                reply=next;
                if(!MarkReply(picked))picked=-1;
            }else markedReply=null;
            // A key must win even if the pointer rests on another copy.
            PinReply(next<faces.Count?Picks[faces[next]]:null);
            FeedbackFocus();
        }

        void PaintDecision()
        {
            if(Block||Event.current.type!=EventType.Repaint)return;
            paintedQuestion=Board;paintedAnswer=picked;
            paintedPick=(uint)picked<Picks.Length?Picks[picked]:null;
            // A stationary pointer may be lighting a different slot at the same
            // time. Distinguish the keyboard target without relying on colour.
            if((uint)picked>=Picks.Length||Picks[picked].act!="slot")return;
            var ask=packet.view.ask;
            var zone=ask.id>=0&&Engine.Kind(ask.id)!="monster"?Zone.Back:Zone.Unit;
            var slot=stage.Find(zone,0,Picks[picked].n);
            if(slot!=null)EnterTag(stage.SlotBounds(slot).center+new Vector2(0,34));
        }

        // A drawn return key stays legible in every font pack. The outline also
        // shows which choice would be confirmed when the pointer is elsewhere.
        static void ReturnMark(Rect r,Color ink)
        {
            float x=r.xMax-17,y=r.center.y+3;
            Line(x+7,y-10,x+7,y,ink,2.5f);
            Line(x+7,y,x-6,y,ink,2.5f);
            Line(x-7,y+1,x-1,y-5,ink,2.5f);
            Line(x-7,y-1,x-1,y+5,ink,2.5f);
        }
    }
}
