using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // Link 1 stands on top and every reply goes under it. The results walk back up the same column.
        // The active card leaves its row, stands large on the left, and returns when its beat is over.
        const int WindowLinks=5;
        const float RowPitch=126,RowHeight=112,RowsX=664,RowsWidth=616,ChainMiddle=452;
        static readonly Pose FocusPlace=new Pose(new Vector2(442,ChainMiddle),FaceRect(default,520).size,0,false);
        // MouseDown precedes the next Repaint, so a press reads the rectangles of the last painted frame.
        readonly List<(int link,Rect area)> chainRects=new List<(int,Rect)>(WindowLinks+2);
        // Which link stands in the middle of the column, and how far each card has left its row.
        float chainMid=float.NaN,chainClock;
        readonly float[] linkFocus=new float[32];
        internal int PickChainPrint()
        {
            if(!Responding)return -1;
            foreach(var (link,area) in chainRects){
                if(link>=VisibleLinks)continue;
                int id=replies[link].id;
                if((uint)id>=(uint)db.cards.Length)continue;
                if(Hot(area))Box(Inset(area,-3),C(0xe0fffb,.12f),10);
                if(Hit(area,"read-link/"+(link+1)))return id;
            }
            return -1;
        }
        static string LinkResult(string status)
        {
            switch(status){
                case "negated":return "Bị vô hiệu";
                case "lost":return "Không xử lý được";
                case "applied":return "Đã áp dụng";
                case "blocked":return "Đã bị chặn";
                case "ended":return "Chưa xử lý";
                default:return null;
            }
        }
        static Color ChainTone(string status,Color accent)
        {
            switch(status){
                case "negated":return DuelClient.RoseText;
                case "lost":case "blocked":return C(0xffc253);
                case "applied":return Mint;
                case "ended":return Pale;
                default:return accent;
            }
        }

        float ResponseOpacity=>(steady?1:Ease(0,PanelFade,replyTime))*(1-Ease(replyLength-PanelFade,replyLength,replyTime));
        // How far the dark layer of a chain, a big summon or an ending covers the table.
        public float CoverOpacity=>Pointing?0:Responding?ResponseOpacity:Finale?closing?Ease(.95f,1.25f,OutroTime):Ease(0,.21f,OutroTime):Spotlight?SummonOpacity:0;
        void DrawResponse()
        {
            if(Event.current.type!=EventType.Repaint||VisibleLinks==0)return;
            var beat=chainBeats[chainCursor];
            // More time to read does not make the card arrive any slower.
            float t=Attaching?Mathf.Clamp01((replyTime-beat.start)/Mathf.Min(.95f,beat.end-beat.start)):LinkProgress,opacity=ResponseOpacity;
            Color accent=Attaching?Sky:Sealing?Violet:Sun;
            // The live board beneath this layer still shows the public decision.
            Box(R(0,0,1600,900),C(0x04091b,(wasReply?.79f:.76f)*opacity));
            string title=Attaching?"LẬP CHUỖI":Sealing?"CHỐT CHUỖI":"GIẢI QUYẾT";
            Mid(R(357,8,886,96),title,44,Alpha(accent,opacity),Face.Title,27);

            int n=VisibleLinks,count=Mathf.Min(WindowLinks,n);
            int start=Mathf.Clamp(currentLink-2,0,n-count);
            float mid=start+(count-1)*.5f,dt=Mathf.Clamp(clock-chainClock,0,.05f);
            bool fresh=float.IsNaN(chainMid);
            chainClock=clock;
            chainMid=fresh?mid:Mathf.Lerp(chainMid,mid,1-Mathf.Exp(-dt*16));
            for(int j=0;j<linkFocus.Length;j++){
                float to=j==currentLink?1:0;
                linkFocus[j]=fresh||to>0&&Attaching?to:Mathf.MoveTowards(linkFocus[j],to,dt*4);
            }
            chainRects.Clear();
            int source=ResultSource-1;
            for(int j=0;j<n;j++)DrawLinkRow(j,t,opacity*RowAlpha(j),j==source);
            if(source>=0)DrawCause(source,ChainTone(OutcomeAt(currentLink),Rose),opacity,t);
            if(start>0)MoreLinks(106,start,opacity);
            if(start+count<n)MoreLinks(766,n-start-count,opacity);
            // A returning card passes under the one that takes its place.
            for(int j=0;j<n;j++)if(j!=currentLink)DrawLinkCard(j,t,opacity);
            DrawLinkCard(currentLink,t,opacity);
            // The very words being used, under the card and left of the skip key.
            string said=replies[currentLink].Said;
            if(said.Length==0)return;
            DrawWords(said,replies[currentLink].side,opacity*(Attaching?Ease(.15f,.4f,t):1));
        }
        static void DrawWords(string said,int side,float shown)
        {
            var words=R(264,804,1096,84);
            Box(words,Alpha(G.Panel,shown),4);
            Box(R(words.x,words.y,6,words.height),Alpha(Team(side),shown),2);
            Text(R(words.x+20,words.y+6,words.width-40,words.height-12),said,23,Alpha(Ivory,shown),Face.Plain,TextAnchor.MiddleCenter,true,15,true);
        }
        // The links outside the window, on the axis of the numbered ones.
        static void MoreLinks(float y,int count,float shown)
        {
            var area=R(RowsX+14,y,52,32);
            Box(area,Alpha(G.Panel,shown),4);
            Mid(area,"+"+count,22,Alpha(Pale,shown),Face.Bold,14);
        }
        float RowY(int index)=>ChainMiddle+(index-chainMid)*RowPitch;
        float RowAlpha(int index)=>1-Mathf.InverseLerp(2.05f,2.6f,Mathf.Abs(index-chainMid));
        static Rect RowFace(float y)=>FaceRect(new Vector2(RowsX+122,y),98);
        void DrawLinkRow(int index,float t,float alpha,bool cause)
        {
            if(alpha<=.001f)return;
            var link=replies[index];
            string status=OutcomeAt(index);
            Color owner=Team(link.side),tone=ChainTone(status,owner);
            bool active=index==currentLink&&!Sealing;
            float y=RowY(index);
            alpha*=active&&Attaching?Ease(0,.3f,t):Resolving&&index>currentLink&&!cause?.72f:1;
            var row=R(RowsX,y-RowHeight*.5f,RowsWidth,RowHeight);
            if(alpha>.5f)chainRects.Add((index,row));
            Box(row,Alpha(active?G.Band:G.Panel,alpha),4);
            if(active||cause)Box(R(row.x,row.y,6,row.height),Alpha(owner,alpha),2);
            var badge=R(RowsX+14,y-26,52,52);
            // From the number above down to this one.
            if(index>0)Line(badge.center.x,badge.yMax-RowPitch,badge.center.x,badge.y,Alpha(owner,alpha*RowAlpha(index-1)),4);
            Box(badge,Alpha(owner,alpha),4);
            Mid(badge,(index+1).ToString(),30,Alpha(Ink,alpha),Face.Number,18);
            Border(RowFace(y),Alpha(Ink,alpha),Alpha(C(0x44568c),alpha),5,1);
            float x=RowsX+176,width=row.xMax-x-18;
            Text(R(x,y-44,width,46),db.Shown(link.id),24,Alpha(Ivory,alpha),Face.Bold,TextAnchor.MiddleLeft,false,15,true);
            Text(R(x,y+6,130,32),link.side==0?"Bạn":"Đối thủ",18,Alpha(DuelClient.OwnerText(link.side),alpha),Face.Bold,TextAnchor.MiddleLeft,false,13);
            string result=LinkResult(status);
            var plate=R(x+136,y+4,width-136,36);
            if(result==null){
                // What it is aimed at decides whether to answer it.
                var aimed=Array.FindAll(link.aims??Array.Empty<Spot>(),a=>a.Card);
                if(aimed.Length>0)Text(plate,"→  "+string.Join(", ",Array.ConvertAll(aimed,a=>a.id>=0?db.Shown(a.id):DuelLanguage.Display("Lá úp"))),18,
                    Alpha(Ivory,alpha),Face.Bold,TextAnchor.MiddleLeft,false,12,true);
                return;
            }
            Box(plate,Alpha(Ink,.35f*alpha),4);
            Mid(plate,result,19,Alpha(tone,alpha),Face.Bold,13);
        }
        // From the link that stopped the effect up to the one it stopped.
        void DrawCause(int source,Color color,float alpha,float t)
        {
            float from=RowY(Mathf.Min(source,Mathf.CeilToInt(chainMid+2))),to=RowY(currentLink),x=RowsX+RowsWidth+26;
            float tip=Mathf.Lerp(from,to,Ease(.19f,.42f,t));
            color=Alpha(color,alpha);
            Line(x-24,from,x,from,color,4);Line(x,from,x,tip,color,4);
            if(tip<=to+1){Line(x,to,x-24,to,color,4);Chevron(new Vector2(x-18,to),-1,color,9);}
        }
        void DrawLinkCard(int index,float t,float alpha)
        {
            float focus=index<linkFocus.Length?Ease(0,1,linkFocus[index]):index==currentLink?1:0;
            float shown=Mathf.Max(focus,RowAlpha(index));
            if(shown<=.001f)return;
            var link=replies[index];
            bool active=index==currentLink,arrives=active&&Attaching;
            string status=OutcomeAt(index);
            Color owner=Team(link.side),tone=ChainTone(status,owner);
            var row=RowFace(RowY(index));
            var place=Pose.Mix(new Pose(row.center,row.size,0,false),FocusPlace,focus);
            float enter=arrives?Travel(t/.40f):1;
            var origin=arrives&&index<linkFrom.Count?linkFrom[index]:null;
            var way=origin??new Pose(place.at+Vector2.up*51,place.size*.82f,link.side==0?-9:9,false);
            var pose=Pose.Mix(way,place,enter);
            float pulse=active&&Resolving?1+.03f*Sin(Mathf.PI*Ease(0,.56f,t)):1;
            var face=Central(pose.at,pose.size.x*pulse*(way.back?Mathf.Max(.014f,Mathf.Abs(Cos(enter*Mathf.PI))):1),pose.size.y*pulse);
            if(active&&enter>=1)chainRects.Add((index,face));
            float dim=Resolving&&index>currentLink?.55f:1;
            alpha*=shown*Mathf.Lerp(dim,1,focus);
            FlatPrint(pose.back?-1:link.id,face,pose.angle,alpha*(origin.HasValue?1:enter),tone,active?.93f:.12f);
            if(status is not ("negated" or "lost" or "ended"))return;
            Box(face,Alpha(Ink,.5f*alpha),face.height*.03f);
            if(status!="negated")return;
            float cross=active?Ease(.19f,.31f,t):1,dx=face.width*.42f,dy=face.height*.21f,weight=face.height*.022f;
            for(int dir=-1;dir<=1;dir+=2){
                var from=new Vector2(face.center.x-dx,face.center.y-dir*dy);
                var to=Vector2.Lerp(from,new Vector2(face.center.x+dx,face.center.y+dir*dy),cross);
                Stroke(from,to,Alpha(Ink,alpha),weight*1.8f);
                Stroke(from,to,Alpha(tone,alpha),weight);
            }
        }
    }
}
