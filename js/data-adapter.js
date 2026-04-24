/**
 * DATA-ADAPTER.JS - Verbs Whack
 * =====================================
 * Abstraction layer giống Drop Zone + helper cho Whack:
 *   - `getWordPool(q)` — return ALL possible chip texts (correct + wrongs + random
 *     từ verbs khác) để pop-up scheduler chọn ngẫu nhiên
 *   - `getAllUniqueWords()` — tất cả unique verbs trong dataset
 *
 * ⭐ Flattening: 12 verbs × 2 sentences = 24 flat entries (cùng logic Drop Zone)
 */

const DataAdapter = (function () {

  const BLANK_MARKER = '_____';

  let _flat = null;
  let _uniqueWords = null;

  function _buildFlat() {
    if (_flat) return _flat;
    _flat = [];
    QUESTIONS.forEach(raw => {
      if (Array.isArray(raw.sentences) && raw.sentences.length > 0) {
        raw.sentences.forEach(s => {
          _flat.push(Object.assign({}, raw, { sentence: s }));
        });
      } else if (raw.sentence) {
        _flat.push(raw);
      }
    });
    return _flat;
  }

  /** Tất cả verbs unique trong dataset (từ correct + wrongs) */
  function getAllUniqueWords() {
    if (_uniqueWords) return _uniqueWords;
    const set = new Set();
    QUESTIONS.forEach(q => {
      if (q.correct) set.add(q.correct);
      if (Array.isArray(q.wrongs)) q.wrongs.forEach(w => set.add(w));
    });
    _uniqueWords = Array.from(set);
    return _uniqueWords;
  }

  function getAll()      { return _buildFlat(); }
  function getCount()    { return _buildFlat().length; }
  function getByIndex(i) { return _buildFlat()[i] || null; }

  function getChoices(q) {
    const correct = q.correct || '';
    const wrongs  = Array.isArray(q.wrongs) ? q.wrongs : [];
    const pool = [correct, ...wrongs].filter(Boolean);
    return shuffle(pool);
  }

  /**
   * Whack-specific: trả về pool text chips để pop-up.
   * Bao gồm:
   *   - correct answer (để có bias, pick theo CONFIG.game.correctChipBias)
   *   - wrongs từ q.wrongs
   *   - thêm 1-2 verbs ngẫu nhiên từ pool khác (để đa dạng hơn)
   */
  function getWordPool(q) {
    const correct = q.correct || '';
    const wrongs  = Array.isArray(q.wrongs) ? [...q.wrongs] : [];
    // Optional: sprinkle 1-2 other verbs to increase variety
    const allOthers = getAllUniqueWords().filter(w =>
      w !== correct && !wrongs.includes(w)
    );
    const extras = shuffle(allOthers).slice(0, 2);
    return {
      correct: correct,
      wrongs:  [...wrongs, ...extras]
    };
  }

  function getCorrect(q)  { return q.correct || ''; }
  function getSentence(q) { return q.sentence || ''; }
  function getMeaning(q)  { return q.meaning || ''; }

  function splitSentence(q) {
    const s = q.sentence || '';
    const idx = s.indexOf(BLANK_MARKER);
    if (idx < 0) return { before: s, after: '' };
    return {
      before: s.substring(0, idx),
      after:  s.substring(idx + BLANK_MARKER.length)
    };
  }

  function isCorrect(q, chipText) {
    return (q.correct || '').trim() === (chipText || '').trim();
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  return {
    BLANK_MARKER,
    getAll, getCount, getByIndex,
    getAllUniqueWords, getWordPool,
    getChoices, getCorrect, getSentence, getMeaning,
    splitSentence, isCorrect,
    shuffle
  };
})();
