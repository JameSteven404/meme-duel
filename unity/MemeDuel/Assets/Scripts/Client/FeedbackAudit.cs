using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // The movie and QA use the same real controls and legal engine decisions.
    // Neither an impossible hand nor a made-up chain enters the film.
    internal sealed partial class DuelClient
    {
        IEnumerator FeedbackTour()
        {
            Verify(isAudit&&page==Place.Home,"private test profile");
            profile.reduced=profile.shortEffects=profile.muted=profile.stillCards=false;
            profile.neon=false;
            Apply();
            var played=new List<string>();
            audioBus.Heard=played.Add;
            Mark("Sảnh · Chọn chế độ bằng phím");
            G.Probe=noPointer;
            yield return Observe("entry",44);
            for(int n=0;n<4;n++){
                LobbyKey(KeyCode.DownArrow);
                yield return Frames(recording?21:10);
                Verify(menuFocus==n&&page==Place.Home,"direction only changes focus");
            }
            Verify(played.FindAll(e=>e=="hover").Count==4,"one short cue per deliberate focus");
            int old=played.Count;
            yield return Frames(13);
            Verify(old==played.Count,"a stationary keyboard focus is silent");
            G.Probe=Control("Cài đặt");
            yield return Frames(16);
            Verify(menuFocus<0&&played.Count==old+1&&played[old]=="hover","one dwell, keyboard yields to pointer");
            yield return Frames(14);
            Verify(played.Count==old+1,"held pointer is silent");
            G.Probe=noPointer;
            yield return Demonstrate("Cài đặt");
            Verify(settingsTab==0&&overlay==Overlay.Options,"sound panel from home");
            Mark("Âm thanh · Lật bài, triệu hồi và va chạm");
            yield return Observe("audio",48);
            foreach(var label in previewLabels){
                yield return Demonstrate(label);
                Verify(audioBus.PreviewPlaying&&previewLabels[previewIndex]==label,"preview "+label);
                yield return Observe("sample-"+previewIndex,29);
            }
            Mark("Điều chỉnh · Giữ mức riêng cho từng kênh");
            yield return Demonstrate("Hiệu ứng âm thanh");
            Verify(volumeFocus==2,"click the effects value");
            int level=Mathf.RoundToInt(profile.effects*100);
            SettingsKey(KeyCode.LeftArrow);EndVolumeDrag(true);
            yield return Observe("coarse",39);
            SettingsKey(KeyCode.RightArrow,true);EndVolumeDrag(true);
            yield return Observe("fine",36);
            Verify(Mathf.RoundToInt(profile.effects*100)==level-4,"five percent and one percent steps");
            float saved=profile.effects;
            SettingsKey(KeyCode.M);
            yield return Observe("muted",42);
            Verify(profile.muted&&!audioBus.PreviewPlaying&&!PlayAudioPreview(1),"no audition through mute");
            SettingsKey(KeyCode.M);
            Verify(!profile.muted&&profile.effects==saved,"mute retains the level");
            AdjustVolume(2,level,true);
            yield return Frames(recording?23:4);
            yield return Demonstrate("Đã xong");
            yield return Frames(recording?26:3);

            Mark("Đang trong trận · Thử tiếng khi tạm dừng");
            yield return OpeningHand();
            int initial=Board.rev;
            yield return Frames(recording?39:3);
            yield return Demonstrate("Tạm dừng");
            yield return Demonstrate("Cài đặt");
            yield return Demonstrate("Âm thanh");
            yield return Demonstrate("Triệu hồi");
            Verify(audioBus.Paused&&audioBus.PreviewPlaying&&Board.rev==initial,"preview above a frozen match");
            yield return Observe("audition",39);
            yield return Demonstrate("Đã xong");
            Verify(!audioBus.PreviewPlaying&&overlay==Overlay.Pause,"close only the preview");
            yield return Demonstrate("TIẾP TỤC");
            Verify(Board.rev==initial&&overlay==Overlay.None&&!audioBus.Paused,"resume the same decision");
            Mark("Chọn ô · Xem trước rồi xác nhận");
            yield return HitPointForFilm(CardPoint(0),"hand");
            yield return Observe("commands",37);
            int monster=Board.sides[0].hand[0];
            yield return Demonstrate("Triệu hồi thường");
            for(int i=0;i<240&&!(canPlay&&packet.view.ask.kind=="slot");i++)yield return Drawn;
            Verify(canPlay&&packet.view.ask.kind=="slot","the player chooses a free slot");
            yield return Frames(13);
            for(int i=0;i<3;i++){
                DecisionKey(KeyCode.RightArrow);
                yield return Observe("place-"+i,23);
                Verify(picked>=0&&Picks[picked].act=="slot","point at a slot, "+i);
            }
            int at=Picks[picked].n;
            yield return Frames(11);
            DecisionKey(KeyCode.Return);
            yield return Decided();
            Verify(Board.sides[0].units[at].id==monster,"keyboard placed the visible monster");
            yield return Observe("placed",32);

            Mark("Đáp trả · Kiểm tra lá trước khi dùng");
            yield return Reach("a reply in the rival's turn",Reply);
            int asked=Board.rev;
            yield return Frames(19);
            DecisionKey(KeyCode.Tab,true);
            yield return Observe("pass",41);
            Verify(picked>=0&&Picks[picked].act=="pass"&&Board.rev==asked,"pass is only focused");
            DecisionKey(KeyCode.Tab);
            yield return Observe("reply",45);
            Verify(picked>=0&&picked==faces[reply]&&Board.rev==asked,"the reply is only focused");
            int answer=picked;
            yield return Demonstrate("drawer/detail");
            Verify(overlay==Overlay.Inspect&&inspectId==Picks[answer].id,"read the focused response");
            yield return Observe("inspect",67);
            yield return Demonstrate("Quay lại");
            yield return Frames(recording?23:4);
            DecisionKey(KeyCode.Return);
            Verify(LastAnswer(asked)==answer,"the inspected choice reached the engine once");
            yield return Observe("sent",46);

            yield return HoldArrival();
            Mark("Đánh thẳng · Mướp đỡ đòn");
            yield return TimeDirect(false,1);
            if(!recording){
                yield return TimeDirect(false,.75f);
                yield return TimeDirect(false,1.5f);
                yield return TimeDirect(false,2);
                yield return TimeDirect(true,2);
                yield return TimeDirect(true,.75f);
            }
            Mark("Đòn kết liễu · Hạ điểm và khép ván");
            yield return TimeDirect(true,1);
            if(!recording){
                Step(-1);
                yield return Drawn;
                Verify(!stage.Busy&&Board.rev==clipStart&&!ReplayDone,"rewind clears the result");
            }
            audioBus.Heard=null;
            Debug.Log("AV PASS • "+clicks+" pointer presses • controls, pause, engine, replay and cues");
        }

        IEnumerator HitPointForFilm(Vector2 point,string name)
        {
            if(recording)yield return Follow(point,name,16,7);
            else yield return HitPoint(point,name);
        }
    }
}
