using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        void CheckSettingsControls()
        {
            Verify(overlay==Overlay.Options&&controls.Count>5,"settings controls");
            for(int i=0;i<controls.Count;i++){
                var item=controls[i];
                var r=item.rect;
                Verify(r.width>=44&&r.height>=44&&r.xMin>=0&&r.yMin>=0&&r.xMax<=1600&&r.yMax<=900,
                    "settings target "+item.label+" "+r);
                for(int n=0;n<i;n++){
                    var other=controls[n].rect;
                    Verify(r.xMax+5<=other.xMin||other.xMax+5<=r.xMin||r.yMax+5<=other.yMin||other.yMax+5<=r.yMin,
                        "settings spacing "+item.label+" / "+controls[n].label);
                }
            }
        }
        IEnumerator SettingsTest()
        {
            Verify(isAudit&&!LiveDisplay&&page==Place.Home,"isolated settings test");
            var original=(Screen.width,Screen.height,Screen.fullScreenMode,QualitySettings.antiAliasing,
                QualitySettings.anisotropicFiltering,QualitySettings.vSyncCount,Application.targetFrameRate);
            var old=JsonUtility.FromJson<Profile>("{\"music\":0.19,\"effects\":0.26,\"skin\":1,\"reduced\":true}");
            ValidateSettings(old,false);
            Verify(old.master==1&&old.graphicsQuality==2&&old.readerScale==0&&old.reduced&&!old.stillCards&&old.skin==1&&!old.neon&&old.stand==0&&old.ring==0&&old.music==.19f&&old.effects==.26f,
                "legacy profile retains audio levels and accessibility");
            old.master=0;ValidateSettings(old,false);
            Verify(old.master==0,"explicit zero survives reload");
            old.master=float.NaN;old.music=float.PositiveInfinity;old.effects=-1;
            old.graphicsQuality=-9;old.windowWidth=int.MaxValue;old.fpsLimit=73;old.readerScale=99;
            old.skin=StoneArt.Count;old.stand=-1;old.ring=99;old.print=-7;
            ValidateSettings(old,false);
            Verify(old.master==1&&old.music==.38f&&old.effects==0&&old.graphicsQuality==2&&old.windowWidth==0&&old.fpsLimit==0&&old.readerScale==0&&
                old.skin==0&&old.stand==0&&old.ring==0&&old.print==0,
                "invalid settings fallback");
            Verify(ReaderPointSize(0)==18&&ReaderPointSize(1)==21&&ReaderPointSize(2)==24,"three effect text sizes");
            Verify(WindowLimit(1366,728)*9/16<=664&&WindowLimit(1080,1920)<=1044,"window fits small and portrait monitors");
            Verify(FramePacing(0)==(1,-1)&&FramePacing(60)==(0,60)&&FramePacing(144)==(0,144),"desktop FPS pacing");
            Verify(GraphicsPreset(0)==(0,AnisotropicFiltering.Disable)&&GraphicsPreset(1)==(2,AnisotropicFiltering.Enable)&&
                GraphicsPreset(2)==(4,AnisotropicFiltering.ForceEnable),"three graphics presets");

            profile=new Profile{settingsVersion=SettingsVersion,unlocked=3,completed=7,home=2};
            Verify(DuelLanguage.Select("vi")&&SaveProfile(),"initial settings profile");
            Apply();
            yield return Drawn;
            yield return Press("Cài đặt");
            CheckSettingsControls();
            Snap("settings-audio");
            var tracks=controls.FindAll(c=>c.label=="Âm lượng");
            Verify(tracks.Count==3&&settingsTab==0,"three audio channels");
            var masterTrack=tracks[0].rect;
            Verify(VolumePercent(masterTrack,masterTrack.x-5)==0&&VolumePercent(masterTrack,masterTrack.xMax+5)==100,
                "slider clamps outside bounds");
            yield return HitPoint(masterTrack.center,"master 50%");
            yield return HitPoint(tracks[1].rect.center,"music 50%");
            yield return HitPoint(tracks[2].rect.center,"effects 50%");
            yield return Press("Trước");
            Verify(profile.master==.5f&&profile.music==.5f&&profile.effects==.45f&&Mathf.Approximately(audioBus.ClipGain,.225f),
                "master scales channel after arrow step");
            volumeDrag=2;
            AdjustVolume(ref profile.effects,38,false);
            AdjustVolume(ref profile.effects,40,false);
            Verify(profileDirty&&ReadProfile().effects==.45f&&Mathf.Approximately(audioBus.ClipGain,.2f),"live drag uses memory only");
            EndVolumeDrag();
            Verify(!profileDirty&&ReadProfile().effects==.4f,"drag commits on release");
            yield return Press("Tắt tiếng");
            Verify(profile.muted&&audioBus.ClipGain==0&&!controls.Exists(c=>c.label=="Lật bài"),"mute blocks preview");
            yield return Press("Nghe");
            yield return Press("Lật bài");
            Verify(!profile.muted&&Mathf.Approximately(audioBus.ClipGain,.2f),"unmute restores levels");

            yield return Press("Hiển thị");
            CheckSettingsControls();
            Snap("settings-display");
            yield return Press("Tiết kiệm");
            yield return Press("120");
            yield return Press("Sau");
            Verify(displayPreview&&previewWidth==960&&ReadProfile().windowWidth==0,"unconfirmed size excluded from profile");
            Snap("settings-preview");
            yield return Press("Giữ thay đổi");
            Verify(!displayPreview&&ReadProfile().windowWidth==960,"window size persists");
            var manual=RestoreWindowSize(new Vector2Int(1271,721));
            Verify(manual.x==1271&&manual.y==721&&RestoreWindowSize(new Vector2Int(3840,2160)).x==960,
                "F11 restores manual size and falls back on smaller displays");
            yield return Press("Toàn màn hình");
            Back();yield return Drawn;
            Verify(!displayPreview&&!profile.fullscreen&&overlay==Overlay.Options,"Esc rolls back display only");
            yield return Press("Toàn màn hình");
            previewDeadline=Time.unscaledTime-1;yield return Drawn;
            Verify(!displayPreview&&!ReadProfile().fullscreen,"unconfirmed fullscreen expires");
            yield return Press("Sau");
            ToggleScreen();yield return Drawn;
            Verify(!displayPreview&&!profile.fullscreen&&ReadProfile().windowWidth==960,"F11 safely cancels size preview");
            yield return Press("Toàn màn hình");
            yield return Press("Giữ thay đổi");
            var saved=ReadProfile();
            Verify(saved.fullscreen&&saved.windowWidth==960&&saved.fpsLimit==120&&saved.graphicsQuality==0,"graphics retained");
            ToggleScreen();yield return Drawn;
            Verify(!ReadProfile().fullscreen&&profile.windowWidth==960,"F11 preserves window size");

            yield return Press("Trận đấu");
            CheckSettingsControls();
            Snap("settings-duel");
            foreach(var choice in new[]{("Lớn",1),("Thường",0),("Rất lớn",2)}){
                yield return Press(choice.Item1);
                Verify(profile.readerScale==choice.Item2&&ReadProfile().readerScale==choice.Item2,
                    "saved effect text size "+choice.Item1);
            }
            yield return Press("Nhẹ");
            yield return Press("Rút gọn");
            // Three rows end in "Tắt". The clips have the first one, the hints the last one.
            yield return HitPoint(controls.Find(c=>c.label=="Tắt").rect.center,"clips off");
            Verify(profile.stillCards&&ReadProfile().stillCards&&profile.shake==1&&profile.coach,"saved still cards");
            yield return Press("Tắt");
            foreach(int n in new[]{2,3,1}){
                yield return Press(StoneArt.Name(n));
                Verify(profile.skin==n&&ReadProfile().skin==n,"persist theme "+n);
                if(n!=2)continue;
                yield return Press(decorNames[DuelStage.Prints2D]);
                Verify(ReadProfile().neon&&ReadProfile().skin==0,"a printed field is one of the choices");
            }
            yield return Press("Trang trí");
            Verify(page==Place.Field&&overlay==Overlay.None&&decor==DuelStage.Tables,"decorate from the settings");
            yield return Press("Mộ và vùng loại");yield return TrialStyle(DuelStage.RingName(3),true);
            yield return Press("Bệ linh thú");yield return TrialStyle(DuelStage.StandName(2),true);
            yield return Press("Quay lại");
            Verify(page==Place.Home&&overlay==Overlay.Options&&settingsTab==2,"back to the same settings");
            Verify(ReadProfile().ring==3&&ReadProfile().stand==2&&ReadProfile().skin==1,"three separate choices");
            yield return Press("Giảm");
            Verify(stage.reduced&&stage.Shake==0&&profile.shake==1&&profile.shortEffects&&!profile.coach&&profile.skin==1&&
                !controls.Exists(c=>c.label=="Nhẹ"),"reduced motion overrides shake");
            Snap("settings-reduced");
            yield return Press("Đầy đủ");
            Verify(!stage.reduced&&stage.Shake==.43f&&profile.shortEffects,"restore separate motion choices");
            yield return Press("Đặt lại mục này");
            Back();yield return Drawn;
            Verify(profile.skin==1&&profile.readerScale==2&&overlay==Overlay.Options&&!resetPending,"cancel reset");
            yield return Press("Ngôn ngữ");
            yield return Press("locale/en");
            Verify(settingsTab==2&&overlay==Overlay.Options&&profile.language=="en","language history");
            yield return Press("Đặt lại mục này");
            yield return Press("Đặt lại");
            saved=ReadProfile();
            Verify(saved.shake==0&&saved.skin==0&&saved.stand==0&&saved.ring==0&&saved.coach&&!saved.stillCards&&!saved.shortEffects&&saved.readerScale==0&&saved.master==.5f&&saved.fpsLimit==120&&
                saved.home==2&&saved.completed==7&&saved.unlocked==3&&saved.language=="en","tab-only reset");
            yield return Press("Hiển thị");
            yield return Press("Đặt lại mục này");
            yield return Press("Đặt lại");
            Verify(profile.windowWidth==0&&profile.fpsLimit==0&&profile.graphicsQuality==2&&!profile.fullscreen,"display defaults");
            yield return Press("Âm thanh");
            yield return Press("Đặt lại mục này");
            yield return Press("Đặt lại");
            Verify(profile.master==1&&profile.music==.38f&&profile.effects==.68f&&!profile.muted,"audio defaults");

            var measure=new GUIContent();
            var overflow=new SortedSet<string>();
            G.Drawn=(source,rendered,area,style)=>{
                if(G.Block||area.yMin<150||area.yMax>829||string.IsNullOrWhiteSpace(source))return;
                int sample=settingsTab==2?Array.IndexOf(readerLabels,source):-1;
                if(sample>=0&&style.fontSize!=ReaderPointSize(sample))
                    overflow.Add(DuelLanguage.Code+" / "+source+" / preview size "+style.fontSize);
                measure.text=rendered;
                float needed=style.wordWrap?style.CalcHeight(measure,area.width):style.CalcSize(measure).x;
                float room=style.wordWrap?area.height:area.width;
                if(needed>room+1.5f)overflow.Add(DuelLanguage.Code+" / "+source+" / "+rendered+" "+needed.ToString("F0")+">"+room.ToString("F0"));
            };
            try{
                foreach(string code in DuelLanguage.Codes){
                    Verify(DuelLanguage.Select(code),"settings locale "+code);
                    if(!DuelLanguage.Native){
                        foreach(string key in new[]{"Cài đặt","Âm lượng tổng","Hiển thị","Chất lượng đồ họa","Giữ thay đổi","Đặt lại mục này",
                            "Cỡ chữ hiệu ứng","Thường","Lớn","Rất lớn"})
                            Verify(DuelLanguage.Exact(key)!=key,"missing translation "+code+" / "+key);
                    }
                    foreach(string tab in new[]{"Âm thanh","Hiển thị","Trận đấu"}){
                        yield return Press(tab);
                        CheckSettingsControls();
                    }
                }
                Verify(overflow.Count==0,"settings overflow "+string.Join(" | ",overflow));
            }finally{
                G.Drawn=null;DuelLanguage.Select(profile.language);
            }
            Back();yield return Drawn;
            Verify(overlay==Overlay.None&&page==Place.Home&&!profileDirty,"Esc leaves settings");
            // A match cannot open the decoration room, so both kinds of table are in this row.
            int stops=StoneArt.Stops;
            ChooseField(2,true);StartGame(-1,true);EndDeal();yield return Drawn;
            Verify(!Stone&&stage.FieldSkin(0)==2,"a match on a printed field");
            yield return Press("Tạm dừng");yield return Press("Cài đặt");
            CheckSettingsControls();Snap("settings-in-match");
            Verify(settingsTab==2&&!controls.Exists(c=>c.label=="Trang trí"),"no way out of a match");
            yield return Press(StoneArt.Name(1));
            Verify(Stone&&profile.skin==1&&!ReadProfile().neon,"stone in the middle of a match");
            yield return NewTable();Snap("stone-in-match");
            yield return Press(decorNames[DuelStage.Prints2D]);
            Verify(!Stone&&stage.FieldSkin(0)==2&&ReadProfile().neon&&ReadProfile().skin==2,"back to the printed field of this match");
            yield return Press(StoneArt.Name(3));yield return NewTable();
            Verify(Stone&&stage.FieldSkin(0)==3&&Board.rev==0&&StoneArt.Stops==stops,"any table, no move, and no stop to paint");
            ClosePopup();Home();yield return Drawn;
            Verify(original==(Screen.width,Screen.height,Screen.fullScreenMode,QualitySettings.antiAliasing,
                QualitySettings.anisotropicFiltering,QualitySettings.vSyncCount,Application.targetFrameRate),"no display changes in QA");
        }
    }
}
