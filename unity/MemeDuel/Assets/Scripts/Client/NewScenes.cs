using System;
using System.Collections.Generic;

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
        void ForgetScenes()
        {
            openChain.Clear();openCost.Clear();openBlow=null;
            eventsSeen=packet.view?.events.Length??0;
        }
        void TellEvents()
        {
            var all=packet.view.events;
            var cues=new List<Cue>();
            // Links that the player has already watched being added.
            int known=openChain.Count,payment=-1;
            ResolvedLink[] film=null;
            void EndChain()
            {
                // The match can end in the middle of a chain. The links under that point never resolve.
                if(Board.Over)for(int k=0;k<openChain.Count;k++)if(openChain[k].outcome==""){
                    var rest=openChain[k];rest.outcome="ended";openChain[k]=rest;
                }
                if(openChain.Count>0&&openChain.TrueForAll(l=>l.outcome.Length>0)){
                    // A lone spell that nobody answered flies across the table by itself. It only needs the
                    // chain when a monster arrives or a blow lands in the same breath and would hide it.
                    var first=openChain[0];
                    bool alone=openChain.Count==1&&first.outcome=="applied"&&first.link.id>=0&&Engine.Kind(first.link.id)!="monster"&&
                        (known==1||!cues.Exists(c=>c.kind is "summon" or "extra" or "attack"));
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
                        if(e.why=="material"||e.why=="tribute"){
                            // All of one payment leaves the table together. Anything older belongs to a summon that was stopped.
                            if(e.batch!=payment){openCost.Clear();payment=e.batch;}
                            openCost.Add(new Offering{id=e.id,slot=e.from.Where==Zone.Unit?e.from.slot:-1});break;
                        }
                        if(e.from.Where==Zone.Deck&&e.Where==Zone.Hand)Add("draw","Rút 1 lá",e.side,-1);
                        else if(e.from.Where==Zone.Unit&&!e.OnTable){
                            string way=e.Where==Zone.Out?"exile":e.why=="by_battle"||e.why=="by_effect"?"break":"return";
                            Add(way,(way=="exile"?"Loại khỏi ván • ":way=="break"?"Bị phá • ":"Rời sân • ")+name,e.from.side,e.from.slot);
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
                    // The cards of a summon are gone from the list by now. What is left paid for an effect.
                    case "used":
                        int spare=openCost.FindLastIndex(o=>o.id==e.id);
                        if(spare>=0)openCost.RemoveAt(spare);
                        break;
                    case "set":
                        if(e.Where==Zone.Unit)Add("setunit","Úp 1 quái",e.side,e.slot);
                        else Add("set","Úp 1 lá hỗ trợ",e.side,e.slot);
                        openCost.Clear();
                        break;
                    case "flipped":if(e.Where==Zone.Unit)Add("flip","Lật lên • "+name,e.side,e.slot);break;
                    case "turned":Add("turncard","Đổi thế • "+name,e.side,e.slot);break;
                    case "fight":
                        // Both fighters are named, the attacker first. The blow lands with the damage, and
                        // the last blow of a match has nothing after its damage.
                        if(e.why=="calc"&&openBlow==null){
                            var blow=Made("attack",name+" tấn công",e.side,e.slot);
                            blow.dest=1-e.side;blow.target=e.to.Card?e.to.slot:-1;
                            openBlow=blow;
                        }else if(e.why=="after")Strike();
                        else if(e.why=="start"||e.why=="end")openBlow=null;
                        break;
                    case "lp":
                        if(e.why=="by_battle")Strike();
                        int lost=Math.Abs(e.n);
                        var life=Made(e.n<0?"damage":"heal",(e.why=="cost"?"Trả ":e.n<0?"Mất ":"Hồi ")+lost+" LP",e.side,-1,lost);
                        life.id=-1;cues.Add(life);
                        break;
                    case "enter":
                        if(e.why!="draw")break;
                        var turn=Made("turn","Lượt "+Board.turn+" • Rút bài",Board.active,-1);
                        turn.id=-1;cues.Add(turn);
                        break;
                    case "tossed":Add("roll",e.n>0?"Mặt ngửa":"Mặt sấp",Math.Max(0,e.by),-1);break;
                    case "activated":
                        if(e.n==1)EndChain();
                        string verb=NewPacket.Way(e.id);
                        openChain.Add(new ResolvedLink{outcome="",link=new ChainLink{side=e.by,id=e.id,from=e.slot,verb=verb,text=e.text,words=e.words}});
                        Add(verb=="cast"?"spell":verb,"Kích hoạt • "+name,e.by,e.Where==Zone.Back?e.slot:-1);
                        break;
                    case "resolved":
                        if(e.n<1||e.n>openChain.Count)break;
                        var link=openChain[e.n-1];
                        link.outcome=e.why=="muted"?"negated":e.why;
                        // An answer negates the link right under it.
                        link.cause=e.why=="negated"&&e.n<openChain.Count?e.n+1:0;
                        openChain[e.n-1]=link;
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
