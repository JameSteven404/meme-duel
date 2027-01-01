using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using UnityEngine;

namespace MemeDuel
{
    // The room keeps both sets of choices until it closes. Zero is the first item in each set.
    internal readonly struct LanDecor
    {
        internal readonly int skin,familiar,stand,ring;
        internal LanDecor(int skin,int familiar,int stand,int ring)
        {
            if((uint)skin>=StoneArt.Count||(uint)stand>=StoneArt.Count||(uint)ring>=StoneArt.Count||
                !DuelFamiliar.Valid(familiar))throw new InvalidDataException("Mã trang trí phòng không hợp lệ.");
            this.skin=skin;this.familiar=familiar;this.stand=stand;this.ring=ring;
        }
        internal bool Same(LanDecor other)=>
            skin==other.skin&&familiar==other.familiar&&stand==other.stand&&ring==other.ring;
    }

    // The native worker owns sockets, credentials, timers and the authoritative match.
    // Neither a room key nor its replay is part of a Unity save or a log message.
    internal sealed class LanTransport : IDisposable
    {
        const string Dll="meme_duel_lan";
        const CallingConvention Abi=CallingConvention.Cdecl;
        const uint Protocol=8;
        [DllImport(Dll,CallingConvention=Abi)] static extern uint lan_protocol();
        [DllImport(Dll,CallingConvention=Abi)] static extern long lan_local_version([In] byte[] library,int length);
        [DllImport(Dll,CallingConvention=Abi)] static extern uint lan_open([In] byte[] message);
        [DllImport(Dll,CallingConvention=Abi)] static extern int lan_send(uint handle,[In] byte[] message);
        [DllImport(Dll,CallingConvention=Abi)] static extern IntPtr lan_poll(uint handle);
        [DllImport(Dll,CallingConvention=Abi)] static extern void lan_release(IntPtr message);
        [DllImport(Dll,CallingConvention=Abi)] static extern void lan_close(uint handle);
        [DllImport(Dll,CallingConvention=Abi)] internal static extern uint lan_running();

        [Serializable] sealed class Host
        {
            public string op="host", ip, deck;
            public int port,skin,familiar,stand,ring;
        }
        [Serializable] sealed class Join
        {
            public string op="join",invite,deck;
            public int skin,familiar,stand,ring;
        }
        [Serializable] sealed class Again
        {
            public string op="rematch",deck;
            public int round;
        }
#pragma warning disable CS0649
        [Serializable] internal sealed class Event
        {
            public string kind,error,invite,ip,code,home,away;
            // The coin before each round: the step, the side of each seat, the side that landed up and the seat that chooses.
            public string stage;
            public int[] faces;
            public int side,chooser;
            public int port,seat,round,serial,first,ms,seconds,remainingMs,rev,winner;
            // Milliseconds left for each seat, whose time runs, and how long the film before that may take.
            public int[] clock;
            public int ticking=-1,grace;
            // How long this waited for a frame of the game, in milliseconds.
            public int age;
            [NonSerialized] public float arrived;
            public int homeSkin,awaySkin,homeFamiliar,awayFamiliar,homeStand,awayStand,homeRing,awayRing;
            LanDecor Home=>new LanDecor(homeSkin,homeFamiliar,homeStand,homeRing);
            LanDecor Away=>new LanDecor(awaySkin,awayFamiliar,awayStand,awayRing);
            internal LanDecor Near=>seat==0?Home:Away;
            internal LanDecor Far=>seat==0?Away:Home;
            public bool resumed,fatal,homeReady,awayReady;
            public NewPacket packet;
        }
#pragma warning restore CS0649

        // Only check on entering LAN. Offline play and deck previews must still
        // work if LAN is absent. The core catalogue is immutable for this process.
        internal static string VersionLabel {get;private set;}
        internal static string CheckInstallation()
        {
            if(VersionLabel!=null)return null;
            const string fix="Đóng game và giải nén lại toàn bộ gói Windows vào thư mục mới.";
            try {
                // An older DLL can share the catalogue but omit valid zero-valued fields.
                if(lan_protocol()!=Protocol)return "Thư viện LAN trên máy này khác phiên bản. "+fix;
                // Hash the exact core response, never a Unity reserialization.
                var library=Encoding.UTF8.GetBytes(Engine.LibraryJson());
                long tag=lan_local_version(library,library.Length);
                if(tag<0||tag>uint.MaxValue)return "Dữ liệu bài và thư viện LAN trên máy này khác bản. "+fix;
                VersionLabel=tag.ToString("X8",System.Globalization.CultureInfo.InvariantCulture);
                return null;
            }
            catch(DllNotFoundException){return "Máy này thiếu thư viện LAN. "+fix;}
            catch(EntryPointNotFoundException){return "Thư viện LAN trên máy này đã cũ. "+fix;}
            catch(Exception){return "Chưa kiểm tra được bản LAN trên máy này. "+fix;}
        }

        uint handle;
        readonly LanDecor mine;
        LanDecor? rival;
        LanTransport(string json,LanDecor decor)
        {
            mine=decor;
            if(VersionLabel==null)throw new InvalidOperationException("Cần kiểm tra bản LAN trước khi ghép phòng.");
            var bytes=Encode(json);
            try { handle=lan_open(bytes); }
            finally { Array.Clear(bytes,0,bytes.Length); }
            if(handle==0)throw new InvalidOperationException("Không mở được phòng. Hãy kiểm tra lời mời và thử lại.");
        }
        static byte[] Encode(string text)
        {
            if(string.IsNullOrEmpty(text)||text.IndexOf('\0')>=0||Encoding.UTF8.GetByteCount(text)>4096)
                throw new InvalidDataException("Dữ liệu phòng không hợp lệ.");
            return Encoding.UTF8.GetBytes(text+'\0');
        }
        public static LanTransport Listen(string ip,int port,string deck,LanDecor decor)
        {
            return new LanTransport(JsonUtility.ToJson(new Host{
                ip=ip,port=port,deck=deck,skin=decor.skin,familiar=decor.familiar,stand=decor.stand,ring=decor.ring
            }),decor);
        }
        public static LanTransport Connect(string invite,string deck,LanDecor decor)
        {
            if(string.IsNullOrWhiteSpace(invite)||invite.Length>160)
                throw new InvalidDataException("Dán trọn lời mời do chủ phòng gửi.");
            return new LanTransport(JsonUtility.ToJson(new Join{
                invite=invite.Trim(),deck=deck,skin=decor.skin,familiar=decor.familiar,stand=decor.stand,ring=decor.ring
            }),decor);
        }
        public Event Poll()
        {
            if(handle==0)return null;
            var p=lan_poll(handle);
            if(p==IntPtr.Zero)return null;
            try {
                var data=Marshal.PtrToStringUTF8(p);
                if(data==null)throw new InvalidDataException("Gói mạng trống.");
                var e=JsonUtility.FromJson<Event>(data)??throw new InvalidDataException("Gói mạng không hợp lệ.");
                if(e.kind is "toss" or "state"){
                    var far=e.Far;
                    if((uint)e.seat>1||!mine.Same(e.Near)||rival.HasValue&&!rival.Value.Same(far))
                        throw new InvalidDataException("Trang trí trong phòng không khớp.");
                    rival=far;
                }
                return e;
            }
            finally { lan_release(p); }
        }
        bool Send(string json)=>handle!=0&&lan_send(handle,Encode(json))==1;
        public bool Play(int round,int revision,int index)=>
            Send("{\"op\":\"play\",\"round\":"+round+",\"rev\":"+revision+",\"index\":"+index+"}");
        public bool Surrender(int round,int revision)=>
            Send("{\"op\":\"surrender\",\"round\":"+round+",\"rev\":"+revision+"}");
        public bool Rematch(int round,string deck)=>Send(JsonUtility.ToJson(new Again{round=round,deck=deck}));
        public bool Face(int round,int face)=>Send("{\"op\":\"face\",\"round\":"+round+",\"face\":"+face+"}");
        public bool Order(int round,bool first)=>
            Send("{\"op\":\"order\",\"round\":"+round+",\"first\":"+(first?"true":"false")+"}");
        // The film of this packet is over, so the time of the one asked starts.
        public bool Seen(int round,int serial)=>
            Send("{\"op\":\"seen\",\"round\":"+round+",\"serial\":"+serial+"}");
        public bool Sync()=>Send("{\"op\":\"sync\"}");
        internal bool SimulateDrop()=>Send("{\"op\":\"drop\"}");
        public void Dispose()
        {
            uint old=handle;handle=0;
            if(old!=0)lan_close(old);
        }
    }
}
