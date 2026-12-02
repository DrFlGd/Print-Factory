import { describe, expect, it } from 'vitest';
import type { ParamSchema } from '../src';
import { defaults, fillSummary, grouped, groupSpec, validateSchema } from '../src';

const schema: ParamSchema = {
  groups: ['Size', { name: 'Look', summary: '{shape} · {width} mm · {color} · {label}', collapsed: true }],
  parameters: [
    { name: 'width', type: 'number', default: 40, group: 'Size', unit: 'mm' },
    { name: 'shape', type: 'enum', default: 'round', group: 'Look', options: [{ value: 'round', label: 'Round' }, { value: 'square', label: 'Square' }] },
    { name: 'color', type: 'color', default: [1, 2, 3], group: 'Look' },
    { name: 'label', type: 'string', default: '', group: 'Look', showIf: 'shape == "square"' },
  ],
};

describe('group summaries', () => {
  it('reads object groups for order and specs', () => {
    expect(grouped(schema).map((g) => g.group)).toEqual(['Size', 'Look']);
    expect(groupSpec(schema, 'Look')?.collapsed).toBe(true);
    expect(validateSchema(schema)).toEqual([]);
  });

  it('fills a template with labels and swatches, dropping hidden and empty parts', () => {
    expect(fillSummary('{shape} · {width} mm · {color} · {label}', schema, defaults(schema))).toEqual(['Round', ' · ', '40', ' mm', ' · ', { swatch: [1, 2, 3] }]);
    expect(fillSummary('{shape} · {label}', schema, { ...defaults(schema), shape: 'square', label: 'Hi' })).toEqual(['Square', ' · ', 'Hi']);
  });

  it('flags a summary that names an unknown parameter', () => {
    expect(validateSchema({ ...schema, groups: [{ name: 'Look', summary: '{nope}' }] })).toEqual(['group Look: summary reads unknown "nope"']);
  });
});
