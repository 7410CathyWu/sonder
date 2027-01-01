import test from 'node:test';
import assert from 'node:assert/strict';
import {createWatchProgress} from './src/watch-progress.js';
import {transitionPhoto, cancelPhotoTransition} from './src/photo-motion.js';

test('guest progress and reader bookmarks stay separate', () => {
  const store = new Map();
  const storage = {getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const guest = createWatchProgress(storage);
  guest.toggle('clip');
  guest.remember('series','show',2);
  const reader = createWatchProgress(storage,'example');
  assert.equal(reader.read().size,0);
  assert.equal(reader.last('series'),null);
  assert.equal(guest.last('series').ep,2);
  assert.equal(guest.toggle('clip').size,0);
});
test('cancel a pending decode without replacing the visible photograph', async () => {
  globalThis.document = {baseURI:'https://example.org/'};
  const frame = {src:'old',getAttribute:()=> 'old',isConnected:true};
  const preload = {url:'next',image:{removeAttribute(){}},ready:new Promise(()=>{})};
  const pending = transitionPhoto(frame,'next','fade',preload);
  cancelPhotoTransition(frame);
  assert.equal(await pending,false);
  assert.equal(frame.src,'old');
});
test('a failed decode keeps the current photograph', async () => {
  globalThis.document = {baseURI:'https://example.org/'};
  const frame = {src:'old',getAttribute:()=> 'old',isConnected:true};
  assert.equal(await transitionPhoto(frame,'next','fade',{url:'next',image:{},ready:Promise.resolve(false)}),false);
  assert.equal(frame.src,'old');
});
