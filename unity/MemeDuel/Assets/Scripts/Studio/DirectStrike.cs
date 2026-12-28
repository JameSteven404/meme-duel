using UnityEngine;
using static MemeDuel.StudioModel;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        const float ArrivalAt=.46f;
        // The two swishes peak at 230 ms. Leave the last 70 ms for the
        // impact transient, independent of short, full and lethal runs.
        internal const float DirectLead=.30f;
        bool launched,swung,collided;
        float drive;
        public bool Direct=>Shot.kind=="attack"&&Shot.target<0;
        public bool DirectContact=>Striking&&Direct&&collided;
        float StrikePoint=>strike.Full?strike.WindUp:touchAt*(Direct?ArrivalAt:FightAt);
        public float StrikeAge=>Elapsed-StrikePoint;
        bool Connected=>Direct&&Shot.n>0;
        // The table that the disc, the turn strip and the clocks name. A packet can end a blow in the next phase
        // already, and a chain is told before what follows it.
        internal Board Named(Board match)=>Busy&&!reduced&&previousView!=null&&
            (Responding?!turnFirst:Striking&&goalView.phase!="battle")?previousView:Current(match);
        // Whether an effect that stops the attack of this monster has reached it. Null: nothing stops it now.
        internal bool? Stopped(Station s)
        {
            if(!Busy||reduced||goalView==null)return null;
            foreach(var e in goalView.cues)if(e.kind=="stopped"&&s==Find(Zone.Unit,e.side,e.slot))
                // The same moment at which Rebound() throws it back.
                return ActionTime>=(causes?HitAt(e.by):.36f);
            return null;
        }
        // What a fighter counts for, shown at the place it struck from until its card breaks: the numbers decide the blow.
        internal bool InFight(Station s,out Fighter u,out int seat)
        {
            bool strikes=s==attacker;
            seat=strikes?Shot.side:Shot.dest;u=default;
            if(previousView==null||!strikes&&s!=defender||exits.Exists(e=>e.zone==s&&ActionTime>=LeaveAt(e)))return false;
            u=previousView.sides[seat].units[strikes?Shot.slot:Shot.target];
            var now=Goal(s,u);
            if(!u.hidden){
                if(now.id==u.id)u=Stats(s,u,out _,out _);
            }else if(faceDefender>=0&&ActionTime>=.38f*FightAt)
                // Defend() has turned it face up by now. One that falls leaves only its printed numbers.
                u=now.id==faceDefender?now:new Fighter{id=faceDefender,atk=db.cards[faceDefender].atk,def=db.cards[faceDefender].def,guard=u.guard};
            return true;
        }
        float Severity=>Connected?Mathf.Clamp01(Shot.n/3200f):0;
        float Power=>Connected?(deadly?1.18f:.64f+.46f*Severity):.18f;

        void DirectMotion(float p)
        {
            // Pull below the print, hold for recognition and accelerate in the
            // last few frames. The physical card and the beam travel together.
            if(Connected)DefendAt(StrikeAge);
            float take=Ease(.015f,.313f,p);
            float flight=Mathf.InverseLerp(.315f,ArrivalAt,p);
            drive=flight*flight*(.38f+.62f*flight);
            float back=Ease(.546f,.904f,p);
            float brace=take*(1-drive);
            float jab=drive*(1-back);
            float reach=Mathf.Min(4.43f,(dst-src).magnitude*.64f);
            float recoil=Throb(p,.467f,.555f,.7f);
            var here=src+strikeUnit*(-.83f*brace+reach*jab-.58f*recoil)
                +Vector3.up*(.55f*brace+.71f*jab+.4f*Sin(flight*Mathf.PI)+.09f*recoil)
                +strikeSide*(brace*.27f-recoil*.073f);
            float turn=Shot.side==0?0:180;
            var rotation=Quaternion.AngleAxis(-22*brace+14*jab-10*recoil,strikeSide)
                *Quaternion.Euler(0,turn-8*brace+3*jab,0);
            PlaceActing(attacker,Shot.id,here,rotation,1+.2f*brace+.119f*jab);
            if(!launched&&StrikeAge>=-DirectLead){
                launched=true;sound?.Cue("attack");
            }
            if(!swung&&Connected&&StrikeAge>=-DuelAudio.HitLead){
                swung=true;
                if(FinishingStrike)sound?.Cue("finishHit",StrikeSound.Final);
                else sound?.Cue("directHit",Shot.dest==0?StrikeSound.Home:StrikeSound.Away);
            }
            float heat=take*(1-Ease(.352f,.47f,p));
            float size=.82f+2.18f*heat;
            Panel(land,src,Quaternion.identity,size,size);
            Tint(land,Alpha(hue,heat));
            var focus=Vector3.Lerp(here,dst,drive);
            float bloom=Throb(p,.37f,ArrivalAt,.608f);
            float edge=1.07f*heat+(1.38f+.59f*Power)*bloom;
            Panel(flash,focus+Vector3.up*.16f,Quaternion.identity,edge,edge);
            Tint(flash,Alpha(Color.Lerp(hue,Ivory,bloom),Mathf.Clamp01(heat+.69f*bloom)*(1-Ease(.002f,.059f,StrikeAge))));
            if(p<ArrivalAt)return;
            float power=Power;
            if(!collided){
                collided=true;
                if(Connected){
                    CrackAt(dst,power,C(0xff3f2f),Shot.dest);
                    MakeWave(dst,Shake*power*1.25f,null,attacker);
                    if(pets[Shot.dest]&&pets[Shot.dest].isActiveAndEnabled)
                        sound?.Cue("companion",petKinds[Shot.dest]);
                    platforms[Shot.dest].Tap();
                }
            }
            var age=StrikeAge;
            float hold=Mathf.Min(bodyLength-StrikePoint,strike.Last?1.8f:.84f)*.955f;
            float speed=Mathf.Max(1,.69f/hold);
            if(Connected){
                Shock(age*speed,power*Shake*(FinishingStrike||Shot.dest==0?1:.93f),strikeUnit);
                CarryBlow(age,strikeUnit);
                Widen(age,power,hold);
            }
            Spark(dst,Mathf.Clamp01(age/.39f),hue,FinishingStrike?14:Connected?8:3);
        }
        void DirectGuide()
        {
            float p=ActionTime;
            float visible=Ease(0,.096f,p)*(1-Ease(.36f,.452f,p));
            if(visible<=0||attacker==null)return;
            var a=ToUI(attacker.face.transform.position);
            var b=ToUI(arena.TransformPoint(dst));
            var v=(b-a).normalized;
            var warm=Color.Lerp(hue,Ivory,.46f);
            float begin=Ease(.03f,.25f,p);
            var end=Vector2.Lerp(a,b,begin);
            if((end-a).sqrMagnitude>13500)StrikePath(a+v*58,end-v*58,DuelClient.Charge(Shot.side),visible);
            for(int j=0;j<4;j++){
                var d=Rot2(j*Tau/4f+Mathf.PI*.25f);
                float r=65+45*(1-begin);
                Stroke(b+d*r,b+d*(r-16),Alpha(warm,visible*.81f),3);
            }
        }
        void DirectNumber()
        {
            if(!Striking||!Connected)return;
            int font=78+8*Mathf.RoundToInt(17*Severity/8);
            var text="−"+Shot.n;
            // Leave space for the outline and rotation, even for five digits.
            font=Mathf.Min(font,Mathf.FloorToInt(570f/text.Length));
            // Cut the digits while the card is still on its way, not in the frame of the hit.
            if(!collided){if(launched)Width(text,font,Face.Number);return;}
            float time=StrikeAge;
            float visible=Ease(.016f,.074f,time)*(1-(strike.Full?Ease(.72f,1.06f,time):Ease(.82f,.98f,ActionTime)));
            if(visible<=0)return;
            bool local=Shot.dest==0;
            var point=new Vector2(local?268:1344,local?752:221);
            float scale=1+.43f*(1-Ease(.043f,.182f,time));
            // It rises away from the own points. The rival's stand above it already.
            if(local)point.y-=(1-Mathf.Exp(-time*5.3f))*41;
            point.x+=Mathf.Exp(-time*17)*(local?-34:24);
            var matrix=GUI.matrix;
            G.Rotate(local?5:-5,point);
            // One size of letters for the whole hit. A new size every frame would stop the picture just when it lands.
            GUI.matrix*=Matrix4x4.Translate(point)*Matrix4x4.Scale(new Vector3(scale,scale,1))*Matrix4x4.Translate(-point);
            for(int j=0;j<8;j++){
                var pos=point+Rot2(j*Tau/8)*6;
                Mid(Central(pos,590,187),text,font,C(0x260614,.93f*visible),Face.Number,52);
            }
            Mid(Central(point,590,187),text,font,Alpha(Color.Lerp(Ivory,C(0xff4139),Ease(.06f,.21f,time)),visible),Face.Number,52);
            GUI.matrix=matrix;
        }
    }
}
