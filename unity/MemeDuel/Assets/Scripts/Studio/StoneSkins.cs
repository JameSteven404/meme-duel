namespace MemeDuel
{
    // The local review of three default surfaces consumes no extra saved or LAN IDs.
    // The ID sent over a wire stays 0. Only the picture queue sees 5, 6 and 7.
    internal static partial class StoneArt
    {
        public const int Count=5, Meme=4, DraftCount=3;
        static readonly string[] names={"","Sa thạch","Đá đêm","Ngọc bích","Sân meme"};
        static readonly string[] desks={"Phím khuya","Quán mèo","Băng tím"};
        public static int BoardOption {get;private set;}
        public static int Draft(int i)=>(uint)i<DraftCount?i:0;
        public static void SetBoardOption(int i)=>BoardOption=Draft(i);
        internal static int PictureID(int id)=>id==0?Count+BoardOption:id;
        public static string BoardName(int i)=>desks[Draft(i)];
        public static string Name(int skin)=>skin==0?BoardName(BoardOption):skin>=Count?BoardName(skin-Count):names[skin];
        public static int Safe(int id)=>(uint)id<Count?id:0;
        // Appearance on a visiting seat is independent of rights in the local album.
        public static int Shown(int id)=>Safe(id);
    }
    // The frames of the graveyard and of the banished hole. A choice of its own, whatever the table.
    internal sealed partial class DuelStage
    {
        // Printed fields and the legacy showroom remain opt-in.
        public static readonly bool AllDecor=System.Array.IndexOf(System.Environment.GetCommandLineArgs(),"-allDecor")>=0;
        static readonly string[] ringNames={"Popcat","Vòng đồng","Giếng cổ","Cổng sao","Nắp cống"};
        public static string RingName(int style)=>ringNames[style];
    }
}
