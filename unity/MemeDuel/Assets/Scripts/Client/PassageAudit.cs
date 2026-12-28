using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // From the menu to the table there may be no frame that shows a bare cut, and no hand that moves behind the cover.
        IEnumerator PassageTest()
        {
            profile.custom=null;profile.reduced=profile.shortEffects=false;profile.difficulty=1;replies=Replies.Never;
            var heard=new List<string>();
            seedForTest=8100;Change(Place.Setup);yield return Drawn;
            yield return Press("VÀO TRẬN");yield return Drawn;
            yield return Press(CoinSides[0]);
            while(!CoinLanded)yield return Drawn;
            // The order opens a moment after the coin has landed.
            while(!OrderOpen)yield return Drawn;
            yield return Press("ĐI TRƯỚC");
            audioBus.Heard=heard.Add;
            for(int k=0;k<600&&passage==null;k++)yield return Drawn;
            Verify(passage!=null&&page==Place.Toss,"the passage starts over the coin");Snap("cover");
            yield return Ride("toss",heard,false);
            Verify(match.first==0&&Board.turn==1,"the chosen player begins");

            // A chapter leaves its own page the same way, and Esc on the way in goes back.
            Home();yield return Drawn;chaptersPick=0;Change(Place.Chapters);yield return Drawn;
            StartGame(0,true);yield return Drawn;
            Verify(passage!=null&&page==Place.Chapters,"the page stays until it is covered");
            Back();yield return new WaitForSecondsRealtime(1);yield return Drawn;
            Verify(passage==null&&page!=Place.Arena,"leaving cancels the match that has not begun");
            Change(Place.Chapters);yield return Drawn;
            heard.Clear();StartGame(0,true);yield return Drawn;
            yield return Ride("skip",heard,true);

            // A saved match and a lesson have no deal, so the table is live as soon as it shows.
            Home();yield return Drawn;
            LoadGame("chapter");yield return Drawn;
            Verify(passage!=null&&page==Place.Home,"a saved match is entered too");
            for(int k=0;k<900&&passage!=null;k++)yield return Drawn;
            Verify(page==Place.Arena&&!dealing,"the saved match goes on");

            // Less motion: nothing flies, one fade.
            Home();profile.reduced=true;yield return Drawn;Change(Place.Chapters);yield return Drawn;
            float from=Time.realtimeSinceStartup;
            StartGame(0,true);
            for(int k=0;k<900&&(passage!=null||page!=Place.Arena);k++){
                Verify(passage==null||!passage.Flies,"reduced motion only fades");yield return Drawn;
            }
            float took=Time.realtimeSinceStartup-from;
            Verify(page==Place.Arena&&!dealing&&took<2.5f,"a short fade "+took);
            // A start that fails leaves no cover behind.
            profile.reduced=false;Home();yield return Drawn;
            Enter(()=>{});
            for(int k=0;k<300&&passage!=null;k++)yield return Drawn;
            Verify(passage==null&&page==Place.Home,"a failed start uncovers the menu");
            audioBus.Heard=null;Home();
        }
        IEnumerator Ride(string name,List<string> heard,bool skip)
        {
            var rest=Vector2.zero;
            float landed=-1,opened=-1;
            bool shot=false;
            int flown=0;
            var frames=new List<int>();
            for(int k=0;k<1500&&passage!=null;k++){
                bool before=page==Place.Arena;
                yield return Drawn;
                frames.Add(Mathf.RoundToInt(Time.unscaledDeltaTime*1000));
                if(passage==null)break;
                flown=passage.shown.Count;
                if(page!=Place.Arena){Verify(!before,"never back to the menu");continue;}
                if(landed<0){
                    landed=Time.realtimeSinceStartup;
                    Verify(passage.Cover>=1,"the table arrives behind the cover "+passage.Cover);
                    if(skip){
                        yield return Press("Bỏ qua   [Space]");
                        Verify(passage==null||passage.Opening,"one press opens the table");
                        if(passage==null)break;
                    }
                }
                if(passage.Opening&&opened<0)opened=Time.realtimeSinceStartup;
                if(!shot&&!passage.Opening&&passage.sinceLanded>.3f){shot=true;Snap(name+"-tunnel");}
                if(passage.Opening&&opened>0&&passage.Open>.35f&&passage.Open<.6f)Snap(name+"-open");
                Verify(dealClock==0&&!canPlay,"nothing moves behind the cover");
            }
            Debug.Log("Audit • passage "+name+" ms "+string.Join(" ",frames.FindAll(ms=>ms>20)));
            float gone=Time.realtimeSinceStartup;
            if(shot)Verify(flown>2,"the player's own cards fly past "+flown);
            Verify(passage==null&&page==Place.Arena&&landed>0,"the table is reached "+name);
            Verify(gone-landed<PassageMost+PassageOpen+.6f,"a bounded wait "+(gone-landed));
            Debug.Log("Passage • "+name+" tunnel "+(opened-landed).ToString("0.00")+" s, all "+(gone-landed).ToString("0.00")+" s after landing");
            rest=stage.ToUI(Vector3.zero);stage.Approach(0);
            Verify((rest-stage.ToUI(Vector3.zero)).sqrMagnitude<.01f,"the camera is at rest");
            Verify(heard.FindAll(c=>c=="passage").Count==1&&heard.FindAll(c=>c=="table").Count==1&&
                heard.IndexOf("passage")<heard.IndexOf("table"),"one way in, one opening "+string.Join(",",heard));
            if(skip){Verify(!dealing,"the deal is skipped with it");yield break;}
            Verify(dealing,"then the hands are dealt");
            for(int k=0;k<60&&!heard.Contains("start");k++)yield return Drawn;
            Verify(heard.IndexOf("table")<heard.IndexOf("start"),"the fanfare belongs to the deal");
            for(int k=0;k<600&&dealing;k++)yield return Drawn;
            Verify(!dealing&&match.clock[0]>FullClock-3,"the clock waited "+match.clock[0]);
        }
    }
}
