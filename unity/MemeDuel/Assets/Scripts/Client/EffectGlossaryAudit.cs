using System;
using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static void AuditEffectGlossary()
        {
            const string first="sentence 1\n^ 1\n+ 3\n\ncolon 1\nwhen 1\nname 1\n=Rút. Mộ: chọn; phá\nstep 2\nthen 2\npay 1\n=1.700\nchoose 1\nmonster 0\ndestroy 1\ntarget_it 0";
            const string next="sentence 1\n^ 1\nstep 2\nchoose 1\nmonster 0\ndiscard 1\nhand 0";
            string vi="Khi \"Rút. Mộ: chọn; phá\" ở Mộ: trả 1.700 Điểm sống, rồi chọn 1 quái; phá mục tiêu đó. Chọn 1 quái; bỏ 1 lá trên tay.";
            var found=Gloss.Read(vi,"next 2\n"+first+"\n"+next,false);
            bool At(string key,Gloss.Role role)=>found.Exists(w=>w.role==role&&w.start==vi.IndexOf(key,StringComparison.Ordinal));
            Verify(At("Mộ: trả",Gloss.Role.Condition)&&At("Điểm sống",Gloss.Role.Cost)&&At("chọn 1",Gloss.Role.Target)&&
                   At("phá mục",Gloss.Role.Effect)&&At("Chọn",Gloss.Role.Target)&&At("bỏ",Gloss.Role.Effect)&&
                   !found.Exists(w=>w.start>vi.IndexOf('"')&&w.start<vi.LastIndexOf('"')||w.role==Gloss.Role.Cost&&w.start>vi.IndexOf("Chọn",StringComparison.Ordinal)),
                   "quoted title, numeric separator, cost plus target, then target alone");
            var english=Gloss.Read("Target 1 monster; discard 1 card from your hand.",next,true);
            Verify(english.Exists(w=>w.start==0&&w.role==Gloss.Role.Target)&&english.Exists(w=>w.start==18&&w.role==Gloss.Role.Effect)&&
                   !english.Exists(w=>w.role==Gloss.Role.Cost),"targeting does not turn a discard on resolution into a cost");
            var own=Gloss.Read("Special Summon this card by banishing a monster.","sentence 1\n^ 1\nown_may 2\n\nown_by 1\nbanish 1\nmonster 0",true);
            Verify(own.Exists(w=>w.role==Gloss.Role.Summon)&&!own.Exists(w=>w.role==Gloss.Role.Cost),"summoning procedure");
            const string quick="(Nhanh, từ tay) Mỗi lượt 1 lần: bạn có thể bỏ lá này; gây 500 sát thương.";
            var terms=Gloss.Read(quick,"sentence 1\n^ 1\n+ 3\nmark 1\nquick 0\ncolon 1\nper_turn 1\n=1\nmay 1\nstep 2\ndiscard 1\nthis_card 0\ndamage 1\n=500",false);
            bool Term(string s,Gloss.Role r)=>terms.Exists(w=>w.role==r&&quick.Substring(w.start,w.end-w.start)==s);
            Verify(Term("Nhanh",Gloss.Role.Condition)&&Term("Mỗi lượt 1 lần",Gloss.Role.Limit)&&
                   Term("bỏ",Gloss.Role.Cost)&&Term("gây 500 sát thương",Gloss.Role.Effect)&&
                   !terms.Exists(w=>w.start==quick.IndexOf("bạn",StringComparison.Ordinal)),"optional action, speed, copy limit and damage");
            var side=new Side{
                units=new[]{new Fighter{id=4,hidden=true},new Fighter{id=4},new Fighter{id=5}},
                supports=new[]{new Support{id=4,hidden=true}},ground=4,groundHidden=true,hand=new[]{4}
            };
            Verify(GlossVisible(side,4,0,Zone.Unit,0)&&GlossVisible(side,4,1,Zone.Unit,1)&&
                   !GlossVisible(side,4,1,Zone.Unit,0)&&!GlossVisible(side,4,1,Zone.Unit,2)&&
                   !GlossVisible(side,4,1,Zone.Unit,-1)&&!GlossVisible(side,4,1,Zone.Back,0)&&
                   !GlossVisible(side,4,1,Zone.Hand,0)&&!GlossVisible(side,4,1,Zone.Ground,-1)&&
                   !GlossVisible(side,-1,0,Zone.None,-1),"hidden copies, wrong slot and unknown card");
        }

        IEnumerator AuditGlossaryClicks()
        {
            var ritual=new Position{ask=new Asked{kind="tribute"},chain=new[]{new Link{state="done"},new Link{state="done"}}};
            Verify(ResolvingChoice(ritual)==0,"the Ritual Spell is still resolving while choosing tributes");
            ritual.chain=Array.Empty<Link>();
            Verify(ResolvingChoice(ritual)<0,"ordinary tributes have no resolving link");
            int before=Board.rev,scale=profile.readerScale;
            string locale=DuelLanguage.Codes[DuelLanguage.Current];
            try{
                foreach(string code in new[]{"vi","en"}){
                    Verify(DuelLanguage.Select(code),"glossary language "+code);
                    for(int n=0;n<3;n++){
                        GUIReset();profile.readerScale=n;selectedId=db.Id("BD3");
                        yield return Frames(3);
                        Verify(glossDrawn&&glossLinks.Count>0&&glossLinks[0].word.role==Gloss.Role.Cost,"BD3 cost "+code+n);
                        foreach(var link in glossLinks)
                            Verify(glossArea.Contains(link.area.center)&&link.area.width>0,"term inside reader");
                        yield return HitPoint(glossLinks[0].area.center,"glossary cost");
                        Verify(glossaryOpen&&overlay==Overlay.None&&selectedId==db.Id("BD3"),"term opens without inspecting");
                        Verify(GlossPanel.y==ReaderFrame.y&&GlossPanel.yMax<=glossArea.y&&ReaderFrame.Contains(GlossClose.center)&&
                               !GlossPanel.Overlaps(RefusalArea)&&!GlossPanel.Overlaps(ChainStack(4))&&
                               !GlossPanel.Overlaps(new Rect(492,554,616,330))&&!GlossPanel.Overlaps(new Rect(12,558,254,186)),
                               "header glossary leaves text, cancel, response tray and lesson chain visible");
                        int answer=reply,at=shownRules.at;
                        var origin=glossLinks[glossIndex].area.center;
                        for(int step=0;step<=12;step++){
                            var p=Vector2.Lerp(origin,GlossClose.center,step/12f);
                            Verify(ReaderFrame.Contains(p),"continuous pointer path to Back");
                        }
                        yield return DragEvent(CardPointer.Next,GlossPanel.center);
                        Verify(glossaryOpen&&reply==answer&&shownRules.at==at&&pendingDrop==null&&carry==null&&Board.rev==before,"glossary owns scroll");
                        foreach(var point in new[]{new Vector2(ReaderFrame.x+36,ReaderFrame.y+90),
                            new Vector2(ReaderFrame.xMax-32,ReaderFrame.y+22),new Vector2(GlossPanel.xMax-18,GlossPanel.center.y)}){
                            yield return HitPoint(point,"covered thumbnail, page turn or field");
                            Verify(glossaryOpen&&overlay==Overlay.None&&shownRules.at==at&&Board.rev==before&&
                                   glossLinks[glossIndex].area.center==origin,"no inspect, page turn or field action through glossary");
                        }
                        yield return DragEvent(CardPointer.Next,new Vector2(800,700));
                        Verify(glossaryOpen&&reply==answer&&shownRules.at==at&&Board.rev==before,"outside scroll stays in glossary");
                        yield return HitPoint(new Vector2(800,700),"dismiss without playing");
                        Verify(!glossaryOpen&&reply==answer&&overlay==Overlay.None&&Board.rev==before&&selectedId==db.Id("BD3"),
                            "an outside press cannot also choose a card or command");
                        yield return HitPoint(origin,"reopen explanation");
                        Verify(glossaryOpen,"glossary can reopen");
                        yield return HitPoint(GlossClose.center,"close explanation");
                        Verify(!glossaryOpen&&overlay==Overlay.None&&Board.rev==before&&selectedId==db.Id("BD3")&&
                               shownRules.at==at&&reply==answer,"Back restores exactly the same reader");
                    }
                }
            }finally{
                GUIReset();G.Probe=noPointer;profile.readerScale=scale;DuelLanguage.Select(locale);
            }
        }
    }
}
