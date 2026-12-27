Shader "MemeDuel/Shatter"
{
    // One printed surface already cut into pieces (Shatter.cs, StonePicture.cs). Whole until its age passes the
    // delay of a piece; that piece then leaves on its own. A card bursts and dissolves, the table drops away.
    Properties {
        _MainTex("Surface",2D)="white"{}
        _Color("Light in the cracks",Color)=(1,.8,.4,1)
        _Age("Seconds since the break",Float)=0
        _Push("Throw, burst",Vector)=(0,0,0,0)
        _Look("Cracks, gravity, life, table",Vector)=(0,0,.6,0)
        _Front("Where the cracks start and how far they got",Vector)=(0,0,99,0)
    }
    SubShader
    {
        Tags { "Queue"="Geometry+2" "RenderType"="Opaque" }
        Pass {
            Cull Off
            CGPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            sampler2D _MainTex;
            float4 _Color,_Push,_Look,_Front;
            float _Age;
            // part: centre of the piece and its number. rim: metres to the nearest crack, delay, 1 on the broken side.
            struct App {float4 pos:POSITION;float2 uv:TEXCOORD0;float4 part:TEXCOORD1;float3 rim:TEXCOORD2;};
            struct Data {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float4 rim:TEXCOORD1;float4 gone:TEXCOORD2;};
            float rnd(float n,float k){return frac(sin(n*127.1+k*311.7)*43758.5453);}
            float3 turn(float3 v,float3 axis,float a){
                float s,c;sincos(a,s,c);
                return v*c+cross(axis,v)*s+axis*dot(axis,v)*(1.-c);
            }
            Data vert(App v){
                Data o;
                float3 at=mul(unity_ObjectToWorld,v.pos).xyz;
                float3 mid=mul(unity_ObjectToWorld,float4(v.part.xyz,1.)).xyz;
                float3 root=mul(unity_ObjectToWorld,float4(0.,0.,0.,1.)).xyz;
                float n=v.part.w,t=max(0.,_Age-v.rim.y),table=_Look.w;
                float a=rnd(n,1.),b=rnd(n,2.),c=rnd(n,3.),d=rnd(n,4.);
                float3 axis=normalize(float3(a-.5,(b-.5)*.5,c-.5)+.001);
                // A slab leans before it lets go, a shard spins at once.
                float angle=table>.5?t*t*(.35+1.1*d):(1.-exp(-3.2*t))*(2.2+4.4*d);
                float3 arm=turn(at-mid,axis,angle);
                float3 away=mid-root;away.y=0.;
                away/=max(.05,length(away));
                float slow=(1.-exp(-4.6*t))/4.6;
                float3 go=(_Push.xyz*(.45+.9*a)+(away*(.5+b)+float3(0.,.5+.9*d,0.))*_Push.w)*slow;
                go.y-=.5*_Look.y*(.8+.4*c)*t*t;
                o.pos=mul(UNITY_MATRIX_VP,float4(mid+go+arm,1.));
                o.uv=v.uv;
                float3 up=turn(float3(0.,1.,0.),axis,angle);
                o.rim=float4(v.rim.x,at.x,at.z,v.rim.z);
                o.gone=float4(t,go.y,abs(up.y),n);
                return o;
            }
            float speckle(float2 p){
                float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);
                #define H(q) frac(sin(dot(q,float2(12.9898,78.233)))*43758.5453)
                return lerp(lerp(H(i),H(i+float2(1,0)),f.x),lerp(H(i+float2(0,1)),H(i+float2(1,1)),f.x),f.y);
            }
            half4 frag(Data i):SV_Target {
                half3 c=_Look.w>.5?tex2Dbias(_MainTex,float4(i.uv,0.,i.rim.w>.5?7.:0.)).rgb:tex2D(_MainTex,i.uv).rgb;
                float t=i.gone.x,table=_Look.w;
                half3 glow=GammaToLinearSpace(_Color.rgb);
                UNITY_BRANCH if(table<.5){
                    // The rounded corners of a card, as in CardSurface.cginc.
                    float2 q=max(abs(i.uv-.5)*2.-float2(.906,.936),0.)*float2(1.,1.46281);
                    clip(.094-length(q));
                    float burn=saturate((t-.16*_Look.z)/(.84*_Look.z));
                    float ash=speckle(i.uv*float2(9.,13.)+i.gone.w)*.7+speckle(i.uv*float2(31.,45.))*.3;
                    clip(ash-burn*1.04+.02);
                    c*=lerp(1.,.55+.65*i.gone.z,saturate(t*9.));
                    c=lerp(c,glow*1.5,(1.-smoothstep(0.,.11,ash-burn))*saturate(burn*9.));
                }
                else clip(i.rim.x);
                float wide=table>.5?.022:.012,aa=fwidth(i.rim.x);
                float reached=saturate((_Front.z-distance(i.rim.yz,_Front.xy))*2.2);
                reached*=table>.5?1.-saturate(t*2.2):1.;
                float crack=(1.-smoothstep(wide,wide+aa,i.rim.x))*_Look.x*reached;
                float ember=exp2(-i.rim.x*(table>.5?17.:34.))*_Look.x*reached*_Color.a;
                c=lerp(c,half3(.006,.004,.01),crack*(table>.5?.92:.5));
                c+=glow*ember*(table>.5?.5:.95);
                UNITY_BRANCH if(table>.5){
                    // The broken side is raw stone, and everything goes dark on its way down.
                    c=lerp(c,c*half3(.16,.13,.2)+half3(.012,.008,.02),saturate(i.rim.w));
                    c=lerp(c,GammaToLinearSpace(half3(.0157,.0353,.1176)),saturate(i.rim.w-1.));
                    c*=lerp(1.,.5+.55*i.gone.z,saturate(t*4.));
                    float deep=saturate(-i.gone.y/10.);
                    clip(.995-deep);
                    c=lerp(c,GammaToLinearSpace(half3(.0157,.0353,.1176)),smoothstep(.05,1.,deep));
                }
                return half4(c,1.);
            }
            ENDCG
        }
    }
}
