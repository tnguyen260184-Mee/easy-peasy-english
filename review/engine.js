(function (root) {
  'use strict';
  const normalize = value => String(value ?? '').normalize('NFKC').replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ').replace(/\s+([?!.,])/g, '$1').toLowerCase();
  function initial(data) {
    return { version: data.version, started: false, cursor: 0, mode: 'all', order: data.questions.map(q => q.id), answers: {}, first: {}, latest: {}, feedback: {}, revealed: {}, sound: true, music: true, volume: 12 };
  }
  function validAnswer(q, value) {
    if (q.type === 'order') return Array.isArray(value) && value.length <= q.tokens.length && new Set(value).size === value.length && value.every(i => Number.isInteger(i) && i >= 0 && i < q.tokens.length);
    if (q.type === 'correct') return value && Number.isInteger(value.token) && value.token >= -1 && value.token < q.tokens.length && typeof value.text === 'string' && value.text.length <= 120;
    return typeof value === 'string' && value.length <= 1200;
  }
  function restore(raw, data) {
    const fresh = initial(data);
    try {
      const s = JSON.parse(raw);
      if (!s || s.version !== data.version || typeof s.started !== 'boolean' || !['all', 'mistakes'].includes(s.mode) || !Array.isArray(s.order) || !s.order.length || new Set(s.order).size !== s.order.length || !s.order.every(id => data.questions.some(q => q.id === id)) || !Number.isInteger(s.cursor) || s.cursor < 0 || s.cursor >= s.order.length) return fresh;
      for (const field of ['answers', 'first', 'latest', 'feedback', 'revealed']) if (!s[field] || typeof s[field] !== 'object' || Array.isArray(s[field])) return fresh;
      // The original 16 exercises keep their IDs and scores when the two picture games are added.
      if (s.mode === 'all' && s.order.join('|') !== fresh.order.join('|')) {
        if (s.order.length === 16 && s.order.join('|') === fresh.order.slice(0,16).join('|')) s.order = [...fresh.order];
        else return fresh;
      }
      for (const q of data.questions) {
        for (const field of ['first', 'latest']) if (s[field][q.id] !== undefined && (!s[field][q.id] || q.parts.some(p => typeof s[field][q.id][p.id] !== 'boolean'))) return fresh;
        for (const p of q.parts) {
          const a = s.answers[q.id]?.[p.id];
          if (a !== undefined && !validAnswer(q, a)) return fresh;
          for (const field of ['first', 'latest']) if (s[field][q.id]?.[p.id] !== undefined && typeof s[field][q.id][p.id] !== 'boolean') return fresh;
        }
        for (const field of ['feedback', 'revealed']) if (s[field][q.id] !== undefined && typeof s[field][q.id] !== 'boolean') return fresh;
      }
      return { ...fresh, ...s, sound: s.sound !== false, music: s.music !== false, volume: Number.isFinite(s.volume) && s.volume >= 0 && s.volume <= 30 ? s.volume : 12 };
    } catch { return fresh; }
  }
  function hasAnswer(q, value) {
    if (!validAnswer(q, value)) return false;
    if (q.type === 'order') return value.length === q.tokens.length;
    if (q.type === 'correct') return value.token >= 0 && !!normalize(value.text);
    return !!normalize(value);
  }
  function evaluate(q, p, value) {
    if (!hasAnswer(q, value)) return false;
    let text = value;
    if (q.type === 'order') text = value.map(i => q.tokens[i]).join(' ');
    if (q.type === 'correct') { if (value.token !== q.errorIndex) return false; text = value.text; }
    return p.answer.some(expected => normalize(text) === normalize(expected));
  }
  function grade(s, q) {
    const answers = s.answers[q.id] || {};
    if (!q.parts.every(p => hasAnswer(q, answers[p.id]))) return false;
    const latest = Object.fromEntries(q.parts.map(p => [p.id, evaluate(q, p, answers[p.id])]));
    s.latest[q.id] = latest;
    if (!s.first[q.id]) s.first[q.id] = { ...latest };
    s.feedback[q.id] = true;
    return true;
  }
  function summary(s, data) {
    let total = 0, checked = 0, correct = 0, nowCorrect = 0, completed = 0;
    const mistakes = [];
    for (const q of data.questions) {
      total += q.parts.length;
      if (q.parts.every(p => typeof s.first[q.id]?.[p.id] === 'boolean')) completed++;
      let wrong = false;
      for (const p of q.parts) {
        if (typeof s.first[q.id]?.[p.id] === 'boolean') checked++;
        if (s.first[q.id]?.[p.id]) correct++;
        if (s.latest[q.id]?.[p.id]) nowCorrect++;
        if (s.latest[q.id]?.[p.id] === false) wrong = true;
      }
      if (wrong) mistakes.push(q.id);
    }
    return { total, checked, correct, nowCorrect, completed, mistakes };
  }
  function progress(s, q) {
    if (s.first[q.id]) return q.parts.some(p => s.latest[q.id]?.[p.id] === false) ? 'missed' : 'done';
    return q.parts.some(p => {
      const v=s.answers[q.id]?.[p.id];
      if(q.type==='order')return Array.isArray(v)&&v.length>0;
      if(q.type==='correct')return v&&(v.token>=0||!!normalize(v.text));
      return hasAnswer(q,v);
    }) ? 'draft' : 'empty';
  }
  function score(s, q) {
    return { max: q.parts.length * 10, first: q.parts.filter(p => s.first[q.id]?.[p.id]).length * 10, latest: q.parts.filter(p => s.latest[q.id]?.[p.id]).length * 10, checked: !!s.first[q.id] };
  }
  function place(s, q, partId, optionId) {
    const p=q.parts.find(p=>p.id===partId);
    if (!['image-drop','match'].includes(q.type) || !p || !q.options.some(o=>o.id===optionId) || s.latest[q.id]?.[partId]===true) return false;
    const other=q.parts.find(p=>p.id!==partId && s.answers[q.id]?.[p.id]===optionId);
    if (other && s.latest[q.id]?.[other.id]===true) return false;
    s.answers[q.id] ||= {};
    if (other) delete s.answers[q.id][other.id];
    s.answers[q.id][partId]=optionId;
    s.feedback[q.id]=false;s.revealed[q.id]=false;
    return true;
  }
  function fresh(data, previous) {
    const s=initial(data);
    for(const key of ['sound','music','volume'])if(previous?.[key]!==undefined)s[key]=previous[key];
    return s;
  }
  function retake(s,q) {
    for(const field of ['answers','first','latest','feedback','revealed'])delete s[field][q.id];
  }
  const api = { normalize, initial, restore, hasAnswer, evaluate, grade, summary, progress, score, place, fresh, retake };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EP_REVIEW_ENGINE = api;
})(typeof window !== 'undefined' ? window : globalThis);
