'use strict';

const { buildContentData, buildQueryBody, titleFrom, splitList } = require('../lib/content');

describe('content building', () => {
  it('splits lists from arrays, lines and commas', () => {
    expect(splitList(['a', ' b ', ''])).toEqual(['a', 'b']);
    expect(splitList('a\nb')).toEqual(['a', 'b']);
    expect(splitList('a, b')).toEqual(['a', 'b']);
  });

  it('builds multiple choice options with ids', () => {
    const c = buildContentData({ type: 'multiple_choice', question: 'Pick', choices: ['Red', 'Blue'] });
    expect(c.options).toEqual([{ id: 'a', text: 'Red' }, { id: 'b', text: 'Blue' }]);
  });

  it('pads short titles and prefers bid over speed', () => {
    expect(titleFrom('Hi')).toBe('Question: Hi');
    const b = buildQueryBody({ type: 'yes_no', question: 'Ok?', speed: 'fast', bid_amount: 0.25 });
    expect(b.bid_amount_cents).toBe(25);
    expect(b.speed).toBeUndefined();
  });

  it('merges extra content JSON last', () => {
    const c = buildContentData({ type: 'yes_no', question: 'Q', extra_content: '{"question":"Override"}' });
    expect(c.question).toBe('Override');
  });
});

describe('tidyInput (cleanInputData is off)', () => {
  const { tidyInput } = require('../lib/content');
  it('trims, drops empty strings and reads boolean strings', () => {
    expect(tidyInput({ a: '  x ', b: '', c: 'false', d: 'true', e: [' 1 ', ''], f: 3 })).toEqual({ a: 'x', c: false, d: true, e: ['1'], f: 3 });
  });
});
