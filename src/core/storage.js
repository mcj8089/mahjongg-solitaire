/* Local save slot with a light checksum so casual tampering is caught. */
import { GAME_CONFIG } from "../../config/game.config.js";

const KEY = GAME_CONFIG.storageKey;

function checksum(obj) {
  const s = JSON.stringify(obj);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export const DEFAULTS = {
  lang: null,               // null -> use GAME_CONFIG.defaultLang
  music: true, musicVol: 0.8,
  sfx: true, sfxVol: 0.9,
  highlight: true,
  best: 0,
  fastest: null,            // seconds
  games: 0,
  wins: 0,
  tutorialDone: false,
  nickname: "",
  layout: null,             // last chosen board id
};

function loadRaw() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const bag = JSON.parse(raw);
    const data = bag.d && bag.c === checksum(bag.d) ? bag.d : { ...DEFAULTS };
    return { ...DEFAULTS, ...data };
  } catch { return { ...DEFAULTS }; }
}

export const store = {
  data: loadRaw(),
  get() { return this.data; },
  set(patch) {
    this.data = { ...this.data, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify({ d: this.data, c: checksum(this.data) }));
    } catch { /* private mode — play without saving */ }
  },
  reset() { this.set({ ...DEFAULTS, lang: this.data.lang }); },
};
