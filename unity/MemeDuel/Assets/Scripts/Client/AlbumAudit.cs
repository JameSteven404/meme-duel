using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class CollectionRoom
    {
        internal string SampleState=>JsonUtility.ToJson(draft)+"|"+JsonUtility.ToJson(saved)+"|"+undo.Count+"|"+dirty+
            "|"+selected+"|"+page+"|"+deckPick+"|"+query+"|"+onExtra+"|"+isEditor+"|"+fromDeck;
        internal uint SampleSeed=>sampleSeed;
        internal bool ShowingSample(int at)
        {
            if(modal!=Window.Sample||sampleAt!=at||sample.Length!=5)return false;
            // The one who starts holds the same five cards, and does not draw.
            var tape=new Tape{version=Tape.Current,first=0,seed=sampleSeed,
                decks=new[]{draft,db.decks[0]},picks=Array.Empty<int>()};
            var dealt=Engine.Review(tape,0).state.sides[0].hand;
            if(dealt.Length!=5)return false;
            for(int i=0;i<5;i++)if(sample[i]!=dealt[i]||db.cards[sample[i]].original.held)return false;
            return true;
        }

        internal int SampleCard=>sample[sampleAt];
        internal bool FullyIllustratedHand=>sample.Length==5&&Array.TrueForAll(sample,id=>!prints.Pending(id)&&prints.Matched(id));
        internal bool ReviewedShelf=>modal==Window.Shelf&&shelf==DeckShelf.Reviewed;
        internal bool MatchesDeck(Deck deck)=>draft.id==deck.id&&Same(draft.main,deck.main)&&Same(draft.extra,deck.extra);

        internal void CheckShelfArt()
        {
            for(int i=0;i<db.PlayCount;i++){
                var deck=db.PlayDeck(i);
                var (cover,pending)=ShelfArt(deck);
                bool Missing(string key)=>prints.Pending(db.Id(key));
                int copies=Array.FindAll(deck.main,Missing).Length+Array.FindAll(deck.extra,Missing).Length;
                if(pending!=copies||cover<0||prints.Pending(cover)&&pending<deck.main.Length+deck.extra.Length||
                    db.IsCurated(i)&&pending!=0)
                    throw new InvalidOperationException("Shelf cover or pending copy count "+deck.id);
            }
        }

        internal void CheckReviewedEdit(Deck deck)
        {
            if(!MatchesDeck(deck)||HasDraft)throw new InvalidOperationException("Wrong reviewed list");
            Deck selected=null;
            Choose(d=>selected=d);
            if(selected?.id!=deck.id)throw new InvalidOperationException("Unchanged reviewed deck lost its id");
            int id=Array.FindIndex(db.cards,c=>!c.extra&&!c.original.held&&counts[db.Id(c.original.id)]==0&&CanAdd(db.Id(c.original.id),false));
            if(id<0)throw new InvalidOperationException("No spare card for reviewed editor");
            Edit(-1,id);
            selected=null;
            Choose(d=>selected=d);
            if(selected==null||db.PlayIndex(selected.id)>=0||selected.main.Length!=41||deck.main.Length!=40)
                throw new InvalidOperationException("Edited deck must be private");
            UndoEdit();
            if(!MatchesDeck(deck)||HasDraft)throw new InvalidOperationException("Original reviewed list changed");
        }
        internal void ReadForTest(int id)=>Select(id,false);
        internal void SearchForMovie(string text)
        {
            query=text;
            Filter();
        }
        internal bool ValidMovieDeck(int size)
        {
            Engine.Validate(draft);
            return draft.main.Length==size;
        }

        internal void CheckMainCapacity()
        {
            if(draft.main.Length!=40)throw new InvalidOperationException("Expected a 40-card starter");
            for(int size=41;size<=61;size++){
                int id=0;
                while(id<db.cards.Length&&(db.cards[id].extra||counts[id]!=0||!CanAdd(id,true)))id++;
                if(id==db.cards.Length)throw new InvalidOperationException("No eligible main card");
                Edit(-1,id);
                if(draft.main.Length!=Math.Min(size,60)||issue!=null)
                    throw new InvalidOperationException("Main deck edit "+size+": "+issue);
                if(size==61){
                    Edit(db.Id(draft.main[0]),id);
                    if(draft.main.Length!=60||counts[id]!=1||issue!=null)
                        throw new InvalidOperationException("Exchange at 60: "+issue);
                }
            }
        }

        internal void RestoreStarterForAudit()
        {
            LoadDeck(saved,true);
            notice=null;
        }

        // This deliberately invalid shelf never sees the player's slots or Journal.
        internal CollectionRoom TestShelf()
        {
            var room=new CollectionRoom(db,prints,examples,showExample,openSeal){readOnly=true,shelf=DeckShelf.Saved};
            room.CountArt();
            room.LoadDeck(draft,true);
            Deck Copy(string suffix)
            {
                var item=draft.Copy();
                item.id="audit-"+room.slots.Count;
                item.name+=suffix;
                room.slots.Add(item);
                return item;
            }
            Copy("");
            var shortDeck=Copy(" · 39");Array.Resize(ref shortDeck.main,39);
            var longDeck=Copy(" · 61");Array.Resize(ref longDeck.main,61);Array.Fill(longDeck.main,longDeck.main[0],40,21);
            var extraDeck=Copy(" · 16");extraDeck.extra=new string[16];
            Array.Fill(extraDeck.extra,db.cards[db.Id("LK-E5")].original.id);
            var duplicate=Copy(" · ×4");Array.Fill(duplicate.main,duplicate.main[0],0,4);
            foreach(string code in new[]{"N4","N22","BR-12","BR-13"})
                Copy(" · "+code).main[0]=db.cards[db.Id(code)].original.id;
            for(int i=0;i<room.slots.Count;i++)
            {
                var deck=room.slots[i];
                string message=room.ShelfIssue(deck);
                if((message==null)!=(i==0)||!ReferenceEquals(message,room.ShelfIssue(deck))||
                   i>=5&&!message.Contains(db.cards[db.Id(deck.main[0])].original.code))
                    throw new InvalidOperationException("Wrong saved deck status "+deck.name);
            }
            var repaired=draft.Copy();
            repaired.id=duplicate.id;
            if(room.ShelfIssue(repaired)!=null)throw new InvalidOperationException("Stale invalid deck status");
            room.modal=Window.Shelf;
            return room;
        }

        internal void CheckLocalizedSearch()
        {
            var fromBuild=packed??AlbumIndex.Load(db);
            if(fromBuild!=null)
            {
                var fromSource=FoldCatalogue();
                for(int i=0;i<fromSource.Length;i++)
                    if((fromBuild[i]??"")!=(fromSource[i]??""))
                        throw new InvalidOperationException("Search index mismatch "+db.cards[i].original.code);
                Debug.Log("Album index verified • "+db.Playable);
            }
            string original=DuelLanguage.Code, oldQuery=query;
            int oldSelection=selected;
            bool oldSource=fromDeck;
            try
            {
                for(int i=0;i<DuelLanguage.Codes.Length;i++)
                {
                    string lang=DuelLanguage.Codes[i];
                    if(!DuelLanguage.Select(lang)||i>0&&DuelLanguage.Exact(DrawFive)==DrawFive)
                        throw new InvalidOperationException("Missing hand labels in "+lang);
                    // shortcut: card texts are Vietnamese only, search each language again once they are translated.
                    query="được +250 công";
                    Filter();
                    if(!results.Contains(db.Id("Q15"))||results.Exists(id=>db.cards[id].original.held))
                        throw new InvalidOperationException("Missing effect text "+lang+" / "+query);
                    query="quái ngửa có công 2000 trở xuống";
                    Filter();
                    if(!results.Contains(db.Id("VC3")))
                        throw new InvalidOperationException("A target in effect text became a type filter");
                }
            }
            finally
            {
                DuelLanguage.Select(original);
                query=oldQuery;
                Filter();
                Select(oldSelection,oldSource);
            }
        }

        internal void InspectExample(int id)
        {
            Select(id,false);
            modal=Window.Inspect;
        }
        internal int SavedDecks=>slots.Count;
        internal bool ShelfOpen=>modal==Window.Shelf;
        internal bool Asking=>modal==Window.Confirm;
        internal bool Showing(int id)=>selected==id&&modal==Window.Inspect;
        internal bool HasSource(int id)=>sourceVisible&&sourceSelection==id;
        internal void ChangeDraftForTest()=>Edit(main[0],-1);
        internal void ExchangeForTest()
        {
            int id=0;
            while(db.cards[id].extra||counts[id]!=0||!CanAdd(id,true))id++;
            Edit(main[0],id);
        }
        internal string Draft=>string.Join("|",main)+" / "+string.Join("|",extra)+" / "+dirty;
    }

    internal sealed partial class DuelClient
    {
        IEnumerator WaitForOriginalPieces()
        {
            for(int i=0;i<400&&clipDraft.Probing;i++)yield return Drawn;
            yield return Drawn;
            Verify(!clipDraft.Probing&&clipDraft.Source==null,"six prints ready in local clip editor");
        }

        IEnumerator ReadCollectionRules(int id,Rect body,int scale,string key)
        {
            var card=db.cards[id];
            string expected=DuelLanguage.Exact(card.text);
            int previousScale=profile.readerScale;
            var callback=G.Drawn;
            try
            {
                profile.readerScale=scale;
                string current=null;
                int size=0;
                bool fits=false;
                G.Drawn=(_,text,rect,style)=>{
                    // The enlarged view centres a short effect, so only the column is fixed.
                    if(G.Block||rect.x!=body.x||rect.size!=body.size)return;
                    current=text;size=style.fontSize;
                    fits=style.CalcHeight(new GUIContent(text),rect.width)<=rect.height;
                };
                yield return Drawn;
                string seen="";
                while(true)
                {
                    Verify(!string.IsNullOrEmpty(current)&&fits&&(current==expected?size>=20+3*scale:size==20+3*scale),key+" readable at requested size");
                    if(seen.Length==0)Snap(key);
                    seen+=current;
                    Verify(expected.StartsWith(seen,StringComparison.Ordinal),key+" translated page");
                    if(seen==expected)break;
                    int at=controls.FindLastIndex(c=>c.label=="Sau"&&c.rect.xMax==body.xMax&&c.rect.yMax==body.y-8);
                    Verify(at>=0,key+" next rules page");
                    current=null;
                    yield return HitPoint(controls[at].rect.center,key);
                }
            }
            finally{profile.readerScale=previousScale;G.Drawn=callback;}
        }

        IEnumerator ShelfAndReaderTest()
        {
            var original=libraryRoom;
            try
            {
                libraryRoom=original.TestShelf();
                yield return Drawn;
                Snap("deck-status");
                yield return Press("Đóng");
                libraryRoom.CheckMainCapacity();
                yield return Drawn;
                Snap("main-60");
                libraryRoom.RestoreStarterForAudit();
                int id=db.Id("LK-E5");
                libraryRoom.ReadForTest(id);
                yield return ReadCollectionRules(id,new Rect(76,492,280,196),2,"rules-editor");
                yield return Press("Phóng to");
                yield return ReadCollectionRules(id,new Rect(758,416,588,296),1,"rules-print");
                yield return Press("Tiếp tục sửa");
                EscapeLibrary();
                libraryRoom.ReadForTest(id);
                yield return ReadCollectionRules(id,new Rect(76,548,376,172),0,"rules-collection");
            }
            finally{libraryRoom=original;}
            yield return Drawn;
            Debug.Log("Album • shelf validity and full card text in collection, editor and inspection");
        }

        IEnumerator SampleTest()
        {
            const string draw="Rút thử 5 lá";
            libraryRoom.CheckLocalizedSearch();
            yield return Drawn;
            var original=libraryRoom.SampleState;
            yield return Press(draw);
            Verify(libraryRoom.ShowingSample(0),"opening hand in editor");
            uint seed=libraryRoom.SampleSeed;
            yield return Press("sample/4");
            Verify(libraryRoom.ShowingSample(4),"read fifth card without changing the draft");
            yield return ReadCollectionRules(libraryRoom.SampleCard,new Rect(526,590,942,135),2,"sample-hand");
            yield return Press("Rút lại");
            Verify(libraryRoom.ShowingSample(0)&&libraryRoom.SampleSeed!=seed,"fresh sample");
            yield return Press("Quay lại");
            Verify(libraryRoom.SampleState==original,"editor unchanged after sample");
            libraryRoom.ChangeDraftForTest();
            yield return Drawn;
            Verify(!controls.Exists(c=>c.label==draw),"no sample for 39-card draft");
            yield return Press("Hoàn tác");
            Verify(!libraryRoom.HasDraft,"undo incomplete draft");
            EscapeLibrary();
            yield return Drawn;
            var gallery=libraryRoom.SampleState;
            yield return Press(draw);
            Verify(libraryRoom.ShowingSample(0),"opening hand in collection");
            yield return Press("Đóng");
            Verify(libraryRoom.SampleState==gallery,"gallery unchanged after sample");
            yield return Press("SỬA BỘ");
            Debug.Log("Album • test hand, redraw, invalid draft and localized rules in all languages");
        }

        IEnumerator AlbumTest()
        {
            profile.home=db.Preset("meo");profile.preferVerified=true;pickHome=0;opener=0;seedForTest=981;
            StartGame(-1,true);EndDeal();Answer(Engine.Hint());FinishMoveSave();Home();
            var file=Journal.PathOf("table");
            string checkpoint=File.ReadAllText(file);
            string native=Engine.Save();
            OpenLibrary(true);
            yield return Drawn;yield return Drawn;
            Verify(libraryRoom.MatchesDeck(db.curated[0].deck),"library follows the reviewed selection");
            yield return Press("Tủ bộ bài");
            Verify(libraryRoom.ReviewedShelf&&!controls.Exists(c=>c.label=="Xóa"),"reviewed presets are not saved slots");
            Snap("reviewed-shelf");
            yield return Press("Bộ mẫu   "+db.decks.Length);
            Verify(!libraryRoom.ReviewedShelf,"stock presets remain accessible");
            libraryRoom.CheckShelfArt();
            Snap("stock-shelf");
            yield return Press(FullArtLabel);
            yield return Press("Mở bộ "+db.curated[1].deck.name);
            libraryRoom.CheckReviewedEdit(db.curated[1].deck);
            yield return Press("Tủ bộ bài");
            yield return Press("Mở bộ "+db.curated[0].deck.name);
            Verify(libraryRoom.MatchesDeck(db.curated[0].deck),"restore reviewed cat deck");
            var draft=libraryRoom.Draft;
            yield return ShelfAndReaderTest();
            yield return SampleTest();
            Verify(libraryRoom.Draft==draft&&checkpoint==File.ReadAllText(file)&&native==Engine.Save(),
                "test draws do not change deck, save or live game");
            Verify(examples.Count==db.Playable,"one example for every playable card "+examples.Count+" / "+db.Playable);
            int spells=0,traps=0,monsters=0,heroes=0,missing=0,steps=0;
            for(int id=0;id<db.cards.Length;id++){
                var c=db.cards[id];
                string code=c.original.code;
                if(c.original.held){Verify(!examples.Has(id),"suspended print "+code);continue;}
                if(!examples.Has(id)){
                    // The screen says so and offers no button.
                    if(missing++==0){libraryRoom.InspectExample(id);yield return Drawn;yield return Drawn;Verify(!controls.Exists(k=>k.label=="Xem trên sân"),"no example of "+code);Snap("no-example");}
                    continue;
                }
                var tape=examples.Example(id,out int step);
                var stock=db.PlayDeck(db.PlayIndex(tape.decks[0].id));
                bool extended=tape.decks[0]!=stock;
                if(extended){
                    var demo=tape.decks[0];
                    Verify(c.extra&&demo.extra.Length==stock.extra.Length+1&&
                        db.Id(demo.extra[demo.extra.Length-1])==id&&
                        (demo.main.Length==stock.main.Length||demo.main.Length==stock.main.Length+1),
                        "isolated example deck "+code);
                }
                Verify(!string.IsNullOrWhiteSpace(examples.Heading(id)),"example heading "+code);
                if(c.kind=="monster")monsters++;else if(c.kind=="trap")traps++;else spells++;
                bool seen=false;
                for(var next=Engine.Review(tape,step);next.state.rev<tape.Length;){
                    int from=next.state.rev;
                    next=Engine.Review(tape,from,1);
                    steps++;
                    Verify(next.state.rev>from&&Array.TrueForAll(next.state.sides[1].hand,k=>k<0),"example privacy "+code);
                    for(int k=next.told;k<next.view.events.Length;k++)seen|=next.view.events[k].side==0&&next.view.events[k].id==id;
                }
                Verify(seen,"demonstration missing "+code);
                // Let the real player run at least one full example of every animated
                // print, plus a normal summon, a spell, a chain and a missing image.
                bool hero=prints.ClipInstalled(id);
                if(!hero&&!extended&&code!="MM-03"&&code!="PN25"&&code!="MM-E3"&&code!="PK14"&&code!="CK-E2"){
                    if(id%30==0)yield return Drawn;
                    continue;
                }
                libraryRoom.InspectExample(id);yield return Drawn;
                if(extended)Snap("extra-example-"+code);
                if(code=="MM-E1"||code=="PK14")Snap("card-"+code);
                yield return Press("Xem trên sân");
                Verify(page==Place.Arena&&FromAlbum&&Board.rev==step&&clipStart==step,"open example "+code);
                if(code=="MM-E1"||code=="PK14"||code=="PN25")Snap("start-"+code);
                if(step>0&&code=="PN25"){
                    yield return Press("Tạm dừng");
                    yield return Press("Xem từ đầu ván");
                    Verify(Board.rev==0&&clipStart==0,"rewind example");
                    yield return Press("Đến nước minh họa");
                    Verify(Board.rev==step&&clipStart==step,"recover example");
                    yield return Press("Đọc lá");
                    Verify(overlay==Overlay.Inspect&&inspectId==id,"correct reference");
                    yield return Press("Quay lại");
                }
                bool art=false;
                for(int frameNo=0;frameNo<1800&&(playingReplay||stage.Busy);frameNo++){
                    yield return Drawn;
                    if(!art&&stage.ClipOnScreen&&stage.SummonedCode==code&&stage.Elapsed>=(stage.Spotlight?2.05f:.35f)){
                        art=true;heroes++;Snap("art-"+code);
                    }
                }
                Verify(!playingReplay&&!stage.Busy&&Board.rev==endStep&&stage.AtRest,"example ends "+code);
                if(hero&&examples.Summoned(id))Verify(art,"expected hero drawing "+code);
                if(code=="MM-E1"||code=="PK14"||code=="PN25")Snap("end-"+code);
                yield return Press("Về chi tiết lá");
                Verify(page==Place.Library&&libraryRoom.Showing(id)&&libraryRoom.Draft==draft,"same album state "+code);
            }
            Debug.Log("Album • "+heroes+" of "+prints.ClipCount+" moving pictures have an example");
            libraryRoom.ChangeDraftForTest();
            var changed=libraryRoom.Draft;
            Verify(libraryRoom.HasDraft&&changed!=draft,"edit before watching the five pieces");
            libraryRoom.InspectExample(db.Id("X1"));yield return Drawn;
            yield return Press("Gốc meme");
            for(int i=1;i<=5;i++){
                string code="X"+i;
                if(i>1)yield return Press("Mảnh "+code);
                if(i==3)Snap("source-X3");
                yield return Press("Xem năm lá và clip X1");
                Verify(page==Place.ClipRoom&&clipFromLibrary&&draftDeck,"clip route "+code);
                yield return WaitForOriginalPieces();
                if(i==3){
                    Snap("preview-from-X3");
                    yield return Press("Xem Phá Phong Ấn");
                    Verify(page==Place.Arena&&isReview&&fromClipRoom&&clipFromLibrary&&draftDeck,"preserve editor in replay");
                    Verify(reel.clips[archivePick].key=="seal","real five-piece tape");
                    ExitReview();yield return WaitForOriginalPieces();
                }
                if(i%2==0){Back();yield return Drawn;}else yield return Press("Về gốc meme");
                Verify(page==Place.Library&&!clipFromLibrary&&libraryRoom.HasSource(db.Id(code))&&
                       libraryRoom.Showing(db.Id("X1"))&&draftDeck&&libraryRoom.Draft==changed,"return to "+code);
            }
            yield return Press("Về chi tiết lá");
            Verify(libraryRoom.Showing(db.Id("X1"))&&!libraryRoom.HasSource(db.Id("X6")),"original selection");
            Debug.Log("Album • five fragments • editor retained");
            Verify(checkpoint==File.ReadAllText(file)&&native==Engine.Save(),"examples do not advance live game");
            Debug.Log("Album PASS • "+monsters+" summons • "+spells+" spells • "+traps+" traps • "+steps+" steps • "+missing+" without an example");
        }
    }
}
