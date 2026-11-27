/* Board model — geometry, freedom rules, guaranteed-solvable dealing,
   hint search and shuffling.  Rules mirror the classic original 1:1:
   a tile is FREE when no tile sits on top of it and at least one of its
   left / right sides is open.  Identical faces pair up; any flower pairs
   with any other flower, any season with any season. */
import { LEVELS } from "../../config/levels.js";
import { shuffleArr } from "../core/utils.js";

export const TILE_FACES = buildFaceCatalogue();

function buildFaceCatalogue() {
  const faces = [];
  for (let n = 1; n <= 9; n++) faces.push({ id: `d${n}`, suit: "dots", rank: n });
  for (let n = 1; n <= 9; n++) faces.push({ id: `b${n}`, suit: "bamboo", rank: n });
  for (let n = 1; n <= 9; n++) faces.push({ id: `c${n}`, suit: "chars", rank: n });
  for (const w of ["E", "S", "W", "N"]) faces.push({ id: `w${w}`, suit: "winds", rank: w });
  for (const d of ["r", "g", "w"]) faces.push({ id: `d${d}`, suit: "dragons", rank: d });
  for (let n = 1; n <= 4; n++) faces.push({ id: `f${n}`, suit: "flowers", rank: n });
  for (let n = 1; n <= 4; n++) faces.push({ id: `s${n}`, suit: "seasons", rank: n });
  return faces;
}

export function matchKey(faceId) {
  const f = TILE_FACES.find((x) => x.id === faceId);
  if (!f) return faceId;
  return f.suit === "flowers" ? "flower" : f.suit === "seasons" ? "season" : f.id;
}

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

/* ---------------- geometry helpers ---------------- */

function overlaps(a, b) { return Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2; }

function makeIndex(tiles) {
  return tiles.map((t, i) => ({ t, i }));
}

/**
 * Freedom test against a set of living tiles.
 * `pool` must contain every tile considered alive (including `tile` itself).
 */
export function isFree(tile, pool) {
  for (const other of pool) {
    if (other === tile) continue;
    if (other.layer > tile.layer && overlaps(tile, other)) return false;   // covered
  }
  let openLeft = true, openRight = true;
  for (const other of pool) {
    if (other === tile || other.layer !== tile.layer) continue;
    if (Math.abs(tile.y - other.y) >= 2) continue;
    if (other.x < tile.x && tile.x - other.x < 2) openLeft = false;
    if (other.x > tile.x && other.x - tile.x < 2) openRight = false;
  }
  return openLeft || openRight;
}

export function freeTiles(tiles) {
  return tiles.filter((t) => isFree(t, tiles));
}

/** Number of pairable open matches (HUD counter). */
export function openMatchCount(tiles) {
  const groups = new Map();
  for (const t of freeTiles(tiles)) {
    const k = matchKey(t.face);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }
  let n = 0;
  for (const list of groups.values()) n += Math.floor(list.length / 2);
  return n;
}

/** Find one pair of free matching tiles, or null. */
export function findHintPair(tiles) {
  const free = freeTiles(tiles);
  for (let i = 0; i < free.length; i++) {
    for (let j = i + 1; j < free.length; j++) {
      if (matchKey(free[i].face) === matchKey(free[j].face)) return [free[i], free[j]];
    }
  }
  return null;
}

/* ---------------- dealing ---------------- */

function pairPool(rng) {
  const pairs = [];
  for (const f of TILE_FACES) {
    if (f.suit === "flowers" || f.suit === "seasons") continue;
    pairs.push([f.id, f.id], [f.id, f.id]);           // four copies = two pairs
  }
  const flowers = shuffleArr(["f1", "f2", "f3", "f4"], rng);
  pairs.push([flowers[0], flowers[1]], [flowers[2], flowers[3]]);
  const seasons = shuffleArr(["s1", "s2", "s3", "s4"], rng);
  pairs.push([seasons[0], seasons[1]], [seasons[2], seasons[3]]);
  return shuffleArr(pairs, rng);
}

/**
 * Deal faces so the board is guaranteed solvable: simulate the removal of
 * pairs from the full board in legal order, then that removal order IS a
 * valid solution for the dealt board.
 */
export function dealBoard(layout, rng = Math.random) {
  const positions = layout.positions.map((p) => ({ x: p[0], y: p[1], layer: p[2] }));
  const total = positions.length;

  for (let attempt = 0; attempt < 80; attempt++) {
    const pairs = pairPool(rng);
    const alive = new Set(positions);
    const faceOf = new Map();
    let failed = false;

    while (alive.size > 0) {
      const free = [];
      for (const p of positions) {
        if (!alive.has(p)) continue;
        const pool = positions.filter((q) => alive.has(q));
        if (isFree(p, pool)) free.push(p);
      }
      if (free.length < 2) { failed = true; break; }
      const a = free[Math.floor(rng() * free.length)];
      let b = null;
      while (!b) {
        const c = free[Math.floor(rng() * free.length)];
        if (c !== a) b = c;
      }
      const pair = pairs.pop();
      if (!pair) { failed = true; break; }
      faceOf.set(a, pair[0]);
      faceOf.set(b, pair[1]);
      alive.delete(a); alive.delete(b);
    }
    if (!failed && pairs.length === 0) {
      return positions.map((p, i) => ({
        id: i, x: p.x, y: p.y, layer: p.layer,
        face: faceOf.get(p), state: "alive",
      }));
    }
  }

  /* Practically unreachable fallback: index-paired deal. */
  const faces = [];
  for (const f of TILE_FACES) {
    if (f.suit === "flowers" || f.suit === "seasons") continue;
    faces.push(f.id, f.id, f.id, f.id);
  }
  faces.push("f1", "f2", "f3", "f4", "s1", "s2", "s3", "s4");
  const pool = shuffleArr(faces.slice(0, total), rng);
  return positions.map((p, i) => ({ id: i, x: p.x, y: p.y, layer: p.layer, face: pool[i], state: "alive" }));
}

/* ---------------- shuffle ---------------- */

/**
 * Re-deal the faces of the remaining tiles until at least one open match
 * exists (up to `tries` attempts).  Mutates `tiles` faces in place.
 */
export function shuffleFaces(tiles, tries = 400, rng = Math.random) {
  const alive = tiles.filter((t) => t.state === "alive");
  if (alive.length < 2) return 0;
  const faces = alive.map((t) => t.face);
  let best = -1;
  let bestAssign = null;
  for (let i = 0; i < tries; i++) {
    const mix = shuffleArr(faces.slice(), rng);
    alive.forEach((t, j) => { t.face = mix[j]; });
    const n = openMatchCount(alive);
    if (n > best) { best = n; bestAssign = alive.map((t) => t.face); }
    if (n >= 2) return n;
  }
  if (bestAssign) alive.forEach((t, j) => { t.face = bestAssign[j]; });
  return Math.max(0, best);
}

export { makeIndex };
