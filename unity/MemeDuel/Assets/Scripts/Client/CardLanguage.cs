using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        // Use the print's native coordinates. The JPEG, edited square,
        // foil, numbers and Link arrows stay untouched.
        // The print is Vietnamese, so that language needs no cover.
        internal static string TypeLabel(Entry e)
        {
            switch(e.style){
                case "normal":return e.kind=="monster"?"Quái thường":e.kind=="trap"?"Bẫy thường":"Phép thường";
                case "quickplay":return "Phép nhanh";
                case "continuous":return e.kind=="trap"?"Bẫy liên tục":"Phép liên tục";
                case "field":return "Phép sân";
                case "equip":return "Phép trang bị";
                case "counter":return "Bẫy phản công";
                case "fusion":return "Quái dung hợp";
                case "synchro":return "Quái đồng bộ";
                case "link":return "Quái Link";
                case "xyz":return "Quái Xyz";
                case "ritual":return e.kind=="monster"?"Quái nghi lễ":"Phép nghi lễ";
                default:return "Quái hiệu ứng";
            }
        }
        internal static int BandColor(Entry e)=>Tones(e).light;
        static (int light,int strip) Tones(Entry e)
        {
            if(e.kind=="spell")return (0x66c9b8,0x07312c);
            if(e.kind=="trap")return (0xe38aab,0x3c0e22);
            int type=Array.IndexOf(framed,e.scale>0?"pendulum":e.style);
            return type>=0?(SummonNames.Band[type],SummonNames.Strip[type]):e.style=="normal"?(0xd6c7a4,0x30291d):(0xe6b06a,0x3f2309);
        }
        static readonly string[] framed={"fusion","synchro","xyz","ritual","link","pendulum"};
        // The place of the name on the print, and the same place without a name. print.mjs makes one per frame.
        static readonly Rect plate=R(39,27,546,90);
        readonly Dictionary<string,Texture2D> plates=new Dictionary<string,Texture2D>();
        Texture2D Plate(Entry e)
        {
            string frame=e.kind!="monster"?e.kind:e.scale>0?"spam":e.style;
            if(plates.TryGetValue(frame,out var found)&&found)return found;
            // Read as a picture: the interface shader brings it back to display colours, like the print itself.
            var blank=new Texture2D(2,2,TextureFormat.RGB24,true){name="Title plate "+frame,wrapMode=TextureWrapMode.Clamp};
            var file=Resources.Load<TextAsset>("Studio/plate-"+frame);
            if(file){blank.LoadImage(file.bytes,true);Resources.UnloadAsset(file);}
            return plates[frame]=blank;
        }
        void DrawTitle(Entry e,Color ink,Color low)
        {
            var color=GUI.color;
            GUI.color=Shown(color);
            GUI.DrawTexture(plate,Plate(e));
            GUI.color=color;
            string name=DuelLanguage.CardName(e.Name);
            var place=R(44,29,528,86);
            Text(R(place.x,place.y+3,place.width,place.height),name,43,low,Face.Title,TextAnchor.MiddleLeft,true,18,true);
            Text(place,name,43,ink,Face.Title,TextAnchor.MiddleLeft,true,18,true);
        }
        public void DrawCardLanguage(Rect bounds,int id,float opacity=1f)
        {
            if(id<0||id>=library.cards.Length||bounds.width<90||opacity<.95f||
               Event.current.type!=EventType.Repaint||DuelLanguage.Native)return;
            var old=GUI.matrix;
            GUI.matrix=old*Matrix4x4.TRS(bounds.position,Quaternion.identity,new Vector3(bounds.width/FaceW,bounds.height/FaceH,1));
            try{
                Entry e=library.cards[id];
                var tones=Tones(e);
                Color ink=C(0x231a12,opacity),cream=C(0xfff6e2,opacity),band=C(tones.light,opacity),strip=C(tones.strip,opacity);
                DrawTitle(e,cream,strip);
                if(e.style=="link"||e.style=="xyz"){
                    Box(R(606,39,70,21),strip);
                    string metric=e.style=="xyz"?DuelLanguage.Exact("Hạng"):DuelLanguage.Exact("Link 1").Split(' ')[0];
                    Text(R(611,40,61,21),metric.ToUpperInvariant(),16,C(0xffdf93,opacity),Face.Bold,TextAnchor.MiddleCenter,false,9,true);
                }
                if(Pending(id)&&!e.original.held){
                    Box(R(161,476,404,61),strip,8);
                    Text(R(176,476,374,61),"Chờ ảnh gốc",28,Alpha(Ivory,opacity),Face.Bold,TextAnchor.MiddleCenter,false,18);
                }
                Box(R(30,726,666,49),strip);
                string title=DuelLanguage.Exact(e.title);
                string type=Clans.Line(e,TypeLabel(e));
                if(e.tuner)type+=" • "+DuelLanguage.Exact("Tuner");
                if(e.scale>0)type+=" • "+DuelLanguage.Exact("Thang")+" "+e.scale;
                int left=e.tuner||e.scale>0?266:324;
                Text(R(46,725,left-7,50),title,25,cream,Face.Smash,TextAnchor.MiddleLeft,false,14,true);
                Text(R(47+left,725,634-left,50),type.ToUpperInvariant(),18,band,Face.Bold,TextAnchor.MiddleRight,false,11,true);
                Border(R(34,785,658,178),C(0xf0e4c8,opacity),C(0xa9824a,opacity),0,1.5f);
                Text(R(50,793,626,161),DuelLanguage.Exact(e.text),25,ink,Face.Plain,TextAnchor.UpperLeft,true,12,true);
                if(e.kind!="monster"){
                    Box(R(456,984,229,45),strip);
                    Text(R(457,980,225,51),e.SpellSpeed.ToUpperInvariant(),
                         20,Alpha(Ivory,opacity),Face.Bold,TextAnchor.MiddleRight,false,13,true);
                }else{
                    // The two labels sit between the numbers and the thin line, which starts later when a word is long.
                    Box(R(171,984,92,31),strip);
                    Text(R(177,984,84,31),DuelLanguage.Exact("ATK").ToUpperInvariant(),18,band,Face.Bold,TextAnchor.MiddleLeft,false,10,true);
                    if(e.style!="link"){
                        Box(R(463,984,92,31),strip);
                        Text(R(465,984,84,31),DuelLanguage.Exact("DEF").ToUpperInvariant(),18,band,Face.Bold,TextAnchor.MiddleRight,false,10,true);
                    }
                }
            }finally{GUI.matrix=old;}
        }
    }
}
