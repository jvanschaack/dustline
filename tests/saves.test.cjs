const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const html = readFileSync(join(__dirname, '..', 'Dustline.html'), 'utf8');
const load = new Function('localStorage','document', `
  "use strict";
  ${html.slice(html.indexOf('const C={radius:'), html.indexOf('const world='))}
  save();
  return {opt,canSave,save};
`);

function boot(raw, failure) {
  const entries = new Map([['dustline2', raw]]);
  const tag = {classList:{add() {}}, setAttribute() {}};
  const game = load({
    getItem(key) {
      if (failure==='read') throw Error('Access denied');
      return entries.get(key) ?? null;
    },
    setItem(key,value) {
      if (failure==='write') throw Error('Quota exceeded');
      entries.set(key,value);
    }
  }, {querySelector: () => tag});
  return {...game, tag, entries};
}

test('valid legacy settings and custom classes round trip, including zero values', () => {
  const original = boot(null).opt;
  Object.assign(original, {slot:9, volume:0, shadows:0, darkFlash:1, hc:true, allies:0, enemies:10, mode:1});
  original.kits[9] = {w:4, a:4, l:1, t:1, p:2, q:2, r:1, s:[3,0,2]};
  const game = boot(JSON.stringify(original));
  assert.deepEqual(game.opt, original);
  assert.deepEqual(JSON.parse(game.entries.get('dustline2')), original);
  assert.ok(!game.entries.has('dustline2.recovery'));
});
test('one broken class preserves other classes, zero volume and valid perks', () => {
  const kits = boot(null).opt.kits;
  kits[5] = {w:3, a:-1, p:2, s:[3,3,0]};
  kits[6] = null;
  kits[9].s = [3,1,2];
  const raw = JSON.stringify({kits, slot:5, volume:0, weather:12, enemies:0, scale:900});
  const game = boot(raw);
  assert.equal(game.entries.get('dustline2.recovery'), raw);
  assert.equal(game.opt.slot, 5);
  assert.equal(game.opt.volume, 0);
  assert.equal(game.opt.weather, 0);
  assert.equal(game.opt.enemies, 6);
  assert.equal(game.opt.scale, 100);
  assert.deepEqual(game.opt.kits[5], {w:3, a:0, l:1, t:1, p:2, q:2, r:1, s:[0,1,2]});
  assert.deepEqual(game.opt.kits[6], boot(null).opt.kits[6]);
  assert.deepEqual(game.opt.kits[9], kits[9]);
  assert.deepEqual(boot(game.entries.get('dustline2')).opt, game.opt);
});
test('truncated saves and invalid root values are recoverable', () => {
  for (const raw of ['{','null','[]','false','{"kits":null}','{"slot":1.2,"kits":[]}']) {
    const game = boot(raw);
    assert.deepEqual(game.opt, boot(null).opt);
    assert.equal(game.entries.get('dustline2.recovery'), raw);
  }
});
test('Cyber defaults to Hardcore unless explicitly disabled', () => {
  for (const hc of [undefined,null,'invalid',false,0])
    assert.equal(!!boot(JSON.stringify({mode:1,hc})).opt.hc, hc!==false && hc!==0);
});
test('match records upgrade independently and keep damaged saves recoverable', () => {
  const legacy=boot(JSON.stringify({drillBest:200,swingBest:320,volume:0}));
  const values=g=>['tdmBest','cyberBest','relayBest','drillBest','swingBest','volume'].map(k=>g.opt[k]);
  assert.deepEqual(values(legacy),[0,0,0,200,320,0]);
  assert.ok(!legacy.entries.has('dustline2.recovery'));
  const raw=JSON.stringify({...legacy.opt,tdmBest:-2,cyberBest:8,relayBest:91});
  const repaired=boot(raw);
  assert.deepEqual(values(repaired),[0,8,0,200,320,0]);
  assert.equal(repaired.entries.get('dustline2.recovery'),raw);
  const next=boot(JSON.stringify({...repaired.opt,tdmBest:13,cyberBest:'7',relayBest:90}));
  assert.deepEqual(values(next),[13,0,90,200,320,0]);
});
test('preserve extended kits before trimming to supported slots', () => {
  const {kits} = boot(null).opt;
  const raw = JSON.stringify({kits:[...kits,kits[0]]});
  assert.equal(boot(raw).entries.get('dustline2.recovery'), raw);
});
test('blocked storage never overwrites an unreadable or unbacked save', () => {
  for (const [raw,failure] of [['{"slot":3}','read'],['{','write'],['{"volume":0}','write']]) {
    const game = boot(raw, failure);
    game.opt.volume=21;
    game.save();
    assert.equal(game.canSave, false);
    assert.equal(game.tag.textContent, 'Session only');
    assert.equal(game.entries.get('dustline2'), raw);
  }
});
