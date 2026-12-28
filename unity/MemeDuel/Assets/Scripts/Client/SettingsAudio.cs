using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly string[] previewLabels={"Lật bài","Triệu hồi","Va chạm"};
        static readonly string[] previewCues={"flip","summon","slam"};
        const string AudioKeyHint="Tab đổi mục. Lên, xuống chọn kênh. Trái, phải chỉnh 5%, giữ Shift để chỉnh 1%.";
        const string ReadoutHint="Bấm vào số % để chọn kênh. Kéo ngang trên số để chỉnh từng 1%.";
        bool dragByValue;
        float levelStartX;
        int levelStartPercent;
        int volumeFocus,volumeDrag=-1,editedVolume=-1,previewIndex;
        KeyCode heldVolumeKey;
        float nextVolumeStep;
        bool previewOpen;
        bool CanSample=>!profile.muted&&profile.master>0&&profile.effects>0;

        void ApplyAudioSettings()
        {
            float gain=profile.muted?0:profile.master;
            if(!CanSample)StopAudioPreview();
            audioBus.SetVolume(gain*profile.music,gain*profile.effects);
        }
        void StopAudioPreview()
        {
            if(previewOpen)audioBus.StopPreview();
            previewOpen=false;
        }
        bool PlayAudioPreview(int index)
        {
            // Sample the effect by itself, even while the match is paused.
            if(overlay!=Overlay.Options||settingsTab!=0||!CanSample)return false;
            if(!audioBus.Preview(previewCues[index],inWardrobe:page==Place.Mascots))return false;
            previewIndex=index;
            previewOpen=true;
            return true;
        }

        static int VolumePercent(Rect track,float x)=>Mathf.RoundToInt(100*Mathf.Clamp01((x-track.x)/track.width));
        float LevelAt(int row)=>row==0?profile.master:row==1?profile.music:profile.effects;
        void AdjustVolume(int row,int percent,bool commit)
        {
            float next=Mathf.Clamp(percent,0,100)/100f;
            volumeFocus=row;
            if(next!=LevelAt(row)){
                if(row==0)profile.master=next;
                else if(row==1)profile.music=next;
                else profile.effects=next;
                editedVolume=row;
                profileDirty=true;
                ApplyAudioSettings();
            }
            if(commit)EndVolumeDrag(true);
        }
        void BeginVolumeDrag(int row,Rect track,float x,bool byValue,bool click)
        {
            // The bar sets a position. The percentage works like a dial:
            // clicking it just focuses this channel, dragging starts at its old value.
            volumeFocus=volumeDrag=row;
            dragByValue=byValue;
            levelStartX=x;
            levelStartPercent=Mathf.RoundToInt(LevelAt(row)*100);
            MoveVolumeDrag(track,x,click);
        }
        void MoveVolumeDrag(Rect track,float x,bool release)
        {
            if(volumeDrag<0)return;
            int next=dragByValue?levelStartPercent+Mathf.RoundToInt((x-levelStartX)/4f):VolumePercent(track,x);
            if(!dragByValue||next!=levelStartPercent||editedVolume>=0)AdjustVolume(volumeDrag,next,false);
            if(release)EndVolumeDrag(true);
        }
        void EndVolumeDrag(bool listen=false)
        {
            // One save per drag or held arrow. Never make a sound on focus
            // loss, tab changes, or a click at the exact current value.
            int row=editedVolume;
            volumeDrag=editedVolume=-1;
            dragByValue=false;
            heldVolumeKey=KeyCode.None;
            if(row<0)return;
            if(profileDirty)SaveProfile();
            if(listen&&(row==2||row==0&&profile.music==0))PlayAudioPreview(previewIndex);
        }
        void StepVolume(bool fine)
        {
            int amount=(heldVolumeKey==KeyCode.LeftArrow?-1:1)*(fine?1:5);
            AdjustVolume(volumeFocus,Mathf.RoundToInt(LevelAt(volumeFocus)*100)+amount,false);
        }
        void SettingsKey(KeyCode key,bool shift=false)
        {
            if(overlay!=Overlay.Options||resetPending||displayPreview||volumeDrag>=0)return;
            if(key==KeyCode.Tab){
                SwitchSettingsTab((settingsTab+(shift?2:1))%3);
                return;
            }
            if(settingsTab!=0){
                // The last row of the display tab only shows numbers.
                int rows=settingsTab==1?4:7;
                if(key==KeyCode.DownArrow)settingsFocus=(settingsFocus+1)%rows;
                else if(key==KeyCode.UpArrow)settingsFocus=(Mathf.Max(settingsFocus,0)+rows-1)%rows;
                else if(key is KeyCode.LeftArrow or KeyCode.RightArrow)settingsStep=key==KeyCode.LeftArrow?-1:1;
                return;
            }
            EndVolumeDrag();
            switch(key){
                case KeyCode.UpArrow:volumeFocus=(volumeFocus+2)%3;break;
                case KeyCode.DownArrow:volumeFocus=(volumeFocus+1)%3;break;
                case KeyCode.LeftArrow:case KeyCode.RightArrow:
                    heldVolumeKey=key;
                    StepVolume(shift);
                    nextVolumeStep=Time.unscaledTime+.36f;
                    break;
                case KeyCode.M:
                    profile.muted=!profile.muted;
                    ApplyAudioSettings();SaveProfile();break;
                case KeyCode.Alpha1:case KeyCode.Keypad1:PlayAudioPreview(0);break;
                case KeyCode.Alpha2:case KeyCode.Keypad2:PlayAudioPreview(1);break;
                case KeyCode.Alpha3:case KeyCode.Keypad3:PlayAudioPreview(2);break;
            }
        }
        static readonly KeyCode[] settingsKeys={
            KeyCode.Tab,KeyCode.M,KeyCode.UpArrow,KeyCode.DownArrow,KeyCode.LeftArrow,KeyCode.RightArrow,
            KeyCode.Alpha1,KeyCode.Alpha2,KeyCode.Alpha3,KeyCode.Keypad1,KeyCode.Keypad2,KeyCode.Keypad3
        };
        void TickSettingsInput()
        {
            if(overlay!=Overlay.Options||resetPending||displayPreview||!isAudit&&!Application.isFocused){
                if(volumeDrag>=0||heldVolumeKey!=KeyCode.None)EndVolumeDrag();
                if(previewOpen)StopAudioPreview();
                return;
            }
            if(volumeDrag>=0&&!Input.GetMouseButton(0)&&!Input.GetMouseButtonUp(0))EndVolumeDrag();
            if(isAudit||volumeDrag>=0)return;
            if(Input.GetMouseButtonDown(0)||Input.GetKeyDown(KeyCode.Escape)||Input.GetKeyDown(KeyCode.F11)||
               Input.GetKey(KeyCode.LeftControl)||Input.GetKey(KeyCode.RightControl)||Input.GetKey(KeyCode.LeftAlt)||Input.GetKey(KeyCode.RightAlt)){
                if(heldVolumeKey!=KeyCode.None)EndVolumeDrag();
                return;
            }
            bool shift=Input.GetKey(KeyCode.LeftShift)||Input.GetKey(KeyCode.RightShift);
            foreach(var key in settingsKeys)if(Input.GetKeyDown(key)){SettingsKey(key,shift);return;}
            if(heldVolumeKey==KeyCode.None)return;
            if(!Input.GetKey(heldVolumeKey))EndVolumeDrag(true);
            else if(Time.unscaledTime>=nextVolumeStep){
                StepVolume(shift);
                nextVolumeStep=Time.unscaledTime+.09f;
            }
        }

        static void LevelIcon(int row,float x,float y,Color color,bool silent)
        {
            if(Event.current.type!=EventType.Repaint)return;
            if(row==0){
                Box(R(x-14,y-5,7,10),color,2);
                Line(x-8,y-4,x,y-12,color,3);Line(x-8,y+4,x,y+12,color,3);
                Line(x,y-13,x,y+13,color,3);
                if(!silent){
                    Line(x+6,y-5,x+8,y,color,2.6f);Line(x+8,y,x+6,y+5,color,2.6f);
                    Line(x+11,y-9,x+15,y,color,2.6f);Line(x+15,y,x+11,y+9,color,2.6f);
                }
            }else if(row==1){
                Box(R(x-12,y+4,10,8),color,4);Box(R(x+3,y+1,10,8),color,4);
                Line(x-3,y+8,x-3,y-9,color,3);Line(x+12,y+5,x+12,y-12,color,3);
                Line(x-4,y-8,x+13,y-11,color,5);
            }else{
                for(int i=-2;i<=2;i++){
                    float h=i==0?6:i==-1?12:i==1?10:3;
                    Box(R(x+i*6-2,y-h,4,h*2),color,2);
                }
            }
            if(silent){
                Line(x-12,y+13,x+14,y-13,Ink,7);
                Line(x-12,y+13,x+14,y-13,color,3);
            }
        }

        static bool VolumeStepButton(Rect area,bool add,bool enabled)
        {
            string label=add?"Sau":"Trước";
            G.Place(area,label);
            bool hot=enabled&&Hot(area);
            Border(area,!enabled?C(0x121830):hot?Band:Card,!enabled?C(0x2b3558):hot?Ivory:Thin,4,2);
            var p=area.center;
            Box(R(p.x-9,p.y-1.5f,18,3),enabled?Ivory:Steel,1.5f);
            if(add)Box(R(p.x-1.5f,p.y-9,3,18),enabled?Ivory:Steel,1.5f);
            return enabled&&Hit(area,label,true);
        }
        static void AudioKeycap(Rect r,string label,Color accent)
        {
            Border(r,Ink,Alpha(accent,.7f),5,2);
            Mid(r,label,16,accent);
        }
        void PreviewButton(Rect r,int index)
        {
            string label=previewLabels[index];
            G.Place(r,label);
            bool live=previewOpen&&previewIndex==index&&audioBus.PreviewPlaying;
            bool hot=CanSample&&Hot(r);
            Color tint=CanSample?Violet:Steel;
            Color fill=live?C(0x39285c):hot?Band:CanSample?Card:C(0x121830);
            Border(r,fill,hot?Ivory:live?Violet:CanSample?Thin:C(0x2b3558),5,2);
            if(live)MenuSymbol(12,r.x+28,r.center.y,tint,fill);
            else AudioKeycap(R(r.x+12,r.y+10,28,28),index==0?"1":index==1?"2":"3",tint);
            Text(R(r.x+48,r.y+2,r.width-60,r.height-4),label,17,CanSample?Ivory:Mute,Face.Bold,TextAnchor.MiddleCenter,true,13);
            if(CanSample&&Hit(r,label,true))PlayAudioPreview(index);
        }
        string SoundOptions()
        {
            bool readout=Volume(0,"Âm lượng tổng");
            readout|=Volume(1,"Âm nhạc");
            readout|=Volume(2,"Hiệu ứng âm thanh");
            var area=SettingsRow(3,"Âm thanh",230);
            AudioKeycap(R(area.x-56,area.y+10,32,28),"M",profile.muted?Sun:Pale);
            bool unmute=SettingsChoice(area,0,2,"Nghe",!profile.muted);
            bool mute=SettingsChoice(area,1,2,"Tắt tiếng",profile.muted);
            if(unmute&&profile.muted||mute&&!profile.muted){
                profile.muted=!profile.muted;
                ApplyAudioSettings();SaveProfile();
            }
            area=SettingsRow(4,"Nghe thử hiệu ứng");
            float step=(area.width+8)/3;
            for(int i=0;i<3;i++)PreviewButton(R(area.x+i*step,area.y,step-8,48),i);
            const string credits="Nhạc: ACE Music. Nhạc cụ trong tiếng động: MS Basic (MuseScore)";
            area=SettingsRow(5,"Nguồn âm thanh");
            if(Event.current.type==EventType.Repaint)
                Text(area,credits,18,Sky,Face.Plain,TextAnchor.MiddleCenter,Width(credits,15)>area.width-4,14);
            if(readout)return ReadoutHint;
            if(profile.muted)return "Đang tắt tiếng. Chọn Nghe để dùng lại các mức âm lượng trên.";
            if(profile.master==0)return profile.effects==0?"Tăng âm lượng tổng và hiệu ứng để nghe thử.":"Tăng âm lượng tổng để nghe thử.";
            if(profile.effects==0)return "Tăng âm lượng hiệu ứng để nghe thử.";
            return AudioKeyHint;
        }
    }
}
