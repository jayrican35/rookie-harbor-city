/* HB3 (Dec 11, 2026) — Jay NPC approved-art painter.
   The station/caper Jay NPC ("PAPI", "GUIDE JAY", the lobby family actor)
   was drawn from the legacy family atlases at 66-72 world units. This
   painter draws him from Jay's APPROVED sheets — the same source files
   v117-jay.js uses for the playable Jay — at the 54 WU standard, with
   v117's own draw math (scale 54/292, anchor 128/316, smoothing off,
   half-unit position snap). It only paints; it never writes NPC state,
   posts, dialogue or interaction data. While the sheets decode it claims
   the slot (returns true) so the legacy art never flashes, exactly like
   v117's own decoding behaviour. */
(function () {
  'use strict';
  var S = 54 / 292;
  function load(src) { var im = new Image(); im.src = src; return im; }
  var walk = load('./assets/jay-option-c/walk-approved.png');
  var idle = load('./assets/jay-option-c/idle-highres.png');
  var FACING = { down: 0, 'down-right': 1, right: 2, 'up-right': 3, up: 4, 'up-left': 5, left: 6, 'down-left': 7 };
  function ready(im) { return !!(im && im.complete && im.naturalWidth); }
  window.__HB3_JAYNPC = function (g, x, y, dir, phase) {
    if (!g) return false;
    var facing = FACING[dir];
    if (facing === undefined) facing = 0; // 'down'
    var walking = Number.isFinite(phase);
    var im = walking ? walk : idle;
    if (!ready(im)) {
      if (ready(idle)) { im = idle; walking = false; }
      else return true; // claim the slot while decoding (v117 pattern)
    }
    var sx = Math.round(x * 2) / 2, sy = Math.round(y * 2) / 2;
    g.save();
    g.imageSmoothingEnabled = false;
    g.fillStyle = 'rgba(6,15,24,.28)';
    g.beginPath(); g.ellipse(x, y + 2, 14, 5, 0, 0, Math.PI * 2); g.fill();
    if (walking) {
      var frame = ((Math.floor(phase * 1.25) % 8) + 8) % 8;
      g.drawImage(im, frame * 256, facing * 342, 256, 342, sx - 128 * S, sy + 1 - 316 * S, 256 * S, 342 * S);
    } else {
      g.drawImage(im, facing * 256, 0, 256, 342, sx - 128 * S, sy + 1 - 316 * S, 256 * S, 342 * S);
    }
    g.restore();
    return true;
  };
})();
