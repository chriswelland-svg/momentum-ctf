import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type GameState, type ServerMessage } from '@game/protocol';
import { Room, type Connection } from '../src/room.ts';

function person(room: Room) {
  const got: ServerMessage[] = [];
  const conn: Connection = { send: (d) => typeof d === 'string' && got.push(JSON.parse(d) as ServerMessage), close: () => {} };
  const say = (msg: object) => room.onMessage(conn, JSON.stringify(msg));
  say({ t: 'hello', name: 'P', version: PROTOCOL_VERSION, video: 'vp8' });
  const last = <T extends ServerMessage['t']>(t: T) =>
    got.filter((m): m is Extract<ServerMessage, { t: T }> => m.t === t).at(-1);
  return { conn, say, last, game: () => last('game')!.game as GameState };
}

describe('choosing the game', () => {
  it('starts what the first person asks for and ignores everyone else', () => {
    const room = new Room();
    const a = person(room);
    const b = person(room);
    room.tick();
    expect(a.game().host).toBe(a.last('welcome')!.id);

    b.say({ t: 'play', mode: 'keepaway', difficulty: 'hard', teamSize: 2 });
    room.tick();
    expect(a.game().mode).toBe('ctf');

    a.say({ t: 'play', mode: 'keepaway', difficulty: 'hard', teamSize: 2 });
    room.tick();
    expect(b.game()).toMatchObject({ mode: 'keepaway', difficulty: 'hard', teamSize: 2, phase: 'countdown' });
    // People keep their ids; bots fill the other places.
    const roster = b.last('roster')!.players;
    expect(roster.length).toBe(4);
    expect(roster.filter((p) => !p.bot).map((p) => p.id).sort()).toEqual([a, b].map((x) => x.last('welcome')!.id).sort());

    room.onClose(a.conn);
    room.tick();
    expect(b.game().host).toBe(b.last('welcome')!.id);
  });

  it('survives nonsense choices', () => {
    const room = new Room();
    const a = person(room);
    a.say({ t: 'play', mode: 'constructor', difficulty: {}, teamSize: 'many' });
    a.say({ t: 'play' });
    room.tick();
    expect(a.game()).toMatchObject({ mode: 'ctf', difficulty: 'normal', teamSize: 3 });
  });
});
