/* =========================================================================
   Domain lock
   -------------------------------------------------------------------------
   The game may only run on localhost (development) and pipygames.com.
   Any other host shows a three-second notice, then redirects to the
   official URL.  file:// stays open for offline single-file builds.
   ========================================================================= */

export const DOMAINS_CONFIG = {
  enabled: true,
  allowedHosts: [
    "localhost",
    "127.0.0.1",
    "::1",
    "pipygames.com",
    "www.pipygames.com",
  ],
  allowedProtocols: ["http:", "https:", "file:"],
  allowFileProtocol: true,
  redirectUrl: "https://pipygames.com/games/mahjongg-solitaire/",
  redirectDelay: 3000,
  allowSubdomainsOf: ["pipygames.com"],
};

export default DOMAINS_CONFIG;
