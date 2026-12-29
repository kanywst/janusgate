import type { Entry } from './entries';

// Places every entry on the map: left to right by age, in a band per question, on the first row with room.
export const ROW = 27;
const HEAD = 34;
const GAP = 14;
/** The narrowest width the bands get before styles.css turns the map into a list. Wider screens only add space. */
const WIDTH = 1000;

const labelWidth = (name: string) => [...name].reduce((n, c) => n + (c > '\u2fff' ? 16 : 8.3), 24);

export function lineage(entries: Entry[]) {
  const age = new Map(entries.map((e, i) => [e, (i / Math.max(entries.length - 1, 1)) * 100]));
  const at = new Map<Entry, { x: number; row: number; left: boolean; y: number }>();
  const bands: { question: number; top: number; height: number; entries: Entry[] }[] = [];
  let top = HEAD;
  for (let question = 1; question <= 5; question++) {
    const here = entries.filter((e) => e.data.question === question);
    const rows: [number, number][][] = [];
    for (const e of here) {
      const x = age.get(e)!;
      const px = (x / 100) * WIDTH;
      const w = labelWidth(e.name);
      // Near the right edge the name goes to the left of its dot.
      const left = px + w > WIDTH;
      const span: [number, number] = left ? [px - w, px + 10] : [px - 6, px + w];
      let row = rows.findIndex((taken) => taken.every(([a, b]) => span[1] < a || span[0] > b));
      if (row < 0) row = rows.push([]) - 1;
      rows[row].push(span);
      at.set(e, { x, row, left, y: top + GAP + row * ROW });
    }
    const height = rows.length * ROW + GAP;
    bands.push({ question, top, height, entries: here });
    top += height + 4;
  }
  const lines = entries.flatMap((now) =>
    now.before.map(({ entry: old }) => {
      const [a, b] = [at.get(old)!, at.get(now)!];
      const bend = Math.max((b.x - a.x) * 5, 14);
      return { old, now, d: `M${a.x * 10} ${a.y}C${a.x * 10 + bend} ${a.y} ${b.x * 10 - bend} ${b.y} ${b.x * 10} ${b.y}` };
    }),
  );
  const ticks = [1970, 1980, 1990, 2000, 2010, 2015, 2020, 2025].flatMap((year) => {
    const first = entries.find((e) => e.data.year >= year);
    return first ? [{ year, x: age.get(first)! }] : [];
  });
  return { at, bands, lines, ticks, height: top };
}
