using System;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // The packet of the new core, as arena/core/src/duel/view.rs writes it. Card numbers are the library's:
    // Engine changes them while reading. What the table draws is copied into a Board.
#pragma warning disable CS0649
    [Serializable] internal class Spot
    {
        public int side=-1,slot=-1,id=-2;
        public string zone;
        public bool Card=>id!=-2;
        public Zone Where=>zone switch{
            "monster"=>Zone.Unit,"support"=>Zone.Back,"ground"=>Zone.Ground,"hand"=>Zone.Hand,
            "grave"=>Zone.Grave,"out"=>Zone.Out,"extra"=>Zone.Extra,"deck"=>Zone.Deck,_=>Zone.None
        };
        public bool OnTable=>Where==Zone.Unit||Where==Zone.Back||Where==Zone.Ground;
        // The core counts the rival's places from the rival's own left, the table from ours.
        public virtual void Turn(int[] pool)
        {
            if(id>=0)id=pool[id];
            if(side==1&&(uint)slot<5&&(Where==Zone.Unit||Where==Zone.Back))slot=4-slot;
        }
        // The guest of a room sits on the other side: the seats trade names. Each seat counts its own five
        // places from its own left, so only the two shared places, counted from the host's left, trade too.
        public virtual void Cross()
        {
            side=Over(side);
            if(Where==Zone.Unit)slot=Shared(slot);
        }
        public static int Over(int seat)=>seat<0?seat:1-seat;
        public static int Shared(int place)=>place>=5?11-place:place;
    }
    [Serializable] internal sealed class Pick:Spot
    {
        public string act,stage,text,words;
        public int effect,n;
        // Where a drop of this command is allowed: the rival's monsters for an attack, with -1 for a direct one,
        // or our own places for a card of the workshop.
        public int[] places;
        public override void Turn(int[] pool)
        {
            base.Turn(pool);
            if(act=="attack"&&places!=null)for(int k=0;k<places.Length;k++)if((uint)places[k]<5)places[k]=4-places[k];
        }
        public override void Cross()
        {
            base.Cross();if(act=="slot")n=Shared(n);
            if(places!=null)for(int k=0;k<places.Length;k++)places[k]=Shared(places[k]);
        }
    }
    [Serializable] internal sealed class Asked:Spot { public string kind; public int effect,min,max,picked; public bool closing,spare; }
    [Serializable] internal sealed class Link:Spot
    {
        public int seat,effect;
        public Spot[] targets;
        public string state,text,words;
        public override void Turn(int[] pool){base.Turn(pool);foreach(var t in targets)t.Turn(pool);}
        public override void Cross(){base.Cross();seat=Over(seat);foreach(var t in targets)t.Cross();}
    }
    [Serializable] internal sealed class Arrival:Spot { public string how; public bool guard; }
    [Serializable] internal sealed class Blow { public Spot from,to; public bool direct; }
    [Serializable] internal sealed class Happening:Spot
    {
        public string kind,why,text,words;
        public int batch,by,n;
        public Spot from,to;
        public override void Turn(int[] pool){base.Turn(pool);from.Turn(pool);to.Turn(pool);}
        public override void Cross(){base.Cross();by=Over(by);from.Cross();to.Cross();}
    }
    [Serializable] internal struct Tally { public string name; public int n; }
    [Serializable] internal struct UnitState
    {
        public int id,atk,def,level,attacks;
        public bool guard,hidden,negated;
        public int[] overlay;
        public Tally[] counters;
        public Mark[] marks;
    }
    [Serializable] internal struct SupportState
    {
        public int id,host_side,host_slot;
        public bool hidden,negated;
        public Tally[] counters;
    }
    [Serializable] internal sealed class SideState
    {
        public int lp,deck,normal;
        public int[] hand,extra,grave,@out;
        public UnitState[] units;
        public SupportState[] supports;
        public SupportState ground;
        public Mark[] bans;
        // The effects that have no uses left, on the cards this player may know.
        public Pick[] spent;
    }
    [Serializable] internal sealed class Position
    {
        public int turn,active,actor,winner;
        public string stage,reason;
        public Asked ask;
        public Pick[] actions;
        public Link[] chain;
        public Arrival summon;
        public Blow fight;
        public Happening[] events;
        public SideState[] sides;
        public void Cross()
        {
            active=Spot.Over(active);actor=Spot.Over(actor);winner=Spot.Over(winner);
            ask.Cross();summon.Cross();fight.from.Cross();fight.to.Cross();
            foreach(var a in actions)a.Cross();
            foreach(var l in chain)l.Cross();
            foreach(var e in events)e.Cross();
            Array.Reverse(sides);
            foreach(var side in sides){
                (side.units[5],side.units[6])=(side.units[6],side.units[5]);
                foreach(var s in side.spent)s.Cross();
                for(int k=0;k<side.supports.Length;k++){
                    ref var s=ref side.supports[k];
                    s.host_side=Spot.Over(s.host_side);s.host_slot=Spot.Shared(s.host_slot);
                }
            }
        }
    }
    [Serializable] internal sealed class NewPacket
    {
        public int rules,rev,hint=-1,step,told;
        public bool auto,undone,fresh;
        public Position state;

        public Packet Read(int[] pool)
        {
            var v=state;
            v.ask.Turn(pool);v.summon.Turn(pool);v.fight.from.Turn(pool);v.fight.to.Turn(pool);
            foreach(var a in v.actions)a.Turn(pool);
            foreach(var l in v.chain)l.Turn(pool);
            foreach(var e in v.events)e.Turn(pool);
            foreach(var side in v.sides)foreach(var s in side.spent)s.Turn(pool);
            var board=new Board{
                rev=rev,turn=v.turn,active=v.active,actor=v.actor,winner=v.winner,
                phase=v.stage switch{
                    "draw"=>"draw","standby"=>"standby","main1"=>"main","main2"=>"encore","hand_limit"=>"discard",
                    "end" or "turn_end"=>"end",_=>"battle"},
                reason=v.reason switch{
                    "lp"=>"LP về 0","deck"=>"Hết bài để rút","win_card"=>"Đủ 5 mảnh Phong Ấn","surrender"=>"Xin thua","time"=>DuelClient.OutOfTime,
                    "aborted"=>"Ván bị dừng",_=>""},
                sides=new[]{Table(v.sides[0],false,pool),Table(v.sides[1],true,pool)},
                chain=Array.ConvertAll(v.chain,l=>new ChainLink{side=l.seat,id=l.id,from=l.slot,zone=l.Where,verb=Way(l.id),text=l.text,words=l.words}),
                resolution=Array.Empty<ResolvedLink>(),cues=Array.Empty<Cue>()
            };
            // Same length and order as the new choices. The verbs only name a sign for a button or a phase.
            board.actions=Array.ConvertAll(v.actions,a=>new Move{
                verb=a.act switch{
                    "go"=>a.stage=="battle_start"?"battle":a.stage=="end"?"end":"encore",
                    "summon"=>"summon","set"=>OfMonster(a)?"summon":"set","flip"=>"flip","turn"=>"turn","attack"=>"attack",
                    "own_way" or "synchro" or "xyz" or "link"=>"special",_=>"cast"},
                guard=a.act=="set"});
            return new Packet{state=board,view=v,hint=hint,step=step,auto=auto,told=told,undone=undone,fresh=fresh};
        }
        public static string Way(int id)=>(id>=0?Engine.Kind(id):"") switch{"monster"=>"effect","trap"=>"trap",_=>"cast"};
        static bool OfMonster(Spot a)=>a.id>=0&&Engine.Kind(a.id)=="monster";
        static Side Table(SideState p,bool rival,int[] pool)
        {
            int[] Known(int[] ids)=>Array.ConvertAll(ids,id=>id<0?id:pool[id]);
            Mark[] Turned(Mark[] list)=>Array.ConvertAll(list,m=>new Mark{id=m.id<0?m.id:pool[m.id],text=m.text,words=m.words});
            var side=new Side{bans=Turned(p.bans),
                lp=p.lp,deck=p.deck,normal=p.normal,ground=p.ground.id<0?p.ground.id:pool[p.ground.id],groundHidden=p.ground.hidden,
                hand=Known(p.hand),extra=Known(p.extra),grave=Known(p.grave),@out=Known(p.@out),
                units=Array.ConvertAll(p.units,u=>new Fighter{
                    id=u.id<0?u.id:pool[u.id],atk=u.atk,def=u.def,guard=u.guard,hidden=u.hidden,muted=u.negated,used=u.attacks>0,
                    overlay=Known(u.overlay),marks=Turned(u.marks)}),
                supports=Array.ConvertAll(p.supports,s=>new Support{id=s.id<0?s.id:pool[s.id],hidden=s.hidden})
            };
            if(rival){Array.Reverse(side.units,0,5);Array.Reverse(side.supports);}
            return side;
        }
    }
    [Serializable] internal sealed class PoolCard { public string code,words; }
    // The tape as the new core reads and writes it.
    [Serializable] internal sealed class NewTape
    {
        public int version,first;
        public string data;
        public ulong seed;
        public Deck[] decks;
        // After the last move, whoever had to answer ran out of time, or the player gave up.
        public bool decoy,late,quit;
        public int[] moves;
    }
    [Serializable] internal sealed class Pool { public string effects; public PoolCard[] cards; }
#pragma warning restore CS0649

    internal static partial class Engine
    {
        static Library library;
        static int[] pool;
        // What the core plays a card as.
        public static string Kind(int id)=>library.cards[id].kind;
        // The place in the library of each card of the pool, which has its own order and alone brings the phrases.
        internal static int[] Pool()=>pool??=Array.ConvertAll(JsonUtility.FromJson<Pool>(Send("{\"op\":\"pool\"}")).cards,c=>{
            int id=library.Id(c.code);
            if(id<0)throw new InvalidOperationException("Thư viện thiếu lá "+c.code+".");
            library.cards[id].words=c.words;
            return id;
        });
        static Packet Read(string text,BotFrameRecorder probe=null)
        {
            probe?.BeginJson();
            var packet=JsonUtility.FromJson<NewPacket>(text);
            probe?.BeginMap();
            var parsed=packet.Read(Pool());
            probe?.EndCall(parsed.state.rev);
            return parsed;
        }
        static string Wire(Tape t)=>JsonUtility.ToJson(new NewTape{
            version=t.version,first=t.first,data=t.data,seed=t.seed,decks=t.decks,decoy=t.decoy,late=t.late,quit=t.quit,moves=t.picks});
        public static Tape Recorded()
        {
            var t=JsonUtility.FromJson<NewTape>(Save());
            return new Tape{version=t.version,first=t.first,data=t.data,seed=t.seed,decks=t.decks,decoy=t.decoy,late=t.late,quit=t.quit,picks=t.moves};
        }
        internal static string BookJson()=>Send("{\"op\":\"book\"}");
        public static Packet Lesson(int index,int step)=>Run("{\"op\":\"lesson\",\"index\":"+index+",\"step\":"+step+"}");
        public static int Hint()=>JsonUtility.FromJson<NewPacket>(Send("{\"op\":\"hint\"}")).hint;
    }
}
