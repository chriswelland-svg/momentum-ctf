import type { GameEvent } from '@game/game';
import { MODES } from '@game/game/src/modes.ts';
import { MAPS, type MapName } from '@game/maps';
import type { GameState, PlayerInfo, RadarBlip } from '@game/protocol';
import { clock, saveRun } from './menu.ts';
import { playSound } from './sounds.ts';

const NEWS_MS = 5000;
const MAX_NEWS = 6;
const COLOR = { red: '#ff6a60', blue: '#6aa8ff', neutral: '#ffe08a' } as const;

/** Everything about the match drawn over the video: score, messages, news and minimap. */
export class MatchHud {
  private readonly board = document.getElementById('scoreboard')!;
  private readonly red = document.getElementById('score-red')!;
  private readonly blue = document.getElementById('score-blue')!;
  private readonly clock = document.getElementById('clock')!;
  private readonly objective = document.getElementById('objective')!;
  private readonly big = document.getElementById('big')!;
  private readonly news = document.getElementById('news')!;
  private readonly radar = document.getElementById('radar') as HTMLCanvasElement;
  private game: GameState | null = null;
  private players = new Map<number, PlayerInfo>();
  private me: number | null = null;
  private goUntil = 0;
  private record = false;
  private walls: { map: MapName; picture: HTMLCanvasElement; scale: number } | null = null;

  /** A new connection. */
  reset(me: number | null): void {
    this.me = me;
    this.game = null;
    this.board.hidden = this.radar.hidden = true;
    this.big.replaceChildren();
    this.news.replaceChildren();
  }

  setPlayers(players: PlayerInfo[]): void {
    this.players = new Map(players.map((p) => [p.id, p]));
    this.draw();
  }

  setGame(game: GameState): void {
    if (game.phase === 'countdown') {
      if (game.countdown !== this.game?.countdown) playSound('tick');
      if (this.game?.phase !== 'countdown') this.news.replaceChildren();
      this.record = false;
    }
    this.game = game;
    this.draw();
  }

  onNews(events: GameEvent[]): void {
    for (const e of events) this.announce(e);
    this.draw();
  }

  private get team() {
    return this.me === null ? undefined : this.players.get(this.me)?.team;
  }

  private name(id: number | null): string {
    if (id === null) return 'a spike';
    return id === this.me ? 'You' : (this.players.get(id)?.name ?? 'Someone');
  }

  private announce(e: GameEvent): void {
    const { game } = this;
    if (!game) return;
    if (e.type === 'go') {
      playSound('go');
      this.goUntil = performance.now() + 900;
      setTimeout(() => this.draw(), 950);
    } else if (e.type === 'grab') {
      const team = this.players.get(e.player)?.team;
      playSound(team === this.team ? 'grab' : 'alarm');
      this.say(`${this.name(e.player)} took the flag`, team);
    } else if (e.type === 'pop') {
      playSound('pop');
      const who = this.name(e.player);
      const text = e.by === null
        ? `${who} hit a spike`
        : `${this.name(e.by)} tagged ${e.player === this.me ? 'you' : who}`;
      if (e.hadFlag || e.player === this.me) this.say(text, e.by === null ? e.team : this.players.get(e.by)?.team);
    } else if (e.type === 'score') {
      playSound(e.team === this.team ? 'cheer' : 'groan');
      this.say(`${this.name(e.player)} scored!`, e.team);
    } else if (e.type === 'hunter') {
      playSound('alarm');
      this.say(`Another hunter joins: ${e.count} now`, 'blue');
    } else if (game.mode === 'survival') {
      this.record = saveRun(game.difficulty, game.clock);
      playSound(this.record ? 'cheer' : 'groan');
    } else playSound(e.winner === this.team ? 'cheer' : 'groan');
  }

  private say(text: string, team: PlayerInfo['team'] = 'neutral'): void {
    const item = document.createElement('li');
    item.textContent = text;
    item.style.color = COLOR[team];
    this.news.append(item);
    while (this.news.children.length > MAX_NEWS) this.news.firstChild!.remove();
    setTimeout(() => item.remove(), NEWS_MS);
  }

  private draw(): void {
    const { game } = this;
    if (!game) return;
    const practice = game.mode === 'practice';
    const survival = game.mode === 'survival';
    const { target } = MODES[game.mode];
    this.board.hidden = false;
    this.red.textContent = practice || survival ? '' : String(game.score.red);
    this.blue.textContent = practice || survival ? '' : String(game.score.blue);
    this.clock.textContent = practice
      ? 'Practice'
      : survival
        ? `Survived ${clock(game.clock)}`
        : `${game.overtime ? 'Next point wins' : clock(game.clock)}  ·  first to ${target}`;
    this.objective.textContent = game.phase === 'over' ? '' : this.hint(game);
    this.showBig(...this.bigText(game));
  }

  /** What to do right now, in a few words. */
  private hint(game: GameState): string {
    if (game.mode === 'practice') return '';
    const carrying = game.flags.some((f) => f.carrier === this.me && f.carrier !== null);
    if (game.mode === 'survival') return carrying ? "Don't let the blue balls touch you" : '';
    const flag = (own: boolean) => game.flags.find((f) => (f.team === this.team) === own);
    const teamOf = (id: number | null | undefined) => (id == null ? undefined : this.players.get(id)?.team);
    const other = this.team === 'red' ? 'blue' : 'red';
    const theirs = flag(false);
    const holders = teamOf(theirs?.carrier);
    if (game.mode === 'ctf') {
      const oursTaken = flag(true)?.carrier != null;
      if (carrying) return oursTaken ? "Your flag is gone: stay alive until it's back" : 'Bring it back to your own flag!';
      if (oursTaken) return 'They have your flag! Touch the carrier';
      return holders ? 'Your team has their flag: protect the carrier' : `Take the ${other} flag`;
    }
    if (carrying) return game.mode === 'center' ? `Carry it into the ${other} base!` : 'Keep away from them!';
    if (holders === undefined) return 'Get the flag in the middle';
    return holders === this.team ? 'Protect your carrier' : 'Touch the carrier to knock the flag loose';
  }

  private bigText(game: GameState): [text: string, small?: string] {
    if (game.phase === 'countdown') return [String(game.countdown), MODES[game.mode].goal];
    if (game.phase === 'over') {
      const next = 'Next match starts soon. Press M to change the game.';
      if (game.mode === 'survival') {
        return [`You lasted ${clock(game.clock)}`, `${this.record ? 'A new record! ' : ''}${next}`];
      }
      return [game.winner === this.team ? 'You win!' : 'You lose', `${game.score.red} – ${game.score.blue}. ${next}`];
    }
    if (performance.now() < this.goUntil) return ['Go!'];
    const out = game.out.find(([id]) => id === this.me);
    if (!out) return [''];
    return out[1] < 0 ? ["You're out", 'Watching until the next match'] : ['Popped!', `Back in ${out[1]}`];
  }

  private showBig(text: string, small = ''): void {
    const lines: Node[] = [document.createTextNode(text)];
    if (small) {
      const line = document.createElement('small');
      line.textContent = small;
      lines.push(line);
    }
    this.big.replaceChildren(...lines);
  }

  drawRadar(map: MapName, blips: RadarBlip[]): void {
    this.radar.hidden = false;
    const { picture, scale } = this.wallsOf(map);
    const g = this.radar.getContext('2d')!;
    g.clearRect(0, 0, this.radar.width, this.radar.height);
    g.drawImage(picture, 0, 0);
    const dot = (x: number, y: number, r: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x * scale, y * scale, r, 0, Math.PI * 2);
      g.fill();
    };
    // Flags still on their stands.
    MAPS[map].forEach((row, y) => {
      for (const f of this.game?.flags ?? []) {
        const x = row.indexOf(f.team === 'red' ? 'R' : f.team === 'blue' ? 'B' : 'N');
        if (x < 0 || f.carrier !== null) continue;
        g.fillStyle = COLOR[f.team];
        g.fillRect((x + 0.5) * scale - 1, (y + 0.5) * scale - 9, 2, 9);
        g.fillRect((x + 0.5) * scale, (y + 0.5) * scale - 9, 7, 5);
      }
    });
    for (const [id, team, x, y, carrying] of blips) {
      if (carrying) dot(x, y, 7, COLOR.neutral);
      if (id === this.me) dot(x, y, 5.5, '#ffffff');
      dot(x, y, id === this.me ? 3.5 : 4, team === 'neutral' ? '#9aa3b2' : COLOR[team]);
    }
  }

  private wallsOf(map: MapName) {
    if (this.walls?.map === map) return this.walls;
    const rows = MAPS[map];
    const scale = this.radar.width / rows[0]!.length;
    this.radar.height = Math.ceil(rows.length * scale);
    const picture = document.createElement('canvas');
    picture.width = this.radar.width;
    picture.height = this.radar.height;
    const g = picture.getContext('2d')!;
    rows.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if ('#1379'.includes(c)) g.fillStyle = '#56617c';
        else if (c === '*') g.fillStyle = '#ff3b30';
        else if (c === '+') g.fillStyle = '#ffc93c';
        else return;
        const inset = c === '*' || c === '+' ? 0.25 : 0;
        g.fillRect((x + inset) * scale, (y + inset) * scale, scale * (1 - 2 * inset) + (inset ? 0 : 0.5), scale * (1 - 2 * inset) + (inset ? 0 : 0.5));
      });
    });
    this.walls = { map, picture, scale };
    return this.walls;
  }
}
