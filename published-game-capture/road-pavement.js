/* Connected-city asphalt geometry. Existing lane centerlines and solids stay fixed. */
(() => {
  'use strict';

  const shoulder = 8;
  const curbClearance = 9;

  function widen(roads, obstacles, bounds, waterAt) {
    return roads.flatMap(road => {
      const axis = road.axis || (road.w <= road.h ? 'v' : 'h');
      const horizontal = axis === 'h';
      const along = horizontal ? 'x' : 'y', across = horizontal ? 'y' : 'x';
      const length = horizontal ? 'w' : 'h', width = horizontal ? 'h' : 'w';
      const start = road[along], end = start + road[length];
      const low = road[across], high = low + road[width];
      const limits = [bounds[across], bounds[across] + bounds[width]];
      const blocks = obstacles.filter(box => {
        const near = box[across], far = near + box[width];
        return box[along] < end && box[along] + box[length] > start &&
          ((near < low && far > low - shoulder - curbClearance) ||
           (far > high && near < high + shoulder + curbClearance));
      });
      const breaks = new Set([start, end]);
      for (const box of blocks) {
        // Leave room along the curb to rejoin the wider street past a solid.
        breaks.add(Math.max(start, box[along] - 16));
        breaks.add(Math.min(end, box[along] + box[length] + 16));
      }

      const pieces = [];
      const stations = [...breaks].sort((a, b) => a - b);
      for (let i = 0; i < stations.length - 1; i++) {
        const from = stations[i], to = stations[i + 1];
        let left = Math.min(shoulder, low - limits[0]);
        let right = Math.min(shoulder, limits[1] - high);
        for (const box of blocks) {
          if (box[along] - 16 >= to || box[along] + box[length] + 16 <= from) continue;
          const near = box[across], far = near + box[width];
          if (near < low) left = Math.min(left, low - far - curbClearance);
          if (far > high) right = Math.min(right, near - high - curbClearance);
        }
        for (let t = from; t <= to; t = Math.min(t + 16, to)) {
          const water = edge => horizontal ? waterAt(t, edge) : waterAt(edge, t);
          while (left > 0 && water(low - left)) left--;
          while (right > 0 && water(high + right)) right--;
          if (t === to) break;
        }
        const lo = low - Math.max(0, Math.floor(left)), hi = high + Math.max(0, Math.floor(right));
        const prev = pieces.at(-1);
        if (prev && prev[across] === lo && prev[width] === hi - lo) {
          prev[length] = to - prev[along];
        } else {
          pieces.push({...road, axis, oldLo:low, oldHi:high, oldFrom:start, oldTo:end, [along]:from, [length]:to-from,
            [across]:lo, [width]:hi-lo});
        }
      }
      return pieces;
    });
  }

  // Find the outside curb belonging to an originally authored edge at a given station.
  function edge(pieces, axis, original, along, side) {
    const horizontal = axis === 'h';
    const matches = pieces.filter(r => r.axis === axis && r[side < 0 ? 'oldLo' : 'oldHi'] === original &&
      (horizontal ? along >= r.x && along <= r.x+r.w : along >= r.y && along <= r.y+r.h));
    return matches.reduce((value, r) => side < 0 ? Math.min(value, horizontal ? r.y : r.x) :
      Math.max(value, horizontal ? r.y+r.h : r.x+r.w), original);
  }

  window.ROOKIE_ROAD_PAVEMENT = Object.freeze({widen, edge});
})();
