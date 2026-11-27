/* =========================================================================
   Ads — pre-wired configuration
   -------------------------------------------------------------------------
   All slots are ready for a fast account plug-in: flip `enabled` to true,
   choose the provider and paste the placement IDs.  While disabled, every
   ad call silently no-ops and the game plays without interruptions.
   Frequencies keep the original game rhythm intact.
   ========================================================================= */

export const ADS_CONFIG = {
  enabled: false,                 // <- flip on once the ad account is live
  provider: "pipy",               // "pipy" | "custom"
  providerConfig: {
    pipy: {
      // sdkUrl handled by game.config.js (pipysdk.min.js)
      accountId: "",
    },
    custom: {
      bridgeUrl: "",               // optional external bridge script
    },
  },

  placements: {
    /* rewarded video — extra hint */
    hint: { id: "", type: "rewarded" },
    /* rewarded video — extra shuffle */
    shuffle: { id: "", type: "rewarded" },
    /* interstitial between games */
    gameStart: { id: "", type: "interstitial" },
    gameOver: { id: "", type: "interstitial" },
  },

  /* frequency control (seconds) */
  frequency: {
    interstitialMinInterval: 120,
    firstInterstitialDelay: 60,
    maxPerSession: 6,
  },

  mockText: "Ad break",
};

export default ADS_CONFIG;
