using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // Marks on the stone, enamel dials and their matching cut-corner nameplates.
    internal sealed partial class DuelClient
    {
        static bool Stone=>DuelStage.Stone;
        static readonly Color Slate=C(0x140d06),Edging=C(0x0a1233).gamma;
        static void Outlined(Rect r,string text,int px,Color color,Face face,TextAnchor anchor=TextAnchor.MiddleCenter,int min=0,float line=2,bool verbatim=false)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var words=new GUIContent(verbatim?text:DuelLanguage.Display(text));
            bool wrap=min>0&&Wraps(text,min,face,r);
            // Text() lets a longer language shrink. The outline has to shrink with it.
            if(!verbatim&&!DuelLanguage.Native&&words.text!=text)min=Math.Min(min>0?min:px,Mathf.Clamp(px*2/3,11,16));
            var style=FitText(r,words,px,face,anchor,wrap,min);
            GUI.color=Shown(Edging);
            for(int k=0;k<12;k++){
                float a=k*Mathf.PI/6;
                GUI.Label(R(r.x+Mathf.Cos(a)*line,r.y+Mathf.Sin(a)*line+.6f,r.width,r.height),words,style);
            }
            GUI.color=Color.white;
            Text(r,text,px,color,face,anchor,wrap,min,verbatim);
        }
        // One line on the bricks, unless a longer language needs the second one.
        static bool Wraps(string text,int min,Face face,Rect r)=>Width(DuelLanguage.Display(text),min,face)>r.width-3;
        // Light around a card. The picture is drawn once and stretched to the card.
        static void CardGlow(Rect r,Color tone,float spread=1)=>Picture(Inset(r,-spread*17*r.width/118),StoneArt.Glow(),tone);
        // Marks a card that pays for the move.
        static void Tick(Vector2 p)
        {
            Box(R(p.x-14,p.y-14,28,28),C(0x0a1233),14);Box(R(p.x-11.5f,p.y-11.5f,23,23),Mint,11.5f);
            Line(p.x-6,p.y,p.x-1.5f,p.y+5,Ink,3.4f);Line(p.x-1.5f,p.y+5,p.x+6.5f,p.y-5,Ink,3.4f);
        }
        // A card with an effect to use now. The yellow rim alone would say it only by its colour.
        static void Bolt(Vector2 p)
        {
            Box(R(p.x-13,p.y-13,26,26),Ivory,13);Box(R(p.x-11.4f,p.y-11.4f,22.8f,22.8f),C(0x0a1233),11.4f);
            Line(p.x+2.6f,p.y-7,p.x-3.4f,p.y+.9f,EffectLight,3);Line(p.x-3.4f,p.y+.9f,p.x+3.4f,p.y-.9f,EffectLight,3);Line(p.x+3.4f,p.y-.9f,p.x-2.6f,p.y+7,EffectLight,3);
        }
        static Texture2D DialFace(int size,bool hot,Color edge)=>
            StoneArt.Disc(size,C(hot?0x3b589c:0x253a66),C(0x0b1535),edge);
        // A round button. The picture is a little larger than the disc to hold its shadow.
        static void Dial(Rect disc,string key,bool hot,bool on=true,Color? rim=null)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var edge=!on?C(0x6d7796):hot?Color.white:rim??CoolLine;
            // Use a single rim thickness as the command grows from 54 to 78 units.
            int size=key=="Command"||key=="Way"?224:160;
            Picture(Inset(disc,-disc.width*(1/StoneArt.DiscFill-1)*.5f),DialFace(size,hot,edge));
        }
        // An attack is a wide ribbon. Its chevrons run towards the target.
        void Ribbon(Vector2 from,Vector2 to,Color tone)=>Ribbon(from,to,tone,profile.reduced?0:uiTime*46);
        internal static void Ribbon(Vector2 from,Vector2 to,Color tone,float shift,float alpha=1)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var d=to-from;float length=d.magnitude;
            if(length<40)return;
            var saved=GUI.matrix;
            G.Rotate(Mathf.Atan2(d.y,d.x)*Mathf.Rad2Deg,from);
            float x=from.x,y=from.y;
            for(int k=0;k<3;k++)Box(R(x-3-k*3,y-21-k*4,length+6+k*6,42+k*8),Alpha(tone,.17f*alpha),21+k*4);
            Box(R(x,y-18,length,36),Alpha(tone,alpha),18);
            float run=Mathf.Repeat(shift,23);
            for(float at=6+run;at<length-14;at+=23){
                var ink=Alpha(Color.white,alpha*Mathf.Clamp01(Mathf.Min(at,length-14-at)/14));
                Line(x+at-3,y-11,x+at+7,y,ink,6);Line(x+at+7,y,x+at-3,y+11,ink,6);
            }
            GUI.matrix=saved;
        }
        internal static Color Charge(int side)=>side==0?C(0x3f6df0):C(0xf3435f);
        // The same blade and shield mark the two values on a print and in its reader.
        internal static void StanceIcon(Vector2 center,bool guard,float size,Color ink)
        {
            float x=center.x,y=center.y;
            void Stroke(float x1,float y1,float x2,float y2,float weight)
                =>Line(x+x1*size,y+y1*size,x+x2*size,y+y2*size,ink,weight*size);
            if(guard){
                Stroke(-.85f,-.72f,0,-1,.33f);Stroke(0,-1,.85f,-.72f,.33f);
                Stroke(-.8f,-.78f,-.67f,.36f,.4f);Stroke(.8f,-.78f,.67f,.36f,.4f);
                Stroke(-.74f,.23f,.12f,1,.38f);Stroke(.74f,.23f,-.12f,1,.38f);
            }else{
                Stroke(-.45f,.42f,.92f,-.95f,.5f);
                Stroke(-.89f,.05f,-.08f,.86f,.34f);
                Stroke(-.48f,.47f,-1,1,.44f);
            }
        }
        // The line crosses only the rim of the print. A card on its side leaves room for all of it.
        const float StatHalf=11.4f;
        static float StatScale(float slotWidth)=>Mathf.Clamp(slotWidth/157,.8f,1);
        static float StatLine(Rect card,bool above,bool guard)=>above?card.y-(guard?11:3.8f):card.yMax+(guard?11:3.8f);
        // U becomes the monster as the table shows it now. True while the change of its numbers stands on the card.
        bool StoneStats(Station s,ref Fighter u,Rect r,bool above,float slotWidth)
        {
            if(Event.current.type!=EventType.Repaint)return false;
            var final=stage.Goal(s,u);
            u=stage.Stats(s,u,out var before,out float changing);
            StatPlate(u,r,above,slotWidth);
            if(u.id<0||u.hidden||changing<0)return false;
            // What the effect did, in plain numbers, above the card it did it to.
            int atk=final.atk-before.atk,def=db.cards[u.id].style=="link"?0:final.def-before.def;
            // It stays for a moment after the numbers have stopped, then gives the picture back.
            float show=Mathf.Clamp01(changing/.08f)*(1-Mathf.Clamp01((changing-1.02f)/.2f));
            if(atk==0&&def==0||show<=0)return false;
            float y=r.center.y-24-26*Mathf.SmoothStep(0,1,changing/.3f),apart=atk!=0&&def!=0?15:0;
            void Say(string text,float at,bool up)=>
                Outlined(R(r.center.x-80,at,160,48),text,28,Alpha(up?C(0x5fe3ff):C(0xff6b74),show),Face.Count,TextAnchor.MiddleCenter,16,4,true);
            // The numbers go back by themselves when an effect runs out. Nothing gave the card anything.
            if(final.marks?.Length<before.marks?.Length)Say(DuelLanguage.Display("Hết hiệu ứng"),y,atk+def>0);
            else{
                if(atk!=0)Say(SignedStat(atk)+" "+DuelLanguage.Exact("ATK"),y-apart,atk>0);
                if(def!=0)Say(SignedStat(def)+" "+DuelLanguage.Exact("DEF"),y+apart,def>0);
            }
            return true;
        }
        void StatPlate(in Fighter u,Rect r,bool above,float slotWidth)
        {
            if(Event.current.type!=EventType.Repaint)return;
            // No ground: the outline alone carries the numbers over stone, print and dark skins.
            // Attack always precedes defence. The one that counts in this stance is large and white.
            float x=r.center.x,y=StatLine(r,above,u.guard),k=StatScale(slotWidth),line=3*k;
            void Number(Rect at,string text,int px,Color ink)=>Outlined(at,text,px,ink,Face.Count,TextAnchor.MiddleCenter,0,line,true);
            if(u.id<0||u.hidden){
                Outlined(R(x-r.width*.6f,y-14,r.width*1.2f,28),"THỦ  •  ÚP",Mathf.RoundToInt(17*k),Ivory,Face.Bold,TextAnchor.MiddleCenter,11,line);
                return;
            }
            var entry=db.cards[u.id];
            bool link=entry.style=="link",guard=u.guard&&!link;
            string level=link?"G"+entry.level:entry.level.ToString(),atk=u.atk.ToString(),def=u.def.ToString();
            int primary=Mathf.RoundToInt(24*k),secondary=Mathf.RoundToInt(17*k);
            float badge=link?Width(level,secondary,Face.Count):21*k,gap=6*k,near=2*k;
            float a=Width(atk,guard?secondary:primary,Face.Count),d=link?0:Width(def,guard?primary:secondary,Face.Count);
            // The flame touches the first number, so the edge of the print cannot look like a minus sign between them.
            float left=x-(badge+near+a+(link?0:gap+d))*.5f;
            var mark=R(left,y-10.5f*k,badge,21*k);
            if(!link)Picture(Inset(mark,-1.5f*k),StoneArt.Flame());
            Outlined(R(mark.x-8,y-14,badge+16,28+(link?0:7*k)),level,link?secondary:Mathf.RoundToInt(15*k),link?Sun:Color.white,Face.Count,TextAnchor.MiddleCenter,0,link?line:2,true);
            left+=badge+near;
            void Value(bool shield,int now,int printed,float w)
            {
                bool on=shield==guard;
                // Raised and lowered values keep their colour in either size.
                Number(R(left-8,y-16+(on?0:2*k),w+16,32),now.ToString(),on?primary:secondary,
                    now>printed?C(0x5fe3ff):now<printed?C(0xff6b74):on?Color.white:C(0xb9c0d6));
                left+=w+gap;
            }
            Value(false,u.atk,entry.atk,a);
            if(!link)Value(true,u.def,entry.def,d);
        }

        const string NoAttack="KHÔNG ĐÁNH";
        // A strong monster that stands still says why, from the moment the effect reaches it.
        bool Barred(Station s,in Fighter u)
        {
            var marks=(stage.BeforeResult?stage.Before.sides[s.side].units[s.index]:u).marks;
            return marks!=null&&Array.Exists(marks,m=>m.words!=null&&m.words.Contains("no_attack"));
        }
        // An attack counts once it has been fought out or stopped, not when it is declared.
        string UnitTag(Station s,in Fighter u,bool barred)
        {
            var stopped=stage.Stopped(s);
            if(stopped==true)return "BỊ CHẶN";
            if(u.muted)return "KHÓA";
            if(s.count>0)return "X "+s.count;
            if(barred)return NoAttack;
            var from=packet.view?.fight?.from;
            bool open=stopped==false||from!=null&&from.Where==Zone.Unit&&from.side==s.side&&from.slot==s.index;
            return u.used&&!open?"ĐÃ ĐÁNH":"";
        }
        void StoneMarks(Station s,Rect r,bool can,bool over)
        {
            var p=Board.sides[s.side];
            if(!s.occupied&&(s.zone==Zone.Unit||s.zone==Zone.Back)){
                if(over&&profile.coach&&!can&&!hasChoice){
                    var place=s.zone==Zone.Unit?UnitLabel(s.index):"Ô phép, bẫy "+(s.index+1);
                    var hint=R(r.center.x-66,r.center.y-16,132,32);
                    Box(hint,Alpha(Night,.9f),6);
                    Mid(hint,place,16,Ivory,Face.Bold,10);
                }
                return;
            }
            if(s.zone==Zone.Unit&&s.occupied){
                var u=p.units[s.index];
                // The rival's numbers stand above the card, towards their seat.
                bool above=s.side==1;
                var card=stage.PrintBounds(s,s.guard);
                bool counts=StoneStats(s,ref u,card,above,r.width);
                bool barred=!counts&&Barred(s,u);
                var tag=counts?"":UnitTag(s,u,barred);
                if(tag!="")Outlined(R(card.center.x-60,card.center.y-13,120,26),tag,16,tag is "KHÓA" or "BỊ CHẶN" or NoAttack?RoseText:Ivory,Face.Bold);
                if(barred&&tag!=NoAttack)Outlined(R(card.center.x-60,card.center.y+9,120,26),NoAttack,16,RoseText,Face.Bold);
            }else if(s.zone==Zone.Deck||s.zone==Zone.Extra){
                string name=s.zone==Zone.Deck?"BỘ":"PHỤ",count=InPile(s).ToString();
                if((profile.coach||over)&&page==Place.Arena){
                    // Centred on the leaning pile. The rival's deck always keeps clear of the card reader,
                    // so its label never moves when a card is read.
                    float num=Width(count,23,Face.Count),word=Width(name,13,Face.Bold),wide=Mathf.Clamp(word+num+24,100,124);
                    float middle=r.center.x+(s.side==1?0:r.center.x<800?13:-13);
                    var tag=R(middle-wide*.5f,s.side==0?r.y+8:r.yMax-29,wide,27);
                    word=Mathf.Min(word,tag.width-num-14);
                    float at=tag.center.x-(word+6+num)*.5f;
                    Box(tag,Alpha(Ink,.94f),5);
                    Mid(R(at-2,tag.y,word+4,27),name,13,can?Mint:Pale,Face.Bold,10);
                    Mid(R(at+word+4,tag.y-1,num+4,28),count,23,can?Mint:Ivory,Face.Count,16);
                }else{
                    float corner=r.center.x+(s.side==0&&r.center.x<800?-18:18);
                    if(s.count>0)Outlined(R(corner-34,s.side==0?r.y-16:r.yMax-24,68,36),count,32,can?Mint:Color.white,Face.Count,TextAnchor.MiddleCenter,0,2.6f);
                    if(over)StoneName(r,name);
                }
            }else if(s.zone==Zone.Ground){
                if(over)StoneName(r,"PHÉP SÂN");
            }else if(s.zone==Zone.Grave){
                // Occupied supports have their own printed face or back.
                // Draw the grave label and the banished count once per seat.
                // The number grows as each card goes down.
                int down=s.count-stage.Swallowing(s.side);
                if(down>0)Outlined(R(r.xMax-42,r.yMax-36,44,32),down.ToString(),28,can?Mint:Color.white,Face.Count,TextAnchor.MiddleCenter,0,2.4f);
                bool cat=stage.Swallows(s.side);
                // Never across the face of the cat.
                if(s.count==0&&profile.coach&&cat)Outlined(R(r.xMax-56,r.yMax-32,66,28),"MỘ",16,Ivory,Face.Bold,TextAnchor.MiddleCenter,10);
                else if(s.count==0&&profile.coach)Mid(R(r.center.x-33,r.center.y-14,66,28),"MỘ",15,Mute,Face.Bold,10);
                else if(over)StoneName(r,"MỘ");
                int gone=stage.Banished(s.side,p.@out.Length);
                var hole=stage.VoidBounds(s.side);
                // Always clear of the card reader, so the mark never moves when a card is read.
                if(s.side==1&&page==Place.Arena)hole.x=Mathf.Max(hole.x,ReaderFrame.xMax+20-hole.width*.5f);
                if(gone>0)Outlined(hole,gone.ToString(),24,C(0xe4c8ff),Face.Count);
                else if(profile.coach&&!cat){
                    var at=hole.center;
                    var iris=C(0xb2a1df);
                    Box(R(at.x-9,at.y-9,18,18),iris,9);
                    Box(R(at.x-7,at.y-7,14,14),C(0x050618),7);
                    Line(at.x-6,at.y+6,at.x+6,at.y-6,iris,2);
                }
            }
        }
        // A drawn card counts for the deck until it has left it.
        int InPile(Station s)=>s.count+(s.zone==Zone.Deck?stage.Undrawn(s.side):0);
        static void StoneName(Rect r,string name)
        {
            float w=Mathf.Max(56,Width(name,15,Face.Bold)+24);
            // Towards the middle, where no count, panel or other hole can be mistaken for it.
            var plate=R(r.center.x<800?r.xMax+4:r.x-w-4,r.center.y-12,w,24);
            Box(plate,Slate,12);Mid(plate,name,15,Ivory);
        }
        // The hole over the graveyard replaces the wide banished button.
        bool StoneVoid(int side)
        {
            var r=stage.VoidBounds(side);
            if(Hot(r))StoneName(r,"Khu loại");
            return Hit(r,side==0?"Khu loại":"Khu loại đối thủ");
        }
        static readonly Color PhaseGold=C(0xffd04f);
        static Texture2D SealFace(bool mine,bool hot,Color edge)
        {
            var face=mine?C(hot?0x2c5182:0x21375b):C(0x6e2348);
            var low=mine?C(0x0a1437):C(0x2b1230);
            return StoneArt.Disc(288,face,low,edge);
        }
        // The phase disc: whose turn by colour and arrow, which turn and phase by words.
        // The colour of its rim says what a press does.
        void StoneSeal(Rect area,Color rim,bool open)
        {
            if(Event.current.type!=EventType.Repaint)return;
            // While the last blow of a turn or a phase is still to be seen, it is still that one.
            var Board=stage.Named(this.Board);
            bool mine=Board.active==0,hot=open&&OnSeal&&!Block;
            bool menu=open&&PhaseMenu;
            float focus=sealHover.Read(hot,uiTime,profile.reduced);
            float grow=area.width*(1/StoneArt.DiscFill-1)*.5f+focus*3,x=area.center.x;
            if(open)sealRim=rim;
            float ready=open||Duelling?tabHover.Read(open,uiTime,profile.reduced):0;
            var edge=menu?FocusGold:!open?OwnerText(Board.active):rim;
            Picture(Inset(area,-grow),SealFace(mine,hot,edge));
            // Both words fit on one line in Vietnamese. Translated names may use two.
            Mid(R(area.x+20,area.y+15,area.width-40,23),"Lượt "+Board.turn,16,OwnerText(Board.active),Face.Bold,11);
            string name=DuelLanguage.Display(Phase(Board.phase));
            Text(R(area.x+10,area.y+34,area.width-20,48),name,27,Color.white,Face.Count,
                TextAnchor.MiddleCenter,Width(name,19,Face.Count)>area.width-24,13,true);
            // The tab and the turn arrow trade places in a short fade. The words above them never move.
            float hud=HudAlpha;
            HudAlpha=hud*(1-ready);
            VerticalPointer(x,area.y+98,mine,OwnerText(Board.active),9,3.4f);
            HudAlpha=hud*ready;
            if(ready>0){
                var tab=PhaseTab;
                var fill=hot?Ivory:menu?BrassLight:sealRim;
                Picture(Inset(tab,-2),StoneArt.Plaque(),Ink);
                Picture(tab,StoneArt.Plaque(),fill);
                Text(R(tab.x+6,tab.y,tab.width-32,tab.height),menu?DuelLanguage.Display("Hủy"):PhaseAction,15,Ink,Face.Bold,TextAnchor.MiddleCenter,false,10,true);
                VerticalPointer(tab.xMax-16,tab.center.y+(menu?-2:2)*focus,!menu,Ink,6.8f,2.8f);
            }
            HudAlpha=hud;
        }
        bool StoneTool(int slot,string sign,string caption,string key,bool enabled)
        {
            // A replay keeps the row above its bar.
            var disc=R(isReview?ReplayBar.xMax-60:ToolRow.x+64*slot,isReview?ReplayBar.y-92:ToolRow.y,56,56);
            var press=R(disc.x-4,disc.y,64,profile.coach?84:56);
            Place(press,caption);
            bool hot=enabled&&Hot(press);
            float focus=toolHover[slot].Read(hot,uiTime,profile.reduced);
            Dial(Inset(disc,-focus*3),"Tool",hot,enabled,slot==0?BrassLight:CoolLine);
            var ink=!enabled?C(0x9aa3bd):slot==0?BrassLight:Color.white;
            float x=disc.center.x,y=disc.center.y-2*focus;
            if(sign=="H"){
                // A bulb: glass, then two turns of the cap.
                Box(R(x-9,y-14,18,18),ink,9);Box(R(x-6,y-11,12,12),C(0x1b3480),6);
                Box(R(x-4.5f,y+2,9,4),ink);Box(R(x-5,y+7,10,2.6f),ink,1);Box(R(x-3,y+11,6,2.6f),ink,1);
            }else if(sign=="≡")for(int k=0;k<4;k++)Box(R(x-11,y-10+k*6.2f,k==3?14:22,2.8f),ink,1);
            else{Box(R(x-2.2f,y-12,4.4f,4.4f),ink,2);Box(R(x-2,y-5,4,16),ink,2);}
            if(profile.coach)
                Outlined(R(press.x-2,disc.yMax,press.width+4,28),slot==1?"Sân":caption,14,enabled?Ivory:Mute,Face.Bold,TextAnchor.MiddleCenter,10,1.5f);
            // An open list ends right above the tools. Their captions name them, or the name moves below the disc.
            bool listed=HasCommands&&CommandArea.x==ListLeft;
            if(Hot(press)&&!(listed&&profile.coach)){
                var tip=R(ToolRow.x,listed?disc.yMax+6:disc.y-(Stone?44:88),ToolRow.width,32);
                Pane(tip);
                Mid(Inset(tip,4),sign=="H"?"Gợi ý nước đi   [H]":caption,16,Ivory,Face.Bold,11);
            }
            return enabled&&Hit(press,key);
        }
        // The signs on the round commands: up onto the table, face down, play, strike.
        static void CommandSign(Move a,Vector2 p)
        {
            var ink=Color.white;float x=p.x,y=p.y;
            if(a.verb=="attack"){
                StanceIcon(p,false,14,ink);
            }else if(a.verb=="set"||a.guard){
                Box(R(x-16,y-3,32,20),ink,3);Box(R(x-12.5f,y+.5f,25,13),C(0x1b3480),1);
                Line(x,y-19,x,y-6,ink,4);Line(x-6,y-12,x,y-5,ink,4);Line(x+6,y-12,x,y-5,ink,4);
            }else if(a.verb=="turn"||a.verb=="flip"){
                Line(x-14,y-6,x+13,y-6,ink,4);Line(x+13,y-6,x+5,y-14,ink,4);Line(x+14,y+6,x-13,y+6,ink,4);Line(x-13,y+6,x-5,y+14,ink,4);
            }else if(a.verb=="summon"||a.verb=="special"){
                Line(x,y+8,x,y-15,ink,5);Line(x-10,y-5,x,y-16,ink,5);
                Line(x+10,y-5,x,y-16,ink,5);Box(R(x-14,y+13,28,4),ink,2);
            }else{
                Line(x+5,y-17,x-8,y+2,ink,5);Line(x-8,y+2,x+8,y-2,ink,5);Line(x+8,y-2,x-5,y+17,ink,5);
            }
        }
        // A caption belongs to the same stationary hit target as the icon. Animate the
        // paint only, so a command can be clicked or grabbed on the very first frame.
        static Rect CommandCell(Vector2 center,float step,float bottom)=>
            R(center.x-step*.5f+3,center.y-40,step-6,bottom-center.y+40);

        static float CommandStride(string caption)=>Mathf.Min(169,Width(caption,18,Face.Bold))+28;
        // Keep the icon and caption responsive, but never fire in the empty corners
        // of a wide column. The original cell still shields cards underneath it.
        readonly struct CommandButton
        {
            public readonly Rect cell,disc,tab;
            public readonly string caption;
            public CommandButton(Rect cell,string caption,float top=70)
            {
                this.cell=cell;this.caption=caption;
                float width=Mathf.Min(cell.width,Mathf.Max(88,Width(caption,18,Face.Bold)+22));
                disc=R(cell.center.x-41,cell.y,82,78);
                tab=R(cell.center.x-width*.5f,cell.y+top,width,cell.height-top);
            }
            public bool Hot=>G.Hot(disc)||G.Hot(tab);
            public bool Contains(Vector2 point)=>disc.Contains(point)||tab.Contains(point);
            public bool Hit(string key)=>G.Hit(disc,key)||G.Hit(tab);
        }
        static void ActionCaption(CommandButton button,Color rim,bool hot)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var tab=button.tab;
            bool selected=rim==Mint||rim==Sun;
            var plate=StoneArt.Plaque();
            Picture(tab,plate,Ink);
            Picture(Inset(tab,1.6f),plate,hot?Ivory:rim);
            if(!selected&&!hot)Picture(Inset(tab,3),plate,Night);
            var text=R(tab.x+7,tab.y,tab.width-14,tab.height);
            Text(text,button.caption,18,hot||selected?Ink:Ivory,Face.Bold,TextAnchor.MiddleCenter,tab.height>37,12);
        }
        // Between a monster's numbers and the top of the disc below them, also while the disc grows.
        const float TagLift=16;
        static void EnterTag(Vector2 at)
        {
            var r=R(at.x-36,at.y-12,72,24);
            Box(r,Ink,5);
            Mid(R(r.x+5,r.y,r.width-10,r.height),"Enter",16,Sun,Face.Bold,11);
        }
        void Command(CommandButton button,Move a,bool advised,Color rim,float reveal,int order)
        {
            if(Event.current.type!=EventType.Repaint)return;
            bool hot=button.Hot&&(pendingDrop==null||pendingDrop.followPointer);
            var h=pendingDrop==null?actionHover:dropHover;
            float focus=h[order].Read(hot,uiTime,profile.reduced);
            float enter=Mathf.Clamp01(reveal*(1+order*.24f)-order*.24f);
            var at=button.disc.center+Vector2.up*(6*(1-enter)-focus*2);
            float radius=36+focus*3-(1-enter)*9;
            var disc=R(at.x-radius,at.y-radius,radius*2,radius*2);
            float hud=HudAlpha;
            HudAlpha*=enter;
            Dial(disc,"Command",hot,true,rim);
            CommandSign(a,at);
            ActionCaption(button,rim,hot);
            if(advised)EnterTag(new Vector2(at.x,button.disc.y-TagLift));
            HudAlpha=hud;
        }
        // A caption a little too wide shrinks by a step or two before it takes a second row.
        static int CaptionLines(string caption,float room=165)
        {
            float w=Width(caption,18,Face.Bold);
            return w<=room*1.12f?1:Mathf.Clamp(Mathf.CeilToInt(w/room),2,3);
        }
    }
}
