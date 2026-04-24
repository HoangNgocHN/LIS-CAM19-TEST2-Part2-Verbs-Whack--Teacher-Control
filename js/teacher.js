/* ============================================================
   TEACHER — Control panel for Verbs Whack
   ============================================================ */

window.teacherState = {
  currentQuestion: null,
  studentOnline: false,
  gameStarted: false,
  gameWon: false,
  isPaused: false,

  // Live stats from student
  liveScore: 0,
  liveCorrect: 0,
  liveWrong: 0,
  lastWhack: null,

  annotationHistory: []
};

var teacherState = window.teacherState;

window.initTeacher = function () {
  setupTeacherSyncHandlers();
  setupTeacherButtons();
  updateTeacherUI();
};

// ============== SYNC HANDLERS ==============
function setupTeacherSyncHandlers() {
  SYNC.on(SYNC.MSG.STUDENT_HELLO, () => {
    teacherState.studentOnline = true;
    updateStudentStatus();
  });

  SYNC.on(SYNC.MSG.STUDENT_READY, (data) => {
    teacherState.currentQuestion = data;
    teacherState.gameStarted = true;
    teacherState.gameWon = false;
    teacherState.liveScore = data.score || 0;
    teacherState.liveCorrect = data.correctCount || 0;
    teacherState.lastWhack = null;
    updateTeacherUI();
    updateStats();
  });

  SYNC.on(SYNC.MSG.STUDENT_WHACK, (data) => {
    teacherState.liveScore = data.score;
    teacherState.lastWhack = data;
    if (data.isCorrect) teacherState.liveCorrect = data.correctCount;
    else teacherState.liveWrong = data.wrongCount;
    updateLastWhack(data);
    updateStats();
  });

  SYNC.on(SYNC.MSG.STUDENT_WON, (data) => {
    teacherState.gameWon = true;
    teacherState.liveScore = data.score;
    teacherState.liveCorrect = data.correctCount;
    teacherState.liveWrong = data.wrongCount;
    const acc = data.totalWhacks === 0 ? 0 : Math.round(100 * data.correctCount / data.totalWhacks);
    document.getElementById('t-student-answer').innerHTML =
      '&#127881; <strong>Student finished!</strong> Score: ' + data.score +
      ' · Correct: ' + data.correctCount + ' · Wrong: ' + data.wrongCount +
      ' · Accuracy: ' + acc + '%';
    updateTeacherUI();
    updateStats();
  });

  SYNC.onPeerOnline(() => {
    teacherState.studentOnline = true;
    updateStudentStatus();
  });
  SYNC.onPeerOffline(() => {
    teacherState.studentOnline = false;
    updateStudentStatus();
  });
}

// ============== BUTTON HANDLERS ==============
function setupTeacherButtons() {
  document.getElementById('t-start-btn').addEventListener('click', onStartClicked);
  document.getElementById('t-pause-btn').addEventListener('click', onPauseClicked);
  document.getElementById('t-skip-btn').addEventListener('click', onSkipClicked);
  document.getElementById('t-restart-btn').addEventListener('click', onRestartClicked);
  document.getElementById('t-anno-send').addEventListener('click', onSendAnnotation);
  document.getElementById('t-anno-clear').addEventListener('click', onClearAnnotations);

  document.getElementById('t-anno-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') onSendAnnotation();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.id === 't-anno-input') return;
    if (e.key === 'p' || e.key === 'P') onPauseClicked();
    if (e.key === 's' || e.key === 'S') {
      const skipBtn = document.getElementById('t-skip-btn');
      if (!skipBtn.disabled && skipBtn.offsetParent !== null) onSkipClicked();
    }
  });
}

function onStartClicked() {
  if (!teacherState.studentOnline) {
    alert('Student is not connected yet. Wait for student to join first.');
    return;
  }
  SYNC.send(SYNC.MSG.TEACHER_START, {});
  teacherState.gameStarted = true;
  teacherState.gameWon = false;
  document.getElementById('t-start-btn').style.display = 'none';
  document.getElementById('t-pause-btn').style.display = 'flex';
  document.getElementById('t-skip-btn').style.display  = 'flex';
}

function onPauseClicked() {
  const btn = document.getElementById('t-pause-btn');
  if (teacherState.isPaused) {
    SYNC.send(SYNC.MSG.TEACHER_RESUME, {});
    teacherState.isPaused = false;
    btn.querySelector('.btn-text').textContent = 'Pause';
    btn.querySelector('.btn-icon').textContent = '⏸️';
  } else {
    SYNC.send(SYNC.MSG.TEACHER_PAUSE, {});
    teacherState.isPaused = true;
    btn.querySelector('.btn-text').textContent = 'Resume';
    btn.querySelector('.btn-icon').textContent = '▶️';
  }
}

function onSkipClicked() {
  if (!confirm('Skip current question? Student will move on without scoring this one.')) return;
  SYNC.send(SYNC.MSG.TEACHER_SKIP, {});
}

function onRestartClicked() {
  SYNC.send(SYNC.MSG.TEACHER_RESTART, {});
  teacherState.liveScore = 0;
  teacherState.liveCorrect = 0;
  teacherState.liveWrong = 0;
  teacherState.lastWhack = null;
  teacherState.gameWon = false;
  teacherState.gameStarted = false;
  teacherState.isPaused = false;
  teacherState.currentQuestion = null;
  updateStats();
  updateTeacherUI();
  document.getElementById('t-restart-btn').style.display = 'none';
  document.getElementById('t-pause-btn').style.display   = 'none';
  document.getElementById('t-skip-btn').style.display    = 'none';
  document.getElementById('t-start-btn').style.display   = 'flex';
  document.getElementById('t-student-answer').textContent = 'Waiting...';
}

function onSendAnnotation() {
  const input = document.getElementById('t-anno-input');
  const text = input.value.trim();
  if (!text) return;
  SYNC.send(SYNC.MSG.TEACHER_ANNOTATION, { text });
  addAnnotationToHistory(text);
  input.value = '';
  input.focus();
}

function onClearAnnotations() {
  SYNC.send(SYNC.MSG.TEACHER_CLEAR_ANNO, {});
  teacherState.annotationHistory = [];
  renderAnnotationHistory();
}

function sendQuickWord(word) {
  SYNC.send(SYNC.MSG.TEACHER_ANNOTATION, { text: word });
  addAnnotationToHistory(word);
}

function addAnnotationToHistory(text) {
  teacherState.annotationHistory.unshift({
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });
  renderAnnotationHistory();
}

function renderAnnotationHistory() {
  const list = document.getElementById('t-anno-history');
  list.innerHTML = '';
  if (teacherState.annotationHistory.length === 0) {
    list.innerHTML = '<li class="empty">No words sent yet</li>';
    return;
  }
  teacherState.annotationHistory.forEach(entry => {
    const li = document.createElement('li');
    li.innerHTML = '<span>' + entry.text + '</span><span class="anno-time">' + entry.time + '</span>';
    list.appendChild(li);
  });
}

// ============== UI UPDATES ==============
function updateTeacherUI() {
  const q = teacherState.currentQuestion;

  if (teacherState.gameWon) {
    document.getElementById('t-target-verb').textContent = '🏁 Finished';
    document.getElementById('t-sentence').textContent = 'Click "Play Again" to restart';
    document.getElementById('t-meaning').textContent = '';
    document.getElementById('t-progress').textContent = 'Done';
    document.getElementById('t-anno-quick-btns').innerHTML = '';
    document.getElementById('t-start-btn').style.display   = 'none';
    document.getElementById('t-pause-btn').style.display   = 'none';
    document.getElementById('t-skip-btn').style.display    = 'none';
    document.getElementById('t-restart-btn').style.display = 'flex';
    return;
  }

  if (!q) {
    document.getElementById('t-target-verb').textContent = '—';
    document.getElementById('t-sentence').textContent = 'Waiting for student to connect, then click Start';
    document.getElementById('t-meaning').textContent = '';
    document.getElementById('t-progress').textContent = '—';
    document.getElementById('t-anno-quick-btns').innerHTML = '';
    return;
  }

  document.getElementById('t-target-verb').textContent = q.verb;
  const parts = (q.sentence || '').split('_____');
  document.getElementById('t-sentence').innerHTML =
    escapeHT(parts[0]) + '<strong style="color:#8bad3f">' + escapeHT(q.verb) + '</strong>' + escapeHT(parts[1] || '');
  document.getElementById('t-meaning').innerHTML = '<em>' + escapeHT(q.meaning || '') + '</em>';
  document.getElementById('t-progress').textContent =
    q.questionIndex + ' / ' + q.totalQuestions;

  renderQuickButtons(q);
}

function escapeHT(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderQuickButtons(question) {
  const container = document.getElementById('t-anno-quick-btns');
  container.innerHTML = '';
  if (!question) return;
  const words = [question.verb];
  const meaningWords = (question.meaning || '')
    .replace(/[(),.\/"']/g, '')
    .split(' ')
    .filter(w => w.length > 3);
  const allWords = [...new Set([...words, ...meaningWords])].slice(0, 10);
  allWords.forEach(word => {
    const btn = document.createElement('button');
    btn.className = 't-quick-btn';
    btn.textContent = word;
    btn.onclick = () => sendQuickWord(word);
    container.appendChild(btn);
  });
}

function updateLastWhack(data) {
  const el = document.getElementById('t-student-answer');
  const icon = data.isCorrect ? '✅' : '❌';
  const cls  = data.isCorrect ? '#8bad3f' : '#d9623e';
  const bonus = data.speedBonus ? ` <small style="color:#f2a03b">+${data.speedBonus} speed</small>` : '';
  el.innerHTML = icon + ' <strong style="color:' + cls + '">'
    + (data.isCorrect ? 'CORRECT' : 'WRONG')
    + '</strong> — whacked: "' + escapeHT(data.word) + '"' + bonus;
}

function updateStudentStatus() {
  const el = document.getElementById('teacher-student-status');
  if (!el) return;
  if (teacherState.studentOnline) {
    el.textContent = '🟢 Student online';
    el.className = 'status-online';
  } else {
    el.textContent = '⚪ Student offline';
    el.className = 'status-offline';
  }
}

function updateStats() {
  document.getElementById('t-stat-score').textContent   = teacherState.liveScore;
  document.getElementById('t-stat-correct').textContent = teacherState.liveCorrect;
  document.getElementById('t-stat-wrong').textContent   = teacherState.liveWrong;
}
