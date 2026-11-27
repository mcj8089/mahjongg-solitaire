/* =========================================================================
   Board renderer — paints the dealt board on a transparent canvas above
   the felt-table art: 3D ivory tiles sorted for correct occlusion, soft
   open-pair highlights, selection glow, hint pulse, match fly-out
   animation, petal/spark particles and floating score text.
   ========================================================================= */
import { GAME_CONFIG } from "../../config/game.config.js";
import { TILE, getTileSprite } from "../art/tiles.js";
import { easeOutCubic, easeOutBack, clamp } from "../core/utils.js";

const PITCH_X = TILE.W + 2;      // screen distance between neighbouring tiles
const PITCH_Y = TILE.H + 2;

export class BoardRenderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.tiles = [];
    this.particles = [];
    this.floaters = [];
    this.scale = 1;
    this.ox = 0; this.oy = 0;
    this.unitX = PITCH_X / 2;
    this.unitY = PITCH_Y / 2;
    this.dpr = 1;
    this.cw = 0; this.ch = 0;
    this.selected = null;
    this.openTiles = new Set();
    this.hintPair = null;
    this.hintT0 = 0;
  }

  setBoard(tiles) {
    this.tiles = tiles;
    this.selected = null;
    this.openTiles = new Set();
    this.hintPair = null;
    this.particles.length = 0;
    this.floaters.length = 0;
    this.resize();
  }

  lift(layer) {
    const c = GAME_CONFIG.board;
    return layer <= 0 ? 0 : c.tileDepth + c.layerStep * (layer - 1);
  }

  resize() {
    const rect = this.cv.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cw = Math.max(320, rect.width);
    this.ch = Math.max(240, rect.height);
    this.cv.width = Math.round(this.cw * this.dpr);
    this.cv.height = Math.round(this.ch * this.dpr);
    this._fit();
  }

  _fit() {
    if (!this.tiles.length) return;
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, maxLayer = 0;
    for (const t of this.tiles) {
      minX = Math.min(minX, t.x); minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + 2); maxY = Math.max(maxY, t.y + 2);
      maxLayer = Math.max(maxLayer, t.layer);
    }
    const c = GAME_CONFIG.board;
    const boardW = (maxX - minX) * this.unitX;
    const boardH = (maxY - minY) * this.unitY + this.lift(maxLayer);
    const pad = c.padding;
    this.scale = Math.min((this.cw - pad * 2) / boardW, (this.ch - pad * 2) / boardH, 1.3);
    this.ox = (this.cw - boardW * this.scale) / 2 - minX * this.unitX * this.scale;
    this.oy = (this.ch - boardH * this.scale) / 2 - minY * this.unitY * this.scale + this.lift(maxLayer) * this.scale * 0.4;
  }

  world(t) {
    const liftExtra = t === this.selected ? GAME_CONFIG.feel.selectLift : 0;
    return {
      x: this.ox + t.x * this.unitX * this.scale,
      y: this.oy + t.y * this.unitY * this.scale - this.lift(t.layer) * this.scale - liftExtra,
    };
  }

  _paintOrder() {
    return this.tiles.slice().sort((a, b) =>
      a.layer - b.layer || a.y - b.y || a.x - b.x ||
      (a.state === "removed" ? 1 : 0) - (b.state === "removed" ? 1 : 0));
  }

  /** Top-most tile under canvas-space point, or null. */
  tileAt(px, py) {
    const order = this._paintOrder();
    for (let i = order.length - 1; i >= 0; i--) {
      const t = order[i];
      if (t.state !== "alive") continue;
      const p = this.world(t);
      const w = TILE.W * this.scale, h = TILE.H * this.scale;
      if (px >= p.x && px <= p.x + w && py >= p.y - this.lift(t.layer) * 0 && py <= p.y + h) return t;
    }
    return null;
  }

  /* ------------------------------------------------------------ effects */
  spawnMatchFX(t) {
    const p = this.world(t);
    const cx = p.x + (TILE.W / 2) * this.scale, cy = p.y + (TILE.H / 2) * this.scale;
    const colors = ["#e8c96a", "#f2e2b0", "#7fc79a", "#e88b9a", "#fff6dd"];
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 150;
      this.particles.push({
        x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.7 + Math.random() * 0.5, age: 0,
        size: 2.5 + Math.random() * 3.5, rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6,
        color: colors[(Math.random() * colors.length) | 0],
      });
    }
  }

  floatText(t, text, color = "#ffe9a8") {
    const p = this.world(t);
    this.floaters.push({
      x: p.x + (TILE.W / 2) * this.scale, y: p.y, text, color, age: 0, life: 1.1,
    });
  }

  /* -------------------------------------------------------------- frame */
  render(now) {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.cw, this.ch);
    if (!this.tiles.length) return;

    /* drop shadow pool under the whole stack */
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.filter = "blur(6px)";
    ctx.fillStyle = "rgba(6, 28, 18, 0.8)";
    for (const t of this.tiles) {
      if (t.state !== "alive" && t.state !== "removing") continue;
      const p = this.world(t);
      ctx.beginPath();
      ctx.ellipse(p.x + TILE.W * 0.55 * this.scale, p.y + TILE.H * 0.9 * this.scale,
        TILE.W * 0.52 * this.scale, TILE.H * 0.16 * this.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    for (const t of this._paintOrder()) {
      if (t.state === "removed") continue;
      this._drawTile(ctx, t, now);
    }

    this._drawParticles(ctx, now);
    this._drawFloaters(ctx, now);
  }

  _drawTile(ctx, t, now) {
    const p = this.world(t);
    const w = TILE.W * this.scale, h = TILE.H * this.scale;
    const spr = getTileSprite(t.face, 2);

    ctx.save();

    /* appear (deal) animation */
    let alpha = 1, dy = 0;
    if (t.fxAppear && now < t.fxAppear.end) {
      const k = clamp((now - t.fxAppear.start) / (t.fxAppear.end - t.fxAppear.start), 0, 1);
      alpha = k;
      dy = (1 - easeOutCubic(k)) * -46;
    }

    /* removing animation — rise, grow, fade */
    let sc = 1;
    if (t.state === "removing") {
      const k = clamp((now - t.fxRemove) / GAME_CONFIG.feel.matchFlyMs, 0, 1);
      alpha = 1 - k;
      sc = 1 + easeOutBack(k) * 0.18;
      dy = -easeOutCubic(k) * 34;
      if (k >= 1) { t.state = "removed"; ctx.restore(); return; }
    }

    /* wrong-tap shake */
    if (t.fxShake && now - t.fxShake < GAME_CONFIG.feel.wrongShakeMs) {
      const k = (now - t.fxShake) / GAME_CONFIG.feel.wrongShakeMs;
      dy += Math.sin(k * Math.PI * 6) * 4 * (1 - k);
    }

    ctx.globalAlpha = alpha;
    ctx.translate(p.x + w / 2, p.y + dy + h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-w / 2, -h / 2);

    /* selection aura */
    if (t === this.selected) {
      const pulse = 0.5 + 0.5 * Math.sin(now / GAME_CONFIG.feel.selectPulseMs * Math.PI * 2);
      ctx.save();
      ctx.shadowColor = "rgba(255, 214, 110, 0.95)";
      ctx.shadowBlur = 16 + pulse * 10;
      ctx.drawImage(spr, 0, 0, w, h);
      ctx.restore();
      ctx.strokeStyle = `rgba(255,224,130,${0.75 + pulse * 0.25})`;
      ctx.lineWidth = 2;
      roundRectPath(ctx, -2, -2, w + 4, h + 4, 9);
      ctx.stroke();
    } else {
      ctx.drawImage(spr, 0, 0, w, h);
    }

    /* open-pair highlight (assist setting) */
    if (this.openTiles.has(t) && t.state === "alive") {
      const a = 0.28 + 0.18 * Math.sin(now / 460);
      ctx.strokeStyle = `rgba(126, 231, 165, ${a})`;
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 8);
      ctx.stroke();
    }

    /* hint pulse */
    if (this.hintPair && (t === this.hintPair[0] || t === this.hintPair[1])) {
      const k = ((now - this.hintT0) / 600) % 1;
      ctx.strokeStyle = `rgba(255, 216, 102, ${0.95 - k * 0.6})`;
      ctx.lineWidth = 3.2;
      roundRectPath(ctx, -3 - k * 3, -3 - k * 3, w + 6 + k * 6, h + 6 + k * 6, 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const k = p.age / p.life;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * (1 - k * 0.4), p.size * 0.55 * (1 - k * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloaters(ctx) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(17 * Math.max(0.8, this.scale))}px Georgia, serif`;
    for (const f of this.floaters) {
      const k = f.age / f.life;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = "rgba(20,40,25,.8)";
      ctx.fillText(f.text, f.x + 1, f.y - 26 * this.scale - k * 44 + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - 26 * this.scale - k * 44);
    }
    ctx.restore();
  }

  /** Advance particles/floaters; called with seconds delta. */
  step(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) f.age += dt;
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }

  setHint(pair) {
    this.hintPair = pair;
    this.hintT0 = performance.now();
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
