/** Splits Thai into words so a line never breaks inside one, and keeps ๆ and closing brackets with the word before. */
export function words(text: string): string[] {
  const source = text.trim().replace(/\s+/g, ' ').replaceAll(' ๆ', '\u00a0ๆ');
  const parts = typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(source)].map((s) => s.segment)
    // Older browsers: whole phrases first, then clusters that keep vowels and tone marks on their consonant
    : source.split(/( )/).flatMap((p) => (p.length > 14 ? p.match(/[เ-ไ]?[^\u0e31\u0e34-\u0e3a\u0e47-\u0e4e][\u0e30-\u0e3a\u0e45\u0e47-\u0e4e]*/g) ?? [p] : [p]));
  const out: string[] = [];
  for (const part of parts) {
    // The segmenter also splits compounds such as ตัดสินใจ and ทุกคน
    if (out.length && (part === 'ใจ' || out.at(-1) === 'ทุก' || /^[\u00a0ๆฯ)\]”,.:]/.test(part) || /[\u00a0([“]$/.test(out.at(-1)!))) out[out.length - 1] += part;
    else if (part) out.push(part);
  }
  return out;
}

/** Fills lines word by word. When a line is full it goes back to a space if one is close, as Thai pauses at spaces. */
export function wrap(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line: string[] = [];
  for (const word of words(text)) {
    if (line.length && measure([...line, word].join('').trimEnd()) > width) {
      const space = line.lastIndexOf(' ');
      const tail = line.slice(space + 1);
      const goBack = space > 0 && word !== ' ' && measure(tail.join('')) < width * 0.3;
      lines.push((goBack ? line.slice(0, space) : line).join('').trim());
      line = goBack ? tail : [];
    }
    if (line.length || word !== ' ') line.push(word);
  }
  if (line.length) lines.push(line.join('').trim());
  return lines;
}

/** Same number of lines, but as even as possible, so no line is left with a single word. */
export function balance(text: string, width: number, measure: (s: string) => number): string[] {
  const best = wrap(text, width, measure);
  if (best.length < 2) return best;
  let [low, high] = [width / 2, width];
  while (high - low > 8) {
    const middle = (low + high) / 2;
    const lines = wrap(text, middle, measure);
    if (lines.length > best.length || lines.some((l) => measure(l) > middle)) low = middle; else high = middle;
  }
  return wrap(text, high, measure);
}

export interface Fit { lines: string[]; size: number }
/** The largest size at which the text fits. Text too long even at the smallest size ends with … */
export function fit(text: string, box: { width: number; lines: number; max: number; min: number }, measure: (s: string, size: number) => number): Fit {
  for (let size = box.max; size >= box.min; size -= 2) {
    const at = (s: string) => measure(s, size);
    const lines = balance(text, box.width, at);
    if (lines.length <= box.lines && lines.every((l) => at(l) <= box.width)) return { lines, size };
  }
  const at = (s: string) => measure(s, box.min);
  const lines = wrap(text, box.width, at).slice(0, box.lines);
  const last = words(lines.at(-1)!);
  while (last.length > 1 && at(`${last.join('').trimEnd()}…`) > box.width) last.pop();
  lines[lines.length - 1] = `${last.join('').trimEnd()}…`;
  return { lines, size: box.min };
}
