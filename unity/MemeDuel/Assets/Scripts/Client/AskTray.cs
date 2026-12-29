using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // Every question of the core is "choose one of these". A card or a place on the table and in the
    // hand is pressed where it lies. Everything else is chosen in one tray at the bottom edge.
    internal sealed partial class DuelClient
    {
        // The open turn: summon, set, attack, activate, leave the phase. The other kinds ask for one answer.
        bool FreeTurn=>human&&packet.view.ask.kind=="act";
        bool Asks=>human&&packet.view.ask.kind.Length>0&&!FreeTurn&&SkippedReply<0&&Planned<0;
        // When to be asked for a reply. Only this screen knows it: the core and the rival see an ordinary pass.
        enum Replies { Auto,Always,Never }
        Replies replies;
        // The question that was open while the switch was pressed.
        Board keepAsk;
        // The answer that a question gets by itself, or -1. A room also asks when there is nothing to choose, so that
        // a pause tells nothing about a hand. Then a phase with one way on is left like in a match with the machine.
        int SkippedReply
        {
            get{
                if(!human)return -1;
                if(studying)return packet.auto?packet.hint:-1;
                if(replies==Replies.Always||keepAsk==Board)return -1;
                if(FreeTurn)return Picks.Length==1&&Picks[0].act=="go"?0:-1;
                // A trigger that everyone saw is asked about even when it cannot be used.
                if(packet.view.ask.kind=="trigger")return Picks.Length==1&&Picks[0].act=="pass"?0:-1;
                if(packet.view.ask.kind!="respond")return -1;
                bool empty=!Array.Exists(Picks,p=>p.act=="activate");
                // A spare question comes right after an own move, and passing it loses nothing.
                return empty||replies==Replies.Never||packet.view.ask.closing||packet.view.ask.spare?Array.FindIndex(Picks,p=>p.act=="pass"):-1;
            }
        }
        static readonly Rect ReplyArea=R(1408,752,184,40),ReplyValue=R(1492,752,90,40);
        // A long list of commands stands in the same place, and then nothing can be asked anyway.
        void ReplySwitch()
        {
            if(isReview||HasCommands&&CommandArea.x==ListLeft)return;
            bool hot=Hot(ReplyArea);
            Pane(ReplyArea);
            Text(R(1420,752,74,40),"Đáp trả",15,Pale,Face.Bold,TextAnchor.MiddleLeft,false,11);
            string way=replies==Replies.Auto?"Tự động":replies==Replies.Always?"Luôn hỏi":"Không hỏi";
            bool two=Wraps(way,13,Face.Bold,ReplyValue);
            Text(ReplyValue,way,two?Unbroken(way,16,ReplyValue.width-2):16,hot?Ivory:replies==Replies.Never?RoseText:Mint,
                Face.Bold,TextAnchor.MiddleRight,two,11);
            if(!Hit(ReplyArea,"Đáp trả"))return;
            // The question on screen stays open, so passing through "Không hỏi" cannot throw it away.
            replies=(Replies)(((int)replies+1)%3);keepAsk=Board;askedOf=null;GUIReset();
            Tell(replies==Replies.Auto?"Chỉ hỏi khi bỏ qua là mất dịp đáp trả, trừ lúc hết pha.":replies==Replies.Always?
                "Hỏi mọi lúc bạn đáp được, kể cả lúc hết pha.":"Tự bỏ qua mọi lần đáp trả.");
        }
        Pick[] Picks=>packet.view.actions;
        // Faces are the cards that cannot be pressed on the table. Keys are the answers without a card.
        readonly List<int> faces=new List<int>(),keys=new List<int>();
        // What this question has already taken. The core only counts them.
        readonly List<Spot> taken=new List<Spot>();
        Board askedOf;
        Pick[] askedChoices;
        // Keep the mark bound to the exact command. Two copies of the same
        // card or two numbered effects may have identical names and artwork.
        Pick markedReply;
        int MarkedReply=>markedReply==null||askedOf!=Board?-1:Array.IndexOf(Picks,markedReply);
        bool MarkOnPage{
            get{
                int face=faces.IndexOf(MarkedReply);
                return face>=0&&face/AskPageSize==reply/AskPageSize;
            }
        }
        bool MarkReply(int n)
        {
            if((uint)n>=Picks.Length||!faces.Contains(n)||studying&&n!=packet.hint)return false;
            markedReply=Picks[n];return true;
        }
        // The log as it was before the step that "Chọn lại" takes back.
        int eventsSeen,stepLog;
        // Which effect goes next is a matter of its words, so these always come as a list.
        bool ByEffect=>packet.view.ask.kind is "respond" or "trigger" or "order";
        bool HandPicks,TablePicks;
        void PrepareAsk()
        {
            if(askedOf==Board&&askedChoices==Picks)return;
            bool refreshed=askedOf==Board&&askedChoices!=null;
            if(refreshed){
                // The entries may have moved. A previously painted index must
                // never confirm a different action in the new list.
                picked=paintedAnswer=-1;isHint=false;
            }
            askedOf=Board;askedChoices=Picks;faces.Clear();keys.Clear();HandPicks=TablePicks=false;
            if(!refreshed||!Asks)markedReply=replyFocus=null;
            reply=0;
            if(!Asks)return;
            var list=Picks;
            bool InReach(Spot p)=>p.OnTable||p.Where==Zone.Hand&&p.side==0;
            bool sheet=ByEffect||Array.Exists(list,p=>p.Card&&!InReach(p));
            for(int i=0;i<list.Length;i++){
                var p=list[i];
                if(p.act=="slot")continue;
                if(!p.Card)keys.Add(i);
                else if(ByEffect||sheet&&!p.OnTable){
                    // Only turning a card up is offered last, so a quick answer does not waste its effect.
                    if(OnlyFlips(i))faces.Add(i);else faces.Insert(faces.FindLastIndex(f=>!OnlyFlips(f))+1,i);
                }
                else if(p.Where==Zone.Hand)HandPicks=true;
                else TablePicks|=p.side==0;
            }
            if(refreshed){
                int face=faces.IndexOf(MarkedReply);
                if(face<0)markedReply=null;else reply=face;
                if(replyFocus!=null&&!faces.Contains(Array.IndexOf(list,replyFocus)))PinReply(null);
            }
            NumberEffects();
        }
        bool SameCard(Pick a,Pick b)=>a.act==b.act&&a.id==b.id&&a.side==b.side&&a.zone==b.zone&&a.slot==b.slot;
        // A Set Continuous Trap can be turned up alone, or with one of its effects in the same link.
        bool OnlyFlips(int n)=>Picks[n].act=="activate"&&Picks[n].text.Length==0&&Array.Exists(Picks,p=>p.text.Length>0&&SameCard(p,Picks[n]));
        bool Faced{get{PrepareAsk();return faces.Count>0;}}
        // Long words need their own rows. Two short answers stand on the strip.
        bool Worded=>Asks&&packet.view.ask.kind=="option";
        bool WideAsk=>Faced||Worded;
        bool Offers(int i,Zone zone,int side,int index)
        {
            var p=Picks[i];
            if(p.act=="slot"){
                var ask=packet.view.ask;
                return zone==(ask.id>=0&&Engine.Kind(ask.id)!="monster"?Zone.Back:Zone.Unit)&&p.n==index&&(side==0||index>=5);
            }
            if(!p.Card||p.Where!=zone||p.side!=side)return false;
            // The pile answers for all its cards. The workshop has no order, so a card there is known by its face.
            return index<0||(zone==Zone.Extra?p.id==At(zone,side,index):p.slot==index);
        }
        int FirstPick(Zone zone,int side,int index)
        {
            if(human)for(int i=0;i<Picks.Length;i++)if(Offers(i,zone,side,index))return i;
            return -1;
        }
        // A place that answers the question with one press.
        int AskAt(Zone zone,int side,int index)
        {
            if(!Asks||Faced&&(ByEffect||zone==Zone.Hand))return -1;
            return FirstPick(zone,side,index);
        }
        bool Took(Zone zone,int side,int index)=>Asks&&taken.Exists(t=>t.Where==zone&&t.side==side&&t.slot==index);
        bool Touch(Zone zone,int side,int index)
        {
            if(!Asks||!canPlay)return false;
            // The second press of a double click still lies where the last answer was.
            if(!PointerReady)return true;
            int n=AskAt(zone,side,index);
            if(n>=0){Aim(n);return true;}
            // With the tray folded, a press on the board is for reading.
            // Reopening the tray must not arm an unmarked Trap.
            if(DrawerFolded&&ByEffect)return false;
            return FocusSource(zone,side,index);
        }
        // A hand card, field position or pile entry can offer multiple effects.
        // Only a numbered face identifies which of them the player wants.
        bool FocusSource(Zone zone,int side,int index)
        {
            if(!Faced)return false;
            int first=-1,selected=-1,marked=MarkedReply;
            bool multiple=false;
            for(int i=0;i<faces.Count;i++){
                int n=faces[i];
                if(!Offers(n,zone,side,index))continue;
                if(first<0)first=i;else multiple=true;
                if(n==marked)selected=i;
            }
            if(first<0)return false;
            if(!multiple&&selected<0){FocusReply(first);return true;}
            GUIReset();
            if(DrawerFolded)Unfold();
            reply=selected>=0?selected:first;
            PinReply(Picks[faces[reply]]);
            return true;
        }
        static bool Aims(Pick p)=>p.act!="slot"&&(p.Card||p.act=="attack");
        // A field target is distinct from the empty zone where a card is
        // played. Even a single target can be inspected before committing.
        void Aim(int n)
        {
            // A strike on the opposing companion enters here directly, without
            // Touch. The old question's second press must not land on this one.
            if(!PointerReady||!DrawerOpen||(uint)n>=Picks.Length)return;
            // With the panels away an answer would go out unseen, so the first press only brings them back.
            if(WithoutPanels){Overview(false);return;}
            if(Picks[n].act!="slot"&&!Aims(Picks[n]))return;
            var ask=packet.view.ask;
            bool target=ask.kind=="target"&&Picks[n].OnTable;
            if(picked==n){
                if(!target||Painted(n))Answer(n);
                return;
            }
            if(!target&&(!Aims(Picks[n])||ask.picked+1<ask.max||Array.FindAll(Picks,Aims).Length<2)){Answer(n);return;}
            GUIReset();picked=n;paintedAnswer=-1;
            if(FieldStrip){
                markedReply=null;PinReply(null);
                if(DrawerFolded)Unfold();
            }
        }
        bool Aimed(int n)=>n>=0&&n==picked&&Asks&&Aims(Picks[n]);
        Pick dismissedTarget;
        // A right click on the indicated copy dismisses its confirmation.
        // Back in the engine can undo costs; it is a separate explicit button.
        bool ReleaseTarget(int n,bool repeated)
        {
            if(!DrawerOpen||packet.view.ask.kind!="target"||(uint)n>=Picks.Length||
               !Picks[n].Card||!Picks[n].OnTable)return false;
            if(repeated&&dismissedTarget==Picks[n])return true;
            if(n!=picked)return false;
            dismissedTarget=Picks[n];
            GUIReset();paintedAnswer=-1;
            return true;
        }
        // A summon that needs every monster we have asks nothing more. These are the ones it takes.
        bool Pays(Station s)
        {
            int n=pendingDrop!=null?pendingDrop.action:HasCommands||CardHint?picked:-1;
            return n>=0&&Picks[n].act is "summon" or "set"&&Picks[n].n>0&&s.zone==Zone.Unit&&s.side==0&&s.occupied&&
                Array.FindAll(Board.sides[0].units,u=>u.id!=-2).Length==Picks[n].n;
        }
        // On the marked card: what the next press on it does.
        void AimTag(Vector2 at,string word=null)
        {
            if(Event.current.type!=EventType.Repaint)return;
            word??=PickLabel(picked);
            float w=Mathf.Clamp(Width(DuelLanguage.Display(word),18,Face.Bold)+28,84,132);
            var r=R(at.x-w*.5f,at.y-19,w,38);
            Box(Inset(r,-3),Ink,11);Box(r,FocusGold,8);
            Text(Inset(r,6),word,18,Ink,Face.Bold,TextAnchor.MiddleCenter,false,12);
        }
        void Commands(Zone zone,int index,int specific)
        {
            if(!FreeTurn)return;
            for(int i=0;i<Picks.Length;i++){
                if(!Offers(i,zone,0,index))continue;
                // Two copies in the workshop give the same command twice.
                var p=Picks[i];
                if(zone==Zone.Extra&&methods.Exists(m=>Picks[m].act==p.act&&Picks[m].effect==p.effect))continue;
                if(i==specific)moveGroup=methods.Count;
                methods.Add(i);
            }
            if(methods.Count>0)SetMethod(moveGroup,specific);
        }
        void Answer(int n)
        {
            if(!canPlay||n<0||n>=Picks.Length)return;
            answeredAt=Mouse;
            if(NetworkMatch){PlayOnline(n);return;}
            FinishMoveSave();
            try{Answered(n,Engine.Play(Board.rev,n));}
            catch(InvalidOperationException e){Tell(e.Message);GUIReset();studyHinted=null;plan=null;}
        }
        // The core took the answer: at once on this machine, with its echo in a room.
        void Answered(int n,Packet after,bool film=true)
        {
            var ask=packet.view.ask;
            var pick=Picks[n];
            eventsSeen=0;
            if(pick.act=="back"){
                after.undone=true;
                if(stepLog<history.Count)history.RemoveRange(stepLog,history.Count-stepLog);
                logFocus=chainFocus=-1;
            }else if(!Array.Exists(Picks,p=>p.act=="back"))stepLog=history.Count;
            Observe(after,film);
            var next=packet.view.ask;
            // The room may still be sending, and then nothing is open to this player yet.
            if(pick.Card&&Board.actor==0&&next.kind==ask.kind&&next.id==ask.id&&next.picked==ask.picked+1)taken.Add(pick);
            else taken.Clear();
        }
        void Suggest()=>ShowSuggestion(NetworkMatch||studying?packet.hint:PracticeHint());
        void ShowSuggestion(int n)
        {
            if((uint)n>=Picks.Length)return;
            // A hint can arrive before the first repaint of a new question.
            RefreshChoices();PrepareAsk();
            var p=Picks[n];
            GUIReset();
            if(FreeTurn&&p.Card){
                int index=p.Where==Zone.Extra?Array.IndexOf(Board.sides[0].extra,p.id):p.slot;
                Select(p.Where,0,index,n);
            }else{
                picked=n;paintedAnswer=-1;
                markedReply=null;PinReply(null);
                int face=faces.IndexOf(n);
                if(face>=0)reply=face;
            }
            isHint=true;
        }
        // The rival thinks in several small answers. Only one that changes the table is worth a look.
        Packet BotMove()
        {
            var next=Engine.Bot(Board.rev,match.level,botFrames);
            for(int k=0;k<60&&next.state.actor==1&&next.view.events.Length<=eventsSeen;k++)
                next=Engine.Bot(next.state.rev,match.level,botFrames);
            return next;
        }
        string PickLabel(int n)
        {
            var p=Picks[n];
            string kind=packet.view.ask.kind;
            switch(p.act){
                case "go":return p.stage=="battle_start"?"Vào giao tranh":p.stage=="end"?"Kết thúc lượt":p.stage=="battle_end"?"Sang Chính 2":"Tiếp tục";
                case "summon":return p.n>0?"Triệu hồi hiến tế":"Triệu hồi thường";
                case "set":return p.n>0?"Hiến tế và úp":Board.actions[n].verb=="summon"?"Úp quái ở thế thủ":"Úp phép, bẫy";
                case "flip":return "Triệu hồi lật";
                case "turn":return Board.sides[0].units[p.slot].guard?"Chuyển sang công":"Chuyển sang thủ";
                case "own_way":return "Gọi đặc biệt";
                case "synchro":return "Đồng bộ";
                case "xyz":return "Xyz";
                case "link":return "Link";
                case "attack":return p.Card?"Tấn công":"Đánh trực tiếp";
                case "activate":
                    if(OnlyFlips(n))return "Chỉ lật lá";
                    int all=0,mine=0;
                    for(int i=0;i<Picks.Length;i++)if(SameCard(Picks[i],p)&&!OnlyFlips(i)){all++;if(i<=n)mine++;}
                    return all>1?"Hiệu ứng "+mine:NewPacket.Way(p.id) switch{"effect"=>"Kích hoạt hiệu ứng","trap"=>"Kích hoạt bẫy",_=>"Kích hoạt phép"};
                case "pass":return kind=="respond"?"Không đáp trả":kind=="replay"?"Thôi đánh":"Bỏ qua";
                case "done":return kind=="replay"?"Tấn công":"Xong";
                case "back":return "Chọn lại";
                case "number":return kind=="stance"?p.n==0?"Thế công":"Thế thủ":DuelLanguage.Sentence(p.text,p.words);
                default:return "Chọn";
            }
        }
        // Whose card a reply answers: the last link, the summon or the attacker, in the order Question names them.
        int Asker
        {
            get{
                var v=packet.view;
                return v.chain.Length>0?v.chain[^1].seat:v.summon.Card?v.summon.side:v.fight.from.Card?v.fight.from.side:0;
            }
        }
        // What is asked in the player's words, then the card that asks.
        string Question()
        {
            string words=Question(out var name);
            return name.Length>0?words+"  ·  "+name:words;
        }
        // Nothing but the draw of the turn has happened since the phase began.
        static bool PhaseBegins(Position v)
        {
            int at=Array.FindLastIndex(v.events,e=>e.kind!="moved");
            return at>=0&&v.events[at].kind=="enter";
        }
        string Question(out string source)
        {
            var ask=packet.view.ask;
            string name=ask.id>=0?db.Name(ask.id):"",words;
            switch(ask.kind){
                case "respond":
                    var chain=packet.view.chain;
                    if(chain.Length>0){
                        var last=chain[chain.Length-1];
                        words=last.seat==0?"Bạn vừa kích hoạt. Đáp trả tiếp?":"Đối thủ kích hoạt. Bạn có đáp trả không?";
                        name=db.Name(last.id);
                    }else if(packet.view.summon.Card){
                        words=packet.view.summon.side==0?"Bạn đang gọi quái. Có đáp trả không?":"Đối thủ đang gọi quái. Có đáp trả không?";
                        name=db.Name(packet.view.summon.id);
                    }else if(packet.view.fight.from.Card){
                        words=packet.view.fight.from.side==0?"Quái của bạn đang đánh. Có đáp trả không?":"Đối thủ đang đánh. Bạn có đáp trả không?";
                        name=db.Name(packet.view.fight.from.id);
                    }else words=ask.closing?"Đối thủ sắp hết pha. Bạn có kích hoạt gì không?":
                        PhaseBegins(packet.view)?"Đầu pha. Bạn có kích hoạt gì không?":"Bạn có muốn kích hoạt gì không?";
                    break;
                case "trigger":words="Chọn hiệu ứng muốn kích hoạt";name="";break;
                case "order":words="Chọn hiệu ứng lên chuỗi trước";name="";break;
                case "target":words="Chọn mục tiêu";break;
                case "cost":words="Chọn lá để trả phí";break;
                case "tribute":words="Chọn quái hiến tế";break;
                case "material":words="Chọn nguyên liệu";break;
                case "slot":words="Chọn một ô sáng";break;
                case "stance":words="Chọn tư thế";break;
                case "victim":words=Board.active==0?"Chọn nơi đánh vào":"Chọn quái của bạn chịu đòn";break;
                // Several forced targets: the defender picks, so the attacker only goes on or stops.
                case "replay":words=Array.Exists(Picks,p=>p.Card||p.act=="attack")?"Sân đã đổi. Đánh lại vào đâu?":"Chọn thao tác";break;
                case "discard":words="Bỏ bớt lá trên tay";name="";break;
                case "option":words="Chọn một tác dụng";break;
                default:words="Chọn lá";break;
            }
            words=DuelLanguage.Display(words);
            // "0/4" would ask for four cards where fewer are enough.
            if(ask.max>1&&ask.min==ask.max)words+="  "+ask.picked+"/"+ask.max;
            else if(ask.picked>0)words+="  ("+ask.picked+")";
            source=name.Length>0?DuelLanguage.CardName(name):"";
            // What a link was aimed at was chosen in the open, and it decides whether to answer.
            if(ask.kind=="respond"&&packet.view.chain.Length>0){
                var aims=Array.ConvertAll(Array.FindAll(packet.view.chain[^1].targets,t=>t.Card),
                    t=>t.id>=0?DuelLanguage.CardName(db.Name(t.id)):DuelLanguage.Display("Lá úp"));
                if(aims.Length>0)source+="  →  "+string.Join(", ",aims);
            }
            return words;
        }
        // A full row fits five individual prints. The hand is restored on
        // folding so that targets behind the sheet can still be inspected.
        bool ReplyHeading=>packet.view.ask.kind=="respond"&&WideAsk;
        float AskHeader=>64;
        // Collapse a mixed selection while pointing at a field target. Its
        // highlighted zone and the other legal zones must remain reachable.
        bool FieldStrip=>Asks&&Faced&&!ByEffect&&!Worded&&(uint)picked<Picks.Length&&
            Picks[picked].Card&&Picks[picked].OnTable&&!faces.Contains(picked);
        Rect AskArea=>WideAsk?
            (FieldStrip?R(432,812,736,72):R(492,554,616,330)):
            R(432,HandPicks?TablePicks?284:HandLayout.RaisedTop-64:836,736,48);
        static Rect AskButtons(Rect tray)=>R(tray.x+16,tray.yMax-68,tray.width-32,54);
        Rect AskFace(Rect tray,int n)
        {
            int row=AskPageSize,first=n/row*row,total=Math.Min(row,faces.Count-first);
            const float width=92,height=134,pitch=122;
            return R(tray.center.x-width*.5f+(n-first-(total-1)*.5f)*pitch,tray.y+80,width,height);
        }
        // Only an explicit press marks an answer. Pressing again removes
        // the mark, but leaves that card in the reader. Neither arms Enter.
        void FocusReply(int face)
        {
            if((uint)face>=faces.Count)return;
            int n=faces[face];
            if((uint)n>=Picks.Length)return;
            GUIReset();reply=face;
            if(DrawerFolded)Unfold();
            if(MarkedReply==n)markedReply=null;
            else MarkReply(n);
            PinReply(Picks[n]);
        }
        void BrowseReplies(int page)
        {
            if(page<0||page*AskPageSize>=faces.Count)return;
            GUIReset();reply=page*AskPageSize;
            int face=faces.IndexOf(MarkedReply);
            if(face>=0&&face/AskPageSize==page)reply=face;
        }
        void DrawQuestion(Rect tray)
        {
            float width=tray.width-96;
            if(!ReplyHeading){
                Text(R(tray.x+16,tray.y+5,width,54),Question(),21,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,14,true);
                return;
            }
            string words=Question(out var name);
            var head=R(tray.x+16,tray.y+6,width,56);
            if(name.Length==0||Width(words,14,Face.Bold,true)>width-4){
                SummaryText(head,name.Length==0?words:words+"  ·  "+name,19,Ivory,Face.Bold,13,verbatim:true);
                return;
            }
            Text(R(head.x,head.y,width,28),words,19,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            SummaryText(R(head.x,head.y+28,width,28),name,19,OwnerText(Asker),Face.Bold,15,verbatim:true);
        }
        bool AskKey(Rect r,int n)
        {
            bool focused=picked==n;
            if(!Choice(r,PickLabel(n),"",focused?(isHint?Sun:Mint):C(0x8fa0d8),focused,focused))return false;
            Answer(n);return true;
        }
        // The caller has already drawn the tab that folds a tall tray away.
        bool AskSheet(Rect tray)
        {
            if(!WideAsk||FieldStrip){
                Pane(tray);
                float left=tray.xMax-4;
                for(int k=keys.Count-1;k>=0;k--){
                    left-=148;
                    if(AskKey(R(left+4,tray.y+4,144,40),keys[k]))return true;
                }
                Text(R(tray.x+16,tray.y,left-tray.x-20,48),Question(),18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12,true);
                return false;
            }
            int row=AskPageSize;
            int pages=(faces.Count+row-1)/row;
            DrawQuestion(tray);
            if(Worded){
                float tall=Mathf.Min(54,(tray.height-AskHeader-12)/keys.Count);
                for(int k=0;k<keys.Count;k++)
                    if(AskKey(R(tray.x+16,tray.y+AskHeader+8+k*tall,tray.width-32,tall-4),keys[k]))return true;
                return false;
            }
            if(pages>1){
                int page=Scroll(tray,reply/row,pages);
                var pager=R(tray.center.x-84,tray.y+221,168,34);
                page=G.Page(pager,page,pages);
                if(page!=reply/row){BrowseReplies(page);return true;}
            }
            int first=reply/row*row,marked=MarkedReply;
            for(int n=first;n<Math.Min(first+row,faces.Count);n++){
                var p=Picks[faces[n]];
                var face=AskFace(tray,n);
                bool on=faces[n]==marked;
                bool suggested=studying?packet.hint==faces[n]:isHint&&picked==faces[n];
                if(on||suggested){
                    var rim=suggested?Sun:Mint;
                    CardGlow(face,rim,1.4f);Box(Inset(face,-3),rim,6);
                }
                else if(Hot(face))Box(Inset(face,-2),Ivory,6);
                prints.DrawFace(face,p.id,5);
                if(marked>=0&&!on&&!suggested&&!Hot(face))Box(face,C(0x030825,.42f),5);
                if(on)Tick(new Vector2(face.xMax-7,face.y+7));
                if(n<effectNumbers.Count&&effectNumbers[n]!=null){
                    var tag=R(face.center.x-30,face.yMax-31,60,28);
                    Border(tag,on?Mint:Night,Ink,5,2);
                    Mid(Inset(tag,1),effectNumbers[n],19,on?Ink:Ivory,Face.Count,14);
                }
                // Where it lies decides what it costs. The same card can wait in two places.
                if(p.side!=0)Box(R(face.x,face.y,face.width,4),Rose,1);
                if(Hot(face))PointAtCard(p.id,p.Where==Zone.Unit?p.slot:-1,Math.Max(0,p.side),p.Where,p.slot,p);
                if(Hit(face,null,true,1)){Inspect(p.id);return true;}
                if(PointerReady&&Hit(face,"pick/"+n)){FocusReply(n);return true;}
            }
            if(ByEffect&&replyFocus!=null&&replyFocus.id>=0&&Array.IndexOf(Picks,replyFocus)>=0&&
               Choice(R(tray.xMax-192,tray.y+221,176,34),"Đọc toàn bộ","",CoolLine,false,key:"drawer/detail",size:16)){
                Inspect(replyFocus.id);return true;
            }
            var buttons=AskButtons(tray);
            const float gap=12;
            int count=1+keys.Count;
            float width=Mathf.Min(224,(buttons.width-gap*(count-1))/count);
            float start=buttons.center.x-(width*count+gap*(count-1))*.5f;
            Rect ButtonAt(int k)=>R(start+k*(width+gap),buttons.y,width,buttons.height);
            for(int k=0;k<keys.Count;k++)if(AskKey(ButtonAt(k),keys[k]))return true;
            var confirm=ButtonAt(keys.Count);
            string label=ByEffect?"Kích hoạt":"Chọn";
            if(marked<0){
                // A dark button has no hit region, including a one-card choice.
                Border(confirm,C(0x10162a),Thin,8,2);
                Mid(Inset(confirm,4),label,20,C(0x8992b6),Face.Bold,14);
                return false;
            }
            if(!MarkOnPage){
                if(Choice(confirm,DuelLanguage.Native?"Xem lá đã chọn":"Show selected card","",CoolLine,false,key:"drawer/marked")){
                    BrowseReplies(faces.IndexOf(marked)/row);PinReply(Picks[marked]);return true;
                }
                return false;
            }
            string place=OnlyFlips(marked)?(DuelLanguage.Native?"Chỉ lật ngửa":"Flip face-up only"):PlaceName(Picks[marked]);
            if(Choice(confirm,label,place,studying?Sun:Mint,true,picked==marked)){Answer(marked);return true;}
            return false;
        }
        static string PlaceName(Spot p)
        {
            string name=p.Where switch{
                Zone.Hand=>"Trên tay",Zone.Grave=>"Trong mộ",Zone.Out=>"Khu loại",Zone.Extra=>"Bộ phụ",Zone.Deck=>"Trong bộ",
                Zone.None=>"Dưới quái Xyz",_=>"Trên sân"};
            return p.side==0?name:name+" • Đối thủ";
        }
    }
}
