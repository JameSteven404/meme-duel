using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal enum Face { Plain, Bold, Smash, Number, Count, Title }
    internal static class G
    {
        static readonly Dictionary<int,GUIStyle> styles=new Dictionary<int,GUIStyle>();
        static readonly Dictionary<string,Texture2D> tiles=new Dictionary<string,Texture2D>();
        static Font[] fonts;
        static readonly Font[] scripts=new Font[6];
        static readonly string[] regions={"","","JP","KR","SC","TC"};
        public static Action<string,string,Rect,GUIStyle> Drawn;
        static Matrix4x4 save;
        public static Vector2 Mouse {get;private set;}
        public static float Scale {get;private set;}
        public static bool Block;
        // A layer that arrives over the table takes the controls away with the same speed.
        public static float HudAlpha=1;
        internal static Color Shown(Color c){c.a*=HudAlpha;return c;}
        public static bool Consumed {get;private set;}
        public static Vector2? Probe;
        public static bool ProbeClick;
        public static Action Touch;
        public static Action<Rect> Point;
        public static Action<string,Rect> Inspected;
        // Every button, tab and arrow a screen draws, also one that is switched off. Only a test listens.
        public static Action<string,Rect> Placed;
        public static void Place(Rect r,string label){if(!Block&&Event.current.type==EventType.Repaint)Placed?.Invoke(label,r);}
        // One scale for every screen. Gaps are 8, 16, 24 or 32. A menu keeps 48 from the
        // edges, a duel 16. A control is 40, 48 or 64 high.
        public const float Edge=48,Foot=848;
        // From the sheet that lies still to the key under the pointer. The steps are wide enough to need no edge.
        public static readonly Color Panel=C(0x1c2650,.97f),Card=C(0x263263),Lit=C(0x2d396e),Band=C(0x36447f),Bright=C(0x4a5aa0),Thin=C(0x44568c),Mute=C(0xabbde6);
        public static readonly Vector2 Size=new Vector2(1600,900);
        public static Rect R(float x,float y,float w,float h)=>new Rect(x,y,w,h);
        public static Rect Inset(Rect r,float delta)=>R(r.x+delta,r.y+delta,r.width-2*delta,r.height-2*delta);
        public static void Begin()
        {
            bool first=fonts==null;
            if(first)fonts=new[]{Font("BeVietnamPro-Medium"),Font("BeVietnamPro-ExtraBold"),
                Font("BeVietnamPro-ExtraBold"),Font("BarlowCondensed-ExtraBold"),Font("BarlowCondensed-ExtraBold"),
                Font("BeVietnamPro-BlackItalic")};
            save=GUI.matrix;
            Scale=Mathf.Min(Screen.width/1600f,Screen.height/900f);
            float dx=(Screen.width-1600*Scale)*.5f,dy=(Screen.height-900*Scale)*.5f;
            GUI.matrix=Matrix4x4.TRS(new Vector3(dx,dy,0),Quaternion.identity,Vector3.one*Scale);
            Mouse=Probe??Event.current.mousePosition;
            Consumed=Block=false;HudAlpha=1;
            GUI.color=Color.white;
            GUI.contentColor=Color.white;
            // A card name has an emoji, and the first one loads the font of Windows for it: 60 ms, better before the first picture.
            if(first)Width("\U0001F976",14,Face.Bold,true);
        }
        public static void End()
        {
            if(ProbeClick&&Event.current.type==EventType.Repaint)ProbeClick=false;
            Box(R(-3200,0,3200,900),Color.black);Box(R(1600,0,3200,900),Color.black);
            Box(R(-3200,-3000,8000,3000),Color.black);Box(R(-3200,900,8000,3000),Color.black);
            GUI.matrix=save;
            GUI.color=GUI.contentColor=Color.white;
        }
        static Font Font(string file)=>Resources.Load<Font>("GameArt/"+file);
        public static Texture2D Tile(string id)
        {
            if(!tiles.TryGetValue(id,out var tex)){
                tex=Resources.Load<Texture2D>("GameArt/"+id);
                if(tex==null)throw new InvalidOperationException("Thiếu hình "+id);
                tiles.Add(id,tex);
            }
            return tex;
        }
        public static GUIStyle TextStyle(int size,Face f,TextAnchor align,bool wrap,int script=0)
        {
            int key=(script<<20)+(size<<9)+((int)f<<5)+((int)align<<1)+(wrap?1:0);
            if(!styles.TryGetValue(key,out var style)){
                if(script>0&&!scripts[script])scripts[script]=Font("MemeDuelSans"+regions[script]);
                Font selected=script>0&&scripts[script]?scripts[script]:fonts[(int)f];
                style=new GUIStyle(GUI.skin.label){
                    font=selected,fontSize=size,fontStyle=script>0&&f!=Face.Plain?FontStyle.Bold:FontStyle.Normal,
                    wordWrap=wrap,clipping=TextClipping.Clip,richText=false,
                    alignment=align,padding=new RectOffset(),margin=new RectOffset(),
                    contentOffset=Vector2.zero
                };
                style.normal.textColor=Color.white;
                styles.Add(key,style);
            }
            return style;
        }
        static readonly GUIContent copy=new GUIContent();
        public static float Width(string text,int px,Face face=Face.Plain,bool verbatim=false)
        {
            copy.text=verbatim?text:DuelLanguage.Display(text);
            return TextStyle(px,face,TextAnchor.MiddleLeft,false,DuelLanguage.Script(copy.text)).CalcSize(copy).x;
        }
        public static float Tall(string text,int px,float width)
        {
            copy.text=text;
            return TextStyle(px,Face.Plain,TextAnchor.UpperLeft,true,DuelLanguage.Script(text)).CalcHeight(copy,width);
        }
        public static GUIStyle FitText(Rect r,GUIContent content,int size,Face font,TextAnchor anchor,bool wrap,int minSize)
        {
            int script=DuelLanguage.Script(content.text);
            var style=TextStyle(size,font,anchor,wrap,script);
            if(minSize>0){
                while(size>minSize&&(wrap?style.CalcHeight(content,r.width)>r.height-2:
                      style.CalcSize(content).x>r.width-3))
                    style=TextStyle(--size,font,anchor,wrap,script);
            }
            return style;
        }
        public static void Text(Rect r,string text,int size,Color color,Face font=Face.Plain,
                                TextAnchor anchor=TextAnchor.MiddleLeft,bool wrap=false,int minSize=0,bool verbatim=false)
        {
            if(string.IsNullOrEmpty(text)||Event.current.type!=EventType.Repaint)return;
            string source=text;
            if(!verbatim)text=DuelLanguage.Display(text);
            copy.text=text;
            if(!DuelLanguage.Native&&text!=source&&!verbatim)
                minSize=Math.Min(minSize>0?minSize:size,Mathf.Clamp(size*2/3,11,16));
            var style=FitText(r,copy,size,font,anchor,wrap,minSize);
            // Glyphs take linear colours. Without this they come out darker than a panel of the same colour.
            GUI.color=Shown(color.gamma);
            GUI.Label(r,copy,style);
            Drawn?.Invoke(source,text,r,style);
            GUI.color=Color.white;
        }
        static readonly StringBuilder marked=new StringBuilder();
        // A page of a longer text with some of its words in another colour. The spans count from the start of the whole text.
        public static void Marked(Rect r,string text,int size,Color color,Color mark,List<(int from,int to,bool spent)> spans,int start)
        {
            if(!spans.Exists(s=>s.from<start+text.Length&&s.to>start)){Text(r,text,size,color,Face.Plain,TextAnchor.UpperLeft,true,0,true);return;}
            if(Event.current.type!=EventType.Repaint)return;
            var style=TextStyle(size,Face.Plain,TextAnchor.UpperLeft,true,DuelLanguage.Script(text));
            string Open(Color c)=>"<color=#"+ColorUtility.ToHtmlStringRGB(new Color(c.gamma.r/color.gamma.r,c.gamma.g/color.gamma.g,c.gamma.b/color.gamma.b))+">";
            marked.Clear();
            int at=0;
            foreach(var (from,to,spent) in spans){
                int a=Mathf.Clamp(from-start,at,text.Length),b=Mathf.Clamp(to-start,a,text.Length);
                if(a==b)continue;
                marked.Append(text,at,a-at).Append(Open(spent?C(0x8f98bd):mark)).Append(text,a,b-a).Append("</color>");
                if(spent&&from>=start){
                    // In the margin of the line it starts on, so colour is not the only sign.
                    copy.text=text.Substring(0,a+1);
                    float y=r.y+style.CalcHeight(copy,r.width)-style.lineHeight*.5f;
                    Line(r.x-7,y,r.x-5,y+3,Swatch.Mint,2);Line(r.x-5,y+3,r.x-1,y-4,Swatch.Mint,2);
                }
                at=b;
            }
            copy.text=marked.Append(text,at,text.Length-at).ToString();
            GUI.color=Shown(color.gamma);
            // The words of a card never hold a tag, and colour does not move a letter.
            style.richText=true;GUI.Label(r,copy,style);style.richText=false;
            Drawn?.Invoke(text,text,r,style);
            GUI.color=Color.white;
        }
        // A sentence boundary is clearer than half of the following condition
        // or a dangling card name. Keep the useful part of a long first line.
        internal static int ExcerptEnd(string text,int limit)
        {
            for(int i=limit-1;i>=limit*2/3&&i>0;i--){
                char ch=text[i];
                if(ch=='。'||ch=='！'||ch=='？'||
                    ((ch=='.'||ch=='!'||ch=='?')&&i+1<text.Length&&char.IsWhiteSpace(text[i+1])))
                    return i+1;
            }
            int edge=text.LastIndexOf(' ',limit);
            if(edge>limit*2/3)limit=edge;
            if(limit>0&&char.IsHighSurrogate(text[limit-1]))limit--;
            return limit;
        }
        // Narrow summaries have an adjacent detail action. Keep complete lines
        // visible and signal an excerpt instead of cutting the first or last row.
        public static void SummaryText(Rect r,string text,int px,Color color,Face face=Face.Plain,
                                       int minimum=0,TextAnchor align=TextAnchor.MiddleLeft,bool verbatim=false)
        {
            if(Event.current.type!=EventType.Repaint||string.IsNullOrEmpty(text))return;
            if(!verbatim)text=DuelLanguage.Display(text);
            copy.text=text;
            var style=FitText(r,copy,px,face,align,true,minimum);
            if(style.CalcHeight(copy,r.width)>r.height-2){
                // A fractional GUI scale can round the last glyph onto a
                // clipped fourth line. Reserve a little space for the mark.
                float room=Mathf.Max(1,r.width-Mathf.Max(4,5/Mathf.Max(.5f,Scale)));
                int lo=0,hi=text.Length;
                while(hi-lo>1){
                    int n=(lo+hi)/2;
                    int cut=char.IsHighSurrogate(text[n-1])?n-1:n;
                    copy.text=text.Substring(0,cut)+"…";
                    if(style.CalcHeight(copy,room)<=r.height-2)lo=n;else hi=n;
                }
                text=text.Substring(0,ExcerptEnd(text,lo)).TrimEnd().TrimEnd('.','…')+"…";
            }
            Text(r,text,style.fontSize,color,face,align,true,0,true);
        }
        public static void Mid(Rect r,string text,int px,Color c,Face f=Face.Bold,int min=0)=>Text(r,text,px,c,f,TextAnchor.MiddleCenter,false,min);
        public static void Right(Rect r,string text,int px,Color c,Face f=Face.Bold,int min=0)=>Text(r,text,px,c,f,TextAnchor.MiddleRight,false,min);
        public static void Para(Rect r,string text,int px,Color c,Face f=Face.Plain,int min=0)=>Text(r,text,px,c,f,TextAnchor.UpperLeft,true,min);
        public static void Box(Rect r,Color color,float radius=0)
        {
            if(Event.current.type!=EventType.Repaint||r.width<=0||r.height<=0)return;
            GUI.DrawTexture(r,Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,Shown(color),0,radius);
        }
        public static void Border(Rect r,Color fill,Color line,float radius=10,float weight=1)
        {
            // Panels and cards share one small corner. Only a full circle keeps its radius.
            if(radius*2<Mathf.Min(r.width,r.height)-1)radius=Mathf.Min(radius,6);
            // Without a fill only the frame is drawn, and what lies under it stays in sight.
            if(fill.a<=0){
                if(Event.current.type==EventType.Repaint&&r.width>0&&r.height>0)
                    GUI.DrawTexture(r,Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,Shown(line),weight,radius);
                return;
            }
            Box(r,line,radius);
            Box(Inset(r,weight),fill,Mathf.Max(0,radius-weight));
        }
        public static void Picture(Rect r,Texture tex,Color? tint=null,float radius=0)
        {
            if(Event.current.type==EventType.Repaint && tex)
                GUI.DrawTexture(r,tex,ScaleMode.StretchToFill,true,0,Shown(tint??Color.white),0,radius);
        }
        // Compose the pivot in the same 1600x900 UI space even on letterboxed screens.
        public static void Rotate(float angle,Vector2 pivot)
        {
            var p=(Vector3)pivot;
            GUI.matrix=GUI.matrix*Matrix4x4.TRS(p,Quaternion.Euler(0,0,angle),Vector3.one)*Matrix4x4.Translate(-p);
        }
        public static void Line(float x1,float y1,float x2,float y2,Color color,float width=2)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var v=new Vector2(x2-x1,y2-y1);
            if(v.sqrMagnitude<.001f)return;
            var old=GUI.matrix;
            G.Rotate(Mathf.Atan2(v.y,v.x)*Mathf.Rad2Deg,new Vector2(x1,y1));
            // A slanted edge is only smooth when the box is drawn with rounded corners.
            Box(R(x1,y1-width*.5f,v.magnitude,width),color,v.x*v.y==0?0:width*.5f);
            GUI.matrix=old;
        }
        public static void Chevron(Vector2 center,float sign,Color c,float size=7)
        {
            float x=center.x,y=center.y,s=sign*size;
            Line(x-s*.52f,y-size,x+s*.46f,y+.6f,c,3.4f);
            Line(x+s*.46f,y-.6f,x-s*.52f,y+size,c,3.4f);
        }
        public static void Racing(float x,float y,float h,Color c,int count=3)
        {
            for(int j=0;j<count;j++){
                float offset=h*.69f*j;
                Line(x+offset,y+h,x+offset+h*.44f,y,Alpha(c,c.a*(1-.21f*j)),h*.4f);
            }
        }
        public static void Diamond(float x,float y,float size,Color c)
        {
            var old=GUI.matrix;
            G.Rotate(45,new Vector2(x,y));
            Box(R(x-size*.5f,y-size*.5f,size,size),c);
            GUI.matrix=old;
        }
        public static bool Inside=>Mouse.x>=0&&Mouse.y>=0&&Mouse.x<Size.x&&Mouse.y<Size.y;
        public static bool Hot(Rect r)=>!Block&&Inside&&r.Contains(Mouse);
        public static void ConsumePointer()=>Consumed=true;
        // A press that only closes something may land on the black bars too.
        public static bool Hit(Rect r,string note=null,bool quiet=false,int button=0,bool bars=false)
        {
            if(note!=null && !Block && Event.current.type==EventType.Repaint){
                Inspected?.Invoke(note,r);
                if(!quiet&&button==0&&!Consumed&&Hot(r))Point?.Invoke(r);
            }
            var e=Event.current;
            bool click=Probe.HasValue?ProbeClick&&e.type==EventType.Repaint&&button==0:
                e.type==EventType.MouseDown&&e.button==button;
            if(!click||Consumed||!Hot(r)&&!(bars&&!Block&&!Inside))return false;
            Consumed=true;
            if(!Probe.HasValue)e.Use();else ProbeClick=false;
            GUI.FocusControl(null);
            if(!quiet)Touch?.Invoke();
            return true;
        }
        // The words of a control stay 12 clear of its border. A long label takes a second line
        // before it gets small, and a word is never broken.
        public static void Label(Rect r,string label,int size,Color c)
        {
            if(Event.current.type!=EventType.Repaint)return;
            float pad=r.width>72?12:4;
            var inner=R(r.x+pad,r.y+3,r.width-2*pad,r.height-6);
            bool two=Width(label,13,Face.Bold)>inner.width-2;
            if(two)size=Unbroken(label,size,inner.width-2);
            Text(inner,label,size,c,Face.Bold,TextAnchor.MiddleCenter,two,11);
        }
        // The type size at which the longest word of a label still fits on one line.
        public static int Unbroken(string label,int size,float width)
        {
            string shown=DuelLanguage.Display(label);
            if(DuelLanguage.Script(shown)==0)foreach(string word in shown.Split(' '))
                while(size>11&&Width(word,size,Face.Bold,true)>width)size--;
            return size;
        }
        // A row of controls with words of different length: one type size and the same air beside every word.
        // Where a language needs more than the row has, its longest labels take two lines.
        public static (Rect[] cells,int size) Spread(Rect row,int size,params string[] labels)
        {
            var cells=new Rect[labels.Length];
            float free=row.width-8*(cells.Length-1),sum,most=row.width+4,x=row.x;
            for(;;size--){
                sum=24*cells.Length;
                for(int i=0;i<cells.Length;i++)sum+=cells[i].width=Width(labels[i],size,Face.Bold);
                if(size<=13||sum<=free)break;
            }
            do{
                most-=4;sum=0;
                foreach(var c in cells)sum+=Mathf.Min(c.width+24,most);
            }while(sum>free&&most>60);
            for(int i=0;i<cells.Length;i++){
                cells[i]=R(x,row.y,Mathf.Min(cells[i].width+24,most)+(free-sum)/cells.Length,row.height);
                x=cells[i].xMax+8;
            }
            return (cells,size);
        }
        // The flat plate of every key. Gold is the one main action of a screen and casts the pink shadow of the logo.
        public static Color Keycap(Rect r,bool hot,bool enabled=true,bool main=false)
        {
            if(main)Box(R(r.x+5,r.y+5,r.width,r.height),Rose,4);
            Color fill=main?Color.Lerp(Sun,Color.white,hot?.35f:0):!enabled?Panel:hot?Bright:Band;
            Box(r,fill,4);
            return fill;
        }
        public static bool Button(Rect r,string label,Color? key=null,bool enabled=true,int size=17,bool arrow=false,bool quiet=false)
        {
            Place(r,label);
            bool hot=enabled&&Hot(r);
            bool main=enabled&&key.HasValue&&key.Value==Sun;
            // Any other colour only tints the words.
            Color c=main?Ink:!enabled?C(0x94a0c8):hot||!key.HasValue?Ivory:Color.Lerp(key.Value,Color.white,.5f);
            Keycap(r,hot,enabled,main);
            // A long command gets the room of the arrow.
            if(arrow&&Event.current.type==EventType.Repaint)
                arrow=Width(DuelLanguage.Display(label),DuelLanguage.Native?13:11,Face.Smash)<=r.width-54;
            if(arrow){
                Text(R(r.x+16,r.y,r.width-56,r.height),label,size,c,Face.Bold,TextAnchor.MiddleLeft,false,13);
                Chevron(new Vector2(r.xMax-24,r.center.y),1,c,Mathf.Min(r.height*.14f,8));
            }else Label(r,label,size,c);
            return enabled&&Hit(r,label,quiet);
        }
        public static bool Tab(Rect r,string label,bool selected,int size=16)
        {
            Place(r,label);
            bool hot=Hot(r);
            // The chosen one is a sticker on the table: cream with dark words.
            if(selected)Box(r,Ivory,4);else Keycap(r,hot);
            Label(r,label,size,selected?Ink:hot?Ivory:Pale);
            return Hit(r,label);
        }
        public static bool Arrow(Rect r,int side,bool enabled=true)
        {
            Place(r,side>0?"Sau":"Trước");
            bool hot=enabled&&Hot(r);
            Keycap(r,hot,enabled);
            Chevron(r.center,side,enabled?Ivory:Steel);
            return enabled&&Hit(r,side>0?"Sau":"Trước");
        }
        public static int Page(Rect r,int page,int count)
        {
            var key=R(r.x,r.y,r.height,r.height);
            if(Arrow(key,-1,page>0))return page-1;
            key.x=r.xMax-r.height;
            if(Arrow(key,1,page+1<count))return page+1;
            Mid(R(r.x+r.height,r.y,r.width-2*r.height,r.height),(page+1)+" / "+Math.Max(1,count),16,Pale);
            return page;
        }
        public static int Scroll(Rect r,int page,int count)
        {
            var e=Event.current;
            if(Hot(r)&&e.type==EventType.ScrollWheel){
                int change=Math.Sign(e.delta.y);e.Use();
                return Mathf.Clamp(page+change,0,Mathf.Max(0,count-1));
            }
            return page;
        }
    }
}
