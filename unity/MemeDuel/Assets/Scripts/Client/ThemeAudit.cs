using System;
using System.Collections;
using System.IO;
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
            Mark("Xem trước · Quà theo tập");
            yield return Press(Sets.sets[2].title);
            yield return Press("Linh thú");
            yield return Observe("chapter",84);
            Verify(pieceOrder.requires==1&&!pieceOrder.CanUse(initial)&&!wholeOrder.CanUse(initial),"chapter before payment");
            Verify(wholeOrder.episodes.SetEquals(new[]{1,2})&&pieceOrder.episodes.SetEquals(new[]{1})&&
                wholeOrder.Cost==Sets.sets[2].price.Sum()&&pieceOrder.Cost==0,"separate terms for outfit and pet");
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
            Verify(pendingOutfit?.Cost==total-cost&&!(HasToast&&localNotice),"price of remaining six clears previous success");
            yield return Observe("discount",76);
            yield return Press("Xác nhận mở");
            yield return Observe("full",76);
            Verify(bank.Read().balance==initial-total&&bank.Read().goods.Count==7&&CurrentLook().All(i=>i==1),"all seven applied");
            Verify(ReadLooks(profile.deckLooks).For(LookKey(dressingFor)).SequenceEqual(CurrentLook())&&wholeOrder.Cost==0,"no repeat charge");
            Mark("Phối riêng mộ và khu loại");
            yield return Press(Sets.sets[0].title);
            Verify(!(HasToast&&localNotice)&&themePick==0&&chooseWhole,"next theme drops the previous receipt");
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
                yield return Press("Bộ chủ đề");
                Verify(page==Place.Themes&&themePick==chosen[0]&&worn.SequenceEqual(chosen),"reopen the chosen outfit");
                Back();yield return Drawn;
                Verify(page==Place.Home,"exit reopened outfit");
                SetLook(profile,new int[7]);WearDeckLook(dressingFor,profile);Apply();
                Verify(chosen.SequenceEqual(CurrentLook()),"reload deck-specific outfit");
                profile.gate=0;Verify(CurrentLook()[5]==profile.ring,"old paired grave profile");
                WearDeckLook(dressingFor,profile);Apply();
                ThemeWindows();
                string warning=Journal.Warning;
                if(warning!=null){
                    Tell(warning,5);
                    PickOutfit(0,(int)ThemePart.Pet);
                    Verify(HasToast&&!localNotice&&toast==warning,"keep a recovery warning on selection");
                }
                yield return ThemeDeckPets();
            }
            OpenProbe("hit-heavy");
            playingReplay=false;
            yield return Drawn;
            for(int i=0;i<280&&stage.Cutting;i++)yield return Drawn;
            Verify(Stone&&!stage.Cutting&&stage.BanishStyle(0)==0&&stage.RingStyle(0)==1,"different rims in the actual scene");
            yield return Observe("board",98);
            Debug.Log("Themes PASS • "+clicks+" controls • "+total+" spent • "+bank.Read().goods.Count+" unique pieces");
        }

        // Use the seven real receipts from ThemeTour in a separate QA profile.
        // Switching decks must preview their outfits before starting a match.
        IEnumerator ThemeDeckPets()
        {
            Verify(isAudit&&!recording&&page==Place.Home&&Journal.Root==Path.Combine(audit,"profile"),"deck preview sandbox");
            var original=profile;var last=committed;string root=Journal.Root;
            var state=(pickHome,pickAway,curatedMatch,settingsAway,deckPage,wardrobeFromSetup,filmingMatch,profileDirty,dressingFor);
            var book=CardAlbum.Read();
            var a=db.curated[0].deck;var b=db.curated[1].deck;var third=db.curated[2].deck;
            string ButtonFor(int pet)=>"Linh thú  /  "+DuelStage.Names[pet];
            bool Shown(string label)=>controls.Exists(c=>c.label==label);
            try{
                Journal.Root=Path.Combine(root,"theme-pets");
                Verify(!Directory.Exists(Journal.Root),"fresh deck preview fixture");
                Journal.Store(AlbumBank.FileKey,book);
                var plain=new int[ThemeSets.Keys.Length];
                var city=Enumerable.Repeat(1,plain.Length).ToArray();
                var looks=new DeckLooks();
                looks.Save(LookKey(a),plain);looks.Save(LookKey(b),city);
                profile=new Profile{preferVerified=true,verifiedHome=a.id,verifiedAway=b.id,deckLooks=JsonUtility.ToJson(looks)};
                committed=Copy(profile);profileDirty=filmingMatch=false;
                Journal.Store("player",profile);
                var player=Journal.PathOf("player");var wallet=Journal.PathOf(AlbumBank.FileKey);
                string saved=File.ReadAllText(player),receipts=File.ReadAllText(wallet),live=JsonUtility.ToJson(profile);

                pickHome=0;pickAway=1;Apply();GoSetup(true);yield return Drawn;
                Verify(Shown(ButtonFor(0)),"A starts with its own pet");
                yield return Press("Chọn "+b.name);
                Verify(Shown(ButtonFor(1))&&profile.familiar==0,"B previews its pet before committing");
                Snap("pet-b-setup");
                yield return Press(ButtonFor(1));
                Apply();yield return Drawn;
                Verify(stage.studioIndex==1&&stage.VisibleStand(1)==1&&WardrobeSkin==1&&
                    Shown(DuelStage.Names[1]+"   • Đang dùng"),"B pet, stand and badge survive a redraw");
                Snap("pet-b-preview");
                yield return Press("Thử "+DuelStage.Names[2]);
                yield return Press("Xem cách mở");
                Verify(page==Place.Themes&&dressingFor==b&&pieceOrder.requires==1&&pendingOutfit==null,"B keeps its chapter lock");
                Back();yield return Drawn;
                Verify(page==Place.Mascots&&stage.studioIndex==2&&WardrobePet==1,"trying a locked pet never equips it");
                Back();yield return Drawn;
                Verify(page==Place.Setup&&stage.stand==0&&Shown(ButtonFor(1)),"preview stand stays in the wardrobe");
                yield return Press("Chọn "+a.name);
                yield return Press(ButtonFor(0));
                Verify(stage.studioIndex==0&&stage.VisibleStand(0)==0&&Shown(DuelStage.Names[0]+"   • Đang dùng"),
                    "back to A with the right badge and stand");
                Snap("pet-a-preview");
                Back();yield return Drawn;
                Verify(saved==File.ReadAllText(player)&&receipts==File.ReadAllText(wallet)&&live==JsonUtility.ToJson(profile),
                    "A to B to A writes neither the profile nor the wallet");

                yield return Press("Chọn "+b.name);
                RememberDecks();yield return Drawn;
                Verify(CurrentLook().SequenceEqual(city),"the match setup wears the exact previewed outfit");
                yield return Press("Chọn "+third.name);
                yield return Press(ButtonFor(1));
                Verify(WardrobePet==1&&stage.VisibleStand(1)==1&&ReadLooks(ReadProfile().deckLooks).For(LookKey(third))==null,
                    "a deck without a record inherits the active pet and stand without pinning");
                Back();yield return Drawn;
                yield return Press("Chọn "+a.name);
                RememberDecks();yield return Drawn;
                yield return Press("Chọn "+b.name);
                yield return Press(ButtonFor(1));
                yield return Press("Thử "+DuelStage.Names[0]);
                yield return Press("CHỌN "+DuelStage.Names[0].ToUpperInvariant());
                var stored=ReadLooks(ReadProfile().deckLooks);
                city[(int)ThemePart.Pet]=0;
                Verify(stored.For(LookKey(a)).SequenceEqual(plain)&&stored.For(LookKey(b)).SequenceEqual(city)&&
                    stored.records.Count==2&&CurrentLook().SequenceEqual(city)&&WardrobePet==0&&stage.VisibleStand(0)==1&&
                    receipts==File.ReadAllText(wallet),"changing B to the pet already worn by A keeps six pieces, all rights and balance");
                Snap("pet-b-changed");
            }finally{
                Journal.Root=root;profile=original;committed=last;
                (pickHome,pickAway,curatedMatch,settingsAway,deckPage,wardrobeFromSetup,filmingMatch,profileDirty,dressingFor)=state;
                setupPreview=default;wardrobeLook=null;wardrobeBook=null;savedMate=profile.familiar;
                Change(Place.Home);RefreshOutfit();Apply();
            }
        }

        // Imitate the other window by replacing its committed snapshot between
        // actions. Use a second QA folder so these receipts never enter the tour.
        void ThemeWindows()
        {
            Verify(isAudit&&!recording&&page==Place.Home&&Journal.Root==Path.Combine(audit,"profile"),"theme window sandbox");
            var original=profile;var last=committed;bool dirty=profileDirty;
            string root=Journal.Root;
            var target=dressingFor;
            try{
                Journal.Root=Path.Combine(root,"theme-windows");
                Verify(!Directory.Exists(Journal.Root),"fresh window sandbox");
                var bank=CardAlbum;
                int budget=Sets.sets[1].price.Sum();
                for(int i=0;bank.Read().balance<budget&&i<12;i++)bank.Win("fixture/windows/"+i);
                var first=db.curated[0].deck;var second=db.curated[1].deck;
                profile=new Profile{preferVerified=true,verifiedHome=first.id};
                committed=Copy(profile);
                Journal.Store("player",profile);
                dressingFor=first;
                RefreshOutfit();
                var field=QuoteOutfit(1,(int)ThemePart.Field);
                Verify(bank.Unlock(field.prices,field.version),"own a field before opening both windows");
                RefreshOutfit();
                var sleeve=QuoteOutfit(1,(int)ThemePart.Sleeve);
                int balance=bank.Read().balance;
                var other=ReadProfile();
                var map=new DeckLooks();
                map.Save(LookKey(first),field.after);
                other.deckLooks=JsonUtility.ToJson(map);
                SetLook(other,field.after);
                Journal.Store("player",other);
                CompleteOutfit(sleeve);
                Verify(bank.Read().balance==balance&&worn.SequenceEqual(field.after)&&ReadProfile().sleeve==0,
                    "concurrent free edit refreshes the quote before charging");
                string path=Journal.PathOf("player");
                var attributes=File.GetAttributes(path);
                try{
                    File.SetAttributes(path,attributes|FileAttributes.ReadOnly);
                    CompleteOutfit(QuoteOutfit(1,(int)ThemePart.Sleeve));
                    Verify(bank.Read().balance==balance&&ReadProfile().sleeve==0,"read-only profile not charged");
                }finally{File.SetAttributes(path,attributes);}
                CompleteOutfit(QuoteOutfit(1,(int)ThemePart.Sleeve));
                Verify(ReadProfile().skin==1&&ReadProfile().sleeve==1&&bank.Read().balance==balance-sleeve.Cost,
                    "retry in the same window keeps both purchases");
                dressingFor=second;RefreshOutfit();
                var keep=QuoteOutfit(1,(int)ThemePart.Sleeve);
                CompleteOutfit(keep);
                Verify(keep.ApplyOnly&&ReadLooks(ReadProfile().deckLooks).For(LookKey(second)).SequenceEqual(keep.after)&&
                    bank.Read().balance==balance-sleeve.Cost,"pin an inherited look to another deck for free");

                // Explicitly choose the same deck as before while another window
                // switched to a different saved outfit. No map edit is involved.
                map.Save(LookKey(second),sleeve.after);
                profile.deckLooks=JsonUtility.ToJson(map);
                SetLook(profile,field.after);
                committed=Copy(profile);
                other=Copy(profile);
                other.verifiedHome=second.id;SetLook(other,sleeve.after);
                Journal.Store("player",other);
                Verify(SaveProfile(first),"save chosen deck");
                var saved=ReadProfile();
                Verify(saved.verifiedHome==first.id&&saved.skin==1&&saved.sleeve==0,"no mixing across two windows");
                dressingFor=second;RefreshOutfit();
                var grave=QuoteOutfit(1,(int)ThemePart.Grave);
                CompleteOutfit(grave);
                var stored=ReadLooks(ReadProfile().deckLooks);
                Verify(stored.For(LookKey(first)).SequenceEqual(field.after)&&
                    stored.For(LookKey(second)).SequenceEqual(new[]{0,1,0,0,1,0,0}),
                    "a single change starts from the selected deck");

                // A different deck in the lobby must change both the visible
                // preview and outgoing IDs without a write to the offline save.
                int keepDeck=roomDeck;
                string offline=JsonUtility.ToJson(profile),disk=File.ReadAllText(path);
                int revision=bank.Read().revision;
                roomDeck=db.PlayIndex(first.id);PreviewRoomOutfit();
                Verify(roomOutfit.Same(new LanDecor(1,0,0,0))&&roomSleeve==0&&roomGate==1,
                    "lobby uses the first deck even with the second outfit worn");
                roomDeck=db.PlayIndex(second.id);PreviewRoomOutfit();
                Verify(roomOutfit.Same(new LanDecor(0,0,0,1))&&roomSleeve==1&&roomGate==1,
                    "the second deck keeps its own grave, sleeve and banished zone");
                roomDeck=db.decks.Length+2;PreviewRoomOutfit();
                Verify(roomOutfit.Same(new LanDecor(profile.skin,profile.familiar,profile.stand,profile.ring))&&
                    roomSleeve==profile.sleeve&&roomGate==profile.gate,"no room preset keeps the active outfit");
                Verify(offline==JsonUtility.ToJson(profile)&&disk==File.ReadAllText(path)&&bank.Read().revision==revision,
                    "LAN preview never writes a profile or spends");
                roomDeck=keepDeck;
                BeginWardrobe();
                Verify(PetHint(2)==ChapterLock(1)&&PetHint(DuelFamiliar.Count-1)=="Chỉ xem thử"&&
                    PetHint(1).Contains(Sets.sets[1].price[(int)ThemePart.Pet].ToString()),"chapter, preview and price hints");

                profile=new Profile{neon=true,skin=2,familiar=DuelFamiliar.Count-1};
                committed=Copy(profile);
                Journal.Store("player",profile);
                RestoreThemeRights();
                RefreshOutfit();
                Verify(!profile.neon&&profile.print==2&&profile.skin==0&&worn[2]==DuelFamiliar.Count-1,
                    "printed choice and legacy pet keep separate IDs");
                CompleteOutfit(QuoteOutfit(0,(int)ThemePart.Pet));
                Verify(ReadProfile().familiar==0&&ReadProfile().print==2,"return to the default cat");

                // Window A reads a fallback. B repairs the file and changes the
                // music. A must merge an effects edit without reverting B.
                Journal.Store("player",profile);
                File.WriteAllText(path,"{bad");
                profile=ReadProfile();committed=Copy(profile);
                Verify(Journal.NeedsRecovery("player"),"window A sees a backup");
                other=Copy(profile);other.music=.53f;other.deckLooks=JsonUtility.ToJson(map);
                File.WriteAllText(path,JsonUtility.ToJson(other));
                profile.effects=.22f;
                Verify(SaveProfile()&&!Journal.NeedsRecovery("player")&&Mathf.Approximately(ReadProfile().music,.53f)&&
                    Mathf.Approximately(ReadProfile().effects,.22f)&&ReadProfile().deckLooks==other.deckLooks,
                    "window B repaired the primary and keeps its changes");
                string albumPath=Journal.PathOf(AlbumBank.FileKey);
                var healed=File.ReadAllText(albumPath);
                File.WriteAllText(albumPath,"{bad");
                bank.Read();
                Verify(Journal.NeedsRecovery(AlbumBank.FileKey),"ledger fallback visible");
                File.WriteAllText(albumPath,healed);
                bank.Read();
                Verify(!Journal.NeedsRecovery(AlbumBank.FileKey),"repaired ledger accepts later outfit changes");

                // The last receipt is absent from a recovered ledger. Don't
                // overwrite the saved outfit or charge for the same item again.
                var backup=bank.Read();
                backup.goods.Remove(Sets.sets[1].Good((int)ThemePart.Sleeve));
                Journal.Store(AlbumBank.FileKey,backup);
                Journal.Protect(AlbumBank.FileKey);
                SetLook(profile,sleeve.after);committed=Copy(profile);
                Journal.Store("player",profile);
                RestoreThemeRights();RefreshOutfit();
                CompleteOutfit(QuoteOutfit(1,(int)ThemePart.Sleeve));
                Verify(profile.sleeve==0&&SaveProfile()&&ReadProfile().sleeve==1&&bank.Read().balance==backup.balance,
                    "temporary fallback never erases the saved choice or spends again");
                // The fifth field used to be restored separately by the table
                // selector. A volume change must not commit the temporary skin.
                profile=new Profile{skin=StoneArt.Meme};
                committed=Copy(profile);
                Journal.Store("player",profile);
                RestoreTableReview();RestoreThemeRights();
                profile.effects=.32f;
                Verify(profile.skin==0&&SaveProfile()&&ReadProfile().skin==StoneArt.Meme&&
                    Mathf.Approximately(ReadProfile().effects,.32f),"recovery keeps the purchased field on disk");
            }finally{
                Journal.Root=root;
                profile=original;committed=last;profileDirty=dirty;dressingFor=target;
                savedMate=profile.familiar;
                RefreshOutfit();Apply();
            }
        }
    }
}
