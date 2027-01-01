const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const pitch: Record<string, number> = {C:0, D:2, E:4, F:5, G:7, A:9, B:11, H:11};
const root = '[A-H](?:#|b|♯|♭)?';
// Recognize the complete sequence, not arbitrary letters as a chord suffix.
const quality = '(?:(?:maj|Maj|MAJ|min|dim|aug|sus|add|omit|no|m|M|Δ|°|ø|\\+|-)|[0-9]+|[#b♯♭][0-9]+|\\([#b♯♭][0-9]+(?:,[#b♯♭]?[0-9]+)*\\))*';
const chord = new RegExp(`(${root})(${quality})(?:/(${root}))?`, 'y');

function shiftNote(note: string, shift: number) {
  const accidental = /[#♯]/.test(note) ? 1 : /[b♭]/.test(note) ? -1 : 0;
  return notes[((pitch[note[0]] + accidental + shift) % 12 + 12) % 12];
}

function parseToken(token: string, shift: number): string | null {
  let index = 0, output = '', count = 0;
  while (index < token.length) {
    chord.lastIndex = index;
    const match = chord.exec(token);
    if (match) {
      output += shiftNote(match[1], shift) + match[2] + (match[3] ? '/' + shiftNote(match[3], shift) : '');
      index = chord.lastIndex;
      count++;
      continue;
    }
    // Keep repeat counts and hold marks exactly where the musician entered them.
    const mark = token.slice(index).match(/^(?:\(\d+\)|[×xх]\d+|…|\.+)/);
    if (!mark) return null;
    output += mark[0];
    index += mark[0].length;
  }
  return count ? output : null;
}

export function transposeChord(token: string, shift: number): string {
  return parseToken(token, shift) ?? token;
}

export function transposeLine(text: string, shift: number): string {
  return text.split('\n').map(line => {
    const colon = line.indexOf(':');
    const prefix = colon >= 0 ? line.slice(0, colon + 1) : '';
    const body = line.slice(prefix.length);
    return prefix + body.replace(/[^\s|,;:]+/g, token => transposeChord(token, shift));
  }).join('\n');
}

export function isChordLine(line: string): boolean {
  const body = line.slice(line.indexOf(':') + 1).trim();
  const tokens = body.split(/[\s|,;]+/).filter(Boolean);
  return tokens.some(token => parseToken(token, 0) !== null) && tokens.every(token =>
    parseToken(token, 0) !== null || /^(?:\(\d+\)|[×xх]\d+)$/.test(token));
}
