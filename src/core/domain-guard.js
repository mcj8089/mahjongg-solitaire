/* Domain guard — the game only runs on localhost and pipygames.com.
   Any other host shows a 3-second notice, then redirects to the official
   URL.  Mirrors the Pipy SDK domain capability and works standalone. */
import { DOMAINS_CONFIG } from "../../config/domains.config.js";

function hostAllowed(host) {
  const list = DOMAINS_CONFIG.allowedHosts;
  if (list.includes(host)) return true;
  for (const base of DOMAINS_CONFIG.allowSubdomainsOf || []) {
    if (host === base || host.endsWith(`.${base}`)) return true;
  }
  return false;
}

export const domainGuard = {
  /** Returns true when this host may run the game. */
  check() {
    if (!DOMAINS_CONFIG.enabled) return true;
    const proto = location.protocol;
    if (!DOMAINS_CONFIG.allowedProtocols.includes(proto)) return false;
    if (proto === "file:") return DOMAINS_CONFIG.allowFileProtocol;
    return hostAllowed(location.hostname.toLowerCase());
  },

  /** Shows a countdown in the UI, then redirects. */
  enforce({ onLock, onTick }) {
    if (this.check()) return true;
    let left = Math.round(DOMAINS_CONFIG.redirectDelay / 1000);
    onLock?.(left);
    onTick?.(left);
    const iv = setInterval(() => {
      left -= 1; onTick?.(left);
      if (left <= 0) {
        clearInterval(iv);
        location.href = DOMAINS_CONFIG.redirectUrl;
      }
    }, 1000);
    return false;
  },
};
