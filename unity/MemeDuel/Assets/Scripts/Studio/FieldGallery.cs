using UnityEngine;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        int viewKey=-1;
        public int ViewKey=>viewKey;
        public bool ViewingItem=>viewKey!=-1;
        Prop featured;
        readonly Prop[,] collection=new Prop[2,propMeshes.Length];
        Transform gallery,disc;
        Renderer backdrop;
        float yaw,tilt;
        public float FieldYaw=>yaw;
        public float FieldTilt=>tilt;
        public float ItemYaw {get;private set;}
        public float ItemTilt {get;private set;}

        void ResetExhibit()
        {
            if(gallery)gallery.gameObject.SetActive(false);
            if(featured!=null)featured.carrier.gameObject.SetActive(false);
            featured=null;viewKey=-1;
            cam.farClipPlane=85;
            yaw=0;tilt=60;
            HighlightProp();
            foreach(var seat in playing)if(seat!=null)foreach(var item in seat.props)item.Reset(reduced);
        }
        public void ViewProp(int key)
        {
            if(key<0||key>=ObjectCount)return;
            if(!gallery){
                gallery=Node("Ornament gallery",root,Vector3.up*36).transform;
                disc=DisplayBase(gallery,Mint);
                backdrop=Plane("Gallery floor",gallery,new Vector3(0,-.47f,0),80,80);
                backdrop.sharedMaterial=Paint("Lightwell","scenery",Color.white);
                Aura(gallery,new Vector3(0,.006f,0),2f,1.94f,C(0x030319,.75f),1);
            }
            if(featured!=null)featured.carrier.gameObject.SetActive(false);
            gallery.gameObject.SetActive(true);
            if(!ViewingItem)foreach(var side in playing)foreach(var prop in side.props)prop.Reset(reduced);
            viewKey=key;
            int id=SceneryCode(key),seat=key/ObjectsPerSeat;
            Color tint=Accent(fieldSkin[seat],seat);
            Tint(backdrop,tint);
            Tint(disc.GetComponent<Renderer>(),tint);
            featured=collection[seat,id]??=new Prop(id,gallery,tint);
            featured.carrier.gameObject.SetActive(true);
            featured.Reset(reduced);
            float size=Mathf.Max(.81f,Mathf.Max(featured.Size.x,Mathf.Max(featured.Size.y,featured.Size.z)));
            float radius=.716f*size;
            disc.localScale=Vector3.one*radius;
            backdrop.transform.localPosition=Vector3.down*(radius*.465f);
            // Place camera and floor in an isolated volume, keeping the real
            // field intact even during selection changes and rapid backtracking.
            displayedVolume=silhouettes[id]??=featured.FlightVolume(radius);
            cam.farClipPlane=24;
            AimItem(-16,34);
            BindPropShadow();
        }
        void TickExhibit(float dt)=>featured.Frame(dt,clock,reduced);
        public void AimItem(float horizontal,float vertical)
        {
            ItemYaw=Mathf.DeltaAngle(0,horizontal);
            ItemTilt=Mathf.Clamp(vertical,16,79);
            FitItem(ItemYaw,ItemTilt);
        }
        public void CloseItem()
        {
            if(!ViewingItem)return;
            gallery.gameObject.SetActive(false);
            featured.carrier.gameObject.SetActive(false);
            featured=null;viewKey=-1;cam.farClipPlane=85;
            AimField(yaw,tilt);
            BindPropShadow();
        }

        // A separate in-match framing fits both streets without disturbing
        // the default projection for card combat and hand placement.
        public void FieldOverview(bool wide)
        {
            if(!IsDuel||ViewingItem||Busy)return;
            if(wide&&Stone)Look(Vector3.back*.441f,30.4f,Tilt,0,Lens);
            else if(wide){MateLook(53);Look(new Vector3(0,.05f,-.45f),25.4f,53,0,31);}
            else LookBase();
        }

        // Reframe the entire rectangle for the new azimuth. Include the high
        // roofs and the projecting lower plinths when fitting the safe area.
        // The decoration room keeps its choices on the right and may look at one part only.
        public const float ChoicePanel=376;
        // A picture with depths can turn a little, never all the way round.
        void AimPicture(float horizontal,float vertical)
        {
            yaw=Mathf.Clamp(Mathf.DeltaAngle(0,horizontal),-3,3);
            tilt=Mathf.Clamp(vertical,Tilt-3,Tilt+3);
            var middle=Vector3.back*.441f;
            var q=Quaternion.Euler(tilt,yaw,0);
            float slope=Mathf.Tan(Lens*.5f*Mathf.Deg2Rad),aside=ChoicePanel/900;
            MateLook(tilt);
            if(album!=Stands&&album!=Rings){
                // Closer while it turns, so that the edge of the picture stays outside.
                float distance=Mathf.Lerp(30.4f,27,Mathf.Abs(yaw)/3);
                Look(middle+q*Vector3.right*(aside*slope*distance),distance,tilt,yaw,Lens);
                return;
            }
            // The picture was taken from the player's place. Seen from anywhere else it tears, so a close look uses a longer lens.
            var focus=album==Stands?new Vector3(MateX+.9f,.1f,MateZ):new Vector3(Pit.x-.2f,0,-2.1f);
            var eye=middle-q*Vector3.forward*23.9f;
            slope*=12.5f/Vector3.Distance(eye,focus);
            var turn=Quaternion.FromToRotation(q*Vector3.forward,focus-eye)*q;
            cam.fieldOfView=2*Mathf.Atan(slope)*Mathf.Rad2Deg;
            cam.transform.SetPositionAndRotation(eye,turn*Quaternion.Euler(0,Mathf.Atan(aside*slope)*Mathf.Rad2Deg,0));
        }
        public void AimField(float horizontal=0,float vertical=60)
        {
            if(Stone){AimPicture(horizontal,vertical);return;}
            yaw=Mathf.DeltaAngle(0,horizontal);
            tilt=Mathf.Clamp(vertical,19,73);
            const float fov=31;
            var middle=new Vector3(0,.21f,-.58f);
            Vector3 low=new Vector3(-9.59f,-.22f,-5.97f),high=new Vector3(9.59f,1.18f,5.82f);
            var q=Quaternion.Euler(tilt,yaw,0);
            var inv=Quaternion.Inverse(q);
            float slope=Mathf.Tan(fov*.5f*Mathf.Deg2Rad),distance=4,room=(1600-ChoicePanel)/900-.05f;
            for(int i=0;i<8;i++){
                var v=inv*(new Vector3((i&1)==0?low.x:high.x,(i&2)==0?low.y:high.y,(i&4)==0?low.z:high.z)-middle);
                distance=Mathf.Max(distance,Mathf.Max(Mathf.Abs(v.x)/room,Mathf.Abs(v.y)/.782f)/slope-v.z);
            }
            MateLook(tilt);
            Look(middle+q*Vector3.right*(ChoicePanel/900*slope*distance),distance,tilt,yaw,fov);
        }
    }
}
