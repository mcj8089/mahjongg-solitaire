/* =========================================================================
   Game engine — state machine, countdown timer, scoring, selection and
   matching.  The rules mirror the original exactly: free tiles only,
   identical faces pair (flowers / seasons pair by group), +4 per pair,
   quick-pair bonus, 10:00 countdown, win when the board is empty.
   ========================================================================= */
import { GAME_CONFIG } from "../../config/game.config.js";
import { dealBoard, freeTiles, isFree, matchKey, openMatchCount, findHintPair, shuffleFaces, getLevel } from "./board.js";
import { clamp } from "../core/utils.js";

export class Engine {
  constructor({ audio, analytics, hooks }) {
    this.audio = audio;
    this.analytics = analytics;
    this.hooks = hooks;                 // { onHud, onWin, onLose, onNoMatches, onSelect, onMatch, onShuffle }
    this.state = "idle";                // idle | dealing | playing | paused | won | lost
    this.level = null;
    this.renderer = null;               // injected
    this.selected = null;
    this.hintPair = null;
    this._hudDirty = true;
    this._lowWarned = false;
    this._lastMatchAt = -1e9;
    this.onEvent = () => {};            // tutorial listener hook
  }

  attachRenderer(r) { this.renderer = r; }

  /* ------------------------------------------------------------- round */
  newRound(levelId, { dealAnim = true } = {}) {
    this.level = getLevel(levelId);
    this.tiles = dealBoard(this.level);
    this.renderer.setBoard(this.tiles);
    this.remaining = this.tiles.length;
    this.pairsMade = 0;
    this.score = 0;
    this.hintsLeft = GAME_CONFIG.rules.hints;
    this.shufflesLeft = GAME_CONFIG.rules.shufflesFree;
    this.timeLeft = GAME_CONFIG.rules.timerSeconds;
    this.selected = null;
    this.hintPair = null;
    this._lowWarned = false;
    this._lastMatchAt = -1e9;
    this.state = "dealing";

    const now = performance.now();
    const ordered = this.tiles.slice().sort((a, b) => a.layer - b.layer || a.y - b.y || a.x - b.x);
    ordered.forEach((t, i) => {
      if (dealAnim) {
        t.fxAppear = { start: now + 260 + i * GAME_CONFIG.feel.dealStaggerMs, end: now + 260 + i * GAME_CONFIG.feel.dealStaggerMs + 340 };
      }
    });
    const dealMs = dealAnim ? 260 + ordered.length * GAME_CONFIG.feel.dealStaggerMs + 380 : 0;
    this._dealEnd = now + dealMs;
    this._refreshOpen();
    this._hud();
    this.analytics.trackStart({ level: this.level.id, tiles: this.tiles.length });
    return dealMs;
  }

  beginPlay() {
    if (this.state === "dealing") this.state = "playing";
  }

  pause() { if (this.state === "playing") { this.state = "paused"; this._hud(); } }
  resume() { if (this.state === "paused") { this.state = "playing"; this._hud(); } }

  get alive() { return this.tiles.filter((t) => t.state === "alive"); }

  /* -------------------------------------------------------------- frame */
  frame(now, dt) {
    if (this.state === "playing") {
      const prev = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const cur = Math.ceil(this.timeLeft);
      if (cur !== prev && cur <= 10 && cur > 0) this.audio.play("tick", { vol: 0.55 });
      if (cur <= 60 && !this._lowWarned) {
        this._lowWarned = true;
        this.audio.play("lowtime");
        this.hooks.onHud?.({ warn: true });
      }
      if (this.timeLeft <= 0) this._lose();
      if (this.state === "dealing" && now >= this._dealEnd) this.beginPlay();
    }
    if (this.state === "dealing" && now >= this._dealEnd) this.beginPlay();
    this.renderer.step(dt);
    this.renderer.render(now);
    if (this._hudDirty) { this._hudDirty = false; this.hooks.onHud?.(this.snapshot()); }
  }

  snapshot() {
    return {
      score: this.score,
      timeLeft: this.timeLeft,
      tiles: this.remaining,
      openMatches: this._openMatches,
      hints: this.hintsLeft,
      shuffles: this.shufflesLeft,
      pairsMade: this.pairsMade,
      state: this.state,
    };
  }

  _hud() { this._hudDirty = true; }

  _refreshOpen() {
    const alive = this.alive;
    const free = freeTiles(alive);
    this.renderer.openTiles = GAME_CONFIG.rules.highlightOpenPairs ? new Set(free) : new Set();
    this._openMatches = openMatchCount(alive);
  }

  /* -------------------------------------------------------------- input */
  tap(px, py) {
    if (this.state !== "playing") return null;
    const tile = this.renderer.tileAt(px, py);
    if (!tile) return null;
    this.hintPair = null;

    if (this.selected === tile) {                    // deselect
      this.selected = null;
      this.renderer.selected = null;
      this.audio.play("deselect", { vol: 0.5 });
      this._refreshOpen(); this._hud();
      this.onEvent({ type: "deselect", tile });
      return tile;
    }

    if (!isFree(tile, this.alive)) {                 // buried tile — shake
      tile.fxShake = performance.now();
      this.audio.play("wrong", { vol: 0.7 });
      this.onEvent({ type: "blocked", tile });
      return tile;
    }

    if (this.selected && matchKey(this.selected.face) === matchKey(tile.face)) {
      this._match(this.selected, tile);
      return tile;
    }

    /* select / reselect */
    this.selected = tile;
    this.renderer.selected = tile;
    this.audio.play("select", { vol: 0.8 });
    this._refreshOpen(); this._hud();
    this.onEvent({ type: "select", tile });
    return tile;
  }

  _match(a, b) {
    const now = performance.now();
    a.state = "removing"; b.state = "removing";
    a.fxRemove = now; b.fxRemove = now;
    this.renderer.spawnMatchFX(a);
    this.renderer.spawnMatchFX(b);
    this.selected = null;
    this.renderer.selected = null;
    this.remaining -= 2;
    this.pairsMade += 1;

    const quick = now - this._lastMatchAt <= GAME_CONFIG.rules.streakWindowMs;
    this._lastMatchAt = now;
    let gain = GAME_CONFIG.rules.matchScore;
    if (quick) gain += GAME_CONFIG.rules.streakBonus;
    this.score += gain;
    this.renderer.floatText(b, `+${gain}`, quick ? "#ffd76a" : "#f2e9c9");

    const flower = matchKey(a.face) !== a.face;
    this.audio.play(quick ? "matchBig" : "match", { vol: 0.95 });
    if (flower) this.audio.play("praise", { vol: 0.5 });

    this.hooks.onMatch?.({ a, b, gain, quick });
    this._refreshOpen();

    if (this.remaining === 0) { this._win(); }
    else {
      if (GAME_CONFIG.rules.autoOfferShuffle && this._openMatches === 0) {
        this.hooks.onNoMatches?.();
      }
      this._hud();
    }
    this.analytics.trackCustom?.("match", { pairs: this.pairsMade });
  }

  /* ------------------------------------------------------------- powers */
  useHint() {
    if (this.state !== "playing" || this.hintsLeft <= 0) return false;
    const pair = findHintPair(this.alive);
    if (!pair) return false;
    this.hintsLeft -= 1;
    this.hintPair = pair;
    this.renderer.setHint(pair);
    this.selected = null;
    this.renderer.selected = null;
    this.audio.play("hint");
    this._hud();
    return true;
  }

  extraHint() { this.hintsLeft += 1; this._hud(); }

  doShuffle() {
    if (this.state !== "playing") return false;
    const n = shuffleFaces(this.tiles, 400);
    this.selected = null;
    this.renderer.selected = null;
    this.audio.play("shuffle");
    this._refreshOpen();
    this.hooks.onShuffle?.(n);
    this._hud();
    return true;
  }

  /* ------------------------------------------------------------ results */
  _win() {
    if (this.state !== "playing" && this.state !== "dealing") return;
    this.state = "won";
    const bonus = Math.round(this.timeLeft * GAME_CONFIG.rules.clearBonusPerSecondLeft);
    this.score += bonus;
    this.audio.play("win");
    this.analytics.trackWin({ level: this.level.id, score: this.score, pairs: this.pairsMade });
    this._hud();
    this.hooks.onWin?.({
      score: this.score, pairs: this.pairsMade,
      timeUsed: GAME_CONFIG.rules.timerSeconds - this.timeLeft,
      timeBonus: bonus,
      hintsUsed: GAME_CONFIG.rules.hints - this.hintsLeft,
    });
  }

  _lose() {
    if (this.state !== "playing") return;
    this.state = "lost";
    this.audio.play("lose");
    this.analytics.trackFail({ level: this.level.id, score: this.score, pairs: this.pairsMade });
    this._hud();
    this.hooks.onLose?.({ score: this.score, pairs: this.pairsMade, tilesLeft: this.remaining });
  }
}
