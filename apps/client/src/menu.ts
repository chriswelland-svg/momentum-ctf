import { DIFFICULTIES, MAX_TEAM_SIZE, MODES, MODE_IDS, type Difficulty, type ModeId } from '@game/game/src/modes.ts';

export interface Choice {
  mode: ModeId;
  difficulty: Difficulty;
  teamSize: number;
}

const LABELS: Readonly<Record<Difficulty, string>> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

/** Longest Survival run on this browser, seconds. */
export function bestRun(difficulty: Difficulty): number {
  return Number(localStorage.getItem(`mctf-best-${difficulty}`)) || 0;
}

export function saveRun(difficulty: Difficulty, seconds: number): boolean {
  if (seconds <= bestRun(difficulty)) return false;
  localStorage.setItem(`mctf-best-${difficulty}`, String(seconds));
  return true;
}

/** Chooses the game. Works with the mouse, or 1–5 and Enter. */
export class Menu {
  private readonly root = document.getElementById('menu')!;
  private readonly playButton = document.getElementById('play') as HTMLButtonElement;
  private readonly note = document.getElementById('menu-note')!;
  private readonly modeButtons = new Map<ModeId, HTMLButtonElement>();
  private readonly choice: Choice = load();
  private allowed = true;
  private readonly onPlay: (choice: Choice) => void;

  constructor(onPlay: (choice: Choice) => void) {
    this.onPlay = onPlay;
    const modes = document.getElementById('modes')!;
    MODE_IDS.forEach((id, i) => {
      const button = document.createElement('button');
      const title = document.createElement('strong');
      const key = document.createElement('kbd');
      const best = document.createElement('span');
      title.textContent = `${MODES[id].name} `;
      key.textContent = String(i + 1);
      title.append(key);
      best.className = 'best';
      button.append(title, MODES[id].goal, best);
      button.addEventListener('click', () => this.pick(id));
      button.addEventListener('dblclick', () => this.play());
      modes.append(button);
      this.modeButtons.set(id, button);
    });
    radios('difficulty', DIFFICULTIES.map((d) => [d, LABELS[d]]), this.choice.difficulty, (v) => {
      this.choice.difficulty = v as Difficulty;
      this.refresh();
    });
    const sizes = Array.from({ length: MAX_TEAM_SIZE }, (_, i) => String(i + 1));
    radios('team-size', sizes.map((n) => [n, `${n} v ${n}`]), String(this.choice.teamSize), (v) => {
      this.choice.teamSize = Number(v);
    });
    this.playButton.addEventListener('click', () => this.play());
    this.refresh();
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(on: boolean): void {
    this.root.hidden = !on;
    this.refresh();
    if (!on) (document.activeElement as HTMLElement | null)?.blur();
  }

  /** Only the person who has been here longest may choose. */
  allow(on: boolean): void {
    if (on === this.allowed) return;
    this.allowed = on;
    this.refresh();
  }

  /** Returns true if the key was for the menu. */
  key(code: string): boolean {
    if (!this.open) return false;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    const mode = n && MODE_IDS[Number(n[1]) - 1];
    if (mode) this.pick(mode);
    // A focused button already reacts to Enter by itself.
    else if (code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) this.play();
    else if (code === 'Escape' || code === 'KeyM') this.show(false);
    return true;
  }

  private pick(mode: ModeId): void {
    this.choice.mode = mode;
    this.refresh();
  }

  private play(): void {
    if (!this.allowed) return;
    localStorage.setItem('mctf-choice', JSON.stringify(this.choice));
    this.show(false);
    this.onPlay(this.choice);
  }

  private refresh(): void {
    for (const [id, button] of this.modeButtons) button.setAttribute('aria-pressed', String(id === this.choice.mode));
    const best = bestRun(this.choice.difficulty);
    this.modeButtons.get('survival')!.querySelector('.best')!.textContent = best ? `Your best: ${clock(best)}` : '';
    this.playButton.disabled = !this.allowed;
    this.note.textContent = this.allowed
      ? 'Computer players fill the empty places. Friends who join take over from them.'
      : 'Whoever has been here longest chooses the game.';
  }
}

export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function radios(id: string, options: Array<[value: string, label: string]>, chosen: string, pick: (v: string) => void): void {
  const box = document.getElementById(id)!;
  for (const [value, text] of options) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: id, value, checked: value === chosen });
    input.addEventListener('change', () => pick(value));
    label.append(input, text);
    box.append(label);
  }
}

function load(): Choice {
  const choice: Choice = { mode: 'ctf', difficulty: 'easy', teamSize: 3 };
  try {
    const saved = JSON.parse(localStorage.getItem('mctf-choice') ?? '{}') as Partial<Choice>;
    if (saved.mode && MODE_IDS.includes(saved.mode)) choice.mode = saved.mode;
    if (saved.difficulty && DIFFICULTIES.includes(saved.difficulty)) choice.difficulty = saved.difficulty;
    if (Number.isInteger(saved.teamSize) && saved.teamSize! >= 1 && saved.teamSize! <= MAX_TEAM_SIZE) {
      choice.teamSize = saved.teamSize!;
    }
  } catch {
    // damaged settings: start from the defaults
  }
  return choice;
}
