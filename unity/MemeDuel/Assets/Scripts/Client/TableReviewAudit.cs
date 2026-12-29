using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // All nine pairs use one immutable replay position, both seats visible.
        // Keep their real board lighting and the normal in-game resolution.
        IEnumerator CandidateTour()
        {
            Verify(isAudit&&!DuelStage.AllDecor&&page==Place.Home&&Newcomer,"use a fresh public-mode profile for the comparison");
            var bank=CardAlbum;
            int revision=bank.Read().revision;
            Verify(profile.skin==0&&profile.familiar==0&&profile.defaultDesk==0&&profile.catForm==0,"free starting set");
            var sample=ProbeMoment("hit-heavy");
            stage.PrintsOnly=true;
            filmingMatch=recording;
            Mark("Linh thú · Ba dáng trên cùng một bệ");
            yield return Observe("home",38);
            yield return Press("Linh thú");
            yield return Observe("roster",35);
            yield return Press("Xem gần");
            for(int i=0;i<StoneArt.DraftCount;i++){
                string key=(i+1).ToString(),tag="M"+key;
                Mark(tag+" · "+new[]{"Tam thể cuộn đuôi","Khăn đỏ giơ chân","Mèo vàng nằm dài"}[i]);
                yield return Press(key);
                Verify(page==Place.Mascots&&stage.CloseMate&&stage.studioIndex==0&&DuelFamiliar.CatOption==i&&ReadProfile().catForm==i,
                    "same cat ID, new pose "+tag);
                yield return Frames(28);
                yield return Observe(tag,44);
                Verify(!stage.OnSampleStand(0,new Vector2(800,403)), "pet inside the close-up target "+tag);
                yield return Press("Thử "+DuelStage.Names[0]);
                yield return Frames(11);
                yield return Observe(tag+"-hello",22);
                if(recording)yield return TurnSample(-32,42,29);else stage.AimMate(-32,42);
                yield return Observe(tag+"-side",21);
                if(recording)yield return TurnSample(32,14.3f,29);else stage.AimMate(0,14.3f);
            }
            yield return Press("Về danh sách");
            yield return Press("1");
            // Exercise the controls before relying on the same selection path in a match.
            for(int n=1;n<=3;n++){
                int option=n%3;
                yield return Press(boardTags[option]);
                Verify(ReadProfile().defaultDesk==option&&StoneArt.BoardOption==option,"the default desk is remembered");
                yield return Frames(recording?14:1);
            }
            yield return Observe("pick",29);
            if(!recording){
                // Change the desired key while prior pictures are in the queue.
                for(int i=0;i<3;i++)ReviewChoice(i,0);
                Verify(StoneArt.Name(0)==StoneArt.BoardName(2),"most recent surface wins");
                ReviewChoice(0,0);
            }
            int pairs=0,position=-1;
            for(int desk=0;desk<3;desk++){
                var tag=boardTags[desk];
                Mark(tag+" · "+StoneArt.BoardName(desk));
                for(int cat=0;cat<3;cat++){
                    ReviewChoice(desk,cat);
                    OpenProbe(sample);
                    playingReplay=false;
                    yield return Drawn;
                    for(int j=0;j<600&&stage.Cutting;j++)yield return Drawn;
                    if(position<0)position=Board.rev;
                    string pair=tag+"-M"+(cat+1);
                    Verify(Stone&&!stage.Cutting&&Board.rev==position&&stage.FieldSkin(0)==0&&stage.FieldSkin(1)==0&&
                        stage.ShowsDefault(desk)&&DuelFamiliar.CatOption==cat, "correct halves, shape and game state "+pair);
                    yield return Frames(18);
                    Verify(stage.Badge(0)&&stage.Badge(1)&&stage.pets[0].Model==0,"badge and seat "+pair);
                    yield return Observe(pair,recording?(cat==0?56:35):0);
                    pairs++;
                }
            }
            Verify(pairs==9&&stage.BakedCount>=2,"nine actual pairs with baked geometry");
            Verify(bank.Read().revision==revision&&profile.skin==0&&profile.familiar==0,"samples change no inventory or equipped IDs");
            probeName=null;
            filmingMatch=false;
            Debug.Log("Candidates PASS • "+pairs+" pairs • revision "+position+" • baked "+stage.BakedCount);
        }
    }
}
