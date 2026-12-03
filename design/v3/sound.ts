export type Cue =
  | 'draw' | 'summon' | 'set' | 'flip' | 'special'
  | 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'pendulum' | 'link'
  | 'spell' | 'trap' | 'attack' | 'hit' | 'destroy' | 'grave' | 'banish' | 'position'
  | 'chain' | 'release' | 'loss' | 'gain' | 'phase' | 'turn' | 'win' | 'lose';
type Tone = readonly [start: number, duration: number, from: number, to: number, gain: number, wave: OscillatorType];

const tones: Record<Cue, readonly Tone[]> = {
  draw: [[0, .13, 340, 760, .16, 'triangle']],
  summon: [[0, .17, 126, 68, .25, 'triangle'], [.12, .45, 523, 783, .13, 'sine'], [.23, .48, 783, 1046, .1, 'sine']],
  set: [[0, .15, 180, 77, .25, 'triangle']],
  flip: [[0, .16, 270, 870, .15, 'triangle'], [.16, .16, 785, 980, .1, 'sine']],
  special: [[0, .32, 150, 650, .22, 'triangle'], [.23, .23, 650, 1040, .12, 'sine']],
  fusion: [[0, .48, 210, 520, .18, 'sine'], [0, .48, 430, 520, .12, 'triangle']],
  ritual: [[0, .36, 95, 142, .22, 'triangle'], [.2, .34, 284, 420, .12, 'sine']],
  synchro: [[0, .16, 440, 660, .14, 'sine'], [.15, .16, 660, 880, .14, 'sine'], [.3, .2, 880, 1320, .14, 'sine']],
  xyz: [[0, .48, 82, 49, .25, 'triangle'], [.12, .34, 1040, 420, .13, 'sine']],
  pendulum: [[0, .23, 390, 650, .18, 'sine'], [.22, .24, 650, 390, .18, 'sine']],
  link: [[0, .13, 740, 740, .15, 'triangle'], [.15, .13, 980, 980, .15, 'triangle'], [.3, .13, 1240, 1240, .15, 'triangle']],
  spell: [[0, .32, 450, 1080, .19, 'sine']],
  trap: [[0, .13, 230, 126, .22, 'triangle'], [.08, .22, 500, 330, .13, 'sine']],
  attack: [[0, .37, 142, 580, .16, 'sawtooth'], [.13, .27, 267, 790, .07, 'triangle']],
  hit: [[0, .29, 135, 39, .36, 'triangle'], [0, .095, 900, 181, .11, 'sine']],
  destroy: [[0, .22, 169, 48, .27, 'triangle'], [.055, .32, 1320, 982, .11, 'sine'], [.12, .38, 939, 320, .08, 'sine']],
  grave: [[0, .26, 273, 65, .19, 'sine']],
  banish: [[0, .26, 770, 300, .14, 'triangle'], [.18, .13, 627, 373, .1, 'sine']],
  position: [[0, .18, 175, 130, .16, 'triangle']],
  chain: [[0, .27, 396, 440, .15, 'triangle'], [.087, .34, 660, 704, .13, 'sine']],
  release: [[0, .23, 620, 276, .15, 'triangle'], [.08, .17, 420, 187, .12, 'sine']],
  loss: [[0, .26, 284, 130, .22, 'triangle']],
  gain: [[0, .17, 392, 523, .17, 'sine'], [.13, .24, 523, 784, .14, 'sine']],
  phase: [[0, .19, 261, 329, .16, 'sine'], [.06, .19, 523, 650, .075, 'triangle']],
  turn: [[0, .23, 196, 392, .22, 'sine'], [.17, .26, 392, 587, .15, 'triangle']],
  win: [[0, .25, 392, 523, .2, 'triangle'], [.16, .28, 523, 784, .17, 'sine'], [.32, .34, 784, 1046, .16, 'sine']],
  lose: [[0, .36, 392, 196, .21, 'triangle'], [.18, .35, 260, 130, .14, 'sine']],
};

export function createSound(button: HTMLButtonElement, state: HTMLElement) {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let on = false;
  const voices = new Set<OscillatorNode>();

  function unavailable(): void {
    on = false;
    button.setAttribute('aria-pressed', 'false');
    state.textContent = '· Không khả dụng';
    state.removeAttribute('aria-hidden');
    button.disabled = true;
  }
  if (typeof AudioContext === 'undefined') unavailable();

  function play(cue: Cue): void {
    if (!on || !context || !output || context.state !== 'running') return;
    for (const [delay, duration, from, to, volume, wave] of tones[cue]) {
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + .025);
      envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
      oscillator.connect(envelope).connect(output);
      voices.add(oscillator);
      oscillator.start(start);
      oscillator.stop(start + duration);
      oscillator.onended = () => {
        voices.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
    }
  }

  async function toggle(): Promise<void> {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.connect(context.destination);
    }
    on = !on;
    button.setAttribute('aria-pressed', String(on));
    state.textContent = on ? '· Bật' : '· Tắt';
    output!.gain.setTargetAtTime(on ? .27 : 0, context.currentTime, .02);
    if (on) {
      await context.resume();
      play('phase');
    }
  }

  button.addEventListener('click', () => {
    void toggle().catch(unavailable);
  });
  return {
    play,
    stop: () => { for (const voice of voices) voice.stop(); },
  };
}
