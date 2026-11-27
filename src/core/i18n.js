/* Bilingual text service. Renders exactly one language per page. */
import { LOCALES } from "../../config/locales.js";
import { GAME_CONFIG } from "../../config/game.config.js";
import { store } from "./storage.js";

let lang = LOCALES[store.data.lang] ? store.data.lang : GAME_CONFIG.defaultLang;

export const i18n = {
  get lang() { return lang; },
  setLang(next) {
    if (LOCALES[next]) { lang = next; store.set({ lang: next }); }
  },
  t(key, vars) {
    const table = LOCALES[lang] || LOCALES.en;
    let s = table[key] ?? LOCALES.en[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
    return s;
  },
  /** Apply to all [data-i18n] nodes inside root. */
  apply(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = this.t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = this.t(el.dataset.i18nTitle); });
    root.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", this.t(el.dataset.i18nAria)); });
    root.documentElement?.setAttribute?.("lang", lang === "zh" ? "zh-CN" : "en");
  },
};
