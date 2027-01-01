using System;

namespace MemeDuel
{
    public sealed partial class DuelAudio
    {
        // The three short scenery voices are shared. At 0.75x even the
        // longest response finishes before its voice cycles back to the pool.
        static readonly double[] MateLengths = { .352, .286, .350, .321, .341, .358, .345, .361 };
        static readonly double[] StandLengths = { .300, .363, .362, .341 };

        internal sealed partial class Score
        {
            // One voiced call per colour. The mouth opens into a vowel, then
            // closes into a nasal tail. Breath and throat flutter follow its phase.
            // Render once into the normal effects buffer, never on the mixer thread.
            void Mew(double at,double duration,double from,double peak,double to,
                float level,float air,float purr,double rise=.35)
            {
                int offset=(int)(at*Rate),count=(int)(duration*Rate);
                double phase=0;
                float rasp=0,breath=0;
                for(int i=0;i<count;i++){
                    double u=i/(double)count,seconds=i/(double)Rate;
                    double t=u<rise?u/rise:(u-rise)/(1-rise);
                    double blend=t*t*(3-2*t);
                    double hz=u<rise?from+(peak-from)*blend:peak+(to-peak)*blend;
                    float rumble=Sin(seconds*26.2+.035*Sin(seconds*6.1));
                    rasp+=.034f*(Noise()-rasp);
                    breath+=.59f*(Noise()-breath);
                    phase+=hz*(1+.030*purr*rumble+.012*Sin(seconds*7.8)+.045*rasp)/Rate;
                    float jaw=Sin(.5*u),vowel=jaw*jaw;
                    float chest=(.86f-.22f*vowel)*Sin(phase);
                    float mouth=(.31f+.28f*vowel)*Sin(2*phase)+
                        (.12f+.32f*vowel)*Sin(3*phase-.021*jaw)+
                        air*(.23f*Sin(4*phase)+.16f*Sin(5*phase+.042*jaw)+.10f*Sin(6*phase));
                    float voice=chest+(.45f+.55f*air)*mouth+(.085f+.06f*(1-jaw))*breath;
                    float pulse=1-purr*.3f*(1-rumble);
                    float env=jaw*(1.20f-.38f*(float)u)*pulse;
                    Mix(offset+i,level*env*voice,0);
                }
            }

            // Two soft, cross-channel early reflections, baked into the clip.
            // Mix backwards so reflected samples never feed back into the room.
            void SmallRoom()
            {
                const int near = 2 * (Rate * 13 / 1000), far = 2 * (Rate * 27 / 1000);
                for (int i = pcm.Length - 2; i >= near; i -= 2)
                {
                    pcm[i] += .092f * pcm[i - near + 1];
                    pcm[i + 1] += .087f * pcm[i - near];
                    if (i < far) continue;
                    pcm[i] += .047f * pcm[i - far];
                    pcm[i + 1] += .054f * pcm[i - far + 1];
                }
            }

            void MateTap(int model)
            {
                // A paw on soft cloth, then a greeting. Short taps never borrow
                // a combat cry, even for the same companion.
                Brush(0,.052,.068f,.43f,-.12f);
                switch(model){
                    case 0: // Mướp asks a question.
                        Mew(.009,.088,187,256,290,.046f,.37f,.71f);
                        Mew(.048,.272,301,583,376,.083f,.73f,.16f,.44);
                        break;
                    case 1: // Bit taps a key.
                        Glide(.004,.042,413,211,.049f);
                        Mew(.034,.212,414,673,551,.083f,.61f,.25f,.55);
                        break;
                    case 2: // Yuzu falls asleep halfway through the reply.
                        Mew(.002,.149,235,325,201,.096f,.36f,.75f);
                        Mew(.152,.162,203,261,167,.089f,.29f,.86f);
                        break;
                    case 3: // Quạc answers twice.
                        Mew(.008,.131,391,506,331,.084f,.82f,.30f,.29);
                        Mew(.157,.123,357,539,405,.081f,.63f,.13f,.41);
                        break;
                    case 4: // Turbo is already running.
                        Mew(.004,.218,329,677,292,.087f,.73f,.18f,.31);
                        Brush(.173,.048,.074f,.44f,.17f);
                        Brush(.244,.05,.047f,.39f,-.17f);
                        break;
                    case 5: // Lân hears a soft drum.
                        Glide(.006,.099,272,147,.036f);
                        Mew(.035,.275,214,414,225,.102f,.61f,.95f);
                        break;
                    case 6: // Mực purrs, then gives a quiet chirp.
                        Mew(.007,.191,191,211,172,.093f,.32f,.95f,.54);
                        Mew(.164,.143,273,485,403,.077f,.62f,.21f);
                        break;
                    case 7: // Luna looks up.
                        Mew(.018,.304,399,662,580,.081f,.47f,.33f,.69);
                        break;
                }
                SmallRoom();
            }

            void StandTap(int style)
            {
                switch (style)
                {
                    case 0: // Arcade pad. Cap, spring and two ascending lights.
                        Brush(0, .037, .122f, .73f);
                        Glide(0, .083, 337, 194, .101f);
                        Glide(.016, .071, 867, 796, .038f, -.17f);
                        Pixel(.057, 66, .077, .047f, -.12f);
                        Pixel(.141, 73, .125, .043f, .21f);
                        break;
                    case 1: // Festival drum. Membrane, wood shell and the rim rebound.
                        Brush(0, .052, .171f, .61f);
                        Glide(0, .328, 193, 139, .084f);
                        Glide(.001, .227, 307, 223, .064f);
                        Glide(.003, .179, 424, 298, .034f, -.12f);
                        Brush(.155, .051, .084f, .62f, .26f);
                        Glide(.155, .117, 673, 603, .051f, .18f);
                        break;
                    case 2: // Scallop. Shell clicks over a little wash of tide.
                        Glide(0, .064, 738, 642, .078f, -.13f);
                        Glide(.012, .061, 1358, 1151, .036f, .15f);
                        Brush(.003, .130, .102f, .34f, -.29f, true);
                        Brush(.104, .223, .096f, .56f, .23f);
                        Glide(.098, .155, 341, 531, .071f, -.20f);
                        Note(Voice.Air, .062, 73, .260, .043f, -.15f);
                        Bell(.136, 78, .196, .066f, .11f);
                        break;
                    case 3: // Orbital pad. Soft hydraulic hiss, drive and locking pins.
                        Brush(0, .180, .122f, .47f, -.23f);
                        Glide(.001, .141, 460, 208, .065f);
                        Glide(.009, .123, 922, 422, .032f);
                        Glide(.120, .136, 359, 196, .083f);
                        Brush(.122, .040, .110f, .79f, .13f);
                        Note(Voice.Keys, .141, 81, .121, .046f, -.18f);
                        Note(Voice.Keys, .197, 74, .113, .047f, .18f);
                        break;
                }
                SmallRoom();
            }

            // The actual strike carries the transient. The cat reacts after
            // contact, leaving that first attack intact. The first companion
            // still uses the owner's recorded mew when available.
            void Companion(int model)
            {
                Brush(.063,.086,.105f,.42f,-.12f);
                switch(model){
                    case 0:Mew(.087,.314,402,726,330,.126f,.69f,.36f,.32);break;
                    case 1:Mew(.078,.270,451,774,468,.125f,.85f,.23f,.26);break;
                    case 2:Mew(.104,.318,339,556,243,.138f,.43f,.54f,.43);break;
                    case 3:
                        Mew(.071,.145,402,667,331,.118f,.85f,.22f);
                        Mew(.227,.171,373,535,277,.119f,.56f,.28f);
                        break;
                    case 4:Mew(.071,.304,407,777,284,.121f,.90f,.21f,.21);break;
                    case 5:Mew(.106,.278,331,535,263,.148f,.58f,.88f);break;
                    case 6:Mew(.091,.318,226,596,303,.137f,.46f,.57f,.52);break;
                    case 7:Mew(.077,.311,454,735,522,.123f,.6f,.26f,.46);break;
                }
                SmallRoom();
            }
        }
    }
}
