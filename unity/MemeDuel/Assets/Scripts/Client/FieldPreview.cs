using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int nearStyle,farStyle,trialPet,lastProp;
        bool fieldFromHome;
        static string FieldName(int id)=>DuelStage.FieldName(id);
        bool TableChosen(int id)=>!profile.neon&&profile.skin==id;
        string OwnField=>profile.neon?FieldName(profile.skin):StoneArt.Name(profile.skin);
        // The printed field to go back to from the stone.
        int LastPrinted=>profile.neon?profile.skin:profile.print;
        void ChooseField(int id,bool printed)
        {
            profile.print=LastPrinted;
            profile.neon=printed;profile.skin=id;
        }

        // The decoration room: one live table, four categories. A choice
        // counts at once. The rival's half on show is only for comparison.
        static readonly string[] decorNames={"Sân","Bệ linh thú","Mộ và vùng loại","Sân in"};
        static readonly Vector2[] decorAims={new Vector2(0,67),new Vector2(0,67),new Vector2(0,67),new Vector2(0,60)};
        int decor;
        Place decorFrom;
        bool decorFromSettings;
        // Never away from a match, a deck being edited or an open room.
        bool CanDecorate=>page==Place.Home||page==Place.Mascots||page==Place.Setup||page==Place.Chapters||page==Place.Academy;
        void TryField()
        {
            decorFromSettings=overlay==Overlay.Options;
            if(decorFromSettings&&!ClosePlayerSettings())return;
            decorFrom=page;
            trialPet=page==Place.Mascots?stage.studioIndex:profile.familiar;
            nearStyle=profile.skin;
            farStyle=(nearStyle+1)%DuelStage.Choices(profile.neon?DuelStage.Prints2D:DuelStage.Tables);
            spinPet=false;
            Change(Place.Field);
            OpenDecor(profile.neon?DuelStage.Prints2D:DuelStage.Tables);
        }
        void OpenDecor(int category)
        {
            decor=category;
            StopFieldDrag();
            // Only the printed fields need the other set of parts. A stand is shown on the field in use.
            UseField(category==DuelStage.Stands?!profile.neon:category!=DuelStage.Prints2D);
            stage.album=category;
            // The number of a stone means nothing among the printed fields, so take back the one in use.
            nearStyle=Stone!=profile.neon?profile.skin:DuelStage.SafePrint(nearStyle);farStyle=Stone?farStyle:DuelStage.SafePrint(farStyle);
            stage.ShowFieldPreview();
            ApplyTrial(0);
            stage.AimField(decorAims[decor].x,decorAims[decor].y);
        }
        void ApplyTrial(int seat)
        {
            StopFieldDrag();audioBus.EndProps();
            lastProp=seat*DuelStage.ObjectsPerSeat+5;
            stage.stand=profile.stand;stage.ring=profile.ring;
            stage.Dress(nearStyle,trialPet,DuelStage.PackPet(DuelStage.SafePrint(farStyle)),profile.reduced,farStyle);
            stage.AimField(stage.FieldYaw,stage.FieldTilt);
        }
        static string DecorName(int category,int i)=>category switch{
            DuelStage.Tables=>StoneArt.Name(i),DuelStage.Stands=>DuelStage.StandName(i),DuelStage.Rings=>DuelStage.RingName(i),_=>FieldName(i)};
        int DecorChosen=>decor switch{
            DuelStage.Stands=>profile.stand,DuelStage.Rings=>profile.ring,
            _=>profile.neon==(decor==DuelStage.Prints2D)?profile.skin:-1};
        void ChooseDecor(int i)
        {
            if(DecorChosen==i)return;
            if(decor==DuelStage.Stands)profile.stand=i;
            else if(decor==DuelStage.Rings)profile.ring=i;
            else ChooseField(nearStyle=i,decor==DuelStage.Prints2D);
            SaveProfile();
            ApplyTrial(0);
            if(decor==DuelStage.Stands){stage.TapSeat(0,true);audioBus.StandCue(i,0);}
        }
        void LeaveField()
        {
            stage.album=-1;
            Change(decorFrom);
            if(decorFrom==Place.Mascots)stage.studioIndex=trialPet;
            Apply();
            if(!decorFromSettings)return;
            Pop(Overlay.Options);settingsTab=2;
        }
        void FarTabs()
        {
            bool printed=!Stone;
            Border(R(276,16,948,72),C(0x080f28,.965f),C(0x405179),6);
            Box(R(291,34,4,36),Rose,2);
            Text(R(306,24,150,56),"Sân đối thủ",17,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12);
            int count=DuelStage.Choices(printed?DuelStage.Prints2D:DuelStage.Tables);
            float step=752f/count;
            for(int i=0;i<count;i++){
                string name=printed?FieldName(i):StoneArt.Name(i);
                var r=R(466+step*i,26,step-8,52);
                bool hot=Hot(r),picked=i==farStyle;
                Box(r,picked?Color.Lerp(Ink,Rose,.21f):hot?C(0x253457):C(0x121f3e),6);
                if(picked)Box(R(r.x+11,r.yMax-4,r.width-22,3),Rose,1);
                Mid(Inset(r,8),name,16,picked||hot?Ivory:Pale,Face.Bold,11);
                if(Hit(r,name)&&!picked){farStyle=i;ApplyTrial(1);}
            }
        }
        void DecorPanel()
        {
            var panel=R(1600-DuelStage.ChoicePanel+16,16,DuelStage.ChoicePanel-32,868);
            Border(panel,C(0x0a1230,.97f),C(0x405179),6,2);
            for(int i=0;i<decorNames.Length;i++)
                if(Tab(R(panel.x+12+164*(i%2),panel.y+12+56*(i/2),156,48),decorNames[i],i==decor)&&i!=decor){OpenDecor(i);return;}
            int count=DuelStage.Choices(decor);
            float step=736f/count,high=step-12;
            for(int i=0;i<count;i++){
                var r=R(panel.x+12,panel.y+132+step*i,320,high);
                string name=DecorName(decor,i);
                bool hot=Hot(r),mine=DecorChosen==i;
                Border(r,mine?C(0x10384a):hot?Lit:Night,mine?Mint:hot?Ivory:Thin,6,mine?3:2);
                // A lower tile shows the middle band of the same picture.
                var photo=R(r.x+4,r.y+4,312,high-44);
                Box(photo,C(0x1b2547));
                float shown=photo.height/128;
                if(stage.Photo(decor,i)&&Event.current.type==EventType.Repaint)GUI.DrawTextureWithTexCoords(photo,stage.Photo(decor,i),R(0,(1-shown)*.5f,1,shown),false);
                Text(R(r.x+16,r.yMax-38,mine?248:288,36),name,18,mine?Mint:hot?Ivory:Pale,Face.Bold,TextAnchor.MiddleLeft,false,13);
                if(mine)Tick(new Vector2(r.xMax-26,r.yMax-20));
                if(Hit(r,name)){ChooseDecor(i);return;}
            }
        }
        int previewHintLanguage=-1;
        string previewHint;
        void FieldPicker()
        {
            if(stage.ViewingItem){ShowcaseControls();return;}
            FarTabs();DecorPanel();
            if(Button(R(24,24,236,56),"Quay lại",null,true,18)){LeaveField();return;}
            var aim=decorAims[decor];
            bool regular=Mathf.Abs(stage.FieldYaw-aim.x)<.05f&&Mathf.Abs(stage.FieldTilt-aim.y)<.05f;
            bool toys=decor==DuelStage.Prints2D;
            // The stone table is a picture taken from the seat of a match. It only turns a little.
            if((toys||!regular)&&Button(R(24,820,236,56),regular?"Góc thấp":"Góc mặc định",null,true,17)){
                if(regular)aim=new Vector2(-19,28);
                stage.AimField(aim.x,aim.y);
            }
            if(toys&&Button(R(972,820,252,56),"Xem gần",null,true,18,true)){OpenItem(lastProp);return;}
            var label=R(276,828,toys?680:480,40);
            if(!fieldHeld){
                Box(label,C(0x050d27,.84f),6);
                if(previewHintLanguage!=DuelLanguage.Current){
                    previewHintLanguage=DuelLanguage.Current;
                    previewHint=DuelLanguage.Display("Chạm vào đồ trang trí để thử")+"   •   "+DuelLanguage.Display("Kéo để xoay");
                }
                if(toys)Text(Inset(label,8),DuelLanguage.Display(stage.SceneryName(lastProp))+"   •   "+previewHint,15,Pale,Face.Bold,TextAnchor.MiddleLeft,false,11,true);
                else Mid(Inset(label,8),"Kéo để xoay góc nhìn",15,Pale,Face.Bold,11);
            }
            PreviewGesture(Mouse.x>=1600-DuelStage.ChoicePanel||Mouse.y<96||Mouse.y>=812&&(Mouse.x<268||Mouse.x>964&&toys)||label.Contains(Mouse));
        }
        void OpenItem(int key)
        {
            StopFieldDrag();audioBus.EndProps();lastProp=key;
            stage.ViewProp(key);
        }
        void EndLook()
        {
            StopFieldDrag();audioBus.EndProps();stage.CloseItem();
        }
        void CycleItem(int move)
        {
            int range=nearStyle==farStyle?DuelStage.ObjectsPerSeat:DuelStage.ObjectCount;
            OpenItem((stage.ViewKey+move+range)%range);
        }
        void StepDecor(int move)=>ChooseDecor((DecorChosen+move+(DecorChosen<0&&move<0?1:0)+DuelStage.Choices(decor))%DuelStage.Choices(decor));
        void FieldKeys()
        {
            if(!stage.ViewingItem){
                if(Input.GetKeyDown(KeyCode.DownArrow))StepDecor(1);
                else if(Input.GetKeyDown(KeyCode.UpArrow))StepDecor(-1);
                else if(Input.GetKeyDown(KeyCode.RightArrow)||Input.GetKeyDown(KeyCode.Tab))OpenDecor((decor+1)%4);
                else if(Input.GetKeyDown(KeyCode.LeftArrow))OpenDecor((decor+3)%4);
                else if(Input.GetKeyDown(KeyCode.Return))LeaveField();
                else if(Input.GetKeyDown(KeyCode.Space)&&decor==DuelStage.Prints2D)OpenItem(lastProp);
                else if(Input.GetKeyDown(KeyCode.Home))stage.AimField(decorAims[decor].x,decorAims[decor].y);
                else if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.D))
                    stage.AimField(stage.FieldYaw+Time.unscaledDeltaTime*(Input.GetKey(KeyCode.A)?-48:48),stage.FieldTilt);
                return;
            }
            if(Input.GetKeyDown(KeyCode.LeftArrow))CycleItem(-1);
            if(Input.GetKeyDown(KeyCode.RightArrow))CycleItem(1);
            if(Input.GetKeyDown(KeyCode.Space))StrikeProp(stage.ViewKey,0);
            if(Input.GetKeyDown(KeyCode.Home))stage.AimItem(-16,34);
        }
        void ShowcaseControls()
        {
            int key=stage.ViewKey,side=key/DuelStage.ObjectsPerSeat;
            int style=side==0?nearStyle:farStyle;
            var accent=DuelStage.Accent(style,side);
            if(Button(R(34,32,232,54),"Trở về sân",null,true,18)){EndLook();return;}
            if(Button(R(1334,32,232,54),"Góc mặc định",null,true,17))stage.AimItem(-16,34);
            Mid(R(385,23,830,37),FieldName(style),20,Color.Lerp(accent,Ivory,.28f),Face.Bold,14);
            Mid(R(343,61,914,68),stage.SceneryName(key),43,Ivory,Face.Smash,23);
            if(Arrow(R(93,402,72,87),-1)){CycleItem(-1);return;}
            if(Arrow(R(1435,402,72,87),1)){CycleItem(1);return;}
            Box(R(561,723,478,76),C(0x070e26,.87f),14);
            int count=nearStyle==farStyle?DuelStage.ObjectsPerSeat:DuelStage.ObjectCount;
            for(int k=0;k<count;k++){
                float x=800+(k-(count-1)*.5f)*29;
                int seat=k/DuelStage.ObjectsPerSeat;
                var r=R(x-14,727,28,34);
                bool active=k==key%count;
                var col=DuelStage.Accent(seat==0?nearStyle:farStyle,seat);
                Diamond(x,744,active?15:Hot(r)?11:8,active?col:Hot(r)?Ivory:Steel);
                if(Hit(r,"gallery/"+k)){OpenItem(k);return;}
            }
            Mid(R(571,756,458,36),"Kéo để xoay góc nhìn",17,Ivory,Face.Bold);
            if(Button(R(657,807,286,60),"Phát lại",accent,true,22))StrikeProp(key,0);
            PreviewGesture(Mouse.y<126||Mouse.y>=726||Mouse.x<183||Mouse.x>1417);
        }
    }
}
