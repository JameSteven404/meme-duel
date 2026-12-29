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
        IEnumerator CheckAudioInput()
        {
            Snap("settings-audio-muted");
            Verify(volumeFocus==2&&!previewOpen&&!audioBus.PreviewPlaying,"mute stops the preview");
            yield return Press("Âm nhạc");
            Verify(volumeFocus==1&&profile.music==.5f&&!profileDirty&&!previewOpen,"click percentage focuses without moving");
            yield return Press("Hiệu ứng âm thanh");
            var amount=controls.Find(c=>c.label=="Hiệu ứng âm thanh").rect;
            var bar=controls.FindLast(c=>c.label=="Âm lượng").rect;
            float from=amount.center.x;
            BeginVolumeDrag(2,bar,from,true,false);
            MoveVolumeDrag(bar,from+12,false);
            Verify(profile.effects==.43f&&ReadProfile().effects==.4f&&!previewOpen,"relative drag, live in memory");
            MoveVolumeDrag(bar,-50,false);
            Verify(profile.effects==0&&ReadProfile().effects==.4f,"drag beyond the left edge keeps its channel");
            MoveVolumeDrag(bar,from+52,true);
            Verify(!profileDirty&&ReadProfile().effects==.53f&&volumeDrag<0&&!previewOpen,"release outside the readout saves once, still muted");
            MoveVolumeDrag(bar,from+80,true);
            Verify(profile.effects==.53f,"stray second release ignored");
            BeginVolumeDrag(2,bar,from,true,false);
            MoveVolumeDrag(bar,from-52,true);
            Verify(profile.effects==.4f&&!profileDirty,"restore effects by dragging left");
            SettingsKey(KeyCode.Alpha2);
            SettingsKey(KeyCode.LeftArrow,true);
            StepVolume(true);StepVolume(false);
            Verify(profileDirty&&profile.effects==.33f&&ReadProfile().effects==.4f&&audioBus.ClipGain==0,
                "held arrows update the muted slider without writing each step");
            EndVolumeDrag(true);
            Verify(!profileDirty&&ReadProfile().effects==.33f&&!previewOpen,"silent commit on release");
            SettingsKey(KeyCode.RightArrow);StepVolume(true);StepVolume(true);
            EndVolumeDrag(true);
            Verify(profile.effects==.4f&&!previewOpen&&ReadProfile().muted,"fine and coarse steps keep mute");
            yield return Press("M");
            yield return Press("Lật bài");
            Verify(!profile.muted&&Mathf.Approximately(audioBus.ClipGain,.2f)&&previewOpen&&previewIndex==0,"unmute restores levels");
            SettingsKey(KeyCode.DownArrow);
            Verify(volumeFocus==0,"keyboard follows mouse selection");
            SettingsKey(KeyCode.UpArrow);
            Verify(volumeFocus==2,"reverse navigation");
            SettingsKey(KeyCode.M);
            Verify(!previewOpen&&ReadProfile().muted&&!audioBus.PreviewPlaying,"keyboard mute cuts the sample");
            SettingsKey(KeyCode.M);
            Verify(!ReadProfile().muted&&Mathf.Approximately(audioBus.ClipGain,.2f),"keyboard unmute restores gain");
            foreach(int row in new[]{0,2}){
                AdjustVolume(row,0,true);
                yield return Drawn;
                SettingsKey(KeyCode.Alpha3);
                Verify(!previewOpen&&!audioBus.PreviewPlaying&&!controls.Exists(c=>Array.IndexOf(previewLabels,c.label)>=0)&&
                    LevelAt(row)==0&&audioBus.ClipGain==0,"zero volume blocks mouse and keyboard previews "+row);
                AdjustVolume(row,row==0?50:40,true);
            }
            Verify(previewOpen&&previewIndex==0,"test one sample when effects are restored");
            SettingsKey(KeyCode.Keypad2);
            Verify(previewIndex==1&&audioBus.PreviewPlaying,"numpad preview");
            yield return Drawn;
            yield return Press("Va chạm");
            Verify(previewIndex==2&&audioBus.PreviewPlaying,"independent impact preview");
            SettingsKey(KeyCode.Tab);
            SettingsKey(KeyCode.M);SettingsKey(KeyCode.Alpha1);
            Verify(settingsTab==1&&!profile.muted&&!previewOpen&&!audioBus.PreviewPlaying,"outside audio no sample or hotkeys");
            SettingsKey(KeyCode.Tab,true);
            Verify(settingsTab==0&&ReadProfile().effects==.4f,"Shift+Tab returns to audio");
            yield return Drawn;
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
            Verify(ReaderPointSize(0)==20&&ReaderPointSize(1)==23&&ReaderPointSize(2)==26&&ReaderPointSize(0)*1.2f>=24,
                "three effect text sizes, at least 24 px at 1920 × 1080");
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
            AdjustVolume(2,38,false);
            AdjustVolume(2,40,false);
            Verify(profileDirty&&ReadProfile().effects==.45f&&Mathf.Approximately(audioBus.ClipGain,.2f),"live drag uses memory only");
            EndVolumeDrag();
            Verify(!profileDirty&&ReadProfile().effects==.4f,"drag commits on release");
            yield return Press("M");
            Verify(profile.muted&&audioBus.ClipGain==0&&!controls.Exists(c=>c.label=="Lật bài"),"mute blocks preview");
            yield return CheckAudioInput();

            yield return Press("Hiển thị");
            CheckSettingsControls();
            Snap("settings-display");
            yield return Press("Tiết kiệm");
            yield return Press("120");
            yield return Press("Sau");
            Verify(displayPreview&&previewWidth==960&&ReadProfile().windowWidth==0,"unconfirmed size excluded from profile");
            SettingsKey(KeyCode.Tab);
            Verify(settingsTab==1&&displayPreview,"tab cannot accept or dismiss a screen preview");
            Snap("settings-preview");
            yield return Press("Giữ thay đổi");
            Verify(!displayPreview&&ReadProfile().windowWidth==960,"window size persists");
            var manual=RestoreWindowSize(new Vector2Int(1271,721));
            Verify(manual.x==1271&&manual.y==721&&RestoreWindowSize(new Vector2Int(3840,2160)).x==960,
                "F11 restores manual size and falls back on smaller displays");
            Verify(RestoreWindowSize(new Vector2Int(1800,800))==new Vector2Int(1800,800),"a low and wide window keeps its size");
            int quality=profile.graphicsQuality,pace=System.Array.IndexOf(frameLimits,profile.fpsLimit);
            for(int k=0;k<4;k++)SettingsKey(KeyCode.DownArrow);
            Verify(settingsFocus==3,"the arrows reach the last row that can change");
            SettingsKey(KeyCode.RightArrow);yield return Drawn;yield return Drawn;
            Verify(profile.graphicsQuality==quality+1&&settingsStep==0,"right takes the next choice once");
            SettingsKey(KeyCode.LeftArrow);yield return Drawn;yield return Drawn;
            Verify(profile.graphicsQuality==quality&&frameLimits[pace]==profile.fpsLimit,"left goes back and touches no other row");
            Snap("settings-keys");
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
            SettingsKey(KeyCode.DownArrow);SettingsKey(KeyCode.RightArrow);yield return Drawn;yield return Drawn;
            Verify(settingsFocus==0&&ReadProfile().reduced,"right turns a switch on");
            SettingsKey(KeyCode.RightArrow);yield return Drawn;yield return Drawn;
            Verify(profile.reduced,"right leaves it on");
            SettingsKey(KeyCode.LeftArrow);yield return Drawn;yield return Drawn;
            Verify(!ReadProfile().reduced,"left turns it off");
            foreach(var choice in new[]{("Lớn",1),("Thường",0),("Rất lớn",2)}){
                yield return Press(choice.Item1);
                Verify(profile.readerScale==choice.Item2&&ReadProfile().readerScale==choice.Item2,
                    "saved effect text size "+choice.Item1);
            }
            yield return Press("Nhẹ");
            yield return Press("Rút gọn");
            yield return Press("Ảnh GIF trong lá");
            Verify(profile.stillCards&&ReadProfile().stillCards&&profile.shake==1&&profile.coach,"saved still cards");
            yield return Press("Gợi ý trên bàn");
            yield return Press("Giới hạn giờ với máy");
            Verify(profile.untimed&&ReadProfile().untimed,"saved without a clock");
            yield return Press("Giảm chuyển động");
            Verify(stage.reduced&&stage.Shake==0&&profile.shake==1&&profile.shortEffects&&!profile.coach&&
                !controls.Exists(c=>c.label is "Nhẹ" or "Ảnh GIF trong lá"),"reduced motion overrides shake");
            Snap("settings-reduced");
            yield return Press("Giảm chuyển động");
            Verify(!stage.reduced&&stage.Shake==.43f&&profile.shortEffects,"restore separate motion choices");
            yield return Press("Đặt lại mục này");
            Back();yield return Drawn;
            Verify(profile.untimed&&profile.readerScale==2&&overlay==Overlay.Options&&!resetPending,"cancel reset");
            yield return Press("Ngôn ngữ");
            yield return Press("locale/en");
            Verify(settingsTab==2&&overlay==Overlay.Options&&profile.language=="en","language history");
            yield return Press("Đặt lại mục này");
            yield return Press("Đặt lại");
            saved=ReadProfile();
            Verify(saved.shake==0&&saved.coach&&!saved.untimed&&!saved.stillCards&&!saved.shortEffects&&saved.readerScale==0&&saved.master==.5f&&saved.fpsLimit==120&&
                saved.home==2&&saved.completed==7&&saved.unlocked==3&&saved.language=="en","tab-only reset");
            yield return Press("Hiển thị");
            yield return Press("Đặt lại mục này");
            yield return Press("Đặt lại");
            Verify(profile.windowWidth==0&&profile.fpsLimit==0&&profile.graphicsQuality==2&&!profile.fullscreen,"display defaults");
            yield return Press("Âm thanh");
            SettingsKey(KeyCode.M);
            yield return Press("Đặt lại mục này");
            SettingsKey(KeyCode.M);
            Verify(profile.muted&&resetPending,"confirmation blocks sound hotkeys");
            yield return Press("Đặt lại");
            Verify(ReadProfile().muted&&audioBus.ClipGain==0,"reset levels without unexpected sound");
            SettingsKey(KeyCode.M);
            Verify(profile.master==1&&profile.music==.38f&&profile.effects==.68f&&!profile.muted,"audio defaults");

            var measure=new GUIContent();
            var overflow=new SortedSet<string>();
            bool credited=false;
            G.Drawn=(source,rendered,area,style)=>{
                credited|=source==SoundCredit;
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
                            "Cỡ chữ hiệu ứng","Thường","Lớn","Rất lớn",AudioKeyHint,ReadoutHint,"Va chạm",
                            "Tăng âm lượng tổng để nghe thử.","Tăng âm lượng hiệu ứng để nghe thử."})
                            Verify(DuelLanguage.Exact(key)!=key,"missing translation "+code+" / "+key);
                    }
                    foreach(string tab in new[]{"Âm thanh","Hiển thị","Trận đấu"}){
                        yield return Press(tab);
                        CheckSettingsControls();
                        if(settingsTab==0){
                            if(code is "de" or "ja" or "ko" or "zh-Hans" or "zh-Hant")Snap("settings-audio-"+code);
                            G.Probe=controls.Find(c=>c.label=="Hiệu ứng âm thanh").rect.center;
                            yield return Drawn;
                            if(DuelLanguage.Native)Snap("settings-audio-value");
                            G.Probe=noPointer;
                            // The hint and disabled controls depend on which gain is zero.
                            profile.master=0;yield return Drawn;
                            profile.master=1;profile.effects=0;yield return Drawn;
                            profile.effects=.68f;profile.muted=true;yield return Drawn;
                            profile.muted=false;yield return Drawn;
                        }
                    }
                }
                Verify(overflow.Count==0,"settings overflow "+string.Join(" | ",overflow));
                Verify(credited,"the makers of the sound are named");
            }finally{
                G.Drawn=null;DuelLanguage.Select(profile.language);
            }
            Back();yield return Drawn;
            Verify(overlay==Overlay.None&&page==Place.Home&&!profileDirty,"Esc leaves settings");
            StartGame(-1,true);EndDeal();yield return Drawn;
            yield return Press("Tạm dừng");yield return Press("Cài đặt");
            CheckSettingsControls();Snap("settings-in-match");
            SettingsKey(KeyCode.Tab);
            DuelLanguage.Select("vi");yield return Drawn;
            yield return Press("Triệu hồi");
            Verify(settingsTab==0&&audioBus.Paused&&previewIndex==1&&audioBus.PreviewPlaying,
                "the summon sample plays while the match stays paused");
            CheckSettingsControls();Snap("settings-audio-paused");
            ClosePopup();
            Verify(overlay==Overlay.Pause&&!audioBus.PreviewPlaying&&!previewOpen,"leaving settings ends the preview only");
            DuelLanguage.Select(profile.language);Home();yield return Drawn;
            Verify(original==(Screen.width,Screen.height,Screen.fullScreenMode,QualitySettings.antiAliasing,
                QualitySettings.anisotropicFiltering,QualitySettings.vSyncCount,Application.targetFrameRate),"no display changes in QA");
        }
    }
}
