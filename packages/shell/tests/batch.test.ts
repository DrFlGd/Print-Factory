import { describe, expect, it } from 'vitest';
import type { Param } from '@pf/core';
import { cells, parseBatch } from '../src/batch';

const params: Param[] = [
  { name: 'text', label: 'Name', type: 'string', default: 'Ann' },
  { name: 'width', label: 'Width', type: 'number', default: 40, min: 10, max: 100 },
  { name: 'shape', label: 'Shape', type: 'enum', default: 'round', options: [{ value: 'round' }, { value: 'square' }] },
] as Param[];

describe('batches', () => {
  it('splits CSV with quotes and tab-separated rows', () => {
    expect(cells('a, "b, c", "say ""hi"""')).toEqual(['a', 'b, c', 'say "hi"']);
    expect(cells('a\tb c\t3')).toEqual(['a', 'b c', '3']);
  });

  it('makes one design per line of a list', () => {
    expect(parseBatch('Alice\n\nBen\n', params, 'text')).toEqual({ rows: [{ text: 'Alice' }, { text: 'Ben' }], columns: ['text'] });
  });

  it('reads a table whose first row names settings by name or label', () => {
    const { rows, columns } = parseBatch('Name,width,shape\nAlice,60,square\nBen,500,round', params, 'text');
    expect(columns).toEqual(['text', 'width', 'shape']);
    expect(rows).toEqual([
      { text: 'Alice', width: 60, shape: 'square' },
      { text: 'Ben', width: 100, shape: 'round' },
    ]);
  });

  it('treats a first line that names no settings as a list item', () => {
    expect(parseBatch('Hello, world\nBye', params, 'text').rows).toEqual([{ text: 'Hello, world' }, { text: 'Bye' }]);
  });
});
