(function (root) {
  'use strict';
  const FINISH = 19;
  const SPECIALS = { 5: 1, 12: -1, 16: 1 };
  function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function create(unit) {
    return { version: 1, unit: unit.unit, position: 0, furthestPosition: 0, phase: 'idle', stars: 0, answered: 0,
      turn: 0, deck: [], question: null, history: [], lastRoll: null, special: 0 };
  }
  function roll(state, unit, random = Math.random, listening = true) {
    if (state.phase !== 'idle') return false;
    state.lastRoll = 1 + Math.floor(random() * 3);
    state.position = Math.min(FINISH, state.position + state.lastRoll);
    state.furthestPosition = Math.max(state.furthestPosition || 0, state.position);
    state.special = SPECIALS[state.position] || 0;
    state.position = Math.max(0, Math.min(FINISH, state.position + state.special));
    state.furthestPosition = Math.max(state.furthestPosition, state.position);
    if (!state.deck.length) state.deck = shuffle(unit.words.map(w => w.id), random);
    const id = state.deck.pop();
    const others = shuffle(unit.words.filter(w => w.id !== id), random).slice(0, 2).map(w => w.id);
    state.question = { id, mode: listening && state.turn % 2 === 1 ? 'listen' : 'picture',
      options: shuffle([id, ...others], random), wrong: [], correct: false, reviewOpened: false, outcome: null };
    state.turn++;
    state.phase = 'question';
    return true;
  }
  function answer(state, id) {
    const q = state.question;
    if (state.phase !== 'question' || !q.options.includes(id) || q.wrong.includes(id)) return null;
    if (id === q.id) {
      q.correct = true;
      q.outcome = q.wrong.length ? 'retry' : 'first';
      if (!q.wrong.length) state.stars++;
      state.phase = 'feedback';
      return q.outcome;
    }
    q.wrong.push(id);
    if (q.wrong.length >= 2) { q.outcome = 'review'; state.phase = 'feedback'; }
    return 'wrong';
  }
  function advance(state) {
    if (state.phase !== 'feedback') return false;
    const q = state.question;
    state.history.push({ id: q.id, mode: q.mode, mistakes: q.wrong.length, helped: q.reviewOpened });
    state.answered++;
    state.question = null;
    state.phase = state.position === FINISH ? 'result' : 'idle';
    return true;
  }
  function restore(raw, unit) {
    try {
      const s = JSON.parse(raw);
      const ids = new Set(unit.words.map(w => w.id));
      const int = (v, max = 10000) => Number.isInteger(v) && v >= 0 && v <= max;
      if (s && s.furthestPosition === undefined) s.furthestPosition = Math.min(FINISH, Math.max(s.position, s.position - (s.special || 0)));
      if (s && (!int(s.furthestPosition, FINISH) || s.furthestPosition < s.position)) return null;
      if (!s || s.version !== 1 || s.unit !== unit.unit || !int(s.position, FINISH) ||
          !['idle', 'question', 'feedback', 'result'].includes(s.phase) ||
          !int(s.stars) || !int(s.turn) || !int(s.answered) || s.stars > s.turn ||
          s.turn < s.answered || s.turn > s.answered + 1 ||
          !Array.isArray(s.deck) || s.deck.some(id => !ids.has(id)) || new Set(s.deck).size !== s.deck.length ||
          !Array.isArray(s.history) || s.history.length !== s.answered ||
          s.history.some(h => !ids.has(h.id) || !int(h.mistakes, 2) || typeof h.helped !== 'boolean' || !['picture', 'listen'].includes(h.mode))) return null;
      if (s.phase === 'question' || s.phase === 'feedback') {
        const q = s.question;
        if (!q || !ids.has(q.id) || !['picture', 'listen'].includes(q.mode) ||
            !Array.isArray(q.options) || q.options.length !== 3 || new Set(q.options).size !== 3 ||
            q.options.some(id => !ids.has(id)) || !q.options.includes(q.id) ||
            !Array.isArray(q.wrong) || q.wrong.length > 2 || new Set(q.wrong).size !== q.wrong.length ||
            q.wrong.some(id => id === q.id || !q.options.includes(id)) || typeof q.correct !== 'boolean' ||
            typeof q.reviewOpened !== 'boolean' ||
            (s.phase === 'question' && (q.correct || q.wrong.length >= 2 || q.outcome !== null)) ||
            (s.phase === 'feedback' && !(q.correct && ['first', 'retry'].includes(q.outcome) || !q.correct && q.wrong.length === 2 && q.outcome === 'review'))) return null;
      } else if (s.question !== null || s.turn !== s.answered) return null;
      if ((s.phase === 'result') !== (s.position === FINISH && s.question === null)) return null;
      return s;
    } catch { return null; }
  }
  const api = { FINISH, SPECIALS, shuffle, create, roll, answer, advance, restore };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BoardEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
