using System;
using System.Collections;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Two real processes on one profile. check-player.ps1 opens the second one when its request file appears.
        IEnumerator WindowsTest()
        {
            Verify(!Journal.ViewOnly,"the first window owns the profile");
            profile.music=.37f;Verify(SaveProfile(),"the first window saves");
            StartGame(-1,true);EndDeal();yield return Drawn;
            Home();yield return Drawn;
            Verify(Ongoing("table"),"a match waits in the profile");
            // The lock files hold nothing of the player.
            string Files()
            {
                using(var hash=SHA256.Create())return string.Join("\n",Directory.GetFiles(Journal.Root,"*",SearchOption.AllDirectories)
                    .Where(f=>!f.EndsWith(".lock")).OrderBy(f=>f,StringComparer.Ordinal)
                    .Select(f=>f+" "+File.GetLastWriteTimeUtc(f).Ticks+" "+BitConverter.ToString(hash.ComputeHash(File.ReadAllBytes(f)))));
            }
            string before=Files();
            yield return OtherWindow("viewer");
            Verify(Files()==before,"the second window leaves every file as it was\n"+before+"\n"+Files());
            profile.music=.41f;Verify(SaveProfile()&&ReadProfile().music==.41f,"the first window still saves");
            Journal.Release();
            yield return OtherWindow("heir");
            // On a busy machine its process takes several seconds more to end.
            for(float end=Time.realtimeSinceStartup+30;;){
                Journal.Claim();
                if(!Journal.ViewOnly||Time.realtimeSinceStartup>end)break;
                yield return new WaitForSecondsRealtime(.5f);
            }
            Verify(!Journal.ViewOnly,"a closed window lets go of the profile");
        }
        IEnumerator OtherWindow(string role)
        {
            File.WriteAllText(Path.Combine(audit,"open-"+role+".txt"),"");
            string folder=Path.Combine(audit,role);
            float end=Time.realtimeSinceStartup+120;
            while(!File.Exists(Path.Combine(folder,"done.txt"))){
                Verify(!File.Exists(Path.Combine(folder,"failure.txt")),role+" failed");
                Verify(Time.realtimeSinceStartup<end,role+" never finished");
                yield return new WaitForSecondsRealtime(.2f);
            }
            // Its process still has to end.
            yield return new WaitForSecondsRealtime(2);
        }
        IEnumerator ViewerTest()
        {
            Verify(Journal.ViewOnly,"the second window only looks");
            Verify(profile.music==.37f,"it reads the profile");
            Snap("home");
            void Refused(string what,Action act)
            {
                toastEnd=0;act();
                Verify(page==Place.Home&&Board==null&&passage==null&&HasToast&&toast==Journal.ViewOnlyText,"refused: "+what+" "+page+" "+toast);
            }
            Verify(freePending,"it sees the waiting match");
            Refused("going on with a match",()=>OpenRoute(Route.Free));
            Refused("a new match",()=>StartGame(-1,true));
            Refused("a coin toss",()=>OpenFreeToss());
            Refused("the story",()=>BeginLines(0,0));
            Refused("an opening",()=>StartPractice(0));
            Refused("a lesson",()=>StartStudy(0));
            Refused("a room",()=>OpenRoom(true,OnlineTunnel.Loopback,null));
            Verify(lan==null&&tunnel==null,"no room opens");
            yield return Drawn;yield return Drawn;Snap("refused");
            profile.music=.9f;Verify(!SaveProfile()&&!profileDirty,"a choice is not saved and leaves nothing to save");
            foreach(string file in new[]{"player","table","collection","ledger","framing","last","replay-01"}){
                bool stopped=false;
                try{Journal.Store(file,"{\"a\":1}");}catch(InvalidOperationException){stopped=true;}
                Verify(stopped,"no writing to "+file);
                stopped=false;
                try{Journal.StoreMove(file,"{\"a\":1}");}catch(InvalidOperationException){stopped=true;}
                Verify(stopped,"no writing in the background to "+file);
            }
            bool blob=false;
            try{ImageFile.WriteBlob(new byte[]{1},true);}catch(InvalidOperationException){blob=true;}
            Verify(blob,"no writing of pictures");
            Pop(Overlay.Options);yield return Drawn;yield return Drawn;Snap("settings");ClosePopup();
            OpenLibrary(false);yield return Drawn;yield return Drawn;Snap("library");
            Home();yield return Drawn;
            OpenBook();yield return Drawn;yield return Drawn;
            Verify(page==Place.Book&&bookProblem==null&&!BookWritable,"the card book opens to look at "+bookProblem);
            RequestPack();Verify(!PackOverlay&&!InPackReveal,"no pack is offered");
            toastEnd=0;PackDeskKey(KeyCode.Return);
            Verify(page==Place.Book&&!PackOverlay&&HasToast&&toast==Journal.ViewOnlyText,"Enter says why no pack opens");
            Snap("book");
            BookSelect(BookPage.Cards);yield return Drawn;yield return Drawn;
            Verify(!OfferBookTrade(false)&&!OfferBookTrade(true)&&!BookCardsModal,"no card is made or taken apart");
            Snap("book-cards");
            Home();yield return Drawn;
            OpenThemes();yield return Drawn;
            foreach(Action wear in new Action[]{()=>PrepareOutfit(ThemeSets.All),()=>CompleteOutfit(QuoteOutfit(0,ThemeSets.All))}){
                toastEnd=0;wear();
                Verify(page==Place.Themes&&pendingOutfit==null&&HasToast&&toast==Journal.ViewOnlyText,"the outfits say why nothing changes "+toast);
            }
            Home();yield return Drawn;
            Verify(ReadyToQuit(),"it closes without asking");
        }
    }
}
