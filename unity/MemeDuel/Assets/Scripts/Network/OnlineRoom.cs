using System;
using System.Globalization;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool onlineAvailable,onlineRoom,onlineReady;
        OnlineTunnel tunnel;
        double onlineDeadline;
        string onlineInvite;
        const string InternetTab="Internet  •  Beta";
        string RoomLabel=>onlineRoom?"Internet":"Phòng LAN";
        string RoomText(string value)=>onlineRoom?DuelLanguage.Display(value).Replace("LAN","Internet"):value;

        void ChooseRoomNetwork(bool online)
        {
            if(RoomLocked||onlineRoom==online)return;
            GUI.FocusControl(null);ConcealRoomCodes();
            onlineRoom=online;onlineInvite=roomProblem=null;inviteField="";
        }
        void NetworkTabs(string version)
        {
            // The messages about two different versions tell both players to look for this word.
            string tag=version==null?"":DuelLanguage.Exact("BẢN")+" "+version;
            if(onlineAvailable&&!RoomLocked&&roomInstallError==null){
                if(Tab(R(736,32,72,48),"LAN",!onlineRoom))ChooseRoomNetwork(false);
                if(Tab(R(816,32,168,48),InternetTab,onlineRoom))ChooseRoomNetwork(true);
                Tag(R(992,32,240,48),tag);
            }else Tag(R(888,32,344,48),(onlineRoom?"Internet":"WI-FI  •  LAN")+(version==null?"":"    /    "+tag));
        }
        static void Tag(Rect r,string text)=>Text(r,text,16,Mint,Face.Bold,TextAnchor.MiddleRight,false,11,true);
        void StartTunnel(bool host,string destination)
        {
            roomProblem=null;
            onlineDeadline=Time.realtimeSinceStartupAsDouble+25;
            try{tunnel=new OnlineTunnel(host,destination);}
            catch(Exception){RoomFailed(InternetCopy.Failure);}
        }
        void StopTunnel()
        {
            tunnel?.Dispose();tunnel=null;onlineReady=false;onlineInvite=null;
        }
        void PollTunnel()
        {
            if(tunnel==null)return;
            if(tunnel.Failed){RoomFailed(InternetCopy.Failure);return;}
            if(onlineReady)return;
            var data=tunnel.TakeResponse();
            if(data==null){
                if(Time.realtimeSinceStartupAsDouble>=onlineDeadline)RoomFailed(InternetCopy.Failure);
                return;
            }
            onlineReady=true;
            if(roomHost){
                roomInvite=OnlineTunnel.Invite(data,roomCode);
                if(roomInvite==null)RoomFailed(InternetCopy.Failure);
            }else{
                if(!OnlineTunnel.Parse(onlineInvite,out _,out string code)||!OnlineTunnel.ValidPort(data)){
                    RoomFailed(InternetCopy.Failure);return;
                }
                onlineInvite=null;
                // The LAN worker sees only a local address, never a pasted IP or port.
                LaunchRoom(false,null,OnlineTunnel.Loopback+":"+data+"/"+code,0);
            }
        }
        void OnlineHosted()
        {
            if(roomIP!=OnlineTunnel.Loopback||tunnel!=null){RoomFailed(InternetCopy.Failure);return;}
            StartTunnel(true,roomPort.ToString(CultureInfo.InvariantCulture));
        }
        void OnlineHostSettings()
        {
            Text(R(784,232,736,48),InternetTab,24,Mint,Face.Bold);
            Para(R(784,296,736,120),InternetCopy.Host,20,Ivory,Face.Plain,16);
            if(Button(R(784,608,736,64),InternetCopy.Create,Mint,true,22,true)){
                GUI.FocusControl(null);OpenRoom(true,OnlineTunnel.Loopback,null);
            }
        }
        void PasteOnlineInvite()
        {
            onlineInvite=null;roomProblem=InternetCopy.Invalid;
            string value;
            try{value=(isAudit?auditRoomClipboard:GUIUtility.systemCopyBuffer)?.Trim();}
            catch(Exception){return;}
            if(!OnlineTunnel.Parse(value,out _,out _))return;
            onlineInvite=value;roomProblem=null;
        }
        void OnlineJoinSettings()
        {
            var e=Event.current;
            if(!Block&&((e.type==EventType.KeyDown&&((e.control&&e.keyCode==KeyCode.V)||
                (e.shift&&e.keyCode==KeyCode.Insert)))||(e.type==EventType.ExecuteCommand&&e.commandName=="Paste"))){
                e.Use();PasteOnlineInvite();
            }
            Text(R(784,232,736,48),"Lời mời từ chủ phòng",22,Ivory,Face.Bold);
            Para(R(784,296,736,80),"Dán cả dòng chủ phòng gửi bằng Ctrl+V hoặc nút Dán lời mời.",18,Pale);
            Border(R(784,392,736,88),Ink,Thin,9);
            Mid(R(800,400,704,72),onlineInvite==null?"MD1.••••.••••":"Mã dùng một lần đã được ẩn",19,
                onlineInvite==null?Pale:Mint,Face.Bold,14);
            if(Button(R(784,496,480,48),"Dán lời mời",Mint,true,18))PasteOnlineInvite();
            if(Button(R(1280,496,240,48),"Xóa",null,onlineInvite!=null)){onlineInvite=roomProblem=null;}
            if(Button(R(784,608,736,64),"VÀO PHÒNG",Sun,onlineInvite!=null,23,true)&&
                OnlineTunnel.Parse(onlineInvite,out string ticket,out _)){
                GUI.FocusControl(null);StartTunnel(false,ticket);
            }
        }
    }
}
