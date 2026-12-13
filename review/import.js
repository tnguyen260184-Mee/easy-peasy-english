(function () {
  'use strict';
  const P = window.EP_IMPORT_PARSER, $ = id => document.getElementById(id);
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIBRARY = 'easy-peasy-review-library-v1', ACTIVE = 'easy-peasy-review-active-v1', DRAFT = 'easy-peasy-review-import-draft-v1';
  let sets = [], active = 'builtin', draft = null, current = 0, busy = false, autosave;
  try {
    const saved = JSON.parse(localStorage.getItem(LIBRARY) || '[]');
    if (Array.isArray(saved)) sets = saved.filter(s => {
      try { return typeof s.id === 'string' && /^set-[a-z0-9]+$/.test(s.id) && s.id === 'set-' + P.hash(JSON.stringify(P.compile(s.draft))); } catch { return false; }
    }).slice(0, 20);
    const selected = localStorage.getItem(ACTIVE);
    if (sets.some(s => s.id === selected)) active = selected;
  } catch { /* The built-in exercises remain usable when local storage is unavailable. */ }
  const activeData = () => active === 'builtin' ? window.EP_REVIEW : P.compile(sets.find(s => s.id === active).draft);
  window.EP_REVIEW_LIBRARY = { activeData, activeId: () => active };
  function status(message, error = false) {
    $('import-status').textContent = message; $('import-status').hidden = !message;
    $('import-status').classList.toggle('error', error);
  }
  function renderLibrary() {
    $('review-set').innerHTML = '<option value="builtin">Bộ có sẵn · 18 bài</option>' + sets.map(s => `<option value="${s.id}">${escape(s.draft.title)} · ${s.draft.questions.filter(q => q.include).length} câu</option>`).join('');
    $('review-set').value = active;
    $('import-edit-set').hidden = active === 'builtin'; $('import-export-set').hidden = active === 'builtin';
  }
  function open() {
    $('import-panel').hidden = false; $('main').hidden = true; document.body.classList.remove('review-working');
    $('import-title').focus(); window.EP_REVIEW_APP?.pause();
  }
  function close() {
    if (busy) return;
    $('import-panel').hidden = true; $('main').hidden = false;
    document.body.classList.toggle('review-working', !$('workspace').hidden);
    $('import-open').focus();
  }
  function activate(id, run = false) {
    active = id; renderLibrary();
    try { localStorage.setItem(ACTIVE, active); } catch { $('storage-note').hidden = false; }
    $('import-panel').hidden = true; $('main').hidden = false;
    window.EP_REVIEW_APP.activate(activeData(), active, run);
  }
  function keepDraft() {
    clearTimeout(autosave);
    autosave = setTimeout(() => { try { localStorage.setItem(DRAFT, JSON.stringify(draft)); } catch { status('Bản nháp chưa được lưu vì bộ nhớ trình duyệt đã đầy hoặc bị chặn. Bạn vẫn có thể sửa trong lần mở này.', true); } }, 350);
  }
  function selected() { return draft?.questions[current]; }
  function counts() {
    const included = draft.questions.filter(q => q.include), missing = included.filter(q => P.validate(q).length).length;
    $('import-count').textContent = `${draft.questions.length} câu nhận diện · ${included.length} câu được chọn`;
    $('import-ready').textContent = missing ? `${missing} câu cần kiểm tra / bổ sung đáp án.` : included.length ? `${included.length} câu đã đủ nội dung và đáp án.` : 'Chọn ít nhất một câu để ôn tập.';
    $('import-apply').disabled = busy || missing > 0 || !included.length;
    $('import-preview').disabled = !selected() || P.validate(selected()).length > 0;
    $('import-question-nav').innerHTML = draft.questions.map((q, i) => {
      const errors = P.validate(q);
      return `<button type="button" data-edit="${i}" class="${errors.length ? 'needs-answer' : ''}" ${i === current ? 'aria-current="true"' : ''}><strong>Câu ${i + 1} · ${escape(P.TYPES[q.type] || 'Chưa rõ')}</strong><small>${!q.include ? 'Bỏ khỏi bộ đề' : errors.length ? 'Cần kiểm tra' : 'Đủ đáp án'}</small></button>`;
    }).join('');
    $('import-question-nav').querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { current = Number(b.dataset.edit); renderEditor(); counts(); });
    if ($('import-validation')) $('import-validation').textContent = selected() ? P.validate(selected()).join('\n') : '';
  }
  function field(label, id, value, hint = '', rows = 3) {
    return `<label for="${id}">${label}${hint ? `<small>${hint}</small>` : ''}</label><textarea id="${id}" rows="${rows}" maxlength="18000">${escape(value)}</textarea>`;
  }
  function renderEditor() {
    const q = selected();
    if (!q) { $('import-editor').innerHTML = '<p class="import-empty">Thêm câu mới hoặc dán nội dung đề để bắt đầu.</p>'; return; }
    let html = `<label><input id="import-include" type="checkbox" ${q.include ? 'checked' : ''}> Dùng câu ${current + 1} trong bộ đề</label><label for="import-type">Dạng câu hỏi</label><select id="import-type">${Object.entries(P.TYPES).map(([v, l]) => `<option value="${v}" ${v === q.type ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    html += field('Nội dung câu hỏi', 'import-prompt', q.prompt, q.type === 'fill' ? 'Dùng ___ cho mỗi chỗ trống. Ví dụ: I ___ from Viet Nam.' : 'Giữ nguyên nội dung đề; có thể sửa nếu nhận diện chưa đúng.');
    html += '<div class="import-fields">';
    if (['choice', 'reading', 'odd', 'phonics'].includes(q.type)) html += field('Các lựa chọn', 'import-options', (q.options || []).join('\n'), 'Mỗi dòng một lựa chọn, không cần A/B/C/D.', 4);
    if (q.type === 'match') html += field('Các cặp nối đúng', 'import-pairs', (q.pairs || []).map(p => p.prompt + ' => ' + p.answer).join('\n'), 'Mỗi dòng: câu hỏi => câu trả lời đúng. Khi luyện tập, vế trả lời được đảo vị trí.', 5);
    else if (q.type === 'fill') html += field('Đáp án cho từng chỗ trống', 'import-answers', (q.blankAnswers || []).map(a => a.join(' || ')).join('\n'), 'Mỗi dòng tương ứng một chỗ trống theo thứ tự. Các đáp án tương đương ngăn bằng ||.', Math.max(2, (q.blankAnswers || []).length));
    else html += field('Đáp án đúng', 'import-answers', (q.answers || []).join(' || '), ['choice', 'reading', 'odd', 'phonics'].includes(q.type) ? 'Nhập đầy đủ nội dung một lựa chọn đúng hoặc chữ cái A, B, C…' : 'Có thể nhập các đáp án tương đương, ngăn bằng ||.', 2);
    if (q.type === 'order') html += field('Các thẻ từ', 'import-tokens', (q.tokens || []).join(' / '), 'Ngăn cách các thẻ bằng /; dấu câu cũng có thể là một thẻ.', 2);
    if (q.type === 'correct') {
      const tokens = q.prompt.trim().split(/\s+/); q.tokens = tokens;
      html += `<label for="import-error-index">Vị trí từ sai</label><select id="import-error-index"><option value="-1">Chọn từ dùng sai…</option>${tokens.map((t, i) => `<option value="${i}" ${q.errorIndex === i ? 'selected' : ''}>${i + 1}. ${escape(t)}</option>`).join('')}</select>`;
    }
    html += field('Đoạn văn / dữ kiện dùng chung (nếu có)', 'import-passage', q.passage || '', 'Phần này hiển thị phía trên câu hỏi.', 3);
    if (q.table) html += field('Bảng dữ kiện', 'import-table', [q.table.headers, ...q.table.rows].map(r => r.join(' | ')).join('\n'), 'Mỗi dòng một hàng, các ô ngăn bằng |. Dòng đầu là tiêu đề cột.', 4);
    html += field('Giải thích sau khi kiểm tra (tùy chọn)', 'import-explanation', q.explanation || '', '', 3);
    html += '</div><p id="import-validation" class="import-validation" role="status"></p><div id="import-question-preview" class="import-preview"></div>';
    if (q.sourceText) html += `<details><summary>Đối chiếu phần văn bản nguồn</summary><pre class="import-original">${escape(q.sourceText)}</pre></details>`;
    $('import-editor').innerHTML = html;
    $('import-include').onchange = () => { q.include = $('import-include').checked; counts(); keepDraft(); };
    $('import-type').onchange = () => {
      q.type = $('import-type').value;
      if (q.type === 'fill') q.blankAnswers ||= Array.from(q.prompt.matchAll(P.blankPattern()), () => []);
      if (q.type === 'match') q.pairs ||= [{ prompt: '', answer: '' }, { prompt: '', answer: '' }];
      if (q.type === 'order') q.tokens ||= q.prompt.split(/\s+\/\s+/);
      if (q.type === 'correct') { q.tokens = q.prompt.trim().split(/\s+/); q.errorIndex ??= -1; }
      renderEditor(); counts(); keepDraft();
    };
    for (const id of ['prompt', 'options', 'answers', 'tokens', 'pairs', 'passage', 'table', 'explanation', 'error-index']) {
      const input = $('import-' + id); if (!input) continue;
      input.addEventListener(id === 'error-index' ? 'change' : 'input', () => {
        q.prompt = $('import-prompt').value;
        q.passage = $('import-passage').value;
        q.explanation = $('import-explanation').value;
        if ($('import-options')) q.options = $('import-options').value.split('\n').map(x => x.trim()).filter(Boolean);
        if ($('import-answers')) {
          if (q.type === 'fill') q.blankAnswers = $('import-answers').value.trim().split('\n').map(P.alternatives);
          else {
            q.answers = P.alternatives($('import-answers').value);
            if (['choice', 'reading', 'odd', 'phonics'].includes(q.type) && q.answers.length === 1 && /^[A-H]$/i.test(q.answers[0])) q.answers = [q.options[q.answers[0].toUpperCase().charCodeAt(0) - 65] || q.answers[0]];
          }
        }
        if ($('import-tokens')) q.tokens = $('import-tokens').value.split(/\s*\/\s*/).map(x => x.trim()).filter(Boolean);
        if ($('import-pairs')) q.pairs = $('import-pairs').value.split('\n').filter(l => l.trim()).map(l => { const [a, ...b] = l.split('=>'); return { prompt: a.trim(), answer: b.join('=>').trim() }; });
        if ($('import-table')) { const rows = $('import-table').value.trim().split('\n').map(r => r.split('|').map(c => c.trim())); q.table = rows.length > 1 ? { headers: rows[0], rows: rows.slice(1) } : null; }
        if (q.type === 'correct') { q.tokens = q.prompt.trim().split(/\s+/); q.errorIndex = Number($('import-error-index').value); if (id === 'prompt') { renderEditor(); } }
        $('import-question-preview').textContent = ''; counts(); keepDraft();
      });
    }
  }
  function showDraft(value) {
    draft = value; current = 0;
    $('import-set-title').value = draft.title;
    $('import-review').hidden = false;
    $('import-warning').textContent = (draft.warnings || ['Hãy đối chiếu nội dung và đáp án với đề gốc trước khi dùng.']).join(' ');
    renderEditor(); counts(); keepDraft();
  }
  function parseText(source) {
    try { showDraft(P.parse($('import-text').value, source || 'Đề đã dán')); status('Đã nhận diện nội dung. Kiểm tra từng câu bên dưới; câu thiếu đáp án sẽ được đánh dấu.'); }
    catch (error) { status(error.message, true); }
  }
  async function loadFile(file) {
    if (busy || !file) return;
    busy = true; $('import-file').disabled = true; $('import-parse').disabled = true; $('import-close').disabled = true; $('import-example').disabled = true;
    if ($('import-apply')) $('import-apply').disabled = true;
    $('import-drop').classList.add('busy'); status('Đang đọc ' + file.name + '…');
    try {
      const result = await window.EP_IMPORT_READER.read(file, message => status(message));
      if (result.draft) { $('import-text').value = ''; showDraft(result.draft); }
      else {
        $('import-text').value = result.text;
        const parsed = P.parse(result.text, file.name);
        if (result.warning) parsed.warnings.unshift(result.warning);
        showDraft(parsed);
      }
      status('Đã đọc ' + file.name + '. Kiểm tra câu hỏi và đáp án trước khi lưu.');
    } catch (error) {
      const known = /tệp|PDF|Word|đề|nội dung|chọn|câu|trang|định dạng|mật khẩu/i.test(error.message);
      status(known ? error.message : 'Không đọc được tệp. Tệp có thể bị lỗi hoặc không đúng định dạng. Hãy xuất lại từ Word/PDF hoặc dán nội dung đề.', true);
    } finally {
      busy = false; $('import-file').disabled = false; $('import-parse').disabled = false; $('import-close').disabled = false; $('import-example').disabled = false;
      $('import-drop').classList.remove('busy'); $('import-file').value = ''; if (draft) counts();
    }
  }
  $('import-open').onclick = () => {
    open();
    if (!draft) { try { const value = JSON.parse(localStorage.getItem(DRAFT)); if (value && Array.isArray(value.questions) && value.questions.length <= 200 && typeof value.title === 'string') { showDraft(value); status('Đã khôi phục bản nháp chưa đưa vào ôn tập.'); } } catch {} }
  };
  $('import-close').onclick = close;
  $('import-edit-set').onclick = () => { showDraft(JSON.parse(JSON.stringify(sets.find(s => s.id === active).draft))); status('Bạn đang sửa một bản sao. Lưu đề sẽ tạo bộ riêng nếu nội dung thay đổi.'); open(); };
  $('review-set').onchange = () => activate($('review-set').value);
  $('import-file').onchange = () => loadFile($('import-file').files[0]);
  const drop = $('import-drop');
  drop.ondragover = e => { e.preventDefault(); if (!busy) drop.classList.add('drag-over'); };
  drop.ondragleave = e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('drag-over'); };
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('drag-over'); if (e.dataTransfer.files.length > 1) { status('Hãy tải từng tệp. Mỗi tệp tạo một bộ đề để bạn dễ kiểm tra.', true); return; } loadFile(e.dataTransfer.files[0]); };
  $('import-parse').onclick = () => parseText();
  $('import-set-title').oninput = () => { if (draft) { draft.title = $('import-set-title').value; keepDraft(); } };
  $('import-add').onclick = () => {
    if (draft.questions.length >= 200) { status('Mỗi bộ tối đa 200 câu.', true); return; }
    draft.questions.push({ id: 'manual-' + draft.questions.length, type: 'choice', prompt: '', options: [], answers: [], passage: '', explanation: '', include: true });
    current = draft.questions.length - 1; renderEditor(); counts(); keepDraft(); $('import-prompt').focus();
  };
  $('import-preview').onclick = () => {
    const q = selected(); if (P.validate(q).length) return;
    const compiled = P.compile({ ...draft, questions: [{ ...q, include: true }] }).questions[0];
    let text = (compiled.passage ? compiled.passage + '\n\n' : '') + q.prompt;
    if (q.options?.length && ['choice', 'reading', 'odd', 'phonics'].includes(q.type)) text += '\n\n' + q.options.map((s, i) => String.fromCharCode(65 + i) + '. ' + s).join('\n');
    if (q.type === 'match') text += '\n\n' + compiled.prompts.map((p, i) => (i + 1) + '. ' + p).join('\n') + '\n\n' + compiled.options.map((p, i) => String.fromCharCode(65 + i) + '. ' + p.text).join('\n');
    if (q.type === 'order') text += '\n\nThẻ từ: ' + q.tokens.join(' / ');
    if (q.table) text += '\n\n' + [q.table.headers, ...q.table.rows].map(r => r.join(' | ')).join('\n');
    $('import-question-preview').textContent = 'BẢN XEM TRƯỚC\n\n' + text + '\n\nCâu này đã đủ dữ liệu để tạo bài tương tác.';
  };
  $('import-apply').onclick = () => {
    try {
      const data = P.compile(draft), id = 'set-' + P.hash(JSON.stringify(data));
      const storedDraft = JSON.parse(JSON.stringify(draft)); storedDraft.questions.forEach(q => { delete q.sourceText; });
      const next = sets.some(s => s.id === id) ? sets : [...sets, { id, draft: storedDraft, createdAt: Date.now() }];
      if (next.length > 20) throw new Error('Đã có 20 bộ đề trên trình duyệt. Hãy tải bản đề để lưu và dùng trình duyệt khác hoặc xóa dữ liệu web khi đã sao lưu.');
      try { localStorage.setItem(LIBRARY, JSON.stringify(next)); } catch { throw new Error('Chưa lưu được đề vì bộ nhớ trình duyệt đầy hoặc bị chặn. Hãy cho phép lưu dữ liệu hoặc dùng tệp nhỏ hơn.'); }
      sets = next; clearTimeout(autosave); try { localStorage.removeItem(DRAFT); } catch {}
      activate(id, true); draft = null; $('import-review').hidden = true;
    } catch (error) { status(error.message, true); }
  };
  $('import-export-set').onclick = () => {
    const set = sets.find(s => s.id === active); if (!set) return;
    const blob = new Blob([JSON.stringify({ format: 'easy-peasy-review', version: 1, draft: set.draft }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = set.draft.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').slice(0, 80) + '.epr.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const example = '# Đề ôn tập của tôi\n\n## Trắc nghiệm\n### Câu 1: Chọn đáp án đúng\nI ___ from Viet Nam.\nA. am\nB. is\nC. are\nĐáp án: A\nGiải thích: Chủ ngữ I đi với am.\n\n## Điền từ\n### Câu 2: Complete the sentence\nShe can ___ a bike.\nĐáp án: ride\n\n## Sắp xếp từ\n### Câu 3: Rearrange the words\nyou / are / Where / from / ?\nĐáp án: Where are you from?\n\n## Nối câu\n### Câu 4: Match\n1. How are you? => I am fine.\n2. What is your name? => My name is Mai.\n\n## Đọc hiểu\n### Câu 5: Read and choose\n> Nam is from Viet Nam. He likes English.\nWhere is Nam from?\nA. Japan\nB. Viet Nam\nĐáp án: B\n';
  $('import-example').onclick = () => { $('import-text').value = example; parseText('Đề mẫu'); };
  renderLibrary();
})();
