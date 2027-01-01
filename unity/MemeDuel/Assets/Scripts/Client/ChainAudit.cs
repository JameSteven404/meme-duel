using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The same chain in every language, read again in the log.
        IEnumerator TranslatedChain(string code)
        {
            PlayClip(Array.FindIndex(reel.clips,k=>k.key=="chain"));
            for(int k=0;k<4000&&playingReplay;k++){stage.CancelScene();wait=0;yield return Drawn;}
            stage.CancelScene();yield return Frames(2);
            yield return Press("Nhật ký");yield return Press("Xem chuỗi");
            Snap("chain-"+code,true);
            ClosePopup();ClosePopup();ExitReview();Home();yield return Frames(2);
        }
        // The long chain of the archive: links come in one by one, then the results from the last link back to the first.
        // The panel only shows the results that the table does not tell itself.
        IEnumerator ChainTest()
        {
            profile.shortEffects=profile.reduced=false;Apply();
            yield return Demonstrate("Xem triệu hồi");
            yield return Demonstrate("Giao tranh và đáp trả");
            yield return Observe("combat",27);
            if(recording)Mark("Chuỗi dài");
            yield return Demonstrate("Chuỗi dài");
            Verify(isReview&&reel.clips[archivePick].key=="chain","the chain clip opens");
            var added=new List<int>();var solved=new List<int>();
            bool sealing=false,paused=false;int longest=0,kept=0;Board awaited=null;
            for(int k=0;k<9000&&(playingReplay||stage.Busy);k++){
                yield return Drawn;
                if(awaited!=null&&Board!=awaited){kept++;Verify(stage.Responding&&(stage.ShowingTurn||stage.CoverOpacity>.5f),"the panel stays up for the next answer");}
                awaited=stage.AwaitsAnswer?Board:null;
                if(!stage.Responding||stage.ShowingTurn||stage.Pointing)continue;
                int link=stage.LinkNow;
                Verify(link>=1&&link<=stage.VisibleLinks,"visible link "+link);
                if(stage.Attaching||stage.Sealing){
                    // A chain that stopped to ask is not closed a second time, so the first link of the next one starts over.
                    if(solved.Count>0||stage.Attaching&&(sealing||link==1&&added.Count>1)){added.Clear();solved.Clear();sealing=false;}
                    for(int j=0;j<stage.VisibleLinks;j++)Verify(stage.OutcomeAt(j)==null,"no early verdict");
                    if(stage.Attaching&&(added.Count==0||added[added.Count-1]!=link)){
                        Verify(!sealing&&link==added.Count+1,"links come in order "+link);
                        added.Add(link);
                        if(!recording)Snap("add-"+link);
                    }
                    sealing|=stage.Sealing;
                }
                if(stage.Resolving&&(solved.Count==0||solved[solved.Count-1]!=link)){
                    int total=Board.resolution.Length;
                    Verify(added.Count==total&&stage.ReplyCount==total,"every link is on the table before the first result "+added.Count+" / "+total);
                    Verify(link<=total&&(solved.Count==0||link<solved[solved.Count-1]),"results from the last link back "+link);
                    for(int j=0;j<link-1;j++)Verify(stage.OutcomeAt(j)==null,"earlier links still wait");
                    solved.Add(link);
                    if(!recording)Snap("resolve-"+link);
                }
                if(stage.Sealing||stage.Resolving)longest=Math.Max(longest,stage.ReplyCount);
                if(!paused&&stage.ReplyCount>=5&&(stage.Sealing||stage.Resolving)){
                    paused=true;
                    yield return Demonstrate("Tạm dừng");
                    float at=stage.LinkProgress;link=stage.LinkNow;
                    yield return Frames(5);
                    Verify(replayFrozen&&stage.LinkProgress==at&&stage.LinkNow==link,"one click pauses the chain");
                    yield return Demonstrate("Phát");
                }
            }
            Verify(longest>=5&&paused,"a long chain played to its end "+longest);
            yield return Frames(3);
            yield return Demonstrate("Nhật ký");
            yield return Demonstrate("Xem chuỗi");
            Verify(overlay==Overlay.Log&&chainFocus>=0,"the finished chain can be read again");
            yield return Observe("log",53);
            ClosePopup();ClosePopup();ExitReview();yield return Drawn;
            Verify(page==Place.Archive&&clipPage==1,"back to combat");
            if(!recording){
                yield return Press("Tập đáp trả");
                Verify(page==Place.Academy&&CurrentStudy.key=="chain","the lesson on chains");
                Home();
            }
            Debug.Log("Chain PASS • "+longest+" links in, sealed, "+solved.Count+" results on the panel, kept up "+kept+" times");
        }
    }
}
