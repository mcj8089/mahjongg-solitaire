/* =========================================================================
   Tile art — 100% original, hand-painted procedural rendering.
   -------------------------------------------------------------------------
   Every one of the 42 faces is composed from layered gradients, organic
   bezier curves and engraved strokes — deliberately NOT flat geometric
   shapes.  Sprites are rendered once into offscreen canvases (2x) and
   reused.  The tile body is carved ivory with bevels, bone grain, side
   extrusion and a soft sheen.
   ========================================================================= */

export const TILE = { W: 52, H: 68, SIDE: 6, RADIUS: 8 };

const INK = "#31517d";
const RED = "#b03a30";
const RED_D = "#7e241d";
const GREEN = "#2f7c44";
const GREEN_D = "#1e5a2e";
const GOLD = "#c9a227";

function rng32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ body */
function paintBody(ctx, W, H, SIDE, R) {
  const fw = W, fh = H;
  /* extruded right + bottom sides */
  ctx.save();
  const sideGrad = ctx.createLinearGradient(0, 0, W, H);
  sideGrad.addColorStop(0, "#d8c69c");
  sideGrad.addColorStop(0.5, "#bfa878");
  sideGrad.addColorStop(1, "#8f7748");
  ctx.fillStyle = sideGrad;
  ctx.beginPath();
  ctx.moveTo(R, 0);
  ctx.lineTo(fw, 0); ctx.lineTo(fw, fh); ctx.lineTo(R + SIDE, fh + SIDE);
  ctx.lineTo(0, fh + SIDE); ctx.lineTo(0, R);
  ctx.closePath();
  ctx.fill();
  /* bottom shadow line */
  ctx.strokeStyle = "rgba(70,50,20,.55)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(SIDE * 0.4, fh + SIDE - 0.5); ctx.lineTo(fw - 1, fh + SIDE - 0.5); ctx.stroke();
  ctx.restore();

  /* face plate */
  ctx.save();
  ctx.shadowColor = "rgba(40,25,5,.45)"; ctx.shadowBlur = 5; ctx.shadowOffsetX = 1.5; ctx.shadowOffsetY = 1.5;
  const base = ctx.createLinearGradient(0, 0, fw * 0.35, fh);
  base.addColorStop(0, "#fbf5e3");
  base.addColorStop(0.45, "#f3ead0");
  base.addColorStop(1, "#e2d2ab");
  roundRect(ctx, 0.5, 0.5, fw - 1, fh - 1, R);
  ctx.fillStyle = base; ctx.fill();
  ctx.restore();

  /* bone grain + speckle */
  const rnd = rng32(0xDA1A);
  ctx.save();
  roundRect(ctx, 0.5, 0.5, fw - 1, fh - 1, R); ctx.clip();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = "#9c8354";
  for (let i = 0; i < 26; i++) {
    const x = rnd() * fw, y = rnd() * fh, r = 0.4 + rnd() * 1.1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.045; ctx.strokeStyle = "#8f7748"; ctx.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) {
    const y = (i + rnd()) * fh / 4;
    ctx.beginPath();
    ctx.moveTo(2, y);
    ctx.quadraticCurveTo(fw * 0.5, y + (rnd() - 0.5) * 5, fw - 2, y + (rnd() - 0.5) * 3);
    ctx.stroke();
  }
  ctx.restore();

  /* bevels */
  ctx.save();
  roundRect(ctx, 0.75, 0.75, fw - 1.5, fh - 1.5, R);
  ctx.strokeStyle = "rgba(255,252,238,.9)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1.6, fh - 2); ctx.lineTo(fw - 2, fh - 2);
  ctx.strokeStyle = "rgba(120,95,50,.4)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();

  /* engraved inner panel line */
  ctx.save();
  ctx.strokeStyle = "rgba(130,105,60,.5)"; ctx.lineWidth = 1;
  roundRect(ctx, 4.5, 4.5, fw - 9, fh - 9, R - 4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,250,235,.55)";
  roundRect(ctx, 5.5, 5.5, fw - 11, fh - 11, R - 4.5);
  ctx.stroke();
  ctx.restore();

  /* diagonal sheen */
  ctx.save();
  roundRect(ctx, 0.5, 0.5, fw - 1, fh - 1, R); ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, fw * 0.7, fh);
  sheen.addColorStop(0, "rgba(255,255,248,.34)");
  sheen.addColorStop(0.28, "rgba(255,255,248,.10)");
  sheen.addColorStop(0.55, "rgba(255,255,248,0)");
  sheen.addColorStop(1, "rgba(120,95,50,.10)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, fw, fh);
  ctx.restore();

  /* outer outline */
  ctx.strokeStyle = "rgba(96,74,38,.65)"; ctx.lineWidth = 1;
  roundRect(ctx, 0.5, 0.5, fw - 1, fh - 1, R);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ------------------------------------------------------------ glyph util */
function engravedChar(ctx, ch, x, y, size, color, dark, font) {
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `600 ${size}px ${font}`;
  ctx.fillStyle = "rgba(96,70,30,.45)";
  ctx.fillText(ch, x + size * 0.028, y + size * 0.055);
  ctx.fillStyle = dark;
  ctx.fillText(ch, x + size * 0.012, y + size * 0.022);
  ctx.fillStyle = color;
  ctx.fillText(ch, x, y);
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.fillText(ch, x - size * 0.012, y - size * 0.02);
}

const CJK = '"Noto Serif SC","Songti SC","STSong","SimSun",serif';
const NUM_CN = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const WIND_CN = { E: "東", S: "南", W: "西", N: "北" };

/* ----------------------------------------------------------------- dots */
function drawDot(ctx, x, y, r, colors) {
  const [outer, petal, inner] = colors;
  /* outer ring */
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, "#fffdf2"); g.addColorStop(0.75, outer); g.addColorStop(1, shade(outer, -30));
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.16); ctx.strokeStyle = shade(outer, -55); ctx.stroke();

  /* petal ring */
  const petals = r > 8 ? 12 : 8;
  const pr = r * 0.56;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = x + Math.cos(a) * r * 0.52, py = y + Math.sin(a) * r * 0.52;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 0.42, pr * 0.26, a, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? petal : inner;
    ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
  }

  /* core */
  ctx.beginPath(); ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  const cg = ctx.createRadialGradient(x - r * 0.1, y - r * 0.12, 0.5, x, y, r * 0.34);
  cg.addColorStop(0, "#fff8ea"); cg.addColorStop(1, inner);
  ctx.fillStyle = cg; ctx.fill();
  ctx.lineWidth = Math.max(0.8, r * 0.08); ctx.strokeStyle = shade(inner, -45); ctx.stroke();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

const DOT_BLUE = ["#3a6ea8", "#7fa8d0", "#274a78"];
const DOT_RED = ["#b04a3c", "#d98a76", "#8e2620"];
const DOT_GREEN = ["#3f8a52", "#83bd90", "#1f5c30"];

function drawDots(ctx, rank, cx, cy, fw, fh) {
  const P = (u, v) => [cx + u * (fw * 0.17), cy + v * (fh * 0.155)];
  const R = fw * 0.115;
  const sets = {
    1: () => drawDot(ctx, cx, cy, fw * 0.28, DOT_BLUE),
    2: () => { const [a, b] = [P(0, -1), P(0, 1)]; drawDot(ctx, a[0], a[1], R, DOT_RED); drawDot(ctx, b[0], b[1], R, DOT_GREEN); },
    3: () => [[-1, -1], [0, 0], [1, 1]].forEach(([u, v]) => { const [x, y] = P(u, v); drawDot(ctx, x, y, R, DOT_BLUE); }),
    4: () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], i) => { const [x, y] = P(u, v); drawDot(ctx, x, y, R, i % 2 ? DOT_RED : DOT_BLUE); }),
    5: () => [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]].forEach(([u, v]) => { const [x, y] = P(u, v); drawDot(ctx, x, y, R, (u === 0 && v === 0) ? DOT_RED : DOT_GREEN); }),
    6: () => { for (let r2 = -1; r2 <= 1; r2++) for (const u of [-1, 1]) { const [x, y] = P(u, r2 * 1.05); drawDot(ctx, x, y, R * 0.95, r2 < 0 ? DOT_GREEN : DOT_RED); } },
    7: () => {
      [[-1, -1], [0, 0], [1, 1]].forEach(([u, v]) => { const [x, y] = P(u, v); drawDot(ctx, x, y, R * 0.95, DOT_RED); });
      [[-1, 1], [1, -1], [0, -1], [0, 1]].forEach(([u, v]) => { const [x, y] = P(u, v); drawDot(ctx, x, y, R * 0.62, DOT_GREEN); });
    },
    8: () => { for (let r2 = -1.5; r2 <= 1.5; r2++) for (const u of [-1, 1]) { const [x, y] = P(u, r2 * 0.72); drawDot(ctx, x, y, R * 0.78, DOT_BLUE); } },
    9: () => { for (let r2 = -1; r2 <= 1; r2++) for (let u = -1; u <= 1; u++) { const [x, y] = P(u, r2); drawDot(ctx, x, y, R * 0.82, (r2 + u + 2) % 2 ? DOT_RED : DOT_BLUE); } },
  };
  (sets[rank] || sets[1])();
}

/* --------------------------------------------------------------- bamboo */
function drawStalk(ctx, x, y, h, w, base, dark) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, dark); g.addColorStop(0.35, "#fdf6e0"); g.addColorStop(0.55, base); g.addColorStop(1, dark);
  ctx.fillStyle = g;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, w * 0.32); ctx.fill();
  ctx.strokeStyle = dark; ctx.lineWidth = Math.max(0.7, w * 0.1);
  roundRect(ctx, x - w / 2, y - h / 2, w, h, w * 0.32); ctx.stroke();
  const segs = Math.max(2, Math.round(h / (w * 1.5)));
  for (let i = 1; i < segs; i++) {
    const ny = y - h / 2 + (h * i) / segs;
    ctx.beginPath(); ctx.moveTo(x - w / 2, ny); ctx.lineTo(x + w / 2, ny);
    ctx.strokeStyle = "rgba(40,60,30,.55)"; ctx.lineWidth = Math.max(0.6, w * 0.12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w / 2, ny + 1.1); ctx.lineTo(x + w / 2, ny + 1.1);
    ctx.strokeStyle = "rgba(255,255,240,.5)"; ctx.lineWidth = 0.5; ctx.stroke();
  }
}

function drawLeafPair(ctx, x, y, s, color) {
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dir * s * 0.9, y - s * 0.55, x + dir * s * 1.5, y - s * 0.1);
    ctx.quadraticCurveTo(x + dir * s * 0.85, y + s * 0.28, x, y);
    ctx.closePath();
    const g = ctx.createLinearGradient(x, y - s, x + dir * s, y);
    g.addColorStop(0, shade(color, 25)); g.addColorStop(1, shade(color, -35));
    ctx.fillStyle = g; ctx.fill();
  }
}

function drawBird(ctx, cx, cy, s) {
  /* original stylised songbird for the 1-bamboo face */
  ctx.save();
  ctx.translate(cx, cy);
  /* tail plumes */
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.08);
    ctx.quadraticCurveTo(-s * 0.75, s * 0.1 + i * s * 0.22, -s * 1.05, s * 0.02 + i * s * 0.34);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.18 + i * s * 0.26, -s * 0.12, s * 0.2);
    ctx.closePath();
    const g = ctx.createLinearGradient(-s, 0, 0, 0);
    g.addColorStop(0, "#274a78"); g.addColorStop(1, i === 0 ? "#3f8a52" : "#2f7c44");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(20,40,60,.5)"; ctx.lineWidth = 0.7; ctx.stroke();
  }
  /* body */
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.05);
  ctx.bezierCurveTo(s * 0.4, -s * 0.5, -s * 0.2, -s * 0.55, -s * 0.32, -s * 0.1);
  ctx.bezierCurveTo(-s * 0.42, s * 0.25, s * 0.05, s * 0.42, s * 0.3, s * 0.22);
  ctx.bezierCurveTo(s * 0.44, s * 0.12, s * 0.46, s * 0.04, s * 0.42, -s * 0.05);
  ctx.closePath();
  const bg = ctx.createRadialGradient(-s * 0.05, -s * 0.15, s * 0.05, 0, 0, s * 0.6);
  bg.addColorStop(0, "#f4c86a"); bg.addColorStop(0.55, "#d98a3c"); bg.addColorStop(1, "#a8502a");
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = "rgba(90,40,10,.6)"; ctx.lineWidth = 0.8; ctx.stroke();
  /* wing */
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 0.12);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.42, s * 0.26, -s * 0.1);
  ctx.quadraticCurveTo(s * 0.1, s * 0.05, -s * 0.1, -s * 0.12);
  ctx.closePath();
  ctx.fillStyle = "#8e3a2a"; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
  /* head */
  ctx.beginPath(); ctx.arc(s * 0.36, -s * 0.34, s * 0.17, 0, Math.PI * 2);
  const hg = ctx.createRadialGradient(s * 0.32, -s * 0.38, 0.5, s * 0.36, -s * 0.34, s * 0.18);
  hg.addColorStop(0, "#e8574a"); hg.addColorStop(1, "#8e2620");
  ctx.fillStyle = hg; ctx.fill();
  /* crest */
  for (const [dx, dy] of [[-0.02, -0.2], [0.06, -0.18], [-0.08, -0.16]]) {
    ctx.beginPath(); ctx.arc(s * (0.36 + dx), s * (-0.34 + dy), s * 0.035, 0, Math.PI * 2);
    ctx.fillStyle = "#2f7c44"; ctx.fill();
  }
  /* beak + eye */
  ctx.beginPath();
  ctx.moveTo(s * 0.51, -s * 0.36); ctx.lineTo(s * 0.66, -s * 0.31); ctx.lineTo(s * 0.51, -s * 0.27);
  ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.4, -s * 0.36, s * 0.032, 0, Math.PI * 2);
  ctx.fillStyle = "#20160c"; ctx.fill();
  /* perch */
  ctx.strokeStyle = "#6b4a22"; ctx.lineWidth = s * 0.07; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-s * 0.35, s * 0.32); ctx.quadraticCurveTo(0, s * 0.4, s * 0.38, s * 0.3); ctx.stroke();
  drawLeafPair(ctx, -s * 0.42, s * 0.34, s * 0.28, "#3f8a52");
  ctx.restore();
}

const BAM_GREEN = ["#3f8a52", "#1e5a2e"];
const BAM_RED = ["#b04a3c", "#7e241d"];
const BAM_BLUE = ["#3a6ea8", "#274a78"];

function drawBamboo(ctx, rank, cx, cy, fw, fh) {
  const P = (u, v) => [cx + u * (fw * 0.19), cy + v * (fh * 0.17)];
  if (rank === 1) { drawBird(ctx, cx, cy - fh * 0.02, fw * 0.34); return; }
  const S = (pos, col) => drawStalk(ctx, pos[0], pos[1], fh * 0.21, fw * 0.1, col[0], col[1]);
  const layouts = {
    2: () => { S(P(-0.55, -0.85), BAM_GREEN); S(P(0.55, 0.85), BAM_RED); },
    3: () => { S(P(0, -0.9), BAM_RED); S(P(-0.6, 0.85), BAM_GREEN); S(P(0.6, 0.85), BAM_GREEN); },
    4: () => [[-0.6, -0.9], [0.6, -0.9], [-0.6, 0.9], [0.6, 0.9]].forEach((p, i) => S(P(p[0], p[1]), i % 2 ? BAM_RED : BAM_GREEN)),
    5: () => [[-0.6, -0.9], [0.6, -0.9], [0, 0], [-0.6, 0.9], [0.6, 0.9]].forEach((p, i) => S(P(p[0], p[1]), i === 2 ? BAM_RED : BAM_GREEN)),
    6: () => { for (let r2 = -1; r2 <= 1; r2 += 2) for (const u of [-0.6, 0.6]) S(P(u, r2 * 0.9), r2 < 0 ? BAM_GREEN : BAM_RED); for (const u of [-0.6, 0.6]) S(P(u, 0), BAM_GREEN); },
    7: () => { S(P(0, -1.1), BAM_RED); for (let r2 = 0.15; r2 <= 1; r2 += 0.85) for (const u of [-0.62, 0, 0.62]) S(P(u, r2), BAM_GREEN); },
    8: () => { for (const u of [-0.55, 0.55]) S(P(u, -1.05), BAM_RED); for (let r2 = 0.1; r2 <= 1; r2 += 0.9) for (const u of [-0.62, 0, 0.62]) S(P(u, r2), BAM_GREEN); },
    9: () => { for (let r2 = -1; r2 <= 1; r2++) for (const u of [-0.62, 0, 0.62]) S(P(u, r2 * 0.95), r2 === 0 ? BAM_RED : BAM_GREEN); },
  };
  (layouts[rank] || layouts[2])();
  if (rank >= 3) drawLeafPair(ctx, cx - fw * 0.02, cy - fh * 0.36, fw * 0.1, "#3f8a52");
}

/* ---------------------------------------------------------------- winds */
const WIND_COLOR = { E: ["#274a78", "#16304f"], S: ["#2f7c44", "#1e5a2e"], W: ["#274a78", "#16304f"], N: ["#2f7c44", "#1e5a2e"] };

function drawWind(ctx, wind, cx, cy, fw) {
  const [c, d] = WIND_COLOR[wind];
  engravedChar(ctx, WIND_CN[wind], cx, cy - fw * 0.02, fw * 0.62, c, d, CJK);
  ctx.font = `700 ${fw * 0.17}px Georgia, serif`;
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = RED_D; ctx.fillText(wind, fw * 0.1, fh() * 0.09);
  function fh() { return TILE.H; }
}

/* -------------------------------------------------------------- dragons */
function drawDragon(ctx, kind, cx, cy, fw) {
  if (kind === "r") engravedChar(ctx, "中", cx, cy, fw * 0.6, RED, RED_D, CJK);
  else if (kind === "g") engravedChar(ctx, "發", cx, cy, fw * 0.58, GREEN, GREEN_D, CJK);
  else {
    /* white dragon: ornate blue frame on blank face */
    const x0 = fw * 0.14, y0 = fw * 0.13, x1 = fw - x0, y1 = TILE.H - y0;
    ctx.strokeStyle = "#274a78"; ctx.lineWidth = 2.2;
    roundRect(ctx, x0, y0, x1 - x0, y1 - y0, 3); ctx.stroke();
    ctx.strokeStyle = "#5b85b5"; ctx.lineWidth = 1;
    roundRect(ctx, x0 + 3.5, y0 + 3.5, x1 - x0 - 7, y1 - y0 - 7, 2); ctx.stroke();
    /* corner brackets */
    ctx.strokeStyle = "#274a78"; ctx.lineWidth = 1.6;
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const px = sx > 0 ? x0 : x1, py = sy > 0 ? y0 : y1;
      ctx.beginPath();
      ctx.moveTo(px + sx * 9, py + sy * 3); ctx.lineTo(px + sx * 3, py + sy * 3); ctx.lineTo(px + sx * 3, py + sy * 9);
      ctx.stroke();
    }
  }
}

/* ------------------------------------------------- flowers and seasons */
function petalFlower(ctx, x, y, r, petal, core, petals = 5, rot = -Math.PI / 2) {
  for (let i = 0; i < petals; i++) {
    const a = rot + (i / petals) * Math.PI * 2;
    const px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 0.42, r * 0.26, a, 0, Math.PI * 2);
    ctx.fillStyle = petal; ctx.fill();
    ctx.strokeStyle = shade(petal, -40); ctx.lineWidth = 0.6; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = core; ctx.fill();
}

function branch(ctx, pts, w, color) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i += 2) {
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.stroke();
}

function drawPanelTint(ctx, fw, fh, top, bottom) {
  ctx.save();
  roundRect(ctx, 5.5, 5.5, fw - 11, fh - 11, TILE.RADIUS - 4.5); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, fh);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, fw, fh);
  ctx.restore();
}

const FLOWER_ART = {
  f1(ctx, cx, cy, fw) { /* plum */
    branch(ctx, [[cx - fw * 0.26, cy + fw * 0.5], [cx - fw * 0.05, cy + fw * 0.1], [cx + fw * 0.12, cy - fw * 0.12], [cx + fw * 0.3, cy - fw * 0.42]], 2.4, "#6b4a22");
    branch(ctx, [[cx - fw * 0.12, cy + fw * 0.16], [cx - fw * 0.2, cy - fw * 0.05], [cx - fw * 0.34, cy - fw * 0.2]], 1.6, "#6b4a22");
    petalFlower(ctx, cx + fw * 0.3, cy - fw * 0.42, fw * 0.16, "#e88b9a", RED_D);
    petalFlower(ctx, cx - fw * 0.12, cy + fw * 0.02, fw * 0.13, "#f2aab4", RED_D);
    petalFlower(ctx, cx - fw * 0.32, cy - fw * 0.24, fw * 0.11, "#e88b9a", RED_D);
    petalFlower(ctx, cx + fw * 0.02, cy + fw * 0.4, fw * 0.1, "#f2aab4", RED_D);
  },
  f2(ctx, cx, cy, fw) { /* orchid */
    for (const [dx, bend] of [[-0.16, 1], [0.02, 1.25], [0.2, 0.9]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * fw, cy + fw * 0.5);
      ctx.quadraticCurveTo(cx + (dx + bend * 0.16) * fw, cy + fw * 0.05, cx + (dx + bend * 0.34) * fw, cy - fw * 0.38);
      ctx.strokeStyle = GREEN; ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.stroke();
    }
    petalFlower(ctx, cx + fw * 0.16, cy - fw * 0.34, fw * 0.13, "#c9b3e2", "#6a4a8a", 6);
    petalFlower(ctx, cx - fw * 0.02, cy - fw * 0.12, fw * 0.11, "#e6dcf4", "#6a4a8a", 6);
    petalFlower(ctx, cx + fw * 0.3, cy - fw * 0.08, fw * 0.1, "#c9b3e2", "#6a4a8a", 6);
  },
  f3(ctx, cx, cy, fw) { /* bamboo grove */
    drawStalk(ctx, cx - fw * 0.14, cy, fw * 0.72, fw * 0.1, "#7db87f", "#3a7a44");
    drawStalk(ctx, cx + fw * 0.18, cy + fw * 0.08, fw * 0.6, fw * 0.09, "#a3cba0", "#3a7a44");
    drawLeafPair(ctx, cx - fw * 0.14, cy - fw * 0.4, fw * 0.16, "#3f8a52");
    drawLeafPair(ctx, cx + fw * 0.2, cy - fw * 0.26, fw * 0.13, "#5aa060");
  },
  f4(ctx, cx, cy, fw) { /* chrysanthemum */
    for (let ring = 0; ring < 3; ring++) {
      const n = 8 + ring * 4, r = fw * (0.14 + ring * 0.075);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, fw * 0.055, fw * 0.02, a, 0, Math.PI * 2);
        ctx.fillStyle = ring % 2 ? "#e9b83c" : "#f6d060"; ctx.fill();
      }
    }
    ctx.beginPath(); ctx.arc(cx, cy, fw * 0.05, 0, Math.PI * 2); ctx.fillStyle = "#9a6b1e"; ctx.fill();
    drawLeafPair(ctx, cx - fw * 0.02, cy + fw * 0.34, fw * 0.16, "#3f8a52");
  },
};

const SEASON_ART = {
  s1(ctx, cx, cy, fw) { /* spring blossom + rising sun */
    ctx.beginPath(); ctx.arc(cx + fw * 0.14, cy - fw * 0.3, fw * 0.13, 0, Math.PI * 2);
    const sg = ctx.createRadialGradient(cx + fw * 0.1, cy - fw * 0.34, 1, cx + fw * 0.14, cy - fw * 0.3, fw * 0.13);
    sg.addColorStop(0, "#ffe9a8"); sg.addColorStop(1, "#f2b03c");
    ctx.fillStyle = sg; ctx.fill();
    branch(ctx, [[cx - fw * 0.3, cy + fw * 0.44], [cx - fw * 0.08, cy + fw * 0.14], [cx + fw * 0.1, cy - fw * 0.02], [cx + fw * 0.26, cy - fw * 0.16]], 2.2, "#6b4a22");
    petalFlower(ctx, cx - fw * 0.06, cy + fw * 0.1, fw * 0.13, "#f4b8c2", RED_D);
    petalFlower(ctx, cx + fw * 0.2, cy - fw * 0.1, fw * 0.11, "#f4b8c2", RED_D);
    petalFlower(ctx, cx - fw * 0.24, cy + fw * 0.3, fw * 0.09, "#fce3e8", RED_D);
  },
  s2(ctx, cx, cy, fw) { /* summer lotus */
    ctx.beginPath(); ctx.ellipse(cx, cy + fw * 0.26, fw * 0.3, fw * 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#4c9a5c"; ctx.fill();
    ctx.strokeStyle = "#2c6b3a"; ctx.lineWidth = 0.8; ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.5;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * fw * 0.14, cy - fw * 0.08 + Math.sin(a) * fw * 0.12, fw * 0.1, fw * 0.16, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? "#f2a8bc" : "#f6c6d4"; ctx.fill();
      ctx.strokeStyle = "#c46a84"; ctx.lineWidth = 0.6; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy - fw * 0.1, fw * 0.05, 0, Math.PI * 2); ctx.fillStyle = "#f2d060"; ctx.fill();
  },
  s3(ctx, cx, cy, fw) { /* autumn maple */
    for (const [dx, dy, s, rot] of [[-0.16, -0.1, 0.2, 0.4], [0.14, 0.12, 0.24, -0.5], [0.02, -0.3, 0.14, 1.2]]) {
      const x = cx + dx * fw, y = cy + dy * fw, r = s * fw;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5 - r * 0.3, Math.cos(a) * r, Math.sin(a) * r);
        ctx.quadraticCurveTo(Math.cos(a) * r * 0.5 + r * 0.12, Math.sin(a) * r * 0.5, 0, 0);
        ctx.fillStyle = i % 2 ? "#d97b3c" : "#c05a2a"; ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(0, r * 0.1); ctx.lineTo(0, r * 0.55);
      ctx.strokeStyle = "#8a4a1e"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    }
  },
  s4(ctx, cx, cy, fw) { /* winter pine with snow */
    branch(ctx, [[cx - fw * 0.3, cy + fw * 0.3], [cx - fw * 0.05, cy + fw * 0.12], [cx + fw * 0.2, cy - fw * 0.1], [cx + fw * 0.32, cy - fw * 0.34]], 2.4, "#5a4022");
    for (const [dx, dy] of [[-0.12, 0.06], [0.06, -0.1], [0.22, -0.28]]) {
      const x = cx + dx * fw, y = cy + dy * fw;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + i * fw * 0.09 - fw * 0.02, y - fw * 0.14 - Math.abs(i) * -fw * 0.02);
        ctx.lineTo(x + i * fw * 0.09 + fw * 0.02, y - fw * 0.14 - Math.abs(i) * -fw * 0.02);
        ctx.closePath();
        ctx.fillStyle = "#2c6b3a"; ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(x, y - fw * 0.15, fw * 0.14, fw * 0.035, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fill();
    }
    ctx.fillStyle = "rgba(220,235,250,.5)";
    for (const [dx, dy, r] of [[-0.2, -0.3, 0.03], [0.18, -0.36, 0.024], [-0.05, 0.34, 0.032], [0.26, 0.3, 0.02]]) {
      ctx.beginPath(); ctx.arc(cx + dx * fw, cy + dy * fw, r * fw, 0, Math.PI * 2); ctx.fill();
    }
  },
};

function drawFlowerLike(ctx, face, cx, cy, fw) {
  const suit = face.suit, rank = face.rank;
  const isFlower = suit === "flowers";
  drawPanelTint(ctx, fw, TILE.H, isFlower ? "#eef5e0" : "#f2ede2", isFlower ? "#d8e8c8" : "#e4dcc8");
  (isFlower ? FLOWER_ART : SEASON_ART)[face.id](ctx, cx, cy - TILE.H * 0.03, fw);
  /* corner numeral */
  ctx.font = `700 ${fw * 0.2}px Georgia, serif`;
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = isFlower ? "#274a78" : RED_D;
  ctx.fillText(String(rank), fw * 0.1, TILE.H * 0.09);
}

/* ------------------------------------------------------------ face hub */
function paintFace(ctx, faceId, fw, fh) {
  const f = TILE_FACES.find((x) => x.id === faceId) || TILE_FACES[0];
  const cx = fw / 2, cy = fh / 2;
  ctx.save();
  roundRect(ctx, 2, 2, fw - 4, fh - 4, TILE.RADIUS - 2); ctx.clip();
  switch (f.suit) {
    case "dots": drawDots(ctx, f.rank, cx, cy, fw, fh); break;
    case "bamboo": drawBamboo(ctx, f.rank, cx, cy, fw, fh); break;
    case "chars":
      engravedChar(ctx, NUM_CN[f.rank], cx, cy - fh * 0.19, fw * 0.34, "#22406b", "#152a48", CJK);
      engravedChar(ctx, "萬", cx, cy + fh * 0.16, fw * 0.44, RED, RED_D, CJK);
      break;
    case "winds": drawWind(ctx, f.rank, cx, cy, fw); break;
    case "dragons": drawDragon(ctx, f.rank, cx, cy, fw); break;
    case "flowers": case "seasons": drawFlowerLike(ctx, f, cx, cy, fw); break;
  }
  ctx.restore();
}

import { TILE_FACES } from "../game/board.js";

/* ------------------------------------------------------------ sprite hub */
const CACHE = new Map();

export function getTileSprite(faceId, scale = 2) {
  const key = `${faceId}@${scale}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const W = TILE.W, H = TILE.H, SIDE = TILE.SIDE;
  const cv = document.createElement("canvas");
  cv.width = (W + SIDE) * scale;
  cv.height = (H + SIDE) * scale;
  const ctx = cv.getContext("2d");
  ctx.scale(scale, scale);
  paintBody(ctx, W, H, SIDE, TILE.RADIUS);
  paintFace(ctx, faceId, W, H);
  CACHE.set(key, cv);
  return cv;
}

/** Render a preview strip of all faces (QA / promo art). */
export function renderSheet(faceIds, scale = 2, cols = 9) {
  const rows = Math.ceil(faceIds.length / cols);
  const cv = document.createElement("canvas");
  const cw = (TILE.W + TILE.SIDE) * scale, chh = (TILE.H + TILE.SIDE) * scale;
  cv.width = cols * cw + 8; cv.height = rows * chh + 8;
  const ctx = cv.getContext("2d");
  faceIds.forEach((id, i) => {
    const spr = getTileSprite(id, scale);
    ctx.drawImage(spr, 4 + (i % cols) * cw, 4 + Math.floor(i / cols) * chh);
  });
  return cv;
}
