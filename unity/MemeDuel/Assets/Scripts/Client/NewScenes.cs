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
        void ForgetScenes()
        {
            openChain.Clear();openCost.Clear();openBlow=null;revealed.Clear();aimed.Clear();
            var all=packet.view?.events??Array.Empty<Happening>();
            eventsSeen=all.Length;
            if(packet.view==null)return;
            // The table can open in the middle of a chain or a payment. What is still open is read back from it.
            for(int k=0;k<Board.chain.Length;k++){
                Board.chain[k].aims=packet.view.chain[k].targets;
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
        float revealUntil;
        const float RevealSeconds=2.4f;
        void RevealStrip()
        {
            if(revealed.Count==0)return;
            // Not before the effect that finds or shows them has been told.
            if(stage.BeforeResult){revealUntil=uiTime+RevealSeconds;return;}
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
            // Links that the player has already watched being added.
            int known=openChain.Count,payment=-1;
            bool shown=false;
            ResolvedLink[] film=null;
            void EndChain()
            {
                // The match can end in the middle of a chain. The links under that point never resolve.
                if(Board.Over)for(int k=0;k<openChain.Count;k++)if(openChain[k].outcome==""){
                    var rest=openChain[k];rest.outcome="ended";openChain[k]=rest;
                }
                if(openChain.Count>0&&openChain.TrueForAll(l=>l.outcome.Length>0)){
                    // A lone effect that nobody answered is told on the table by the card itself. It only needs the
                    // chain when a monster arrives or a blow lands in the same breath and would hide it.
                    var first=openChain[0];
                    bool alone=openChain.Count==1&&first.outcome=="applied"&&first.link.id>=0&&
                        (known==1||!cues.Exists(c=>c.kind is "summon" or "extra" or "attack"));
                    if(alone){
                        int told=known==1?-1:cues.FindLastIndex(c=>c.id==first.link.id&&c.kind is "spell" or "trap" or "effect");
                        // Its link was shown before the question. The result still comes from this card.
                        var cause=told>=0?cues[told]:new Cue{kind="effect",text="",entry="",side=first.link.side,dest=first.link.side,
                            slot=first.link.from,id=first.link.id,target=-1,paid=Array.Empty<Offering>(),aims=first.link.aims};
                        cause.way="alone";
                        if(told>=0)cues[told]=cause;else cues.Insert(0,cause);
                    }
                    // shortcut: one packet shows its longest chain. A second one in the same answer only keeps its cues.
                    if(!alone&&(film==null||openChain.Count>=film.Length))film=openChain.ToArray();
                }
                openChain.Clear();known=0;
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
                        if(e.from.Where==Zone.Deck&&e.Where==Zone.Hand)Add("draw","Rút 1 lá",e.side,-1);
                        else if(e.from.Where==Zone.Unit&&!e.OnTable){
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
                        }else if((e.from.Where==Zone.Hand||e.from.Where==Zone.Deck)&&e.Where==Zone.Grave&&e.id>=0){
                            // 1: the effect does it. Otherwise it is the price, and it goes first.
                            var sent=Made("sent","",e.side,-1,openChain.Count>0?1:0);
                            sent.zone=e.from.Where;cues.Add(sent);
                        }
                        break;
                    case "summoned":
                        // The flip itself is already told. Only a player's own flip summon is named here, not a card opened by a blow.
                        if(e.why=="flip"){
                            int opened=cues.FindLastIndex(c=>c.kind=="flip"&&c.side==e.side&&c.slot==e.slot);
                            if(opened>=0){var turned=cues[opened];turned.way="flip";cues[opened]=turned;}
                        }
                        if(e.why!="flip"&&e.Where==Zone.Unit&&e.id>=0){
                            string entry=e.why=="fusion"?"merge":e.why=="ritual"?"ritual":e.why=="synchro"||e.why=="xyz"||e.why=="link"?"fuse":"";
                            var arrival=Made(entry=="merge"||entry=="fuse"?"extra":"summon","Triệu hồi • "+name,e.side,e.slot);
                            arrival.entry=entry;arrival.way=e.why;arrival.paid=e.why is "normal" or "special"?Array.Empty<Offering>():openCost.ToArray();
                            cues.Add(arrival);
                        }
                        openCost.Clear();
                        break;
                    case "used":Spend(e);break;
                    case "shown":
                        // A search moves the card first and then shows it, unlike a draw.
                        int found=cues.Count-1;
                        if(e.Where==Zone.Hand&&found>=0&&cues[found].kind=="draw"&&cues[found].side==e.side){
                            var search=cues[found];search.text="Thêm lên tay • "+name;search.id=e.id;cues[found]=search;
                        }else Add("shown","Cho xem • "+name,e.side,-1);
                        if(e.side==1&&e.id>=0){
                            if(!shown)revealed.Clear();
                            shown=true;revealed.Add(e.id);revealUntil=uiTime+RevealSeconds;}
                        break;
                    case "set":
                        if(e.Where==Zone.Unit)Add("setunit","Úp 1 quái",e.side,e.slot);
                        else Add("set","Úp 1 lá hỗ trợ",e.side,e.Where==Zone.Ground?-1:e.slot);
                        openCost.Clear();
                        break;
                    case "flipped":if(e.Where==Zone.Unit)Add("flip","Lật lên • "+name,e.side,e.slot);break;
                    case "turned":Add("turncard","Đổi thế • "+name,e.side,e.slot);break;
                    case "fight":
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
                    case "tossed":Add("roll",e.n>0?"Mặt ngửa":"Mặt sấp",Math.Max(0,e.by),-1);break;
                    case "targeted":aimed.Add(e);break;
                    case "activated":
                        if(e.n==1)EndChain();
                        string verb=NewPacket.Way(e.id);
                        openChain.Add(new ResolvedLink{outcome="",link=new ChainLink{side=e.by,id=e.id,from=e.slot,verb=verb,text=e.text,words=e.words,aims=aimed.ToArray()}});
                        var used=Made(verb=="cast"?"spell":verb,"Kích hoạt • "+name,e.by,e.Where==Zone.Back||verb=="effect"&&e.Where==Zone.Unit?e.slot:-1);
                        used.aims=aimed.ToArray();cues.Add(used);aimed.Clear();
                        break;
                    case "resolved":
                        Resolved(e);
                        break;
                }
            }
            if(Board.chain.Length==0||Board.Over)EndChain();
            else{
                // The links on screen and the ones kept here must stay the same objects, or the stage
                // would add the whole chain again. A card may have moved since it was activated.
                for(int k=0;k<Board.chain.Length;k++)
                    if(k>=openChain.Count)openChain.Add(new ResolvedLink{outcome="",link=Board.chain[k]});
                    else Board.chain[k]=openChain[k].link;
                openChain.RemoveRange(Board.chain.Length,openChain.Count-Board.chain.Length);
            }
            if(Board.Over)Board.chain=Array.Empty<ChainLink>();
            eventsSeen=all.Length;
            Board.cues=cues.ToArray();
            Board.resolution=film??Array.Empty<ResolvedLink>();
        }
    }
}
