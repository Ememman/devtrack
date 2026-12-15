import { describe, expect, it } from 'vitest';
import { buildCsv, escapeCsvCell } from './csv.util';

describe('CSV export utility', () => {
  it('neutralizes Excel/Sheets formula injection prefixes', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
  });

  it('escapes commas, quotes, and newlines per RFC 4180', () => {
    const csv = buildCsv(
      ['name', 'notes'],
      [{ name: 'DevTrack', notes: 'Hello, "world"\nline2' }],
    );
    expect(csv).toBe('name,notes\r\nDevTrack,"Hello, ""world""\nline2"');
  });
});
