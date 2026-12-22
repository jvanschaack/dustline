const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const html = readFileSync(join(__dirname, '..', 'Dustline.html'), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
function section(start, end) {
  const from = script.indexOf(start), to = script.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'Missing game section ' + start);
  return script.slice(from, to);
}

// Keep the browser game standalone. Exercise its spawn, firing and tracing code
// without a GPU, using straight shots and no audio, effects or damage side effects.
class Vector3 {
  constructor(x, y, z) { Object.assign(this, {x, y, z}); }
  clone() { return new Vector3(this.x, this.y, this.z); }
  addScaledVector(v, n) {
    this.x += v.x * n;
    this.y += v.y * n;
    this.z += v.z * n;
    return this;
  }
  add(v) { return this.addScaledVector(v, 1); }
  multiplyScalar(n) { this.x *= n; this.y *= n; this.z *= n; return this; }
  normalize() { return this.multiplyScalar(1 / Math.hypot(this.x, this.y, this.z)); }
}

const simulation = new Function('THREE', 'weapon', 'Math', `
  "use strict";
  ${section('const T=THREE', 'let opt=')}
  ${section('function slab(', 'let smoke=')}
  ${section('let units=', 'const names=')}
  ${section('function kit(', 'function moving(')}
  ${section('function look(', 'function damage(')}
  let tap=false;
  const walls=[], near=()=>walls, bank=()=>0, aircraft=[], hits=[];
  const sound=()=>{}, weaponCue=()=>{}, stopWeaponCues=()=>{}, gunshot=()=>{}, makeGun=()=>{}, tracer=()=>{}, impact=()=>{}, impactSound=()=>{}, fx=()=>{}, breakAlong=()=>{};
  function damage(target, shooter, amount, name, head) { hits.push({target, amount, head}); }
  const opt={slot:weapon,kits:Array.from({length:5},(_,i)=>defaults(i))};
  me={team:0};
  spawn(me);
  me.p=V(0,0,20);
  me.yaw=0;
  function shoot(t,step=1/60){now=t;dt=step;kick=drift=0;fire(me)}
  return {me,W,units,hits,walls,shoot,soldierHit,
    equip(t,i){now=t;swap(i)}, reloadAt(t){now=t;reload(me)},
    slash(t){now=t;melee()}, respawn(){spawn(me)}};
`);
const game = weapon => simulation({Vector3}, weapon, Object.assign(Object.create(Math), {random: () => 0}));

test('head, torso, legs and exposed arms scale with stance height', () => {
  const { soldierHit } = game(0);
  for (const h of [1.8, 1.2, .52]) {
    const target = {p:{x:0,y:0,z:0}, h};
    const zone = (height,x=0) => soldierHit({x,y:height*h,z:20}, {x:0,y:0,z:-1}, target)?.zone;
    assert.equal(zone(.9), 'head');
    for (const y of [.5,.55,.61,.66,.7,.75]) assert.equal(zone(y), 'torso');
    assert.equal(zone(.3), 'limb');
    assert.equal(zone(.66,.33), 'limb');
    assert.equal(zone(.66,.41), undefined);
  }
});

test('nearest soldier takes upper chest damage unless cover blocks the shot', () => {
  const { units, hits, walls, shoot, me } = game(3);
  const target = {p:{x:0,y:0,z:5}, h:1.8,team:1};
  units.push({p:{x:0,y:0,z:0},h:1.8,team:1}, target);
  me.pitch = Math.atan2(1.8*(.66-.9),15);
  shoot(1);
  assert.equal(hits[0].target, target);
  assert.equal(hits[0].amount, 86 * 1.35);
  assert.equal(hits[0].head, false);
  walls.push({x0:-1,x1:1,y0:0,y1:2,z0:10,z1:11});
  shoot(3);
  assert.equal(hits.length, 1);
});

test('switching allows a sidearm shot without bypassing bolt or pump recovery', () => {
  for (const i of [3,4]) {
    const { me, W, shoot, equip } = game(i);
    const initial = me.ammo[i], due = 1 + 60 / W[i].rpm;
    shoot(1);
    equip(1.01,5);
    shoot(1.1);
    assert.equal(me.ammo[5], 12);
    shoot(1.21);
    assert.equal(me.ammo[5], 11);
    equip(1.22,i);
    shoot(due-.01);
    assert.equal(me.ammo[i], initial-1);
    shoot(due);
    assert.equal(me.ammo[i], initial-2);
  }
});

test('swapping cannot skip melee recovery and respawn clears old cooldowns', () => {
  const { me, slash, shoot, equip, respawn } = game(3);
  slash(1);
  equip(1.01,5);
  shoot(1.3);
  assert.equal(me.ammo[5], 12);
  shoot(1.56);
  assert.equal(me.ammo[5], 11);
  equip(1.57,3);
  shoot(2);
  respawn();
  shoot(2.25);
  assert.equal(me.ammo[3], 4);
});

test('automatic fire sustains rated cadence across simulation tick rates', () => {
  for (const hz of [45,50,60,75,90,120,144,240]) {
    for (const i of [0,1,2]) {
      const { me, W, shoot } = game(i);
      me.ammo[i] = 1000;
      for (let tick=0; tick<60*hz; tick++) shoot(1+tick/hz,1/hz);
      assert.equal(1000-me.ammo[i], W[i].rpm, W[i].name+' at '+hz+' Hz');
    }
  }
});

test('a long pause cannot bank automatic shots', () => {
  const { me, shoot } = game(0);
  shoot(1);
  shoot(15);
  shoot(15.079);
  assert.equal(me.ammo[0], 28);
  shoot(15.08);
  assert.equal(me.ammo[0], 27);
});

test('rapid swap cannot start a sniper reload early', () => {
  const { me, shoot, equip, reloadAt } = game(3);
  shoot(1);
  equip(1.01,5);
  equip(1.02,3);
  reloadAt(1.4);
  assert.equal(me.reload, 0);
  reloadAt(2);
  assert.ok(me.reload > 2);
});

test('automatic shots stay within one tick of schedule under frame jitter', () => {
  const { me, shoot } = game(1);
  me.ammo[1] = 1000;
  const steps = [1/60, 1/144, .022, 1/86, .015];
  let t = 1;
  for (let i=0; t<60; i++) {
    const dt = steps[i % steps.length];
    t += dt;
    shoot(t,dt);
    if (me.shot !== t) continue;
    const expected = 1 + steps[0] + (999 - me.ammo[1]) / 15;
    assert.ok(t >= expected-1e-8 && t <= expected+dt+1e-8);
  }
});
