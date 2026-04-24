/**
 * GAME.JS - Verbs Whack
 * =============================
 * Arcade whack-a-mole: chips pop up từ 9 lỗ ngẫu nhiên.
 * HS tap đúng chip = điểm, tap sai = trừ điểm.
 *
 * Flow:
 *   Teacher Start → 24 câu sequential shuffled
 *   Mỗi câu:
 *     - hiện sentence
 *     - chips pop random trong 9 lỗ (max 3 concurrent)
 *     - HS tap đúng → +100 (speed bonus +50 nếu < 3s) → next question
 *     - HS tap sai → -25 + shake + chip retract
 *     - Chip auto retract sau 1.8s
 *   Hết 24 câu → win screen
 *
 * Phụ thuộc: data.js, data-adapter.js, config.js, sync.js
 */

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
let order = [];                    // shuffled indices into flat questions
let questionPos = 0;
let currentQuestion = null;
let currentWordPool = { correct: '', wrongs: [] };
let questionStartTime = 0;

// Score
let score = 0;
let correctCount = 0;
let wrongCount = 0;
let totalWhacks = 0;

let gameStarted = false;
let gamePaused = false;
let gameFinished = false;

// Pop-up scheduler state
const activeHoles = new Map();     // holeIdx → { chip, word, isCorrect, timeoutId }
let popIntervalId = null;

// ═══════════════════════════════════════════════
//  LIFECYCLE
// ═══════════════════════════════════════════════
function resetGameState() {
  order = [];
  for (let i = 0; i < DataAdapter.getCount(); i++) order.push(i);
  if (CONFIG.game.shuffleQuestions) order = DataAdapter.shuffle(order);

  questionPos = 0;
  currentQuestion = null;
  currentWordPool = { correct: '', wrongs: [] };
  questionStartTime = 0;
  score = 0;
  correctCount = 0;
  wrongCount = 0;
  totalWhacks = 0;
  gameStarted = false;
  gamePaused = false;
  gameFinished = false;

  clearAllHoles();
  stopPopScheduler();
}

function startGame() {
  resetGameState();
  gameStarted = true;

  document.getElementById('waiting-screen').style.display = 'none';
  document.getElementById('win-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';

  buildHoles();
  showQuestion();
  startPopScheduler();
}

function showWaitingScreen() {
  document.getElementById('waiting-screen').style.display = 'flex';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('win-screen').style.display = 'none';
}

// ═══════════════════════════════════════════════
//  GRID (HOLES)
// ═══════════════════════════════════════════════
function buildHoles() {
  const grid = document.getElementById('hole-grid');
  grid.innerHTML = '';
  for (let i = 0; i < CONFIG.game.gridSize; i++) {
    const hole = document.createElement('div');
    hole.className = 'hole';
    hole.dataset.holeIdx = i;
    // Inner wrapper for chip (positioned bottom, translated up when popping)
    const chipWrap = document.createElement('div');
    chipWrap.className = 'chip-wrap';
    hole.appendChild(chipWrap);
    grid.appendChild(hole);
  }
}

// ═══════════════════════════════════════════════
//  QUESTION RENDER
// ═══════════════════════════════════════════════
function showQuestion() {
  if (questionPos >= DataAdapter.getCount()) {
    winGame();
    return;
  }

  const qIdx = order[questionPos];
  currentQuestion = DataAdapter.getByIndex(qIdx);
  currentWordPool = DataAdapter.getWordPool(currentQuestion);
  questionStartTime = Date.now();

  // Render sentence with blank
  const { before, after } = DataAdapter.splitSentence(currentQuestion);
  const sentenceEl = document.getElementById('sentence');
  sentenceEl.innerHTML = `
    <span class="sent-text">${escapeHTML(before)}</span>
    <span class="blank">_____</span>
    <span class="sent-text">${escapeHTML(after)}</span>
  `;
  sentenceEl.classList.remove('flash-correct', 'flash-wrong');
  // Trigger fadeIn
  sentenceEl.style.animation = 'none';
  void sentenceEl.offsetWidth;
  sentenceEl.style.animation = '';

  updateHUD();

  SYNC.send(SYNC.MSG.STUDENT_READY, {
    verb: currentQuestion.correct,
    sentence: currentQuestion.sentence,
    meaning: currentQuestion.meaning,
    questionIndex: questionPos + 1,
    totalQuestions: DataAdapter.getCount(),
    correctCount: correctCount,
    score: score
  });
}

function updateHUD() {
  document.getElementById('hud-progress').textContent =
    `${questionPos + 1} / ${DataAdapter.getCount()}`;
  document.getElementById('hud-score').textContent = score;
  document.getElementById('hud-correct').textContent = correctCount;
}

function escapeHTML(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ═══════════════════════════════════════════════
//  POP-UP SCHEDULER
// ═══════════════════════════════════════════════
function startPopScheduler() {
  if (popIntervalId) clearInterval(popIntervalId);
  popIntervalId = setInterval(tryPopNewChip, CONFIG.game.popIntervalMs);
}

function stopPopScheduler() {
  if (popIntervalId) {
    clearInterval(popIntervalId);
    popIntervalId = null;
  }
}

function tryPopNewChip() {
  if (gamePaused || gameFinished || !gameStarted) return;
  if (activeHoles.size >= CONFIG.game.maxConcurrentHoles) return;

  // Find empty hole
  const emptyHoles = [];
  for (let i = 0; i < CONFIG.game.gridSize; i++) {
    if (!activeHoles.has(i)) emptyHoles.push(i);
  }
  if (emptyHoles.length === 0) return;

  const holeIdx = emptyHoles[Math.floor(Math.random() * emptyHoles.length)];

  // Pick word: biased toward correct
  let word, isCorrect;
  if (Math.random() < CONFIG.game.correctChipBias && currentWordPool.correct) {
    word = currentWordPool.correct;
    isCorrect = true;
  } else {
    const wrongs = currentWordPool.wrongs;
    if (wrongs.length === 0) return;   // nothing to show
    word = wrongs[Math.floor(Math.random() * wrongs.length)];
    isCorrect = false;
  }

  popChipInHole(holeIdx, word, isCorrect);
}

function popChipInHole(holeIdx, word, isCorrect) {
  const hole = document.querySelector(`.hole[data-hole-idx="${holeIdx}"]`);
  if (!hole) return;
  const chipWrap = hole.querySelector('.chip-wrap');
  if (!chipWrap) return;

  // Create chip
  const chip = document.createElement('div');
  chip.className = 'whack-chip';
  chip.textContent = word;
  chip.addEventListener('click', (e) => {
    e.stopPropagation();
    onChipWhacked(holeIdx, word, isCorrect);
  });

  chipWrap.innerHTML = '';
  chipWrap.appendChild(chip);

  // Animate pop up
  requestAnimationFrame(() => {
    chip.classList.add('pop-up');
  });

  // Schedule auto-retract
  const timeoutId = setTimeout(() => {
    retractHole(holeIdx);
  }, CONFIG.game.chipLifespanMs);

  activeHoles.set(holeIdx, { chip, word, isCorrect, timeoutId });
}

function retractHole(holeIdx) {
  const entry = activeHoles.get(holeIdx);
  if (!entry) return;
  clearTimeout(entry.timeoutId);
  entry.chip.classList.remove('pop-up');
  entry.chip.classList.add('retracting');

  // Remove after animation
  setTimeout(() => {
    const hole = document.querySelector(`.hole[data-hole-idx="${holeIdx}"]`);
    if (hole) {
      const chipWrap = hole.querySelector('.chip-wrap');
      if (chipWrap) chipWrap.innerHTML = '';
    }
  }, 300);

  activeHoles.delete(holeIdx);
}

function clearAllHoles() {
  activeHoles.forEach((entry, holeIdx) => {
    clearTimeout(entry.timeoutId);
  });
  activeHoles.clear();
  document.querySelectorAll('.chip-wrap').forEach(w => w.innerHTML = '');
}

// ═══════════════════════════════════════════════
//  WHACK HANDLER
// ═══════════════════════════════════════════════
function onChipWhacked(holeIdx, word, isCorrect) {
  if (gamePaused || gameFinished) return;
  totalWhacks++;

  const elapsed = Date.now() - questionStartTime;
  const speedBonus = (isCorrect && elapsed < CONFIG.game.speedBonusThresholdMs)
    ? CONFIG.game.scoreSpeedBonus : 0;

  const entry = activeHoles.get(holeIdx);

  if (isCorrect) {
    correctCount++;
    const gained = CONFIG.game.scoreCorrect + speedBonus;
    score += gained;

    // Visual: green flash on hole + sentence + score pop-up
    if (entry) {
      entry.chip.classList.add('hit-correct');
      showScorePopup(entry.chip, '+' + gained, 'correct');
    }
    flashSentence('correct');

    SYNC.send(SYNC.MSG.STUDENT_WHACK, {
      isCorrect: true, word, gained, speedBonus,
      score, correctCount,
      questionIndex: questionPos + 1
    });

    // Clear all holes, advance after delay
    clearAllHoles();
    stopPopScheduler();
    updateHUD();

    setTimeout(() => {
      questionPos++;
      if (questionPos >= DataAdapter.getCount()) {
        winGame();
      } else {
        showQuestion();
        startPopScheduler();
      }
    }, CONFIG.game.nextQuestionDelayMs);
  } else {
    wrongCount++;
    score = Math.max(0, score + CONFIG.game.scoreWrong);
    if (entry) {
      entry.chip.classList.add('hit-wrong');
      showScorePopup(entry.chip, CONFIG.game.scoreWrong, 'wrong');
      // Retract this wrong chip
      setTimeout(() => retractHole(holeIdx), 300);
    }
    flashSentence('wrong');
    updateHUD();

    SYNC.send(SYNC.MSG.STUDENT_WHACK, {
      isCorrect: false, word,
      score, wrongCount,
      questionIndex: questionPos + 1
    });
  }
}

function showScorePopup(anchorEl, text, type) {
  const pop = document.createElement('div');
  pop.className = 'score-popup score-popup-' + type;
  pop.textContent = text;
  anchorEl.appendChild(pop);
  setTimeout(() => { if (pop.parentElement) pop.parentElement.removeChild(pop); }, 1000);
}

function flashSentence(type) {
  const el = document.getElementById('sentence');
  if (!el) return;
  el.classList.remove('flash-correct', 'flash-wrong');
  void el.offsetWidth;
  el.classList.add(type === 'correct' ? 'flash-correct' : 'flash-wrong');
  setTimeout(() => el.classList.remove('flash-correct', 'flash-wrong'),
    CONFIG.game.hitFlashDuration);
}

// ═══════════════════════════════════════════════
//  PAUSE / RESUME / SKIP
// ═══════════════════════════════════════════════
function pauseGame() {
  gamePaused = true;
  stopPopScheduler();
  document.getElementById('pause-overlay').classList.remove('hidden');
}

function resumeGame() {
  gamePaused = false;
  document.getElementById('pause-overlay').classList.add('hidden');
  if (gameStarted && !gameFinished) startPopScheduler();
}

function skipQuestion() {
  if (gameFinished) return;
  clearAllHoles();
  stopPopScheduler();
  questionPos++;
  if (questionPos >= DataAdapter.getCount()) {
    winGame();
  } else {
    showQuestion();
    startPopScheduler();
  }
}

function winGame() {
  gameFinished = true;
  stopPopScheduler();
  clearAllHoles();

  document.getElementById('game-screen').style.display = 'none';
  const winScreen = document.getElementById('win-screen');
  winScreen.style.display = 'flex';

  document.getElementById('final-score').textContent = score;
  document.getElementById('final-correct').textContent = correctCount;
  document.getElementById('final-wrong').textContent = wrongCount;
  document.getElementById('final-total').textContent = DataAdapter.getCount();

  const accEl = document.getElementById('final-accuracy');
  const acc = totalWhacks === 0 ? 0 : Math.round(100 * correctCount / totalWhacks);
  accEl.textContent = acc + '%';

  SYNC.send(SYNC.MSG.STUDENT_WON, {
    score, correctCount, wrongCount, totalWhacks,
    totalQuestions: DataAdapter.getCount()
  });
}
