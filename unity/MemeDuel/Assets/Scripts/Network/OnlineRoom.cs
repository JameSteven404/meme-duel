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
            if(onlineAvailable&&!RoomLocked&&roomInstallError==null){
                if(Tab(R(775,42,74,47),"LAN",!onlineRoom))ChooseRoomNetwork(false);
                if(Tab(R(858,42,165,47),InternetTab,onlineRoom))ChooseRoomNetwork(true);
                Right(R(1030,45,180,46),version??"",16,Mint);
            }else{
                Right(R(868,45,344,46),onlineRoom?"Internet  •  "+version:
                    version==null?"WI-FI  •  LAN":"WI-FI  •  LAN    /    BẢN "+version,16,Mint);
            }
        }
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
            Text(R(798,260,700,49),InternetTab,24,Mint,Face.Bold);
            Para(R(798,321,700,120),InternetCopy.Host,20,Ivory,Face.Plain,16);
            SelectFirstPlayer();
            if(Button(R(798,615,700,72),InternetCopy.Create,Mint,true,22,true)){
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
            Text(R(798,260,700,49),"Lời mời từ chủ phòng",22,Ivory,Face.Bold);
            Para(R(798,316,700,76),"Dán cả dòng chủ phòng gửi bằng Ctrl+V hoặc nút Dán lời mời.",18,Pale);
            Border(R(798,408,700,86),Ink,Thin,9);
            Mid(R(810,414,676,72),onlineInvite==null?"MD1.••••.••••":"Mã dùng một lần đã được ẩn",19,
                onlineInvite==null?Pale:Mint,Face.Bold,14);
            if(Button(R(798,511,453,49),"Dán lời mời",Mint,true,18))PasteOnlineInvite();
            if(Button(R(1265,511,233,49),"Xóa",null,onlineInvite!=null)){onlineInvite=roomProblem=null;}
            if(Button(R(798,615,700,72),"VÀO PHÒNG",Sun,onlineInvite!=null,23,true)&&
                OnlineTunnel.Parse(onlineInvite,out string ticket,out _)){
                GUI.FocusControl(null);StartTunnel(false,ticket);
            }
        }
    }
}
