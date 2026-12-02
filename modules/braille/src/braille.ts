/**
 * Uncontracted (Grade 1) Unified English Braille: letters, numbers, capitals and common
 * punctuation. A cell is a set of dots numbered 1–3 down the left column and 4–6 down the
 * right, as braille is always described.
 */

/** Dots of each letter. */
const LETTERS: Record<string, string> = {
  a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245',
  k: '13', l: '123', m: '134', n: '1345', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345',
  u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356',
};
const DIGITS = 'jabcdefghi';
const PUNCTUATION: Record<string, string[]> = {
  ',': ['2'],
  '.': ['256'],
  '?': ['236'],
  '!': ['235'],
  "'": ['3'],
  '’': ['3'],
  ':': ['25'],
  ';': ['23'],
  '-': ['36'],
  '‐': ['36'],
  '/': ['456', '34'],
  '(': ['5', '126'],
  ')': ['5', '345'],
  '&': ['4', '12346'],
  '#': ['456', '1456'],
  '@': ['4', '1'],
  '+': ['5', '235'],
  '=': ['5', '2356'],
  '%': ['46', '356'],
  '"': ['236'],
  '“': ['236'],
  '”': ['356'],
};
const NUMBER = '3456';
const CAPITAL = '6';
const GRADE1 = '56';

export type CapitalSigns = 'none' | 'first' | 'all';

export interface Translation {
  /** Lines of cells; a cell is its dots ('' for a space). */
  lines: string[][];
  /** Characters with no braille here, left out. */
  missing: string[];
}

/** Letters with accents lose them: é is written e. */
const plain = (ch: string) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Text to uncontracted braille. `capitals` marks capital letters: never (usual on signs set
 * in capitals), at the start of each word that starts with one, or before every capital
 * (a capital word sign for a word in capitals).
 */
export function toBraille(text: string, capitals: CapitalSigns = 'none'): Translation {
  const missing = new Set<string>();
  const lines = text.split(/\r?\n/).map((line) => {
    const cells: string[] = [];
    const words = line.trim().split(/\s+/).filter(Boolean);
    words.forEach((word, wi) => {
      if (wi > 0) cells.push('');
      const letters = [...word].map(plain).join('');
      const caps = letters.replace(/[^A-Za-z]/g, '');
      const allCaps = caps.length > 1 && caps === caps.toUpperCase();
      if (capitals === 'all' && allCaps) cells.push(CAPITAL, CAPITAL);
      let inNumber = false;
      let first = true;
      for (const raw of letters) {
        const lower = raw.toLowerCase();
        if (/[0-9]/.test(raw)) {
          if (!inNumber) cells.push(NUMBER);
          inNumber = true;
          cells.push(LETTERS[DIGITS[Number(raw)]!]!);
        } else if (LETTERS[lower]) {
          // A letter a–j straight after a number would read as a digit.
          if (inNumber && 'abcdefghij'.includes(lower)) cells.push(GRADE1);
          inNumber = false;
          const upper = raw !== lower;
          if (upper && (capitals === 'all' ? !allCaps : capitals === 'first' && first)) cells.push(CAPITAL);
          cells.push(LETTERS[lower]!);
        } else if (PUNCTUATION[raw]) {
          // A decimal point or a thousands comma keeps the number going.
          if (raw !== ',' && raw !== '.') inNumber = false;
          cells.push(...PUNCTUATION[raw]!);
        } else missing.add(raw);
        first = false;
      }
    });
    return cells;
  });
  return { lines, missing: [...missing] };
}

/** Dot positions of a cell as [column, row], 0-based. */
export function dotsOf(cell: string): [number, number][] {
  return [...cell].map((d) => {
    const n = Number(d) - 1;
    return [Math.floor(n / 3), n % 3];
  });
}

/** Braille as Unicode characters (U+2800 onwards), for the summary and tests. */
export function toUnicode(lines: string[][]): string {
  return lines.map((cells) => cells.map((c) => String.fromCodePoint(0x2800 + [...c].reduce((m, d) => m | (1 << (Number(d) - 1)), 0))).join('')).join('\n');
}
