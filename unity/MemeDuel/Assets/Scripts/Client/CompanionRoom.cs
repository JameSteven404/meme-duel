using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool mateHeld,mateDragged;
        Vector2 mateStart,mateAngles;

        void CycleMate(int direction)
        {
            int offset=stage.GroupStart;
            TryMate(offset+(stage.studioIndex-offset+direction+4)%4);
        }
        void TryMate(int i)
        {
            spinPet=mateHeld=false;
            stage.spin=0;stage.studioIndex=i;
            CueMate(i,"tap");
        }
        void CueMate(int i,string cue)
        {
            if(stage.Outfit)return;
            stage.Preview(i,cue);
            float x=stage.CloseMate?0:(stage.StudioPos(i).x-800)/800;
            if(cue=="damage")audioBus.Cue("companion",i);
            else if(cue=="summon"||cue=="win"||cue=="tap")audioBus.MateCue(i,x);
            else audioBus.StandCue(stage.SampleStyle(i),x);
        }
        void Equip(int i,bool full)
        {
            if(!AllDecor){ChooseThemePet(i);return;}
            if(full){ChooseField(i-DuelFamiliar.Originals,true);profile.stand=DuelStage.DockOf(profile.skin);}
            if(stage.CloseMate&&i>=DuelFamiliar.Originals)stage.MatchStand(!full);
            profile.familiar=i;
            CueMate(i,"win");
            Apply();if(!SaveProfile())return;
            Tell(full?"Đã trang bị cả sân và linh thú.":"Đã chọn "+Names[i]+".",2.25f);
        }
        void TryStand(int i)
        {
            stage.TapSample(i);
            audioBus.StandCue(stage.SampleStyle(i),stage.CloseMate?0:(stage.StudioPos(i).x-800)/800);
        }
        void DragMate(Vector2 cursor)
        {
            var offset=cursor-mateStart;
            if(!mateDragged&&offset.sqrMagnitude<DragThresholdSq)return;
            mateDragged=true;spinPet=false;
            stage.AimMate(mateAngles.x+offset.x*.46f,mateAngles.y-offset.y*.21f);
        }
        void CloseGesture(int which)
        {
            var rect=R(405,123,790,560);
            var ev=Event.current;
            bool available=Hot(rect)&&!Consumed;
            if(Probe.HasValue){
                if(available&&Hit(rect,"Thử "+Names[which],true)){
                    if(stage.OnSampleStand(which,Mouse))TryStand(which);
                    else CueMate(which,"tap");
                }
                return;
            }
            if(!Inside||Block||ev.type==EventType.Ignore||ev.type==EventType.MouseLeaveWindow)mateHeld=false;
            if(mateHeld&&ev.type==EventType.MouseDrag&&ev.button==0){
                DragMate(Mouse);ev.Use();ConsumePointer();
            }else if(mateHeld&&ev.rawType==EventType.MouseUp&&ev.button==0){
                DragMate(Mouse);
                if(!mateDragged&&available){
                    if(stage.OnSampleStand(which,Mouse))TryStand(which);
                    else CueMate(which,"tap");
                }
                mateHeld=false;
                if(ev.type!=EventType.Used)ev.Use();
                ConsumePointer();
            }else if(ev.type==EventType.MouseDown&&ev.button==0&&available){
                mateStart=Mouse;mateAngles=new Vector2(stage.spin,stage.MateElevation);
                mateHeld=true;mateDragged=false;ev.Use();ConsumePointer();
            }
        }

        static bool MateAction(Rect target,string label,string sub,Color color,bool chosen)
        {
            var r=target;
            bool hot=!chosen&&Hot(target);
            var ink=hot?Ivory:color;
            Border(r,Color.Lerp(C(0x101629),color,hot?.24f:.12f),hot?Ivory:color,4,2);
            float x=r.x+21,w=r.width-66;
            Text(R(x,r.y+6,w,26),label,18,ink,Face.Smash,TextAnchor.MiddleLeft,false,13);
            Text(R(x,r.y+31,w,21),sub,14,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,11);
            if(chosen)Diamond(r.xMax-27,r.center.y,12,ink);
            else Chevron(new Vector2(r.xMax-27,r.center.y),1,ink,10);
            return !chosen&&Hit(target,label);
        }
        void Wardrobe()
        {
            Header("LINH THÚ",true);
            if(page!=Place.Mascots)return;
            int which=stage.studioIndex;
            bool pack=which>=DuelFamiliar.Originals;
            bool single=stage.CloseMate;
            int style=stage.SampleStyle(which);
            if(Tab(R(48,136,160,48),"Ban đầu",!pack)&&pack){
                TryMate(profile.familiar<DuelFamiliar.Originals?profile.familiar:0);return;
            }
            if(Tab(R(216,136,160,48),AllDecor?"Bộ sân":"Bốn bạn khác",pack)&&!pack){
                TryMate(profile.familiar>=DuelFamiliar.Originals?profile.familiar:PackPet(DuelStage.SafePrint(profile.skin)));return;
            }
            if(!stage.Outfit&&Button(R(1304,136,248,48),single?"Về danh sách":"Xem gần",null,true,17,true)){
                mateHeld=spinPet=false;stage.InspectMate(!single);return;
            }
            if(single){
                CloseGesture(which);
                var badge=Pet(which);
                Border(R(1216,224,336,440),C(0x0a1734,.95f),C(0x344e78),15);
                Box(R(1240,249,48,5),badge,2);
                Text(R(1240,265,288,63),Names[which].ToUpperInvariant(),39,badge,Face.Smash,TextAnchor.MiddleLeft,false,22);
                Text(R(1240,335,288,85),PetNotes[which],18,Ivory,Face.Plain,TextAnchor.UpperLeft,true,13);
                Box(R(1240,425,288,2),Thin);
                if(pack&&AllDecor){
                    if(Tab(R(1240,440,140,40),"Theo bộ",!stage.FieldStand))stage.MatchStand(false);
                    if(Tab(R(1388,440,140,40),"Bệ của bạn",stage.FieldStand))stage.MatchStand(true);
                }else Text(R(1240,440,288,40),"Bệ trưng bày",17,Pale,Face.Bold);
                Text(R(1240,492,288,36),pack&&AllDecor&&!stage.FieldStand?FieldName(which-DuelFamiliar.Originals):OwnField,20,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13);
                Text(R(1240,529,288,35),StandName(style),17,Pale,Face.Plain,TextAnchor.MiddleLeft,false,13);
                if(Button(R(1240,586,288,48),"Thử bệ",null,true,17))TryStand(which);
                if(Button(R(48,576,328,48),stage.MateElevation<34?"Góc trên sân":"Góc mặc định",null,true,16)){
                    spinPet=false;stage.AimMate(0,stage.MateElevation<34?60:14.3f);
                }
                Mid(R(48,624,328,48),"Kéo để xoay góc nhìn",16,Pale,Face.Bold,12);
                Mid(R(511,139,578,48),"Bấm vào linh thú hoặc bệ để thử",17,Pale,Face.Bold,12);
            }else{
                Mid(R(410,123,780,61),(stage.Outfit?HeroNames[which]:Names[which]).ToUpperInvariant(),41,Pet(which),Face.Smash);
                Mid(R(388,181,824,36),stage.Outfit?"Mẫu trưng bày 3D của "+Names[which]:PetNotes[which],18,Ivory,Face.Plain,12);
                if(!stage.Outfit)Right(R(1192,192,360,40),"Bấm vào linh thú hoặc bệ để thử",15,Pale,Face.Bold,12);
            }
            for(int slot=0;slot<4;slot++){
                int i=slot+stage.GroupStart;
                float x=single?216:stage.Outfit?344+slot*304:stage.StudioPos(i).x;
                if(!single&&!stage.Outfit&&Hit(R(x-164,239,328,363),"Thử "+Names[i],true)){
                    if(stage.OnSampleStand(i,Mouse))TryStand(i);
                    else TryMate(i);
                    return;
                }
                Rect chip=single?R(48,248+slot*80,328,64):R(x-127,613,254,43);
                string label=Names[i]+(i==profile.familiar?"   • Đang dùng":"");
                if(Tab(chip,label,which==i)){TryMate(i);return;}
                if(!single&&!stage.Outfit)
                    Mid(R(x-158,656,316,31),pack&&AllDecor?FieldName(i-DuelFamiliar.Originals):StandName(style),15,
                        which==i?Pet(i):Pale,Face.Bold,12);
            }
            Box(R(48,696,1504,2),Thin);
            if(!stage.Outfit){
                if(Arrow(R(48,712,48,56),-1))petCue=(petCue+Motions.Length-1)%Motions.Length;
                if(Button(R(104,712,216,56),CueNames[petCue],null,true,17))CueMate(which,Motions[petCue]);
                if(Arrow(R(328,712,48,56),1))petCue=(petCue+1)%Motions.Length;
            }else Mid(R(48,712,328,56),"TRANG PHỤC 3D",19,Pale);
            if(Button(R(392,712,176,56),spinPet?"Dừng xoay":"Xoay 360°",null,!profile.reduced))spinPet=!spinPet;
            if(pack&&AllDecor){
                int ownStyle=which-DuelFamiliar.Originals;
                bool equipped=profile.familiar==which&&profile.neon&&profile.skin==ownStyle&&profile.stand==DuelStage.DockOf(ownStyle);
                string setName=Names[which]+"   ·   "+DuelLanguage.Display(FieldName(ownStyle));
                if(MateAction(R(584,712,448,56),equipped?"Đang dùng trọn bộ":"Dùng trọn bộ",setName,Sun,equipped)){
                    Equip(which,true);return;
                }
            }else if(!pack&&Button(R(584,712,448,56),stage.Outfit?"Bốn linh thú":"Xem trang phục 3D")){
                mateHeld=spinPet=false;stage.ShowOutfit(!stage.Outfit);
            }
            bool chosen=which==profile.familiar;
            string sole=chosen?DuelLanguage.Display(OwnField)+"   ·   "+DuelLanguage.Display(StandName(StoneArt.Shown(profile.stand))):"Dùng riêng linh thú";
            if(MateAction(R(1048,712,504,56),chosen?"ĐANG ĐỒNG HÀNH":"CHỌN "+Names[which].ToUpperInvariant(),sole,Mint,chosen))
                Equip(which,false);
            if(Button(R(1264,792,288,56),"Đấu tự do",null,true,18,true)){GoSetup(wardrobeFromSetup?curatedMatch:OpenVerified);return;}
            if(!AllDecor){
                if(Button(R(48,792,320,56),"Bộ chủ đề",null,true,18,true))OpenThemes();
                return;
            }
            Text(R(48,792,176,56),"NỬA SÂN BẠN",17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
            for(int i=0;i<=StoneArt.Count;i++){
                bool printed=i==StoneArt.Count;
                float step=740f/(StoneArt.Count+1);
                if(Tab(R(232+i*step,792,step-8,56),printed?"Sân in":StoneArt.Name(i),printed?profile.neon:TableChosen(i))){
                    ChooseField(printed?LastPrinted:i,printed);Apply();
                    SaveProfile();
                }
            }
            if(Button(R(984,792,264,56),"Xem thử sân",Sky,true,18))TryField();
        }
    }
}
