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

        // The first window on a profile keeps this file open until its process ends, even after a crash.
        // Any later window may read the profile and never writes to it.
        public static string ViewOnlyText=>Newer?"Hồ sơ này đã mở bằng bản Meme Duel mới hơn. Bản này chỉ để xem, hãy mở bản mới để chơi và lưu.":
            "Cửa sổ này chỉ để xem. Đóng cửa sổ kia rồi mở lại game để chơi và lưu.";
        public static bool ViewOnly {get;private set;}
        // An older game drops every field it does not know from the files it saves, so window.lock
        // carries the newest format that wrote here, and a game of a lower one only looks. Raise this
        // in the release that first saves something the last release would lose.
        const int Format=1;
        public static bool Newer {get;private set;}
        static FileStream claim;
        public static void Claim()
        {
            Release();
            for(int tries=0;;tries++){
                try{
                    Directory.CreateDirectory(Root);
                    claim=new FileStream(Path.Combine(Root,"window.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);
                    // Empty up to 0.4.0-beta.2.
                    int seen=claim.ReadByte();
                    if(seen>Format){Release();ViewOnly=Newer=true;}
                    else if(seen<Format){claim.Position=0;claim.WriteByte(Format);claim.Flush(true);}
                    return;
                }catch(IOException e) when((e.HResult&0xffff)==32){
                    // The last game may still be closing.
                    if(tries==60){ViewOnly=true;return;}
                    Thread.Sleep(25);
                }catch(Exception e){
                    // A folder that cannot be written reports its own error at the first save.
                    Debug.LogWarning(e.Message);return;
                }
            }
        }
        public static void Release(){claim?.Dispose();claim=null;ViewOnly=Newer=false;}
        static void RequireWriter(){if(ViewOnly)throw new InvalidOperationException(ViewOnlyText);}
        public static void DismissWarning()=>Warning=null;

        // Unity can materialise an absent list as an empty one even with
        // FromJsonOverwrite. Check the shape of required, top-level arrays
        // in the game's own JSON after decoding. Never match text inside a
        // receipt, a nested object, or an escaped string. No per-card copies.
        internal static bool HasArrays(string json,params string[] names)
        {
            if(json==null||names.Length>31)return false;
            int depth=0,seen=0;
            for(int i=0;i<json.Length;i++){
                char token=json[i];
                if(token=='{'||token=='['){depth++;continue;}
                if(token=='}'||token==']'){if(--depth<0)return false;continue;}
                if(token!='"')continue;
                int first=++i;
                while(i<json.Length&&json[i]!='"'){
                    if(json[i]=='\\')i++;
                    i++;
                }
                if(i>=json.Length)return false;
                if(depth!=1)continue;
                int pos=i+1;
                while(pos<json.Length&&char.IsWhiteSpace(json[pos]))pos++;
                if(pos==json.Length||json[pos++]!=':')continue;
                for(int k=0;k<names.Length;k++){
                    string key=names[k];
                    if(key.Length!=i-first||string.CompareOrdinal(json,first,key,0,key.Length)!=0)continue;
                    while(pos<json.Length&&char.IsWhiteSpace(json[pos]))pos++;
                    int bit=1<<k;
                    if((seen&bit)!=0||pos==json.Length||json[pos]!='[')return false;
                    seen|=bit;
                    break;
                }
            }
            return depth==0&&seen==(1<<names.Length)-1;
        }

        // Do not surface storage keys such as "ledger" or "pending-<id>".
        // Labels are translated with the rest of the sentence when displayed.
        static string SaveLabel(string file)
        {
            if(file=="player")return "hồ sơ";
            if(file=="collection")return "“Kho bài”";
            if(file=="ledger")return "“Sổ sưu tầm”";
            if(file=="framing")return "“Căn ảnh”";
            if(file=="last"||file.StartsWith("replay-",StringComparison.Ordinal))return "“Ván đã chơi”";
            if(file.StartsWith("practice-",StringComparison.Ordinal))return "“Tập mở màn”";
            if(file.StartsWith("pending-",StringComparison.Ordinal))return "“Hành trình của bạn”";
            return "ván đấu";
        }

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

        // A virus scan or a backup can hold a file for a moment.
        static bool Busy(Exception e)=>e is IOException&&(e.HResult&0xffff) is 32 or 33;
        static string Text(string path)
        {
            for(int tries=0;;tries++){
                try{return File.ReadAllText(path,Utf8);}
                catch(IOException e) when(Busy(e)&&tries<10){Thread.Sleep(20);}
            }
        }
        // File.Exists conflates absence with access errors. A writer must not
        // initialize an empty wallet when the old one simply cannot be read.
        static bool ExistsForWrite(string path)
        {
            try{
                if((File.GetAttributes(path)&FileAttributes.Directory)!=0)
                    throw new IOException("Đường dẫn bản lưu không phải tệp.");
                return true;
            }catch(FileNotFoundException){return false;}
        }
        static T Parse<T>(string path,Func<T,bool> accept,Func<string,T> decode) where T:class
        {
            if(new FileInfo(path).Length>Limit){
                if(decode!=null)throw new NotSupportedException("Bản lưu vượt 4 MB.");
                throw new InvalidDataException("Bản lưu vượt 4 MB.");
            }
            string data=Text(path).Trim();
            if(data.Length<3||data[0]!='{'||data[data.Length-1]!='}')
                throw new InvalidDataException("Bản lưu bị thiếu dữ liệu.");
            var result=decode==null?JsonUtility.FromJson<T>(data):decode(data);
            if(result==null||accept!=null&&!accept(result))
                throw new InvalidDataException("Dữ liệu không khớp với bản lưu này.");
            return result;
        }

        public static T Read<T>(string file,Func<T,bool> accept=null,bool refresh=false) where T:class=>
            Read(file,accept,refresh,null);
        internal static T ReadTransaction<T>(string file,Func<string,T> decode,Func<T,bool> accept) where T:class=>
            Read(file,accept,true,decode??throw new ArgumentNullException(nameof(decode)));
        static T Read<T>(string file,Func<T,bool> accept,bool refresh,Func<string,T> decode) where T:class
        {
            var path=PathOf(file);
            if(decode!=null){
                if(!ExistsForWrite(path)&&!ExistsForWrite(path+".bak"))return null;
            }else if(!Has(file))return null;
            try{
                var primary=Parse(path,accept,decode);
                // Only a validated re-read under the writer lock may lift this
                // flag. A read-only peek at a replay must not clear it.
                if(refresh)fallback.Remove(path);
                return primary;
            }
            // Only missing or malformed bytes justify rolling back a transaction.
            // A sharing violation or a newer save format must leave both copies alone.
            catch(Exception error) when(decode==null||error is FileNotFoundException||
                error is InvalidDataException||error is ArgumentException){
                // A writer waits for a file that is only busy. The copy before it would replace it.
                if(refresh&&Busy(error))throw;
                fallback.Add(path);
                if(!File.Exists(path+".bak"))throw;
                try{
                    var backup=Parse(path+".bak",accept,decode);
                    if(warned.Add(path))Warning="Đang dùng bản dự phòng của "+SaveLabel(file)+". Tệp cũ được giữ riêng khi lưu.";
                    return backup;
                // A transaction must know a backup that is only busy or newer from one that is damaged too.
                }catch(Exception e) when(decode==null||!Busy(e)&&e is not NotSupportedException){
                    throw new InvalidDataException("Không đọc được bản lưu hoặc bản dự phòng.",error);
                }
            }
        }

        static byte[] Snapshot(object data)
        {
            var bytes=Utf8.GetBytes(data is string s?s:JsonUtility.ToJson(data));
            if(bytes.Length>Limit)throw new InvalidDataException("Bản lưu vượt 4 MB.");
            return bytes;
        }

        // Even an existing folder may block on storage. Use the captured
        // destination on the writer, never the current profile or Unity API.
        static void WriteSnapshot(string path,byte[] bytes,string backup,string receipt)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            Write(path,bytes,backup,receipt);
        }

        // Serialize the exact revision on Unity's thread. The worker owns
        // only a path and a fresh byte array. File replacement and Flush(true)
        // are identical to the foreground path. Recovery uses Store instead.
        public static Task StoreMove(string file,object data,string receipt=null)
        {
            RequireWriter();
            var path=PathOf(file);
            if(Keep(path))throw new InvalidOperationException("Cần giữ lại bản lỗi trước khi lưu ván.");
            var bytes=Snapshot(data);
            return Task.Run(()=>WriteSnapshot(path,bytes,path+".bak",receipt));
        }

        public static void Store(string file,object data,string receipt=null,bool preservePrevious=false)
        {
            RequireWriter();
            var bytes=Snapshot(data);
            var path=PathOf(file);
            bool keep=preservePrevious||Keep(path);
            string backup=path+(keep?".old-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fffffff")+".json":".bak");
            WriteSnapshot(path,bytes,backup,receipt);
            if(keep){
                preserve.Remove(path);fallback.Remove(path);
                Warning="Đã lưu "+SaveLabel(file)+" và giữ bản cũ trong thư mục dữ liệu của game.";
            }
        }

        static void RemoveTemp(string path)
        {
            try{File.Delete(path);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        static void FlushCopy(string path,byte[] bytes)
        {
            bool created=false;
            try{
                using(var stream=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    created=true;
                    stream.Write(bytes,0,bytes.Length);
                    stream.Flush(true);
                }
            }catch{
                if(created)RemoveTemp(path);
                throw;
            }
        }
        static void Publish(string temp,string path,string backup)
        {
            if(File.Exists(path)){
                if((File.GetAttributes(path)&FileAttributes.ReadOnly)!=0)
                    throw new UnauthorizedAccessException("Tệp "+Path.GetFileName(path)+" đang ở chế độ chỉ đọc.");
                File.Replace(temp,path,backup);
            }else File.Move(temp,path);
        }

        // The extra field is part of the primary and its copy, not a second
        // authority. JsonUtility skips unknown fields in older readers. Only
        // the recovery path needs the exact prefix to route a displaced copy
        // without running the engine or JsonUtility on the writer thread.
        const string WinPrefix="{\"winReceipt\":\"";
        static string WinHeader(string receipt)=>WinPrefix+receipt+"\",";
        public static string MarkWin(string json,string receipt)=>WinHeader(receipt)+json.Substring(1);
        static string Receipt(byte[] bytes)
        {
            string head=Encoding.ASCII.GetString(bytes,0,Math.Min(bytes.Length,64));
            if(!head.StartsWith(WinPrefix,StringComparison.Ordinal))return null;
            int end=head.IndexOf("\",",WinPrefix.Length,StringComparison.Ordinal);
            return end>WinPrefix.Length?head.Substring(WinPrefix.Length,end-WinPrefix.Length):null;
        }
        static string Waiting(string root,string slot)=>Path.Combine(root,slot+".win.wait");
        static string SlotOf(string receipt)
        {
            if(receipt==null)return null;
            const string duel="pending-duel-",chapter="pending-chapter-";
            if(receipt.StartsWith(duel,StringComparison.Ordinal)&&
               ulong.TryParse(receipt.Substring(duel.Length),System.Globalization.NumberStyles.HexNumber,
                   System.Globalization.CultureInfo.InvariantCulture,out var seed)&&receipt==duel+seed.ToString("x16"))return "table";
            if(receipt.StartsWith(chapter,StringComparison.Ordinal)&&int.TryParse(receipt.Substring(chapter.Length),out var id)&&
               id>=0&&receipt==chapter+id)return "chapter";
            return null;
        }
        static bool SameBytes(string path,byte[] bytes)=>File.Exists(path)&&new FileInfo(path).Length==bytes.Length&&
            bytes.AsSpan().SequenceEqual(File.ReadAllBytes(path));

        // An older slip is the same JSON without the routing field. A failed
        // ledger write must not create a new archive on each retry.
        static bool SamePending(string path,byte[] bytes,string name)
        {
            if(SameBytes(path,bytes))return true;
            int offset=WinHeader(name).Length;
            return File.Exists(path)&&new FileInfo(path).Length==bytes.Length-offset+1&&
                SameBytes(path,Utf8.GetBytes("{"+Utf8.GetString(bytes,offset,bytes.Length-offset)));
        }

        // A second window may replace both the slot and its backup. Before
        // doing so, rescue the waiting copy only if the current primary is
        // byte-for-byte identical. Lock the slot before the queue, never vice
        // versa. The main thread still has to replay and validate this win.
        static void RecoverWaiting(string root,string slot)
        {
            var path=Waiting(root,slot);
            if(!File.Exists(path))return;
            if(new FileInfo(path).Length>Limit){RemoveTemp(path);return;}
            var bytes=File.ReadAllBytes(path);
            string name=Receipt(bytes);
            if(SlotOf(name)!=slot||!SameBytes(Path.Combine(root,slot+".json"),bytes)){
                RemoveTemp(path);
                return;
            }
            using(Lock(root,"pending")){
                var target=Path.Combine(root,name+".json");
                if(SamePending(target,bytes,name))RemoveTemp(path);
                else Publish(path,target,target+".old-"+Guid.NewGuid().ToString("N")+".json");
            }
        }
        public static void RecoverWaiting(string slot)
        {
            var root=Root;
            if(ViewOnly||!File.Exists(Waiting(root,slot)))return;
            using(Lock(root,slot+"-commit"))RecoverWaiting(root,slot);
        }

        // If another writer already moved our copy, never touch its new one.
        static bool PublishLast(string root,string path,string backup,byte[] bytes,string receipt,out byte[] previous)
        {
            previous=null;
            string slot=SlotOf(receipt);
            if(slot==null)throw new ArgumentException(nameof(receipt));
            using(Lock(root,slot+"-commit")){
                string staged=Waiting(root,slot),primary=Path.Combine(root,slot+".json");
                if(!SameBytes(staged,bytes)||!SameBytes(primary,bytes)){
                    // A later result may be visible already. If the other game
                    // is ongoing, remember what we saw before flushing our copy.
                    using(Lock(root,"last-commit")){
                        if(!File.Exists(path))return false;
                        if(new FileInfo(path).Length>Limit)throw new InvalidDataException("Bản lưu vượt 4 MB.");
                        previous=File.ReadAllBytes(path);
                        return SameBytes(primary,previous);
                    }
                }
                try{using(Lock(root,"last-commit"))Publish(staged,path,backup);}
                catch{RemoveTemp(staged);throw;} // The receipt or queued proof is already durable.
                return true;
            }
        }

        // Both slots, including losses and draws, share one "last". Hold its
        // lock only while comparing and replacing, never while flushing. The
        // other window may already have started a third game in the meantime.
        internal static void CommitLast(string temp,string backup,bool displaced,byte[] previous)
        {
            string root=Path.GetDirectoryName(temp),path=Path.Combine(root,"last.json");
            using(Lock(root,"last-commit")){
                if(displaced&&(previous==null?File.Exists(path):!SameBytes(path,previous)))
                    RemoveTemp(temp);
                else Publish(temp,path,backup);
            }
        }

        public static void Write(string path,byte[] bytes,string backup=null,string receipt=null)
        {
            RequireWriter();
            string root=Path.GetDirectoryName(path),file=Path.GetFileName(path);
            byte[] previous=null;
            if(file=="last.json"&&receipt!=null&&PublishLast(root,path,backup,bytes,receipt,out previous))return;
            string temp=path+"."+Guid.NewGuid().ToString("N")+".new";
            FlushCopy(temp,bytes);
            try{
                if(file=="last.json")CommitLast(temp,backup,receipt!=null,previous);
                else if(file=="table.json"||file=="chapter.json"){
                    string slot=Path.GetFileNameWithoutExtension(file);
                    using(Lock(root,slot+"-commit")){
                        RecoverWaiting(root,slot);
                        string staged=null;
                        if(receipt!=null){
                            if(SlotOf(receipt)!=slot||Receipt(bytes)!=receipt)throw new ArgumentException(nameof(receipt));
                            staged=Waiting(root,slot);
                            FlushCopy(staged,bytes);
                        }
                        try{Publish(temp,path,backup);}
                        catch{if(staged!=null)RemoveTemp(staged);throw;}
                    }
                }else Publish(temp,path,backup);
            }catch{
                RemoveTemp(temp);
                throw;
            }
        }
    }
}
