import {test} from 'node:test';
import assert from 'node:assert/strict';
import {transposeChord, transposeLine, isChordLine} from './chord-transpose.ts';

test('all screenshot groups transpose, including adjacent repeat marks', () => {
  assert.equal(transposeLine('AmCDmF AmGF DmCF FAmCDm AmCDmF(4)AmCDm', 2),
    'BmDEmG BmAG EmDG GBmDEm BmDEmG(4)BmDEm');
});
test('capo lowers every joined chord; combined key and capo use the same shift', () => {
  assert.equal(transposeChord('AmCDmF', -2), 'GmA#CmD#');
  assert.equal(transposeChord('AmCDmF', 2 - 1), 'A#mC#D#mF#');
});
test('preserves line breaks, spaces, headings and repetition counts', () => {
  assert.equal(transposeLine('Verse: AmCDmF (2)\nBridge: AmGF  AmCF\nAmCDmF(4)AmCDm', 2),
    'Verse: BmDEmG (2)\nBridge: BmAG  BmDG\nBmDEmG(4)BmDEm');
});
test('slash basses, H, accidentals and chord extensions remain valid', () => {
  assert.equal(transposeChord('D/F#GAm7H', 2), 'E/G#ABm7C#');
  assert.equal(transposeChord('Cmaj7F#m7b5Gsus4Aadd9', 2), 'Dmaj7G#m7b5Asus4Badd9');
  assert.equal(transposeChord('B♭D♯m', 2), 'CFm');
  assert.equal(transposeChord('C7(b9)', 2), 'D7(b9)');
});
test('does not partially transpose words or unknown notation', () => {
  for (const text of ['Chorus', 'Bridge', 'Amazing', 'God', 'AmUNKNOWN', 'Бридж']) {
    assert.equal(transposeChord(text, 2), text);
    assert.equal(isChordLine(text), false);
  }
  assert.equal(isChordLine('AmCDmF AmGF (4)'), true);
  assert.equal(isChordLine(''), false);
});
