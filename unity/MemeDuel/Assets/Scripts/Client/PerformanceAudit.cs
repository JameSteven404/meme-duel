using System;
using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Separate process for an immediate first click. Running this in
        // PerformanceTest would prime fonts, file handles and search caches.
        IEnumerator FirstOpenTest()
        {
            G.Inspected=null;
            yield return Drawn;
            Verify(page==Place.Home&&G.Scale>0&&libraryRoom==null,"cold home");
            var clock=System.Diagnostics.Stopwatch.StartNew();
            OpenLibrary(false);
            libraryRoom.WatchFirstGrid();
            yield return Drawn;
            double opened=clock.Elapsed.TotalMilliseconds;
            libraryRoom.LogFirstGrid();
            Verify(page==Place.Library&&libraryRoom.PerformanceCheck(0,new bool[db.cards.Length])==18,"first shelf visible");
            libraryRoom.CheckFirstShelf();
            clock.Restart();
            libraryRoom.SearchOnFirstFrame();
            yield return Drawn;
            double search=clock.Elapsed.TotalMilliseconds;
            Debug.Log(FormattableString.Invariant($"First binder • open {opened:0.0} ms • instant search {search:0.0} ms"));
            Snap("first-alias");
            libraryRoom.CheckColdSearch();
            libraryRoom.CheckQueries();
            libraryRoom.CheckTitleKeys();
            Back();yield return Drawn;
            Verify(page==Place.Home,"return after first search");
            OpenLibrary(false);
            yield return Drawn;
            libraryRoom.CheckFirstShelf();
            Verify(libraryRoom.PerformancePages==(db.Playable+17)/18,"return to default collection");
            // Setting an alias directly exercises the filter, but it does not open the editor.
            // Time the first genuine TextField separately, before the tiles are drawn.
            double inputMs=-1;
            libraryRoom.WatchFirstInput(ms=>inputMs=ms);
            var monitor=G.Drawn;
            KeyCode request=KeyCode.F;
            try{
                G.Drawn=(source,rendered,area,style)=>{
                    monitor?.Invoke(source,rendered,area,style);
                    if(source!="KHO BÀI"||request==KeyCode.None)return;
                    libraryRoom.SendFindKey(request);
                    request=KeyCode.None;
                };
                clock.Restart();
                yield return Drawn;
                double focusMs=clock.Elapsed.TotalMilliseconds;
                int focusFrames=libraryRoom.EditingSearch?1:2;
                yield return Drawn;
                if(focusFrames==2)focusMs=clock.Elapsed.TotalMilliseconds;
                Verify(request==KeyCode.None&&libraryRoom.EditingSearch&&inputMs>=0,"Ctrl+F enters the gallery search");
                Debug.Log(FormattableString.Invariant($"Gallery first focus • {focusMs:0.00} ms in {focusFrames} frame(s) • input {inputMs:0.00} ms"));
                Snap("find-focus");
                libraryRoom.TypeInField(false,'デ',false);
                yield return Drawn;
                Verify(libraryRoom.HasInput(false,"デ"),"first kana in empty search");
                yield return Drawn;
                libraryRoom.TypeInField(false,'\0',true);
                yield return Drawn;
                Verify(libraryRoom.HasInput(false,""),"delete back to empty search");
                Back();yield return Drawn;
                Verify(page==Place.Library&&!libraryRoom.EditingSearch,"first Escape leaves the field");
                Snap("find-available");
                request=KeyCode.Tab;
                yield return Drawn;yield return Drawn;
                Verify(request==KeyCode.None&&libraryRoom.EditingSearch,"Tab enters the only gallery field");
                Back();yield return Drawn;
                foreach(var (x,target) in new[]{(521,"magnifier"),(640,"search body"),(742,"shortcut")}){
                    Verify(page==Place.Library&&!libraryRoom.EditingSearch,"field released before "+target);
                    yield return HitPoint(new Vector2(x,152),target);
                    Verify(libraryRoom.EditingSearch,"focus from "+target);
                    Back();yield return Drawn;
                }
                libraryRoom.SearchForMovie("MM-01");
                yield return Drawn;
                Verify(libraryRoom.PerformancePages==1,"filter after editing");
                yield return HitPoint(new Vector2(747,152),"clear search");
                Verify(!libraryRoom.EditingSearch,"clear does not reopen the field");
                libraryRoom.CheckFirstShelf();
                Back();yield return Drawn;
                Verify(page==Place.Home,"next Escape returns home");

                // Exercise the other text stop on a private draft, after the timings.
                OpenLibrary(true);
                string language=DuelLanguage.Code;
                try{
                    Verify(DuelLanguage.Select("ja"),"Japanese input");
                    yield return Drawn;
                    libraryRoom.TypeInField(false,'「',false,outside:true);
                    yield return Drawn;
                    Verify(libraryRoom.HasInput(false,"",outside:true),"typing outside must not take focus");
                    foreach(var (locale,first) in new[]{("ja",'「'),("ja",'α'),("zh-Hans",'、'),("zh-Hant",'「')}){
                        Verify(DuelLanguage.Select(locale),"input locale "+locale);
                        libraryRoom.FocusDraftName();
                        yield return Drawn;yield return Drawn;
                        libraryRoom.TypeInField(true,first,true);
                        yield return Drawn;yield return Drawn;
                        Verify(libraryRoom.HasInput(true,first.ToString()),"first regional glyph "+locale+" "+first);
                    }
                }
                finally{DuelLanguage.Select(language);}
                libraryRoom.FocusDraftName();
                yield return Drawn;yield return Drawn;
                foreach(var (key,replace,expected) in new[]{
                    ('남',true,"남"),('\0',true,""),('考',false,"考"),('Đ',true,"Đ"),
                    ('a',false,"Đa"),('\u0306',false,"Đa\u0306"),('\u0301',false,"Đa\u0306\u0301"),
                    ('5',false,"Đa\u0306\u03015")})
                {
                    libraryRoom.TypeInField(true,key,replace);
                    yield return Drawn;
                    Verify(libraryRoom.HasInput(true,expected),"draft name after U+"+((int)key).ToString("X4"));
                    yield return Drawn;
                }
                string draft=libraryRoom.SampleState;
                Back();yield return Drawn;
                Verify(page==Place.Library&&libraryRoom.PreservedDraft(draft,false),"Escape releases the name before asking to leave");
                Back();yield return Drawn;
                Verify(libraryRoom.PreservedDraft(draft,true),"next Escape asks before discarding the draft");
                Back();yield return Drawn;
                Verify(libraryRoom.PreservedDraft(draft,false),"cancel leaves the draft intact");
                Back();yield return Drawn;
                yield return HitPoint(new Vector2(940,544),"discard test draft");
                Verify(!libraryRoom.HasDraft,"leave only after confirmation");
                Back();yield return Drawn;
                Verify(page==Place.Home,"return after editing");
            }
            finally{G.Drawn=monitor;G.Probe=noPointer;G.ProbeClick=false;}
        }

        // Dispatched before the screenshot suite's 14-frame delay. The first
        // timestamp precedes construction of the recorder and all large buffers.
        IEnumerator PerformanceTest()
        {
            G.Inspected=null;
            yield return Drawn;
            double homeMs=Time.realtimeSinceStartupAsDouble*1000;
            long firstUtc=DateTime.UtcNow.ToFileTimeUtc();
            Verify(page==Place.Home&&G.Scale>0&&overlay==Overlay.None,"first Home repaint");
            Verify(Time.captureFramerate==0&&reel.clips.Length>12,"real-time replay benchmark");

            var log=new PerformanceRecorder(prints,homeMs,firstUtc);
            try{
                yield return TimedIdle(log,"home_warm",2);
                yield return TimedIdle(log,"home_idle",7);

                Debug.Log("Library titles prepared • "+(preparedTitles?.Count??0)+"/"+db.cards.Length);
                // Use the real pager. Reading the cache alone would omit the draw,
                // caption generation, file I/O, JPEG decode, upload and eviction.
                log.Begin();
                OpenLibrary(false);
                libraryRoom.WatchFirstGrid();
                yield return Drawn;
                log.End("library_open",1);
                libraryRoom.LogFirstGrid();
                int pages=libraryRoom.PerformancePages;
                var seen=new bool[db.cards.Length];
                for(int pass=0;pass<2;pass++){
                    Array.Clear(seen,0,seen.Length);
                    int visited=0;
                    for(int i=0;i<pages;i++){
                        int index=pass==0?i:pages-1-i;
                        if(i!=0){
                            log.Begin();
                            libraryRoom.PerformanceTurn(index);
                            yield return Drawn;
                            log.End(pass==0?"library_next":"library_previous",index+1);
                        }
                        visited+=libraryRoom.PerformanceCheck(index,seen);
                        yield return TimedIdle(log,pass==0?"library_read":"library_reread",pass==0?.25:.16,index+1);
                    }
                    Verify(visited==db.Playable,"rendered all card faces");
                    if(pass==0)log.forwardCards=visited;
                    else log.returnCards=visited;
                }
                yield return TimedIdle(log,"library_return",3,1);
                log.Begin();
                EscapeLibrary();
                yield return Drawn;
                log.End("library_exit");
                Verify(page==Place.Home,"library closed");
                yield return TimedIdle(log,"home_after_library",2);

                profile.coach=profile.shortEffects=profile.reduced=false;
                log.Begin();
                StartGame(0,true);
                yield return Drawn;
                log.End("match_open");
                Verify(page==Place.Arena&&!isReview&&Board!=null,"chapter one");
                while(waiting){
                    log.Begin();
                    yield return Drawn;
                    log.End("match_deal");
                }
                Verify(canPlay,"human idle turn");
                int revision=Board.rev;
                yield return TimedIdle(log,"match_idle",8);
                Verify(canPlay&&Board.rev==revision,"match remained stationary");

                log.Begin();
                Home();
                Change(Place.Archive);
                yield return Drawn;
                log.End("archive_open");
                yield return TimedIdle(log,"archive_idle",1);
                foreach(string key in new[]{"synchro","xyz"}){
                    int at=Array.FindIndex(reel.clips,k=>k.key==key);
                    yield return TimedReplay(log,at,"summon_"+key,reel.clips[at].codes[0]);
                }
                yield return TimedReplay(log,Array.FindIndex(reel.clips,k=>k.key=="duel"),"attack",null);

                log.Begin();
                ExitReview();
                Home();
                yield return Drawn;
                log.End("home_return");
                yield return TimedIdle(log,"home_after_replays",4);
                for(int i=0;i<PerformanceRecorder.TimingDelay;i++){
                    yield return Drawn;
                    log.ReadDelayedTiming();
                }
                log.Write(audit,pages);
                sampleCount=log.Count;
            }finally{log.Dispose();}
        }

        // A separate real-time run with the reader and coaching enabled, starting with
        // cold controls. The page column is the repetition. Exclude "settle" from gestures.
        // Do not capture images, write files or change the rules while sampling.
        IEnumerator MeasuredInput(PerformanceRecorder log,string kind,int run,Vector2 point,
            CardPointer input=CardPointer.None,bool click=false)
        {
            log.Begin();
            G.Probe=point;
            if(input!=CardPointer.None)cardProbe=input;
            if(click)G.ProbeClick=true;
            yield return Drawn;
            log.End(kind,run);
            if(input!=CardPointer.None||click)Verify(G.Consumed&&cardProbe==CardPointer.None,kind+" input read");
        }
        IEnumerator MeasuredTable()
        {
            G.Inspected=null;
            G.Drawn=null;
            yield return MatchPrepared();
            yield return Drawn;
            Verify(Time.captureFramerate==0&&Stone,"real-time on the stone");
            var log=new PerformanceRecorder(prints,Time.realtimeSinceStartupAsDouble*1000,DateTime.UtcNow.ToFileTimeUtc());
            try{
                profile.coach=true;profile.reduced=false;profile.shortEffects=false;
                yield return OpeningHand();
                yield return TimedIdle(log,"settle",1);
                var left=CardPoint(0);
                var right=CardPoint(Board.sides[0].hand.Length-1);
                var cancel=new Vector2(RefusalArea.x+112,RefusalArea.y+20);
                var a=stage.Bounds(stage.Find(Zone.Unit,0,0)).center;
                var b=stage.Bounds(stage.Find(Zone.Unit,0,4)).center;
                for(int run=1;run<=6;run++){
                    for(int i=0;i<72;i++)yield return MeasuredInput(log,"hover",run,Vector2.Lerp(left,right,Mathf.PingPong(i/35.5f,1f)));
                    yield return MeasuredInput(log,"commands",run,left,CardPointer.Press);
                    yield return MeasuredInput(log,"commands",run,left,CardPointer.Release);
                    Verify(HasCommands&&Board.rev==0,"hand commands");
                    var panel=CommandArea;
                    for(int i=0;i<28;i++)yield return MeasuredInput(log,"commands",run,new Vector2(panel.x+panel.width*(i<14?.25f:.75f),panel.y+40));
                    yield return MeasuredInput(log,"cancel",run,cancel,CardPointer.None,true);
                    Verify(!hasChoice&&!Carrying,"free cancellation");
                    yield return MeasuredInput(log,"drag",run,left,CardPointer.Press);
                    for(int i=1;i<=16;i++)yield return MeasuredInput(log,"drag",run,Vector2.Lerp(left,a,i/16f),CardPointer.Move);
                    Verify(Carrying,"moving a card");
                    for(int i=1;i<=44;i++)yield return MeasuredInput(log,"target",run,Vector2.Lerp(a,b,i/44f),CardPointer.Move);
                    yield return MeasuredInput(log,"drop",run,b,CardPointer.Release);
                    Verify(pendingDrop!=null&&Board.rev==0,"preview without a move");
                    var drop=DropPanel(pendingDrop);
                    for(int i=0;i<36;i++)yield return MeasuredInput(log,"drop",run,new Vector2(drop.x+drop.width*(i<18?.25f:.75f),drop.y+64));
                    yield return MeasuredInput(log,"cancel",run,cancel,CardPointer.None,true);
                    Verify(pendingDrop==null&&Board.rev==0,"free drop cancellation");
                    yield return MeasuredInput(log,"phase",run,PhaseTab.center,CardPointer.None,true);
                    Verify(PhaseMenu,"phase menu");
                    for(int i=0;i<21;i++)yield return MeasuredInput(log,"phase",run,PhaseTab.center);
                    yield return MeasuredInput(log,"phase",run,PhaseTab.center,CardPointer.None,true);
                    Verify(!PhaseMenu&&Board.rev==0,"phase closed");
                    G.Probe=noPointer;
                    yield return TimedIdle(log,"wait",.22,run);
                }
                yield return TimedIdle(log,"idle",2);
                for(int i=0;i<PerformanceRecorder.TimingDelay;i++){
                    yield return Drawn;log.ReadDelayedTiming();
                }
                log.Write(audit,0);
                sampleCount=log.Count;
            }finally{log.Dispose();}
        }

        IEnumerator TimedIdle(PerformanceRecorder log,string phase,double seconds,int currentPage=0)
        {
            double until=Time.realtimeSinceStartupAsDouble+seconds;
            do{
                log.Begin();
                yield return Drawn;
                log.End(phase,currentPage);
            }while(Time.realtimeSinceStartupAsDouble<until);
        }

        IEnumerator TimedReplay(PerformanceRecorder log,int index,string phase,string expected)
        {
            log.Begin();
            PlayClip(index);
            yield return Drawn;
            log.End("replay_open",clip:index);
            Verify(prints.ReadAtOnce>1,"the faces of a replay are read together "+prints.ReadAtOnce);
            bool portrait=false,contact=false,strike=false;
            while(playingReplay||stage.Busy){
                log.Begin();
                yield return Drawn;
                bool reveal=stage.Spotlight;
                bool battle=stage.Striking;
                bool landing=stage.Impacting;
                string part=battle?"strike":landing?"landing":!reveal?"setup":
                    stage.ClipOnScreen?"art":stage.Elapsed<1.06f?"charge":"card";
                log.End(reveal||battle||landing?phase:"replay_wait",clip:index,part:part);
                portrait|=reveal&&stage.ShowsCard(stage.Shot.id)&&stage.SummonedCode==expected;
                contact|=landing;
                strike|=battle;
            }
            Verify(isReview&&Board.rev==endStep&&stage.AtRest,"completed performance replay");
            Verify(expected==null?strike:portrait&&contact,"expected action visible");
        }
    }

    internal sealed partial class CollectionRoom
    {
        // The first pager timing includes layout, IMGUI drawing and a
        // presentation wait. Record boundaries without logging mid-frame.
        Action<string> gridProbe;
        readonly struct GridStamp
        {
            internal readonly string name;
            internal readonly long time;
            internal readonly int gc;
            internal GridStamp(string part)
            {
                name=part;
                time=System.Diagnostics.Stopwatch.GetTimestamp();
                gc=GC.CollectionCount(0);
            }
        }
        GridStamp[] firstGrid;
        int stampCount;
        internal void WatchFirstGrid()
        {
            firstGrid=new GridStamp[14];
            stampCount=0;
            firstGrid[stampCount++]=new GridStamp("ready");
            gridProbe=part=>{
                if(Event.current.type==EventType.Repaint&&stampCount<firstGrid.Length-1)
                    firstGrid[stampCount++]=new GridStamp(part);
            };
        }
        internal void LogFirstGrid()
        {
            gridProbe=null;
            firstGrid[stampCount++]=new GridStamp("present");
            if(stampCount!=firstGrid.Length)throw new InvalidOperationException("Incomplete gallery drawing trace");
            if(searchInputStarted||focusedInput!=null||focusSearch)throw new InvalidOperationException("Unrequested gallery input");
            var text=new System.Text.StringBuilder("Gallery paint (ms/gc)");
            for(int i=1;i<stampCount;i++)
            {
                var row=firstGrid[i];
                double ms=(row.time-firstGrid[i-1].time)*1000.0/System.Diagnostics.Stopwatch.Frequency;
                text.Append(FormattableString.Invariant($" • {row.name} {ms:0.00}/{row.gc-firstGrid[i-1].gc}"));
            }
            Debug.Log(text.ToString());
            firstGrid=null;
        }

        internal bool EditingSearch=>focusedInput==SearchField;
        internal void WatchFirstInput(Action<double> measured)
        {
            if(searchInputStarted||gridProbe!=null||focusSearch||focusedInput!=null)
                throw new InvalidOperationException("Expected the first request to edit search");
            // These are virtual GUI coordinates at any window size. The real
            // mouse path must pass the event through, including the first press.
            var field=new Rect(547,132,182,40);
            var mouse=new Event{type=EventType.MouseDown,button=0,mousePosition=field.center};
            if(!NeedsSearchInput(field,false,mouse)||mouse.type!=EventType.MouseDown)
                throw new InvalidOperationException("First press must reach TextField");
            mouse.button=1;
            if(NeedsSearchInput(field,false,mouse))throw new InvalidOperationException("Unexpected right-click focus");
            mouse.button=0;mouse.type=EventType.MouseMove;
            if(NeedsSearchInput(field,false,mouse))throw new InvalidOperationException("Hover started the editor");
            mouse.type=EventType.MouseDown;mouse.mousePosition=Vector2.zero;
            if(NeedsSearchInput(field,false,mouse))throw new InvalidOperationException("Press outside the field");

            long start=0;
            gridProbe=part=>{
                if(part=="search"&&searchInputStarted)start=System.Diagnostics.Stopwatch.GetTimestamp();
                if(part!="input"||start==0)return;
                long end=System.Diagnostics.Stopwatch.GetTimestamp();
                gridProbe=null;
                measured((end-start)*1000.0/System.Diagnostics.Stopwatch.Frequency);
            };
        }
        internal void SendFindKey(KeyCode key)
        {
            int before=pins.Count;
            var repaint=Event.current;
            try{
                Event.current=new Event{type=EventType.KeyDown,keyCode=key,
                    modifiers=key==KeyCode.F?EventModifiers.Control:EventModifiers.None};
                Keys();
                if(!focusSearch||pins.Count!=before||Event.current.type!=EventType.Used)
                    throw new InvalidOperationException("Entering search must not pin a card");
            }
            finally{Event.current=repaint;}
        }

        internal bool PreservedDraft(string before,bool confirmation)=>
            HasDraft&&focusedInput==null&&modal==(confirmation?Window.Confirm:Window.None)&&SampleState==before;

        string keyTrace;
        internal bool HasInput(bool name,string value,bool outside=false)
        {
            var actual=name?draft.name:query;
            if(gridProbe==null&&focusedInput==(outside?null:name?NameField:SearchField)&&actual==value)return true;
            // Diagnostic metadata only. Never include a player's name, query or clipboard.
            Debug.Log("Gallery input mismatch • "+keyTrace+" • focus="+(focusedInput??"none")+
                " probe="+(gridProbe!=null)+" expected length="+value.Length+" actual length="+actual.Length);
            return false;
        }

        internal void FocusDraftName()
        {
            gridProbe=part=>{
                if(part!="name"||Event.current.type!=EventType.Repaint)return;
                gridProbe=null;
                GUI.FocusControl(NameField);
            };
        }

        // Send synthetic shortcuts and an IME string to the actual focused control.
        // Do not dispatch Ctrl+V to the OS or read the player's clipboard.
        void CheckComposition(string field)
        {
            string before=SampleState;
            var repaint=Event.current;
            var reader=readComposition;
            try{
                readComposition=()=>"かな";
                if(!Escape()||blur)throw new InvalidOperationException("Escape interrupted IME in "+field);
                foreach(var (key,mods,blocked) in new[]{
                    (KeyCode.Return,EventModifiers.None,false),(KeyCode.KeypadEnter,EventModifiers.None,false),
                    (KeyCode.Escape,EventModifiers.None,false),(KeyCode.Tab,EventModifiers.None,true),
                    (KeyCode.Tab,EventModifiers.Shift,true),(KeyCode.F,EventModifiers.Control,true),
                    (KeyCode.V,EventModifiers.Control,false)})
                {
                    Event.current=new Event{type=EventType.KeyDown,keyCode=key,modifiers=mods};
                    Keys();
                    if((Event.current.type==EventType.Used)!=blocked||focusSearch||focusedInput!=field||
                       GUI.GetNameOfFocusedControl()!=field||blur||modal!=Window.None)
                        throw new InvalidOperationException("IME focus changed in "+field+" on "+key);
                }
                if(SampleState!=before)throw new InvalidOperationException("IME changed committed text");
            }
            finally{readComposition=reader;Event.current=repaint;}
        }

        // Reuse the real control ID and GUI.TextField at its normal place in
        // the draw order. Restore the repaint immediately after that call.
        internal void TypeInField(bool name,char key,bool replace,bool outside=false)
        {
            string field=name?NameField:SearchField;
            if(gridProbe!=null||focusedInput!=(outside?null:field))throw new InvalidOperationException("Unexpected focus before "+field);
            Event repaint=null;
            int keyboard=0;
            keyTrace=field+" "+DuelLanguage.Code+" U+"+((int)key).ToString("X4")+" replace="+replace;
            gridProbe=part=>{
                if(repaint==null){
                    if(part!=(name?"pager":"details")||Event.current.type!=EventType.Repaint)return;
                    if(G.Block||name&&!isEditor)throw new InvalidOperationException("Blocked input "+field);
                    keyboard=GUIUtility.keyboardControl;
                    if(replace)((TextEditor)GUIUtility.GetStateObject(typeof(TextEditor),keyboard)).SelectAll();
                    repaint=Event.current;
                    // Unity's desktop key map matches Backspace + FunctionKey.
                    Event.current=key=='\0'
                        ?new Event{type=EventType.KeyDown,keyCode=KeyCode.Backspace,modifiers=EventModifiers.FunctionKey}
                        :new Event{type=EventType.KeyDown,character=key};
                    keyTrace+=" key="+Event.current.keyCode+" mods="+Event.current.modifiers+" before="+keyboard;
                    Keys();
                }
                else if(part==(name?"name":"input")){
                    var result=Event.current.type;
                    Event.current=repaint;
                    gridProbe=null;
                    keyTrace+=" event="+result+" after="+GUIUtility.keyboardControl;
                    if(!outside)CheckComposition(field);
                    else if(focusSearch||GUIUtility.keyboardControl!=keyboard||FocusedInput()!=null)
                        throw new InvalidOperationException("Unexpected focus • "+keyTrace);
                }
            };
        }

        internal void SearchOnFirstFrame()
        {
            if(nextRule!=0)throw new InvalidOperationException("Expected a cold index");
            query="Kẻ Nhảy Múa";
            Filter();
            if(results.Count!=5)throw new InvalidOperationException("First alias search "+results.Count);
            for(int i=1;i<=5;i++)if(results[i-1]!=db.Id("X"+i))throw new InvalidOperationException("Expected piece X"+i);
        }

        // An early click may interrupt preparation at any batch boundary.
        // Compare all keys, including stored cards, with a cold open.
        internal void CheckTitleKeys()
        {
            void Match(TitleKeys prepared)
            {
                prepared.Advance(finish:true);
                if(!prepared.Ready)throw new InvalidOperationException("Incomplete title keys");
                for(int i=0;i<db.cards.Length;i++)
                    if(prepared.names[i]!=names[i]||prepared.codes[i]!=codes[i]||
                       prepared.names[i]!=Fold(db.cards[i].Name)||
                       prepared.codes[i]!=Fold(db.cards[i].original.code).Replace(" ",""))
                        throw new InvalidOperationException("Mismatched key "+db.cards[i].original.code);
            }
            var interrupted=new TitleKeys(db);
            interrupted.Advance(finish:false);
            if(interrupted.Count<1||interrupted.Count>24||interrupted.Ready)
                throw new InvalidOperationException("Title key batch should be bounded");
            Match(interrupted);
            var warm=new TitleKeys(db);
            while(!warm.Ready)
            {
                int before=warm.Count;
                warm.Advance(finish:false);
                if(warm.Count<=before||warm.Count>before+24)
                    throw new InvalidOperationException("Stalled gallery preparation");
            }
            Match(warm);
            Debug.Log("Gallery titles verified • "+db.cards.Length);
        }

        internal void CheckColdSearch()
        {
            void Find(string text,int expected)
            {
                query=text;
                Filter();
                if(results.Count!=expected)throw new InvalidOperationException("Cold search "+text+" returned "+results.Count);
            }
            Find("MM-01",1);
            Find("ATK 2,300",8);
            Find("TUNER",27);
            if(Array.Exists(index,s=>s!=null)||localRules!=null&&Array.Exists(localRules,s=>s!=null))
                throw new InvalidOperationException("Metadata-only search indexed rule text");

            // Time the first full-text query separately so the alias timing
            // cannot hide deferred work. Repeat it after the cache is filled.
            var clock=System.Diagnostics.Stopwatch.StartNew();
            Find("Ricardo Milos",6);
            double cold=clock.Elapsed.TotalMilliseconds;
            var ordered=results.ToArray();
            int entries=0;
            for(int id=0;id<index.Length;id++){
                if(index[id]!=null)entries++;
                if((index[id]!=null)==db.cards[id].original.held)
                    throw new InvalidOperationException("Unexpected search cache entry "+id);
            }
            clock.Restart();
            Find("Ricardo Milos",6);
            double warm=clock.Elapsed.TotalMilliseconds;
            for(int i=0;i<ordered.Length;i++)if(results[i]!=ordered[i])throw new InvalidOperationException("Warm search order");
            Debug.Log(FormattableString.Invariant($"First binder • metadata 0 rows • text {entries} rows • filter cold {cold:0.0} ms • cached {warm:0.0} ms"));
        }

        internal int PerformancePages=>(results.Count+Capacity-1)/Capacity;
        internal void PerformanceTurn(int index)=>SetPage(index);
        internal int PerformanceCheck(int index,bool[] seen)
        {
            if(page!=index||results.Count!=db.Playable||seen.Length!=db.cards.Length||isEditor||modal!=Window.None)
                throw new InvalidOperationException("Unexpected library view");
            int start=index*Capacity,end=Math.Min(results.Count,start+Capacity);
            for(int i=start;i<end;i++){
                int id=results[i];
                if(db.cards[id].original.held)
                    throw new InvalidOperationException("Retired card in active collection "+db.cards[id].original.code);
                if(seen[id]||!prints.PerformanceDisplayed(id))
                    throw new InvalidOperationException("Repeated or undrawn card "+db.cards[id].original.code);
                seen[id]=true;
            }
            return end-start;
        }
    }

    internal sealed partial class Prints
    {
        internal bool PerformanceDisplayed(int id)=>Pending(id)?
            ticketFrames!=null&&ticketFrames[id]==Time.frameCount:
            thumbnails.Displayed(id,Time.frameCount) ||
            (touched.TryGetValue(id,out int tick)&&tick==Time.frameCount);
        internal int PerformanceThumbnails(out int uploaded)
        {
            uploaded=thumbnails.Uploads;
            return thumbnails.Count;
        }

        // Compare cache membership at adjacent frame ends. No Get() calls, extra
        // references to Texture2D, or changes to the frame pins used by Trim().
        internal int PerformanceCache(int[] stamps,int generation,out int entered)
        {
            entered=0;
            foreach(var item in cache){
                int slot=item.Key+1; // index zero is the common back
                if(stamps[slot]!=generation-1)entered++;
                stamps[slot]=generation;
            }
            return cache.Count;
        }
    }
}
