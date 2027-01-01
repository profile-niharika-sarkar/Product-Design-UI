import type { Labels, OutputLine, OutputTone } from '@/types';

export const lines = (text: string, tone: OutputTone = 'default'): OutputLine[] => text.split('\n').map((line) => ({ text: line, tone }));
/** Something the simulation itself is saying, as opposed to the tool being simulated. */
export const note = (text: string) => lines(`(simulation) ${text}`, 'muted');

/** Columns padded to their widest cell, three spaces apart, like kubectl. */
export function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, column) => Math.max(...rows.map((row) => row[column]!.length)));
  return rows.map((row) => row.map((cell, column) => (column === row.length - 1 ? cell : cell.padEnd(widths[column]! + 3))).join('')).join('\n');
}

/** kubectl's short form of an age: 45s, 3m20s, 12m, 5h, 6d. */
export function age(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  if (whole < 120) return `${whole}s`;
  const minutes = Math.floor(whole / 60);
  if (minutes < 10) return whole % 60 ? `${minutes}m${whole % 60}s` : `${minutes}m`;
  if (minutes < 180) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

export const labelText = (labels: Labels) =>
  Object.entries(labels)
    .map(([key, value]) => `${key}=${value}`)
    .join(',') || '<none>';

/** A unified diff of two texts, with two lines of context. Empty when they are the same. */
export function diff(before: string, after: string): OutputLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  // Longest common subsequence, from the end.
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      common[i]![j] = a[i] === b[j] ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!);
    }
  }
  const all: OutputLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      all.push({ text: ` ${a[i]}`, tone: 'default' });
      i += 1;
      j += 1;
    } else if (i < a.length && (j === b.length || common[i + 1]![j]! >= common[i]![j + 1]!)) {
      all.push({ text: `-${a[i]}`, tone: 'error' });
      i += 1;
    } else {
      all.push({ text: `+${b[j]}`, tone: 'success' });
      j += 1;
    }
  }
  const changed = all.flatMap((line, index) => (line.tone === 'default' ? [] : [index]));
  return all.filter((_, index) => changed.some((at) => Math.abs(at - index) <= 2));
}
