import test from 'node:test';
import assert from 'node:assert/strict';
import {formatChordQuickPaste} from './chord-quick-format.ts';

test('recognizes headings with or without a colon',()=>{
  const result=formatChordQuickPaste('Verse D F#m A E A/C#\nPre Chorus A/C# D F#m A E\nChorus: D E F#m A/C#');
  assert.equal(result,'Verse: D F#m A E A/C#\nPre-Chorus: A/C# D F#m A E\nChorus: D E F#m A/C#');
});

test('understands compact repeated chords',()=>{
  const result=formatChordQuickPaste('1 verse:\nCC FC(2)\nInstrumental: C GGGG');
  assert.equal(result,'Verse 1: C (2) F C (2)\nInstrumental: C G (4)');
});

test('merges identical verses and repeated choruses while preserving rows',()=>{
  const result=formatChordQuickPaste('1 куплет:\nD\nD\nHm G\nD\n2 куплет:\nD\nD\nHm G\nD\nПрипев:\nHm G\nD\nПрипев:\nHm G\nD');
  assert.equal(result,'Verse 1–2: D (2)\nHm G\nD\nChorus: Hm G\nD');
});

test('keeps repeated tags separate and numbers unnamed tags',()=>{
  const result=formatChordQuickPaste('Tag: C G\nTag: C G\nTag 5: Am F');
  assert.equal(result,'Tag 1: C G\nTag 2: C G\nTag 5: Am F');
});

test('creates a generic section for chord lines without a heading',()=>{
  assert.equal(formatChordQuickPaste('Наш Бог так велик\nC Am7 F G C'),'Chords: C Am7 F G C');
});
