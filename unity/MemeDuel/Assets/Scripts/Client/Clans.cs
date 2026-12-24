using System;
using System.Collections.Generic;

namespace MemeDuel
{
    // The two clans of memes. People know a GIF meme as something that moves: a clip, a dance,
    // a scene. They know a still meme as a picture or a line. The clan is a label. No rule,
    // deck check, bot or network message reads it. scripts/arena/names.mjs prints it from here.
    internal static class Clans
    {
        public const string Moving="Meme GIF",Still="Meme tĩnh";
        const string codes=
"5B5 5B7 AE-03 AE-04 AE-08 AE-10 AE-E4 AE-E5 AH-E5 BD-E4 BD1 BD14 BD20 BR-01 BR-02 BR-03 BR-04 BR-05 BR-06 BR-07 "+
"BR-08 BR-09 BR-10 BR-11 BR-21 BR-22 BR-23 BR-24 BR-25 BR-26 BR-E1 BR-E2 BR-E3 BR-E4 BR-E5 BR-E6 CE1-BR1 CE1-BR2 "+
"CE1-BR3 CE1-BR4 CE1-CKG1 CE1-MM1 CE1-MM2 CE1-MX-E1 CK-02 CK-03 CK-04 CK-E2 CKG-E4 CKG3 CKG4 CKG5 CP11 CP17 CP34 "+
"CP41 CS-E2 CS-E3 CS-E5 CS2 CS4 CS5 CW-E2 CW3 CW6 CW7 CW8 DD10 DD21 DD6 DD8 DD9 DO1 DO2 F1-10 F1-11 F1-15 F1-17 "+
"GI1 GI11 GI23 GI3 GS1 GS10 GS15 GS2 GS3 GS5 HY-E2 HY1 HY17 HY2 HY24 HY28 JJ-E2 JJ-E3 JJ-E4 JJ-E5 JJ-E6 JJ10 JJ11 "+
"JJ13 JJ20 JJ4 JJ5 JJ6 JJ7 JJ8 JJ9 LC4 LK-01 LK-03 LK-08 LK-E1 LL18 LL21 MC1 MC13 MC2 MC9 MM-01 MM-02 MM-03 MM-06 "+
"MM-08 MM-11 MM-E3 MN-E4 MN-E5 MX1 MX2 N10 N15 N17 N7 NR10 NR16 NR18 NR2 NR3 NR6 NR9 OP-E3 OP10 OP11 OP2 OP6 "+
"PK-E4 PK1 PK17 PK18 Q5 RL-E2 RL2 RL3 RL4 RP9 SV-03 SV-08 TG-01 TG-08 TL-06 TL-E3 TN1 TN13 US-E3 US2 US3 VC-E3 "+
"VC-E5 VC1 VC11 VC13 VC19 VT18 VT2 VT5 VT7 VT9 X1 X2 X3 X4 X5 X6";
        static readonly HashSet<string> moving=new HashSet<string>(codes.Split(' '),StringComparer.Ordinal);

        internal static int Count=>moving.Count;
        public static bool Moves(Entry e)=>e.kind=="monster"&&moving.Contains(e.original.code);
        public static string Name(Entry e)=>e.kind!="monster"?"":Moves(e)?Moving:Still;
        // "Meme GIF • Hiệu ứng". Already in the player's language, so draw it as it is.
        public static string Line(Entry e,string type)
        {
            if(e.kind!="monster")return DuelLanguage.Exact(type);
            if(type.StartsWith("Quái ",StringComparison.Ordinal))type=char.ToUpper(type[5])+type.Substring(6);
            // The bare word is also the summon button "Lập group". The card prints the noun.
            return DuelLanguage.Exact(Name(e))+" • "+(DuelLanguage.Native&&type=="Link"?"Group":DuelLanguage.Exact(type));
        }
    }
}
