export type Sound = 'grab' | 'alarm' | 'pop' | 'cheer' | 'groan' | 'tick' | 'go';

/** Notes as [frequency Hz, start s, length s]. All sounds are made here; there are no audio files. */
const SOUNDS: Readonly<Record<Sound, { wave: OscillatorType; notes: Array<[number, number, number]> }>> = {
  grab: { wave: 'triangle', notes: [[660, 0, 0.1], [990, 0.08, 0.16]] },
  alarm: { wave: 'square', notes: [[440, 0, 0.12], [330, 0.13, 0.12], [440, 0.26, 0.12]] },
  pop: { wave: 'sawtooth', notes: [[180, 0, 0.09], [90, 0.04, 0.16]] },
  cheer: { wave: 'triangle', notes: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.35]] },
  groan: { wave: 'triangle', notes: [[392, 0, 0.18], [330, 0.17, 0.18], [262, 0.34, 0.35]] },
  tick: { wave: 'sine', notes: [[520, 0, 0.08]] },
  go: { wave: 'sine', notes: [[1040, 0, 0.3]] },
};

let context: AudioContext | null = null;
let on = localStorage.getItem('mctf-sound') !== 'off';

export function toggleSound(): boolean {
  on = !on;
  localStorage.setItem('mctf-sound', on ? 'on' : 'off');
  return on;
}

export function playSound(sound: Sound): void {
  // Browsers only allow sound after a click or key press on the page.
  if (!on || !navigator.userActivation?.hasBeenActive) return;
  context ??= new AudioContext();
  const { wave, notes } = SOUNDS[sound];
  for (const [frequency, start, length] of notes) {
    const from = context.currentTime + start;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = wave;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(wave === 'square' || wave === 'sawtooth' ? 0.05 : 0.12, from);
    volume.gain.exponentialRampToValueAtTime(0.001, from + length);
    tone.connect(volume).connect(context.destination);
    tone.start(from);
    tone.stop(from + length);
  }
}
