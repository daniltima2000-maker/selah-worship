import test from 'node:test';
import assert from 'node:assert/strict';
import {songCommand,playbackForNavigation,playingSongAfter,canControlBridge} from './service-playback.ts';

test('set-list positions map directly to keys 1 through 9',()=>{
  for(let position=1;position<=9;position++)assert.deepEqual(songCommand(position),{action:'abletonSong',song:position});
});
test('disabled checkbox or ordinary member never produces a command',()=>{
  for(const position of [1,2,9,10]){
    assert.equal(playbackForNavigation(position,true,false),null);
    assert.equal(playbackForNavigation(position,false,true),null);
  }
});
test('navigation uses exact target number even when going backwards or skipping',()=>{
  assert.deepEqual([1,5,2,9].map(n=>playbackForNavigation(n,true,true)),[1,5,2,9].map(song=>({action:'abletonSong',song})));
});
test('every song can play, stop and replay its own number',()=>{
  for(let position=1;position<=9;position++){
    assert.equal(playingSongAfter(songCommand(position)),position);
    assert.equal(playingSongAfter({action:'abletonStop'}),null);
    assert.equal(playingSongAfter(songCommand(position)),position);
  }
});
test('switching songs tracks the destination rather than only the first song',()=>{
  assert.deepEqual([1,6,3,9,1].map(n=>playingSongAfter(songCommand(n))),[1,6,3,9,1]);
});
test('out-of-range and malformed numbers cannot become key commands',()=>{
  for(const value of [0,-1,10,1.5,NaN,Infinity,'1',true,null])assert.throws(()=>songCommand(value));
});
test('only designated playback controllers can access controls',()=>{
  assert.equal(canControlBridge({name:'Данил',role:'editor',email:'danil@selah.team'}),true);
  assert.equal(canControlBridge({name:'Павел',role:'leader',email:'pavel@selah.team'}),true);
  assert.equal(canControlBridge({name:'Арина',role:'editor',email:'arina@selah.team'}),false);
  assert.equal(canControlBridge({name:'Павел',role:'member'}),false);
  assert.equal(canControlBridge({name:'Иван',role:'member',email:'IVAN@selah.team'}),true);
  assert.equal(canControlBridge({name:'Иван',role:'member',email:'arina@selah.team'}),false);
  assert.equal(canControlBridge({name:'Иван',role:'member'}),false);
  assert.equal(canControlBridge(null),false);
});
