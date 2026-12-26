using UnityEngine;
using V = UnityEngine.Vector3;
using C = UnityEngine.Color;

namespace MemeDuel
{
    public sealed partial class DuelFamiliar
    {
        // Evaluate from the two clocks on every sample. Playback can jump straight
        // from a knock-out to the wind-up, with no accumulated joint rotations.
        readonly struct Gesture
        {
            public readonly float breath, sway, wind, lift, spring, swipe, hurt, comfort,
                startle, cheer, loss, wave, tap, blink, twitch;
            public Gesture(Reaction cue,float t,float a,bool still,DefenseSample hit)
            {
                float move=still?0:1;
                breath=move*Mathf.Sin(2.33f*t);
                sway=move*Mathf.Sin(1.38f*t+.32f);
                bool big=cue==Reaction.Extra||cue==Reaction.Win;
                bool up=big||cue==Reaction.Summon;
                wind=up?Pulse(a,.103f,.233f):cue==Reaction.Attack?Pulse(a,.071f,.145f):0;
                lift=up?Pulse(a,.316f,.733f):0;
                spring=big?Pulse(a-.136f,.201f,.389f):0;
                swipe=cue==Reaction.Attack?Pulse(a-.044f,.144f,.469f):0;
                hurt=cue==Reaction.Damage||cue==Reaction.Lose?Pulse(a,.119f,.503f):hit.impact;
                comfort=cue==Reaction.Heal?Pulse(a,.314f,1.12f):0;
                startle=cue==Reaction.Trap?Pulse(a,.105f,.557f):hit.alert;
                cheer=cue==Reaction.Win?Smooth(a/.354f):0;
                loss=cue==Reaction.Lose?Smooth(a/.285f):hit.slump;
                tap=cue==Reaction.Tap?Pulse(a,.325f,1.023f):0;
                wave=cue==Reaction.Win?.64f*Pulse(a-.082f,.286f,1.147f)+.36f*cheer:tap;
                float cycle=Mathf.Repeat(t,5.73f);
                blink=move*Mathf.Max(Bell(cycle,2.36f,.067f),Mathf.Max(
                    Bell(cycle,2.59f,.053f),Bell(cycle,5.12f,.074f)));
                twitch=move*Bell(Mathf.Repeat(t,4.37f),1.82f,.107f);
            }
        }

        void Pose()
        {
            var d=defending ? defense : default;
            var m=new Gesture(reaction,clock,elapsed,reducedMotion,d);
            float move=reducedMotion?0:1;
            float lean=Mathf.Clamp01((lookElevation-10)/57f);
            float weight=Loaf?.46f:Soot?1.09f:1;
            float jump=(.113f*m.spring+.084f*d.air*d.power+.014f*m.startle)*weight;
            float settle=(reaction==Reaction.Win||reaction==Reaction.Extra)?Pulse(elapsed-.471f,.102f,.255f):0;
            float dip=(.047f*m.wind+.067f*m.hurt+.029f*d.brace+.043f*d.land+
                .045f*settle+.048f*m.loss-.034f*m.spring)*move;
            root.localScale=new V(1+.38f*dip,1-dip,1+.42f*dip);
            root.localPosition=new V(move*weight*(.121f*d.sway-.014f*d.brace)*d.push*d.power,
                move*jump-(soleHeight+.001f)*root.localScale.y,
                move*weight*(.065f*d.sway*d.power+.055f*m.hurt-.088f*m.swipe));

            // The seat stays planted. The torso can lean, but its lower hull is
            // supported independently of the head, even at the top-down camera.
            float pulse=move*(.025f*m.lift+.012f*m.comfort-.020f*m.loss);
            spine.localPosition=new V(.007f*m.sway,Chest.y+.017f+.008f*m.breath+pulse,Loaf?.074f:.019f);
            spine.localRotation=Quaternion.Euler(lean*5+move*(9*d.sway-4*d.brace-5*m.swipe),
                2*m.sway+move*(11*m.swipe-8*m.startle),move*(-8*d.push*d.sway+4*m.wave));
            SupportBody(V.zero,Chest,ChestPower);
            V neck=Loaf?new V(0,.235f,-.372f+.126f*lean):
                Soot?new V(.018f,.493f,-.144f+.174f*lean):new V(0,.482f,-.135f+.176f*lean);
            neck.y+=.005f*m.breath+move*(.024f*m.lift+.027f*m.startle-(Loaf?.026f:.046f)*m.loss-.012f*d.brace);
            if(Loaf)neck.y+=.051f*move*m.swipe;
            face.localPosition=spine.localPosition+spine.localRotation*neck;
            float gaze=Mathf.Clamp(8f+(lookElevation-7)*.74f,6,57);
            float pitch=gaze+1.25f*m.breath+move*(5*m.lift+7*m.comfort-9*m.swipe-
                6*m.hurt-12*m.loss-3*d.brace-3*d.land);
            float yaw=3.3f*m.sway+move*(14*m.startle-10*m.wave+12*m.swipe-9*d.push*d.sway);
            float roll=(Soot?-6:Loaf?2:0)+2*m.sway+move*(11*m.tap-8*m.startle-
                7*m.hurt+6*m.comfort-9*m.loss-6*d.push*d.sway);
            face.localRotation=Quaternion.Euler(pitch,yaw,roll);

            for(int i=0;i<2;i++)
            {
                KitExpression(i,m,d);
                KitArm(i,m,d,gaze);
            }
            bool sore=defending?d.wince:m.loss>.13f||m.hurt>.19f;
            bool pleased=!sore&&(m.cheer>.10f||m.lift>.22f||m.tap>.23f||m.comfort>.30f);
            Show(grin,pleased);
            Show(smile,!pleased&&!sore);
            Show(frown,sore);

            float flick=move*(m.twitch+.78f*m.wave+.64f*m.lift+.52f*m.swipe+.60f*m.startle);
            float follow=move*Mathf.Sin(clock*1.38f-.83f);
            if(Soot)
            {
                tail.localRotation=Quaternion.Euler(3*m.sway,5*m.breath,
                    1.3f*follow+move*(-3*m.hurt+2*m.swipe-3*m.loss));
                flourish.localRotation=Quaternion.Euler(-8*m.breath,8*follow,11*follow-14*flick);
                scarf.localRotation=Quaternion.Euler(5*follow,-8*m.sway,3*m.breath-18*flick);
            }
            else
            {
                // The stage briefly enlarges the defender by 22.5%. Lift
                // the curl with the guard, away from the raised stand rim.
                float tuck=defending?move*Smooth((d.time+.45f)/.22f)*(1-Smooth((d.time-.295f)/.30f)):0;
                tail.localPosition=TailBase+new V(-.018f,Loaf?.059f:.090f,.016f)*tuck;
                tail.localRotation=Quaternion.Euler(0,1.8f*m.sway,0);
                flourish.localRotation=Quaternion.Euler(1+follow+4*flick,2*follow,-5*flick);
            }
            C tint=sore?Pink:pleased?Mint:Sky;
            tint.a=move*(reaction==Reaction.Idle?0:Pulse(elapsed,.079f,.304f)*(sore?.14f:.07f));
            paint.SetColor(Flash,tint);
        }

        void KitExpression(int i,Gesture m,DefenseSample d)
        {
            float s=i==0?-1:1;
            float move=reducedMotion?0:1;
            float fold=move*(16*m.hurt+22*m.loss+14*d.brace-8*m.startle-4*m.lift);
            float flick=i==0?m.twitch:move*Bell(Mathf.Repeat(clock,6.18f),4.2f,.13f);
            ears[i].localRotation=Quaternion.Euler(-2*m.breath+6*flick+fold*.38f,
                s*(7*flick+1.6f*m.sway),-s*(fold+11*flick+1.3f*m.breath));
            float wink=i==1||Loaf?Mathf.Max(m.tap,move*m.wave):0;
            float squeeze=move*Mathf.Max(m.loss,m.hurt);
            eyelids[i].localRotation=Quaternion.Euler(0,0,s*18*squeeze);
            float shut=defending?DefenseBlink(s):Mathf.Max(m.blink,Mathf.Max(
                Mathf.Max(wink,m.comfort),Mathf.Max(m.loss,m.hurt)));
            shut=Mathf.Clamp01(shut);
            float alert=Loaf?.22f:0;
            // Narrow the cornea against the curved cheek. The two corners
            // follow a different tangent on each face as the lids meet.
            float close=Smooth(shut/.84f);
            float slope=Loaf?0:Soot?4:2;
            float turn=Loaf?10:Soot?16:14;
            float offset=Loaf?.002f:Soot?.013f:.007f;
            var open=eyes[i];
            open.localScale=new V(1,1-.88f*close+alert*Mathf.Max(m.startle,m.swipe),1-.80f*close);
            open.localRotation=Quaternion.Euler(-slope*close,-s*turn*close,0);
            open.localPosition=eyelids[i].localPosition+new V(0,-.012f*close,-offset*close);
            Show(open,shut<.72f);
            Show(eyelids[i],shut>=.72f);
        }

        void KitArm(int i,Gesture m,DefenseSample d,float gaze)
        {
            float side=i==0?-1:1;
            V socket=Loaf?new V(side*.252f,-.023f,-.277f):
                Soot?new V(side*.156f,.069f,-.102f):new V(side*.197f,.063f,-.113f);
            V shoulder=spine.localPosition+spine.localRotation*socket;
            V palm=Loaf?new V(side*.149f,.115f,-.414f):
                Soot?(i==0?new V(-.170f,.116f,-.340f):new V(.224f,.263f,-.282f)):
                new V(side*.127f,.266f,-.343f);
            float angle=Loaf?0:Soot?(i==0?2:22):13;
            float raised=0;
            if(!reducedMotion)
            {
                float lag=.031f*(1+side*d.push);
                float guard=defending?Smooth((d.time+.401f-lag)/.22f)*
                    (1-Smooth((d.time-.033f-lag)/.255f)):0;
                float reach=i==0?m.swipe:.13f*m.swipe;
                float wave=i==1?m.wave:.17f*m.tap;
                float stretch=reaction==Reaction.Summon?(i==0?.52f:.18f):reaction==Reaction.Win?.73f:.87f;
                float raise=Mathf.Max(wave,stretch*m.lift+(defending?0:(i==1?.42f:.06f)*m.startle));
                if(Loaf)raise*=.78f;
                float flutter=Mathf.Sin(19*elapsed)*wave;
                float height=Loaf?-.076f:-.116f;
                float x=Loaf?.475f:Soot?.396f:.433f;
                V pose=face.localPosition+face.localRotation*new V(side*(x+.035f+.034f*flutter),height,-.338f);
                V block=face.localPosition+face.localRotation*new V(side*.228f,-.176f,-.442f);
                palm=V.Lerp(palm,pose,raise);
                palm=V.Lerp(palm,block,guard);
                // Carry the paw around the cheek on its way up and down.
                raised=Mathf.Max(raise,guard);
                float arc=4*raised*(1-raised);
                palm+=new V(side*(.091f+.07f*guard),Loaf?.043f:0,Loaf?-.164f:-.143f)*arc;
                if(Loaf)shoulder+=new V(.070f*side,0,-.130f)*raised;
                palm+=(Loaf?new V(side*.055f,.154f,-.198f):new V(side*.029f,.164f,-.245f))*reach;
                float knead=(Loaf?.020f:.062f)*m.comfort*(.71f+side*.29f*Mathf.Sin(elapsed*13f));
                palm.y+=knead+(Loaf?0:.017f)*m.hurt;
                angle=Mathf.Lerp(angle,86f+gaze,raised)+6*flutter+58*reach;
            }

            // Two independent bones meet at the elbow. Bend to the outside and
            // shorten the visible forearm as it folds, without scaling the toes.
            V span=palm-shoulder;
            float distance=span.magnitude;
            shoulder+=span.normalized*Mathf.Min(.095f,Mathf.Max(0,distance-.539f));
            span=palm-shoulder;
            V pole=new V(side,-.5f,.36f-1.14f*raised);
            V bend=V.ProjectOnPlane(pole,span);
            float curve=.112f-.062f*Smooth((span.magnitude-.268f)/.21f)+.072f*raised;
            V elbow=(shoulder+palm)*.5f+bend*curve;
            if(Loaf&&!reducedMotion)elbow.y-=.080f*m.swipe;
            elbow.y=Mathf.Max(.158f,elbow.y);
            SetLimb(upper[i],shoulder,elbow);
            SetLimb(lower[i],elbow,palm);
            paws[i].localPosition=palm;
            paws[i].localRotation=Quaternion.Euler(angle,side*8,side*4);
        }

        static void SetLimb(Transform limb,V start,V end)
        {
            V axis=end-start;
            limb.localPosition=start;
            limb.localRotation=Quaternion.FromToRotation(V.down,axis);
            limb.localScale=new V(1,Mathf.Max(.22f,axis.magnitude/Limb),1);
        }
    }
}
