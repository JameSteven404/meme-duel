using UnityEngine;
using static MemeDuel.StudioModel;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // Where everything lies, in metres. On the stone table the places, the camera and the card
        // sizes are those measured on the original game's duel screen (docs/rust/MAN-DAU-DO-DAC.md).
        internal const float Column=1.61f;
        static float UnitRow=>Stone?1.81f:1.70f;
        static float BackRow=>Stone?3.43f:3.40f;
        const float PileX=4.83f,UnitScale=.93f;
        static float Rest=>Stone?Float:.066f;
        static float CardSize(Station s)=>Stone?StoneSize(s):UnitScale;
        static readonly Vector3 UnitRim=new Vector3(1.345f,1,.93f),PileRim=new Vector3(1,1,.93f);
        // A long lens keeps the far cards nearly as large as the near ones.
        static float Lens=>Stone?23.96f:22;
        static float Tilt=>Stone?66.89f:62;

        // Coordinates on the centreline of the bevel in build_stage.py.
        // Project both ends of both rows. Using one diagonal makes slots at
        // one end of a perspective row narrower than those at the other.
        public void SlotCorners(Station s,out Vector2 tl,out Vector2 tr,out Vector2 br,out Vector2 bl)
        {
            var t=s.rim;
            tl=ToUI(t.TransformPoint(new Vector3(-.584f,.033f,.878f)));
            tr=ToUI(t.TransformPoint(new Vector3( .584f,.033f,.878f)));
            br=ToUI(t.TransformPoint(new Vector3( .584f,.033f,-.878f)));
            bl=ToUI(t.TransformPoint(new Vector3(-.584f,.033f,-.878f)));
        }
        // The card itself, wherever it is moving, and not its resting place.
        public void FaceCorners(Station s,out Vector2 tl,out Vector2 tr,out Vector2 br,out Vector2 bl)
        {
            var t=s.face.transform;
            tl=ToUI(t.TransformPoint(new Vector3(-.5f,0,.5f)));tr=ToUI(t.TransformPoint(new Vector3(.5f,0,.5f)));
            br=ToUI(t.TransformPoint(new Vector3(.5f,0,-.5f)));bl=ToUI(t.TransformPoint(new Vector3(-.5f,0,-.5f)));
        }
        static Rect Projected(Vector2 tl,Vector2 tr,Vector2 br,Vector2 bl)=>
            Rect.MinMaxRect((tl.x+bl.x)*.5f,(tl.y+tr.y)*.5f,(tr.x+br.x)*.5f,(bl.y+br.y)*.5f);
        public Rect SlotBounds(Station s)
        {
            SlotCorners(s,out var tl,out var tr,out var br,out var bl);
            return Projected(tl,tr,br,bl);
        }
        public Rect Bounds(Station s)=>SlotBounds(s);
        public Rect PrintBounds(Station s,bool guard)
        {
            var centre=s.at+Vector3.up*(s.occupied?s.lift:Rest);
            float scale=CardSize(s)*.5f;
            var x=Vector3.right*((guard?D:W)*scale);
            var z=Vector3.forward*((guard?W:D)*scale);
            // A blow shakes the whole table, and the numbers stay with their card.
            Vector2 At(Vector3 p)=>ToUI(arena.TransformPoint(p));
            return Projected(At(centre-x+z),At(centre+x+z),At(centre+x-z),At(centre-x-z));
        }

        Renderer preview;
        Station previewCell;
        public bool HasPreview(Station s)=>s==previewCell;
        public void ClearPreview()
        {
            previewCell=null;
            if(preview&&preview.enabled)preview.enabled=false;
        }
        public void PreviewAt(Station cell,int id,bool guard)
        {
            // Reuse the actual 3D card material and the resting transform. Never
            // cover a tribute that is still on the board awaiting confirmation.
            if(cell==null||cell.occupied){ClearPreview();return;}
            if(!preview)preview=Plane("Pending play",dressing,Vector3.zero,W,D);
            previewCell=cell;
            float scale=CardSize(cell);
            var tr=preview.transform;
            tr.localPosition=cell.at+Vector3.up*Rest;
            tr.localRotation=Quaternion.Euler(0,(cell.side==1?180:0)+(guard?90:0),0);
            tr.localScale=new Vector3(W*scale,1,D*scale);
            prints.TintFace(preview,id);
            preview.enabled=true;
        }
    }
}
