using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The hands fly to their places. Until they lie there, and until the table shows, nobody may act.
        bool flying;
        bool dealing=>flying||passage?.Landed==true;
        float dealClock;
        int dealSound,dealWarmup;
        const float DealLength=2.08f,CardInterval=.088f,CardTravel=.38f,RivalOffset=.041f;

        void BeginDeal()
        {
            flying=!profile.reduced && !profile.shortEffects;
            dealClock=0;dealSound=0;dealWarmup=0;
            // Behind the cover the fanfare waits for the deal.
            if(passage==null||!flying)audioBus.Cue("start");
        }
        void EndDeal(){flying=false;dealClock=0;if(passage?.Landed==true)ClosePassage();}
        void TickDeal(float dt)
        {
            dealClock+=dt;
            // One paired draw per visible position, including a shortened hand.
            int count=Mathf.Max(Board.sides[0].hand.Length,Board.sides[1].hand.Length);
            if(dealSound<count && dealClock>=dealSound*CardInterval){audioBus.Cue("draw");dealSound++;}
            if(dealClock>=DealLength)EndDeal();
        }
        // After the last card lands, there is a quiet hold before the banner fades.
        // Spread the first controls and glyphs over that hold, one batch per repaint.
        // Skipping the deal never waits on this work. The normal draw path can still bake it.
        void PrepareOpening()
        {
            var hand=Board.sides[0].hand;
            if(!Stone||dealWarmup>=6+hand.Length||dealClock<.96f+.09f*dealWarmup||Event.current.type!=EventType.Repaint)return;
            bool mine=Board.active==0;
            switch(dealWarmup++){
                case 0: StoneArt.Glow();break;
                case 1: DialFace(160,false,CoolLine);break;
                case 2: DialFace(160,false,mine?BrassLight:C(0x6d7796));break;
                case 3:
                    RefreshChoices();
                    SealFace(mine,false,human&&playableCard?PhaseGold:OwnerText(Board.active));
                    break;
                case 4: Width(OwnerLabel(Board.active),18,Face.Bold);break;
                case 5:
                    var phase=DuelLanguage.Display(Phase(Board.phase));
                    Width(phase,19,Face.Count,true);
                    Width(phase,27,Face.Count,true);
                    if(mine)Width(PhaseAction,15,Face.Bold,true);
                    break;
                // Then the pages of each card in the hand, which the pointer crosses first.
                default:
                    int id=hand[dealWarmup-7];
                    if(id>=0)new RulesPages().Load(id,db.cards[id],profile.readerScale);
                    break;
            }
        }
        void DealHands(float t)
        {
            int last=Mathf.Max(Board.sides[0].hand.Length,Board.sides[1].hand.Length)-1;
            // Neon has no still hand during the deal: keep its rims lit for the first normal frame.
            if(!Stone)handHover.Read(true,uiTime,profile.reduced);
            // Once both hands are still, use the same cards and glow as normal play.
            if(Stone&&t>=Mathf.Max(1.36f,last*CardInterval+RivalOffset+CardTravel)){Hands(-1);return;}
            for(int s=0;s<2;s++){
                bool mine=s==0;
                var hand=Board.sides[s].hand;
                int n=hand.Length;
                var deck=stage.PrintBounds(stage.Find(Zone.Deck,s),false);
                var src=deck.center;
                for(int j=0;j<n;j++){
                    float raw=Mathf.Clamp01((t-j*CardInterval-RivalOffset*s)/CardTravel);
                    if(raw<=0)continue;
                    float u=1-(1-raw)*(1-raw)*(1-raw);
                    var dst=HandLayout.Center(s,n,j,false);
                    var at=Vector2.Lerp(src,dst,u);
                    at.y+=Mathf.Sin(Mathf.PI*u)*(mine?-134:94);
                    float w=Mathf.Lerp(deck.width,HandLayout.Width(s),u);
                    float x=mine?w*Mathf.Max(.035f,Mathf.Abs(Mathf.Cos(raw*Mathf.PI))):w;
                    float h=w*Prints.FaceH/Prints.FaceW;
                    var rect=R(at.x-x*.5f,at.y-h*.5f,x,h);
                    var m=GUI.matrix;
                    G.Rotate(Mathf.Lerp(mine?-26:211,HandLayout.Angle(s,n,j),u),at);
                    Box(Inset(rect,-2),Stone?Alpha(Team(s),1-Mathf.InverseLerp(.7f,1,raw)):Team(s),7);
                    prints.DrawFace(rect,mine&&raw>.5f?hand[j]:-1,6);
                    GUI.matrix=m;
                }
            }
        }
        void Opening()
        {
            PrepareOpening();
            float t=dealClock;
            float k=Mathf.SmoothStep(0,1,Mathf.Clamp01(t/.28f));
            float fade=1-Mathf.SmoothStep(0,1,Mathf.InverseLerp(1.62f,2.065f,t));
            Box(R(0,0,1600,900),C(0x040828,.36f*fade));
            DealHands(t);
            Life(0,k);Life(1,k);
            if(Stone&&t>1.48f&&Event.current.type==EventType.Repaint){
                // Fade the pile labels in as the banner clears. Only Skip can take input.
                bool was=Block;
                float opacity=HudAlpha;
                Block=true;
                try{
                    HudAlpha=opacity*Mathf.SmoothStep(0,1,Mathf.InverseLerp(1.48f,1.91f,t));
                    Zones();
                }finally{Block=was;HudAlpha=opacity;}
            }
            float inTime=Mathf.SmoothStep(0,1,Mathf.InverseLerp(.46f,.82f,t));
            if(inTime>0){
                float a=inTime*fade;
                Box(R(0,326,1600,140),C(0x101629,.95f*a));
                Box(R(0,326,1600,5),Alpha(Team(Board.active),a));Box(R(0,461,1600,5),Alpha(Team(Board.active),a));
                Mid(R(200-(1-inTime)*60,338,1200,78),"KHAI TRẬN",60,Alpha(Color.white,a),Face.Bold);
                Mid(R(200-(1-inTime)*60,412,1200,40),Board.active==0?"BẠN ĐI TRƯỚC":"ĐỐI THỦ ĐI TRƯỚC",25,Alpha(Team(Board.active),a),Face.Bold);
            }
            if(Button(R(1384,812,200,48),"Bỏ qua   [Space]",null,true,14))SkipDeal();
        }
    }
}
