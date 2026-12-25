using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        Board choicesOf;
        bool actionWindow;
        int reply;
        bool playableCard;
        void RefreshChoices()
        {
            if(choicesOf==Board&&actionWindow==human)return;
            choicesOf=Board;actionWindow=human;reply=0;
            playableCard=human&&Array.Exists(Picks,p=>p.Card);
        }
        bool ChainOpen=>Board.chain.Length>0;
        // The phase disc sits where the two halves meet, right of the shared zones.
        // A press opens the ways out of the phase, each on its own disc.
        static readonly Vector2 Seal=new Vector2(1131,398);
        const float SealRadius=65,WayRadius=38;
        static readonly Rect ToolRow=R(1408,800,184,84);
        Rect BanishedButton=>Stone?stage.VoidBounds(0):R(1412,752,172,40);
        static readonly Rect PhaseTab=R(Seal.x-63,Seal.y+18,126,29);
        static bool OnSeal=>(Mouse-Seal).sqrMagnitude<=SealRadius*SealRadius||PhaseTab.Contains(Mouse);
        Board phaseMenu;
        bool PhaseHint=>isHint&&picked>=0&&methods.Count==0;
        bool PhaseMenu=>canPlay&&FreeTurn&&(phaseMenu==Board||PhaseHint);
        void PhaseButtons()
        {
            float shown=HudAlpha;
            HudAlpha*=1-stage.BandOpacity;
            StoneSeal(SealArea,!SealReady?C(0xb99a62):playableCard?PhaseGold:Mint,SealReady);
            HudAlpha=shown;
            // Below the last event, which may still be on show.
            var under=R(1352,RecentArea.yMax,232,48);
            if(!human&&!stage.Busy&&!HasToast)
                Outlined(under,PhaseWait,18,Ivory,Face.Bold,TextAnchor.MiddleCenter,12);
            if(studying)StudyPanel();else ReplySwitch();
            if(StoneTool(0,"H","Gợi ý","Gợi ý nước đi   [H]",canPlay)){Hint();return;}
            if(StoneTool(1,"i","Trạng thái sân","Trạng thái sân",true)){OpenStatus();return;}
            if(StoneTool(2,"≡","Nhật ký","Nhật ký",true)){OpenLog();return;}
            if(PhaseMenu){PhaseWays();return;}
            phaseReveal.Close();
            if(SealReady&&OnSeal&&Hit(SealArea,"Chuyển pha")){GUIReset();phaseMenu=Board;return;}
            // Banished cards sit next to the graveyard column, as a pile would.
            if(Stone?StoneVoid(0):Button(BanishedButton,"Khu loại",null,true,16)){OpenPile(0,Zone.Out);return;}
            if(Stone&&StoneVoid(1))OpenPile(1,Zone.Out);
        }
        void PhaseWays()
        {
            int go=NextPhase(),end=Verb("end");
            bool both=go>=0&&end>=0;
            int rows=go>=0?CaptionLines(PickLabel(go),134):1;
            if(end>=0)rows=Math.Max(rows,CaptionLines(PickLabel(end),134));
            if(go>=0&&PhaseWay(new Vector2(both?971:1068,512),go,rows)){phaseMenu=null;Answer(go);return;}
            if(end>=0&&PhaseWay(new Vector2(both?1131:1068,512),end,rows)){phaseMenu=null;if(PhaseHint&&picked==end)Answer(end);else AskEnd(end);return;}
            // A press anywhere else only closes the choice. Nothing under it answers.
            var all=R(-400,-400,2400,1700);
            if(Hit(all,null,true)||Hit(all,null,true,1)){phaseMenu=null;GUIReset();}
        }
        bool PhaseWay(Vector2 at,int action,int rows)
        {
            var disc=R(at.x-WayRadius,at.y-WayRadius,WayRadius*2,WayRadius*2);
            string label=PickLabel(action);
            bool advised=PhaseHint&&picked==action;
            // The words answer too, as they do under a card command.
            var press=R(at.x-76,disc.y,152,disc.height+rows*21+5);
            float reveal=phaseReveal.Read(Board.rev,uiTime,ActionSeconds,profile.reduced);
            var rim=advised?Sun:Board.actions[action].verb=="end"?RoseText:!playableCard?Mint:CoolLine;
            var button=new CommandButton(press,label,WayRadius+29);
            bool hot=button.Hot;
            float focus=wayHover[Board.actions[action].verb=="end"?1:0].Read(hot,uiTime,profile.reduced);
            float hud=HudAlpha;
            HudAlpha*=reveal;
            Dial(Inset(disc,(1-reveal)*9+(1-focus)*3),"Way",hot,true,rim);
            var ink=Color.white;float x=at.x,y=at.y;
            if(Board.actions[action].verb=="battle")CommandSign(new Move{verb="attack"},at);
            else{
                bool last=Board.actions[action].verb=="end";
                float to=x+(last?6:13);
                Line(x-14,y,to,y,ink,5);Line(to-10,y-10,to+1,y,ink,5);Line(to-10,y+10,to+1,y,ink,5);
                if(last)Box(R(x+11,y-13,5,26),ink,2);
            }
            ActionCaption(button,rim,hot);
            if(advised)EnterTag(new Vector2(x,y-WayRadius-12));
            HudAlpha=hud;
            return button.Hit(label);
        }
        static Rect SealArea=>R(Seal.x-SealRadius,Seal.y-SealRadius,SealRadius*2,SealRadius*2);
        int NextPhase(){int n=Verb("battle");return n>=0?n:Verb("encore");}
        bool SealReady=>canPlay&&FreeTurn&&(NextPhase()>=0||Verb("end")>=0);
        // A reply asks one question at the bottom edge. Folding it brings the hand back.
        bool drawerFolded;
        Board drawerBoard;
        bool DrawerOpen=>canPlay&&Asks;
        bool DrawerFolded=>drawerFolded&&drawerBoard==Board&&!isHint&&WideAsk;
        Rect Drawer=>DrawerFolded?R(1208,812,160,48):AskArea;
        static readonly Rect FoldTab=R(1108,638,52,32),ChainTab=R(956,638,144,32);
        // The scene that ends in a question leaves the hand's place free for it.
        bool TrayNext=>stage.Busy&&human&&ChainOpen&&!(stage.Responding&&stage.BeatProgress<.5f);
        // The answered tray goes under the dark layer without the hand flashing up in its place.
        bool trayShown,trayFades;
        bool TrayOverHand=>trayFades||TrayNext||DrawerOpen&&WideAsk&&!DrawerFolded;
        Board trayBoard;
        float trayOpened;
        // The tray opens where the hand was. A press already on its way to a card must not answer.
        bool TraySettled=>isAudit||uiTime-trayOpened>.25f;
        // Every panel of a duel: night blue, a thin edge, no ornament.
        static void Pane(Rect r,float radius=6){Border(r,C(0x101629,.97f),C(0x44568c),radius,2);}
        static bool Choice(Rect r,string label,string price,Color tone,bool main,string key=null,bool verbatim=false)
        {
            bool hot=Hot(r);
            if(main)Border(r,hot?Ivory:tone,hot?Color.white:tone,8,2);
            else Border(r,hot?C(0x1d2c5a):C(0x070c20),hot?Color.white:tone,8,hot?3:2);
            bool priced=price.Length>0;
            Text(R(r.x+8,r.y+(priced?4:0),r.width-16,priced?r.height*.54f:r.height),label,20,main?Ink:Ivory,Face.Bold,TextAnchor.MiddleCenter,!priced&&Wraps(label,15,Face.Bold,R(0,0,r.width-16,0)),13);
            if(priced)SummaryText(R(r.x+8,r.y+r.height*.54f,r.width-16,r.height*.42f),price,18,main?Ink:Sun,Face.Bold,12,TextAnchor.MiddleCenter,verbatim);
            return Hit(r,key??label);
        }
        bool Answers(Zone zone,int index)=>DrawerOpen&&reply<faces.Count&&Offers(faces[reply],zone,0,index);
        bool ResponseDrawer()
        {
            var tray=Drawer;
            if(trayBoard!=Board){trayBoard=Board;trayOpened=uiTime;}
            if(DrawerFolded){
                Pane(tray);
                Text(R(tray.x+13,tray.y,tray.width-46,tray.height),ByEffect?"Đáp trả":"Chọn lá",18,Mint,Face.Bold,TextAnchor.MiddleLeft,false,12);
                VerticalPointer(tray.xMax-23,tray.center.y,false,Mint,8,3);
                if(Hit(tray,"drawer/fold"))drawerFolded=false;
                return false;
            }
            if(!WideAsk)return AskSheet(tray);
            float reveal=replyReveal.Read(Board.rev,uiTime,.2f,profile.reduced);
            Pane(tray,10);
            // Hold the question and the buttons still. Draw the accent from its centre.
            float accent=(tray.width-32)*reveal;
            Box(R(tray.center.x-accent*.5f,tray.y+2,accent,3),Mint,1);
            Box(R(tray.x+16,tray.y+36,tray.width-32,1),Thin);
            var fold=FoldTab;
            Pane(fold);VerticalPointer(fold.center.x,fold.center.y-2,true,Ivory,8,3);
            if(Hit(fold,"drawer/fold")){drawerFolded=true;drawerBoard=Board;GUIReset();return true;}
            if(ChainDetailButton())return true;
            return AskSheet(tray);
        }
        static string ResolutionOrder(int count,bool compact=false)
        {
            if(count<=1)return "#1";
            if(count==2)return "#2 → #1";
            if(count==3)return "#3 → #2 → #1";
            if(compact)return "#"+count+" → … → #1";
            if(count==4)return "#4 → #3 → #2 → #1";
            return "#"+count+" → #"+(count-1)+" → #"+(count-2)+" → "+(count==5?"#2":"…")+" → #1";
        }
        // On the free ground under the own companion, so it hides neither a candidate nor the companion.
        static readonly Rect RefusalArea=R(16,616,236,72);
        (Board board,Zone zone,int index) refused;
        float refusedUntil;
        const string Refused="Lá này chưa dùng được lúc này.";
        void Refusal()
        {
            if(!hasChoice)refused=default;
            if(!canPlay||!hasChoice||isHint||selectedSide!=0||HasCommands||selectedZone==Zone.None)return;
            var at=(Board,selectedZone,selectedIndex);
            if(refused!=at){refused=at;refusedUntil=uiTime+4;}
            if(uiTime>refusedUntil&&!profile.coach)return;
            if(!Stone){
                var card=ChosenCard;
                Reason(R(Mathf.Clamp(card.center.x-210,360,820),selectedZone==Zone.Unit?card.yMax+24:card.y-54,420,48),Refused);
                return;
            }
            var r=RefusalArea;
            Border(r,Night,BrassLight,6,2);
            Text(Inset(r,7),Refused,16,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,11);
        }
        bool ChainDetailButton()
        {
            if(Board.chain.Length<2)return false;
            var detail=ChainTab;
            Pane(detail);
            Text(R(detail.x+8,detail.y-1,detail.width-16,detail.height-2),DuelLanguage.Exact("Xem chuỗi")+" #"+Board.chain.Length,16,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,11,true);
            if(!Hit(detail,"Xem chuỗi"))return false;
            OpenChain();return true;
        }
    }
}
