using System;
using System.IO;
using System.Linq;
using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        ThemeSets themes;
        int themePick,themePiece;
        ThemeOrder pendingOutfit,wholeOrder,pieceOrder;
        int[] quoteLook;
        int quoteProgress,themeProgress;
        AlbumLedger quoteBook;
        // IMGUI re-enters for layout, input and paint. Build both quotes only
        // when the selection or the saved state actually changes.
        void PriceOutfit()
        {
            if(quoteLook==worn&&quoteBook==themeLedger&&quoteProgress==themeProgress&&
                wholeOrder?.style==themePick&&pieceOrder?.part==themePiece)return;
            wholeOrder=QuoteOutfit(themePick,ThemeSets.All);
            pieceOrder=QuoteOutfit(themePick,themePiece);
            quoteProgress=themeProgress;quoteBook=themeLedger;quoteLook=worn;
        }
        AlbumLedger themeLedger;
        Place previousRoom;
        Deck dressingFor;
        int[] worn;
        bool chooseWhole,inheritedLook;
        int savedMate;

        ThemeSets Sets
        {
            get{
                if(themes!=null)return themes;
                var resource=Resources.Load<TextAsset>("ThemeSets");
                if(!resource)throw new InvalidDataException("Thiếu bảng bộ chủ đề.");
                try{
                    var data=JsonUtility.FromJson<ThemeSets>(resource.text);
                    data.Validate(id=>db.IsCurated(db.PlayIndex(id)),StoneArt.Count,season.episodes.Length);
                    themes=data;
                }finally{Resources.UnloadAsset(resource);}
                return themes;
            }
        }
        Deck LookDeck(bool setup)
        {
            if(setup?curatedMatch:OpenVerified)
                return db.curated[setup?pickHome:ReviewedPick(profile.verifiedHome,0)].deck;
            return profile.custom??db.decks[profile.home];
        }
        string LookKey(Deck d)=>ReferenceEquals(profile.custom,d)?"private":"set/"+d.id;

        DeckLooks ReadLooks(string json)
        {
            if(string.IsNullOrEmpty(json))return new DeckLooks();
            var map=JsonUtility.FromJson<DeckLooks>(json);
            if(map==null||!map.Valid(Sets.sets.Length,DuelFamiliar.Count))throw new InvalidDataException("Bộ chủ đề đã lưu chưa hợp lệ.");
            return map;
        }

        int[] CurrentLook()=>new[]{profile.neon?0:profile.skin,profile.sleeve,profile.familiar,profile.stand,
            profile.ring,profile.gate==0?profile.ring:profile.gate-1,profile.homeArt};

        static void SetLook(Profile p,int[] parts)
        {
            if(p.neon)p.print=p.skin;
            p.neon=false;p.skin=parts[0];p.sleeve=parts[1];p.familiar=parts[2];
            p.stand=parts[3];p.ring=parts[4];p.gate=1+parts[5];p.homeArt=parts[6];
        }

        void RestoreThemeRights()
        {
            if(DuelStage.AllDecor)return;
            // The same number used to name a printed field. Keep it in its own
            // slot instead of sending it over LAN as an unearned stone field.
            if(profile.neon)ChooseField(0,false);
            var selected=CurrentLook();
            if(selected.All(i=>i==0))return;
            int[] allowed;
            bool temporary;
            try{
                allowed=Sets.Wearable(selected,CardAlbum.Read(),profile.completed,DuelFamiliar.Count);
                temporary=!Journal.Has(AlbumBank.FileKey)||Journal.NeedsRecovery(AlbumBank.FileKey);
            }catch(Exception e){
                Debug.LogWarning(e.Message);
                Tell("Chưa đọc được sổ. Tạm dùng trang trí mặc định.");
                allowed=new int[ThemeSets.Keys.Length];
                temporary=true;
            }
            if(selected.SequenceEqual(allowed))return;
            bool paired=profile.gate==0&&allowed[4]==allowed[5];
            SetLook(profile,allowed);
            if(paired)profile.gate=0;
            if(temporary){
                // A backup may be one receipt behind. Saving the volume must
                // not overwrite the last legitimate outfit with this fallback.
                SetLook(committed,allowed);
                committed.gate=profile.gate;
            }
        }

        // A preview and a committed choice check the same seven permissions.
        // No record (or a recovering album) leaves the present outfit intact.
        int[] DeckOutfit(Deck deck,Profile saved,AlbumLedger book=null)
        {
            if(DuelStage.AllDecor||string.IsNullOrEmpty(saved.deckLooks))return null;
            var parts=ReadLooks(saved.deckLooks).For(LookKey(deck));
            if(parts==null)return null;
            book??=CardAlbum.Read();
            return Journal.NeedsRecovery(AlbumBank.FileKey)?null:
                Sets.Wearable(parts,book,saved.completed,DuelFamiliar.Count);
        }

        // Re-read from the snapshot being committed, never from the preview.
        bool WearDeckLook(Deck deck,Profile saved)
        {
            try{
                var picked=DeckOutfit(deck,saved);
                if(picked==null)return false;
                SetLook(saved,picked);
                SetLook(profile,picked);
                return true;
            }catch(Exception e){Debug.LogWarning(e.Message);Tell("Không đọc được bộ chủ đề. Giữ lựa chọn hiện tại.");return false;}
        }

        DeckLooks LoadOutfit(Profile saved)
        {
            var map=ReadLooks(saved.deckLooks);
            var basis=map.For(LookKey(dressingFor));
            inheritedLook=basis==null&&map.records.Count>0;
            themeLedger=CardAlbum.Read();
            themeProgress=saved.completed;
            worn=Sets.Wearable(basis??CurrentLook(),themeLedger,themeProgress,DuelFamiliar.Count);
            return map;
        }
        DeckLooks RefreshOutfit()
        {
            using(Journal.Lock("player"))return LoadOutfit(ProfileForDisk(strict:true));
        }
        ThemeOrder QuoteOutfit(int style,int part)
        {
            var order=Sets.Quote(style,part,themeLedger,themeProgress,worn);
            // Save the inherited look for this deck, or restore its own look
            // when a different deck is still visible in this window.
            order.ApplyOnly=order.changes==0&&(inheritedLook||!worn.SequenceEqual(CurrentLook()));
            return order;
        }

        void OpenThemes(int focus=-1)
        {
            try{
                var set=Sets;
                previousRoom=page;
                savedMate=stage.studioIndex;
                dressingFor=LookDeck(previousRoom==Place.Setup||previousRoom==Place.Mascots&&wardrobeFromSetup);
                bool hasOutfit=RefreshOutfit().For(LookKey(dressingFor))!=null;
                int linked=Array.FindIndex(set.sets,s=>s.deck==dressingFor.id);
                // A suggestion is only a starting point. Several themes can
                // share a deck, and the player can mix pieces across them.
                themePick=focus>=0?focus:hasOutfit||linked<0?worn[0]:linked;
                themePiece=focus>=0?(int)ThemePart.Pet:0;
                chooseWhole=focus<0;
                pendingOutfit=null;
                Change(Place.Themes);
            }catch(Exception e){Debug.LogWarning(e.Message);Tell("Không đọc được bộ chủ đề. Giữ lựa chọn hiện tại.");}
        }
        void LeaveThemes()
        {
            if(pendingOutfit!=null){pendingOutfit=null;return;}
            if(previousRoom==Place.Mascots){
                Change(Place.Mascots);stage.studioIndex=savedMate;
            }else if(previousRoom==Place.Setup)GoSetup(curatedMatch);
            else Home();
        }
        void ChooseThemePet(int style)
        {
            try{
                if((uint)style>=Sets.sets.Length){Tell("Chỉ xem thử");return;}
                dressingFor=LookDeck(wardrobeFromSetup);
                RefreshOutfit();
                if(!Sets.Has(style,(int)ThemePart.Pet,themeLedger,themeProgress)){
                    OpenThemes(style);return;
                }
                CompleteOutfit(QuoteOutfit(style,(int)ThemePart.Pet));
            }catch(Exception e){Debug.LogWarning(e.Message);Tell("Không đọc được bộ chủ đề. Giữ lựa chọn hiện tại.");}
        }
        void PrepareOutfit(int part)
        {
            if(pendingOutfit!=null||chooseWhole&&part!=ThemeSets.All||ViewingOnly())return;
            var order=QuoteOutfit(themePick,part);
            if(!order.CanUse(themeLedger.balance))return;
            if(order.Cost==0)CompleteOutfit(order);
            else{
                if(localNotice)toastEnd=0;
                pendingOutfit=order;
            }
        }

        void CompleteOutfit(ThemeOrder order)
        {
            pendingOutfit=null;
            if(ViewingOnly()||!order.CanUse(themeLedger.balance))return;
            bool paid=false;
            try{
                // Always acquire player before collection. A change to the
                // same deck cancels this confirmation before any money moves.
                using(Journal.Lock("player")){
                    var before=worn;
                    var saved=ProfileForDisk(strict:true);
                    var map=LoadOutfit(saved);
                    if(Journal.NeedsRecovery("player")||Journal.NeedsRecovery(AlbumBank.FileKey)){
                        Tell("Đang dùng bản dự phòng. Chưa đổi trang trí hay trừ Cá khô.",5);
                        return;
                    }
                    string path=Journal.PathOf("player");
                    if(File.Exists(path)&&(File.GetAttributes(path)&FileAttributes.ReadOnly)!=0){
                        Tell("Hồ sơ chỉ đọc. Chưa đổi trang trí hay trừ Cá khô.",5);
                        return;
                    }
                    var fresh=QuoteOutfit(order.style,order.part);
                    if(order.version!=fresh.version||order.Cost!=fresh.Cost||!before.SequenceEqual(worn)||
                       !fresh.CanUse(themeLedger.balance)){
                        Tell("Bộ chủ đề hoặc sổ vừa đổi. Hãy xem lại trước khi chọn.",5);
                        return;
                    }
                    map.Save(LookKey(dressingFor),fresh.after);
                    if(!map.Valid(Sets.sets.Length,DuelFamiliar.Count))throw new InvalidDataException("Không thể ghi bộ chủ đề.");
                    saved.deckLooks=JsonUtility.ToJson(map);
                    SetLook(saved,fresh.after);
                    if(fresh.Cost>0){
                        paid=CardAlbum.Unlock(fresh.prices,fresh.version);
                        themeLedger=CardAlbum.Read();
                        if(!paid||!fresh.after.SequenceEqual(Sets.Wearable(fresh.after,themeLedger,themeProgress,DuelFamiliar.Count)))
                            throw new InvalidOperationException("Chưa mở món này.");
                    }
                    Journal.Store("player",saved);
                    profile.deckLooks=saved.deckLooks;
                    SetLook(profile,fresh.after);
                    ProfileSaved();
                }
                inheritedLook=false;worn=CurrentLook();savedMate=profile.familiar;
                if(page==Place.Mascots){wardrobeLook=worn;wardrobeBook=themeLedger;}
                Apply();
                if(page==Place.Mascots)CueMate(profile.familiar,"win");
                Tell(order.part==ThemeSets.All?"Đã dùng trọn bộ.":"Đã đổi một món.",local:true);
            }catch(Exception e){
                Debug.LogWarning(e.Message);
                try{RefreshOutfit();}catch(Exception){/* Keep the prior display, never a fabricated balance. */}
                Tell(paid?"Đã mở món. Chưa lưu được cách phối.":"Sổ vừa đổi hoặc chưa lưu được. Hãy kiểm tra lại.",5);
            }
        }
        // A receipt describes the previous selection. Keep recovery warnings
        // visible even when the player is already looking at a different piece.
        void PickOutfit(int style,int part=ThemeSets.All)
        {
            if(localNotice)toastEnd=0;
            themePick=style;
            chooseWhole=part==ThemeSets.All;
            if(!chooseWhole)themePiece=part;
        }
        void ThemeKeys()
        {
            bool Key(KeyCode k)=>Input.GetKeyDown(k);
            bool enter=Key(KeyCode.Return)||Key(KeyCode.KeypadEnter);
            if(pendingOutfit!=null){
                if(enter&&shownOutfit==pendingOutfit){FeedbackTap();CompleteOutfit(pendingOutfit);}
                return;
            }
            if(enter){FeedbackTap();PrepareOutfit(chooseWhole?ThemeSets.All:themePiece);return;}
            bool back=Key(KeyCode.LeftArrow),forward=Key(KeyCode.RightArrow);
            bool up=Key(KeyCode.UpArrow),down=Key(KeyCode.DownArrow);
            if(back||forward){
                int count=Sets.sets.Length;
                PickOutfit((themePick+(back?count-1:1))%count);
            }else if(up||down){
                int n=ThemeSets.Keys.Length;
                PickOutfit(themePick,chooseWhole?(up?n-1:0):(themePiece+(up?n-1:1))%n);
            }else if(Key(KeyCode.Tab))PickOutfit(themePick,chooseWhole?themePiece:ThemeSets.All);
            else return;
            FeedbackTap();
        }
    }
}
