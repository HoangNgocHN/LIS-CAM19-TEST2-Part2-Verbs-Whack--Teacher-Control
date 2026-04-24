/**
 * CONFIG.JS - Verbs Whack
 * ===============================
 * Colors (autumn palette), grid config, timings, scoring rules.
 */

const CONFIG = {
  // ── Game rules ──
  game: {
    shuffleQuestions: true,       // shuffle 24 flat questions
    gridSize: 9,                  // 3x3 = 9 holes
    maxConcurrentHoles: 3,        // max chips visible at once
    popIntervalMs: 700,           // new chip every 700ms
    chipLifespanMs: 1800,         // chip retracts after 1.8s if not tapped
    correctChipBias: 0.45,        // 45% of pops are correct (rest are wrongs)

    // Scoring
    scoreCorrect: 100,
    scoreWrong: -25,
    scoreSpeedBonus: 50,          // +50 if whack within 3s of question start
    speedBonusThresholdMs: 3000,

    hitFlashDuration: 400,        // green/red flash on hit
    nextQuestionDelayMs: 800      // pause between questions after correct
  },

  // ── Colors (autumn palette) ──
  ui: {
    // Backgrounds
    bgGradientTop:    '#f5e6c8',
    bgGradientBottom: '#f2d26b',
    cardSurface:      '#fffbf2',

    // Text
    textPrimary:      '#5a3a1f',
    textBody:         '#7a5a3a',
    textMuted:        '#a88a68',

    // Accents
    primaryRed:       '#e8523d',
    primaryRedHover:  '#c43a2e',
    goldSelected:     '#f5b942',
    goldTint:         '#fff0d4',

    // Feedback (arcade mode — strong colors)
    correctGreen:     '#8bad3f',
    correctGreenBright:'#a8d050',
    correctTint:      '#e4efcc',
    wrongRed:         '#d9623e',
    wrongRedBright:   '#ef7a4f',
    wrongTint:        '#fadcd4',
    warning:          '#f2a03b',

    // Whack-specific
    holeBg:           '#3a2315',      // dark earth brown (hole)
    holeRim:          '#5a3a1f',      // hole rim (slightly lighter brown)
    grassGround:      '#d9b942',      // autumn grass yellow
    chipBg:           '#f5b942',      // chip = golden leaf
    chipText:         '#5a3a1f',
    chipBorder:       '#c49432',

    // Borders
    borderNormal:     '#e8d9ae',
    borderHover:      '#f5b942'
  }
};
