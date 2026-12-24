using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        void StudyBoard()
        {
            stage.DrawPrints();
            if(stage.Busy||waitingForSeal){
                if(stage.Responding){
                    int id=stage.PickChainPrint();
                    if(id>=0){Inspect(id);return;}
                }
                if(!stage.FullOverlay&&!stage.Spotlight){Life(0);Life(1);}
                if(Button(R(1384,812,200,48),"Bỏ qua hiệu ứng",null,true,17))SkipStudyAnimation();
                return;
            }
            bool result=studyPart==StudyPart.Result;
            Life(0);Life(1);
            float listWidth=Mathf.Clamp(Width("Danh sách bài",18,Face.Bold)+26,96,161);
            if(Button(R(16,16,listWidth,56),"Danh sách bài",null,true,18)){StudyBack();return;}
            if(Button(R(24+listWidth,16,288-listWidth,56),"Về sảnh",null,true,18)){Home();return;}
            if(StudyTools(result))return;
            StudyBanner(result);
            if(result||StudyPhaseCommand||StudyFinding){
                if(!StudyCards(result))StudyField(result);
                return;
            }
            // A floating command is painted last and owns the pointer over the
            // field underneath it, including in the synthetic IMGUI audit.
            var anchor=StudyAnchor();
            var marker=StudyMarkerBounds(anchor);
            bool blocked=Block;
            Block=blocked||Hot(marker);
            try{
                if(StudyCards(false)||StudyField(false))return;
            }finally{Block=blocked;}
            StudyMarker(anchor,marker);
        }
        void StudyBanner(bool result)
        {
            Color line=result?Mint:studyMistake!=null&&pendingDrop==null?Rose:Sun;
            var frame=R(328,16,912,96);
            Border(frame,Ink,Alpha(line,.7f),6,2);
            Box(R(344,32,4,64),line,2);
            string title=result?"Hoàn tất bước "+(studyStep+1):StudyInstruction();
            string note=result?"Bấm nút vàng trong bảng bên phải.":pendingDrop!=null?StudyLocation():
                StudyFinding?"Bấm lá hoặc kéo đến đích":studyMistake??StudyLocation();
            Mid(R(360,20,848,48),title,32,result?Mint:Sun,Face.Bold,19);
            Mid(R(360,68,848,36),note,21,Ivory,Face.Plain,16);
        }
        bool StudyCardPanel(int id)
        {
            var focus=StudyFocus();
            if(studyPart==StudyPart.Card){
                Border(R(16,88,296,392),Panel,Thin,6);
                Text(R(32,92,264,64),db.Name(id),22,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,15);
                var face=R(89,164,150,150f*Prints.FaceH/Prints.FaceW);
                Box(Inset(face,-4),Hot(face)?Sun:Card,11);
                prints.DrawFace(face,id,7);
                if(!StudyOpensExtra&&HoldCard(face,focus.zone,0,focus.index,id))return true;
                if(Hit(face,"Chọn lá mẫu")){
                    if(StudyOpensExtra){studyExtra=true;studyMistake=null;}
                    else StudyTap(focus.zone,0,focus.index);
                    return true;
                }
                if(Hit(face,null,false,1)||Button(R(32,416,264,48),"Đọc toàn bộ",null,true,17)){
                    Inspect(id);return true;
                }
                return false;
            }
            // Show current attack/defense in the same reader as a duel, including
            // boosts after summoning. Do not create a live match selection.
            var prior=(selectedZone,selectedSide,selectedIndex);
            if(focus.zone==Zone.None&&Intended.verb!="scale"){
                int index=Source(Intended)==Zone.Unit?Intended.from:Intended.to;
                if(index>=0&&index<Board.sides[0].units.Length&&Board.sides[0].units[index].id==id)
                    focus=(Zone.Unit,0,index);
            }
            (selectedZone,selectedSide,selectedIndex)=focus;
            try{ReadOnBoard(id,true);}
            finally{(selectedZone,selectedSide,selectedIndex)=prior;}
            return Consumed;
        }
        void StudyTurn()
        {
            if(!Board.Over)return;
            var ink=Mint;var badge=R(LessonX,368,256,48);
            Border(badge,ink,Color.Lerp(ink,Ivory,.34f),10);
            Mid(R(badge.center.x-109,badge.y,218,badge.height),"ĐÃ HOÀN THÀNH",21,Ink,Face.Smash,16);
        }
        // Right of the player's deck and graveyard.
        const float LessonX=1336;
        bool StudyTools(bool result)
        {
            int id=StudyPreview();
            if(id>=0&&StudyCardPanel(id))return true;
            var topic=CurrentStudy;
            var tone=StudyColor;
            StudyTurn();
            Border(R(LessonX,424,256,460),Panel,Thin,6);
            const float x=LessonX+12,w=232;
            string progress="BÀI "+(studyPick+1).ToString("00")+"    /    BƯỚC "+(studyStep+1)+" TRÊN "+topic.turns.Length;
            Text(R(x,436,w,28),progress,17,tone,Face.Bold,TextAnchor.MiddleLeft,false,14);
            Text(R(x,464,w,60),topic.title,22,Ivory,Face.Smash,TextAnchor.MiddleLeft,true,16);
            float span=(w+4)/topic.turns.Length;
            for(int i=0;i<topic.turns.Length;i++)
                Box(R(x+span*i,532,span-4,6),i<studyStep||result&&i==studyStep?Mint:i==studyStep?Sun:Card,3);
            Text(R(x,548,w,32),result?"KẾT QUẢ":OpeningRetry?"THAO TÁC":"VÌ SAO?",18,result?Mint:OpeningRetry?Sun:Sky,Face.Bold);
            bool button=result||StudyPhaseCommand;
            Para(R(x,584,w,button?208:224),result?Exercise.result:StudyReason(),20,Ivory,Face.Plain,16);
            var command=R(x,808,w,60);
            if(result){
                string next=studyStep+1==topic.turns.Length?"XEM TỔNG KẾT":"BƯỚC TIẾP THEO";
                if(Button(command,next,Sun,true,19,true)){AdvanceStudy();return true;}
            }else if(StudyPhaseCommand){
                if(Button(command,VerbLabel(studyAction),Sun,true,20,true)){PickStudyMethod();return true;}
            }else{
                Box(R(x,824,w,1),Thin);
                bool responding=Board.active!=0&&Board.actor==0;
                string phase=responding?"Bạn có thể đáp trả":"Lượt "+Board.turn+"    /    "+Phase(Board.phase);
                Mid(R(x,832,w,36),phase,18,responding?Sun:Ivory,Face.Bold,14);
            }
            if(studyStep>0&&Button(R(16,828,136,56),"Bước trước",null,true,17)){
                StartStudy(studyStep-1,true);return true;
            }
            var secondary=studyStep>0?R(160,828,152,56):R(16,828,296,56);
            if(StudyCanTry){
                if(Button(secondary,studySolo?"Hiện gợi ý  [H]":"Ẩn gợi ý  [H]",null,true,17)){
                    studySolo=!studySolo;return true;
                }
            }else if(!StudyPhaseCommand&&(studyExtra||studyMistake!=null||studyPart!=StudyPart.Card)){
                if(Button(secondary,"Tập lại bước này",null,true,17)){RetryStudy();return true;}
            }
            return false;
        }
        static Rect StudyHandRect(int count,int index,bool marked)
        {
            // Keep the actual hand at the bottom edge. Only the requested card
            // rises, without moving any of the neighbours' pointer targets.
            float pitch=Math.Min(106f,896f/count);
            float width=Math.Min(marked?99:79,pitch-7);
            float height=width*Prints.FaceH/Prints.FaceW;
            return R(800+pitch*(index-(count-1)*.5f)-width*.5f,885-height,width,height);
        }
        Rect StudyAnchor()
        {
            var p=StudyFocus();
            if(StudyOpensExtra)return stage.Bounds(stage.Find(Zone.Extra,0));
            if(p.zone==Zone.Extra||p.zone==Zone.Hand)
                return StudyHandRect(p.zone==Zone.Extra?Board.sides[0].extra.Length:Board.sides[0].hand.Length,p.index,true);
            if(p.zone==Zone.None)return DropBounds(studyAction);
            return stage.Bounds(stage.Find(p.zone,p.side,p.index));
        }
        Rect StudyMarkerBounds(Rect anchor)
        {
            if(studyPart==StudyPart.Destination&&Aim(studyAction)==Target.Direct)
                return StrikeWords(anchor.center);
            bool command=StudyCommand||StudyOpensExtra;
            float w=command?252:167,h=command?58:39;
            // On the stone field a monster's numbers stand just outside its card. Stay off them.
            var focus=StudyFocus();
            bool monster=Stone&&focus.zone==Zone.Unit&&focus.index>=0&&!StudyOpensExtra;
            float x=Mathf.Clamp(anchor.center.x-w*.5f,315,LessonX-12-w),y=anchor.y-h-(monster&&focus.side==1?46:28);
            // Keep the turn marker visible, especially while targeting the
            // middle monster. Shared Link zones still point from above.
            float seam=stage.ToUI(Vector3.zero).y;
            if(y<seam+31&&y+h>seam-31&&x<863&&x+w>737){
                if(anchor.center.x<737)x=732-w;
                else if(anchor.center.x>863)x=868;
                else y=anchor.yMax+(monster&&focus.side==0?54:28);
            }
            return R(x,y,w,h);
        }
        static void StudyOutline(Rect r,Color color,float width)
        {
            Box(R(r.x,r.y,width,r.height),color,2);Box(R(r.xMax-width,r.y,width,r.height),color,2);
            Box(R(r.x,r.y,r.width,width),color,2);Box(R(r.x,r.yMax-width,r.width,width),color,2);
        }
        void StudyMarker(Rect anchor,Rect marker)
        {
            var p=StudyFocus();
            if(p.zone==Zone.None){
                MarkDirect(anchor.center,Hot(anchor)||Hot(marker));
                if(Hit(anchor,"Chọn linh thú")||Hit(marker,"Đánh trực tiếp"))StudyTap(Zone.None,1,-1);
                return;
            }
            bool command=StudyCommand||StudyOpensExtra;
            // The arrow points to the card, even when a wide command has to
            // be clamped away from the preview or the lesson explanation.
            bool above=marker.center.y<anchor.center.y;
            bool monster=Stone&&p.zone==Zone.Unit&&p.index>=0&&!StudyOpensExtra;
            float x=anchor.center.x,y=above?anchor.y-(monster&&p.side==1?29:11):anchor.yMax+(monster&&p.side==0?37:11);
            if(!profile.reduced)y+=2.3f*Mathf.Sin(uiTime*4f);
            float edge=y+(above?-11:11);
            Line(x-11,edge,x,y,Ink,10);Line(x+11,edge,x,y,Ink,10);
            Line(x-11,edge,x,y,Sun,6);Line(x+11,edge,x,y,Sun,6);
            if(command){
                if(StudyCommand&&HoldCard(marker,p.zone,0,p.index,studySource,false,true))return;
                if(!Button(marker,StudyOpensExtra?"Mở bộ phụ":VerbLabel(studyAction),Sun,true,21))return;
                if(StudyOpensExtra){studyExtra=true;studyMistake=null;}
                else PickStudyMethod();
                return;
            }
            bool slot=studyPart==StudyPart.Destination&&Aim(studyAction)!=Target.Unit;
            Border(marker,Hot(marker)?Ivory:Sun,Ink,8,2);
            Mid(Inset(marker,4),StudyDragLesson?"Kéo hoặc bấm":slot?"Bấm ô này":"Bấm lá này",18,Ink,Face.Bold,14);
            if(studyPart==StudyPart.Card&&HoldCard(marker,p.zone,0,p.index,studySource))return;
            if(Hit(marker,"Chỉ dẫn trên bàn"))StudyTap(p.zone,p.side,p.index);
        }
        bool StudyCards(bool result)
        {
            var zone=studyExtra?Zone.Extra:Zone.Hand;
            var ids=studyExtra?Board.sides[0].extra:Board.sides[0].hand;
            if(ids.Length==0)return false;
            var focus=StudyFocus();
            for(int i=0;i<ids.Length;i++){
                if(zone==Zone.Hand&&HiddenByDrag(i))continue;
                bool marked=!result&&!StudyFinding&&!StudyOpensExtra&&focus.zone==zone&&focus.index==i;
                var r=StudyHandRect(ids.Length,i,marked);
                bool over=Hot(r);
                if(marked||over)Box(Inset(r,-4),marked?Sun:Sky,9);
                prints.DrawFace(r,ids[i],6);
                if(!result&&!StudyFinding&&!marked&&!over)Box(r,Alpha(Ink,.35f),6);
                var tag=R(r.x+4,r.y+4,25,27);
                Box(tag,marked?Sun:Ink,5);
                Mid(tag,(i+1).ToString(),18,marked?Ink:Ivory,Face.Count);
                if(!result&&HoldCard(r,zone,0,i,ids[i]))return true;
                if(Hit(r,null,false,1)){Inspect(ids[i]);return true;}
                if(!result&&Hit(r,"Chọn "+zone+" "+i)){StudyTap(zone,0,i);return true;}
            }
            return false;
        }
        bool StudyField(bool result)
        {
            LessonSeal();
            if(Carrying||pendingDrop!=null)StudyTurn();
            var focus=StudyFocus();
            var drop=!result&&StudyDragLesson?stage.Find(Zone.Unit,0,Intended.to):null;
            foreach(var s in stage.slots){
                if(s.zone!=Zone.Unit&&s.zone!=Zone.Back&&s.zone!=Zone.Extra)continue;
                var r=stage.Bounds(s);
                bool pile=s.zone==Zone.Extra;
                bool marked=!result&&!StudyFinding&&(pile?StudyOpensExtra&&s.side==0:focus==(s.zone,s.side,s.index));
                bool paid=!result&&s.side==0&&(studyPaid&StudyBit(s.zone,s.index))!=0;
                bool over=Hot(r)&&!result;
                stage.Light(s,paid,marked||s==drop);
                if(stage.HasPreview(s))continue;
                if(!s.occupied&&(s==drop||marked&&!pile)){
                    stage.SlotCorners(s,out var tl,out var tr,out var br,out var bl);
                    var tone=s==drop?Mint:Sun;
                    Line(tl.x,tl.y,tr.x,tr.y,tone,5);Line(tr.x,tr.y,br.x,br.y,tone,5);
                    Line(br.x,br.y,bl.x,bl.y,tone,5);Line(bl.x,bl.y,tl.x,tl.y,tone,5);
                    if(s==drop){
                        var badge=R(r.center.x-45,r.center.y-26,90,52);
                        Box(badge,Ink,7);
                        Text(Inset(badge,3),"THẢ TẠI ĐÂY",16,tone,Face.Bold,TextAnchor.MiddleCenter,true,12);
                    }
                }else if(marked||paid){
                    StudyOutline(Inset(r,-2),marked?Sun:Mint,marked?5:3);
                    if(paid){
                        var tag=R(r.center.x-49,r.y+3,98,26);
                        Box(tag,Mint,5);
                        Mid(tag,"ĐÃ CHỌN",15,Ink,Face.Bold,11);
                    }
                }else if(over&&s.occupied)StudyOutline(r,Sky,2);
                if(s.zone==Zone.Unit&&s.occupied){
                    var u=Board.sides[s.side].units[s.index];
                    if(Stone)StoneStats(u,stage.PrintBounds(s,u.guard),s.side==1,stage.SlotBounds(s).width);
                    else{
                        var stat=R(r.center.x-53,r.yMax-22,106,26);
                        Box(stat,Ink,5);
                        string power=u.hidden?"THỦ ÚP":u.atk+" / "+(db.cards[u.id].style=="link"?"G"+db.cards[u.id].level:u.def.ToString());
                        Mid(stat,power,18,u.hidden?Pale:u.guard?Sky:Sun,Face.Count,12);
                    }
                }
                if(s.occupied&&s.id>=0&&!pile&&(s.side==0||!s.concealed)&&Hit(r,null,false,1)){Inspect(s.id);return true;}
                if(!result&&s.occupied&&!pile&&HoldCard(r,s.zone,s.side,s.index,s.id))return true;
                if(!result&&Hit(r,"Ô "+s.zone+" "+s.side+" "+s.index)){
                    if(pile&&s.side==0&&StudyOpensExtra){studyExtra=true;studyMistake=null;}
                    else if(pile)studyMistake=StudyLocation();
                    else StudyTap(s.zone,s.side,s.index);
                    return true;
                }
            }
            return false;
        }
    }
}
