using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace MemeDuel
{
    // Keep one previously committed copy. If an old or damaged file cannot be
    // decoded, preserve those exact bytes separately on the next successful save.
    internal static class Journal
    {
        const int Limit=4*1024*1024;
        static readonly UTF8Encoding Utf8=new UTF8Encoding(false,true);
        static readonly HashSet<string> preserve=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        // A file which failed to decode may be healed in a second window.
        // Explicit Protect marks invalid *content* and outlives parsing the JSON.
        static readonly HashSet<string> fallback=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        static readonly HashSet<string> warned=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        public static string Root { get; set; }=Application.persistentDataPath;
        public static string PathOf(string file)=>Path.Combine(Root,file+".json");
        public static bool Has(string file)=>File.Exists(PathOf(file))||File.Exists(PathOf(file)+".bak");
        static bool Keep(string path)=>preserve.Contains(path)||fallback.Contains(path);
        public static bool NeedsRecovery(string file)=>Keep(PathOf(file));
        public static void Protect(string file)=>preserve.Add(PathOf(file));
        public static string Warning {get;private set;}
        public static void DismissWarning()=>Warning=null;

        // Two game windows share this folder. The system releases the handle
        // even after a crash, so an old lock file never blocks a later save.
        public static FileStream Lock(string file)=>Lock(Root,file);
        public static Task<FileStream> LockAsync(string file)
        {
            var root=Root;
            return Task.Run(()=>Lock(root,file));
        }
        static FileStream Lock(string root,string file)
        {
            Directory.CreateDirectory(root);
            for(int tries=0;;tries++){
                try{return new FileStream(Path.Combine(root,file+".lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);}
                catch(IOException) when(tries<50){Thread.Sleep(20);}
            }
        }

        static T Parse<T>(string path,Func<T,bool> accept) where T:class
        {
            if(new FileInfo(path).Length>Limit)throw new InvalidDataException("Bản lưu vượt 4 MB.");
            string data=File.ReadAllText(path,Utf8).Trim();
            if(data.Length<3||data[0]!='{'||data[data.Length-1]!='}')
                throw new InvalidDataException("Bản lưu bị thiếu dữ liệu.");
            var result=JsonUtility.FromJson<T>(data);
            if(result==null||accept!=null&&!accept(result))
                throw new InvalidDataException("Dữ liệu không khớp với bản lưu này.");
            return result;
        }

        public static T Read<T>(string file,Func<T,bool> accept=null,bool refresh=false) where T:class
        {
            var path=PathOf(file);
            if(!Has(file))return null;
            try{
                var primary=Parse(path,accept);
                // Only a validated re-read under the writer lock may lift this
                // flag. A read-only peek at a replay must not clear it.
                if(refresh)fallback.Remove(path);
                return primary;
            }
            catch(Exception error){
                fallback.Add(path);
                if(!File.Exists(path+".bak"))throw;
                try{
                    var backup=Parse(path+".bak",accept);
                    if(warned.Add(path))Warning="Đang dùng bản dự phòng của "+file+". Tệp cũ được giữ riêng khi lưu.";
                    return backup;
                }catch(Exception){throw new InvalidDataException("Không đọc được bản lưu hoặc bản dự phòng.",error);}
            }
        }

        static byte[] Snapshot(object data)
        {
            var bytes=Utf8.GetBytes(data is string s?s:JsonUtility.ToJson(data));
            if(bytes.Length>Limit)throw new InvalidDataException("Bản lưu vượt 4 MB.");
            Directory.CreateDirectory(Root);
            return bytes;
        }

        // Serialize the exact revision on Unity's thread. The worker owns
        // only a path and a fresh byte array. File replacement and Flush(true)
        // are identical to the foreground path. Recovery uses Store instead.
        public static Task StoreMove(string file,object data)
        {
            var path=PathOf(file);
            if(Keep(path))throw new InvalidOperationException("Cần giữ lại bản lỗi trước khi lưu ván.");
            var bytes=Snapshot(data);
            return Task.Run(()=>Write(path,bytes,path+".bak"));
        }

        public static void Store(string file,object data)
        {
            var bytes=Snapshot(data);
            var path=PathOf(file);
            bool keep=Keep(path);
            string backup=path+(keep?".old-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fffffff")+".json":".bak");
            Write(path,bytes,backup);
            if(keep){
                preserve.Remove(path);fallback.Remove(path);
                Warning="Đã lưu "+file+" và giữ bản cũ trong thư mục dữ liệu của game.";
            }
        }

        public static void Write(string path,byte[] bytes,string backup=null)
        {
            string temp=path+"."+Guid.NewGuid().ToString("N")+".new";
            bool created=false;
            try{
                using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    created=true;
                    stream.Write(bytes,0,bytes.Length);
                    stream.Flush(true);
                }
                if(File.Exists(path)){
                    if((File.GetAttributes(path)&FileAttributes.ReadOnly)!=0)
                        throw new UnauthorizedAccessException("Tệp "+Path.GetFileName(path)+" đang ở chế độ chỉ đọc.");
                    File.Replace(temp,path,backup);
                }else File.Move(temp,path);
                created=false;
            }finally{
                if(created&&File.Exists(temp))try{File.Delete(temp);}catch(IOException){}catch(UnauthorizedAccessException){}
            }
        }
    }
}
