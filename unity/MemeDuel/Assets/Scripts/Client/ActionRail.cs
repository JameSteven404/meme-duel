using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // One entry per physical card. A single spell may have hundreds of
        // material/stance/placement combinations. Never count those as effects.
        readonly struct ReadyCard
        {
            public readonly Zone zone;
            public readonly int index,action;
            public ReadyCard(Zone zone,int index,int action){this.zone=zone;this.index=index;this.action=action;}
        }
        readonly List<ReadyCard> activations=new List<ReadyCard>();
        Board choicesOf;
        bool actionWindow;
        int reply;
        bool playableCard;
        bool ShowDestinations=>choosingTarget||isHint;
        void RefreshChoices()
        {
            if(choicesOf==Board&&actionWindow==human)return;
            choicesOf=Board;actionWindow=human;
            activations.Clear();reply=0;playableCard=false;
            if(!human)return;
            if(Fresh){playableCard=Array.Exists(Picks,p=>p.Card);return;}
            for(int i=0;i<Board.actions.Length;i++){
                var m=Board.actions[i];
                Zone z=Source(m);
                if(z==Zone.None)continue;
                playableCard=true;
                int n=m.from;
                switch(m.verb){
                    case "attack":continue;
                    case "ritual":case "merge":
                        if(m.via<0)continue;
                        z=m.reserve?Zone.Back:Zone.Hand;n=m.via;break;
                    case "cast":case "open":case "trigger":case "hand":case "detach":break;
                    default:continue;
                }
                if(!HasEffect(z,n))activations.Add(new ReadyCard(z,n,i));
            }
        }
        bool HasEffect(Zone zone,int index)
        {
            foreach(var card in activations)if(card.zone==zone&&card.index==index)return true;
            return false;
        }
        // Cards that can do something now are lit. Turning a monster is always possible, so it does not count.
        bool Ready(Zone zone,int index)
        {
            if(Fresh||zone!=Zone.Unit&&zone!=Zone.Back)return Usable(zone,index);
            if(HasEffect(zone,index))return true;
            if(human&&zone==Zone.Unit)foreach(var m in Board.actions)if(m.verb=="attack"&&m.from==index)return true;
            return false;
        }
        bool ChainOpen=>Board.chain.Length>0;
        string Unavailable()
        {
            if(!human)return "Chờ tới lượt của bạn.";
            if(Fresh)return "Lá này chưa dùng được lúc này.";
            if(Board.sides[0].locked&&selectedId>=0&&db.cards[selectedId].kind=="trap")return "Bẫy đang bị khóa";
            if(ChainOpen)return "Chỉ có thể đáp trả trong chuỗi này.";
            if(Board.phase=="discard")return "Chọn lá khác để bỏ.";
            if(Board.pendulum)return "Chỉ có thể gọi quái phù hợp với hai thang.";
            var side=Board.sides[0];
            if(selectedZone==Zone.Unit&&Board.phase=="battle"){
                var unit=side.units[selectedIndex];
                if(unit.guard)return "Thế thủ không thể tấn công.";
                if(unit.frozen)return "Quái đang bị giữ, chưa thể tấn công.";
                if(unit.used)return "Hết lượt tấn công của quái này.";
            }
            if(selectedZone==Zone.Hand){
                if(Board.phase=="battle")return "Đợi Chính 2 để ra bài.";
                var card=db.cards[selectedId];
                if(card.kind=="monster"&&card.style!="ritual"){
                    if(side.normal<=0)return "Bạn đã hết lượt gọi thường.";
                    int units=0,main=0;
                    for(int i=0;i<side.units.Length;i++)if(side.units[i].id!=-2){units++;if(i<5)main++;}
                    if(card.level>=7&&units<2)return "Cần 2 quái để hiến tế.";
                    if(card.level>=5&&units<1)return "Cần 1 quái để hiến tế.";
                    if(card.level<5&&main==5)return "Cả 5 ô quái của bạn đều đã có bài.";
                }else if(card.kind!="monster"&&card.style!="field"&&!Array.Exists(side.supports,s=>s.id==-2))
                    return "Cần ô trống ở hàng sau.";
            }
            return "Lá này chưa dùng được trong pha hiện tại.";
        }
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
        bool PhaseMenu=>canPlay&&(!Fresh||FreeTurn)&&!ChainOpen&&!choosingTarget&&(phaseMenu==Board||PhaseHint);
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
            if(canPlay&&!ChainOpen){
                string now=Board.pendulum?PendulumWindow():Board.phase=="discard"?"Bỏ "+Math.Max(1,Board.sides[0].hand.Length-6)+" lá":"";
                if(now.Length>0&&!HasToast)Outlined(under,now,22,Sun,Face.Bold,TextAnchor.MiddleCenter,14);
            }
            if(studying)StudyPanel();else ReplySwitch();
            if(StoneTool(0,"H","Gợi ý","Gợi ý nước đi   [H]",canPlay&&!choosingTarget)){Hint();return;}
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
            if(PhaseHint&&!string.IsNullOrEmpty(reasonHint))Reason(R(both?781:798,606,540,50),reasonHint);
            int rows=go>=0?CaptionLines(VerbLabel(go),134):1;
            if(end>=0)rows=Math.Max(rows,CaptionLines(VerbLabel(end),134));
            if(go>=0&&PhaseWay(new Vector2(both?971:1068,512),go,rows)){phaseMenu=null;Do(go);return;}
            if(end>=0&&PhaseWay(new Vector2(both?1131:1068,512),end,rows)){phaseMenu=null;if(PhaseHint&&picked==end)Do(end);else AskEnd(end);return;}
            // A press anywhere else only closes the choice. Nothing under it answers.
            var all=R(-400,-400,2400,1700);
            if(Hit(all,null,true)||Hit(all,null,true,1)){phaseMenu=null;GUIReset();}
        }
        bool PhaseWay(Vector2 at,int action,int rows)
        {
            var disc=R(at.x-WayRadius,at.y-WayRadius,WayRadius*2,WayRadius*2);
            string label=VerbLabel(action);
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
            if(advised)PriceTag(new Vector2(x,y-WayRadius-12),120,"Enter");
            HudAlpha=hud;
            return button.Hit(label);
        }
        static Rect SealArea=>R(Seal.x-SealRadius,Seal.y-SealRadius,SealRadius*2,SealRadius*2);
        int NextPhase()
        {
            foreach(var verb in new[]{"battle","encore","pass","stoppendulum"}){
                int n=Verb(verb);
                if(n>=0)return n;
            }
            return -1;
        }
        bool SealReady=>canPlay&&(!Fresh||FreeTurn)&&!ChainOpen&&!choosingTarget&&(NextPhase()>=0||Verb("end")>=0);
        // A reply asks one question at the bottom edge. Folding it brings the hand back.
        bool drawerFolded;
        Board drawerBoard;
        bool DrawerOpen=>canPlay&&(Fresh?Asks:ChainOpen||choosingTarget);
        bool DrawerFolded=>drawerFolded&&drawerBoard==Board&&!choosingTarget&&!HasCommands&&!isHint&&(!Fresh||WideAsk);
        // Targets are pressed on the table itself. Only materials under a card need a list.
        bool TargetList=>choosingTarget&&picked>=0&&Aim(picked)==Target.Overlay;
        Rect Drawer=>choosingTarget?TargetList?R(432,708,736,176):R(432,picked>=0&&Aim(picked)==Target.Hand?624:836,736,48):
            DrawerFolded?R(1208,812,160,48):Fresh?AskArea:R(560,668,600,216);
        static readonly Rect FoldTab=R(1108,638,52,32),ChainTab=R(956,638,144,32);
        // The scene that ends in a question leaves the hand's place free for it.
        bool TrayNext=>stage.Busy&&human&&ChainOpen&&!(stage.Responding&&stage.BeatProgress<.5f);
        // The answered tray goes under the dark layer without the hand flashing up in its place.
        bool trayShown,trayFades;
        bool TrayOverHand=>trayFades||TrayNext||DrawerOpen&&(!Fresh||WideAsk)&&!choosingTarget&&!DrawerFolded&&!Carrying&&pendingDrop==null;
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
        bool Answers(Zone zone,int index)=>Fresh?DrawerOpen&&reply<faces.Count&&Offers(faces[reply],zone,0,index):DrawerOpen&&!choosingTarget&&reply<activations.Count&&
            activations[reply].zone==zone&&activations[reply].index==index;
        bool ResponseDrawer()
        {
            var tray=Drawer;
            if(trayBoard!=Board){trayBoard=Board;trayOpened=uiTime;}
            if(DrawerFolded){
                Pane(tray);
                Text(R(tray.x+13,tray.y,tray.width-46,tray.height),Fresh&&!ByEffect?"Chọn lá":"Đáp trả",18,Mint,Face.Bold,TextAnchor.MiddleLeft,false,12);
                VerticalPointer(tray.xMax-23,tray.center.y,false,Mint,8,3);
                if(Hit(tray,"drawer/fold"))drawerFolded=false;
                return false;
            }
            if(Fresh&&!WideAsk)return AskSheet(tray);
            // Choosing a card on the table or in the hand turns the question to that card.
            if(hasChoice&&selectedSide==0){
                int chosen=activations.FindIndex(c=>c.zone==selectedZone&&c.index==selectedIndex);
                if(chosen>=0)reply=chosen;
            }
            if(!Fresh)reply=Mathf.Clamp(reply,0,Math.Max(0,activations.Count-1));
            float reveal=replyReveal.Read(Board.rev,uiTime,.2f,profile.reduced);
            Pane(tray,10);
            // Hold the question and the buttons still. Draw the accent from its centre.
            float accent=(tray.width-32)*reveal;
            Box(R(tray.center.x-accent*.5f,tray.y+2,accent,3),Mint,1);
            Box(R(tray.x+16,tray.y+36,tray.width-32,1),Thin);
            int chain=Board.chain.Length;
            var fold=FoldTab;
            Pane(fold);VerticalPointer(fold.center.x,fold.center.y-2,true,Ivory,8,3);
            if(Hit(fold,"drawer/fold")){drawerFolded=true;drawerBoard=Board;GUIReset();return true;}
            if(ChainDetailButton())return true;
            if(Fresh)return AskSheet(tray);
            ReplyQuestion(R(tray.x+16,tray.y+4,tray.width-32,32));
            int go=NextPhase();
            bool advised=isHint&&picked>=0;
            if(activations.Count==0){
                if(go>=0&&Choice(R(752,760,216,56),VerbLabel(go),PassCost(),C(0x8fa0d8),false,VerbLabel(go),true)&&TraySettled){Do(go);return true;}
                return false;
            }
            bool several=activations.Count>1;
            // Seven faces fit. The wheel walks through more.
            const int row=7;
            if(several)reply=Scroll(tray,reply,activations.Count);
            int first=reply/row*row;
            for(int n=first;n<Math.Min(first+row,activations.Count);n++){
                var c=activations[n];
                int id=At(c.zone,0,c.index);
                if(id<0)continue;
                var face=several?R(576+76*(n-first),712,63,92):R(576,712,106.7f,156);
                bool on=n==reply;
                if(on){CardGlow(face,C(0x2df0a4),several?1.6f:1.1f);Box(Inset(face,-2.5f),Color.white,6);}
                else if(Hot(face))Box(Inset(face,-2),Ivory,6);
                prints.DrawFace(face,id,5);
                if(Hot(face))PointAtCard(id,c.zone==Zone.Unit?c.index:-1,0);
                if(Hit(face,null,true,1)||on&&!several&&Hit(face,"ready/"+n)){Inspect(id);return true;}
                if(Hit(face,"ready/"+n)){GUIReset();reply=n;return true;}
            }
            var card=activations[reply];
            int shown=At(card.zone,0,card.index);
            if(shown<0)return false;
            // A reply that aims by itself says at whom. Otherwise the card's own words follow its name.
            string why=advised&&!string.IsNullOrEmpty(reasonHint)?reasonHint:CommandNote(card.action);
            bool aims=why.StartsWith("→",StringComparison.Ordinal);
            if(!aims&&!advised)why=db.cards[shown].text;
            // The words stand right of the faces, or under them when the row is full.
            float at=several?576+76*Math.Min(row,activations.Count-first)+8:696,room=1144-at;
            if(room<150)Text(R(576,812,104,56),db.Name(shown),17,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12,true);
            else{
                Text(R(at,710,HasCommands&&methods.Count>CommandsPerPage?room-144:room,28),db.Name(shown),19,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
                SummaryText(R(at,740,room,64),why,16,aims?Mint:C(0xd3dbf5),align:TextAnchor.UpperLeft);
            }
            if(HasCommands&&methods.Count>1)return ReplyMethods(812,56);
            if(go>=0&&Choice(R(696,812,216,56),VerbLabel(go),PassCost(),advised&&picked==go?Sun:C(0x8fa0d8),advised&&picked==go,null,true)&&TraySettled){Do(go);return true;}
            bool mine=advised&&picked!=go;
            int action=mine?picked:card.action;
            if(Choice(R(928,812,216,56),VerbLabel(action),CommandPrice(action),mine?Sun:Mint,true)&&TraySettled){
                if(mine||SelectCommand(card.zone,card.index,card.action)&&methods.Count==1)ChooseAction(moveGroup);
                return true;
            }
            return false;
        }
        // The same card may reply in more than one way.
        bool ReplyMethods(float y,float h)
        {
            int pages=(methods.Count+CommandsPerPage-1)/CommandsPerPage,page=FirstCommand/CommandsPerPage;
            int next=Scroll(Drawer,page,pages);
            if(pages>1)next=G.Page(R(1008,708,136,32),next,pages);
            if(next!=page){SetMethod(next*CommandsPerPage);return true;}
            if(Choice(R(696,y,128,h),"Đổi lệnh","",C(0x8fa0d8),false)){GUIReset();return true;}
            for(int j=FirstCommand;j<Math.Min(FirstCommand+CommandsPerPage,methods.Count);j++){
                int action=j==moveGroup?picked:methods[j].choices[0];
                if(Choice(R(840+160*(j-FirstCommand),y,144,h),VerbLabel(action),CommandPrice(action),Mint,j==moveGroup,CommandKey(action))&&TraySettled){
                    ChooseAction(j);return true;
                }
            }
            return false;
        }
        // What an attack takes if nobody answers it, from the numbers both players can see.
        // Coins, a face-down defender, damage before the comparison and a parting shot at a card are not promised.
        bool Foresee(Board b,out int loss,out bool falls,out bool lost)
        {
            var blow=b.chain[0];
            var hit=b.sides[1].units[blow.from];
            loss=hit.atk;falls=false;lost=loss>=b.sides[0].lp;
            string skill=hit.muted?"":db.cards[hit.id].skill;
            if(MayDoze(hit))return false;
            // Coins only add to the attack. A blow that wins without them is certain.
            bool coins=skill=="Triple";
            if(blow.to<0)return !coins||loss>=b.sides[0].lp;
            var mine=b.sides[0].units[blow.to];
            if(mine.hidden||!mine.muted&&db.cards[mine.id].skill=="Thorns")return false;
            int gap=hit.atk-(mine.guard?mine.def:mine.atk);
            loss=mine.guard&&!hit.pierce?0:Math.Max(0,gap);
            falls=gap>0||gap==0&&!mine.guard&&hit.atk>0;
            if(gap<=0&&!mine.guard&&hit.atk+mine.atk>0&&!hit.shield){
                // The attacker falls too and may take something with it.
                if(skill=="Trade")return false;
                if(skill=="Last")loss+=700;
            }
            string own=falls&&!mine.shield&&!mine.muted?db.cards[mine.id].skill:"";
            bool lethal=loss>=b.sides[0].lp;
            if(own=="Trade"&&Array.Exists(b.sides[1].units,u=>u.id>=0&&!u.hidden&&!u.muted&&
                (db.cards[u.id].skill=="Trade"||!lethal&&db.cards[u.id].skill=="Last")))return false;
            // Both sides are counted only after the whole blow. A rival who also ends at nothing makes it a draw.
            int rest=b.sides[1].lp+Math.Min(0,gap)+(skill=="Leech"&&loss>0?600:0)-(own=="Last"?700:0);
            lost=lethal&&rest>0||own=="Legacy"&&b.sides[0].deck==0;
            return !coins||lethal;
        }
        bool MayDoze(Fighter u)=>!u.muted&&db.cards[u.id].original.code=="PK16";
        static bool Struck(Board b)=>b.chain.Length==1&&b.chain[0].verb=="attack"&&b.chain[0].side!=0;
        // Stands on the button that lets the attack through, already in the player's language.
        string PassCost()
        {
            if(!Struck(Board))return "";
            int to=Board.chain[0].to;
            if(!Foresee(Board,out int loss,out bool falls,out bool lost))
                return to>=0&&Board.sides[0].units[to].hidden&&!MayDoze(Board.sides[1].units[Board.chain[0].from])?DuelLanguage.Display("Lật lá úp của bạn"):"";
            string card="";bool phrase=false;
            if(falls){
                var mine=Board.sides[0].units[to];
                string skill=mine.muted?"":db.cards[mine.id].skill;
                // A reposted card comes back to the hand, so it is broken but not lost.
                phrase=mine.shield;
                card=phrase?"Vỡ khiên":(DuelLanguage.Native&&skill!="Repost"?"Mất ":"× ")+db.Name(mine.id);
            }
            if(lost)return DuelLanguage.Display("Thua ván này");
            string points=loss>0?DuelLanguage.Display("−"+loss+" LP"):"";
            if(card.Length==0)return points.Length>0?points:DuelLanguage.Display("Không mất gì");
            card=DuelLanguage.Display(card);
            // The number decides. A long name gives way to it, a set phrase is only drawn smaller.
            float room=196-(points.Length>0?Width(", "+points,15,Face.Bold,true):0);
            while(!phrase&&card.Length>6&&Width(card,15,Face.Bold,true)>room)card=card.TrimEnd('…').Substring(0,card.TrimEnd('…').Length-1).TrimEnd()+"…";
            return points.Length>0?card+", "+points:card;
        }
        // Who does what, in one sentence. The attacker is yellow, the card under attack is mint.
        void ReplyQuestion(Rect r)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var root=Board.chain[0];
            if(Board.chain.Length==1&&root.verb=="attack"&&root.side!=0){
                bool vi=DuelLanguage.Native,ask=true;
                var from=Board.sides[1].units[root.from];
                string who=db.Name(from.id),whom="",worth="";
                if(root.to>=0){
                    var mine=Board.sides[0].units[root.to];
                    whom=mine.hidden?DuelLanguage.Display("Lá úp"):db.Name(mine.id);
                    if(!mine.hidden)worth=" "+(mine.guard?mine.def:mine.atk);
                }
                int px=21;
                (string,Color)[] Parts()=>new[]{
                    (who+" "+from.atk,Sun),
                    (root.to>=0?vi?" đánh ":"  →  ":vi?" đánh trực tiếp":"  →  "+DuelLanguage.Display("Đánh trực tiếp"),Ivory),
                    (whom+worth,Mint),
                    (vi&&ask?". Bạn có đáp trả không?":"",Ivory)};
                float Total(){float sum=0;foreach(var (text,_) in Parts())if(text.Length>0)sum+=Width(text,px,Face.Bold,true);return sum;}
                while(px>17&&Total()>r.width)px--;
                // The two buttons ask as well. Names and numbers matter more than the question.
                if(Total()>r.width){ask=false;px=21;while(px>16&&Total()>r.width)px--;}
                static string Shorter(string name)=>name.TrimEnd('…').Substring(0,name.TrimEnd('…').Length-1).TrimEnd()+"…";
                while(Total()>r.width&&who.Length+whom.Length>12){
                    if(who.Length>=whom.Length)who=Shorter(who);else whom=Shorter(whom);
                }
                float x=r.center.x-Total()*.5f;
                foreach(var (text,ink) in Parts()){
                    if(text.Length==0)continue;
                    float w=Width(text,px,Face.Bold,true);
                    Text(R(x,r.y,w+6,r.height),text,px,ink,Face.Bold,TextAnchor.MiddleLeft,false,0,true);
                    x+=w;
                }
                return;
            }
            var last=Board.chain[Board.chain.Length-1];
            string line=Board.chain.Length==1?DuelLanguage.Display(OpeningAction()).Replace("\n"," "):
                DuelLanguage.Exact("Xử lý trước")+"  #"+Board.chain.Length+"  ·  "+db.Name(last.id);
            Text(r,line,19,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,13,true);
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
        void Refusal()
        {
            if(!hasChoice)refused=default;
            if(!canPlay||!hasChoice||isHint||choosingTarget||ChainOpen||selectedSide!=0||HasCommands||selectedZone==Zone.None)return;
            var at=(Board,selectedZone,selectedIndex);
            if(refused!=at){refused=at;refusedUntil=uiTime+4;}
            if(uiTime>refusedUntil&&!profile.coach)return;
            if(!Stone){
                var card=ChosenCard;
                Reason(R(Mathf.Clamp(card.center.x-210,360,820),selectedZone==Zone.Unit?card.yMax+24:card.y-54,420,48),Unavailable());
                return;
            }
            var r=RefusalArea;
            Border(r,Night,BrassLight,6,2);
            Text(Inset(r,7),Unavailable(),16,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,11);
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
        void DrawTargetChoices()
        {
            var tray=Drawer;
            Pane(tray);
            var plate=R(tray.x,tray.yMax-48,tray.width,48);
            string fee=LifeCost(picked);
            float left=plate.x+16;
            if(fee.Length>0){
                Text(R(left,plate.y,126,48),fee,18,Sun,Face.Bold,TextAnchor.MiddleLeft,false,12);
                left+=134;
            }
            Text(R(left,plate.y,plate.xMax-left-160,48),NeedsPayment(Board.actions[picked])?Cost(picked):TargetInstruction(),
                18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12);
            if(TargetList){
                var list=Targets();
                const int row=9;
                int pages=(list.Count+row-1)/row;
                targetPage=Scroll(tray,Mathf.Min(targetPage,pages-1),pages);
                for(int j=0;j<row&&targetPage*row+j<list.Count;j++){
                    int action=list[targetPage*row+j];
                    var a=Board.actions[action];
                    int id=Board.sides[0].units[a.from].overlay[a.to];
                    var face=R(tray.x+16+80*j,tray.y+16,64,100);
                    if(Hot(face)||action==picked)CardGlow(face,C(0x2df0a4),1.4f);
                    prints.DrawFace(face,id,5);
                    if(Hot(face))PointAtCard(id);
                    if(Hit(face,TargetText(action))){Do(action);return;}
                    if(Hit(face,null,true,1)){Inspect(id);return;}
                }
            }
            if(Choice(R(plate.xMax-148,plate.y+4,144,40),"Đổi lệnh","",C(0x8fa0d8),false))StopTargeting();
        }
    }
}
