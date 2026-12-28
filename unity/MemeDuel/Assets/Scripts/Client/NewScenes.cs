using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The new core tells what happened, one event at a time. The stage already knows how to play
        // cues and a resolved chain, so the events are told again in those words. A question can stop
        // a chain, a payment or a blow halfway, so all three wait here until they are complete.
        readonly List<ResolvedLink> openChain=new List<ResolvedLink>();
        readonly List<Offering> openCost=new List<Offering>();
        Cue? openBlow;
        // Chosen before the link itself is told.
        readonly List<Spot> aimed=new List<Spot>();
        // Every link of the match has its own number, so a cue can name the one that did it.
        int linkCount;
        // The attacker whose attack has not come to a blow yet, and the monster whose summon can still be stopped.
        Spot charging,called;
        void ForgetScenes()
        {
            openChain.Clear();openCost.Clear();openBlow=null;revealed.Clear();aimed.Clear();charging=called=null;
            var all=packet.view?.events??Array.Empty<Happening>();
            eventsSeen=all.Length;
            if(packet.view==null)return;
            // The table can open in the middle of a chain or a payment. What is still open is read back from it.
            for(int k=0;k<Board.chain.Length;k++){
                Board.chain[k].aims=packet.view.chain[k].targets;Board.chain[k].n=++linkCount;
                openChain.Add(new ResolvedLink{link=Board.chain[k],outcome=packet.view.chain[k].state switch{"done"=>"applied","negated"=>"negated",_=>""}});
            }
            for(int i=Math.Max(0,Array.FindLastIndex(all,e=>e.kind=="activated"&&e.n==1));i<all.Length;i++)
                if(all[i].kind=="resolved")Resolved(all[i]);
            int payment=-1;
            bool struck=false;
            foreach(var e in all)
                if(e.kind=="moved")Pay(e,ref payment);
                else if(e.kind is "summoned" or "set")openCost.Clear();
                else if(e.kind=="used")Spend(e);
                else if(e.kind=="fight")openBlow=e.why=="calc"?Blown(e,e.to):null;
                else if(e.kind=="lp"&&e.why=="by_battle"){openBlow=null;struck=true;}
            // The list only goes back to this player's last answer. The blow may be older than that.
            var fight=packet.view.fight;
            if(openBlow==null&&!struck&&packet.view.stage=="dmg_calc"&&fight.from.Where==Zone.Unit)openBlow=Blown(fight.from,fight.to);
            if(packet.view.stage=="battle_step"&&fight.from.Where==Zone.Unit)charging=fight.from;
            if(Standing())called=packet.view.summon;
        }
        // While a summon can still be stopped, its monster is in no zone of the rules. The table shows it where it is going.
        // shortcut: the packet does not say its stance, so it stands in attack. Send the stance once cards are called in defence.
        bool Standing()
        {
            var s=packet.view.summon;
            if(s.id<0||s.how=="flip"||(uint)s.side>1||(uint)s.slot>6)return false;
            ref var place=ref Board.sides[s.side].units[s.slot];
            if(place.id==-2)place=new Fighter{id=s.id,atk=db.cards[s.id].atk,def=db.cards[s.id].def,
                marks=Array.Empty<Mark>(),overlay=Array.Empty<int>()};
            return place.id==s.id;
        }
        Cue Blown(Spot from,Spot to)=>new Cue{kind="attack",text=(from.id>=0?db.Name(from.id):"Lá úp")+" tấn công",entry="",
            side=from.side,slot=from.slot,id=from.id,dest=1-from.side,target=to.Card?to.slot:-1,paid=Array.Empty<Offering>()};
        bool Pay(Happening e,ref int payment)
        {
            if(e.why!="material"&&e.why!="tribute")return false;
            // All of one payment leaves the table together. Anything older belongs to a summon that was stopped.
            if(e.batch!=payment){openCost.Clear();payment=e.batch;}
            openCost.Add(new Offering{id=e.id,slot=e.from.Where==Zone.Unit?e.from.slot:-1});
            return true;
        }
        // The cards of a summon are gone from the list by now. What is left paid for an effect.
        void Spend(Happening e)
        {
            int spare=openCost.FindLastIndex(o=>o.id==e.id);
            if(spare>=0)openCost.RemoveAt(spare);
        }
        void Resolved(Happening e)
        {
            if(e.n<1||e.n>openChain.Count)return;
            var link=openChain[e.n-1];
            link.outcome=e.why=="muted"?"negated":e.why;
            // An answer negates the link right under it.
            link.cause=e.why=="negated"&&e.n<openChain.Count?e.n+1:0;
            openChain[e.n-1]=link;
        }
        // Cards of the rival that both players may see for a moment: found in the deck or shown by an effect.
        readonly List<int> revealed=new List<int>();
        Board revealedOn;
        float revealUntil;
        const float RevealSeconds=2.4f;
        void RevealStrip()
        {
            if(revealed.Count==0)return;
            // Not before the effect that finds or shows them has been told.
            if(stage.BeforeResult){
                if(revealedOn==Board)revealUntil=uiTime+RevealSeconds;else revealed.Clear();
                return;
            }
            if(uiTime>=revealUntil)revealed.Clear();
            else if(Event.current.type==EventType.Repaint){
                int n=Math.Min(revealed.Count,5);
                float left=800-(n*122-10)*.5f;
                Box(R(left-14,326,n*122+18,216),Alpha(Ink,.88f),12);
                for(int k=0;k<n;k++)prints.DrawFace(R(left+k*122,336,112,164),revealed[k],5);
                Text(R(left-10,502,n*122+10,34),"Đối thủ cho xem",16,RoseText,Face.Bold,TextAnchor.MiddleCenter,false,11);
            }
        }
        void TellEvents()
        {
            var all=packet.view.events;
            var cues=new List<Cue>();
            // Mark: the first cue that no link has claimed. Worked: the last link that did something.
            int payment=-1,mark=0,worked=0;
            bool shown=false,standing=Standing();
            ResolvedLink[] film=null;
            // What happened since the last word about the chain is the work of this link.
            void Claim(int n)
            {
                for(;mark<cues.Count;mark++){var c=cues[mark];c.by=openChain[n-1].link.n;cues[mark]=c;}
            }
            // The card tells its effect on the table itself. A link from before the last question comes back for what it did.
            void Solo(ChainLink link)
            {
                int told=cues.FindIndex(c=>c.by==link.n&&c.kind is "spell" or "trap" or "effect");
                var cause=told>=0?cues[told]:new Cue{kind="effect",text="",entry="",side=link.side,dest=link.side,by=link.n,
                    zone=link.zone,slot=link.zone is Zone.Unit or Zone.Back?link.from:-1,id=link.id,target=-1,paid=Array.Empty<Offering>(),aims=link.aims};
                cause.way="alone";cause.said=link.Said;
                if(told>=0)cues[told]=cause;else cues.Insert(0,cause);
            }
            // A blow, or a monster that something else called, would hide a card that tells itself.
            bool Clear(int by)=>!cues.Exists(c=>c.kind=="attack"||c.kind is "summon" or "extra"&&c.by!=by);
            void Arrive(Spot s,string how)
            {
                string entry=how=="fusion"?"merge":how=="ritual"?"ritual":how is "synchro" or "xyz" or "link"?"fuse":"";
                cues.Add(new Cue{kind=entry is "merge" or "fuse"?"extra":"summon",text="Triệu hồi • "+db.Name(s.id),entry=entry,way=how,
                    side=s.side,slot=s.slot,id=s.id,dest=s.side,target=-1,paid=how is "normal" or "special"?Array.Empty<Offering>():openCost.ToArray()});
            }
            void EndChain()
            {
                // The match can end in the middle of a chain. The links under that point never resolve.
                if(Board.Over)for(int k=0;k<openChain.Count;k++)if(openChain[k].outcome==""){
                    var rest=openChain[k];rest.outcome="ended";openChain[k]=rest;
                }
                if(openChain.Count>0&&openChain.TrueForAll(l=>l.outcome.Length>0)){
                    // A lone effect that nobody answered needs no chain panel.
                    var first=openChain[0];
                    if(openChain.Count==1&&first.outcome=="applied"&&first.link.id>=0&&Clear(first.link.n))Solo(first.link);
                    // shortcut: one packet shows its longest chain. A second one in the same answer only keeps its cues.
                    else if(film==null||openChain.Count>=film.Length)film=openChain.ToArray();
                }
                openChain.Clear();
            }
            void Strike(){if(openBlow is Cue blow)cues.Add(blow);openBlow=null;}
            for(int i=Math.Min(eventsSeen,all.Length);i<all.Length;i++){
                var e=all[i];
                string name=e.id>=0?db.Name(e.id):"Lá úp";
                Cue Made(string kind,string text,int side,int slot,int n=0)=>
                    new Cue{kind=kind,text=text,entry="",side=side,slot=slot,id=e.id,n=n,dest=side,target=-1,paid=Array.Empty<Offering>()};
                void Add(string kind,string text,int side,int slot,int n=0)=>cues.Add(Made(kind,text,side,slot,n));
                switch(e.kind){
                    case "moved":
                        if(Pay(e,ref payment))break;
                        if(called!=null&&e.from.Where==Zone.None&&e.id==called.id&&e.Where!=Zone.Unit){
                            // Stopped before it stood. The first link of that window is the one that did it.
                            var fallen=Made(e.Where==Zone.Out?"exile":e.Where==Zone.Grave?"break":"return","Bị chặn • "+name,called.side,called.slot);
                            fallen.to=e.Where;fallen.dest=e.side;fallen.by=openChain.Count>0?openChain[0].link.n:0;
                            cues.Add(fallen);called=null;
                        }else if(e.Where==Zone.Hand&&e.from.Where is Zone.Deck or Zone.Grave or Zone.Out){
                            var drawn=Made("draw",e.from.Where==Zone.Deck?"Rút 1 lá":"Thêm lên tay • "+name,e.side,-1);
                            drawn.zone=e.from.Where;cues.Add(drawn);
                        }else if(e.from.Where==Zone.Unit&&!e.OnTable){
                            string way=e.Where==Zone.Out?"exile":e.why=="by_battle"||e.why=="by_effect"?"break":"return";
                            var gone=Made(way,(way=="exile"?"Loại khỏi ván • ":way=="break"?"Bị phá • ":"Rời sân • ")+name,e.from.side,e.from.slot,
                                // 1: it goes to the hand on its own side, where the scene lets it land.
                                e.Where==Zone.Hand&&e.side==e.from.side?1:0);
                            gone.to=e.Where;gone.dest=e.side;cues.Add(gone);
                        }else if((e.from.Where==Zone.Back||e.from.Where==Zone.Ground)&&!e.OnTable&&
                            (e.why=="by_effect"||e.Where!=Zone.Grave)){
                            string way=e.Where==Zone.Out?"exile":e.Where==Zone.Grave?"break":"return";
                            var gone=Made(way,(way=="exile"?"Loại khỏi ván • ":way=="break"?"Bị phá • ":"Rời sân • ")+name,e.from.side,Math.Max(0,e.from.slot));
                            gone.zone=e.from.Where;gone.to=e.Where;gone.dest=e.side;cues.Add(gone);
                        }else if((e.id>=0||e.Where==Zone.Deck)&&e.from.Where!=e.Where&&e.Where is Zone.Grave or Zone.Out or Zone.Deck or Zone.Extra&&
                            (e.from.Where is Zone.Hand or Zone.Deck or Zone.Grave or Zone.Extra or Zone.Out||
                             // A field spell makes room for the next one. One that has been used leaves with its link.
                             e.from.Where==Zone.Ground&&!openChain.Exists(l=>l.link.side==e.side&&l.link.id==e.id))){
                            var sent=Made("sent","",e.side,-1);
                            sent.zone=e.from.Where;sent.to=e.Where;cues.Add(sent);
                        }
                        break;
                    case "summoned":
                        // The flip itself is already told. Only a player's own flip summon is named here, not a card opened by a blow.
                        if(e.why=="flip"){
                            int opened=cues.FindLastIndex(c=>c.kind=="flip"&&c.side==e.side&&c.slot==e.slot);
                            if(opened>=0){var turned=cues[opened];turned.way="flip";cues[opened]=turned;}
                        }
                        // It has stood there since the question whether anyone stops it.
                        if(called!=null&&called.id==e.id&&called.side==e.side&&called.slot==e.slot)called=null;
                        else if(e.why!="flip"&&e.Where==Zone.Unit&&e.id>=0)Arrive(e,e.why);
                        openCost.Clear();
                        break;
                    case "used":Spend(e);break;
                    case "shown":
                        // A search moves the card first and then shows it, unlike a draw.
                        int found=cues.Count-1;
                        if(e.Where==Zone.Hand&&found>=0&&cues[found].kind=="draw"&&cues[found].zone==Zone.Deck&&cues[found].side==e.side){
                            var search=cues[found];search.text="Thêm lên tay • "+name;search.id=e.id;cues[found]=search;
                        }else{
                            var look=Made("shown","Cho xem • "+name,e.side,e.OnTable?Math.Max(0,e.slot):-1);
                            look.zone=e.Where;cues.Add(look);
                        }
                        if(e.side==1&&e.id>=0){
                            if(!shown)revealed.Clear();
                            shown=true;revealed.Add(e.id);revealedOn=Board;revealUntil=uiTime+RevealSeconds;}
                        break;
                    case "set":
                        if(e.Where==Zone.Unit)Add("setunit","Úp 1 quái",e.side,e.slot);
                        else Add("set","Úp 1 lá hỗ trợ",e.side,e.Where==Zone.Ground?-1:e.slot);
                        openCost.Clear();
                        break;
                    case "flipped":if(e.Where==Zone.Unit)Add("flip","Lật lên • "+name,e.side,e.slot);break;
                    case "turned":Add("turncard","Đổi thế • "+name,e.side,e.slot);break;
                    case "attack":charging=e.from;break;
                    case "fight":
                        charging=null;
                        // Both fighters are named, the attacker first. The blow lands with the damage, and
                        // the last blow of a match has nothing after its damage.
                        if(e.why=="calc"&&openBlow==null)openBlow=Blown(e,e.to);
                        else if(e.why=="after")Strike();
                        else if(e.why=="start"||e.why=="end")openBlow=null;
                        break;
                    case "lp":
                        if(e.why=="by_battle"){
                            // A heal in the same packet must not hide the damage of the blow.
                            if(e.n<0&&openBlow is Cue hit&&hit.dest==e.side){hit.n=-e.n;openBlow=hit;}
                            Strike();
                        }
                        int lost=Math.Abs(e.n);
                        var life=Made(e.n<0?"damage":"heal",(e.why=="cost"?"Trả ":e.n<0?"Mất ":"Hồi ")+lost+" LP",e.side,-1,lost);
                        life.id=-1;life.way=e.why;cues.Add(life);
                        break;
                    case "enter":
                        if(e.why!="draw")break;
                        var turn=Made("turn","Lượt "+Board.turn+" • Rút bài",Board.active,-1);
                        turn.id=-1;cues.Add(turn);
                        break;
                    case "tossed":LoadCoin();Add("roll",e.n>0?"Mặt ngửa":"Mặt sấp",Math.Max(0,e.by),-1);break;
                    case "targeted":aimed.Add(e);break;
                    case "activated":
                        if(e.n==1)EndChain();
                        string verb=NewPacket.Way(e.id);
                        openChain.Add(new ResolvedLink{outcome="",link=new ChainLink{side=e.by,id=e.id,from=e.slot,zone=e.Where,n=++linkCount,verb=verb,text=e.text,words=e.words,aims=aimed.ToArray()}});
                        var used=Made(verb=="cast"?"spell":verb,"Kích hoạt • "+name,e.by,e.Where==Zone.Back||verb=="effect"&&e.Where==Zone.Unit?e.slot:-1);
                        used.zone=e.Where;used.by=linkCount;used.aims=aimed.ToArray();cues.Add(used);aimed.Clear();
                        // Everything before this was the price.
                        mark=cues.Count;
                        break;
                    case "resolved":
                        Resolved(e);
                        if(e.n<1||e.n>openChain.Count)break;
                        Claim(e.n);
                        if(openChain[e.n-1].outcome=="applied")worked=openChain[e.n-1].link.n;
                        break;
                }
            }
            if(standing&&called==null){called=packet.view.summon;Arrive(called,packet.view.summon.how);openCost.Clear();}
            if(!standing)called=null;
            if(charging!=null&&packet.view.fight.from.Where!=Zone.Unit){
                // The attack is gone without a blow, and the attacker still stands there: a link stopped it.
                // shortcut: the core does not say which one. The last that worked is right unless a later link did something else as well.
                int id=Board.sides[charging.side].units[charging.slot].id;
                if(worked>0&&id>=0&&!Board.Over)cues.Add(new Cue{kind="stopped",text="",entry="",side=charging.side,slot=charging.slot,id=id,
                    dest=1-charging.side,target=-1,by=worked,paid=Array.Empty<Offering>()});
                charging=null;
            }
            if(Board.chain.Length==0||Board.Over)EndChain();
            else{
                // The links on screen and the ones kept here must stay the same objects, or the stage
                // would add the whole chain again. A card may have moved since it was activated.
                for(int k=0;k<Board.chain.Length;k++)
                    if(k>=openChain.Count){Board.chain[k].n=++linkCount;openChain.Add(new ResolvedLink{outcome="",link=Board.chain[k]});}
                    else Board.chain[k]=openChain[k].link;
                openChain.RemoveRange(Board.chain.Length,openChain.Count-Board.chain.Length);
                // A link that stopped halfway to ask something has already done a part of its work.
                for(int k=0;k<openChain.Count;k++)
                    if(packet.view.chain[k].state=="done"&&openChain[k].outcome==""){Claim(k+1);break;}
                // One link that this player is not asked about needs no panel either.
                var only=openChain[0].link;
                if(openChain.Count==1&&only.id>=0&&!(only.side==1&&Asks&&packet.view.ask.kind=="respond")){
                    Board.chain[0].quiet=true;
                    if(cues.Exists(c=>c.by==only.n)&&Clear(only.n))Solo(only);
                }
            }
            if(Board.Over)Board.chain=Array.Empty<ChainLink>();
            eventsSeen=all.Length;
            Board.cues=cues.ToArray();
            Board.resolution=film??Array.Empty<ResolvedLink>();
        }
    }
}
