import test from 'node:test';
import assert from 'node:assert/strict';
import {findSongByReference,normalizeSongReference,songMatchesReference} from './song-matching.ts';

const songs=[
  {id:'song-1',title:'Вовеки Яхве'},
  {id:'song-2',title:'Бог живой'},
];

test('set-list titles survive harmless spelling and spacing differences',()=>{
  assert.equal(findSongByReference(songs,'Во веки Яхве')?.id,'song-1');
  assert.equal(findSongByReference(songs,'  БОГ-ЖИВОЙ ')?.id,'song-2');
});

test('song ids remain valid references',()=>{
  assert.equal(songMatchesReference(songs[0],'song-1'),true);
});

test('normalization handles ё and punctuation',()=>{
  assert.equal(normalizeSongReference('Всё — Тебе!'),normalizeSongReference('Все Тебе'));
});
