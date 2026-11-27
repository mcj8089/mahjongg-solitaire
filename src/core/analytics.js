/* Analytics — buffered local events, forwarded to the Pipy SDK when loaded. */
import { GAME_CONFIG } from "../../config/game.config.js";

const KEY = `${GAME_CONFIG.storageKey}.events`;

export const analytics = {
  _buf: [],
  init() {
    try { this._buf = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { this._buf = []; }
  },
  track(name, payload = {}) {
    const env = {
      ua: navigator.userAgent, lang: navigator.language,
      screen: `${screen.width}x${screen.height}`, host: location.host,
      ref: document.referrer || "", ts: Date.now(),
    };
    const evt = { name, payload, env };
    this._buf.push(evt);
    if (this._buf.length > 60) this._buf = this._buf.slice(-60);
    try { localStorage.setItem(KEY, JSON.stringify(this._buf)); } catch { /* ignore */ }
    const sdk = window.GameSDK;
    if (sdk) { try { sdk.trackCustom?.(name, payload); } catch { /* ignore */ } }
  },
  trackLoad(p) { this._sdk("trackLoad", p); this.track("load", p); },
  trackStart(p) { this._sdk("trackStart", p); this.track("start", p); },
  trackWin(p) { this._sdk("trackWin", p); this.track("win", p); },
  trackFail(p) { this._sdk("trackFail", p); this.track("fail", p); },
  trackAd(p) { this._sdk("trackAd", p); this.track("ad", p); },
  _sdk(fn, p) { const sdk = window.GameSDK; if (sdk?.[fn]) { try { sdk[fn](p); } catch { /* ignore */ } } },
};
