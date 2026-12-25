/* FAMILY INTEGRATION 1 — experimental, isolated staging only (Dec 10, 2026).
   Generalizes the Rosa locomotion proof driver to all four family
   characters (Rosa, Kaleb, Gigi, Saritah/Lingling) with Taco's complete
   eight-direction packages (480 frames, hash-verified against his
   manifests; east/west walk+run use the approved v2 readability
   replacements, 112 frames, also hash-verified).
   TRUE EIGHT-DIRECTION FACING: facing is quantized from the actor's actual
   measured movement vector (8 sectors), never from the campus's 4-way
   direction report. Every direction/gait has authored art — no mirroring,
   no invented frames. Diagonal speed normalization, collision, and speed
   integration remain the game's own campus architecture; this module only
   supplies the family target-speed parameter, the distance-driven
   animation phase, and the sprite draw at the player slot.
   Inert unless the page URL carries ?rp=<1-4>, and inert for any
   non-family profile: Jay's code path is never touched (every hook
   returns the shipped behavior for him).
   Cycle distances (WU) are Taco's authored per-direction values from the
   delivered packages (import manifest, per-character walk/run QA files,
   Checkpoint C/C3 specs, Same-Method CSV). Saritah run uses her own
   package registration value 15.534247 for all directions (her delivered
   registration is a single global cycle; the older C3 sheet grouped her
   with Gigi at 16.643836 — flagged in the integration note for Taco's
   confirmation; nothing estimated here). */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  if (!q.has('rp')) return; // fully inert outside the staging build
  const S = 54 / 292; // source px -> WU (Taco contract scale, anchor 128,316)
  const DIRS8 = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const DIRLONG = { E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest', N: 'north', NE: 'northeast' };

  // Per-character parameter cards: cycle distance (WU) per direction.
  function card(walk, runCycle) {
    const sets = {};
    for (const d of DIRS8) {
      sets[d + '-walk'] = { files: 8, cycle: walk[d], gait: 'walk', dir: d, label: d + ' WALK' };
      sets[d + '-run'] = { files: 6, cycle: runCycle, gait: 'run', dir: d, label: d + ' RUN' };
      sets[d + '-idle'] = { files: 1, cycle: 0, gait: 'idle', dir: d, label: d + ' IDLE' };
    }
    return sets;
  }
  const CHARACTERS = {
    rosa: {
      name: 'ROSA', folder: './assets/rosa-proof/', prefix: 'rosa',
      sets: card({ E: 17.383562, W: 17.383562, N: 12.205479, S: 10.726, NE: 14.424658, NW: 14.424658, SE: 14.794521, SW: 14.794521 }, 18.863014)
    },
    kaleb: {
      name: 'KALEB', folder: './assets/family-integration/', prefix: 'kaleb',
      sets: card({ E: 19.232877, W: 19.232877, N: 11.835616, S: 11.8356, NE: 15.904110, NW: 15.904110, SE: 16.273973, SW: 16.273973 }, 21.082192)
    },
    gigi: {
      name: 'GIGI', folder: './assets/family-integration/', prefix: 'gigi',
      sets: card({ E: 14.424658, W: 14.424658, N: 10.356164, S: 8.8767, NE: 12.575342, NW: 12.575342, SE: 12.575342, SW: 12.575342 }, 16.643836)
    },
    lingling: {
      name: 'SARITAH', folder: './assets/family-integration/', prefix: 'saritah',
      sets: card({ E: 14.424658, W: 14.054795, N: 10.356164, S: 8.8767, NE: 11.835616, NW: 11.835616, SE: 12.205479, SW: 12.205479 }, 15.534247)
    }
  };
  // Image banks, built lazily per character on first activation.
  const banks = {};
  function bank(charId) {
    if (banks[charId]) return banks[charId];
    const c = CHARACTERS[charId]; const b = {};
    for (const [key, set] of Object.entries(c.sets)) {
      b[key] = [];
      const base = c.prefix + '-' + DIRLONG[set.dir] + '-' + set.gait;
      for (let i = 1; i <= set.files; i++) {
        const im = new Image();
        im.src = c.folder + base + '-0' + i + '.png';
        b[key].push(im);
      }
    }
    banks[charId] = b;
    return b;
  }
  bank('rosa'); // Rosa is the primary proof character: preload.

  // Diagnostic profiles (Jay's Phase 5 decision, modified Option C family):
  // 1 Natural NPC — art-true cadence, autonomous waypoint patrol.
  // 2 Jay-style arcade — full speeds, Jay's programmed cycle distances.
  // 3 Refined arcade — full speeds, pose-rate cap (tested at 18 poses/s).
  // 4 Hybrid — 30 poses/s ceiling; sub-mode 'optionB' = declared budgets.
  const PROFILES = {
    1: { name: '1 · NATURAL NPC — AUTONOMOUS PATROL' },
    2: { name: '2 · JAY-STYLE ARCADE' },
    3: { name: '3 · REFINED ARCADE ★ DEFAULT / RECOMMENDED', cap: 18 },
    4: { name: '4 · HYBRID (30 CAP)', cap: 30 }
  };
  // Option B declared slide budgets (proof lanes: E walk .50, S walk .65,
  // S run .50; generalized: S walk keeps .65, all other lanes .50).
  function budgetFor(setKey) {
    if (setKey === 'S-walk') return 0.65;
    return 0.50;
  }
  const state = {
    profile: (() => { const n = parseInt(q.get('rp'), 10); return (n >= 1 && n <= 4) ? n : 3; })(),
    sub: 'hybrid',
    enabled: true,
    shiftHeld: false,
    charId: null,
    actor: null, // {x,y,face,gait,phase,setKey,fallback,moving}
    trace: [],
    transitions: []
  };
  window.__RP_TRACE = state.trace;

  const currentId = () => { try { return window.HARBOR?.profiles?.current(); } catch (e) { return null; } };
  const isFamily = () => Object.prototype.hasOwnProperty.call(CHARACTERS, currentId() || '');
  const excluded = () => { const h = window.HARBOR; return !!(h?.outbreak?.active() || h?.academy?.active()); };
  const active = () => state.enabled && isFamily() && !excluded();

  // Shift-run handling (from the Rosa proof): the campus derives `run`
  // from ROOKIE_JAY.requestRun(), and v117 only tracks Shift while the JAY
  // profile is eligible — so family profiles never see Shift there. This
  // module mirrors v117's Shift semantics for the active family character.
  // Jay's code is not modified; his Shift behavior is the shipped one.
  window.addEventListener('keydown', e => { if (e.key === 'Shift' && active()) state.shiftHeld = true; });
  window.addEventListener('keyup', e => { if (e.key === 'Shift') state.shiftHeld = false; });
  window.addEventListener('blur', () => { state.shiftHeld = false; });

  // ---- hook 1: movement target speed (bundle: advanceSpeed target) ----
  window.__RP_TARGET = function (run) {
    if (!active()) return run ? 325 : 210;
    if (state.profile === 1) return 0; // autonomous NPC: player input disconnected
    return (run || state.shiftHeld) ? 325 : 210;
  };

  // ---- profile 1: autonomous waypoint patrol (unchanged route/logic) ----
  const PATROL = {
    route: [[750, 1650], [1650, 1650], [2400, 1650], [1650, 1650]],
    dwellAfter: [2.5, 2.0, 2.5, 2.0],
    idx: 0, dwell: 0, dir: 'down', moving: false, started: false, blockWait: 0
  };
  function patrolTick(dt, pos) {
    const T = window.HARBOR?.seamlessCampusV115?.test;
    PATROL.moving = false;
    if (!PATROL.started) {
      let best = 0, bd = Infinity;
      PATROL.route.forEach((p, i) => { const d = Math.hypot(p[0] - pos.x, p[1] - pos.y); if (d < bd) { bd = d; best = i; } });
      PATROL.started = true;
      if (bd > 400 && T) {
        T.moveTo(PATROL.route[0][0], PATROL.route[0][1]);
        PATROL.idx = 1 % PATROL.route.length;
        return;
      }
      PATROL.idx = best;
    }
    if (PATROL.dwell > 0) { PATROL.dwell = Math.max(0, PATROL.dwell - dt); return; }
    const t = PATROL.route[PATROL.idx];
    const dx = t[0] - pos.x, dy = t[1] - pos.y;
    if (Math.hypot(dx, dy) < 5) {
      PATROL.dwell = PATROL.dwellAfter[PATROL.idx];
      PATROL.idx = (PATROL.idx + 1) % PATROL.route.length;
      return;
    }
    let nx = pos.x, ny = pos.y;
    if (Math.abs(dx) >= Math.abs(dy)) { nx += Math.sign(dx) * Math.min(Math.abs(dx), 26.1 * dt); PATROL.dir = dx > 0 ? 'right' : 'left'; }
    else { ny += Math.sign(dy) * Math.min(Math.abs(dy), 26.1 * dt); PATROL.dir = dy > 0 ? 'down' : 'up'; }
    if (T && !T.blocked(nx, ny) && T.moveTo(nx, ny)) { PATROL.moving = true; PATROL.blockWait = 0; }
    else {
      PATROL.blockWait += dt;
      if (PATROL.blockWait > 2.5) { PATROL.blockWait = 0; PATROL.dwell = 1.0; PATROL.idx = (PATROL.idx + 1) % PATROL.route.length; }
    }
  }

  // Set selection: exact authored set for (facing, gait). All eight
  // directions are delivered for every family character, so the fallback
  // path below is defensive only — it names itself on the panel if used.
  function selectSet(charId, face, gait) {
    const sets = CHARACTERS[charId].sets;
    const key = face + '-' + gait;
    if (sets[key]) return { key, fallback: null };
    const card = (face === 'N' || face === 'NE' || face === 'NW') ? 'N' : (face === 'S' || face === 'SE' || face === 'SW') ? 'S' : face;
    const fb = card + '-' + gait;
    return { key: sets[fb] ? fb : 'S-' + gait, fallback: face + ' ' + gait.toUpperCase() + ' not in package — nearest cardinal set shown' };
  }

  // ---- hook 2: animation phase + TRUE 8-way facing from measured step ----
  window.__RP_UPDATE = function (input, dt) {
    if (!state.enabled || !isFamily() || excluded()) return;
    dt = Math.max(0, Math.min(.05, dt || 0));
    const charId = currentId();
    let a = state.actor;
    const step = a ? Math.hypot(input.x - a.x, input.y - a.y) : 0;
    if (!a || state.charId !== charId || step > Math.max(36, dt * 1300)) { // teleport / first sighting / character switch
      state.actor = { x: input.x, y: input.y, face: 'S', gait: 'idle', phase: 0, setKey: 'S-idle', fallback: null, moving: false };
      state.charId = charId;
      return;
    }
    a = state.actor;
    const dx = input.x - a.x, dy = input.y - a.y;
    const moving = dt > 0 && step > .015;
    let effRun = input.run || state.shiftHeld;
    if (state.profile === 1) { effRun = false; patrolTick(dt, input); }
    // Facing: 8-way quantization of the ACTUAL movement vector. Screen
    // space: +x = east, +y = south. Persists while idle or blocked.
    if (moving) {
      const idx = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
      a.face = DIRS8[idx];
    }
    // Gait gate 155 WU/s = Jay's shipped switch (0.738 of the 210 walk target).
    const gait = moving ? ((effRun && step / dt > 155) ? 'run' : 'walk') : 'idle';
    const sel = selectSet(charId, a.face, gait);
    const setKey = sel.key;
    if (setKey !== a.setKey) {
      state.transitions.push({ t: performance.now(), char: charId, from: a.setKey, to: setKey, fracBefore: a.phase % 1, fracAfter: a.phase % 1, gaitFrom: a.gait, gaitTo: gait });
    }
    if (moving) {
      const set = CHARACTERS[charId].sets[setKey], N = set.files;
      let dPhase;
      if (state.profile === 2) {
        dPhase = step / (gait === 'run' ? 160 : 128.5714); // Jay's programmed cycles
      } else if (state.profile === 4 && state.sub === 'optionB') {
        dPhase = step / set.cycle * (1 - budgetFor(setKey));
      } else if (state.profile === 3 || state.profile === 4) {
        const cap = PROFILES[state.profile].cap;
        dPhase = Math.min(step / set.cycle, cap * dt / N); // pose-rate ceiling
      } else {
        dPhase = step / set.cycle; // profile 1: art-true
      }
      // One continuous accumulator: the cycle FRACTION carries across
      // direction and gait changes unchanged (phase continuity).
      a.phase += dPhase;
    }
    Object.assign(a, { x: input.x, y: input.y, gait, setKey, fallback: sel.fallback, moving });
  };

  // ---- hook 3: draw (called from drawOfficer at the player slot) ----
  window.__RP_DRAW = function (g, p, campus) {
    if (!state.enabled || !isFamily() || excluded()) return false;
    const charId = currentId();
    const a = state.actor;
    const setKey = a ? a.setKey : 'S-idle';
    const set = CHARACTERS[charId].sets[setKey];
    const list = bank(charId)[setKey];
    const phase = a ? a.phase : 0;
    const pose = a && a.moving ? Math.floor(phase * set.files) % set.files : 0;
    const im = list[pose];
    if (!im || !im.complete || !im.naturalWidth) return true; // claim the slot while decoding (v117 pattern)
    g.save();
    g.imageSmoothingEnabled = false; // HB3: Jay's crisp standard (v117 draws smoothing off)
    g.fillStyle = 'rgba(6,15,24,.28)';
    g.beginPath(); g.ellipse(p.x, p.y + 2, 14, 5, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(im, Math.round(p.x * 2) / 2 - 128 * S, Math.round(p.y * 2) / 2 - 316 * S, 256 * S, 342 * S);
    g.restore();
    if (state.trace.length < 60000) {
      let zoom = null;
      try { zoom = g.getTransform().a; } catch (e) {}
      state.trace.push({ t: Math.round(performance.now() * 10) / 10, x: p.x, y: p.y, dir: campus?.dir || null, char: charId, face: a ? a.face : 'S', gait: a ? a.gait : 'idle', set: setKey, fb: a ? a.fallback : null, pose, phase: Math.round(phase * 10000) / 10000, moving: !!(a && a.moving), speed: campus?.speed || 0, zoom });
    }
    return true;
  };

  // ---- diagnostic panel + keys ----
  function renderPanel() {
    let el = document.getElementById('familyPanel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'familyPanel';
      el.style.cssText = 'position:fixed;left:10px;top:10px;z-index:99999;background:rgba(8,14,22,.88);color:#e8f2ff;font:12px/1.5 monospace;padding:10px 12px;border:1px solid #4a7dbb;border-radius:8px;max-width:360px;pointer-events:auto';
      document.body.appendChild(el);
    }
    const a = state.actor;
    const p = PROFILES[state.profile];
    const fam = isFamily();
    const c = fam ? CHARACTERS[currentId()] : null;
    el.innerHTML =
      '<b>FAMILY INTEGRATION 1</b> — experimental, isolated<br>' +
      'Profile: <b>' + p.name + (state.profile === 4 ? ' · mode: ' + state.sub.toUpperCase() : '') + '</b><br>' +
      (fam ? ('Character: <b>' + c.name + '</b> · Facing: <b>' + (a ? a.face : 'S') + '</b> · Set: ' + (a ? c.sets[a.setKey].label : '—') +
        (a && a.fallback ? '<br><span style="color:#ffb45e">FALLBACK: ' + a.fallback + '</span>' : '<br><span style="color:#8fe3a8">Art: authored set (no fallback)</span>') +
        '<br>Speed: ' + (a && a.moving ? 'moving' : 'still') + ' · gait: ' + (a ? a.gait : '—')) : 'Select a family profile (Rosa, Kaleb, Gigi, Saritah) to run the integration.') +
      (state.profile === 1 ? '<br><span style="color:#8fe3a8">AUTONOMOUS: the character patrols waypoints on their own — player input disconnected.</span>' : '') +
      '<br><span style="color:#9db8d6">Default on load: 3 · REFINED ARCADE. Keys 1–4 profile · B = Option B (in 4) · 0 = integration off · Shift = run (player profiles)<br>True 8-direction facing from the movement vector; all 8 directions authored for Rosa, Kaleb, Gigi, Saritah.</span>' +
      '<br><button data-rp="1">1 NPC</button> <button data-rp="2">2 Arcade</button> <button data-rp="3">3 Refined</button> <button data-rp="4">4 Hybrid</button> <button data-rp="b">B</button> <button data-rp="0">Off</button>';
    el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => setProfile(b.dataset.rp)));
  }
  function setProfile(k) {
    if (k === '0') { state.enabled = false; }
    else if (k === 'b') { if (state.profile === 4) state.sub = state.sub === 'hybrid' ? 'optionB' : 'hybrid'; state.enabled = true; }
    else { state.profile = parseInt(k, 10); state.enabled = true; if (state.profile === 1) PATROL.started = false; }
    renderPanel();
  }
  window.addEventListener('keydown', e => {
    if (e.key >= '1' && e.key <= '4') setProfile(e.key);
    else if (e.key === '0') setProfile('0');
    else if (e.key.toLowerCase() === 'b') setProfile('b');
  });
  const API = {
    state, setProfile,
    snapshot: () => state.actor ? { ...state.actor, char: state.charId } : null,
    transitions: () => state.transitions.slice(),
    trace: () => state.trace,
    patrol: () => ({ idx: PATROL.idx, dwell: PATROL.dwell, dir: PATROL.dir, moving: PATROL.moving, started: PATROL.started })
  };
  window.ROSA_PROOF_API = API; // harness compatibility with the proof scripts
  window.FAMILY_INTEGRATION_API = API;
  document.addEventListener('DOMContentLoaded', renderPanel);
  setInterval(renderPanel, 1000);
})();
