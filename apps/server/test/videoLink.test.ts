import { describe, expect, it } from 'vitest';
import { VideoLink } from '../src/videoLink.ts';

describe('video link', () => {
  it('waits for a key frame before sending anything', () => {
    const link = new VideoLink();
    expect(link.offer(5, false)).toBe('needKey');
    expect(link.offer(6, true)).toBe('send');
    expect(link.offer(7, false)).toBe('send');
  });

  it('stops when frames pile up and resumes from a key frame once they have arrived', () => {
    const link = new VideoLink();
    let seq = 1;
    while (link.offer(seq, seq === 1) === 'send') seq++;
    expect(seq).toBeGreaterThan(10);
    expect(link.offer(seq + 1, true)).toBe('drop'); // still congested, even for a key frame
    link.arrived(seq - 1);
    expect(link.offer(seq + 2, false)).toBe('needKey');
    expect(link.offer(seq + 3, true)).toBe('send');
    expect(link.offer(seq + 4, false)).toBe('send');
  });

  it('starts over when the renderer restarts its numbering', () => {
    const link = new VideoLink();
    for (let seq = 1; seq < 10; seq++) link.offer(seq, true);
    link.restart();
    expect(link.offer(1, false)).toBe('needKey');
    expect(link.offer(2, true)).toBe('send');
  });
});
