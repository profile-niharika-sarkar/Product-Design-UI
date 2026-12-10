import { toCsv } from './csv.ts';

describe('toCsv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(toCsv([['a,b', 'say "hi"', 'x\ny', 3]])).toBe('"a,b","say ""hi""","x\ny",3');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([['=SUM(A1)', '-2']])).toBe("'=SUM(A1),'-2");
  });
});
