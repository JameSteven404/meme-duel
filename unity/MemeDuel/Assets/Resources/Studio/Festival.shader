Shader "MemeDuel/Festival"
{
    // The club of the Brazilian dancer, flat like a printed poster. Everything moves on the beat of its track:
    // the drop is at 2.4 s, twelve beats later, at 8.0 s, he turns round for the last time (Finish.cs).
    Properties {
        _Dancer("Dancer: 36 pictures, then their 36 masks",2D)="black"{}
        _Clock("Seconds",Float)=0
        _Trim("Seat",Vector)=(.44,.9,.81,1)
        _Dance("Picture, shown, size, sway",Vector)=(0,0,1,0)
    }
    SubShader {
        Cull Off ZWrite Off ZTest Always
        Pass {
            CGPROGRAM
            #pragma vertex vert_img
            #pragma fragment frag
            #pragma target 3.5
            #include "UnityCG.cginc"
            sampler2D _Dancer;
            float _Clock;
            float4 _Trim,_Dance;
            static const float TAU=6.2831853,DROP=2.4,BEAT=.4666667,HIT=8.;
            static const float3 RED=float3(1.,.055,.075),GOLD=float3(1.,.62,.08),PINK=float3(1.,.09,.46),BLUE=float3(.10,.42,1.),WHITE=float3(1.,.95,.84);
            float rnd(float x){return frac(sin(x*12.9898+7.233)*4374.54);}
            float rnd2(float2 p){return frac(sin(dot(p,float2(12.9898,78.233)))*43758.5453);}
            float3 neon(float n){n=frac(n)*4.;return n<1.?RED:n<2.?GOLD:n<3.?PINK:BLUE;}
            // One picture of the sheet. The four taps blur the dither of the old GIF away.
            float3 tap(float n,float2 uv){
                n=floor(n+.5);
                float2 cell=float2(fmod(n,8.),8.-floor(n/8.));
                uv=clamp(uv,.004,.996);
                return tex2Dlod(_Dancer,float4((cell+uv)/float2(8.,9.),0.,0.)).rgb;
            }
            float3 soft(float n,float2 uv){
                float2 d=float2(.72/384.,.72/270.);
                return .25*(tap(n,uv+d)+tap(n,uv-d)+tap(n,uv+float2(d.x,-d.y))+tap(n,uv+float2(-d.x,d.y)));
            }
            float body(float n,float2 uv){
                float inside=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
                return inside*soft(n+36.,uv).r;
            }
            // Where the frame of a dancer lies: foot is the middle of its lower edge, in screen heights.
            float2 place(float2 p,float2 foot,float tall){return (p-foot)/float2(tall*1.4222222,tall)+float2(.5,0.);}
            float beam(float2 p,float2 from,float angle,float spread){
                float2 way=float2(sin(angle),-cos(angle)),q=p-from;
                float along=dot(q,way),across=abs(q.x*way.y-q.y*way.x);
                float w=.012+spread*max(0.,along);
                return step(0.,along)*(1.-smoothstep(w*.55,w,across))*exp2(-1.15*along);
            }
            float2 ball(float2 p,float2 at,float r,float t){
                float2 q=(p-at)/r;float d=length(q);
                if(d>1.)return float2(0.,0.);
                float lat=asin(clamp(q.y,-1.,1.)),lon=asin(clamp(q.x/max(.02,cos(lat)),-1.,1.))+t*.9;
                float2 f=float2(lon*5.,lat*5.5);
                float2 e=abs(frac(f)-.5);
                float shine=pow(rnd2(floor(f)+floor(t*2.)),3.);
                return float2(1.,(.10+.95*shine)*step(max(e.x,e.y),.43)*(.45+.55*sqrt(1.-d*d)));
            }
            // Heads, shoulders and raised hands of the front rows, black against the light.
            float crowd(float2 p,float row,float jump){
                float wide=.115+.02*row,x=p.x/wide+row*.5,n=floor(x),best=0.;
                for(int k=-1;k<=1;k++){
                    float id=n+k+row*37.;
                    float up=-.445+.055*rnd(id)-.05*row+.026*abs(sin((jump+.5*rnd(id+9.))*TAU*.5));
                    float2 q=float2((x-n-k-.5-.3*(rnd(id+3.)-.5))*wide,p.y-up);
                    float head=1.-smoothstep(.0245,.0265,length(q*float2(1.12,1.)));
                    float chest=1.-smoothstep(.0,.003,max(abs(q.x)-.047+.6*max(0.,q.y+.045),q.y+.028));
                    best=max(best,max(head,chest));
                    float side=rnd(id+5.)>.5?1.:-1.;
                    if(rnd(id+7.)>.52){
                        float2 a=float2(side*.040,-.040),b=float2(side*(.050+.018*sin(jump*TAU*.5+id)),.075+.02*rnd(id+1.));
                        float h=saturate(dot(q-a,b-a)/dot(b-a,b-a));
                        best=max(best,1.-smoothstep(.0095,.0115,length(q-a-(b-a)*h)));
                        best=max(best,1.-smoothstep(.0135,.0155,length(q-b)));
                    }
                }
                return best;
            }
            half4 frag(v2f_img i):SV_Target {
                float t=_Clock;
                float2 uv=i.uv,p=(uv-.5)*float2(1.7777778,1.);
                float b=(t-DROP)/BEAT,on=step(DROP,t)*step(t,HIT),step1=floor(b);
                // Two beats a second, so what a beat adds to lamps, beams, floor and dancer stays below a flash:
                // under .10 of relative luminance, or under a quarter of a ten degree view (WCAG 2.3.1).
                float pulse=exp2(-frac(b)*4.2)*on;
                float hall=smoothstep(DROP-.02,DROP+.05,t);
                // The last beat before the turn is dark and silent.
                float hush=smoothstep(7.50,7.56,t)*(1.-step(HIT,t));
                float finish=smoothstep(HIT-.005,HIT+.02,t),after=max(0.,t-HIT);
                float bar=floor(b/4.);
                // The wall: lamps in a grid, one new pattern a beat, always dimmer than the man in front of it.
                float2 grid=uv*float2(32.,18.),cell=floor(grid),in1=abs(frac(grid)-.5);
                float2 mid=(cell+.5)/float2(32.,18.)-float2(.5,.52);mid.x*=1.7777778;
                float ring=frac(length(mid)*1.7-step1*.25);
                float bars=step(frac(rnd(cell.x+step1*3.)+.15),1.-uv.y+.12);
                float cross=step(.5,frac((mid.x*sign(mid.x)+mid.y)*1.6-step1*.25));
                float lit=bar<.5?smoothstep(.52,.6,ring):bar<1.5?cross:bars;
                float lamp=1.-smoothstep(.30,.40,max(in1.x,in1.y));
                float3 c=lerp(float3(.022,.006,.030),float3(.050,.010,.045),uv.y);
                float3 tone=neon((step1+floor(length(mid)*3.4))*.25);
                c+=hall*lamp*tone*(.030+lit*(.10+.14*pulse));
                // Specks of the mirror balls drift over everything behind the stage.
                float2 s=float2(p.x+.10*t,p.y+.045*sin(p.x*3.+t))*8.5;
                float2 sq=frac(s)-.5;
                c+=hall*WHITE*.30*step(.60,rnd2(floor(s)))*(1.-smoothstep(.045,.15,length(sq*float2(1.,1.5))));
                // Beams from the ceiling swing over in two beats.
                for(int k=0;k<6;k++){
                    float x=(k-2.5)*.33,sway=.55*sin(b*TAU*.25+k*1.9);
                    c+=hall*neon(k*.25+floor(b*.5)*.25)*beam(p,float2(x,.56),sway-.35*x,.085)*(.20+.18*pulse);
                }
                float2 one=ball(p,float2(-.60,.355),.078,t),two=ball(p,float2(.60,.355),.078,t+3.);
                float rope=step(.355,p.y)*(1.-smoothstep(.0015,.003,abs(abs(p.x)-.60)));
                c=lerp(c,float3(.12,.10,.13),rope*hall);
                c=lerp(c,WHITE*one.y,one.x*hall);c=lerp(c,WHITE*two.y,two.x*hall);
                // The dance floor: glass tiles that change colour with every beat.
                float below=-.19-p.y;
                if(below>0.){
                    float depth=.105/(below+.035);
                    float2 f=float2(p.x*depth*2.6,depth*3.4+.2);
                    float2 id=floor(f),e=abs(frac(f)-.5);
                    float edge=1.-smoothstep(.44,.47,max(e.x,e.y*1.02));
                    float roll=rnd2(id+step1*float2(1.7,.9));
                    float3 tile=neon(roll)*(.05+(.16+.22*pulse)*step(.40,rnd(roll*91.)));
                    c=lerp(c,float3(.012,.006,.018)+tile*edge*hall,smoothstep(0.,.012,below));
                }
                c*=1.-.93*hush;
                // The last picture: one hard burst of red and gold behind the grin.
                float a=atan2(p.y-.06,p.x);
                float ray=step(.5,frac(a/TAU*16.+after*.10));
                float3 burst=lerp(RED*.62,GOLD,ray)*(1.05-.62*length(p-float2(0.,.06)));
                burst=lerp(burst,WHITE,exp2(-11.*length(p-float2(0.,.10)))*.5);
                float shut=smoothstep(8.62,9.05,t);
                c=lerp(c,burst*(1.-.45*shut),finish);
                // Two more of him on the side stages from the second bar on, as flat cut-outs.
                float side=smoothstep(4.20,4.33,t)*(1.-hush)*(1.-finish);
                if(side>0.){
                    for(int m=0;m<2;m++){
                        float sgn=m==0?-1.:1.;
                        float2 q=place(p,float2(sgn*(.53+.10*(1.-side)),-.335+.020*pulse),.54);
                        if(m==1)q.x=1.-q.x;
                        float n=fmod(_Dance.x+(m==0?33.:3.),36.);
                        float hole=body(n,q);
                        float line1=step(.42,frac(p.y*90.));
                        c=lerp(c,lerp(m==0?PINK:GOLD,WHITE,.25*pulse)*(.34+.50*line1),hole*side*.92);
                    }
                }
                // The man himself, a shape against the light before the drop and again before the last turn.
                if(_Dance.y>0.){
                    float tall=.86*_Dance.z;
                    float2 q=place(p,float2(_Dance.w,-.47),tall);
                    float hole=body(_Dance.x,q);
                    if(hole>.003){
                        float3 skin=soft(_Dance.x,q);
                        float2 r=float2(.017,.012);
                        float left=saturate(hole-body(_Dance.x,q+float2(-r.x,r.y))),right=saturate(hole-body(_Dance.x,q+float2(r.x,r.y)));
                        float face=hall*(1.-hush);
                        float3 who=skin*lerp(.10,1.16+.10*pulse,max(face,finish));
                        who+=(left*PINK+right*lerp(BLUE,GOLD,.35))*lerp(1.5,.62+.5*pulse,max(face,finish))*(1.-.55*hush);
                        c=lerp(c,who,hole*_Dance.y);
                    }
                }
                // Lasers join for the last bar.
                float beams=smoothstep(6.08,6.16,t)*(1.-hush)*(1.-finish);
                if(beams>0.)for(int l=0;l<2;l++){
                    float sgn=l==0?-1.:1.;
                    float2 o=p-float2(sgn*.90,-.30);
                    float g=atan2(o.y,-sgn*o.x)*9.+.8*sin(b*TAU*.125+l);
                    float line2=1.-smoothstep(0.,.0035/max(.05,length(o))*9.,abs(frac(g)-.5)-.004);
                    c+=beams*(l==0?PINK:BLUE)*line2*.75*step(0.,g)*step(g,7.)*(.35+.65*step(.4,rnd(floor(g)+step1)));
                }
                // The crowd jumps on every beat and stands still when the music stops.
                float jump=t<DROP?0.:hush>0.?floor(b):b;
                float back=crowd(p,0.,jump)*smoothstep(1.7,2.4,t),front=crowd(p-float2(.06,0.),1.,jump+.12)*smoothstep(1.7,2.4,t);
                float3 dark=float3(.012,.004,.016);
                c=lerp(c,dark+hall*(1.-hush)*neon(step1*.25)*.055,back);
                c=lerp(c,dark,front);
                // Before the drop: one lamp for each card, then only the middle of the stage.
                float wait=1.-hall;
                if(wait>0.){
                    float3 cone=0.;
                    for(int j=0;j<5;j++){
                        float hit=t-(.533333+.2333333*j);
                        float x=(j-2.)*.2544;
                        cone+=neon(j*.25)*beam(p,float2(x,.62),0.,.105)*step(0.,hit)*(.42+.55*exp2(-hit*7.))*(1.-smoothstep(1.62,1.95,t));
                    }
                    float narrow=smoothstep(1.70,2.10,t)*(1.-smoothstep(2.27,2.34,t));
                    cone+=WHITE*beam(p,float2(0.,.62),0.,lerp(.22,.10,narrow))*.62*narrow;
                    c+=cone*wait;
                }
                // Two flashes in the whole scene, more than five seconds apart.
                c+=WHITE*(.62*exp2(-9.*max(0.,t-DROP))*hall*(1.-finish)+.75*exp2(-8.*after)*finish);
                float hood=smoothstep(8.10,8.45,t);
                c*=1.-hood*.78*smoothstep(.40,.24,uv.y);
                c+=_Trim.rgb*.05*hood;
                c*=1.-.42*smoothstep(.62,1.30,length((uv-.5)*float2(1.92,1.61)));
                return half4(GammaToLinearSpace(saturate(c)),1);
            }
            ENDCG
        }
    }
}
