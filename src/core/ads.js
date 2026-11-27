/* Ads wrapper — config-driven, zero-ops while disabled.
   Routes through the Pipy SDK when present, falls back to a local mock. */
import { ADS_CONFIG } from "../../config/ads.config.js";

export const ads = {
  onAdStart: null, onAdEnd: null,
  _lastInterstitial: 0, _interstitialCount: 0, _sessionStart: Date.now(),

  get enabled() { return ADS_CONFIG.enabled; },

  _guard: null,
  bindOverlay(handlers) { this._overlay = handlers; },

  async showRewarded(placement) {
    if (!this.enabled) return true;                       // treat as success, no ad
    this._emit("start", placement);
    const sdk = window.GameSDK;
    let ok = false;
    if (sdk?.ads) ok = await sdk.ads.showRewarded(placement);
    else ok = await this._mock(ADS_CONFIG.mockText);
    this._emit("end", placement);
    return ok !== false;
  },

  maybeInterstitial(placement) {
    if (!this.enabled) return;
    const now = Date.now();
    const freq = ADS_CONFIG.frequency;
    if (this._interstitialCount >= freq.maxPerSession) return;
    if (placement === "gameStart" && now - this._sessionStart < freq.firstInterstitialDelay * 1000) return;
    if (now - this._lastInterstitial < freq.interstitialMinInterval * 1000) return;
    this._lastInterstitial = now; this._interstitialCount++;
    const sdk = window.GameSDK;
    if (sdk?.ads) sdk.ads.showInterstitial(placement);
  },

  async _mock(text) {
    if (!this._overlay) return true;
    return new Promise((resolve) => {
      this._overlay.show(text);
      const done = () => { this._overlay.hide(); resolve(true); };
      setTimeout(done, 1200);
    });
  },

  _emit(kind, placement) {
    const fn = kind === "start" ? this.onAdStart : this.onAdEnd;
    if (fn) fn(placement);
  },
};
