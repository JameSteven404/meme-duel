using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly string[] boardTags={"S1","S2","S3"},catTags={"M1","M2","M3"};
        // Stable comparison labels match the folder of screenshots. They are local
        // preferences with no shop value, replay data, or new LAN identifiers.
        void RestoreTableReview()
        {
            // An older development build used this slot for an unreleased
            // tile sample. A legacy save must not grant the colourful field.
            if(!DuelStage.AllDecor&&!profile.neon&&profile.skin==StoneArt.Meme){
                try{
                    if(!Sets.Has(StoneArt.Meme,(int)ThemePart.Field,CardAlbum.Read(),profile.completed))profile.skin=0;
                }catch(Exception e){Debug.LogWarning(e.Message);profile.skin=0;}
            }
            StoneArt.SetBoardOption(profile.defaultDesk);
            DuelFamiliar.SetCatOption(profile.catForm);
        }
        void ReviewChoice(int desk,int cat)
        {
            if(profile.catForm==cat&&profile.defaultDesk==desk)return;
            bool dirty=profileDirty;
            int oldCat=profile.catForm,oldDesk=profile.defaultDesk;
            profile.catForm=cat;
            profile.defaultDesk=desk;
            if(!SaveProfile()){
                profile.catForm=oldCat;profile.defaultDesk=oldDesk;
                profileDirty=dirty;
                return;
            }
            Apply();
            if(oldCat!=cat&&page==Place.Mascots)CueMate(stage.studioIndex,"tap");
        }

        void CatSamples()
        {
            Text(R(589,712,149,56),"Dáng mèo",17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
            for(int i=0;i<catTags.Length;i++)
                if(Tab(R(744+98*i,712,90,56),catTags[i],profile.catForm==i,19)){
                    ReviewChoice(profile.defaultDesk,i);return;
                }
        }

        void BoardSamples()
        {
            Text(R(392,792,173,56),"Sân mặc định",17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
            for(int i=0;i<boardTags.Length;i++){
                var r=R(572+228*i,792,220,56);
                bool selected=profile.defaultDesk==i;
                var ink=i==0?Mint:i==1?C(0xffbf89):C(0xddb0ff);
                var label=boardTags[i];
                G.Place(r,label);
                Border(r,selected?Color.Lerp(Ink,ink,.20f):Hot(r)?Lit:C(0x101629),selected?ink:Thin,5,2);
                Mid(R(r.x+3,r.y,55,56),label,18,ink,Face.Bold);
                Box(R(r.x+57,r.y+14,2,28),Alpha(ink,.42f));
                Text(R(r.x+70,r.y,141,56),StoneArt.BoardName(i),16,selected||Hot(r)?Ivory:Pale,
                    Face.Bold,TextAnchor.MiddleLeft,false,12);
                if(Hit(r,label)){ReviewChoice(i,profile.catForm);return;}
            }
        }
    }
}
