using System;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // The packet of the new core, as arena/core/src/duel/view.rs writes it. Card numbers are the library's:
    // Engine changes them while reading. Everything the table already draws is copied into a Board,
    // so the old and the new rules share one table until step 30 of docs/rust/LUAT-LOI-MOI.md.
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
    }
    [Serializable] internal sealed class Pick:Spot { public string act,stage,text; public int effect,n; }
    [Serializable] internal sealed class Asked:Spot { public string kind; public int effect,min,max,picked; }
    [Serializable] internal sealed class Link:Spot
    {
        public int seat,effect;
        public Spot[] targets;
        public string state;
        public override void Turn(int[] pool){base.Turn(pool);foreach(var t in targets)t.Turn(pool);}
    }
    [Serializable] internal sealed class Arrival:Spot { public string how; }
    [Serializable] internal sealed class Blow { public Spot from,to; }
    [Serializable] internal sealed class Happening:Spot
    {
        public string kind,why;
        public int batch,by,n;
        public Spot from,to;
        public override void Turn(int[] pool){base.Turn(pool);from.Turn(pool);to.Turn(pool);}
    }
    [Serializable] internal struct Tally { public string name; public int n; }
    [Serializable] internal struct UnitState
    {
        public int id,atk,def,level,attacks;
        public bool guard,hidden,negated;
        public int[] overlay;
        public Tally[] counters;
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
    }
    [Serializable] internal sealed class NewPacket
    {
        public int rules,rev;
        public Position state;

        public Packet Read(int[] pool)
        {
            var v=state;
            v.ask.Turn(pool);v.summon.Turn(pool);v.fight.from.Turn(pool);v.fight.to.Turn(pool);
            foreach(var a in v.actions)a.Turn(pool);
            foreach(var l in v.chain)l.Turn(pool);
            foreach(var e in v.events)e.Turn(pool);
            var board=new Board{
                rev=rev,turn=v.turn,active=v.active,actor=v.actor,winner=v.winner,
                phase=v.stage switch{
                    "draw"=>"draw","standby"=>"standby","main1"=>"main","main2"=>"encore","hand_limit"=>"discard",
                    "end" or "turn_end"=>"end",_=>"battle"},
                reason=v.reason switch{
                    "lp"=>"LP về 0","deck"=>"Hết bài để rút","win_card"=>"Thắng bằng hiệu ứng của lá","surrender"=>"Xin thua",
                    "aborted"=>"Ván bị dừng",_=>""},
                sides=new[]{Table(v.sides[0],false,pool),Table(v.sides[1],true,pool)},
                chain=Array.ConvertAll(v.chain,l=>new ChainLink{side=l.seat,id=l.id,from=l.slot,to=-1,target=-1,verb="cast"}),
                resolution=Array.Empty<ResolvedLink>(),cues=Array.Empty<Cue>()
            };
            // Same length and order as the new choices. The verbs only name a sign for a button or a phase.
            board.actions=Array.ConvertAll(v.actions,a=>new Move{from=-1,to=-1,via=-1,a=-1,b=-1,
                verb=a.act switch{
                    "go"=>a.stage=="battle_start"?"battle":a.stage=="end"?"end":"encore",
                    "summon"=>"summon","set"=>OfMonster(a)?"summon":"set","flip"=>"flip","turn"=>"turn","attack"=>"attack",
                    "own_way" or "synchro" or "xyz" or "link"=>"special",_=>"cast"},
                guard=a.act=="set"});
            return new Packet{state=board,view=v,hint=-1,
                source=Array.ConvertAll(v.actions,a=>a.id),via=Array.ConvertAll(v.actions,_=>-1)};
        }
        static bool OfMonster(Spot a)=>a.id>=0&&Engine.Kind(a.id)=="monster";
        static Side Table(SideState p,bool rival,int[] pool)
        {
            int[] Known(int[] ids)=>Array.ConvertAll(ids,id=>id<0?id:pool[id]);
            var side=new Side{
                lp=p.lp,deck=p.deck,normal=p.normal,ground=p.ground.id<0?p.ground.id:pool[p.ground.id],
                hand=Known(p.hand),extra=Known(p.extra),grave=Known(p.grave),@out=Known(p.@out),high=Array.Empty<int>(),
                units=Array.ConvertAll(p.units,u=>new Fighter{
                    id=u.id<0?u.id:pool[u.id],atk=u.atk,def=u.def,guard=u.guard,hidden=u.hidden,muted=u.negated,used=u.attacks>0,
                    mods=Array.Empty<StatMod>(),overlay=Known(u.overlay)}),
                supports=Array.ConvertAll(p.supports,s=>new Support{id=s.id<0?s.id:pool[s.id],hidden=s.hidden,bound=-1})
            };
            if(rival){Array.Reverse(side.units,0,5);Array.Reverse(side.supports);}
            return side;
        }
    }
    [Serializable] internal sealed class PoolCard
    {
        public string code,text,kind,style;
        public int speed,level,atk,def;
        public bool tuner,extra;
        public string[] arrows;
    }
    [Serializable] internal sealed class Pool { public string effects; public PoolCard[] cards; }
#pragma warning restore CS0649

    internal static partial class Engine
    {
        // Opens free matches with the new core. shortcut: a launch flag, until step 30 makes it the only core.
        public static bool NewRules;
        static Library library;
        static int[] pool;
        public static string Kind(int id)=>library.cards[id].kind;
        // The new pool has its own order. Its card texts replace the old ones for the whole run,
        // so with the flag on, a screen still played by the old core shows the new words too.
        static int[] Pool()
        {
            if(pool!=null)return pool;
            var cards=JsonUtility.FromJson<Pool>(Send("{\"op\":\"pool\"}")).cards;
            var map=new int[cards.Length];
            for(int n=0;n<map.Length;n++){
                map[n]=library.Id(cards[n].code);
                if(map[n]<0)throw new InvalidOperationException("Thư viện thiếu lá "+cards[n].code+".");
                if(!NewRules)continue;
                // The new core plays another type, level or strength for some cards. The reader shows what it plays.
                var card=library.cards[map[n]];var now=cards[n];
                card.text=now.text;card.kind=now.kind;card.style=now.style;card.speed=now.speed;card.level=now.level;
                card.atk=now.atk;card.def=now.def;card.tuner=now.tuner;card.extra=now.extra;card.scale=0;
                card.original.arrows=now.arrows;
            }
            return pool=map;
        }
        static Packet Read(string text)=>
            text.IndexOf("\"rules\":3",0,Math.Min(48,text.Length),StringComparison.Ordinal)>=0?
                JsonUtility.FromJson<NewPacket>(text).Read(Pool()):JsonUtility.FromJson<Packet>(text);
        public static int Hint()=>JsonUtility.FromJson<Packet>(Send("{\"op\":\"hint\"}")).hint;
    }
}
