import { area, bounds } from '@pf/shapes';
import { describe, expect, it } from 'vitest';
import { colorEmojiSvg, emojiIndex, shadedEmojiUrl, withSize } from '../src/emoji';
import { registerSymbol, symbolIndex, symbolInputKey, symbolShapes } from '../src/index';

describe('symbols', () => {
  it('lists the bundled library', async () => {
    const idx = await symbolIndex();
    expect(idx.length).toBeGreaterThan(900);
    expect(idx.find((s) => s.id === 'tabler:heart')).toBeTruthy();
  });

  it('includes hands and gestures', async () => {
    const hands = (await symbolIndex()).filter((s) => s.category === 'Hands & gestures');
    expect(hands.length).toBeGreaterThanOrEqual(20);
    for (const id of ['phosphor:hand-peace', 'phosphor:hand-waving', 'phosphor:hands-clapping', 'phosphor:hand-fist']) {
      expect(hands.some((s) => s.id === id)).toBe(true);
      const shapes = await symbolShapes(id, 20);
      const all = shapes.flatMap((s) => s.contours);
      const b = bounds(all);
      expect(Math.max(b.maxX - b.minX, b.maxY - b.minY)).toBeCloseTo(20, 3);
      expect(Math.abs(area(all))).toBeGreaterThan(60);
    }
  });

  it('includes the one-colour Noto emoji, hands in their own category', async () => {
    const idx = await symbolIndex();
    const noto = idx.filter((s) => s.id.startsWith('noto:'));
    expect(noto.length).toBeGreaterThan(1800);
    expect(idx.filter((s) => s.category === 'Emoji: hands').length).toBeGreaterThan(35);
    const thumbs = noto.find((s) => s.id === 'noto:1f44d')!;
    expect(thumbs.name).toBe('thumbs up');
    expect(thumbs.tags).toContain('👍');
    const all = (await symbolShapes('noto:1f44d', 20)).flatMap((s) => s.contours);
    const b = bounds(all);
    expect(Math.max(b.maxX - b.minX, b.maxY - b.minY)).toBeCloseTo(20, 3);
    expect(Math.abs(area(all))).toBeGreaterThan(40);
  });

  it('lists colour and 3D emoji with skin tones', async () => {
    const color = await emojiIndex('color');
    const shaded = await emojiIndex('3d');
    expect(color.length).toBeGreaterThan(1800);
    expect(shaded.length).toBeGreaterThan(1800);
    const pray = color.find((s) => s.id === 'noto-color:1f64f')!;
    expect(pray.tones).toBe(true);
    const base = await colorEmojiSvg(pray.id);
    const dark = await colorEmojiSvg(pray.id, 5);
    expect(base).toMatch(/^<svg[\s\S]*<\/svg>$/);
    expect(dark).toMatch(/^<svg/);
    expect(dark).not.toBe(base);
    expect(await colorEmojiSvg('noto-color:1f1fa-1f1f8')).toMatch(/<svg/);
    expect(withSize(base!, 512)).toMatch(/^<svg width="512" height="512"/);
    expect(withSize('<svg viewBox="0 0 100 50"><path d="M0 0h1v1z"/></svg>', 512)).toMatch(/^<svg width="512" height="256"/);
    expect(await shadedEmojiUrl('noto-3d:1f64f')).toMatch(/1f64f\.webp/);
    expect(await shadedEmojiUrl('noto-3d:1f64f', 1)).toMatch(/1f64f-1f3fb\.webp/);
  });

  it('sizes a symbol to its longer side, centred', async () => {
    const shapes = await symbolShapes('tabler:heart', 20);
    const all = shapes.flatMap((s) => s.contours);
    const b = bounds(all);
    expect(Math.max(b.maxX - b.minX, b.maxY - b.minY)).toBeCloseTo(20, 3);
    expect(Math.abs(b.minX + b.maxX)).toBeLessThan(0.01);
    expect(area(all)).toBeGreaterThan(100);
  });

  it('every bundled symbol has outlines', async () => {
    const idx = await symbolIndex();
    const empty: string[] = [];
    for (const s of idx) if (!(await symbolShapes(s.id, 10)).some((x) => x.contours.length)) empty.push(s.id);
    expect(empty).toEqual([]);
  });

  it('takes user SVGs, and custom ones through build inputs', async () => {
    const svg = '<svg viewBox="0 0 10 10"><rect x="1" y="1" width="8" height="4"/></svg>';
    const s = registerSymbol(svg);
    expect((await symbolShapes(s.id, 10)).length).toBe(1);
    expect((await symbolShapes('custom:elsewhere', 10, { [symbolInputKey('custom:elsewhere')]: svg })).length).toBe(1);
    expect(() => registerSymbol('<svg><path d="M0 0L5 5" fill="none" stroke="black"/></svg>')).toThrow(/no filled shapes/);
  });
});
