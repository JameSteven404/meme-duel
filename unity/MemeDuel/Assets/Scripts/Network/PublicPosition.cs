using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace MemeDuel
{
    // A short visual comparison between two players. Not a room credential.
    // Always hash the raw seats in host order, before the guest rotates them.
    // The independent serializer in arena/lan/examples/lan_peer.rs checks parity.
    internal static class PublicPosition
    {
        static void Text(BinaryWriter output,string value)
        {
            byte[] bytes=Encoding.UTF8.GetBytes(value??"");
            output.Write(bytes.Length);
            output.Write(bytes);
        }
        static void Pile(BinaryWriter output,int[] cards)
        {
            output.Write(cards.Length);
            foreach(int id in cards)output.Write(id);
        }
        static void Tallies(BinaryWriter output,Tally[] list)
        {
            output.Write(list.Length);
            foreach(var t in list){Text(output,t.name);output.Write(t.n);}
        }
        static void Marks(BinaryWriter output,Mark[] list)
        {
            output.Write(list.Length);
            foreach(var m in list){output.Write(m.id);Text(output,m.text);}
        }
        static void WriteSupport(BinaryWriter output,SupportState s)
        {
            output.Write(s.hidden);
            if(s.hidden)return;
            output.Write(s.id);
            output.Write(s.host_side);
            output.Write(s.host_slot);
            output.Write(s.negated);
            Tallies(output,s.counters);
        }
        static void WriteSide(BinaryWriter output,SideState side)
        {
            output.Write(side.lp);
            output.Write(side.deck);
            output.Write(side.normal);
            output.Write(side.hand.Length);
            output.Write(side.extra.Length);
            Pile(output,side.grave);
            Pile(output,side.@out);
            Marks(output,side.bans);
            output.Write(side.units.Length);
            foreach(var u in side.units){
                output.Write(u.hidden);
                if(u.hidden)continue;
                output.Write(u.id);
                output.Write(u.atk);
                output.Write(u.def);
                output.Write(u.level);
                output.Write(u.attacks);
                output.Write(u.guard);
                output.Write(u.negated);
                Pile(output,u.overlay);
                Tallies(output,u.counters);
                Marks(output,u.marks);
            }
            output.Write(side.supports.Length);
            foreach(var s in side.supports)WriteSupport(output,s);
            WriteSupport(output,side.ground);
        }
        // The seat that is choosing sees a cost or a pick before the other one does. In between the
        // two players look at different tables, so there is no code to compare until the choice is made.
        // Giving up or running out of time may freeze them like that, so it keeps the last code.
        public static bool Settled(LanTransport.Event frame)=>
            frame.packet.state.reason is not ("surrender" or "time")&&
            frame.packet.state.ask.kind is ("" or "wait" or "act" or "respond" or "trigger" or "victim");
        public static string Digest(LanTransport.Event frame)
        {
            var b=frame.packet.state;
            using(var data=new MemoryStream(1024))
            using(var output=new BinaryWriter(data,Encoding.UTF8,true))
            using(var sha=SHA256.Create()){
                // Explicit little-endian int32, single-byte booleans and byte-counted
                // UTF-8 keep punctuation, minus signs and number locales out of the code.
                output.Write(frame.round);
                output.Write(frame.first);
                output.Write(frame.homeSkin);
                output.Write(frame.awaySkin);
                output.Write(frame.homeFamiliar);
                output.Write(frame.awayFamiliar);
                output.Write(frame.homeStand);
                output.Write(frame.awayStand);
                output.Write(frame.homeRing);
                output.Write(frame.awayRing);
                output.Write(b.turn);
                output.Write(b.active);
                output.Write(b.actor);
                output.Write(b.winner);
                Text(output,b.stage);
                Text(output,b.reason);
                output.Write(b.chain.Length);
                foreach(var link in b.chain){
                    output.Write(link.seat);
                    output.Write(link.id);
                    output.Write(link.effect);
                    Text(output,link.state);
                    output.Write(link.targets.Length);
                    foreach(var t in link.targets){
                        output.Write(t.side);
                        Text(output,t.zone);
                        // Only a place on the table is public. The target may be face-down.
                        if(t.Where==Zone.Unit||t.Where==Zone.Back)output.Write(t.slot);
                    }
                }
                output.Write(b.summon.id);
                Text(output,b.summon.how);
                foreach(var fighter in new[]{b.fight.from,b.fight.to}){
                    output.Write(fighter.side);
                    output.Write(fighter.slot);
                }
                foreach(var side in b.sides)WriteSide(output,side);
                output.Flush();
                byte[] digest=sha.ComputeHash(data.GetBuffer(),0,(int)data.Length);
                return BitConverter.ToString(digest).Replace("-","");
            }
        }
        public static string Short(string digest)=>digest.Substring(0,4)+" "+digest.Substring(4,4);
    }
}
