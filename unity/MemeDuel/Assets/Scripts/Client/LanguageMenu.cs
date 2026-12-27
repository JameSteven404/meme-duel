using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        Overlay languageParent;
        void LanguageButton(Rect r)
        {
            Place(r,"Ngôn ngữ");
            bool hot=Hot(r);
            Border(r,hot?C(0x2b3769):Card,hot?Ivory:Thin,4,2);
            Text(R(r.x+12,r.y,51,r.height),DuelLanguage.Code.ToUpperInvariant(),14,Mint,Face.Bold,
                TextAnchor.MiddleCenter,false,10,true);
            Box(R(r.x+68,r.y+11,1,r.height-22),Thin);
            Text(R(r.x+79,r.y,r.width-105,r.height),DuelLanguage.Names[DuelLanguage.Current],16,Ivory,Face.Bold,
                TextAnchor.MiddleLeft,false,11,true);
            Chevron(new Vector2(r.xMax-15,r.center.y),1,Mint,6);
            if(!Hit(r,"Ngôn ngữ"))return;
            // Keep the entire return path when entered from Pause > Options.
            languageParent=overlay;
            overlay=Overlay.Language;
        }
        void LeaveLanguages()
        {
            overlay=languageParent;
            languageParent=Overlay.None;
        }
        void Languages()
        {
            Sheet(R(336,104,928,688),"NGÔN NGỮ");
            for(int i=0;i<DuelLanguage.Codes.Length;i++){
                bool active=i==DuelLanguage.Current;
                var box=R(384+424*(i%2),216+88*(i/2),408,72);
                bool hot=Hot(box);
                Border(box,active?Band:hot?Lit:Card,active?Mint:hot?Ivory:Thin,10,active?2:1);
                if(active)Box(R(box.x+2,box.y+18,4,36),Mint,2);
                Text(R(box.x+22,box.y,295,72),DuelLanguage.Names[i],22,active?Mint:Ivory,Face.Bold,TextAnchor.MiddleLeft,false,15,true);
                Text(R(box.x+316,box.y,74,72),DuelLanguage.Codes[i].ToUpperInvariant(),15,active?Mint:Pale,
                    Face.Bold,TextAnchor.MiddleRight,false,12,true);
                if(!Hit(box,"locale/"+DuelLanguage.Codes[i]))continue;
                if(!DuelLanguage.Select(DuelLanguage.Codes[i])){
                    Tell("Chưa tải được ngôn ngữ này.");
                    return;
                }
                profile.language=DuelLanguage.Code;
                SaveProfile();
                LeaveLanguages();
                return;
            }
            if(Button(R(808,656,408,72),"Quay lại",null,true,19))LeaveLanguages();
        }
    }
}
