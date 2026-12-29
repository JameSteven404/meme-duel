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
            Tell(full?"Đã trang bị cả sân và linh thú.":"Đã chọn "+Names[i]+".",2.25f,local:true);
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
                // Register the close-up before the test pointer moves here.
                // Hit still requires a live, unconsumed click inside the view.
                if(Hit(rect,"Thử "+Names[which],true)){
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
            var ink=hot?Ivory:chosen?color:Color.Lerp(color,Color.white,.5f);
            // A mate that is already chosen is a fact and no key.
            if(chosen)Box(r,Color.Lerp(Panel,color,.12f),4);else Keycap(r,hot);
            float x=r.x+21,w=r.width-66;
            Text(R(x,r.y+6,w,26),label,18,ink,Face.Smash,TextAnchor.MiddleLeft,false,13);
            Text(R(x,r.y+31,w,21),sub,14,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,11);
            if(chosen)Diamond(r.xMax-27,r.center.y,12,ink);
            else Chevron(new Vector2(r.xMax-27,r.center.y),1,ink,10);
            return !chosen&&Hit(target,label);
        }
        AlbumLedger wardrobeBook;
        int[] wardrobeLook;
        int WardrobePet=>wardrobeLook?[(int)ThemePart.Pet]??profile.familiar;
        int WardrobeStand=>wardrobeLook?[(int)ThemePart.Stand]??profile.stand;
        int WardrobeSkin=>wardrobeLook?[(int)ThemePart.Field]??profile.skin;
        string WardrobeField=>wardrobeLook==null?OwnField:StoneArt.Name(StoneArt.Shown(WardrobeSkin));
        void BeginWardrobe()
        {
            wardrobeLook=null;wardrobeBook=null;
            // Try the deck selected in Setup, even before the first match.
            // ChooseThemePet still checks the latest receipts under the lock.
            if(!AllDecor){
                try{
                    wardrobeBook=CardAlbum.Read();
                    wardrobeLook=DeckOutfit(LookDeck(wardrobeFromSetup),profile,wardrobeBook);
                }catch(System.Exception e){Debug.LogWarning(e.Message);}
                stage.stand=StoneArt.Shown(WardrobeStand);
            }
            stage.studioIndex=WardrobePet;
        }
        string PetHint(int style)
        {
            const int pet=(int)ThemePart.Pet;
            if(AllDecor)return "Dùng riêng linh thú";
            if(style>=Sets.sets.Length)return "Chỉ xem thử";
            var item=Sets.sets[style];
            if(Sets.Has(style,pet,wardrobeBook,profile.completed))return "Dùng riêng linh thú";
            if(item.chapter[pet]!=0)return ChapterLock(item.chapter[pet]);
            if(wardrobeBook==null)return "Bộ chủ đề";
            return DuelLanguage.Display("Bộ chủ đề")+"   ·   "+item.price[pet]+" "+DuelLanguage.Display("Cá khô");
        }
        void Wardrobe()
        {
            Header("LINH THÚ",true);
            if(page!=Place.Mascots)return;
            int which=stage.studioIndex,current=WardrobePet;
            bool pack=which>=DuelFamiliar.Originals;
            bool single=stage.CloseMate;
            int style=stage.SampleStyle(which);
            if(Tab(R(48,136,160,48),"Ban đầu",!pack)&&pack){
                TryMate(current<DuelFamiliar.Originals?current:0);return;
            }
            if(Tab(R(216,136,160,48),AllDecor?"Bộ sân":"Bốn bạn khác",pack)&&!pack){
                TryMate(current>=DuelFamiliar.Originals?current:PackPet(DuelStage.SafePrint(WardrobeSkin)));return;
            }
            if(Button(R(1304,136,248,48),single?"Về danh sách":"Xem gần",null,true,17,true)){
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
                Text(R(1240,492,288,36),pack&&AllDecor&&!stage.FieldStand?FieldName(which-DuelFamiliar.Originals):WardrobeField,20,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13);
                Text(R(1240,529,288,35),StandName(style),17,Pale,Face.Plain,TextAnchor.MiddleLeft,false,13);
                if(Button(R(1240,586,288,48),"Thử bệ",null,true,17))TryStand(which);
                if(Button(R(48,576,328,48),stage.MateElevation<34?"Góc trên sân":"Góc mặc định",null,true,16)){
                    spinPet=false;stage.AimMate(0,stage.MateElevation<34?60:14.3f);
                }
                Mid(R(48,624,328,48),"Kéo để xoay góc nhìn",16,Pale,Face.Bold,12);
                Mid(R(511,139,578,48),"Bấm vào linh thú hoặc bệ để thử",17,Pale,Face.Bold,12);
            }else{
                Mid(R(410,123,780,61),Names[which].ToUpperInvariant(),41,Pet(which),Face.Smash);
                Mid(R(388,181,824,36),PetNotes[which],18,Ivory,Face.Plain,12);
                Right(R(1192,192,360,40),"Bấm vào linh thú hoặc bệ để thử",15,Pale,Face.Bold,12);
            }
            for(int slot=0;slot<4;slot++){
                int i=slot+stage.GroupStart;
                float x=single?216:stage.StudioPos(i).x;
                if(!single&&Hit(R(x-164,239,328,363),"Thử "+Names[i],true)){
                    if(stage.OnSampleStand(i,Mouse))TryStand(i);
                    else TryMate(i);
                    return;
                }
                Rect chip=single?R(48,248+slot*80,328,64):R(x-127,613,254,43);
                string label=Names[i]+(i==current?"   • Đang dùng":"");
                if(Tab(chip,label,which==i)){TryMate(i);return;}
                if(!single)
                    Mid(R(x-158,656,316,31),pack&&AllDecor?FieldName(i-DuelFamiliar.Originals):StandName(style),15,
                        which==i?Pet(i):Pale,Face.Bold,12);
            }
            Box(R(48,696,1504,2),Thin);
            if(Arrow(R(48,712,48,56),-1))petCue=(petCue+Motions.Length-1)%Motions.Length;
            if(Button(R(104,712,216,56),CueNames[petCue],null,true,17))CueMate(which,Motions[petCue]);
            if(Arrow(R(328,712,48,56),1))petCue=(petCue+1)%Motions.Length;
            if(Button(R(392,712,176,56),spinPet?"Dừng xoay":"Xoay 360°",null,!profile.reduced))spinPet=!spinPet;
            if(pack&&AllDecor){
                int ownStyle=which-DuelFamiliar.Originals;
                bool equipped=profile.familiar==which&&profile.neon&&profile.skin==ownStyle&&profile.stand==DuelStage.DockOf(ownStyle);
                string setName=Names[which]+"   ·   "+DuelLanguage.Display(FieldName(ownStyle));
                if(MateAction(R(584,712,448,56),equipped?"Đang dùng trọn bộ":"Dùng trọn bộ",setName,Sun,equipped)){
                    Equip(which,true);return;
                }
            }else CatSamples();
            bool chosen=which==current;
            bool preview=!AllDecor&&!chosen&&which>=Sets.sets.Length;
            string sole=chosen?DuelLanguage.Display(WardrobeField)+"   ·   "+DuelLanguage.Display(StandName(StoneArt.Shown(WardrobeStand))):
                preview?Names[which]:PetHint(which);
            bool locked=!AllDecor&&!chosen&&!preview&&!Sets.Has(which,(int)ThemePart.Pet,wardrobeBook,profile.completed);
            string action=chosen?"ĐANG ĐỒNG HÀNH":preview?"Chỉ xem thử":locked?"Xem cách mở":"CHỌN "+Names[which].ToUpperInvariant();
            if(MateAction(R(1048,712,504,56),action,sole,preview?Pale:locked?Sun:Mint,chosen||preview))
                Equip(which,false);
            if(Button(R(1264,792,288,56),"Đấu tự do",null,true,18,true)){GoSetup(wardrobeFromSetup?curatedMatch:OpenVerified);return;}
            if(!AllDecor){
                if(Button(R(48,792,320,56),"Bộ chủ đề",null,true,18,true)){OpenThemes();return;}
                BoardSamples();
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
