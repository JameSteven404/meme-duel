using System;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // Rust can append the last response and resolve the whole chain in one
        // revision. The player still sees that response settle before reversal.
        enum LinkPhase { Turn, Point, Attach, Seal, Resolve }
        readonly struct ChainBeat
        {
            internal readonly LinkPhase phase;
            internal readonly int index;
            internal readonly float start, end;
            internal ChainBeat(LinkPhase phase,int index,float start,float length)
            {
                this.phase=phase;this.index=index;this.start=start;end=start+length;
            }
        }
        readonly List<ChainBeat> chainBeats=new List<ChainBeat>(12);
        int chainCursor;
        bool resultSound,chainTableHeld,turnFirst;
        // The next step of an open chain comes by itself in a moment. The panel stays up for it instead of
        // going away and coming back, and the match may go on meanwhile.
        const float LongestStay=.8f,PanelFade=.18f;
        internal bool AnswerComes;
        internal bool AwaitsAnswer=>Responding&&AnswerComes&&stayed>0&&stayed<LongestStay;
        // This scene can stay, and it took over a panel that was up already.
        bool stays,steady;
        float stayed;
        internal bool ShowingTurn=>Responding&&linkPhase==LinkPhase.Turn;
        internal bool Pointing=>Responding&&linkPhase==LinkPhase.Point;
        LinkPhase linkPhase;
        internal bool Attaching=>Responding&&linkPhase==LinkPhase.Attach;
        internal bool Sealing=>Responding&&linkPhase==LinkPhase.Seal;
        internal float LinkProgress
        {
            get{
                if(!Responding)return 0;
                var beat=chainBeats[chainCursor];
                return Mathf.InverseLerp(beat.start,beat.end,replyTime);
            }
        }
        internal bool ShowsOutcome=>Resolving&&LinkProgress>=.19f;
        internal int VisibleLinks=>ShowingTurn||Pointing?0:Attaching?currentLink+1:replies.Count;
        internal string OutcomeAt(int index)
        {
            if(!Resolving||index<currentLink||index>=replies.Count||
               (index==currentLink&&!ShowsOutcome))return null;
            var item=goalView.resolution[index];
            return item.blocked?"blocked":item.outcome;
        }
        internal int ResultSource
        {
            get{
                if(!ShowsOutcome)return 0;
                var item=goalView.resolution[currentLink];
                return (item.outcome=="negated"||item.outcome=="lost")&&item.cause>currentLink+1&&
                    item.cause<=replies.Count?item.cause:0;
            }
        }

        void ClearChainPlayback()
        {
            chainBeats.Clear();
            chainMid=float.NaN;chainRects.Clear();
            chainCursor=currentLink=0;
            resultSound=wasReply=chainTableHeld=turnFirst=stays=steady=false;stayed=0;
        }
        void QueueLink(LinkPhase phase,int index,float length)
        {
            var beat=new ChainBeat(phase,index,replyLength,length);
            chainBeats.Add(beat);
            replyLength=beat.end;
        }
        void BeginChainPresentation(Board before,Board next,bool full)
        {
            wasReply=next.resolution?.Length>0;
            // The turn that sets an effect off is announced before the effect.
            int began=Array.FindIndex(next.cues,c=>c.kind=="turn"),acts=Array.FindIndex(next.cues,c=>c.kind is "spell" or "trap" or "effect");
            turnFirst=turnBanner&&began>=0&&acts>began&&(wasReply||next.chain.Length>0||Lone);
            if(turnFirst){QueueLink(LinkPhase.Turn,0,BannerSeconds(full));turnBanner=false;}
            if(wasReply){
                foreach(var result in next.resolution)replies.Add(result.link);
            }else if(next.chain.Length>0&&!next.chain[0].quiet)replies.AddRange(next.chain);
            PlanPointer(full);
            if(replies.Count==0&&!turnFirst&&pointer==null)return;

            // A normal pass adds no card. A reconnect may miss a whole revision.
            // Only display public links actually present in this snapshot.
            // A chain that opened behind the film of the last one was never shown being built.
            // One that told itself on the table joins the panel when the first answer comes.
            bool told=before.chain.Length>0&&before.chain[0].quiet;
            int known=!told&&!(before.resolution?.Length>0)?Mathf.Min(before.chain.Length,replies.Count):0;
            for(int i=0;i<known;i++){
                var a=before.chain[i];var b=replies[i];
                if(a.side!=b.side||a.id!=b.id||a.verb!=b.verb||a.from!=b.from){
                    known=0;break;
                }
            }
            for(int i=known;i<replies.Count;i++)
                QueueLink(LinkPhase.Attach,i,full&&!(told&&i==0)?ReadTime(i):.46f);
            if(wasReply){
                bool single=replies.Count==1;
                // A panel that only says that the chain is closed must still be seen.
                bool only=chainBeats.Count==0&&Array.TrueForAll(next.resolution,OnTheTable);
                // A chain that has already begun to do its work was closed before the question.
                if(!Array.Exists(next.resolution,r=>r.link.acts is <0 or 2))
                    QueueLink(LinkPhase.Seal,replies.Count-1,only?.6f:full&&!single?.5f:.2f);
                for(int i=replies.Count-1;i>=0;i--){
                    var outcome=next.resolution[i].outcome;
                    bool explain=outcome=="negated"||outcome=="lost";
                    // What an applied link did is told on the table, and only there.
                    if(OnTheTable(next.resolution[i]))continue;
                    float length=explain?1.62f:single?.66f:.84f;
                    if(replies.Count>5)length*=.84f;
                    QueueLink(LinkPhase.Resolve,i,full?length:explain?.85f:.51f);
                }
            }
            if(chainBeats.Count>0)StartChainBeat(0);
            else if(steady){
                // The answer was to pass. All that is left is to take the panel away.
                QueueLink(LinkPhase.Attach,replies.Count-1,.95f);
                replyTime=replyLength-PanelFade;currentLink=replies.Count-1;linkPhase=LinkPhase.Attach;
            }else if(!wasReply)replies.Clear();
        }
        // Long words stay longer. Those that a link above has just said need no second reading.
        float ReadTime(int index)
        {
            var link=replies[index];
            if(replies.FindIndex(r=>r.id==link.id&&r.text==link.text&&r.words==link.words)<index)return index<5?.95f:.71f;
            return Mathf.Clamp(.75f+.0075f*link.Said.Length,.95f,1.7f)*(index<5?1:.75f);
        }
        // An earlier step has told this link, or the scene after the panel will. See PlanCause.
        bool OnTheTable(ResolvedLink r)
        {
            if(r.outcome!="applied"||r.link.id<0)return false;
            if(r.link.acts<0)return true;
            // A blow or a big summon takes the whole scene for itself.
            if(Shot.kind=="attack"||Shot.kind is "summon" or "extra"&&(!string.IsNullOrEmpty(Shot.entry)||db.cards[Shot.id].level>=7))return false;
            return r.link.Points?.Length>0||Array.Exists(goalView.cues,e=>e.by==r.link.n&&e.kind is not ("spell" or "trap" or "effect"));
        }
        void StartChainBeat(int cursor)
        {
            chainCursor=cursor;
            var beat=chainBeats[cursor];
            currentLink=beat.index;
            linkPhase=beat.phase;
            resultSound=false;
            if(beat.phase==LinkPhase.Turn)sound?.Cue("turn");
            if(beat.phase==LinkPhase.Point)sound?.Cue("chain");
            if(beat.phase==LinkPhase.Attach)sound?.Cue("linkup",currentLink);
        }
        void RevealChainTable()
        {
            if(!chainTableHeld)return;
            chainTableHeld=false;
            State(goalView);
            ShowWear(previousView);
            // Preserve the landing and removal animation's delayed faces.
            foreach(var c in spent)if(c.pile)heldPiles|=1<<c.side;
            for(int side=0;side<2;side++)if((heldPiles&(1<<side))!=0)ShowZone(Find(Zone.Grave,side),previousView.sides[side]);
            HoldSlots();
            if(destination!=null&&(simpleFly||dramatic))
                Reveal(destination,false);
            foreach(var slot in secondary)Reveal(slot,false);
            if(activated!=null)activated.face.enabled=activated.shadow.enabled=false;
            // Without a film the companions have already moved.
            if(!wasReply)return;
            foreach(var e in goalView.cues)
                if(e.kind=="trap"||e.kind=="cancel")pets[e.side].React("trap");
            // The cheer for a summon waits for its landing, see Motion.
            if(Shot.kind=="attack")pets[Shot.side].React(Shot.kind);
        }
        bool PlayReply(ref float dt)
        {
            if(!Responding)return false;
            replyTime+=dt;
            if(stays&&AnswerComes&&stayed<LongestStay&&replyTime>=replyLength-PanelFade){
                if(deferredSound!=null)ScheduleAfterReply();
                stayed+=Mathf.Max(dt,.001f);
                replyTime=replyLength-PanelFade;
            }
            if(replyTime>=replyLength){
                dt=replyTime-replyLength;
                RevealChainTable();
                if(deferredSound!=null)ScheduleAfterReply();
                return false;
            }
            while(replyTime>=chainBeats[chainCursor].end)StartChainBeat(chainCursor+1);
            if(ShowsOutcome&&!resultSound){
                resultSound=true;
                string outcome=OutcomeAt(currentLink);
                if(outcome=="applied")sound?.Cue("succeed");
                else if(outcome=="negated"){sound?.Cue("negated");if(Boss(replies[currentLink].id))sound?.Cue("scratch");}
                else if(outcome is "lost" or "blocked")sound?.Cue("lost");
            }
            return true;
        }
    }
}
