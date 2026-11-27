/* =========================================================================
   UI controller — screens, HUD, menu, board picker, modals, toasts and
   input wiring.  All text flows through i18n; a single language renders.
   ========================================================================= */
import { GAME_CONFIG } from "../../config/game.config.js";
import { LEVELS } from "../../config/levels.js";
import { getLevel } from "../game/board.js";
import { i18n } from "../core/i18n.js";
import { store } from "../core/storage.js";
import { audio } from "../core/audio.js";
import { ads } from "../core/ads.js";
import { analytics } from "../core/analytics.js";
import { fmtTime } from "../core/utils.js";
import { getTileSprite, TILE } from "../art/tiles.js";
import { ShareSystem, platformIcon } from "./share.js";
import { Tutorial } from "../game/tutorial.js";
import { findHintPair } from "../game/board.js";

export class UI {
  constructor({ engine, renderer, canvas }) {
    this.engine = engine;
    this.renderer = renderer;
    this.canvas = canvas;
    this.share = new ShareSystem(this);
    this.$ = (id) => document.getElementById(id);
  }

  /* ------------------------------------------------------------ boot */
  bind() {
    const $ = this.$.bind(this);
    this.screens = { splash: $("screen-splash"), menu: $("screen-menu"), boards: $("screen-boards"), game: $("screen-game") };

    /* splash */
    $("btn-enter").addEventListener("click", () => { audio.unlock(); audio.setStarted(true); this.show("menu"); audio.play("click"); });

    /* menu */
    $("btn-play").addEventListener("click", () => this.startGame(store.data.layout || GAME_CONFIG.board.defaultLayout));
    $("btn-boards").addEventListener("click", () => { this.buildBoards(); this.show("boards"); audio.play("click"); });
    $("btn-howto").addEventListener("click", () => { this.openModal("howto"); audio.play("click"); });
    $("btn-share-menu").addEventListener("click", () => this.share.open("menu"));
    $("btn-music").addEventListener("click", () => this.toggleMusic());
    $("btn-sfx").addEventListener("click", () => this.toggleSfx());
    $("btn-settings").addEventListener("click", () => this.openSettings());

    /* boards */
    $("btn-boards-back").addEventListener("click", () => { this.show("menu"); audio.play("click"); });

    /* game hud */
    $("btn-pause").addEventListener("click", () => this.pauseGame());
    $("btn-hint").addEventListener("click", () => this.useHint());
    $("btn-shuffle").addEventListener("click", () => this.offerShuffle());
    $("btn-help").addEventListener("click", () => this.openModal("howto"));
    $("btn-settings-game").addEventListener("click", () => this.openSettings());
    $("btn-music-game").addEventListener("click", () => this.toggleMusic());
    $("btn-sfx-game").addEventListener("click", () => this.toggleSfx());

    /* modals */
    document.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => this.closeModals()));
    $("btn-resume").addEventListener("click", () => this.closeModals(true));
    $("btn-restart").addEventListener("click", () => {
      this.closeModals();
      this.confirm(i18n.t("confirm.title"), i18n.t("confirm.body"), () => this.startGame(this.engine.level.id, { dealAnim: true }));
    });
    $("btn-quit").addEventListener("click", () => { this.closeModals(); this.engine.pause(); this.show("menu"); });
    $("btn-pause-settings").addEventListener("click", () => this.openSettings());

    /* settings */
    const bindSet = () => {
      const d = store.data;
      $("set-music").checked = d.music; $("set-music-vol").value = Math.round(d.musicVol * 100);
      $("set-sfx").checked = d.sfx; $("set-sfx-vol").value = Math.round(d.sfxVol * 100);
      $("set-highlight").checked = d.highlight;
    };
    this._bindSet = bindSet;
    $("set-music").addEventListener("change", (e) => { store.set({ music: e.target.checked }); audio.applyPrefs(); });
    $("set-music-vol").addEventListener("input", (e) => { store.set({ musicVol: e.target.value / 100 }); audio.applyPrefs(); });
    $("set-sfx").addEventListener("change", (e) => { store.set({ sfx: e.target.checked }); audio.applyPrefs(); });
    $("set-sfx-vol").addEventListener("input", (e) => { store.set({ sfxVol: e.target.value / 100 }); audio.applyPrefs(); });
    $("set-highlight").addEventListener("change", (e) => { store.set({ highlight: e.target.checked }); this.engine.renderer && this.refreshHighlightPref(); });
    $("btn-reset").addEventListener("click", () =>
      this.confirm(i18n.t("settings.resetConfirm"), "", () => { store.reset(); bindSet(); this.fillMenuStats(); this.toast(i18n.t("settings.reset") + " ✓"); }));
    $("btn-replay-tutorial").addEventListener("click", () => { store.set({ tutorialDone: false }); this.closeModals(); this.tutorial.start(); });

    /* howto */
    $("btn-howto-start").addEventListener("click", () => { this.closeModals(); audio.play("click"); });

    /* win / lose */
    $("btn-win-again").addEventListener("click", () => { this.closeModals(); this.startGame(this.engine.level.id); });
    $("btn-win-boards").addEventListener("click", () => { this.closeModals(); this.buildBoards(); this.show("boards"); });
    $("btn-win-share").addEventListener("click", () => this.share.open("win"));
    $("btn-lose-retry").addEventListener("click", () => { this.closeModals(); this.startGame(this.engine.level.id); });
    $("btn-lose-menu").addEventListener("click", () => { this.closeModals(); this.show("menu"); });

    /* shuffle offer */
    $("btn-shuffle-use").addEventListener("click", () => {
      this.closeModals();
      if (this.engine.shufflesLeft > 0) { this.engine.shufflesLeft -= 1; this.engine.doShuffle(); this.toast(i18n.t("toast.shuffled")); }
    });
    $("btn-shuffle-ad").addEventListener("click", async () => {
      const ok = await ads.showRewarded("shuffle");
      if (ok) { this.engine.shufflesLeft += 1; this.toast(i18n.t("toast.adShuffle")); this.closeModals(); this.engine.doShuffle(); }
      analytics.trackAd({ placement: "shuffle", ok });
    });
    $("btn-shuffle-cancel").addEventListener("click", () => this.closeModals());

    /* confirm */
    $("btn-confirm-yes").addEventListener("click", () => { this.closeModals(); const f = this._confirmFn; this._confirmFn = null; f && f(); });
    $("btn-confirm-no").addEventListener("click", () => this.closeModals());

    /* share modal */
    $("btn-download-card").addEventListener("click", () => this.share.downloadCard());
    $("btn-native-share").addEventListener("click", () => this.share.nativeShare());
    $("btn-copy-caption").addEventListener("click", () => this.share.copy(this.share.message()));
    $("btn-copy-link").addEventListener("click", async () => { await this.share.copy(GAME_CONFIG.shareUrl); this.toast(i18n.t("share.linkCopied")); });

    /* canvas input */
    const toLocal = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    this.canvas.addEventListener("pointerdown", (e) => {
      audio.unlock();
      if (this.engine.state !== "playing") return;
      const [x, y] = toLocal(e);
      this.engine.tap(x, y);
      e.preventDefault();
    });

    /* keyboard */
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "h") this.useHint();
      else if (k === "s") this.offerShuffle();
      else if (k === "p") this.pauseGame();
      else if (k === "escape") this.closeModals(true);
    });

    window.addEventListener("resize", () => this.renderer.resize());

    this.tutorial = new Tutorial($("tutorial-layer"), this.engine, this.canvas);
    bindSet();
    this.updateSoundIcons();
  }

  refreshHighlightPref() {
    GAME_CONFIG.rules.highlightOpenPairs = store.data.highlight;
    if (this.engine.tiles) this.engine._refreshOpen();
  }

  /* --------------------------------------------------------- screens */
  show(name) {
    for (const [k, el] of Object.entries(this.screens)) {
      el.classList.toggle("is-active", k === name);
    }
    if (name === "menu") this.fillMenuStats();
    if (name === "game") this.renderer.resize();
  }

  fillMenuStats() {
    const d = store.data;
    this.$("menu-best").textContent = d.best;
    this.$("menu-games").textContent = d.games;
    this.$("menu-wins").textContent = d.wins;
    this.$("menu-fastest").textContent = d.fastest ? fmtTime(GAME_CONFIG.rules.timerSeconds - d.fastest) : "—";
  }

  buildBoards() {
    const grid = this.$("board-grid");
    grid.innerHTML = "";
    for (const lv of LEVELS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "board-card";
      card.innerHTML = `
        <canvas class="board-card__preview" width="520" height="300"></canvas>
        <span class="board-card__name">${i18n.t(lv.nameKey)}</span>
        <span class="board-card__blurb">${i18n.t(lv.blurbKey)} · ${i18n.t("levels.tiles", { n: lv.positions.length })}</span>`;
      this.drawPreview(card.querySelector("canvas"), lv.positions);
      if (store.data.layout === lv.id || (!store.data.layout && lv.id === GAME_CONFIG.board.defaultLayout)) card.classList.add("is-picked");
      card.addEventListener("click", () => {
        store.set({ layout: lv.id });
        audio.play("click");
        this.startGame(lv.id);
      });
      grid.appendChild(card);
    }
  }

  drawPreview(cv, positions) {
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, maxL = 0;
    for (const [x, y, l] of positions) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + 2); maxY = Math.max(maxY, y + 2); maxL = Math.max(maxL, l);
    }
    const unitX = 27, unitY = 35;
    const lift = (l) => (l <= 0 ? 0 : GAME_CONFIG.board.tileDepth + GAME_CONFIG.board.layerStep * (l - 1));
    const bw = (maxX - minX) * unitX, bh = (maxY - minY) * unitY + lift(maxL);
    const s = Math.min((cv.width - 24) / bw, (cv.height - 24) / bh);
    const ox = (cv.width - bw * s) / 2 - minX * unitX * s;
    const oy = (cv.height - bh * s) / 2 - minY * unitY * s + lift(maxL) * s * 0.4;
    const spr = getTileSprite("c5", 2);
    const ordered = positions.slice().sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
    for (const [x, y, l] of ordered) {
      const px = ox + x * unitX * s, py = oy + y * unitY * s - lift(l) * s;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(spr, px, py, (TILE.W + TILE.SIDE) * s, (TILE.H + TILE.SIDE) * s);
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------ game */
  startGame(levelId, { dealAnim = true } = {}) {
    this.show("game");
    this.refreshHighlightPref();
    this.engine.newRound(levelId, { dealAnim });
    this.$("board-name").textContent = i18n.t(getLevel(levelId).nameKey);
    this.$("game-whisper").textContent = "";
    ads.maybeInterstitial("gameStart");
    if (!this._tutorialTried) {
      this._tutorialTried = true;
      setTimeout(() => this.tutorial.maybeStart(), dealAnim + 400);
    } else if (!store.data.tutorialDone) {
      setTimeout(() => this.tutorial.maybeStart(), dealAnim + 400);
    }
  }

  pauseGame() {
    if (this.engine.state !== "playing") return;
    this.engine.pause();
    this.openModal("pause");
    audio.play("click");
  }

  closeModals(resume = false) {
    this.$("modal-root").classList.remove("is-open");
    this.$("modal-root").setAttribute("aria-hidden", "true");
    if (resume && this.engine.state === "paused") this.engine.resume();
  }

  openModal(name) {
    const root = this.$("modal-root");
    root.querySelectorAll(".modal").forEach((m) => { m.hidden = m.dataset.modal !== name; });
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    return root.querySelector(`[data-modal="${name}"]`);
  }

  confirm(title, body, fn) {
    this.$("confirm-title").textContent = title;
    this.$("confirm-body").textContent = body;
    this._confirmFn = fn;
    this.openModal("confirm");
  }

  openSettings() { this._bindSet(); this.openModal("settings"); }

  toggleMusic() {
    store.set({ music: !store.data.music });
    audio.applyPrefs();
    if (store.data.music) audio.setStarted(true);
    this.updateSoundIcons();
    audio.play("click");
  }

  toggleSfx() {
    store.set({ sfx: !store.data.sfx });
    audio.applyPrefs();
    this.updateSoundIcons();
    audio.play("click");
  }

  updateSoundIcons() {
    const d = store.data;
    for (const [btn, on] of [["btn-music", d.music], ["btn-sfx", d.sfx], ["btn-music-game", d.music], ["btn-sfx-game", d.sfx]]) {
      const el = this.$(btn);
      if (el) { el.classList.toggle("is-off", !on); el.setAttribute("aria-pressed", String(on)); }
    }
  }

  /* ------------------------------------------------------------- hud */
  onHud(snap) {
    if (!snap) return;
    if (snap.warn !== undefined && snap.warn) {
      this.$("game-whisper").textContent = i18n.t("hud.lowTime");
      this.$("hud-time").classList.add("is-low");
    } else {
      this.$("hud-score").textContent = snap.score;
      this.$("hud-time").textContent = fmtTime(snap.timeLeft);
      this.$("hud-tiles").textContent = `×${snap.tiles}`;
      this.$("hud-matches").textContent = snap.openMatches;
      this.$("hint-count").textContent = snap.hints;
      this.$("shuffle-count").textContent = snap.shuffles;
      this.$("btn-hint").classList.toggle("is-empty", snap.hints <= 0);
      this.$("btn-shuffle").classList.toggle("is-empty", snap.shuffles <= 0);
    }
  }

  onNoMatches() {
    const modal = this.openModal("shuffle");
    modal.querySelector("#shuffle-body").textContent =
      i18n.t("shuffle.body", { free: this.engine.shufflesLeft });
    this.$("game-whisper").textContent = i18n.t("hud.noMatches");
  }

  onWin(stats) {
    const d = store.data;
    d.games += 1; d.wins += 1;
    const isBest = stats.score > d.best;
    if (isBest) d.best = stats.score;
    const used = stats.timeUsed;
    if (!d.fastest || used < d.fastest) d.fastest = used;
    store.set(d);
    this.$("win-score").textContent = stats.score;
    this.$("win-time").textContent = fmtTime(stats.timeUsed);
    this.$("win-hints").textContent = stats.hintsUsed;
    this.$("win-bonus").textContent = `+${stats.timeBonus}`;
    this.$("win-newbest").hidden = !isBest;
    this.$("win-perfect").hidden = stats.hintsUsed !== 0;
    this.openModal("win");
    this.spawnWinFX();
  }

  onLose(stats) {
    const d = store.data;
    d.games += 1;
    if (stats.score > d.best) d.best = stats.score;
    store.set(d);
    this.$("lose-title-sub").textContent = i18n.t("lose.subtitle", { n: stats.tilesLeft });
    this.$("lose-score").textContent = stats.score;
    this.$("lose-pairs").textContent = stats.pairs;
    this.openModal("lose");
  }

  spawnWinFX() {
    /* celebratory petal burst across the board */
    const w = this.renderer.cw, h = this.renderer.ch;
    for (let i = 0; i < 60; i++) {
      this.renderer.particles.push({
        x: Math.random() * w, y: h * 0.25 + Math.random() * h * 0.5,
        vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 140,
        life: 1.4 + Math.random(), age: 0,
        size: 3 + Math.random() * 4, rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6,
        color: ["#e8c96a", "#f2e2b0", "#7fc79a", "#e88b9a"][(Math.random() * 4) | 0],
      });
    }
  }

  /* ---------------------------------------------------------- powers */
  useHint() {
    if (this.engine.state !== "playing") return;
    if (this.engine.hintsLeft <= 0) {
      this.toast(i18n.t("toast.noFreeShuffle"));
      return;
    }
    if (this.engine.useHint()) audio.play("hint");
  }

  offerShuffle() {
    if (this.engine.state !== "playing") return;
    const modal = this.openModal("shuffle");
    modal.querySelector("#shuffle-body").textContent =
      i18n.t("shuffle.body", { free: this.engine.shufflesLeft });
  }

  toast(msg) {
    const root = this.$("toast-root");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-in"));
    setTimeout(() => { el.classList.remove("is-in"); setTimeout(() => el.remove(), 350); }, 2400);
  }

  get audio() { return audio; }
  get analytics() { return analytics; }
}

export { platformIcon, findHintPair };
