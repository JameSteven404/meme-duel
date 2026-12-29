using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A control never fabricates an action. It only names one that the Rust engine offered.
    internal sealed partial class DuelClient
    {
        // The answers that the chosen card can give.
        readonly List<int> methods=new List<int>();
        int moveGroup,selectedSide,selectedIndex,selectedId=-2,picked=-1;
        Zone selectedZone=Zone.None;
        bool hasChoice=>selectedZone!=Zone.None||picked>=0;
        int inspectId,pileSide,pilePage,logPage,helpPage;
        bool showAllPrints;
        Overlay inspectParent;
        Zone pileZone;
        bool isHint;
        int At(Zone z,int side,int i)
        {
            var p=Board.sides[side];
            switch(z){
                case Zone.Unit:return p.units[i].id;
                case Zone.Hand:return p.hand[i];
                case Zone.Back:return p.supports[i].id;
                case Zone.Ground:return p.ground;
                case Zone.Extra:return p.extra[i];
                case Zone.Grave:return p.grave[i];
                case Zone.Out:return p.@out[i];
                default:return -2;
            }
        }
        int Verb(string verb)
        {
            for(int n=0;n<Board.actions.Length;n++)if(Board.actions[n].verb==verb)return n;
            return -1;
        }
        // A pile answers for all its cards.
        static int Within(Zone z,int index)=>z==Zone.Extra||z==Zone.Grave||z==Zone.Out?-1:index;
        // A lesson refuses every other move, so it lights only the card of the move that it teaches.
        bool Taught(Zone z,int index)=>!studying||(uint)packet.hint<(uint)Picks.Length&&Offers(packet.hint,z,0,Within(z,index));
        // What the tray holds is lit where it lies too.
        bool Usable(Zone z,int index)=>FreeTurn?Taught(z,index)&&FirstPick(z,0,Within(z,index))>=0:
            DrawerOpen&&Faced&&faces.Exists(i=>Offers(i,z,0,Within(z,index)));
        // Two kinds of light: one for a card with an effect to use now, one for a card that can only be played.
        bool Activates(Zone z,int index)
        {
            if(FreeTurn?!Taught(z,index):!DrawerOpen)return false;
            for(int i=0;i<Picks.Length;i++)if(Picks[i].act=="activate"&&Offers(i,z,0,Within(z,index)))return true;
            return false;
        }
        Color PlayTone(Zone z,int index)=>Activates(z,index)?EffectLight:Mint;
        float RimPulse=>profile.reduced?.95f:.82f+.18f*Mathf.Sin(uiTime*3.4f);
        void GUIReset()
        {
            pendingDrop=null;stage?.ClearPreview();
            selectedZone=Zone.None;selectedId=-2;selectedSide=0;selectedIndex=-1;
            methods.Clear();moveGroup=0;picked=-1;isHint=false;phaseMenu=null;
            inspectParent=Overlay.None;logPage=0;
        }
        void Hint(){if(human)Suggest();}
        void Select(Zone z,int side,int index,int specific=-1)
        {
            GUIReset();
            selectedZone=z;selectedSide=side;selectedIndex=index;
            selectedId=At(z,side,index);
            if(human&&side==0)Commands(z,index,specific);
        }
        void SetMethod(int index,int preference=-1)
        {
            if(preference<0)isHint=false;
            moveGroup=index;picked=methods[index];
        }
        static string UnitLabel(int j)=>j>=5?"Ô chung "+(j==5?"trái":"phải"):"Ô quái "+(j+1);
        void Inspect(int id)
        {
            if(id<0){Tell("Lá đang úp. Nội dung chưa được công khai.");return;}
            seeSource=false;inspectId=id;inspectParent=overlay;overlay=Overlay.Inspect;
        }
        void OpenPile(int side,Zone zone)
        {
            if(zone==Zone.Deck&&side==0&&!isReview&&StartingList!=null){ViewStartingList();return;}
            if(zone==Zone.Deck){Tell("Bộ chính còn "+Board.sides[side].deck+" lá. Thứ tự rút được giữ kín.");return;}
            if(zone==Zone.Extra&&side==1){Tell("Bộ phụ của đối thủ đang úp.");return;}
            showAllPrints=false;pilePage=0;pileZone=zone;pileSide=side;Pop(Overlay.Pile);
        }
        void SelectOrUse(Zone z,int side,int index)
        {
            if(Touch(z,side,index))return;
            int id=At(z,side,index);
            if(id==-2){GUIReset();return;}
            if(id<0){Tell("Đối thủ đang úp lá này.");return;}
            if(isReview||!human||side!=0){Inspect(id);return;}
            if(selectedZone==z&&selectedSide==side&&selectedIndex==index)GUIReset();
            else Select(z,side,index);
        }
    }
}
