using System;
using System.Collections;
using System.Linq;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Opt-in QA only. The player launcher supplies a fresh, isolated Journal.Root.
        // The two test receipts are set up before the film shows its first balance.
        IEnumerator ThemeTour()
        {
            Verify(isAudit&&page==Place.Home&&!DuelStage.AllDecor&&Newcomer,"theme tour requires a fresh public-mode profile");
            var bank=CardAlbum;
            Verify(bank.Read().revision==0,"fresh ledger");
            int total=Sets.sets[1].price.Sum();
            for(int i=0;bank.Read().balance<total&&i<12;i++)bank.Win("fixture/themes/"+i);
            int initial=bank.Read().balance;
            int cost=Sets.sets[1].price[(int)ThemePart.Sleeve];
            var before=JsonUtility.ToJson(LookDeck(false));
            var start=CurrentLook();
            filmingMatch=true;
            Mark("Sảnh · Hồ sơ thử có sẵn Cá khô");
            yield return Observe("start",54);
            yield return Press("Bộ chủ đề");
            Verify(page==Place.Themes&&pendingOutfit==null,"enter collection from lobby");
            yield return Press(Sets.sets[0].title);
            yield return Observe("free",60);
            Mark("Phím kẹo · Sân nhiều màu đổi bằng Cá khô");
            yield return Press(Sets.sets[StoneArt.Meme].title);
            yield return Press("Sân");
            yield return Observe("candy",60);
            Verify(pieceOrder.Cost==Sets.sets[StoneArt.Meme].price[0]&&pieceOrder.Cost>0&&
                !Sets.Has(StoneArt.Meme,0,bank.Read(),0)&&bank.Read().balance==initial,"colourful field stays locked in preview");
            Mark("Xem trước · Món quà của từng chương");
            yield return Press(Sets.sets[2].title);
            yield return Press("Linh thú");
            yield return Observe("chapter",84);
            Verify(pieceOrder.requires==1&&!pieceOrder.CanUse(initial)&&!wholeOrder.CanUse(initial),"chapter before payment");
            PrepareOutfit((int)ThemePart.Pet);
            Verify(pendingOutfit==null&&initial==bank.Read().balance&&start.SequenceEqual(CurrentLook()),"locked outfit does not spend");
            yield return Press(Sets.sets[3].title);
            yield return Observe("jade",55);
            Mark("Thử một bọc bài · Có thể hủy trước khi mở");
            yield return Press(Sets.sets[1].title);
            yield return Press("Bọc bài");
            yield return Observe("sleeve",57);
            yield return Press("Dùng riêng món");
            Verify(pendingOutfit?.Cost==cost,"show individual price");
            yield return Observe("confirm",65);
            yield return Press("Hủy");
            Verify(pendingOutfit==null&&initial==bank.Read().balance&&start.SequenceEqual(CurrentLook()),"cancel");
            yield return Press("Dùng riêng món");
            yield return Frames(15);
            yield return Press("Xác nhận mở");
            yield return Observe("worn",69);
            Verify(ReadProfile().sleeve==1&&prints.sleeve==1&&ReferenceEquals(prints.Get(-1),prints.Sleeve(1)),"persisted shared card back");
            Verify(bank.Read().balance==initial-cost&&bank.Read().goods.Count==1&&wholeOrder.Cost==total-cost,"deduct only missing pieces");
            Mark("Dùng trọn bộ · Đã trừ món đang có");
            yield return Press("Dùng trọn bộ");
            Verify(pendingOutfit?.Cost==total-cost,"price of remaining six");
            yield return Observe("discount",76);
            yield return Press("Xác nhận mở");
            yield return Observe("full",76);
            Verify(bank.Read().balance==initial-total&&bank.Read().goods.Count==7&&CurrentLook().All(i=>i==1),"all seven applied");
            Verify(ReadLooks().For(LookKey(dressingFor)).SequenceEqual(CurrentLook())&&wholeOrder.Cost==0,"no repeat charge");
            Mark("Phối riêng mộ và khu loại");
            yield return Press(Sets.sets[0].title);
            yield return Press("Khu loại");
            yield return Observe("mix",46);
            yield return Press("Dùng riêng món");
            yield return Observe("mixed",68);
            Verify(profile.gate==1&&profile.ring==1&&ReadProfile().gate==1&&stage.personalGate==0,"grave and banished are independent");
            Verify(JsonUtility.ToJson(dressingFor)==before&&bank.Read().balance==initial-total,"cosmetics never change the deck");
            yield return HitPoint(Control("Trước",0),"Trước");
            Verify(page==Place.Home&&profile.homeArt==1,"new lobby background");
            Mark("Sảnh và sân sau khi phối");
            yield return Observe("lobby",75);
            if(!recording){
                var chosen=CurrentLook();
                SetLook(new int[7]);WearDeckLook(dressingFor);
                Verify(chosen.SequenceEqual(CurrentLook()),"reload deck-specific outfit");
                profile.gate=0;Verify(CurrentLook()[5]==profile.ring,"old paired grave profile");
                WearDeckLook(dressingFor);
            }
            OpenProbe("hit-heavy");
            playingReplay=false;
            yield return Drawn;
            for(int i=0;i<280&&stage.Cutting;i++)yield return Drawn;
            Verify(Stone&&!stage.Cutting&&stage.BanishStyle(0)==0&&stage.RingStyle(0)==1,"different rims in the actual scene");
            yield return Observe("board",98);
            Debug.Log("Themes PASS • "+clicks+" controls • "+total+" spent • "+bank.Read().goods.Count+" unique pieces");
        }
    }
}
