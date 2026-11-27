/* =========================================================================
   First-run tutorial — a short interactive walkthrough: explains free
   tiles, then walks the player through one real match on the live board
   with anchored bubbles and pulsing tiles.  Skippable, runs once.
   ========================================================================= */
import { findHintPair } from "./board.js";
import { i18n } from "../core/i18n.js";
import { store } from "../core/storage.js";
import { GAME_CONFIG } from "../../config/game.config.js";

export class Tutorial {
  constructor(layerEl, engine, canvas) {
    this.layer = layerEl;
    this.engine = engine;
    this.canvas = canvas;
    this.active = false;
    this.step = -1;
    this.pair = null;
    this._onResize = () => { if (this.active) this._place(); };
    window.addEventListener("resize", this._onResize);
  }

  maybeStart() {
    if (store.data.tutorialDone) return false;
    this.start();
    return true;
  }

  start() {
    this.active = true;
    this.step = -1;
    this.layer.hidden = false;
    this.engine.onEvent = (e) => this._onGameEvent(e);
    this._next();
  }

  stop(done = false) {
    this.active = false;
    this.layer.hidden = true;
    this.layer.innerHTML = "";
    this.engine.renderer.setHint(null);
    if (done) store.set({ tutorialDone: true });
  }

  _next() {
    this.step += 1;
    if (this.step > 3) { this._finish(); return; }
    if (this.step === 1) {
      this.pair = findHintPair(this.engine.alive) || findHintPair(this.engine.tiles.filter((t) => t.state === "alive"));
      if (!this.pair) { this._finish(); return; }
      this.engine.renderer.setHint(this.pair);
    }
    this._render();
    if (this.step === 1 || this.step === 2) {
      this.audioCue = this.step === 1 ? "tutorial" : "select";
      if (this.step === 1) this.engine.audio.play("tutorial", { vol: 0.7 });
    }
  }

  _finish() {
    this.engine.audio.play("praise", { vol: 0.8 });
    this.stop(true);
  }

  _bubble(target, key, progress) {
    const wrap = document.createElement("div");
    wrap.className = "tut-bubble";
    wrap.innerHTML = `
      <div class="tut-bubble__spark" aria-hidden="true"></div>
      <p class="tut-bubble__text">${i18n.t(key)}</p>
      <div class="tut-bubble__row">
        <span class="tut-bubble__progress">${progress}</span>
        <button class="tut-bubble__skip" type="button">${i18n.t("tutorial.skip")}</button>
      </div>`;
    wrap.querySelector(".tut-bubble__skip").addEventListener("click", () => this.stop(true));
    this.layer.appendChild(wrap);
    this._el = wrap;
    this._target = target;
    this._place();
    requestAnimationFrame(() => wrap.classList.add("is-in"));
  }

  _place() {
    const el = this._el;
    if (!el) return;
    const r = this.canvas.getBoundingClientRect();
    let x = r.left + r.width / 2, y = r.top + r.height / 2, side = "center";
    if (this._target) {
      const p = this.engine.renderer.world(this._target);
      const s = this.engine.renderer.scale;
      x = r.left + p.x + (GAME_CONFIG.board ? 26 : 26) * s;
      y = r.top + p.y - 14;
      side = "tile";
    }
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.dataset.side = side;
    /* keep inside viewport */
    const rect = el.getBoundingClientRect();
    const cl = Math.max(8, Math.min(window.innerWidth - rect.width - 8, x - rect.width / 2));
    el.style.left = `${Math.round(cl)}px`;
    const ct = Math.max(8, Math.min(window.innerHeight - rect.height - 8, y - rect.height - 12));
    el.style.top = `${Math.round(ct)}px`;
  }

  _render() {
    this.layer.innerHTML = "";
    this._el = null;
    const progress = `${this.step + 1} / 4`;
    if (this.step === 0) this._bubble(null, "tutorial.move1", progress);
    if (this.step === 1) this._bubble(this.pair[0], "tutorial.move2", progress);
    if (this.step === 2) this._bubble(this.pair[1], "tutorial.move3", progress);
    if (this.step === 3) this._bubble(null, "tutorial.move4", progress);
  }

  _onGameEvent(e) {
    if (!this.active) return;
    if (this.step === 1 && e.type === "select" && e.tile === this.pair[0]) {
      this.engine.audio.play("praise", { vol: 0.55 });
      this._next();
    } else if (this.step === 2 && e.type === "select" && e.tile === this.pair[1]) {
      /* wait for the match event to confirm */
    } else if (this.step === 2 && e.type === "blocked") {
      /* ignore */
    }
  }

  /** Engine hook: called after a successful match. */
  notifyMatch() {
    if (!this.active) return;
    if (this.step === 2) this._next();
  }

  notifySelect() { /* reserved */ }
}
