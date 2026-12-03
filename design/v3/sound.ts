type Cue = 'summon' | 'attack' | 'hit' | 'destroy' | 'chain' | 'phase';
type Tone = readonly [start: number, duration: number, from: number, to: number, gain: number, wave: OscillatorType];

const tones: Record<Cue, readonly Tone[]> = {
  summon: [[0, .17, 126, 68, .25, 'triangle'], [.12, .45, 523, 783, .13, 'sine'], [.23, .48, 783, 1046, .1, 'sine']],
  attack: [[0, .37, 142, 580, .16, 'sawtooth'], [.13, .27, 267, 790, .07, 'triangle']],
  hit: [[0, .29, 135, 39, .36, 'triangle'], [0, .095, 900, 181, .11, 'sine']],
  destroy: [[0, .22, 169, 48, .27, 'triangle'], [.055, .32, 1320, 982, .11, 'sine'], [.12, .38, 939, 320, .08, 'sine']],
  chain: [[0, .27, 396, 440, .15, 'triangle'], [.087, .34, 660, 704, .13, 'sine']],
  phase: [[0, .19, 261, 329, .16, 'sine'], [.06, .19, 523, 650, .075, 'triangle']],
};

export function createSound(button: HTMLButtonElement) {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let on = false;

  if (typeof AudioContext === 'undefined') button.disabled = true;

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
      oscillator.start(start);
      oscillator.stop(start + duration);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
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
    button.textContent = on ? 'Âm thanh: Bật' : 'Âm thanh: Tắt';
    output!.gain.setTargetAtTime(on ? .27 : 0, context.currentTime, .02);
    if (on) {
      await context.resume();
      play('phase');
    }
  }

  button.addEventListener('click', () => {
    void toggle().catch(() => {
      on = false;
      button.setAttribute('aria-pressed', 'false');
      button.textContent = 'Âm thanh không khả dụng';
      button.disabled = true;
    });
  });
  return play;
}
