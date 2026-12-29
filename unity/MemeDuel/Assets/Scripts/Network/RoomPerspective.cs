using System;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    // The host sends a private packet for exactly one seat. This only changes who is called 0 and 1.
    // Use the packet's own revision and action *index* when sending a command.
    internal static class RoomPerspective
    {
        public static Packet ForTable(NewPacket raw,int seat)
        {
            Check(raw,seat);
            // Reading a packet turns it over in place, and the raw one is still needed for the shared code.
            var mine=JsonUtility.FromJson<NewPacket>(JsonUtility.ToJson(raw));
            if(seat==1)mine.state.Cross();
            return mine.Read(Engine.Pool());
        }
        // The library already refused a packet that shows too much. This catches one meant for the other seat.
        static void Check(NewPacket raw,int seat)
        {
            var b=raw?.state;
            if((uint)seat>1||raw.rules!=Tape.Current||b?.sides?.Length!=2||b.actions==null
                ||(b.actions.Length>0)!=(b.actor==seat&&b.winner==-2)
                ||(b.actions.Length==0?raw.hint!=-1:(uint)raw.hint>=b.actions.Length))
                throw new InvalidDataException("Gói phòng không khớp ghế hoặc phiên bản.");
            for(int k=0;k<2;k++){
                var side=b.sides[k];
                bool Wrong(int id)=>k==seat?id<0:id!=-1;
                if(side.units?.Length!=7||side.supports?.Length!=5||Array.Exists(side.hand,Wrong)||Array.Exists(side.extra,Wrong)
                    ||Array.Exists(side.units,u=>u.hidden&&Wrong(u.id))||Array.Exists(side.supports,s=>s.hidden&&Wrong(s.id)))
                    throw new InvalidDataException("Gói phòng không khớp ghế hoặc phiên bản.");
            }
        }
    }
}
