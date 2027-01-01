using System;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Before a free match each player takes a side of the coin. The one whose side lands up chooses
        // who has the first turn, and only then are the hands dealt.
        sealed class Toss
        {
            // The side each player took, the side that landed up, and who chooses: 0 is this player, 1 the rival.
            public int mine=-1,side=-1,chooser=-1;
            // Who has the first turn, once it is chosen.
            public int first=-1;
            // Seconds since the coin was thrown, and since the order was chosen.
            public float age,settled;
            public Action start;
            // In a room the host throws the coin and keeps the time. This only shows it.
            public int round;
            public bool sent;
            public float until;
            public bool Online=>round>0;
        }
        Toss toss;
        // Who has the first turn in the next free match.
        int opener;
        const float CoinFlight=2.1f,CoinRest=.7f,MachineThinks=.8f,OrderShown=1.3f;
        // The first clink in the file comes .06 s after its start, as the coin meets the table.
        const float CoinHeard=CoinFlight*.86f-.06f;
        const int CoinSteps=32,CoinRow=8,CoinTurns=5;
        static readonly string[] CoinSides={"Mặt mèo","Đuôi mèo"};
        readonly Texture2D[] coin=new Texture2D[3];
        bool CoinLanded=>toss.side>=0&&toss.age>=CoinFlight;
        void OpenToss(Action start,int round=0)
        {
            // A full match recording includes the toss. Other scenarios request a fixed first turn.
            if(!Passes&&round==0){start();return;}
            stage.CancelScene();
            LoadCoin();
            Change(Place.Toss);
            toss=new Toss{start=start,round=round};
        }
        void LoadCoin()
        {
            for(int i=0;i<3;i++)if(coin[i]==null){
                var t=coin[i]=new Texture2D(2,2,TextureFormat.RGBA32,i<2){wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave};
                t.LoadImage(File.ReadAllBytes(Path.Combine(Application.streamingAssetsPath,"Toss",i<2?"face"+i+".png":"spin.png")),true);
            }
            stage.coin=coin;
        }
        void TakeSide(int side)
        {
            if(toss.Online){toss.sent=lan!=null&&lan.Face(toss.round,side);return;}
            toss.mine=side;
            toss.side=isAudit&&seedForTest.HasValue?(int)(seedForTest.Value&1):new System.Random().Next(2);
            toss.chooser=toss.side==side?0:1;
            ThrowSound();
        }
        void ThrowSound()
        {
            // A reduced toss has already landed. Changing motion later
            // cannot throw it back into the air or make it ring again.
            if(profile.reduced)SkipCoin();
            else audioBus.Cue("coin");
        }
        void TakeOrder(int first)
        {
            if(!toss.Online){ShowOrder(first);return;}
            if(toss.chooser==0&&!toss.sent)toss.sent=lan!=null&&lan.Order(toss.round,first==0);
        }
        void ShowOrder(int first)
        {
            toss.first=first;toss.settled=0;
            // The button already confirmed our own choice. Announce the rival's choice
            // or the host's automatic decision when our question timed out.
            if(toss.chooser!=0||toss.Online&&!toss.sent)audioBus.Cue("tap");
        }
        // The host's word on the coin: open the choice of sides, or throw it.
        void ApplyToss(LanTransport.Event e)
        {
            if(e.round<=roomRound||e.round>roomRound+1||NetworkMatch&&!Board.Over)throw new InvalidDataException();
            ClearRoomOrder();retryVote=false;
            if(page!=Place.Toss||toss?.round!=e.round)OpenToss(null,e.round);
            toss.sent=false;toss.until=e.arrived+e.remainingMs*.001f;
            if(e.stage!="order"||toss.side>=0)return;
            toss.mine=e.faces[roomSeat];toss.side=e.side;toss.chooser=e.chooser==roomSeat?0:1;
            // Coming back to the room shows how it fell at once.
            if(e.resumed)toss.age=CoinFlight;else ThrowSound();
        }
        // The next packet waits until the coin has landed, and the first hand until everyone saw who begins.
        bool TossHolds(LanTransport.Event next)
        {
            if(page!=Place.Toss||toss==null||toss.side<0)return false;
            if(!CoinLanded)return true;
            if(next.kind=="toss")return false;
            if(toss.first<0)ShowOrder(next.first==roomSeat?0:1);
            return toss.settled<OrderShown;
        }
        void SkipCoin()
        {
            if(toss==null||toss.side<0||CoinLanded)return;
            if(toss.age<CoinHeard)audioBus.Cue("coinland");
            toss.age=CoinFlight;
        }
        void TickToss(float dt)
        {
            if(toss==null||toss.side<0)return;
            if(profile.reduced&&!CoinLanded)SkipCoin();
            float before=toss.age;
            toss.age+=dt;
            if(!profile.reduced&&before<CoinHeard&&toss.age>=CoinHeard)audioBus.Cue("coinland");
            if(!CoinLanded)return;
            if(toss.first<0){
                // In 21,864 duels between machines the second player won 54%, so the machine goes second.
                if(!toss.Online&&toss.chooser==1&&toss.age>CoinFlight+CoinRest+MachineThinks)TakeOrder(0);
                return;
            }
            toss.settled+=dt;
            // The order stays readable for most of its time, then the cards rush in over it.
            if(toss.settled>=OrderShown-(profile.reduced?.5f:1)*PassageCover)Enter(null);
            if(toss.Online||toss.settled<OrderShown)return;
            var start=toss.start;
            opener=toss.first;toss=null;
            start();
        }
        void CoinFace(Vector2 at,float size,int side)=>Picture(R(at.x-size/2,at.y-size/2,size,size),coin[side]);
        void CoinInFlight(Vector2 rest)
        {
            float t=Mathf.Clamp01(toss.age/CoinFlight);
            // It rises and falls once, then hops a little where it lands.
            float up=t<.86f?Mathf.Sin(Mathf.PI*t/.86f):.09f*Mathf.Sin(Mathf.PI*(t-.86f)/.14f);
            float turn=(CoinTurns+toss.side*.5f)*Mathf.Min(1,t/.86f);
            int step=Mathf.RoundToInt(turn*CoinSteps)%CoinSteps;
            float size=320*(1+.35f*up);
            var r=R(rest.x-size/2,rest.y-210*up-size/2,size,size);
            Box(R(rest.x-110*(1-.45f*up),rest.y+176,220*(1-.45f*up),16),C(0,.34f*(1-.6f*up)),8);
            if(Event.current.type==EventType.Repaint)
                GUI.DrawTextureWithTexCoords(r,coin[2],new Rect(step%CoinRow/(float)CoinRow,1-(step/CoinRow+1)*CoinRow/(float)CoinSteps,1f/CoinRow,CoinRow/(float)CoinSteps),true);
        }
        void TossSeat(int seat)
        {
            var r=R(seat==0?176:1184,344,240,272);
            bool won=CoinLanded&&toss.chooser==seat;
            Border(r,won?Band:Panel,won?Team(seat):Thin,10,won?2:1);
            Mid(R(r.x+16,r.y+16,208,40),seat==0?"Bạn":"Đối thủ",22,OwnerText(seat));
            int side=seat==0?toss.mine:1-toss.mine;
            CoinFace(new Vector2(r.center.x,r.y+128),128,side);
            Mid(R(r.x+16,r.y+208,208,40),CoinSides[side],22,Ivory);
        }
        void TossTime()
        {
            if(!toss.Online)return;
            int left=Mathf.Max(0,Mathf.CeilToInt(toss.until-Time.realtimeSinceStartup));
            Mid(R(760,824,80,40),"0:"+left.ToString("00"),24,left<=LastSeconds?Rose:Pale,Face.Number);
        }
        // A coin that lands at once must not take the second press of a double click for the order.
        bool OrderOpen=>!toss.sent&&toss.age>CoinFlight+.25f;
        void CoinRoom()
        {
            Header("TUNG ĐỒNG XU");
            if(page!=Place.Toss||toss==null)return;
            if(toss.side<0){
                Mid(R(200,144,1200,56),"Chọn một mặt đồng xu",36,Ivory,Face.Bold,20);
                TossTime();
                Mid(R(200,200,1200,40),"Ai có mặt nằm trên thì được chọn đi trước hay đi sau.",20,Pale,Face.Plain,14);
                for(int i=0;i<2;i++){
                    var r=R(392+i*424,272,392,480);
                    bool hot=Hot(r)&&!toss.sent;
                    Border(r,hot?Lit:Panel,hot?Sun:Thin,10,hot?2:1);
                    CoinFace(new Vector2(r.center.x,r.y+200),hot?344:328,i);
                    Mid(R(r.x+16,r.y+392,360,64),CoinSides[i],32,hot?Sun:Ivory);
                    if(!toss.sent&&Hit(r,CoinSides[i],quiet:!toss.Online)){TakeSide(i);return;}
                }
                return;
            }
            TossSeat(0);TossSeat(1);
            var rest=new Vector2(800,480);
            if(!CoinLanded){
                CoinInFlight(rest);
                if(Button(R(1352,812,200,48),"Bỏ qua   [Space]",null,true,14))SkipCoin();
                return;
            }
            CoinFace(rest,320,toss.side);
            bool mine=toss.chooser==0;
            Mid(R(200,152,1200,64),mine?"Bạn được quyền chọn":"Đối thủ được quyền chọn",40,Team(toss.chooser),Face.Bold,20);
            if(toss.first>=0){
                Border(R(480,728,640,80),Band,Team(toss.first),10,2);
                Mid(R(496,728,608,80),toss.first==0?"BẠN ĐI TRƯỚC":"ĐỐI THỦ ĐI TRƯỚC",32,OwnerText(toss.first),Face.Bold,16);
                return;
            }
            TossTime();
            if(!mine){if(toss.Online)Mid(R(200,728,1200,80),"Đối thủ đang chọn…",24,Pale,Face.Bold);return;}
            Mid(R(200,672,1200,40),"Người đi trước không rút bài và không được đánh ở lượt đầu.",20,Pale,Face.Plain,14);
            if(Button(R(480,728,316,80),"ĐI TRƯỚC",Sun,!toss.sent,26)){if(OrderOpen)TakeOrder(0);}
            else if(Button(R(804,728,316,80),"ĐI SAU",null,!toss.sent,26)&&OrderOpen)TakeOrder(1);
        }
    }
}
