(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const E = window.BoardEngine;
  const units = window.BOARD_UNITS;
  const wordMap = new Map(units.flatMap(u => u.words.map(w => [w.id, w])));
  let unit, state, rolling = false, generation = 0, reviewWord = null, audioGeneration = 0;
  let speechTimer = null, boardExpandedMobile = false;
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  const speechSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const wordAudio = $('word-audio');
  const audioSupported = Boolean(wordAudio && typeof wordAudio.play === 'function') || speechSupported;
  const music = $('background-music');
  const answerSounds = { correct: $('correct-sound'), wrong: $('wrong-sound') };
  answerSounds.correct.volume = .42;
  answerSounds.wrong.volume = .8;
  let effectActive = false, effectTimer = null, effectGeneration = 0;
  let soundEnabled = true, audioContext = null, speaking = false, musicStarted = false;
  let bgmBuffer = null, bgmSource = null, bgmGain = null, bgmLoadPromise = null;
  let bgmMode = 'pending', bgmPausedForSpeech = false, audioUnlocked = false, wordAudioUnlocked = false;
  const effectNodes = new Set();
  try { soundEnabled = localStorage.getItem('easy-peasy-board-sound') !== 'off'; } catch {}
  function resolveWordAudioUrl(item) {
    if (!item || !item.id) return '';
    const manifestPath = window.EASY_PEASY_AUDIO?.words?.[item.id];
    if (typeof manifestPath === 'string' && manifestPath.trim()) {
      const clean = manifestPath.replace(/^\/+/, '');
      return clean.startsWith('../') ? clean : `../${clean}`;
    }
    return `../audio/words/${encodeURIComponent(item.id)}.mp3`;
  }
  function updateSoundButton() {
    $('sound-toggle').textContent = soundEnabled ? '♫ Âm thanh: Bật' : '♫ Âm thanh: Tắt';
    $('sound-toggle').setAttribute('aria-pressed', String(soundEnabled));
  }
  function getBgmTargetVolume() {
    return speaking ? .015 : effectActive ? .04 : .12;
  }
  function musicVolume() {
    const vol = getBgmTargetVolume();
    if (bgmGain && audioContext) {
      try { bgmGain.gain.setTargetAtTime(vol, audioContext.currentTime, .03); }
      catch { bgmGain.gain.value = vol; }
    }
    music.volume = vol;
  }
  function canPlayMusic() {
    return soundEnabled && !document.hidden && Boolean(state) && $('setup').hidden === true;
  }
  function stopBgmSource() {
    if (!bgmSource) return;
    try { bgmSource.onended = null; bgmSource.stop(0); } catch {}
    try { bgmSource.disconnect(); } catch {}
    bgmSource = null;
  }
  function pauseMusic() {
    stopBgmSource();
    music.pause();
  }
  function ensureAudioContext() {
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!audioContext && Context) {
        audioContext = new Context();
        bgmGain = audioContext.createGain();
        bgmGain.gain.value = getBgmTargetVolume();
        bgmGain.connect(audioContext.destination);
      }
      if (audioContext && (audioContext.state === 'suspended' || audioContext.state === 'interrupted')) {
        audioContext.resume().catch(() => {});
      }
      if (audioContext && !audioUnlocked) {
        audioUnlocked = true;
        const empty = audioContext.createBuffer(1, 1, 22050);
        const src = audioContext.createBufferSource();
        src.buffer = empty;
        src.connect(audioContext.destination);
        src.start(0);
      }
    } catch {
      /* Vocabulary and gameplay remain available without Web Audio. */
      audioContext = null;
      bgmGain = null;
    }
  }
  function unlockWordAudio() {
    if (wordAudioUnlocked || !wordAudio) return;
    wordAudioUnlocked = true;
    try {
      if (!wordAudio.getAttribute('src')) {
        wordAudio.src = SILENT_WAV;
        const p = wordAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (wordAudio.src === SILENT_WAV) {
              wordAudio.pause();
              wordAudio.currentTime = 0;
            }
          }).catch(() => { wordAudioUnlocked = false; });
        }
      }
    } catch { wordAudioUnlocked = false; }
  }
  function loadBgmBuffer() {
    if (bgmBuffer) return Promise.resolve(bgmBuffer);
    if (bgmLoadPromise) return bgmLoadPromise;
    if (!audioContext || location.protocol === 'file:' || typeof fetch !== 'function') {
      bgmMode = 'html';
      return Promise.resolve(null);
    }
    bgmLoadPromise = fetch('Game%20Time%20Fun.mp3')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then(buf => audioContext.decodeAudioData(buf))
      .then(decoded => {
        bgmBuffer = decoded;
        bgmMode = 'webaudio';
        return decoded;
      })
      .catch(() => {
        bgmMode = 'html';
        return null;
      });
    return bgmLoadPromise;
  }
  function startMusic() {
    if (!canPlayMusic()) return;
    musicStarted = true;
    musicVolume();
    if (bgmMode === 'webaudio' && bgmBuffer && audioContext && bgmGain) {
      if (audioContext.state === 'suspended' || audioContext.state === 'interrupted') {
        audioContext.resume().catch(() => {});
      }
      if (!bgmSource) {
        music.pause();
        const src = audioContext.createBufferSource();
        src.buffer = bgmBuffer;
        src.loop = true;
        src.connect(bgmGain);
        src.start(0);
        bgmSource = src;
      }
      return;
    }
    if (bgmMode === 'pending' && audioContext && location.protocol !== 'file:') {
      loadBgmBuffer().then(decoded => {
        if (!canPlayMusic() || !musicStarted) return;
        if (decoded) startMusic();
        else { bgmMode = 'html'; startMusic(); }
      });
      return;
    }
    bgmMode = 'html';
    if (speaking) {
      bgmPausedForSpeech = true;
      music.pause();
      return;
    }
    const promise = music.play();
    if (promise) promise.catch(() => { musicStarted = false; });
  }
  function unlockAudio(options = {}) {
    ensureAudioContext();
    if (!options.skipWordUnlock) unlockWordAudio();
    if (!soundEnabled) return;
    startMusic();
  }
  function effect(correct) {
    if (!soundEnabled) return;
    stopEffects();
    const sound = correct ? answerSounds.correct : answerSounds.wrong;
    const token = effectGeneration;
    effectActive = true; musicVolume();
    const done = () => {
      if (token !== effectGeneration) return;
      clearTimeout(effectTimer); effectActive = false; musicVolume();
    };
    const fallback = () => { if (token !== effectGeneration) return; done(); synthesizedEffect(correct); };
    sound.onended = done;
    sound.onerror = fallback;
    effectTimer = setTimeout(done, 1500);
    try { const playing = sound.play(); if (playing) playing.catch(fallback); } catch { fallback(); }
  }
  function synthesizedEffect(correct) {
    if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;
    const now = audioContext.currentTime;
    const tones = correct ? [523.25, 659.25, 783.99] : [293.66, 246.94];
    tones.forEach((frequency, i) => {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine'; osc.frequency.value = frequency;
      const t = now + i * .12;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(.24, t + .015);
      gain.gain.exponentialRampToValueAtTime(.001, t + .22);
      osc.connect(gain); gain.connect(audioContext.destination);
      effectNodes.add(osc);
      osc.onended = () => { effectNodes.delete(osc); osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + .24);
    });
  }
  function stopEffects() {
    effectGeneration++; clearTimeout(effectTimer);
    Object.values(answerSounds).forEach(sound => { sound.pause(); sound.currentTime = 0; });
    effectNodes.forEach(node => { try { node.stop(); } catch {} }); effectNodes.clear();
    effectActive = false; musicVolume();
  }
  $('sound-toggle').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem('easy-peasy-board-sound', soundEnabled ? 'on' : 'off'); } catch {}
    if (soundEnabled) unlockAudio();
    else { bgmPausedForSpeech = false; pauseMusic(); stopEffects(); }
    updateSoundButton();
  });
  updateSoundButton();
  const key = n => `easy-peasy-board-v1-unit-${n}`;
  const unitSelect = $('unit-select');
  units.forEach(u => {
    const option = document.createElement('option');
    option.value = u.unit;
    option.textContent = `Unit ${u.unit}: ${u.title}`;
    unitSelect.append(option);
  });
  const requested = Number(new URLSearchParams(location.search).get('unit'));
  if (units.some(u => u.unit === requested)) unitSelect.value = requested;
  function storageNotice() {
    $('storage-note').hidden = false;
    $('storage-note').textContent = 'Trình duyệt chưa lưu được ván chơi. Con vẫn chơi được, nhưng ván có thể mất khi đóng trang.';
  }
  function load(u) {
    try { return E.restore(localStorage.getItem(key(u.unit)), u); }
    catch { storageNotice(); return null; }
  }
  function save() {
    try { localStorage.setItem(key(unit.unit), JSON.stringify(state)); }
    catch { storageNotice(); }
  }
  function setListenButtonState(inDialog, isPlaying) {
    const btn = $(inDialog ? 'review-listen' : 'listen');
    if (!btn) return;
    btn.classList.toggle('is-playing', isPlaying);
    if (inDialog) {
      btn.textContent = isPlaying ? '♫ Đang đọc...' : '♫ Nghe từ';
    } else {
      btn.replaceChildren();
      const icon = document.createElement('span');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '♫';
      btn.append(icon, isPlaying ? 'Đang đọc...' : 'Nghe từ');
    }
  }
  function resetListenButtons() {
    setListenButtonState(false, false);
    setListenButtonState(true, false);
  }
  function clearWordAudioHandlers() {
    if (!wordAudio) return;
    wordAudio.onplaying = null;
    wordAudio.onended = null;
    wordAudio.onerror = null;
  }
  function stopSpeech(resumeFallbackBgm = true) {
    audioGeneration++;
    clearTimeout(speechTimer);
    if (wordAudio) {
      clearWordAudioHandlers();
      try { wordAudio.pause(); wordAudio.currentTime = 0; } catch {}
    }
    if (speechSupported && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    speaking = false;
    resetListenButtons();
    musicVolume();
    if (resumeFallbackBgm && bgmPausedForSpeech) {
      bgmPausedForSpeech = false;
      if (canPlayMusic()) startMusic();
    }
  }
  function showScreen(id) {
    ['setup', 'play', 'result'].forEach(name => $(name).hidden = name !== id);
    document.body.dataset.screen = id;
  }
  function setup() {
    generation++;
    rolling = false;
    boardExpandedMobile = false;
    bgmPausedForSpeech = false;
    stopSpeech(false);
    stopEffects();
    pauseMusic(); musicStarted = false;
    if ($('review-dialog').open) $('review-dialog').close();
    const u = units.find(u => u.unit === Number(unitSelect.value));
    const saved = load(u);
    $('unit-description').textContent = `${u.words.length} từ đã học · 20 ô phiêu lưu · Không giới hạn thời gian`;
    $('resume').hidden = !saved || saved.phase === 'result';
    $('saved-info').textContent = saved && saved.phase !== 'result'
      ? `Đã lưu: ô ${saved.position}/${E.FINISH} · ${saved.stars} sao. Bắt đầu mới sẽ thay ván đã lưu của Unit này.` : '';
    showScreen('setup');
  }
  function start(resume) {
    unit = units.find(u => u.unit === Number(unitSelect.value));
    state = resume && load(unit) || E.create(unit);
    save();
    render();
    unlockAudio();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function point(n) {
    const row = Math.floor(n / 4), col = n % 4;
    return { x: 10 + (row % 2 ? 3 - col : col) * 26.6667, y: 9 + row * 20.5 };
  }
  function board(position = state.position) {
    if (!$('board').children.length) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.classList.add('trail'); svg.setAttribute('viewBox', '0 0 1000 1000'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M100 90 H900 C1020 90 1020 295 900 295 H100 C-20 295 -20 500 100 500 H900 C1020 500 1020 705 900 705 H100 C-20 705 -20 910 100 910 H900');
      svg.append(path); $('board').append(svg);
      for (let n = 0; n < E.FINISH; n++) {
        const a = point(n), b = point(n + 1), segment = document.createElementNS(ns, 'path');
        segment.classList.add('trail-progress'); segment.dataset.from = n;
        const x = a.x * 10, y = a.y * 10, bx = b.x * 10, by = b.y * 10;
        const bend = a.x > 50 ? 1020 : -20;
        segment.setAttribute('d', n % 4 === 3 ? `M${x} ${y} C${bend} ${y} ${bend} ${by} ${bx} ${by}` : `M${x} ${y} L${bx} ${by}`);
        svg.append(segment);
      }
    for (let n = 0; n <= E.FINISH; n++) {
      const tile = document.createElement('div');
      tile.className = `tile${E.SPECIALS[n] ? ' special' : ''}${n === 0 || n === E.FINISH ? ' endpoint' : ''}`;
      const p = point(n); tile.style.left = `${p.x}%`; tile.style.top = `${p.y}%`;
      tile.dataset.position = n;
      const number = document.createElement('span');
      number.className = 'tile-number';
      number.textContent = n;
      const icon = document.createElement('span');
      icon.className = 'tile-icon';
      icon.textContent = n === 0 ? '⚑' : n === E.FINISH ? '★' : E.SPECIALS[n] ? (E.SPECIALS[n] > 0 ? '↗' : '↙') : '✦';
      icon.setAttribute('aria-hidden', 'true');
      const caption = document.createElement('span');
      caption.className = 'tile-caption';
      if (n > 0 && n < E.FINISH && !E.SPECIALS[n]) caption.classList.add('direction-arrow');
      caption.textContent = n === 0 ? 'START →' : n === E.FINISH ? 'FINISH' : E.SPECIALS[n] ? (E.SPECIALS[n] > 0 ? 'Tiến 1 ô' : 'Lùi 1 ô') : '→';
      // The arrows follow the winding path rather than the visual column order.
      if (n > 0 && n < E.FINISH && !E.SPECIALS[n]) caption.textContent = n % 4 === 3 ? '↓' : Math.floor(n / 4) % 2 ? '←' : '→';
      tile.append(number, icon, caption);
      $('board').append(tile);
    }
      const walker = document.createElement('div'); walker.id = 'board-walker'; walker.className = 'board-walker'; walker.setAttribute('aria-hidden', 'true');
      const pawn = document.createElement('img'); pawn.className = 'pawn'; pawn.src = '../images/buddy/buddy-wave.png'; pawn.alt = ''; walker.append(pawn); $('board').append(walker);
    }
    $('board').querySelectorAll('.tile').forEach(tile => {
      const n = Number(tile.dataset.position);
      tile.classList.toggle('visited', n <= Math.max(position, state.furthestPosition || 0)); tile.classList.toggle('active', n === position);
      tile.setAttribute('aria-label', n === position ? `Buddy đang ở ô ${n}` : `Ô ${n}`);
      if (n === position) tile.setAttribute('aria-current', 'step'); else tile.removeAttribute('aria-current');
    });
    $('board').querySelectorAll('.trail-progress').forEach(segment => {
      segment.classList.toggle('traveled', Number(segment.dataset.from) < Math.max(position, state.furthestPosition || 0));
    });
    const p = point(position), walker = $('board-walker');
    walker.style.left = `${p.x}%`; walker.style.top = `${p.y}%`;
    walker.classList.toggle('walking', rolling);
  }
  function render() {
    if (state.phase === 'result') { results(); return; }
    showScreen('play');
    $('play-unit').textContent = `Unit ${unit.unit} · ${unit.title}`;
    $('position-label').textContent = `Ô ${state.position} / ${E.FINISH}`;
    $('stars').textContent = `★ ${state.stars} sao`;
    $('answered').textContent = `${state.answered} câu đã ôn`;
    const inChallenge = state.phase === 'question' || state.phase === 'feedback';
    if (!inChallenge) boardExpandedMobile = false;
    const collapsed = inChallenge && !boardExpandedMobile;
    $('compact-status').textContent = `Ô ${state.position}/${E.FINISH} · ★ ${state.stars} sao`;
    $('mini-progress-fill').style.width = `${Math.round((state.position / E.FINISH) * 100)}%`;
    $('board-compact-bar').hidden = !inChallenge;
    $('board-panel').classList.toggle('is-collapsed', collapsed);
    $('toggle-board').textContent = collapsed ? 'Xem bản đồ' : 'Thu gọn';
    $('toggle-board').setAttribute('aria-expanded', String(!collapsed));
    $('dice').textContent = ['⚀', '⚁', '⚂'][(state.lastRoll || 1) - 1];
    $('dice').classList.toggle('rolling', rolling);
    $('roll').disabled = state.phase !== 'idle' || rolling;
    $('choose-again').disabled = rolling;
    $('roll-message').textContent = rolling ? 'Xúc xắc đang lăn…' : state.lastRoll
      ? `Con tung được ${state.lastRoll}.${state.special ? (state.special > 0 ? ' May mắn! Tiến thêm 1 ô.' : 'Đường vòng! Lùi 1 ô.') : ''} ${state.phase === 'idle' ? 'Tung tiếp nhé!' : 'Cùng làm thử thách nào!'}`
      : 'Buddy đang chờ con ở vạch xuất phát.';
    board();
    $('waiting').hidden = !!state.question;
    $('question').hidden = !state.question;
    if (!state.question) return;
    const q = state.question, w = wordMap.get(q.id);
    $('question-type').textContent = q.mode === 'picture' ? 'THỬ THÁCH NHÌN TRANH' : 'THỬ THÁCH LẮNG NGHE';
    $('question-title').textContent = q.mode === 'picture' ? 'Tranh này là từ nào?' : 'Con nghe được từ nào?';
    $('question-image').hidden = q.mode !== 'picture';
    $('listen').hidden = q.mode !== 'listen';
    const promptMedia = $('question-image').parentElement;
    promptMedia.classList.toggle('is-listen', q.mode === 'listen');
    promptMedia.classList.toggle('is-picture', q.mode === 'picture');
    if (q.mode === 'picture') $('question-image').src = w.image;
    else $('question-image').removeAttribute('src');
    if (!speaking) resetListenButtons();
    $('audio-note').textContent = q.mode === 'listen' ? 'Bấm “Nghe từ”. Con có thể nghe nhiều lần.' : !audioSupported ? 'Trình duyệt chưa hỗ trợ đọc từ. Mình chơi nhìn tranh nhé!' : '';
    $('options').replaceChildren();
    q.options.forEach((id, i) => {
      const button = document.createElement('button');
      const wrong = q.wrong.includes(id), correct = state.phase === 'feedback' && id === q.id;
      button.className = `option${wrong ? ' wrong' : ''}${correct ? ' correct' : ''}`;
      button.disabled = wrong || state.phase !== 'question';
      const letter = document.createElement('span');
      letter.className = 'letter'; letter.textContent = 'ABC'[i]; letter.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.lang = 'en'; text.textContent = wordMap.get(id).word;
      button.append(letter, text);
      if (wrong || correct) {
        const mark = document.createElement('span'); mark.textContent = correct ? ' ✓' : ' ×'; mark.setAttribute('aria-hidden', 'true'); button.append(mark);
      }
      button.addEventListener('click', () => choose(id));
      $('options').append(button);
    });
    $('feedback').className = 'feedback';
    if (q.correct) {
      $('feedback').classList.add('success');
      $('feedback').textContent = q.outcome === 'first' ? `Chính xác! ${w.word} — ${w.meaning}. Con nhận được 1 sao!` : `Con nhớ lại được rồi! ${w.word} — ${w.meaning}. Tiếp tục nhé!`;
    } else if (q.wrong.length) {
      $('feedback').textContent = state.phase === 'question'
        ? `Chưa đúng rồi. Con xem lại bài số ${unit.unit} — ${unit.title} nhé! Con còn một lần thử.`
        : `Mình cùng ôn lại nhé! ${w.word} — ${w.meaning}. Từ này ở bài số ${unit.unit} — ${unit.title}.`;
    } else $('feedback').textContent = '';
    $('review').hidden = !q.wrong.length;
    $('next').hidden = state.phase !== 'feedback';
    $('next').textContent = state.position === E.FINISH ? 'Về đích! →' : 'Tiếp tục →';
  }
  function choose(id) {
    if (rolling) return;
    unlockAudio();
    const outcome = E.answer(state, id);
    if (!outcome) return;
    stopSpeech(); effect(outcome !== 'wrong'); save(); render();
    if (state.question.outcome === 'review') openReview(state.question.id, true);
    else if (state.phase === 'feedback') $('next').focus({ preventScroll: true });
    else $('review').focus({ preventScroll: true });
  }
  function openReview(id, inGame = false) {
    stopSpeech();
    reviewWord = wordMap.get(id);
    const u = units.find(u => u.words.some(w => w.id === id));
    if (inGame && state.question) { state.question.reviewOpened = true; save(); }
    $('review-unit').textContent = `XEM LẠI BÀI SỐ ${u.unit} · ${u.title}`;
    $('review-image').src = reviewWord.image;
    $('review-title').textContent = reviewWord.word;
    $('review-pron').textContent = reviewWord.pron;
    $('review-meaning').textContent = reviewWord.meaning;
    $('review-example').textContent = reviewWord.example;
    $('review-listen').disabled = !audioSupported;
    $('review-audio-note').textContent = audioSupported ? '' : 'Trình duyệt này chưa hỗ trợ đọc từ.';
    $('return-to-game').textContent = state.phase === 'result' ? 'Quay lại kết quả →' : 'Quay lại trò chơi →';
    $('review-dialog').showModal();
  }
  function closeReview() { stopSpeech(); $('review-dialog').close(); }
  function speak(item, inDialog = false) {
    const wordObj = typeof item === 'string' ? { id: '', word: item } : item;
    if (!wordObj || !wordObj.word) return;
    stopSpeech(false);
    const note = $(inDialog ? 'review-audio-note' : 'audio-note');
    unlockAudio({ skipWordUnlock: true });
    speaking = true;
    if (bgmMode === 'html' && (!music.paused || musicStarted)) {
      bgmPausedForSpeech = true;
      music.pause();
    }
    musicVolume();
    const token = audioGeneration;
    let fallbackTriggered = false;
    const finishSpeech = () => {
      speaking = false;
      resetListenButtons();
      musicVolume();
      if (bgmPausedForSpeech) {
        bgmPausedForSpeech = false;
        if (canPlayMusic()) startMusic();
      }
    };
    const fail = () => {
      if (token !== audioGeneration) return;
      clearTimeout(speechTimer);
      clearWordAudioHandlers();
      finishSpeech();
      note.textContent = 'Chưa phát được âm thanh. Con kiểm tra âm lượng hoặc thử trình duyệt khác nhé.';
      if (!inDialog && state.question?.mode === 'listen') {
        const button = document.createElement('button');
        button.textContent = 'Đổi câu này sang nhìn tranh'; button.className = 'secondary';
        button.addEventListener('click', () => { stopSpeech(); state.question.mode = 'picture'; save(); render(); });
        note.append(document.createElement('br'), button);
      }
    };
    const fallbackToTts = () => {
      if (token !== audioGeneration || fallbackTriggered) return;
      fallbackTriggered = true;
      clearTimeout(speechTimer);
      clearWordAudioHandlers();
      try { wordAudio?.pause(); } catch {}
      if (!speechSupported) { fail(); return; }
      const utterance = new SpeechSynthesisUtterance(wordObj.word);
      utterance.lang = 'en-GB'; utterance.rate = .82;
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.lang === 'en-GB') || voices.find(v => v.lang.startsWith('en'));
      if (voice) utterance.voice = voice;
      utterance.onstart = () => {
        if (token !== audioGeneration) return;
        clearTimeout(speechTimer);
        setListenButtonState(inDialog, true);
        note.textContent = 'Đang đọc… Con lắng nghe nhé!';
      };
      utterance.onend = () => {
        if (token !== audioGeneration) return;
        clearTimeout(speechTimer);
        finishSpeech();
        note.textContent = 'Con có thể bấm nghe lại bất cứ lúc nào.';
      };
      utterance.onerror = fail;
      note.textContent = 'Đang chuẩn bị âm thanh…';
      speechTimer = setTimeout(fail, 8000);
      if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
      try { window.speechSynthesis.speak(utterance); } catch { fail(); }
    };
    const mp3Url = resolveWordAudioUrl(wordObj);
    if (!wordAudio || typeof wordAudio.play !== 'function' || !mp3Url) {
      fallbackToTts();
      return;
    }
    note.textContent = 'Đang chuẩn bị âm thanh…';
    wordAudio.onplaying = () => {
      if (token !== audioGeneration) return;
      clearTimeout(speechTimer);
      setListenButtonState(inDialog, true);
      note.textContent = 'Đang đọc… Con lắng nghe nhé!';
      speechTimer = setTimeout(() => {
        if (token === audioGeneration) {
          finishSpeech();
          note.textContent = 'Con có thể bấm nghe lại bất cứ lúc nào.';
        }
      }, 10000);
    };
    wordAudio.onended = () => {
      if (token !== audioGeneration) return;
      clearTimeout(speechTimer);
      clearWordAudioHandlers();
      finishSpeech();
      note.textContent = 'Con có thể bấm nghe lại bất cứ lúc nào.';
    };
    wordAudio.onerror = () => {
      if (token !== audioGeneration) return;
      clearTimeout(speechTimer);
      fallbackToTts();
    };
    speechTimer = setTimeout(() => {
      if (token === audioGeneration) fallbackToTts();
    }, 6000);
    try {
      wordAudio.src = mp3Url;
      wordAudioUnlocked = true;
      const playPromise = wordAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (token === audioGeneration) {
            clearTimeout(speechTimer);
            fallbackToTts();
          }
        });
      }
    } catch {
      clearTimeout(speechTimer);
      fallbackToTts();
    }
  }
  function results() {
    stopSpeech(); showScreen('result');
    $('result-summary').textContent = `Unit ${unit.unit} · ${unit.title}. Con đã ôn ${state.answered} câu và nhận ${state.stars} sao cho những câu đúng ngay lần đầu!`;
    const needsReview = [...new Set(state.history.filter(h => h.mistakes || h.helped).map(h => h.id))];
    $('review-list').replaceChildren();
    const title = document.createElement('h2');
    title.textContent = needsReview.length ? `${needsReview.length} từ mình cùng ôn thêm` : 'Con trả lời đúng ngay tất cả các câu!';
    $('review-list').append(title);
    needsReview.forEach(id => {
      const w = wordMap.get(id), row = document.createElement('div'); row.className = 'review-item';
      const text = document.createElement('div'), name = document.createElement('b'), detail = document.createElement('small');
      name.textContent = w.word; name.lang = 'en'; detail.textContent = `Bài số ${unit.unit} · ${w.meaning}`;
      text.append(name, detail);
      const button = document.createElement('button'); button.className = 'secondary'; button.textContent = 'Ôn từ này';
      button.addEventListener('click', () => openReview(id)); row.append(text, button); $('review-list').append(row);
    });
  }
  $('roll').addEventListener('click', () => {
    if (rolling || state.phase !== 'idle') return;
    unlockAudio();
    rolling = true; const token = generation;
    render();
    setTimeout(() => {
      if (token !== generation) return;
      const from = state.position;
      E.roll(state, unit, Math.random, audioSupported);
      save();
      const landing = Math.min(E.FINISH, from + state.lastRoll);
      const steps = Array.from({length: landing - from}, (_, i) => from + i + 1);
      if (state.special) steps.push(state.position);
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const hop = i => {
        if (token !== generation) return;
        if (i < steps.length) { board(steps[i]); setTimeout(() => hop(i + 1), reduced ? 0 : 210); return; }
        rolling = false; boardExpandedMobile = false; render();
        if (matchMedia('(max-width: 650px)').matches) window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
      // Move keyboard focus into the new question without revealing its answer.
      (state.question.mode === 'listen' ? $('listen') : $('options').firstElementChild).focus({ preventScroll: true });
      };
      hop(0);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
  });
  $('next').addEventListener('click', () => { if (E.advance(state)) { stopSpeech(); save(); render(); if (state.phase === 'idle') $('roll').focus(); else $('replay').focus(); } });
  $('start').addEventListener('click', () => start(false));
  $('resume').addEventListener('click', () => start(true));
  unitSelect.addEventListener('change', setup);
  $('choose-again').addEventListener('click', setup);
  $('result-units').addEventListener('click', setup);
  $('replay').addEventListener('click', () => start(false));
  $('review').addEventListener('click', () => openReview(state.question.id, true));
  $('close-review').addEventListener('click', closeReview);
  $('return-to-game').addEventListener('click', closeReview);
  $('review-dialog').addEventListener('close', stopSpeech);
  $('toggle-board').addEventListener('click', () => {
    boardExpandedMobile = !boardExpandedMobile;
    render();
  });
  $('listen').addEventListener('click', () => speak(wordMap.get(state.question.id)));
  $('review-listen').addEventListener('click', () => speak(reviewWord, true));
  $('question-image').addEventListener('error', () => { $('audio-note').textContent = 'Tranh chưa tải được. Con thử tải lại trang để giữ lượt chơi nhé.'; });
  window.addEventListener('pagehide', () => { bgmPausedForSpeech = false; stopSpeech(false); pauseMusic(); stopEffects(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { bgmPausedForSpeech = false; stopSpeech(false); pauseMusic(); stopEffects(); }
    else if (musicStarted) startMusic();
  });
  setup();
})();
