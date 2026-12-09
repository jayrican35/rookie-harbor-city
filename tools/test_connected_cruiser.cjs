'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const candidate = path.resolve(__dirname, '../published-game-capture');
const baseline = process.argv[2] && path.resolve(process.argv[2]);
const output = process.argv[3];
const dt = 1 / 120;
const read = (root, name) => fs.readFileSync(path.join(root, name), 'utf8');
const wheel = (angle, x, y) => [
  Math.cos(angle) * x - Math.sin(angle) * y,
  Math.sin(angle) * x + Math.cos(angle) * y,
];

function load(root) {
  const window = { HARBOR: {} };
  const runtime = vm.createContext({ window, performance, matchMedia: () => ({ matches: false }),
    carCorners: () => [] }); // The baseline's empty legacy traffic loop never consumes these.
  const code = read(root, 'precinct-cruiser.compiled.js');
  vm.runInContext(code.replace('function valid(v)', 'window.testController=controllerFactory;\nfunction valid(v)'), runtime);
  vm.runInContext(read(root, 'wild-arcade-collisions.js'), runtime);
  return window;
}

function rig(api, start = {}, wall = () => false) {
  const car = { x: 0, y: 0, speed: 0, angle: 0, id: 'precinct-unit-9', engine: true,
    kind: 'patrol', length: 96, width: 48, driving: true, ...start };
  const keys = { up: false, down: false, left: false, right: false, performance: false, handbrake: false };
  const controls = { __carSpace: false };
  const impacts = [];
  const collides = (x, y, angle) => {
    for (const lx of [-40, -20, 0, 20, 40]) {
      for (const ly of [-16, 0, 16]) {
        const [dx, dy] = wheel(angle, lx, ly);
        if (wall(x + dx, y + dy, 9)) return true;
      }
    }
    return false;
  };
  const controller = api.testController(car, keys, controls, collides, () => {}, n => impacts.push(n));
  const step = typeof controller === 'function'
    ? delta => {
      const count = Math.max(1, Math.ceil(delta / dt));
      for (let i = 0; i < count; i += 1) controller(delta / count, 0);
    }
    : controller.step;
  function input(next = {}) {
    for (const key of Object.keys(keys)) keys[key] = !!next[key];
    controls.__carSpace = !!next.stop;
  }
  function run(seconds, next = {}, tick = 1 / 60, onFrame = () => {}) {
    input(next);
    let t = 0;
    let i = 0;
    while (t < seconds - 1e-10) {
      const delta = Math.min(seconds - t, Array.isArray(tick) ? tick[i % tick.length] : tick);
      step(delta);
      assert(Number.isFinite(car.x + car.y + car.angle + car.speed));
      t += delta;
      i += 1;
      onFrame(car, t);
    }
  }
  return { car, run, input, step, impacts, collides };
}

function summarize(api) {
  const accel = rig(api);
  let timeTo200 = null;
  accel.run(6, { up: true }, dt, (c, t) => {
    if (timeTo200 === null && c.speed >= 200) timeTo200 = t;
  });
  const boost = rig(api);
  boost.run(6, { performance: true });
  const braking = rig(api, { speed: 220 });
  let stopTime = null;
  braking.run(3, { stop: true }, dt, (c, t) => {
    if (stopTime === null && Math.hypot(c.driveVelocityX, c.driveVelocityY) < 0.5) stopTime = t;
  });
  const reverser = rig(api);
  reverser.run(2, { down: true, left: true });
  const reverse = { speed: reverser.car.speed, x: reverser.car.x, angle: reverser.car.angle };
  reverser.run(1.8, { up: true });
  const tight = rig(api, { speed: 90 });
  tight.run(1.3, { right: true, up: true });
  const fast = rig(api, { speed: 265 });
  fast.run(1.3, { right: true, up: true });
  const drift = rig(api, { speed: 214 });
  let peakSlip = 0;
  drift.run(0.7, { right: true, handbrake: true }, dt, c => {
    peakSlip = Math.max(peakSlip, Math.abs(c.slipAngle));
  });
  const release = { grip: drift.car.lateralGrip, lateral: Math.abs(drift.car.lateralSpeed),
    pace: Math.hypot(drift.car.driveVelocityX, drift.car.driveVelocityY) };
  const counter = drift.car.lateralSpeed < 0 ? { left: true } : { right: true };
  drift.run(0.45, counter);
  const recovery = { slip: Math.abs(drift.car.slipAngle), grip: drift.car.lateralGrip,
    pace: Math.hypot(drift.car.driveVelocityX, drift.car.driveVelocityY) };
  const wall = rig(api, { speed: 205 }, (x, y, r) => x + r > 145);
  let farthest = 0;
  wall.run(2.2, { up: true }, dt, c => { farthest = Math.max(farthest, c.x); });
  assert(!wall.collides(wall.car.x, wall.car.y, wall.car.angle));

  const glancing = rig(api, { speed: 156, angle: Math.PI / 6 },
    (x, y, r) => x + r > 125);
  let glancingContactY = null, glancingTangent = null;
  glancing.run(1.3, {}, dt, c => {
    if (glancingContactY === null && glancing.impacts.length) { glancingContactY = c.y; glancingTangent = c.driveVelocityY; }
  });
  const backing = rig(api, { speed: -76 }, (x, y, r) => x - r < -120);
  backing.run(1.45, { down: true });
  assert(!glancing.collides(glancing.car.x, glancing.car.y, glancing.car.angle));
  assert(!backing.collides(backing.car.x, backing.car.y, backing.car.angle));
  const parked = rig(api);
  parked.run(1.5, { left: true });
  assert.equal(parked.car.angle, 0);
  assert.equal(parked.car.x, 0);

  const timeline = tick => {
    const r = rig(api);
    r.run(2, { up: true }, tick);
    r.run(0.65, { right: true, handbrake: true }, tick);
    r.run(0.6, { left: true }, tick);
    r.run(0.75, { stop: true }, tick);
    return [r.car.x, r.car.y, r.car.angle, r.car.speed];
  };
  const reference = timeline(1 / 120);
  const rateError = Math.max(...[1 / 60, 1 / 30, [0.01, 0.022, 0.014, 0.017]]
    .map(tick => Math.hypot(...timeline(tick).map((n, i) => n - reference[i]))));

  const approach = rig(api, { speed: 180 });
  const opponent = { id: 'test-sedan', kind: 'civilian', x: 180, y: 0, angle: Math.PI,
    speed: 30, velocity: 30, length: 86, width: 38 };
  const contacts = api.ROOKIE_WILD_ARCADE.create({ unit: () => approach.car, fleet: () => [opponent],
    blocked: () => false, rejoin: () => true });
  let maximumDepth = 0;
  for (let i = 0; i < 420; i += 1) {
    if (!contacts.owns(opponent)) opponent.x += Math.cos(opponent.angle) * opponent.velocity * dt;
    approach.input(i < 65 ? { up: true } : {});
    contacts.beforeControl(approach.car);
    approach.step(dt);
    contacts.afterControl(approach.car);
    contacts.step(dt);
    maximumDepth = Math.max(maximumDepth, api.ROOKIE_WILD_ARCADE.contact(approach.car, opponent)?.depth || 0);
  }
  const event = contacts.inspect().events[0];

  return { timeTo200, normalTop: accel.car.speed, boostTop: boost.car.speed,
    stopTime, stopDistance: braking.car.x, reverse, forwardAfterReverse: reverser.car.speed,
    tightYaw: tight.car.angle, highSpeedYaw: fast.car.angle, peakSlip, release, recovery,
    wall: { farthest, impacts: wall.impacts.length, strongest: Math.max(...wall.impacts),
      glancing: { x: glancing.car.x, y: glancing.car.y, contactY: glancingContactY, tangent: glancingTangent, impacts: glancing.impacts.length },
      reverse: { x: backing.car.x, impacts: backing.impacts.length } },
    twoWay: { maximumDepth, closing: event?.closing, changedBoth: !!event &&
      event.before.a[0] !== event.after.a[0] && event.before.b[0] !== event.after.b[0],
      released: !contacts.owns(approach.car) }, rateError };
}

const result = { before: baseline ? summarize(load(baseline)) : null, after: summarize(load(candidate)) };
const a = result.after;
assert(a.timeTo200 > 1 && a.timeTo200 < 2);
assert(Math.abs(a.normalTop - 265) < 0.5 && a.boostTop > 390);
assert(a.stopTime < 1.1 && a.stopDistance < 115);
assert(a.reverse.speed < -65 && a.reverse.x < -65 && a.reverse.angle > 0 && a.forwardAfterReverse > 75);
assert(a.tightYaw > a.highSpeedYaw && a.tightYaw > 0.9 && a.highSpeedYaw > 0.45);
assert(a.peakSlip > 0.35 && a.recovery.slip < 0.12 && a.release.pace > 135);
assert(a.wall.farthest <= 96 && a.wall.impacts > 0 && a.wall.strongest > 100);
assert(a.wall.glancing.impacts > 0 && a.wall.glancing.tangent > 35 && a.wall.glancing.y > a.wall.glancing.contactY && a.wall.reverse.impacts > 0, JSON.stringify(a.wall));
assert(a.twoWay.changedBoth && a.twoWay.maximumDepth < 3 && a.twoWay.released);
assert(a.rateError < 1e-7, 'Same input timeline must be invariant to render frame timing');
if (output) fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
