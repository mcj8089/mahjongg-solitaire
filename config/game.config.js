/* =========================================================================
   Mahjongg Solitaire — central game configuration
   -------------------------------------------------------------------------
   Every tunable number lives here.  Gameplay constants (timer length,
   scoring, hint counts) mirror the reference original 1:1 and must not be
   changed casually — they define the core game feel.
   ========================================================================= */

export const GAME_CONFIG = {
  /* ---- identity ---------------------------------------------------- */
  id: "mahjongg-solitaire",
  title: "Mahjongg Solitaire",
  brand: "Pipy Games",
  url: "https://pipygames.com/games/mahjongg-solitaire/",
  shareUrl: "https://pipygames.com/games/mahjongg-solitaire/",

  /* ---- board / layout ---------------------------------------------- */
  board: {
    defaultLayout: "turtle",      // classic 144-tile turtle
    tileUnit: 52,                 // logical tile face width (half-unit = 26)
    tileHeight: 68,               // logical tile face height
    tileDepth: 14,                // 3D side depth per layer step
    layerStep: 7,                 // extra lift per layer (drawn depth = depth + layerStep)
    padding: 46,                  // free space kept around the board
    maxBoardWidth: 1220,
  },

  /* ---- rules (LOCKED — aligned with the original) ------------------- */
  rules: {
    timerSeconds: 10 * 60,        // 10:00 countdown, game over at zero
    matchScore: 4,                // +4 per matched pair  (72 pairs -> 288)
    streakWindowMs: 3000,         // fast successive matches earn a bonus
    streakBonus: 2,
    clearBonusPerSecondLeft: 1,   // end-of-game bonus for remaining time
    hints: 3,                     // hints per game
    shufflesFree: 1,              // free shuffles per game
    autoOfferShuffle: true,       // offer shuffle when no open matches remain
    highlightOpenPairs: true,     // softly outline tiles that have a match
  },

  /* ---- feel --------------------------------------------------------- */
  feel: {
    selectLift: 10,               // px a selected tile rises
    selectPulseMs: 900,
    matchFlyMs: 420,              // pair fly-out animation
    hintPulseMs: 2600,
    shuffleMs: 700,
    dealStaggerMs: 14,            // intro deal cascade per tile
    wrongShakeMs: 360,
  },

  /* ---- audio -------------------------------------------------------- */
  audio: {
    bgm: "assets/audio/bgm-pavilion.mp3",
    bgmVolume: 0.42,
    sfx: {
      click:    "assets/audio/sfx/click.mp3",
      select:   "assets/audio/sfx/select.mp3",
      deselect: "assets/audio/sfx/deselect.mp3",
      match:    "assets/audio/sfx/match.mp3",
      matchBig: "assets/audio/sfx/match-big.mp3",
      wrong:    "assets/audio/sfx/wrong.mp3",
      hint:     "assets/audio/sfx/hint.mp3",
      shuffle:  "assets/audio/sfx/shuffle.mp3",
      tick:     "assets/audio/sfx/tick.mp3",
      lowtime:  "assets/audio/sfx/lowtime.mp3",
      deal:     "assets/audio/sfx/deal.mp3",
      win:      "assets/audio/sfx/win.mp3",
      lose:     "assets/audio/sfx/lose.mp3",
      tutorial: "assets/audio/sfx/tutorial.mp3",
      praise:   "assets/audio/sfx/praise.mp3",
    },
  },

  /* ---- services ------------------------------------------------------ */
  sdkUrl: "https://pipygames.com/sdk/pipysdk.min.js",
  storageKey: "pipy.mahjongg-solitaire.v1",
  defaultLang: "en",
};

export default GAME_CONFIG;
