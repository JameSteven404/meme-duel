using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Threading;

namespace MemeDuel
{
    // A single helper belongs to a single room. Neither the capability nor the
    // Noise key is a process argument. Only the capability crosses this pipe.
    internal sealed class OnlineTunnel : IDisposable
    {
        const string Prefix="MD1.";
        const int TicketLength=128,CodeLength=64;
        const string Alphabet="0123456789ABCDEFGHJKMNPQRSTVWXYZ";
        public const string Loopback="127.0.0.1";
        public static string Executable=>Path.Combine(Path.GetDirectoryName(UnityEngine.Application.dataPath),"iroh-tunnel.exe");
        public static bool ValidTicket(string text)
        {
            if(text==null||text.Length!=TicketLength)return false;
            foreach(char c in text)if(!(c>='0'&&c<='9'||c>='a'&&c<='f'))return false;
            return true;
        }
        static bool ValidCode(string text)
        {
            if(text==null||text.Length!=CodeLength)return false;
            for(int i=0;i<text.Length;i++){
                if(i%5==4?text[i]!='-':Alphabet.IndexOf(text[i])<0)return false;
            }
            return true;
        }
        public static string Invite(string ticket,string code)=>
            ValidTicket(ticket)&&ValidCode(code)?Prefix+ticket+"."+code:null;
        public static bool Parse(string value,out string ticket,out string code)
        {
            ticket=code=null;
            int separator=Prefix.Length+TicketLength;
            if(value==null||value.Length!=separator+1+CodeLength||
                !value.StartsWith(Prefix,StringComparison.Ordinal)||value[separator]!='.')return false;
            string endpoint=value.Substring(Prefix.Length,TicketLength),key=value.Substring(separator+1);
            if(!ValidTicket(endpoint)||!ValidCode(key))return false;
            ticket=endpoint;code=key;
            return true;
        }
        public static bool ValidPort(string value)=>int.TryParse(value,NumberStyles.None,
            CultureInfo.InvariantCulture,out int port)&&port>=1024&&port<=65535&&
            value==port.ToString(CultureInfo.InvariantCulture);

        static Thread worker;
        readonly object gate=new object();
        Process process;
        bool stopping;
        volatile bool failed;
        string response;
        public bool Failed=>failed;
        public string TakeResponse()=>Interlocked.Exchange(ref response,null);
        public OnlineTunnel(bool host,string target)
        {
            if(host?!ValidPort(target):!ValidTicket(target))throw new ArgumentException();
            string path=Executable;
            var thread=new Thread(()=>Run(path,host,target)){IsBackground=true,Name="Meme Duel Internet"};
            worker=thread;
            thread.Start();
        }
        void Run(string path,bool host,string target)
        {
            using(var child=new Process()){
                try{
                    child.StartInfo=new ProcessStartInfo{
                        FileName=path,Arguments="--stdio",WorkingDirectory=Path.GetDirectoryName(path),
                        UseShellExecute=false,CreateNoWindow=true,
                        RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true
                    };
                    lock(gate){if(stopping)return;}
                    if(!child.Start())return;
                    lock(gate){if(stopping)return;process=child;}
                    child.BeginErrorReadLine(); // Discard diagnostics. Never mirror them to Player.log.
                    byte[] line=Encoding.ASCII.GetBytes((host?"host ":"join ")+target+"\n");
                    try{
                        var input=child.StandardInput.BaseStream;
                        input.Write(line,0,line.Length);input.Flush();
                    }finally{Array.Clear(line,0,line.Length);}
                    string ready=child.StandardOutput.ReadLine();
                    if(ready==null||!ready.StartsWith("ready ",StringComparison.Ordinal))return;
                    string data=ready.Substring(6);
                    if(host?!ValidTicket(data):!ValidPort(data))return;
                    Interlocked.Exchange(ref response,data);
                    child.WaitForExit();
                }catch(Exception){ /* The UI reports only a generic connection failure. */ }
                finally{
                    failed=true;
                    lock(gate){process=null;}
                    Shutdown(child);
                }
            }
        }
        static void Shutdown(Process child)
        {
            try{child.StandardInput.Close();}catch(Exception){}
            try{if(!child.WaitForExit(1500))child.Kill();}catch(Exception){}
        }
        // A game that ends while its helper still runs stays in memory without a window.
        public static void WaitClosed()=>worker?.Join(2500);
        public void Dispose()
        {
            Process child;
            lock(gate){if(stopping)return;stopping=true;child=process;}
            // Closing the pipe also interrupts a worker waiting for readiness.
            // shortcut: the room says goodbye on its own thread. Wait for that word instead of a fixed time if it still gets lost.
            if(child!=null)ThreadPool.QueueUserWorkItem(_=>{Thread.Sleep(400);Shutdown(child);});
        }
    }
}
