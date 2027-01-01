using System;
using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The checks look for their positions in whole matches that the machine plays, so a change
        // of a card or of a rule never leaves them with a recorded match that no longer runs.
        Tape Search(string what,Func<Packet,Packet,bool> want,string home=null,string away=null,int first=0,int seeds=80,int last=320,Func<Packet,Packet> play=null,int preferredSeed=0)
        {
            int attempts=0;
            foreach(int game in GameOrder(seeds,preferredSeed)){
                ++attempts;
                int mine=home==null?game*5%db.decks.Length:db.Preset(home),other=away==null?(game*7+3)%db.decks.Length:db.Preset(away);
                var p=Engine.Start(db,mine,other,(uint)(9100+game),first,null);
                Packet before=null;
                for(int n=0;n<last;n++){
                    if(want(before,p)){
                        Debug.Log("Audit • found "+what+" "+db.decks[mine].id+" "+db.decks[other].id+" seed "+(9100+game)+" rev "+p.state.rev+" attempts "+attempts);
                        return Engine.Recorded();
                    }
                    if(p.state.Over)break;
                    before=p;p=(play??NextOf)(p);
                }
            }
            throw new Exception("No match with "+what);
        }
        // Retain the original deck pair for each seed. If a new card or rule makes the
        // hint stale, every remaining candidate still gets its turn in the usual order.
        static System.Collections.Generic.IEnumerable<int> GameOrder(int count,int preferredSeed)
        {
            int preferred=preferredSeed-9100;
            if(preferred>=0&&preferred<count)yield return preferred;
            for(int game=0;game<count;game++)if(game!=preferred)yield return game;
        }
        // Successful first matches from the impact recording. These only determine
        // which game to try first. The engine plays and verifies each scene anew.
        static int FilmSeed(string what)
        {
            foreach(var (way,big,title) in callings){
                if(title!=what)continue;
                return (way,big) switch{
                    ("flip",false)=>9116,("tribute",true)=>9155,("special",true)=>9115,
                    ("fusion",true) or ("ritual",true)=>9108,("synchro",true)=>9169,("xyz",true)=>9148,
                    _=>0};
            }
            return what switch{"hit-heavy"=>9105,"hit-final"=>9101,_=>0};
        }
        static Packet NextOf(Packet p)=>p.state.actor==0?Engine.Play(p.state.rev,Engine.Hint()):Engine.Bot(p.state.rev,1);
        // Opens a match where the player has such a question.
        IEnumerator Reach(string what,Func<Packet,bool> want,string home=null,string away=null,int first=0)
        {
            yield return InPosition(Search(what,(_,p)=>!p.state.Over&&p.state.actor==0&&want(p),home,away,first));
        }
        // The last answer of this clip does what is wanted.
        Moment Film(string what,Func<Packet,Packet,bool> want,string home=null,string away=null,int seeds=80,Func<Packet,Packet> play=null)
        {
            var tape=Search(what,(before,p)=>before!=null&&want(before,p),home,away,0,seeds,320,play,FilmSeed(what));
            return new Moment{key=what,label=what,step=tape.Length-1,tape=tape,codes=Array.Empty<string>(),shown=Array.Empty<string>()};
        }
        static int PickOf(Packet p,string act,Zone zone,int slot)=>
            Array.FindIndex(p.view.actions,a=>a.act==act&&a.Card&&a.Where==zone&&a.side==0&&(slot<0||a.slot==slot));
        static bool Turn(Packet p)=>p.view.ask.kind=="act";
        // The first turn. The first card in hand is a monster that can be summoned or set, and nothing else.
        IEnumerator OpeningHand()
        {
            yield return Reach("an opening hand",p=>Turn(p)&&p.state.rev==0&&p.state.sides[0].hand.Length==5&&
                PickOf(p,"summon",Zone.Hand,0)>=0&&PickOf(p,"set",Zone.Hand,0)>=0&&
                Array.FindAll(p.view.actions,a=>a.Card&&a.Where==Zone.Hand&&a.slot==0).Length==2);
        }
        // A match from the player's first decision, to be played on from there.
        IEnumerator Opening(int game)
        {
            var p=Engine.Start(db,game*5%db.decks.Length,(game*7+3)%db.decks.Length,(uint)(9100+game),1,null);
            while(p.state.actor!=0)p=NextOf(p);
            yield return InPosition(Engine.Recorded());
        }
        // The same match one answer earlier, so that the wanted one is still to be played.
        int cutPick;
        IEnumerator Before(string what,Func<Packet,Packet,bool> want,string home=null)
        {
            var tape=Search(what,(before,p)=>before!=null&&want(before,p),home);
            cutPick=tape.picks[^1];tape.picks=tape.picks[..^1];
            yield return InPosition(tape);
        }
        // The rival has played, the player may summon or set the first card in hand, and the battle phase lies ahead.
        IEnumerator Ready()
        {
            yield return Reach("a turn with a battle ahead",p=>Turn(p)&&p.state.phase=="main"&&PickOf(p,"summon",Zone.Hand,0)>=0&&PickOf(p,"set",Zone.Hand,0)>=0&&
                Array.Exists(p.state.actions,a=>a.verb=="battle")&&Array.TrueForAll(p.state.sides[0].units,u=>u.id==-2),null,null,1);
        }
        // Monsters, set cards and graves on the table, an own monster free to attack.
        static bool Full(Packet p)
        {
            var mine=p.state.sides[0];var other=p.state.sides[1];
            return Turn(p)&&p.state.phase=="main"&&Array.Exists(p.state.actions,a=>a.verb=="battle")&&
                Array.FindAll(mine.units,u=>u.id>=0).Length>1&&Array.FindIndex(mine.units,u=>u.id>=0&&!u.guard) is >=0 and <5&&
                Array.Exists(mine.supports,s=>s.id!=-2)&&Array.Exists(other.units,u=>u.id!=-2)&&mine.grave.Length>1&&other.grave.Length>0&&mine.hand.Length>0;
        }
        IEnumerator Crowded(){yield return Reach("a full table",Full,null,null,1);}
        // What the last answer of the recorded match told.
        static Happening[] Told()
        {
            var tape=Engine.Recorded();
            var last=Engine.Review(tape,tape.Length-1,1);
            return last.state.rev==tape.Length?last.view.events[last.told..]:Array.Empty<Happening>();
        }
        IEnumerator InPosition(Tape tape,Replies way=Replies.Auto)
        {
            var initial=Engine.Resume(tape);
            episode=-1;
            match=new MatchFile{episode=-1,first=tape.first,mine=0,rival=1,level=1,
                home=tape.decks[0].name,away=tape.decks[1].name,tape=tape};
            OpenMatch(initial,false);replies=way;
            G.Probe=noPointer;toastEnd=wait=0;
            Verify(canPlay&&Board.rev==tape.Length,"resume at a decision");
            if(stage.Cutting)yield return NewTable();
            yield return Drawn;yield return Drawn;
        }
        // Test assertions can skip the animation. A recorded move must play
        // to the next decision, including its chain and sound tails.
        IEnumerator Decided()
        {
            for(int k=0;k<1200;k++){
                if(!recording){stage.CancelScene();wait=0;}
                yield return Drawn;
                if(recording&&(waiting||waitingForSeal))continue;
                if(Board.Over||canPlay&&Planned<0&&SkippedReply<0&&moveSave==null){yield return Drawn;yield break;}
            }
            throw new Exception("No decision after rev "+Board.rev);
        }
        Vector2 CardPoint(int index)
        {
            int count=Board.sides[0].hand.Length;
            var at=HandLayout.Center(0,count,index,isReview);
            // The outer cards of a full hand lie lower.
            return new Vector2(at.x,Mathf.Max(828,at.y-HandLayout.Height(0)*.5f+20));
        }
        IEnumerator ClickHand(int position)
        {
            int index=position-1;
            yield return HitPoint(CardPoint(index),"hand "+position);
            Verify(selectedZone==Zone.Hand&&selectedIndex==index,"specific hand position "+position);
        }
    }
}
