using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // HUD motion is driven by the same clock as the hand. Nothing here mutates a choice,
    // delays input or uses a moving rectangle for pointer tests.
    internal sealed partial class DuelClient
    {
        static readonly Rect TurnStripArea=R(44,20,224,56);
        // Measure the first hand once while the table opens. Builds the font atlas
        // for the visible cards without inspecting the other player's hand.
        (int language,int scale) preparedText=(-1,-1);
        void PrepareHud()
        {
            if(!Stone||isReview||Event.current.type!=EventType.Repaint)return;
            var key=(DuelLanguage.Current,profile.readerScale);
            if(preparedText==key)return;
            if(Board==null||Board.sides[0].hand.Length==0)return;
            preparedText=key;
            var rules=new System.Text.StringBuilder();
            var titles=new System.Text.StringBuilder();
            var labels=new System.Text.StringBuilder();
            var verbs=new System.Text.StringBuilder();
            foreach(int id in Board.sides[0].hand){
                if(id<0)continue;
                var c=db.cards[id];
                titles.Append(db.Shown(id)).Append(' ');
                rules.Append(DuelLanguage.Exact(c.text)).Append(' ');
                labels.Append(Clans.Line(c,Prints.TypeLabel(c))).Append(' ');
                if(c.kind!="monster")verbs.Append(DuelLanguage.Display(c.role)).Append(' ');
            }
            foreach(var word in new[]{"Công","Thủ","Bỏ chọn","Hủy"})labels.Append(DuelLanguage.Display(word)).Append(' ');
            foreach(var word in new[]{"Triệu hồi thường","Triệu hồi hiến tế","Úp quái ở thế thủ","Hiến tế và úp","Úp phép, bẫy","Kích hoạt phép"})
                verbs.Append(DuelLanguage.Display(word)).Append(' ');
            Width(rules.ToString(),ReaderPointSize(profile.readerScale),Face.Plain,true);
            Width(titles.ToString(),21,Face.Bold,true);
            Width(labels.ToString(),17,Face.Bold,true);
            Width(verbs.ToString(),18,Face.Bold,true);
            Width("0123456789",28,Face.Count,true);
            // The two first commands otherwise bake their rims on the same click.
            DialFace(224,false,Mint);DialFace(224,false,CoolLine);
        }
        // The left gutter is shared with explanations for unavailable cards.
        // This is always a way back. It never pays for or confirms a move.
        bool CancelSelection(bool dropped)
        {
            if(!Duelling||!Stone||!profile.coach)return false;
            var area=R(RefusalArea.x,RefusalArea.y,RefusalArea.width,48);
            bool hot=Hot(area);
            Border(area,hot?C(0x1d2c5a):Night,hot?Ivory:CoolLine,6,1.6f);
            var key=R(area.x+8,area.y+10,44,28);
            Box(key,hot?Ivory:Pale,4);
            Text(key,"Esc",15,Ink,Face.Bold,TextAnchor.MiddleCenter,false,12,true);
            Text(R(key.xMax+10,area.y,area.width-70,area.height),dropped?"Hủy":"Bỏ chọn",17,Ivory,
                Face.Bold,TextAnchor.MiddleLeft,false,11);
            if(!Hit(area,dropped?"drop/cancel":"card/deselect"))return false;
            if(dropped)CancelChoice(true);else GUIReset();
            return true;
        }
        static readonly Color BrassLight=C(0xffdb82),FocusGold=C(0xffda47),CoolLine=C(0x809cdd);
        const float ActionSeconds=.18f,FocusSeconds=.12f;
        struct Reveal
        {
            float start;
            int state,lastFrame;
            bool live;
            public float Read(int id,float now,float seconds,bool reduced)
            {
                int frame=Time.frameCount;
                if(!live||state!=id||frame-lastFrame>1){state=id;start=now;live=true;}
                lastFrame=frame;
                if(reduced){start=now-seconds;return 1;}
                float t=1-Mathf.Clamp01((now-start)/seconds);
                return 1-t*t*t;
            }
            public void Close(){live=false;}
        }
        // Each button keeps its own eased hover. Reverse from the current radius,
        // even if the pointer sweeps across several choices in a single gesture.
        struct Hover
        {
            float start,from,value;
            bool active;
            int lastFrame;
            // Settled: what was not drawn for a while comes back as it is, without its fade.
            public float Read(bool hot,float now,bool reduced,bool settled=false)
            {
                int frame=Time.frameCount;
                if(frame-lastFrame>1){active=settled&&hot;from=value=active?1:0;start=now;}
                lastFrame=frame;
                if(hot!=active){active=hot;from=value;start=now;}
                float t=reduced?1:Mathf.Clamp01((now-start)/FocusSeconds);
                return value=Mathf.Lerp(from,hot?1:0,1-(1-t)*(1-t));
            }
        }
        Reveal turnReveal,phaseReveal,commandReveal,dropReveal,replyReveal,readReveal,aimReveal,pickReveal;
        Hover sealHover,pauseHover,tabHover,keyHover,handHover,handSeen;
        Color sealRim;
        readonly Hover[] toolHover=new Hover[3],wayHover=new Hover[2],
            actionHover=new Hover[4],dropHover=new Hover[DropPageSize];
        // Keys 1–9 already select the corresponding hand card. This small tab
        // doubles as a non-colour cue for the available ones.
        bool ShowKeys=>profile.coach&&canPlay&&!Carrying&&pendingDrop==null&&!hasChoice&&
            !PhaseMenu&&!ChainOpen&&Board.sides[0].hand.Length<=9;
        static Rect HandTab(Rect face)=>R(face.center.x-14,face.y-15,28,16);
        void HandKey(Rect face,int index)
        {
            var tag=HandTab(face);
            Box(Inset(tag,-1.6f),Ink,4);
            Box(tag,PlayTone(Zone.Hand,index),3);
            Mid(tag,(index+1).ToString(),16,Ink,Face.Count);
        }
        // The small raised edge belongs to the card, too. The resting tab can be
        // hit before the print starts its lift, including the fan's two tilted ends.
        bool OnHandTab(Rect face,int index)
        {
            if(!ShowKeys||!Usable(Zone.Hand,index))return false;
            var angle=profile.reduced?0:HandLayout.Angle(0,Board.sides[0].hand.Length,index);
            Vector2 offset=Mouse-face.center;
            float a=-angle*Mathf.Deg2Rad,c=Mathf.Cos(a),s=Mathf.Sin(a);
            return Inset(HandTab(face),-2).Contains(face.center+new Vector2(offset.x*c-offset.y*s,offset.x*s+offset.y*c));
        }
        void FrameTarget(Station s,bool focused,float enter)
        {
            if(Event.current.type!=EventType.Repaint)return;
            stage.SlotCorners(s,out var tl,out var tr,out var br,out var bl);
            float top=0,bottom=900;
            if(s.zone==Zone.Unit&&s.occupied){
                // Stop short of the number plate, wherever the stance puts it.
                bool guard=Board.sides[s.side].units[s.index].guard;
                float plate=StatLine(stage.PrintBounds(s,guard),s.side==1,guard);
                if(s.side==1)top=plate+19.5f;else bottom=plate-19.5f;
            }
            var ink=focused?FocusGold:Mint;
            float inset=focused?6+7*(1-enter):9;
            float reach=focused?17:14;
            for(int j=0;j<4;j++){
                float dx=(j&1)==0?1:-1,dy=j<2?1:-1;
                var corner=j==0?tl:j==1?tr:j==2?bl:br;
                float x=corner.x+dx*(inset+4),y=Mathf.Clamp(corner.y+dy*(inset+2),top,bottom);
                Line(x,y,x+dx*reach,y,Ink,6);
                Line(x,y,x,y+dy*reach,Ink,6);
                Line(x,y,x+dx*(reach-1),y,ink,3);
                Line(x,y,x,y+dy*(reach-1),ink,3);
            }
        }
        void GuideMark(Station slot,Rect r,bool focused,bool chosen=false)
        {
            if(Event.current.type!=EventType.Repaint)return;
            int id=((int)slot.zone*2+slot.side)*10+slot.index;
            // The chosen target and the one under the pointer open on their own clocks.
            float enter=!focused?1:chosen?pickReveal.Read(id,uiTime,FocusSeconds,profile.reduced):aimReveal.Read(id,uiTime,FocusSeconds,profile.reduced);
            if(slot.occupied||focused)FrameTarget(slot,focused,enter);
            if(slot.occupied||stage.HasPreview(slot))return;
            // A socket means "place here". Reserve digits for actual hand shortcuts.
            float x=r.center.x,y=r.center.y;
            var ink=focused?FocusGold:Mint;
            float radius=focused?15+enter*3:14;
            Box(R(x-radius,y-radius,2*radius,2*radius),Ink,radius);
            if(focused)Box(R(x-15,y-15,30,30),ink,15);
            var sign=focused?Ink:ink;
            Box(R(x-7,y-1.6f,14,3.2f),sign,1);
            Box(R(x-1.6f,y-7,3.2f,14),sign,1);
        }
        static void Plate(Rect r,Color fill,Color edge)
        {
            var frame=StoneArt.Plaque();
            Picture(R(r.x,r.y+4,r.width,r.height),frame,C(0x03061b,.56f));
            Picture(r,frame,Ink);
            Picture(Inset(r,1.5f),frame,Color.Lerp(Ink,edge,.52f));
            Picture(Inset(r,3),frame,fill);
            Box(R(r.x+18,r.y+1,r.width-40,3),edge,1);
            // Short enamel cut at the clipped corner.
            Line(r.xMax-18,r.y+3,r.xMax-5,r.y+3+r.height*.1625f,edge,3);
        }
        static void FanMeter(Rect r,int points,int final,Color color,int change,float beat)
        {
            // Rust LIFE is 8,000. Show overflow on the number without stretching the scale.
            const float initial=8000;
            float live=Mathf.Clamp01(points/initial),before=Mathf.Clamp01((final-change)/initial);
            Box(Inset(r,-1),C(0x060917),2);
            Box(r,C(0x384163),2);
            if(change<0&&before>live)
                Box(R(r.x,r.y,r.width*Mathf.Lerp(live,before,beat),r.height),Ivory,1);
            if(live>0){
                Box(R(r.x,r.y,r.width*live,r.height),color,1);
                Box(R(r.x,r.y,r.width*live,2),Alpha(Ivory,.55f),1);
            }
            for(int n=1;n<8;n++)Box(R(r.x+n*r.width/8-1,r.y,2,r.height),C(0x0a102b,.84f));
        }
        // A phase change is a menu, not a commit. The other text comes from the existing
        // localized decision catalogue. Keep this short label usable in older player packs.
        static string PhaseAction=>DuelLanguage.Code switch{
            "en"=>"Phases","ja"=>"フェイズ選択","ko"=>"페이즈 선택","zh-Hans"=>"切换阶段","zh-Hant"=>"切換階段",
            "es-419"=>"Fases","pt-BR"=>"Fases","fr"=>"Phases","de"=>"Phasen","it"=>"Fasi",_=>"Chuyển pha"
        };
        string NextPrompt()
        {
            if(Hot(Gear))return MenuLabel;
            if(isReview)return ReplayName;
            if(!profile.coach||stage.Busy||!human)return "";
            if(pendingDrop!=null||PhaseMenu){
                if(DuelLanguage.Native&&pendingDrop!=null&&DropPanel(pendingDrop).x==ListLeft)return "Chọn lệnh bên phải";
                return "Chọn thao tác";
            }
            if(Carrying)return carry.drops[0].goal.Own?"Chọn ô trên sân":"Chọn mục tiêu sáng";
            if(Asks)return packet.view.ask.kind switch{"respond"=>"Đến lượt bạn đáp trả","slot"=>"Chọn một ô sáng","trigger" or "order"=>"Chọn hiệu ứng","stance" or "option"=>"Chọn thao tác","replay" when !System.Array.Exists(Picks,p=>p.Card)=>"Chọn thao tác",_=>Faced?"Chọn một lá":"Chọn một lá sáng"};
            if(CardHint)return "Gợi ý";
            if(HasCommands)return !DuelLanguage.Native?"Chọn thao tác":CommandArea.x==ListLeft?"Chọn lệnh bên phải":"Chọn lệnh cạnh lá";
            if(!playableCard)return SealReady?PhaseAction:"";
            return "Chọn một lá sáng";
        }
        void TurnStrip()
        {
            var Board=stage.Named(this.Board);
            if(Board==null||Board.Over&&!isReview||Event.current.type!=EventType.Repaint)return;
            var r=TurnStripArea;
            int side=Board.active;
            float reveal=turnReveal.Read(2*Board.turn+side,uiTime,.24f,profile.reduced);
            string line=NextPrompt();
            Color tone=OwnerText(side);
            Plate(r,Night,tone);
            // The pause disc covers the strip's left end.
            float left=r.x+48;
            // On the player's own turn the heading keeps its row while the second line comes and goes.
            bool two=line!=""||profile.coach&&side==0;
            // Keep turn text opaque on the very first frame. Only the tint
            // changes as the active side takes over.
            var titleInk=Color.Lerp(tone,Ivory,.52f*(1-reveal));
            Text(R(left,r.y+(two?2:0),r.width-67,two?28:r.height),Board.Over||(isReview&&recordingCaption!=null)?"PHÁT LẠI":OwnerLabel(side),18,titleInk,
                Face.Bold,TextAnchor.MiddleLeft,false,12);
            if(line!="")Text(R(left,r.y+28,r.width-56,24),line,15,Ivory,Face.Plain,TextAnchor.MiddleLeft,false,11,isReview);
        }
    }
}
