using UnityEngine;
using System;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int cardUnderPointer=-2;
        bool clickableBoard=>!stage.Spotlight&&!showResult;
        static string Phase(string p)=>p=="battle"?"Giao tranh":p=="encore"?"Chính 2":p=="discard"?"Dọn tay":p=="end"?"Kết thúc":p=="draw"?"Rút bài":p=="standby"?"Chuẩn bị":"Chính 1";
        // Hands, points and buttons leave and return together with the dark layer of a scene.
        // The numbers on the table stay out: a chain still shows the board before its result.
        void FadingHud()
        {
            float cover=stage.CoverOpacity;
            if(!stage.FullOverlay&&!stage.Spotlight){trayFades=false;trayShown=TrayOverHand;return;}
            if(trayShown){trayFades=true;trayShown=false;}
            if(cover>=1){trayFades=false;return;}
            bool was=Block;
            Block=true;HudAlpha=1-cover;
            try{
                Hands(-1);
                if(!WithoutPanels)SharedMenu();
                Life(0);Life(1);
                if(!WithoutPanels){if(SkipStays)StoneSeal(SealArea,C(0xb99a62),false);else PhaseButtons();}
            }finally{Block=was;HudAlpha=1;}
        }
        void Hud()
        {
            PrepareHud();
            if(dealing){Opening();return;}
            FadingHud();
            if(stage.FullOverlay){stage.DrawPrints();CutsceneKeys(stage.Responding?Sky:Sun);return;}
            if(stage.Spotlight){stage.DrawPrints();SummonCaption();return;}
            if(showResult){ResultView();return;}
            if(!WithoutPanels&&!isReview)QuietPerimeter();
            PointAtCard(-2);
            RefreshChoices();
            bool was=Block;
            var snapshot=Board;
            // The travelling print, spell and phase banners intercept the play area.
            // The player may still pause, skip or scrub a replay via the outer controls.
            if(!WithoutPanels)Overview(false);
            bool covered=stage.CoversPlayArea(Mouse)||InsideCommands||InsideDrawer||PhaseMenu||OnSeal&&SealReady||!WithoutPanels&&OverEffectReader||
                isReview&&(ReplayBar.Contains(Mouse)||ReplayNote&&ReplaySide.Contains(Mouse));
            Block=was||covered;
            try{
                // Keep the counters and clickable hand in front of a landing wave.
                if(stage.Impacting)stage.DrawPrints();
                raisedIndex=HoverHand();
                if(raisedIndex>=0)Block=true;
                Zones();
                if(Board!=snapshot)return;
                if(!isReview||ChainStudyActive)DrawThreat();
                Block=was||covered;
                Hands(raisedIndex);
                if(Board!=snapshot)return;
            }finally{Block=was;}
            if(!stage.Impacting)stage.DrawPrints();
            if(stage.ClipOnScreen&&Hit(stage.ClipRect,"Bỏ qua")){stage.CancelScene();replayFrozen=false;}
            if(!WithoutPanels)SharedMenu();
            if(page!=Place.Arena)return;
            Life(0);Life(1);
            if(stage.Striking&&!profile.reduced){
                if(!WithoutPanels)StoneSeal(SealArea,C(0xb99a62),false);
                if(isReview)Transport();
                else if(Button(R(1384,812,200,48),"Bỏ qua   [Space]",null,true,15))stage.CancelScene();
                return;
            }
            if(isReview){ReplayControls();if(page!=Place.Arena||Board!=snapshot)return;}
            else if(!WithoutPanels){
                PhaseButtons();
                if(Board!=snapshot||page!=Place.Arena)return;
                if(canPlay&&choosingTarget)DrawTargetChoices();
                else if(DrawerOpen){if(ResponseDrawer())return;}
                else Refusal();
                if(Board!=snapshot||page!=Place.Arena)return;
                ShowBoardRules();
                ActionMenu();
                if(Board!=snapshot||page!=Place.Arena)return;
            }
            if((!isReview||ChainStudyActive)&&Board.chain.Length>0)ChainCounter();
            if(!isReview)FieldDuringDuel(was||covered);
            if(!was&&!covered&&overlay==Overlay.None&&!isReview&&hasChoice&&Inside&&!Consumed&&
               Event.current.type==EventType.MouseDown&&Event.current.button==0){
                if(choosingTarget)StopTargeting();else GUIReset();
                Event.current.Use();
            }
            if(!was && !covered && Inside && Event.current.type==EventType.MouseDown && Event.current.button==1 && overlay==Overlay.None){
                if(cardUnderPointer>=0)Inspect(cardUnderPointer);else if(choosingTarget)StopTargeting();else GUIReset();
                Event.current.Use();
            }
        }
        // Lower contrast on animated scenery outside the playing surface.
        // Keep the card art, attack target, HUD and full-field view intact.
        void QuietPerimeter()
        {
            if(Stone||Event.current.type!=EventType.Repaint)return;
            float strength=profile.reduced?.62f:.34f;
            var shade=C(0x030a20,strength);
            const float top=58,side=224,bottom=784,tall=bottom-top;
            Box(R(0,0,1600,top),shade);
            Box(R(0,top,side,tall),shade);
            Box(R(0,bottom,1600,900-bottom),shade);
            Box(R(1600-side,top,side,tall),shade);
            // Feather the inside edge where the decorative frame meets the mat.
            for(int i=0;i<5;i++){
                var edge=C(0x030a20,strength*(5-i)/6);
                Box(R(side+4*i,top,4,tall),edge);
                Box(R(1596-side-4*i,top,4,tall),edge);
                Box(R(side+20,top+3*i,1560-2*side,3),edge);
                Box(R(side+20,bottom-3-3*i,1560-2*side,3),edge);
            }
        }
        // The change belongs inside its LP meter. The previous floating callout
        // could hide an entire back row card or the extra deck during an attack.
        readonly int[] pointDelta=new int[2];
        readonly float[] pointUntil=new float[2];
        Board pointSource;
        void TrackLife()
        {
            if(pointSource!=Board){
                pointSource=Board;pointDelta[0]=pointDelta[1]=0;
            }
            if(stage.PointFeedback<=.002f)return;
            for(int i=0;i<2;i++){
                var amount=stage.LifeChange(i);
                if(amount==0)continue;
                pointDelta[i]=amount;
                pointUntil[i]=uiTime+.66f;
            }
        }
        // Each plate owns its player's corner. The companion's face hangs over its left end,
        // the rival's only a little: their extra deck lies right next to it.
        Rect LifeFrame(int seat,float shown=1)
        {
            bool lesson=page==Place.Guided;
            float x=seat==0?64:1352;
            // Your own ends before the workshop pile.
            return R(x+(seat==0?-450:300)*(1-shown),seat==1?24:lesson?504:796,seat==1?240:lesson?208:204,80);
        }
        Rect LifeBadge(int seat,float shown=1)
        {
            var frame=LifeFrame(seat,shown);
            return R(frame.x-(seat==0?48:8),frame.center.y-48,96,96);
        }
        void Life(int seat,float shown=1)
        {
            var p=Board.sides[seat];
            int points=stage.Points(seat,p.lp);
            Color team=Team(seat);
            int change=pointSource==Board?pointDelta[seat]:0;
            float beat=profile.reduced?1:Mathf.Clamp01((pointUntil[seat]-uiTime)*3);
            bool lit=change!=0&&uiTime<pointUntil[seat];
            var light=change<0?C(0xff4f51):Mint;
            var frame=LifeFrame(seat,shown);
            var face=LifeBadge(seat,shown);
            float x=face.xMax+6,y=frame.y;
            var ink=lit?Color.Lerp(Night,light,.24f*beat):Night;
            Plate(frame,ink,team);
            float right=frame.xMax-15,w=right-x;
            Text(R(x,y+3,w-8,24),lit?(change>0?"+":"−")+Math.Abs(change):DuelLanguage.DeckName(seat==0?match.home:match.away),
                lit?19:16,lit?light:Ivory,Face.Bold,TextAnchor.MiddleLeft,false,11,true);
            float unit=Mathf.Clamp(Width(DuelLanguage.Display("LP"),16,Face.Bold)+5,35,54);
            Text(R(x,y+30,unit,32),"LP",17,OwnerText(seat),Face.Bold,TextAnchor.MiddleLeft,false,12);
            var pointsRect=R(x+unit,y+19,w-unit,47);
            Text(pointsRect,points.ToString(),43,lit?Color.Lerp(Color.white,light,beat):Color.white,Face.Count,TextAnchor.MiddleRight,false,23);
            FanMeter(R(x,y+65,w,8),points,p.lp,team,lit?change:0,beat);
            var pet=stage.Badge(seat);
            if(pet)Picture(face,pet);
            else Picture(Inset(face,18),Tile("mark"));
            if(seat==0&&profile.badge>0&&Won(profile.badge-1))Picture(R(face.xMax-31,face.yMax-31,30,30),Award(profile.badge-1));
        }
        static readonly Rect Gear=R(16,16,64,64);
        string MenuLabel=>isReview?"Trở về":NetworkMatch?RoomLabel:"Tạm dừng";

        void SharedMenu()
        {
            TurnStrip();
            Place(Gear,MenuLabel);
            bool hot=Hot(Gear);
            float focus=pauseHover.Read(hot,uiTime,profile.reduced);
            Dial(Inset(Gear,-3*focus),"Gear",hot);
            float x=Gear.center.x,y=Gear.center.y;
            if(isReview)Chevron(new Vector2(x-2,y),-1,Color.white,11);
            else if(NetworkMatch){
                for(int i=0;i<3;i++){
                    Box(R(x-13,y-11+i*10,26,3),Color.white,1);
                    Box(R(x+(i==1?4:-9),y-13.5f+i*10,6,8),Color.white,2);
                }
            }else{
                Box(R(x-10,y-12,7,24),Ivory,2);Box(R(x+3,y-12,7,24),Ivory,2);
            }
            if(Hit(Gear,MenuLabel)){
                phaseMenu=null;
                if(isReview)ExitReview();else Pop(Overlay.Pause);
                return;
            }
            if(isReview&&StoneTool(2,"≡","Nhật ký","Nhật ký",true)){OpenLog();return;}
            RecentEvent();
        }
        int raisedIndex=-1;
        // Under open commands a card only gets its edge and its page in the reader.
        bool Lifts(int i)=>!(HasCommands||CardHint)||!CommandArea.Overlaps(HandLayout.Bounds(0,Board.sides[0].hand.Length,i,isReview,true,profile.reduced));
        // The strip under a raised card still belongs to it. Without that, a mouse on the
        // bottom edge would raise and drop the card on every frame.
        static Rect ToEdge(Rect r)=>R(r.x,r.y,r.width,Mathf.Max(r.height,900-r.y));
        int HoverHand()
        {
            if(Block||!Inside||TrayOverHand||Mouse.y<HandLayout.Top(isReview)-HandLayout.Lift(profile.reduced)-6)return -1;
            int n=Board.sides[0].hand.Length;
            float best=float.PositiveInfinity;
            int pick=-1;
            // Prefer the nearest centre when prints overlap. Keep an already lifted
            // print active all the way to its top edge, even with a very full hand.
            for(int i=0;i<n;i++){
                if(stage.HideDraw(0,i))continue;
                bool raised=raisedIndex==i&&Lifts(i)||selectedZone==Zone.Hand&&selectedIndex==i;
                var r=HandLayout.Bounds(0,n,i,isReview,raised,profile.reduced);
                if(raised)r=ToEdge(r);
                var delta=Mouse-r.center;float dx=Mathf.Abs(delta.x);
                if(dx>r.width*.5f+3||dx>best)continue;
                if(!raised&&!profile.reduced){
                    float angle=-Mathf.Deg2Rad*HandLayout.Angle(0,n,i);
                    delta.y=Mathf.Sin(angle)*delta.x+Mathf.Cos(angle)*delta.y;
                }
                if(Mathf.Abs(delta.y)>r.height*.5f+4&&(raised||!OnHandTab(r,i)))continue;
                best=dx;pick=i;
            }
            return pick;
        }
        void Hands(int hover)
        {
            MoveHands(hover);
            int n=Board.sides[1].hand.Length;
            float gap=HandLayout.Spacing(1,n);
            var saved=GUI.matrix;
            bool painting=Event.current.type==EventType.Repaint;
            for(int i=0;i<n;i++){
                if(stage.HideDraw(1,i))continue;
                if(!painting)continue;
                var back=handPoses[1][i];
                G.Rotate(back.angle,back.at);
                prints.DrawFace(new Rect(back.at-back.size*.5f,back.size),-1,4);GUI.matrix=saved;
            }
            // Up to six backs are counted at a glance.
            if(n>6)Outlined(R(812+gap*.5f*n,14,56,40),n.ToString(),26,Color.white,Face.Count);
            if(TrayOverHand)return;
            var hand=Board.sides[0].hand;
            n=hand.Length;
            if(hover>=0)PointAtCard(hand[hover]);
            float keys=keyHover.Read(ShowKeys,uiTime,profile.reduced);
            // The dealt cards take over from the flying ones without a jump in their rims.
            // While a card is carried its targets lead, so the other playable cards dim, and come back after.
            float lit=handHover.Read(!Carrying&&pendingDrop==null,uiTime,profile.reduced);
            if(dealing)lit=Mathf.InverseLerp(1.36f,1.6f,dealClock);
            // A fading print is translucent, so its rim leaves first and returns last.
            float leave=Mathf.InverseLerp(.6f,1,HudAlpha);
            lit*=leave;
            for(int k=0;k<=n;k++){
                int i=k==n?hover:k;
                if(i<0||k<n&&i==hover||stage.HideDraw(0,i)||HiddenByDrag(i))continue;
                bool selected=selectedZone==Zone.Hand&&selectedIndex==i;
                bool cost=Took(Zone.Hand,0,i)||ShowDestinations&&picked>=0&&Paying(Board.actions[picked],Zone.Hand,i);
                int aimed=Fresh?AskAt(Zone.Hand,0,i):ShowDestinations?AimAt(Zone.Hand,0,i):-1;
                bool aim=aimed>=0&&(!isHint||choosingTarget||aimed==picked)||cost;
                bool legal=!choosingTarget&&Usable(Zone.Hand,i);
                bool raised=i==hover&&Lifts(i)||selected;
                var r=HandLayout.Bounds(0,n,i,isReview,raised,profile.reduced);
                bool strong=selected||aim;
                if(painting){
                    // The print is on its way to r. Clicks already count at r.
                    var pose=handPoses[0][i];
                    var seen=new Rect(pose.at-pose.size*.5f,pose.size);
                    G.Rotate(pose.angle,pose.at);
                    bool key=legal&&!isReview;
                    bool focus=strong||hover==i;
                    Color trim=strong?FocusGold:focus?Ivory:Mint;
                    float rim=focus?leave:lit;
                    if((key&&rim>0||aim)&&!isReview)CardGlow(seen,Alpha(trim,(strong?.95f:.7f)*rim),strong?1.3f:1);
                    else Box(R(seen.x-2,seen.y+1,seen.width+5,seen.height+4),C(0x03050a,.4f),8);
                    if(focus||key){
                        Box(Inset(seen,focus?-4:-2),Alpha(Ink,rim),8);
                        Box(Inset(seen,focus?-3.2f:-1.6f),Alpha(trim,rim),8);
                    }
                    prints.DrawFace(seen,hand[i],6);
                    if(cost)Tick(new Vector2(seen.x+15,seen.y+15));
                    else if(key){
                        // The tab leaves with the first part of the card's rise and returns with the last.
                        float low=keys*(1-Mathf.Clamp01((HandLayout.Center(0,n,i,isReview).y-pose.at.y)/24));
                        if(low>0){float hud=HudAlpha;HudAlpha*=low;HandKey(seen,i);HudAlpha=hud;}
                    }
                    GUI.matrix=saved;
                }
                if(i==hover&&HoldCard(Inset(Inside&&Mouse.y>r.yMax?ToEdge(r):r,-4),Zone.Hand,0,i,hand[i]))return;
                if(i==hover&&Hit(R(r.x-3,r.y-8,r.width+6,ToEdge(r).height+15),"hand "+i)){
                    SelectOrUse(Zone.Hand,0,i);return;
                }
            }
        }
        bool DirectChoice(out int action)
        {
            action=-1;
            if(Asks){action=canPlay?Array.FindIndex(Picks,p=>p.act=="attack"&&!p.Card):-1;return action>=0;}
            if(!canPlay||picked<0||methods.Count==0||selectedZone!=Zone.Unit||selectedSide!=0)return false;
            foreach(int k in Targets()){
                if(Aim(k)!=Target.Direct)continue;
                action=k;
                return true;
            }
            return false;
        }
        static Rect StrikeWords(Vector2 p)=>R(p.x-106,p.y+84,212,34);
        void MarkDirect(Vector2 p,bool hover)
        {
            float r=hover?72:80;
            var color=hover?Color.white:Mint;
            // A dark edge first: the stand behind may be as light as the corners.
            foreach(bool edge in new[]{true,false})for(int j=0;j<4;j++){
                var d=new Vector2(j%2==0?1:-1,j<2?1:-1);
                var end=p+d*r;
                float more=edge?1.5f:0,wide=edge?7:4;
                var paint=edge?Ink:color;
                Line(end.x+d.x*more,end.y,end.x-d.x*(24+more),end.y,paint,wide);
                Line(end.x,end.y+d.y*more,end.x,end.y-d.y*(24+more),paint,wide);
            }
            Outlined(StrikeWords(p),"Đánh trực tiếp",20,color,Face.Bold,TextAnchor.MiddleCenter,13);
        }
        static Rect NumberPlate(Rect slot)=>R(slot.center.x-60,slot.yMax-28,120,30);
        void Zones()
        {
            foreach(var s in stage.slots){
                if(stage.Acting(s))continue;
                Rect hit=stage.Bounds(s),r=stage.SlotBounds(s);
                var p=Board.sides[s.side];
                bool home=s.side==0;
                int guide=Fresh?AskAt(s.zone,s.side,s.zone==Zone.Grave||s.zone==Zone.Extra?-1:s.index):ShowDestinations?AimAt(s.zone,s.side,s.zone==Zone.Grave?-1:s.index):-1;
                if(isHint&&!choosingTarget&&guide!=picked)guide=-1;
                bool paying=Took(s.zone,s.side,s.index)||ShowDestinations&&picked>=0&&home&&Paying(Board.actions[picked],s.zone,s.index);
                int spot=guide<0?OfferAt(s):-1;
                bool can=guide>=0||spot>=0||!choosingTarget&&home&&Ready(s.zone,s.index);
                bool over=!stage.PileMoving(s)&&Hot(hit);
                bool chosen=selectedZone==s.zone&&selectedIndex==s.index&&selectedSide==s.side;
                stage.Light(s,can,chosen||over||guide>=0&&picked==guide||home&&Answers(s.zone,s.index));
                if(stage.HasPreview(s))continue;
                // The cat keeps its cards out of sight. They still count, and the pile still answers.
                if(s.occupied&&!s.face.enabled&&!(s.zone==Zone.Grave&&stage.Swallows(s.side)))continue;
                if(paying&&s.occupied)Tick(new Vector2(r.x+16,r.y+16));
                if(guide>=0&&s.occupied&&!Stone){
                    var led=guide==picked?Sun:Mint;
                    stage.SlotCorners(s,out var tl,out var tr,out var br,out var bl);
                    Line(tl.x,tl.y,tr.x,tr.y,led,4);Line(tr.x,tr.y,br.x,br.y,led,4);
                    Line(br.x,br.y,bl.x,bl.y,led,4);Line(bl.x,bl.y,tl.x,tl.y,led,4);
                }else if(can&&s.occupied&&guide<0&&!Stone)Diamond(r.center.x,r.y-1,10,Mint);
                if(Stone){
                    StoneMarks(s,r,can,over);
                    if(!Carrying&&pendingDrop==null&&(guide>=0||spot>=0))
                        GuideMark(s,r,over||guide>=0&&picked==guide,guide>=0&&picked==guide);
                    else if(chosen&&s.occupied&&s.zone!=Zone.Extra)FrameTarget(s,true,1);
                }
                else if(s.zone==Zone.Unit && s.occupied){
                    var u=p.units[s.index];
                    StoneStats(u,stage.PrintBounds(s,u.guard),s.side==1,r.width);
                    var tag=u.muted?"KHÓA":u.frozen?"GIỮ":u.shield?"KHIÊN":s.count>0?"X "+s.count:u.used?"ĐÃ ĐÁNH":"";
                    if(tag!=""){
                        // The rival's numbers take the upper edge.
                        var word=R(r.center.x-36,s.side==1?r.yMax-24:r.y-1,72,22);
                        Box(word,Ink,4);
                        Mid(word,tag,13,u.muted?RoseText:Ivory);
                    }
                }else if(s.zone==Zone.Back&&s.occupied&&!s.concealed&&s.id>=0&&db.cards[s.id].scale>0){
                    int scale=db.cards[s.id].scale;
                    var badge=R(r.center.x-42,r.yMax-26,84,24);
                    var color=s.index==0?Rose:Sky;
                    Border(badge,Ink,color,5);
                    Mid(badge,"THANG "+scale,14,Color.Lerp(color,Ivory,.43f));
                }else if(s.zone==Zone.Back&&s.occupied && s.shown){
                    Mid(R(r.x,r.yMax-27,r.width,27),"ĐÃ LỘ",12,Sun);
                }else if((s.zone==Zone.Unit||s.zone==Zone.Back)&&!s.occupied){
                    Color tone=can?Mint:C(0xb4ceff,.46f);
                    if(guide>=0)tone=guide==picked?Sun:Mint;
                    if(guide>=0&&s.index<5){
                        Box(R(r.center.x-14,r.center.y-14,28,28),Ink,7);
                        Mid(R(r.center.x-14,r.center.y-14,28,28),(s.index+1).ToString(),19,tone);
                    }else if(s.index>=5){
                        Diamond(r.center.x,r.center.y,14,guide>=0?tone:C(0x8ad9f2,.43f));
                        Diamond(r.center.x,r.center.y,8,Ink);
                        var label=R(r.x-5,r.center.y+12,r.width+10,24);
                        if(pendingDrop==null||!DropPanel(pendingDrop).Overlaps(label))Mid(label,"Ô CHUNG",11,Pale);
                    }else if(s.zone==Zone.Unit){
                        var t=r.center;
                        Line(t.x-10,t.y+8,t.x,t.y-8,tone);
                        Line(t.x,t.y-8,t.x+10,t.y+8,tone);
                        Line(t.x-10,t.y+7,t.x+10,t.y+7,tone);
                    }else{
                        var t=r.center;
                        Line(t.x-6,t.y+1,t.x+3,t.y-10,tone,3);
                        Line(t.x-6,t.y+1,t.x+7,t.y-1,tone,3);
                        Line(t.x+7,t.y-1,t.x-3,t.y+11,tone,3);
                    }
                }else if(s.zone!=Zone.Unit&&s.zone!=Zone.Back){
                    string name=s.zone==Zone.Extra?"PHỤ":s.zone==Zone.Grave?"MỘ":s.zone==Zone.Ground?"PHÉP SÂN":"BỘ";
                    float w=Mathf.Clamp(r.width,78,96);
                    // The tray for replies starts at 774. The count stays readable above it.
                    var plate=R(r.center.x-w*.5f,s.occupied?Mathf.Min(r.yMax-15,748):r.center.y-13,w,25);
                    Box(plate,Ink,5);
                    Mid(plate,name+(s.zone==Zone.Ground?"":"  "+s.count),12,can?Mint:Pale);
                }
                // The own extra deck has no button, so its pile answers to the name.
                bool reserve=home&&s.zone==Zone.Extra;
                if(over||reserve&&!stage.PileMoving(s)){
                    if(over&&s.occupied)PointAtStation(s);
                    if(over&&(s.zone==Zone.Unit||s.zone==Zone.Back)&&s.occupied&&HoldCard(hit,s.zone,s.side,s.index,s.id))return;
                    if(Hit(hit,reserve?"Bộ phụ":s.zone+" "+s.side+" "+s.index)){
                        if(spot>=0){AskDrop(offer,spot);return;}
                        if(s.zone==Zone.Grave||s.zone==Zone.Extra||s.zone==Zone.Deck)OpenPile(s.side,s.zone);
                        else SelectOrUse(s.zone,s.side,s.index);
                        return;
                    }
                }
            }
            // A direct attack always wins. Otherwise the visible joints
            // and pedestal are picked together after all game controls.
            if(DirectChoice(out int action)){
                var p=stage.DefendedUI(1);
                var area=R(p.x-77,p.y-79,154,161);
                if(Event.current.type==EventType.Repaint)MarkDirect(p,Hot(area));
                if(Hit(area,"Đánh vào linh thú"))Do(action);
            }
        }
    }
}
