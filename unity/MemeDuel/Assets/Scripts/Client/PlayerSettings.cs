using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        const int SettingsVersion=1;
        const float PreviewSeconds=15;
        static readonly int[] windowSizes={0,960,1120,1280,1440,1600,1920,2240,2560,3200,3840};
        static readonly int[] frameLimits={30,60,90,120,144,0};
        static readonly string[] qualityNames={"Tiết kiệm","Cân bằng","Cao"};
        static readonly string[] readerLabels={"Thường","Lớn","Rất lớn"};
        static int ReaderPointSize(int index)=>18+3*Mathf.Clamp(index,0,2);
        int settingsTab;
        int SettingsRows=>settingsTab==2?7:5;
        float SettingsTop(int row)=>Mathf.Round(240+384f*(row+.5f)/SettingsRows-24);
        bool resetPending,displayPreview,previewFullscreen,restoreFullscreen;
        int previewWidth;
        Vector2Int restorePixels,shortcutWindow;
        float previewDeadline;

        static void ValidateSettings(Profile data,bool currentFullscreen)
        {
            // A missing master gain in a pre-settings save can deserialize as
            // zero. Do not conflate that case with a deliberate zero volume.
            if(data.settingsVersion!=SettingsVersion){
                data.master=1;
                data.windowWidth=data.fpsLimit=0;
                data.graphicsQuality=2;
                data.fullscreen=currentFullscreen;
                data.settingsVersion=SettingsVersion;
            }
            data.master=float.IsFinite(data.master)?Mathf.Clamp01(data.master):1;
            data.music=float.IsFinite(data.music)?Mathf.Clamp01(data.music):.38f;
            data.effects=float.IsFinite(data.effects)?Mathf.Clamp01(data.effects):.68f;
            if(Array.IndexOf(windowSizes,data.windowWidth)<0)data.windowWidth=0;
            if(Array.IndexOf(frameLimits,data.fpsLimit)<0)data.fpsLimit=0;
            if(data.graphicsQuality<0||data.graphicsQuality>=qualityNames.Length)data.graphicsQuality=2;
            if(data.readerScale<0||data.readerScale>=readerLabels.Length)data.readerScale=0;
            data.shake=Mathf.Clamp(data.shake,0,2);
            data.defaultDesk=StoneArt.Draft(data.defaultDesk);data.catForm=StoneArt.Draft(data.catForm);
            data.skin=StoneArt.Safe(data.skin);data.stand=StoneArt.Safe(data.stand);data.ring=StoneArt.Safe(data.ring);data.print=DuelStage.SafePrint(data.print);
            if(data.neon)data.skin=DuelStage.SafePrint(data.skin);
            data.sleeve=StoneArt.Safe(data.sleeve);data.homeArt=StoneArt.Safe(data.homeArt);
            data.gate=Mathf.Clamp(data.gate,0,StoneArt.Count);
        }

        bool LiveDisplay=>!isAudit&&!Application.isEditor&&!Application.isBatchMode;
        bool CurrentFullscreen=>LiveDisplay?Screen.fullScreen:profile.fullscreen;
        void InitializePlayerSettings()
        {
            bool explicitSize=Option("-screen-width")!=null||Option("-screen-height")!=null||
                Option("-screen-fullscreen")!=null||Array.IndexOf(args,"-popupwindow")>=0;
            ValidateSettings(profile,LiveDisplay&&!explicitSize&&Screen.fullScreen);
            ApplyGraphics();
            if(LiveDisplay&&!explicitSize)SetPlayerWindow(profile.fullscreen,DisplayPixels(profile.fullscreen,profile.windowWidth));
        }

        void OpenPlayerSettings()
        {
            volumeFocus=previewIndex=0;settingsFocus=-1;
            settingsTab=page==Place.Arena||page==Place.ClipRoom?2:0;
            resetPending=false;
        }
        bool ClosePlayerSettings()
        {
            if(displayPreview){RevertDisplay();return false;}
            if(resetPending){resetPending=false;return false;}
            EndVolumeDrag();
            StopAudioPreview();
            if(profileDirty)SaveProfile();
            return true;
        }
        void TickPlayerSettings()
        {
            TickSettingsInput();
            if(overlay!=Overlay.Options)resetPending=false;
            if(displayPreview&&!isAudit&&(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter)))KeepDisplay();
            if(displayPreview&&(overlay!=Overlay.Options||Time.unscaledTime>=previewDeadline))RevertDisplay();
        }

        static (int samples,AnisotropicFiltering filter) GraphicsPreset(int level)
        {
            if(level==0)return (0,AnisotropicFiltering.Disable);
            if(level==1)return (2,AnisotropicFiltering.Enable);
            return (4,AnisotropicFiltering.ForceEnable);
        }
        static (int vsync,int target) FramePacing(int limit)=>limit==0?(1,-1):(0,limit);
        void ApplyGraphics()
        {
            stage?.SetPropDetail(profile.graphicsQuality);
            if(!LiveDisplay)return;
            // On desktop VSync takes precedence over targetFrameRate.
            var fps=FramePacing(profile.fpsLimit);
            QualitySettings.vSyncCount=fps.vsync;
            Application.targetFrameRate=fps.target;
            var preset=GraphicsPreset(profile.graphicsQuality);
            QualitySettings.antiAliasing=preset.samples;
            QualitySettings.anisotropicFiltering=preset.filter;
        }

        // Leave space for the title bar and borders, even if the taskbar
        // is on a side. Re-evaluate after moving between different monitors.
        static Vector2Int WindowRoom(int workWidth,int workHeight)=>new Vector2Int(workWidth-36,workHeight-64);
        static int WindowLimit(int workWidth,int workHeight)
        {
            var room=WindowRoom(workWidth,workHeight);
            int limit=Math.Min(room.x,room.y*16/9);
            return Math.Max(320,limit/16*16);
        }
        Vector2Int WorkArea()
        {
            if(!LiveDisplay)return new Vector2Int(1920,1032);
            var work=Screen.mainWindowDisplayInfo.workArea;
            if(work.width>0&&work.height>0)return new Vector2Int(work.width,work.height);
            var screen=Screen.currentResolution;
            return screen.width>0&&screen.height>0?new Vector2Int(screen.width,screen.height-48):new Vector2Int(1316,784);
        }
        int AvailableWidth()
        {
            var work=WorkArea();
            return WindowLimit(work.x,work.y);
        }
        Vector2Int DisplayPixels(bool full,int preferred)
        {
            if(full){
                if(!LiveDisplay)return new Vector2Int(1920,1080);
                var info=Screen.mainWindowDisplayInfo;
                if(info.width>0&&info.height>0)return new Vector2Int(info.width,info.height);
                var desktop=Screen.currentResolution;
                return new Vector2Int(desktop.width,desktop.height);
            }
            int width=Math.Min(preferred==0?1600:preferred,AvailableWidth());
            return new Vector2Int(width,width*9/16);
        }
        void SetPlayerWindow(bool full,Vector2Int size)
        {
            if(!LiveDisplay||size.x<=0||size.y<=0)return;
            var mode=full?FullScreenMode.FullScreenWindow:FullScreenMode.Windowed;
            if(Screen.fullScreenMode!=mode||Screen.width!=size.x||Screen.height!=size.y)
                Screen.SetResolution(size.x,size.y,mode);
        }
        Vector2Int RestoreWindowSize(Vector2Int prior)
        {
            // An F11 round trip should also preserve a manually resized window.
            // A monitor swap can make that exact size unusable.
            var work=WorkArea();
            var room=WindowRoom(work.x,work.y);
            if(prior.x>=640&&prior.y>=360&&prior.x<=room.x&&prior.y<=room.y)return prior;
            return DisplayPixels(false,profile.windowWidth);
        }
        void TogglePlayerFullscreen()
        {
            FinishDrag();
            EndVolumeDrag();
            resetPending=false;
            if(displayPreview){RevertDisplay();return;}
            bool full=!CurrentFullscreen;
            if(full)shortcutWindow=new Vector2Int(Screen.width,Screen.height);
            SetPlayerWindow(full,full?DisplayPixels(true,0):RestoreWindowSize(shortcutWindow));
            profile.fullscreen=full;
            SaveProfile();
        }
        // Preview is deliberately separate from the profile. Autosaves, an
        // interrupted session or switching languages cannot commit an untested mode.
        void PreviewDisplay(bool full,int width)
        {
            if(!displayPreview){
                restoreFullscreen=CurrentFullscreen;
                restorePixels=new Vector2Int(Screen.width,Screen.height);
            }
            resetPending=false;
            displayPreview=true;
            previewWidth=width;
            previewFullscreen=full;
            previewDeadline=Time.unscaledTime+PreviewSeconds;
            FinishDrag();
            SetPlayerWindow(full,DisplayPixels(full,width));
        }
        void KeepDisplay()
        {
            displayPreview=false;
            shortcutWindow=previewFullscreen&&!restoreFullscreen&&profile.windowWidth==previewWidth?restorePixels:default;
            profile.fullscreen=previewFullscreen;
            profile.windowWidth=previewWidth;
            SaveProfile();
        }
        void RevertDisplay()
        {
            if(!displayPreview)return;
            displayPreview=false;
            SetPlayerWindow(restoreFullscreen,restoreFullscreen?DisplayPixels(true,0):RestoreWindowSize(restorePixels));
        }
        void ResetSettingsTab()
        {
            resetPending=false;
            var defaults=new Profile();
            if(settingsTab==0){
                StopAudioPreview();
                profile.master=defaults.master;profile.music=defaults.music;
                profile.effects=defaults.effects;
                ApplyAudioSettings();
            }else if(settingsTab==1){
                profile.fpsLimit=defaults.fpsLimit;profile.graphicsQuality=defaults.graphicsQuality;
                ApplyGraphics();
                shortcutWindow=default;
                profile.fullscreen=defaults.fullscreen;profile.windowWidth=defaults.windowWidth;
                SetPlayerWindow(profile.fullscreen,DisplayPixels(profile.fullscreen,profile.windowWidth));
            }else{
                profile.reduced=defaults.reduced;profile.shortEffects=defaults.shortEffects;
                profile.shake=defaults.shake;profile.coach=defaults.coach;profile.stillCards=defaults.stillCards;
                profile.readerScale=defaults.readerScale;profile.untimed=defaults.untimed;
                Apply();
            }
            SaveProfile();
        }

        void SettingsTab(int index,string name)
        {
            var tab=R(320+324*index,160,312,56);
            bool active=index==settingsTab;
            Color tone=active?Ink:index==0?Mint:index==1?Sky:Sun,fill=Ivory;
            if(active)Box(tab,fill,4);else fill=Keycap(tab,Hot(tab));
            G.Place(tab,name);
            MenuSymbol(index==0?12:index==1?13:10,tab.x+44,tab.center.y,tone,fill);
            Text(R(tab.x+76,tab.y,tab.width-92,tab.height),name,19,active?Ink:Hot(tab)?Ivory:Pale,Face.Bold,TextAnchor.MiddleLeft,false,15);
            if(Hit(tab,name)&&!active)SwitchSettingsTab(index);
        }
        void SwitchSettingsTab(int index)
        {
            RevertDisplay();
            EndVolumeDrag();
            StopAudioPreview();
            resetPending=false;
            settingsTab=index;settingsFocus=-1;settingsStep=0;
        }
        // The keyboard moves over the rows of the two tabs without faders, and left or right takes the next choice.
        int settingsFocus=-1,settingsStep,settingsRow;
        readonly int[] rowPicked=new int[7];
        bool StepsHere(int by)
        {
            if(settingsStep!=by||settingsTab==0||settingsRow!=settingsFocus||Event.current.type!=EventType.Repaint)return false;
            settingsStep=0;G.Touch?.Invoke();
            return true;
        }
        Rect SettingsRow(int row,string label,float labelWidth=284)
        {
            float y=SettingsTop(row);
            settingsRow=row;
            if(settingsTab!=0&&row==settingsFocus){
                // The same mark as on a volume row.
                var tone=settingsTab==1?Sky:Sun;
                Box(R(329,y-1,942,50),Alpha(tone,.07f),5);
                Box(R(329,y+5,4,38),tone,2);
            }
            Text(R(344,y,labelWidth,48),label,19,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14);
            return SettingsRows==7?R(648,y+1,608,46):R(648,y,608,48);
        }
        // One plate at the right end tells the state, and the whole row turns it over.
        // The clips, the clock and the sound are kept by what switches them off.
        bool SettingsSwitch(int row,string label,ref bool value,bool inverted=false,bool enabled=true,string key=null)
        {
            var area=SettingsRow(row,label,740);
            var whole=R(328,area.y,944,area.height);
            var plate=R(area.xMax-108,area.center.y-20,108,40);
            bool on=enabled&&value!=inverted,hot=enabled&&Hot(whole);
            if(hot)Box(whole,Alpha(Ivory,.06f),4);
            G.Place(whole,label);
            if(key!=null)AudioKeycap(R(plate.x-48,plate.center.y-14,32,28),key,on?Pale:Sun);
            SwitchPlate(plate,on,hot,enabled);
            // A key names the row where its words are the name of a tab too.
            if(!enabled||!Hit(whole,key??label)&&!StepsHere(on?-1:1))return false;
            value=!value;
            return true;
        }
        static void SwitchPlate(Rect r,bool on,bool hot,bool enabled=true)
        {
            if(on)Box(r,Ivory,4);else Border(r,Ink,hot?Ivory:Thin,4,2);
            Mid(r,on?"Bật":"Tắt",17,on?Ink:enabled?Ivory:C(0x94a0c8),Face.Bold,12);
        }
        bool SettingsChoice(Rect area,int index,int count,string label,bool selected,bool enabled=true,int sampleSize=0,int size=17)
        {
            // Give the 24 px sample room for longer localized labels without
            // shrinking the preview below the size used by the effect reader.
            float extra=sampleSize>0?48:0;
            float step=(area.width+8-extra)/count;
            var r=R(area.x+index*step,area.y,step-8+(index==count-1?extra:0),area.height);
            bool hot=enabled&&Hot(r);
            Color ink=!enabled?selected?Mute:C(0x94a0c8):selected?Ink:hot?Ivory:Pale;
            if(selected)Box(r,enabled?Ivory:Band,4);else Keycap(r,hot,enabled);
            G.Place(r,label);
            if(sampleSize>0){
                Mid(R(r.x+4,r.y,38,r.height),sampleSize.ToString(),16,ink);
                Mid(R(r.x+50,r.y,r.width-62,r.height),label,sampleSize,ink,Face.Plain,16);
            }else{
                // Selection survives monochrome and reduced contrast.
                if(selected){
                    float x=r.x+12,y=r.center.y;
                    Line(x,y,x+4,y+4,ink,2.8f);
                    Line(x+4,y+4,x+12,y-5,ink,2.8f);
                }
                Mid(R(r.x+26,r.y,r.width-38,r.height),label,size,ink,Face.Bold,13);
            }
            if(selected)rowPicked[settingsRow]=index;
            int by=index-rowPicked[settingsRow];
            return enabled&&(Hit(r,label)||by is 1 or -1&&StepsHere(by));
        }
        string DisplayOptions()
        {
            bool full=displayPreview?previewFullscreen:CurrentFullscreen;
            int width=displayPreview?previewWidth:profile.windowWidth;
            var area=SettingsRow(0,"Chế độ hiển thị",198);
            Border(R(560,area.y+8,64,32),Ink,Thin,6);
            Mid(R(560,area.y+8,64,32),"F11",15,Sky);
            if(SettingsChoice(area,0,2,"Cửa sổ",!full)&&full)PreviewDisplay(false,width);
            if(SettingsChoice(area,1,2,"Toàn màn hình",full)&&!full)PreviewDisplay(true,width);
            area=SettingsRow(1,"Độ phân giải");
            var size=DisplayPixels(full,width);
            string dimensions=size.x+" × "+size.y;
            if(full){
                Mid(area,DuelLanguage.Exact("Độ phân giải gốc")+"   •   "+dimensions,18,Mint,Face.Bold,14);
            }else{
                int index=Array.IndexOf(windowSizes,width);
                int last=windowSizes.Length-1,limit=AvailableWidth();
                while(last>0&&windowSizes[last]>limit)last--;
                if(Arrow(R(area.x,area.y,48,48),-1,index>0)||index>0&&StepsHere(-1))PreviewDisplay(false,windowSizes[Math.Min(last,index-1)]);
                if(Arrow(R(area.xMax-48,area.y,48,48),1,index<last)||index<last&&StepsHere(1))PreviewDisplay(false,windowSizes[index+1]);
                Mid(R(area.x+60,area.y,area.width-120,area.height),width==0?DuelLanguage.Exact("Tự động")+"   •   "+dimensions:dimensions,18,Ivory,Face.Bold,14);
            }
            bool changed=false;
            area=SettingsRow(2,"Giới hạn FPS");
            for(int i=0;i<frameLimits.Length;i++){
                int target=frameLimits[i];
                if(SettingsChoice(area,i,frameLimits.Length,target==0?"VSync":target.ToString(),target==profile.fpsLimit)&&target!=profile.fpsLimit){
                    profile.fpsLimit=target;changed=true;
                }
            }
            area=SettingsRow(3,"Chất lượng đồ họa");
            for(int i=0;i<qualityNames.Length;i++){
                if(SettingsChoice(area,i,qualityNames.Length,qualityNames[i],profile.graphicsQuality==i)&&i!=profile.graphicsQuality){
                    profile.graphicsQuality=i;changed=true;
                }
            }
            if(changed){ApplyGraphics();SaveProfile();}
            area=SettingsRow(4,"Thông số hiện tại");
            int msaa=GraphicsPreset(profile.graphicsQuality).samples;
            string current=Screen.width+" × "+Screen.height;
            string quality=msaa==0?DuelLanguage.Exact("Tắt khử răng cưa"):"MSAA "+msaa+"×";
            Mid(area,current+"    /    "+quality,18,Sky,Face.Bold,14);
            return profile.fpsLimit==0?"VSync đồng bộ khung hình với màn hình. Chọn một mức FPS để tự đặt giới hạn.":
                "VSync đang tắt. Chọn Tiết kiệm để giảm tải đồ họa hoặc Cao để làm mịn cạnh lá bài.";
        }
        string DuelOptions()
        {
            bool changed=SettingsSwitch(0,"Giảm chuyển động",ref profile.reduced);
            var area=SettingsRow(1,"Triệu hồi 2D");
            if(SettingsChoice(area,0,2,"Đầy đủ",!profile.shortEffects&&!profile.reduced,!profile.reduced)&&profile.shortEffects){
                profile.shortEffects=false;changed=true;
            }
            if(SettingsChoice(area,1,2,"Rút gọn",profile.shortEffects||profile.reduced,!profile.reduced)&&!profile.shortEffects){
                profile.shortEffects=true;changed=true;
            }
            changed|=SettingsSwitch(2,"Ảnh GIF trong lá",ref profile.stillCards,true,!profile.reduced);
            area=SettingsRow(3,"Rung bàn");
            for(int i=0;i<3;i++){
                if(SettingsChoice(area,i,3,i==0?"Đầy đủ":i==1?"Nhẹ":"Tắt",i==(profile.reduced?2:profile.shake),!profile.reduced)&&profile.shake!=i){
                    profile.shake=i;changed=true;
                }
            }
            changed|=SettingsSwitch(4,"Giới hạn giờ với máy",ref profile.untimed,true);
            changed|=SettingsSwitch(5,"Gợi ý trên bàn",ref profile.coach);
            area=SettingsRow(6,"Cỡ chữ hiệu ứng");
            bool readerChanged=false;
            for(int i=0;i<readerLabels.Length;i++){
                if(SettingsChoice(area,i,readerLabels.Length,readerLabels[i],profile.readerScale==i,sampleSize:ReaderPointSize(i))&&profile.readerScale!=i){
                    profile.readerScale=i;readerChanged=true;
                }
            }
            if(changed||readerChanged)SaveProfile();
            if(changed)Apply();
            return "Giảm chuyển động sẽ tắt ánh sáng chớp, tắt rung bàn và rút gọn hiệu ứng. Tắt rung riêng vẫn giữ phần trình diễn 2D.";
        }

        void SettingsFooter(string hint)
        {
            if(Consumed)resetPending=false;
            if(displayPreview)hint="Màn hình sẽ trở về như cũ nếu bạn không xác nhận.";
            else if(resetPending)hint="Khôi phục cài đặt mặc định cho riêng mục này?";
            bool confirm=displayPreview||resetPending;
            if(confirm){
                Border(R(320,648,960,72),C(0x332f31),Sun,10);
                Diamond(352,684,8,Sun);
            }
            Text(R(confirm?376:344,648,confirm?880:912,72),hint,17,confirm?Sun:Pale,Face.Plain,TextAnchor.MiddleLeft,true,14);
            Box(R(320,736,960,1),Thin);
            if(confirm){
                if(Button(R(320,760,280,56),displayPreview?"Hoàn tác":"Hủy",null,true,18)){
                    RevertDisplay();resetPending=false;return;
                }
                if(displayPreview){
                    float seconds=Mathf.Max(0,previewDeadline-Time.unscaledTime);
                    Mid(R(608,752,384,56),Mathf.CeilToInt(seconds)+" s",24,Sun);
                    Box(R(648,809,304,6),Thin,3);
                    Box(R(648,809,304*Mathf.Clamp01(seconds/PreviewSeconds),6),Sun,3);
                }
                if(Button(R(1000,760,280,56),displayPreview?"Giữ thay đổi":"Đặt lại",Sun,true,19)){
                    if(displayPreview)KeepDisplay();else ResetSettingsTab();
                }
                return;
            }
            if(Button(R(320,760,280,56),"Đặt lại mục này",null,true,18))resetPending=true;
            if(profileDirty&&volumeDrag<0&&heldVolumeKey==KeyCode.None){
                if(Button(R(648,760,304,56),"Thử lưu lại",Sun,true,17))SaveProfile();
            }else Mid(R(616,760,368,56),Journal.ViewOnly?"Chỉ xem, không lưu":"Tự động lưu",16,Mute,Face.Plain,13);
            if(Button(R(1000,760,280,56),"Đã xong",null,true,20))ClosePopup();
        }
    }
}
