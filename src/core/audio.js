/* Audio service — fetches generated MP3s, decodes once, plays with volume
   buses for music and effects. All assets are original synthesised audio. */
import { GAME_CONFIG } from "../../config/game.config.js";
import { store } from "./storage.js";

export const audio = {
  ctx: null, master: null, musicBus: null, sfxBus: null,
  buffers: new Map(), bgmNode: null, started: false, _unlocked: false,

  async init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 1;
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.applyPrefs();
    await this._preload();
  },

  applyPrefs() {
    const d = store.data;
    if (!this.ctx) return;
    this.musicBus.gain.value = d.music ? d.musicVol * GAME_CONFIG.audio.bgmVolume : 0;
    this.sfxBus.gain.value = d.sfx ? d.sfxVol : 0;
  },

  async _preload() {
    const files = [GAME_CONFIG.audio.bgm, ...Object.values(GAME_CONFIG.audio.sfx)];
    const assets = window.__ASSETS__ || null;   // single-file build: data URIs
    await Promise.all(files.map(async (url) => {
      try {
        let raw;
        if (assets && assets[url]) raw = await (await fetch(assets[url])).arrayBuffer();
        else {
          const res = await fetch(url);
          if (!res.ok) throw new Error(res.status);
          raw = await res.arrayBuffer();
        }
        const buf = await this.ctx.decodeAudioData(raw);
        this.buffers.set(url, buf);
      } catch (err) { console.warn("[audio] missing", url, err.message); }
    }));
  },

  get loadedCount() { return this.buffers.size; },
  get totalCount() { return 1 + Object.keys(GAME_CONFIG.audio.sfx).length; },

  unlock() {
    if (this._unlocked || !this.ctx) return;
    this._unlocked = true;
    if (this.ctx.state === "suspended") this.ctx.resume();
  },

  play(name, { vol = 1, rate = 1 } = {}) {
    if (!this.ctx) return;
    const url = GAME_CONFIG.audio.sfx[name];
    const buf = url && this.buffers.get(url);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(this.sfxBus);
    src.start();
  },

  startMusic() {
    if (!this.ctx || this.bgmNode || !this.started) return;
    const url = GAME_CONFIG.audio.bgm;
    const buf = this.buffers.get(url);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    src.connect(this.musicBus);
    src.start();
    this.bgmNode = src;
  },

  stopMusic() {
    if (this.bgmNode) { try { this.bgmNode.stop(); } catch { /* already stopped */ } this.bgmNode = null; }
  },

  setStarted(v) { this.started = v; if (v) this.startMusic(); },
};
