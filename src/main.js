/* =========================================================================
   Bootstrap — domain guard, services, splash with animated loader, main
   loop and screen wiring.
   ========================================================================= */
import { GAME_CONFIG } from "../config/game.config.js";
import { i18n } from "./core/i18n.js";
import { store } from "./core/storage.js";
import { audio } from "./core/audio.js";
import { ads } from "./core/ads.js";
import { analytics } from "./core/analytics.js";
import { domainGuard } from "./core/domain-guard.js";
import { pipy } from "./sdk/sdk.js";
import { Engine } from "./game/engine.js";
import { BoardRenderer } from "./game/renderer.js";
import { UI } from "./ui/ui.js";
import { getTileSprite, TILE } from "./art/tiles.js";

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ guard */
function domainCheck() {
  const locked = pipy.guardDomain({
    onLock: () => showDomainScreen(),
    onTick: (left) => { const el = $("domain-count"); if (el) el.textContent = i18n.t("domain.count", { n: left }); },
  });
  if (!locked) {
    domainGuard.enforce({
      onLock: () => showDomainScreen(),
      onTick: (left) => { const el = $("domain-count"); if (el) el.textContent = i18n.t("domain.count", { n: left }); },
    });
  }
}

function showDomainScreen() {
  const el = $("domain-screen");
  if (el) el.hidden = false;
}

/* ----------------------------------------------------------------- splash */
function splashTiles() {
  const cv = $("splash-tiles");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const faces = ["d1", "dr", "b9", "dg", "c9", "wE", "f1", "d5", "b1"];
  const w = (TILE.W + TILE.SIDE), h = (TILE.H + TILE.SIDE);
  cv.width = faces.length * 74; cv.height = h + 30;
  const t0 = performance.now();
  (function draw(now) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    faces.forEach((f, i) => {
      const spr = getTileSprite(f, 2);
      const bob = Math.sin((now - t0) / 620 + i * 0.9) * 7;
      ctx.save();
      ctx.translate(i * 74 + 8, 20 + bob);
      ctx.rotate(Math.sin((now - t0) / 900 + i) * 0.05);
      ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
      ctx.drawImage(spr, 0, 0, w, h);
      ctx.restore();
    });
    if (!$("screen-splash").classList.contains("is-done")) requestAnimationFrame(draw);
  })(t0);
}

function splashProgress() {
  const fill = $("splash-fill"), pct = $("splash-percent"), line = $("splash-line");
  const t0 = performance.now();
  const MIN = 1800;
  (function tick() {
    const el = performance.now() - t0;
    const audioReady = audio.totalCount === 0 ? 1 : audio.loadedCount / audio.totalCount;
    const timeK = Math.min(1, el / MIN);
    // Time-driven so the splash can never stall on a slow/failed audio fetch;
    // audio progress only lets the bar run ahead, never behind.
    let p = Math.min(100, Math.round(Math.min(timeK, Math.max(audioReady, timeK * 0.6)) * 100));
    p = Math.max(0, p);
    fill.style.width = `${p}%`;
    pct.textContent = i18n.t("splash.pct", { n: p });
    if (p >= 100) {
      line.textContent = i18n.t("app.tagline");
      const btn = $("btn-enter");
      btn.disabled = false;
      $("screen-splash").classList.add("is-done");
      return;
    }
    requestAnimationFrame(tick);
  })();
}

/* ------------------------------------------------------------------- boot */
async function boot() {
  i18n.apply(document);
  document.title = `${GAME_CONFIG.title} — ${i18n.t("app.subtitle")} | ${GAME_CONFIG.brand}`;
  domainCheck();

  /* services */
  analytics.init();
  pipy.init();
  ads.bindOverlay({
    show: (t) => { const el = $("ad-overlay"); $("ad-overlay-text").textContent = t; el.hidden = false; },
    hide: () => { $("ad-overlay").hidden = true; },
  });
  ads.onAdStart = () => engine.pause();
  ads.onAdEnd = () => { /* paused modal stays; player resumes */ };

  /* engine + ui */
  const canvas = $("board-canvas");
  const renderer = new BoardRenderer(canvas);
  const hooks = {
    onHud: (s) => ui.onHud(s),
    onWin: (s) => ui.onWin(s),
    onLose: (s) => ui.onLose(s),
    onNoMatches: () => ui.onNoMatches(),
    onMatch: () => ui.tutorial && ui.tutorial.notifyMatch(),
    onShuffle: () => ui.toast(i18n.t("toast.shuffled")),
  };
  const engine = new Engine({ audio, analytics, hooks });
  engine.attachRenderer(renderer);
  const ui = new UI({ engine, renderer, canvas });
  window.__MJ = { engine, renderer, ui };           // QA handle
  ui.bind();

  /* audio (non-blocking — splash progress tracks the real loader) */
  audio.init().then(() => {
    audio.applyPrefs();
    audio.setStarted(false);
  });
  analytics.trackLoad({ level: store.data.layout || GAME_CONFIG.board.defaultLayout });

  /* splash */
  splashTiles();
  splashProgress();

  /* rotate-to-landscape hint for portrait phones */
  const rot = document.createElement("div");
  rot.className = "rotate-hint is-on";
  rot.innerHTML = `<span class="rotate-hint__phone" aria-hidden="true"></span><p>${i18n.t("app.rotate")}</p>`;
  document.body.appendChild(rot);

  /* main loop */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (engine.state !== "idle") engine.frame(now, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* watchdog: non-module environments get guidance instead of a blank page */
  setTimeout(() => {
    const splash = $("screen-splash");
    if (splash && !splash.classList.contains("is-done") && engine.state === "idle") {
      const line = $("splash-line");
      if (line) line.textContent = "Still loading… check your connection / 请检查网络后刷新";
    }
  }, 20000);
}

boot();
