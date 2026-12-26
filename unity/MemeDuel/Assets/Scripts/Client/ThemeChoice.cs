using System;
using System.Collections.Generic;
using System.IO;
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
        int quoteProgress;
        AlbumLedger quoteBook;
        // IMGUI re-enters for layout, input and paint. Build both quotes only
        // when the selection or the saved state actually changes.
        void PriceOutfit()
        {
            if(quoteLook==worn&&quoteBook==themeLedger&&quoteProgress==profile.completed&&
                wholeOrder?.style==themePick&&pieceOrder?.part==themePiece)return;
            wholeOrder=Sets.Quote(themePick,ThemeSets.All,themeLedger,profile.completed,worn);
            pieceOrder=Sets.Quote(themePick,themePiece,themeLedger,profile.completed,worn);
            quoteProgress=profile.completed;quoteBook=themeLedger;quoteLook=worn;
        }
        AlbumLedger themeLedger;
        Place previousRoom;
        Deck dressingFor;
        int[] worn;
        bool chooseWhole;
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

        DeckLooks ReadLooks()
        {
            if(string.IsNullOrEmpty(profile.deckLooks))return new DeckLooks();
            var map=JsonUtility.FromJson<DeckLooks>(profile.deckLooks);
            if(map==null||!map.Valid(Sets.sets.Length))throw new InvalidDataException("Bộ chủ đề đã lưu chưa hợp lệ.");
            return map;
        }
        int[] CurrentLook()
        {
            int Style(int i)=>i>=0&&i<Sets.sets.Length?i:0;
            return new[]{profile.neon?0:Style(profile.skin),Style(profile.sleeve),Style(profile.familiar),Style(profile.stand),
                Style(profile.ring),Style(profile.gate==0?profile.ring:profile.gate-1),Style(profile.homeArt)};
        }
        void SetLook(int[] parts,int part=ThemeSets.All)
        {
            bool Use(ThemePart p)=>part==ThemeSets.All||part==(int)p;
            if(Use(ThemePart.Field))ChooseField(parts[0],false);
            if(Use(ThemePart.Sleeve))profile.sleeve=parts[1];
            if(Use(ThemePart.Pet))profile.familiar=parts[2];
            if(Use(ThemePart.Stand))profile.stand=parts[3];
            // Preserve the previous banished finish when splitting a legacy pair.
            if(Use(ThemePart.Grave))profile.ring=parts[4];
            if(Use(ThemePart.Banish)||Use(ThemePart.Grave))profile.gate=1+parts[5];
            if(Use(ThemePart.Home))profile.homeArt=parts[6];
        }
        void WearDeckLook(Deck deck)
        {
            if(string.IsNullOrEmpty(profile.deckLooks)||DuelStage.AllDecor)return;
            try{
                var parts=ReadLooks().For(LookKey(deck));
                if(parts==null)return;
                var balance=CardAlbum.Read();
                for(int j=0;j<parts.Length;j++)if(!Sets.Has(parts[j],j,balance,profile.completed))parts[j]=0;
                SetLook(parts);Apply();
            }catch(Exception e){Debug.LogWarning(e.Message);Tell("Không đọc được bộ chủ đề. Giữ lựa chọn hiện tại.");}
        }

        void OpenThemes(int focus=-1)
        {
            try{
                var set=Sets;
                themeLedger=CardAlbum.Read();
                previousRoom=page;
                savedMate=stage.studioIndex;
                dressingFor=LookDeck(previousRoom==Place.Setup||previousRoom==Place.Mascots&&wardrobeFromSetup);
                worn=CurrentLook();
                int linked=Array.FindIndex(set.sets,s=>s.deck==dressingFor.id);
                themePick=focus>=0?focus:linked>=0?linked:worn[0];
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
                if(style>=Sets.sets.Length){Tell("Chỉ xem thử");return;}
                if(!Sets.Has(style,(int)ThemePart.Pet,CardAlbum.Read(),profile.completed)){
                    OpenThemes(style);return;
                }
                dressingFor=LookDeck(wardrobeFromSetup);
                worn=CurrentLook();themeLedger=CardAlbum.Read();
                CompleteOutfit(Sets.Quote(style,(int)ThemePart.Pet,themeLedger,profile.completed,worn));
                if(profile.familiar==style)CueMate(style,"win");
            }catch(Exception e){Debug.LogWarning(e.Message);Tell("Không đọc được bộ chủ đề. Giữ lựa chọn hiện tại.");}
        }
        void PrepareOutfit(int part)
        {
            if(pendingOutfit!=null||chooseWhole&&part!=ThemeSets.All)return;
            var order=Sets.Quote(themePick,part,themeLedger,profile.completed,worn);
            if(!order.CanUse(themeLedger.balance))return;
            if(order.Cost==0)CompleteOutfit(order);
            else pendingOutfit=order;
        }

        void CompleteOutfit(ThemeOrder order)
        {
            pendingOutfit=null;
            if(!order.CanUse(themeLedger.balance))return;
            try{
                // Validate everything that goes to the profile before spending.
                var map=ReadLooks();
                map.Save(LookKey(dressingFor),order.after);
                string draft=JsonUtility.ToJson(map);
                if(!map.Valid(Sets.sets.Length))throw new InvalidDataException("Không thể ghi bộ chủ đề.");
                if(order.Cost>0)CardAlbum.Unlock(order.prices,order.revision);
                themeLedger=CardAlbum.Read();
                for(int j=0;j<order.after.Length;j++){
                    if((order.part==ThemeSets.All||order.part==j)&&!Sets.Has(order.after[j],j,themeLedger,profile.completed))
                        throw new InvalidOperationException("Chưa mở món này.");
                }
                var prior=Copy(profile);
                bool dirty=profileDirty;
                SetLook(order.after,order.part);
                profile.deckLooks=draft;
                if(!SaveProfile()){
                    // Paid items are already in the journal. A retry must be free.
                    profile=prior;profileDirty=dirty;
                    if(order.Cost>0)Tell("Đã mở món. Chưa lưu được cách phối.",5);
                    return;
                }
                worn=CurrentLook();savedMate=profile.familiar;
                Apply();
                Tell(order.part==ThemeSets.All?"Đã dùng trọn bộ.":"Đã đổi một món.");
            }catch(Exception e){
                Debug.LogWarning(e.Message);
                try{themeLedger=CardAlbum.Read();}catch(Exception){/* Keep the prior display, never a fabricated balance. */}
                Tell("Sổ vừa đổi hoặc chưa lưu được. Hãy kiểm tra lại.",5);
            }
        }
        void ThemeKeys()
        {
            bool Key(KeyCode k)=>Input.GetKeyDown(k);
            bool enter=Key(KeyCode.Return)||Key(KeyCode.KeypadEnter);
            if(pendingOutfit!=null){
                if(enter){FeedbackTap();CompleteOutfit(pendingOutfit);}
                return;
            }
            if(enter){FeedbackTap();PrepareOutfit(chooseWhole?ThemeSets.All:themePiece);return;}
            bool back=Key(KeyCode.LeftArrow),forward=Key(KeyCode.RightArrow);
            bool up=Key(KeyCode.UpArrow),down=Key(KeyCode.DownArrow);
            if(back||forward){
                int count=Sets.sets.Length;
                themePick=(themePick+(back?count-1:1))%count;
                chooseWhole=true;
            }else if(up||down){
                int n=ThemeSets.Keys.Length;
                themePiece=chooseWhole?(up?n-1:0):(themePiece+(up?n-1:1))%n;
                chooseWhole=false;
            }else if(Key(KeyCode.Tab))chooseWhole=!chooseWhole;
            else return;
            FeedbackTap();
        }
    }
}
