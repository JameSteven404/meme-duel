using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Fire through the projected input layer, including all HUD exclusions.
        IEnumerator TapSeatTest(int seat,bool stand,int pause=6)
        {
            int key=DuelStage.SeatKey(seat,stand);
            var p=stand?stage.PodiumPoint(seat,seat==0?.89f:-.89f,-.42f):stage.DefendedUI(seat);
            int hit=stage.SceneryAt(p,out _);
            if(hit!=key&&stand){
                for(int k=0;k<16&&hit!=key;k++){
                    float angle=(k-8)*Mathf.PI/8;
                    p=stage.PodiumPoint(seat,Mathf.Sin(angle),-Mathf.Cos(angle));
                    hit=stage.SceneryAt(p,out _);
                }
            }
            p=BesideSeal(p,key);hit=stage.SceneryAt(p,out _);
            Debug.Log("Companion "+page+" "+key+" • "+p+" hit "+hit);
            Verify(hit==key,"companion projection "+seat+" / "+stand);
            int clicksBefore=seatClicks,propBefore=lastProp,commands=lanCommands;
            var before=Board;
            int rev=before?.rev??-1;
            string label=stand?DuelStage.StandName(stage.PodiumStyle(seat)):DuelStage.Names[stage.pets[seat].Model];
            if(recording)yield return Follow(p,label,10,4);
            else yield return HitPoint(p,label);
            yield return Frames(pause);
            Verify(seatClicks==clicksBefore+1&&lastSeatKey==key&&propBefore==lastProp,"seat touch isolated "+key);
            Verify(before==Board&&rev==(Board?.rev??-1)&&lanCommands==commands,"cosmetic only "+key);
        }
        void ConfirmSeat(int side,int style,int id)
        {
            // The rival's stand follows their field. One's own is a separate choice.
            if(Stone)style=StoneArt.Shown(style);
            Verify(stage.PodiumStyle(side)==(side==0?StoneArt.Shown(profile.stand):Stone?style:DuelStage.DockOf(style))&&stage.FieldSkin(side)==style&&stage.pets[side].Model==id,
                "stand and field "+side+" / "+style+" / "+id);
        }
        IEnumerator CompanionTest()
        {
            profile.neon=true;profile.skin=profile.familiar=0;profile.reduced=false;Apply();
            yield return Press("Linh thú");yield return Frames(14);
            Snap("mates-original");
            for(int group=0;group<2;group++){
                if(group==1){
                    yield return Press("Bộ sân");yield return Frames(19);Snap("mates-packs");
                }
                for(int slot=0;slot<4;slot++){
                    int id=group*4+slot;
                    yield return Press("Thử "+DuelStage.Names[id]);
                    Verify(stage.studioIndex==id&&profile.familiar==0&&profile.skin==0,"try without saving "+id);
                    yield return Press("Xem gần");
                    yield return Frames(12);Snap("front-"+id);
                    mateAngles=new Vector2(0,stage.MateElevation);mateStart=new Vector2(494,486);
                    mateDragged=false;DragMate(mateStart+new Vector2(4,4));
                    Verify(!mateDragged&&stage.spin==0,"stable below threshold");
                    DragMate(mateStart+new Vector2(392,-4));
                    Verify(mateDragged&&Mathf.Abs(stage.spin-180)<1,"drag to rear");
                    yield return Frames(5);Snap("back-"+id);
                    stage.AimMate(0,14.3f);
                    yield return Press("Góc trên sân");yield return Frames(3);
                    Snap("high-"+id);
                    if(group==1){
                        yield return Press("Bệ của bạn");
                        Verify(stage.FieldStand&&stage.VisibleStand(id)==profile.stand,"use current stand "+id);
                        yield return Press("Thử bệ");yield return Frames(9);
                        if(slot==2)Snap("close-mixed");
                        yield return Press("Theo bộ");
                        Verify(!stage.FieldStand&&stage.VisibleStand(id)==DuelStage.DockOf(slot),"use pack stand "+id);
                    }
                    // Every table and every own stand, with the companion still on show.
                    for(int k=1;k<=StoneArt.Count;k++){
                        int style=k%StoneArt.Count;
                        yield return Press(StoneArt.Name(style));
                        Verify(stage.studioIndex==id&&stage.CloseMate&&Stone&&profile.skin==style&&!profile.neon&&profile.familiar==0,"close mix "+id+" / "+style);
                        profile.stand=style;Apply();yield return Drawn;
                        Verify(stage.VisibleStand(id)==(group==1&&!stage.FieldStand?DuelStage.DockOf(slot):style),"close stand "+id+" / "+style);
                    }
                    yield return Press("Về danh sách");
                    Verify(!stage.CloseMate,"back to lineup");
                }
            }
            for(int i=0;i<DuelStage.FieldCount;i++){
                int id=DuelStage.PackPet(i);
                yield return Press("Thử "+DuelStage.Names[id]);
                yield return Press("Dùng trọn bộ");
                var saved=ReadProfile();
                Verify(saved.familiar==id&&saved.skin==i&&saved.stand==DuelStage.DockOf(i)&&saved.neon&&profile.familiar==id&&profile.skin==i,"persist pack "+i);
                toastEnd=0;
                yield return Press("Xem thử sân");
                yield return Frames(5);Snap("pack-"+i);
                ConfirmSeat(0,i,id);int other=(i+1)%DuelStage.FieldCount;ConfirmSeat(1,other,DuelStage.PackPet(other));
                for(int seat=0;seat<2;seat++){
                    yield return TapSeatTest(seat,false);
                    yield return TapSeatTest(seat,true);
                    Verify(stage.PodiumLight(seat)>0,"stand lights up");
                }
                yield return Frames(3);Snap("lit-"+i);
                yield return Press("Quay lại");
            }
            yield return Press("Thử Mực");yield return Press("CHỌN MỰC");
            Verify(ReadProfile().familiar==6&&ReadProfile().skin==3,"pet-only selection");
            toastEnd=0;yield return Frames(8);Snap("chosen");
            yield return Press("Xem thử sân");yield return Frames(3);Snap("mix");
            ConfirmSeat(0,3,6);
            for(int id=0;id<DuelFamiliar.Count;id++){
                for(int style=0;style<DuelStage.FieldCount;style++){
                    int far=(style+id+1)%DuelStage.FieldCount;
                    stage.Dress(style,id,7-id,false,far);yield return Drawn;
                    ConfirmSeat(0,style,id);ConfirmSeat(1,far,7-id);
                }
            }
            ApplyTrial(0);yield return Frames(3);
            stage.Dress(nearStyle,6,7,true,farStyle);
            var angle=stage.PodiumAngle(0);
            yield return TapSeatTest(0,true);
            Verify(stage.PodiumAngle(0)==angle&&stage.PodiumLight(0)>0,"light only in reduced mode");
            yield return Press("Quay lại");
            yield return Press("Ban đầu");yield return Press("M3");
            Verify(DuelFamiliar.CatOption==2&&ReadProfile().catForm==2,"local cat shape");
            yield return Press("M1");yield return Press("Bộ sân");
            Verify(DuelFamiliar.CatOption==0&&stage.studioIndex==6,"switch cat colour after returning to first shape");
            yield return Press("Sa thạch");yield return Press("Sân in");
            Verify(!Stone&&profile.neon&&profile.skin==3&&stage.studioIndex==6&&!stage.CloseMate,"the stands change with the kind of field");
            yield return Press("Xem gần");Back();yield return Drawn;
            Verify(page==Place.Mascots&&!stage.CloseMate,"Esc returns to list first");
            Home();Apply();yield return Drawn;
            yield return OpeningHand();yield return SettleTable();yield return Frames(5);
            match.mine=7;match.rival=5;profile.neon=true;profile.skin=3;Apply();yield return Frames(5);
            ConfirmSeat(0,3,7);ConfirmSeat(1,1,5);
            Snap("match");
            yield return TapSeatTest(0,false);
            yield return TapSeatTest(0,true);
            yield return TapSeatTest(1,false);
            yield return TapSeatTest(1,true);
            yield return Press("Góc toàn sân");yield return Frames(3);Snap("overview");
            yield return TapSeatTest(0,false);yield return TapSeatTest(1,true);
            yield return Press("Trở về sân");
            Verify(Board.rev==0&&pendingDrop==null,"match unchanged");
            var copy=JsonUtility.FromJson<MatchFile>(JsonUtility.ToJson(match));
            profile.neon=true;profile.skin=0;profile.familiar=0;
            LoadReplay(copy);yield return Frames(3);
            ConfirmSeat(0,3,7);ConfirmSeat(1,1,5);
            Debug.Log("Companion geometry from build • "+stage.BakedCount+"/"+DuelFamiliar.Count);
            Debug.Log("Companions PASS • 8 models × 4 fields × 2 seats • "+seatClicks+" touches • pack, mix, save, replay");
        }
    }
}
