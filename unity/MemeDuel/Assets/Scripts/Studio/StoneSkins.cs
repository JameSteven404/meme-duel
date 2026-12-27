namespace MemeDuel
{
    // The meme table, then the four materials of the stone one. The numbers are saved in profiles and sent in the
    // LAN handshake, like those of the printed fields.
    internal static partial class StoneArt
    {
        public const int Count=5;
        static readonly string[] names={"Sân meme","Sa thạch","Đá đêm","Ngọc bích","Gạch bông"};
        public static string Name(int skin)=>names[skin];
        public static int Safe(int id)=>id>=0&&id<Count?id:0;
        // The skin to draw. A saved or a visitor's skin that is put away shows as the default one.
        public static int Shown(int id)=>DuelStage.AllDecor?Safe(id):0;
    }
    // The frames of the graveyard and of the banished hole. A choice of its own, whatever the table.
    internal sealed partial class DuelStage
    {
        // Only the default set is offered until it is finished. The saved numbers of the others stay valid. Tests of the others pass -allDecor.
        public static readonly bool AllDecor=System.Array.IndexOf(System.Environment.GetCommandLineArgs(),"-allDecor")>=0;
        static readonly string[] ringNames={"Popcat","Vòng đồng","Giếng cổ","Cổng sao","Nắp cống"};
        public static string RingName(int style)=>ringNames[style];
    }
}
