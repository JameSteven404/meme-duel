using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Only the tests press a board by its tag. The player reads its name.
        static readonly string[] boardTags={"S1","S2","S3"};
        // Local preferences with no shop value, replay data, or new LAN identifiers.
        void RestoreTableReview()
        {
            // RestoreThemeRights checks all seven pieces together, even on a backup.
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
            for(int i=0;i<StoneArt.DraftCount;i++)
                if(Tab(R(744+98*i,712,90,56),(i+1).ToString(),profile.catForm==i,19)){
                    ReviewChoice(profile.defaultDesk,i);return;
                }
        }

        void BoardSamples()
        {
            Text(R(392,792,173,56),"Sân mặc định",17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
            for(int i=0;i<boardTags.Length;i++){
                var r=R(572+228*i,792,220,56);
                bool selected=profile.defaultDesk==i;
                var label=boardTags[i];
                G.Place(r,label);
                if(selected)Box(r,Ivory,4);else Keycap(r,Hot(r));
                Label(r,StoneArt.BoardName(i),17,selected?Ink:Hot(r)?Ivory:Pale);
                if(Hit(r,label)){ReviewChoice(i,profile.catForm);return;}
            }
        }
    }
}
