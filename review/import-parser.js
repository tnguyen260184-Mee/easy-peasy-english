(function (root) {
  'use strict';
  const TYPES = { choice: 'Trắc nghiệm', fill: 'Điền từ', order: 'Sắp xếp từ', match: 'Nối câu', correct: 'Sửa lỗi sai', reading: 'Đọc hiểu', odd: 'Từ khác loại', phonics: 'Ngữ âm', short: 'Trả lời ngắn' };
  const LIMITS = { bytes: 20 * 1024 * 1024, text: 400000, questions: 200, pages: 100 };
  const norm = s => String(s ?? '').normalize('NFKC').replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ').toLowerCase();
  const clean = s => String(s ?? '').replace(/\*\*|`/g, '').replace(/\*([^*\n]+)\*/g, '$1').replace(/<[^>]*>/g, '').replace(/^\s*>\s?/gm, '').trim();
  const unquote = s => clean(s).replace(/^["“]|["”]$/g, '').trim();
  const alternatives = s => clean(s).replace(/\s*\((?:hoặc|or)\s+([^)]*)\)/gi, ' || $1').split(/\s*\|\|\s*/).map(x => x.trim()).filter(Boolean);
  const numbered = s => clean(s).replace(/^(?:(?:câu|question|q)\s*)?\d+(?:\.\d+)*[.):\-]?\s*/i, '').trim();
  const blankPattern = () => /(?:_{2,}|\.{3,}|…+)(?:[ \t]+(?:_{2,}|\.{3,}|…+))*/g;
  function splitAnswer(block) {
    const lines = block.split('\n');
    const at = lines.findIndex(l => /^(?:\s*[-*]\s*)?(?:\*\*)?(?:đáp án|answers?|answer key|key)\s*(?:\*\*)?\s*[:：]/i.test(l.trim()));
    if (at < 0) return { body: block, key: '', explanation: '' };
    const tail = lines.slice(at).join('\n');
    const explanation = tail.match(/(?:giải thích[^:\n]*|explanations?)\s*(?:\*\*)?\s*[:：]([\s\S]*?)(?=\n\s*[-*]?\s*(?:\*\*)?(?:chỉ dẫn|ôn tập|review)|$)/i);
    return { body: lines.slice(0, at).join('\n'), key: clean(tail.split(/giải thích|explanation|dịch nghĩa|chỉ dẫn/i)[0].replace(/^[^:：]*[:：]/, '')).replace(/(?:\n\s*[-*]\s*)+$/, ''), explanation: explanation ? clean(explanation[1]).slice(0, 3000) : '' };
  }
  function keyEntries(key) {
    const entries = {};
    // The same numbering occurs in answer tables, inline keys, and separate answer lists.
    const markers = [...key.matchAll(/(?:^|[\n|;]|\s(?=\d+[.)]\s*[A-H]\b))\s*(?:[-*]\s*)?(\d+(?:\.\d+)*)\s*[.):\-]\s*/g)];
    markers.forEach((m, i) => { entries[m[1]] = clean(key.slice(m.index + m[0].length, markers[i + 1]?.index ?? key.length)).replace(/[|;]\s*$/, '').trim(); });
    if (!Object.keys(entries).length) {
      for (const m of key.matchAll(/(?:^|\s)(\d+)\s*[.)\-]\s*([A-H])(?=\s|$)/gi)) entries[m[1]] = m[2];
    }
    return entries;
  }
  function answerTexts(value) {
    const s = clean(value).replace(/^[-*]\s*/, '').trim();
    if (!s) return [];
    return alternatives(s);
  }
  function choiceAnswer(value, options) {
    const s = clean(value), letter = s.match(/^([A-H])[.)\s]*(?:\(|\s|$)/i) || s.match(/^([A-H])$/i);
    if (letter && options[letter[1].toUpperCase().charCodeAt(0) - 65]) return [options[letter[1].toUpperCase().charCodeAt(0) - 65]];
    if (/^(true|t|đúng)(?:\s|\(|$)/i.test(s)) return ['True'];
    if (/^(false|f|sai)(?:\s|\(|$)/i.test(s)) return ['False'];
    const exact = options.find(o => norm(o) === norm(s));
    return exact ? [exact] : [];
  }
  function extractChoices(body) {
    const options = [];
    // Split inline choices only at whitespace followed by an option label.
    const expanded = clean(body).replace(/^\s*[-*]\s+/gm, '').replace(/[ \t]+([A-H][.)])\s+/g, '\n$1 ');
    const kept = [];
    for (const line of expanded.split('\n')) {
      const m = line.trim().replace(/^[-*]\s*/, '').match(/^([A-H])[.)]\s*(.+)$/i);
      if (m && m[1].toUpperCase().charCodeAt(0) - 65 === options.length) options.push(m[2].trim());
      else kept.push(line);
    }
    return { options, prompt: kept.join('\n').trim() };
  }
  function tableFrom(body) {
    const rows = body.split('\n').filter(l => /^\s*\|.*\|\s*$/.test(l)).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(clean));
    const useful = rows.filter(r => !r.every(c => /^:?-{2,}:?$/.test(c)));
    return useful.length >= 2 ? { headers: useful[0], rows: useful.slice(1) } : null;
  }
  function item(type, prompt, key, extra) {
    return { type, prompt: unquote(prompt), answers: answerTexts(key), options: [], passage: '', explanation: '', include: true, ...extra };
  }
  function parseBlock(body, key, context, explanation) {
    body = body.trim();
    const hint = norm(context + '\n' + body), entries = keyEntries(key), table = tableFrom(body);
    const common = { explanation, sourceText: [context, body, key ? 'Đáp án: ' + key : ''].join('\n').slice(0, 18000) };
    const passageLines = body.split('\n').filter(l => /^\s*>/.test(l));
    const passage = passageLines.map(unquote).join('\n');
    const content = body.split('\n').filter(l => !/^\s*>/.test(l) && !/^\s*\|/.test(l)).join('\n').trim();
    const isMatch = /nối|ghép câu|match/.test(hint);
    if (isMatch && table && table.headers.length === 2 && table.rows.every(r => r.length === 2)) {
      const left = table.rows.map(r => numbered(r[0])), right = table.rows.map(r => r[1].replace(/^[a-z][.)]\s*/i, ''));
      const pairs = left.map((p, i) => {
        const m = key.match(new RegExp('(?:^|[\\s|;])' + (i + 1) + '\\s*[-–:=]\\s*([a-z])', 'i'));
        return { prompt: p, answer: m ? right[m[1].toLowerCase().charCodeAt(0) - 97] || '' : '' };
      });
      return [item('match', context || 'Nối câu hỏi với câu trả lời', '', { ...common, pairs, options: right })];
    }
    if (isMatch && content.includes('=>')) {
      const pairs = content.split('\n').filter(l => l.includes('=>')).map(l => { const [a, ...b] = l.split('=>'); return { prompt: numbered(a), answer: clean(b.join('=>')) }; });
      return [item('match', context || 'Nối các cặp phù hợp', '', { ...common, pairs, options: pairs.map(p => p.answer) })];
    }
    if (/sắp xếp|unscramble|reorder|rearrange/.test(hint)) {
      const tokenLine = content.split('\n').find(l => l.includes(' / ') || l.includes(' | ')) || content;
      return [item('order', tokenLine, key.replace(/^\s*1[.)]\s*/, ''), { ...common, tokens: clean(tokenLine).split(/\s+[\/|]\s+/).map(unquote).filter(Boolean) })];
    }
    if (/sửa lỗi|sửa lại|correct the mistake|find.*mistake/.test(hint)) {
      const wrong = key.match(/(?:từ sai|wrong word)\s*:\s*([^\n(]+)/i), right = key.match(/(?:sửa lại|correction|correct word)\s*:\s*([^\n]+)/i);
      const sentence = unquote(content), tokens = sentence.split(/\s+/);
      return [item('correct', sentence, right?.[1] || '', { ...common, tokens, errorIndex: wrong ? tokens.findIndex(t => norm(t.replace(/[.,?!]$/g, '')) === norm(wrong[1])) : -1 })];
    }
    const lines = content.split('\n');
    const starts = [];
    lines.forEach((l, i) => { if (/^\s*(?:\*\*)?(?:(?:câu|question|q)\s*)?\d+[.):]\s+/i.test(l)) starts.push(i); });
    const chunks = starts.length ? starts.map((pos, i) => ({ number: clean(lines[pos]).match(/\d+/)[0], text: [numbered(lines[pos]), ...lines.slice(pos + 1, starts[i + 1] ?? lines.length)].join('\n') })) : [{ number: '1', text: content }];
    const intro = starts.length ? clean(lines.slice(0, starts[0]).join('\n')) : '';
    return chunks.filter(c => clean(c.text)).map((c, i) => {
      const v = entries[c.number] || (!Object.keys(entries).length || chunks.length === 1 ? key : '');
      const { options, prompt } = extractChoices(c.text);
      const extra = { ...common, passage: passage || (/đọc|reading/.test(hint) ? intro : ''), table };
      if (options.length >= 2) {
        const type = /ngữ âm|phonics|phát âm/.test(hint) ? 'phonics' : /khác loại|odd one/.test(hint) ? 'odd' : extra.passage ? 'reading' : 'choice';
        return item(type, prompt || context, '', { ...extra, options, answers: choiceAnswer(v, options) });
      }
      if (/true|false|đúng.*sai/.test(hint)) return item('reading', prompt.replace(/^khẳng định\s*\d+\s*:\s*/i, ''), '', { ...extra, options: ['True', 'False'], answers: choiceAnswer(v, ['True', 'False']) });
      if (blankPattern().test(prompt)) {
        const count = [...prompt.matchAll(blankPattern())].length;
        let answers = count === 1 ? [answerTexts(v)] : clean(v).split(/\s*\|\s*|,\s*/).map(s => alternatives(s.replace(/\s*\(vị trí[^)]*\)/g, '')));
        // Never silently truncate an ambiguous multi-blank key.
        if (answers.length !== count) answers = Array.from({ length: count }, () => []);
        return item('fill', unquote(prompt), '', { ...extra, blankAnswers: answers });
      }
      return item('short', unquote(prompt || context), v, extra);
    });
  }
  function parse(text, source = 'Đề ôn tập') {
    if (typeof text !== 'string' || text.length > LIMITS.text) throw new Error('Nội dung quá dài. Hãy chia đề thành các tệp nhỏ hơn (tối đa 400.000 ký tự).');
    text = text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trim();
    if (!text) throw new Error('Không tìm thấy chữ trong tệp. Với PDF scan/ảnh, hãy nhận dạng chữ (OCR) rồi tải lại, hoặc dán nội dung đề.');
    const title = clean(text.match(/^#\s+(.+)$/m)?.[1] || source.replace(/\.[^.]+$/, '')).slice(0, 180);
    const questions = [], warnings = [];
    const explicit = /^\s*#{2,6}\s*(?:câu|question|q)\s+\d+(?:\.\d+)*\s*[:.)-]/im.test(text);
    if (explicit) {
      let context = '', block = null;
      const finish = () => { if (!block) return; const split = splitAnswer(block.lines.join('\n')); questions.push(...parseBlock(split.body, split.key, context + '\n' + block.title, split.explanation)); block = null; };
      for (const line of text.split('\n')) {
        if (/^\s*#{2,6}\s*(?:câu|question|q)\s+\d/i.test(line)) { finish(); block = { title: clean(line.replace(/^\s*#+\s*/, '')), lines: [] }; }
        else if (/^\s*#{1,2}\s+/.test(line)) { finish(); context = clean(line.replace(/^\s*#+\s*/, '')); }
        else if (block && !/^\s*---+\s*$/.test(line)) block.lines.push(line);
      }
      finish();
    } else {
      // Plain Word/PDF: carry section instructions into each numbered question.
      const sourceLines = text.split('\n');
      let globalAt = -1, seenQuestions = 0;
      sourceLines.forEach((line, i) => {
        const plain = clean(line).replace(/^#+\s*/, '').replace(/^[-*]\s*/, '');
        if (/^(?:(?:câu|question|q)\s*)?\d+(?:\.\d+)*[.):]\s+/i.test(plain)) seenQuestions++;
        if ((seenQuestions > 1 && /^(?:đáp án|answers?|answer key)\s*[:：]?\s*$/i.test(plain)) || /^(?:đáp án|answers?|answer key)\s*[:：]\s*1\s*[.):\-]/i.test(plain)) globalAt = i;
      });
      const split = globalAt < 0 ? { body: text, key: '' } : {
        body: sourceLines.slice(0, globalAt).join('\n'),
        key: clean(sourceLines.slice(globalAt).join('\n').replace(/^[^\n:：]*[:：]?\s*\n?/, ''))
      };
      const globalKeys = keyEntries(split.key);
      let context = '', passage = '', block = null;
      const finish = () => { if (!block) return; const local = splitAnswer(block.lines.join('\n')); const key = local.key || globalKeys[block.number] || ''; questions.push(...parseBlock(local.body, key, context, local.explanation)); block = null; };
      for (const original of split.body.split('\n')) {
        const line = original.trim(), plain = clean(line).replace(/^#+\s*/, '');
        const start = plain.match(/^(?:(?:câu|question|q)\s*)?(\d+(?:\.\d+)*)[.):]\s+(.+)/i);
        if (/^#{1,6}\s+/.test(line) || /^(?:[IVX]+[.)]|(?:phần|part|exercise|bài|dạng)\s+\d+)\s*[:.)-]?\s*/i.test(plain)) { finish(); context = plain; passage = ''; }
        else if (start) { finish(); block = { number: start[1], lines: [...(passage ? [passage] : []), start[2]] }; }
        else if (/^>/.test(line)) { if (block) block.lines.push(line); else passage += (passage ? '\n' : '') + line; }
        else if (block) block.lines.push(original);
        else if (plain && !/^---+$/.test(plain)) {
          if (/đọc|read/.test(norm(context)) && !/^(read|đọc|choose|chọn)/i.test(plain)) passage += (passage ? '\n' : '') + '> ' + plain;
          else context += '\n' + plain;
        }
      }
      finish();
      if (!questions.length && split.body.trim()) questions.push(...parseBlock(split.body, split.key, context, split.explanation));
    }
    if (questions.length > LIMITS.questions) throw new Error('Đề có hơn 200 câu. Hãy chia thành các bộ nhỏ hơn.');
    questions.forEach((q, i) => { q.id = 'i' + (i + 1); });
    if (!questions.length) warnings.push('Chưa nhận diện được câu hỏi. Hãy sửa nội dung hoặc thêm câu thủ công.');
    warnings.push('Hãy đối chiếu nội dung và đáp án với đề gốc trước khi đưa vào ôn tập. Ảnh, phần gạch chân và bố cục nhiều cột cần kiểm tra riêng.');
    return { title, source, questions, warnings };
  }
  function validate(item) {
    const errors = [];
    if (!TYPES[item.type]) errors.push('Chọn dạng câu hỏi.');
    if (!item.prompt?.trim()) errors.push('Thiếu nội dung câu hỏi.');
    if (item.prompt?.length > 18000 || item.passage?.length > 18000) errors.push('Nội dung một câu quá dài.');
    if (item.type === 'match') {
      if (!item.pairs?.length || item.pairs.length > 20 || item.pairs.some(p => !p.prompt?.trim() || !p.answer?.trim())) errors.push('Điền đủ hai vế của từng cặp nối (tối đa 20 cặp).');
      if (new Set(item.pairs?.map(p => norm(p.answer))).size !== item.pairs?.length) errors.push('Các vế trả lời của bài nối cần khác nhau.');
    } else if (item.type === 'fill') {
      const count = [...item.prompt.matchAll(blankPattern())].length;
      if (!count || count > 20) errors.push('Dùng ___ cho mỗi chỗ trống (tối đa 20).');
      if (item.blankAnswers?.length !== count || item.blankAnswers?.some(a => !a.length || a.some(v => !v.trim()))) errors.push('Bổ sung đáp án cho từng chỗ trống, mỗi dòng một chỗ.');
    } else {
      if (!item.answers?.length || item.answers.some(v => !v.trim())) errors.push('Thiếu đáp án.');
      if (['choice', 'reading', 'odd', 'phonics'].includes(item.type)) {
        if (!item.options || item.options.length < 2 || item.options.length > 8 || item.options.some(v => !v.trim())) errors.push('Cần từ 2 đến 8 lựa chọn.');
        if (new Set(item.options?.map(norm)).size !== item.options?.length) errors.push('Các lựa chọn cần khác nhau.');
        if (item.answers?.length !== 1 || !item.options?.some(o => norm(o) === norm(item.answers?.[0]))) errors.push('Đáp án phải trùng với một lựa chọn.');
      }
      if (item.type === 'order') {
        if (!item.tokens?.length || item.tokens.length > 60) errors.push('Nhập các thẻ từ, ngăn cách bằng / (tối đa 60).');
        const signature = s => (String(s).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*|[^\s\p{L}\p{N}]/gu) || []).map(norm).sort().join('|');
        if (item.answers?.some(a => signature(a) !== signature(item.tokens.join(' ')))) errors.push('Đáp án phải dùng đủ và đúng các thẻ từ đã cho.');
      }
      if (item.type === 'correct' && (!Number.isInteger(item.errorIndex) || item.errorIndex < 0 || item.errorIndex >= item.tokens?.length)) errors.push('Chọn vị trí từ sai trong câu.');
    }
    const allAnswers = item.type === 'fill' ? item.blankAnswers?.flat() : item.type === 'match' ? item.pairs?.map(p => p.answer) : item.answers;
    if (allAnswers?.some(a => a.length > (item.type === 'correct' ? 120 : 1200))) errors.push('Đáp án quá dài.');
    return errors;
  }
  function compile(draft) {
    const selected = draft.questions.filter(q => q.include);
    if (!selected.length) throw new Error('Chọn ít nhất một câu hỏi.');
    if (selected.length > LIMITS.questions) throw new Error('Mỗi bộ tối đa 200 câu.');
    const questions = selected.map((d, i) => {
      const errors = validate(d); if (errors.length) throw new Error('Câu ' + (draft.questions.indexOf(d) + 1) + ': ' + errors.join(' '));
      const part = (id, answer) => ({ id, answer, explanation: d.explanation || 'Đối chiếu đáp án đã duyệt của đề: ' + draft.title + '.', review: [] });
      const opts = d.options?.map((text, j) => ({ id: String(j), text }));
      const q = { id: 'i' + (i + 1), type: d.type, label: 'Câu ' + (i + 1) + ' · ' + TYPES[d.type], instruction: d.type === 'correct' ? 'Chọn từ dùng sai, rồi nhập từ sửa lại.' : 'Đọc câu hỏi và chọn câu trả lời phù hợp.', source: draft.source, imported: true, parts: [part('a', d.answers)] };
      if (['choice', 'odd', 'phonics', 'short'].includes(d.type)) q.prompt = d.prompt;
      if (d.type === 'match') q.instruction = 'Ghép mỗi câu hỏi với một câu trả lời phù hợp.';
      if (d.passage) q.passage = d.passage;
      if (d.table) q.table = d.table;
      if (['choice', 'odd', 'phonics', 'reading'].includes(d.type)) {
        q.parts = [part('a', [opts.find(o => norm(o.text) === norm(d.answers[0])).id])];
        if (d.type === 'reading') { q.prompts = [d.prompt]; q.choices = [opts]; } else q.options = opts;
      } else if (d.type === 'fill') {
        let n = 0; q.parts = d.blankAnswers.map((a, j) => part(String.fromCharCode(97 + j), a));
        q.rows = [d.prompt.replace(blankPattern(), () => '{{' + String.fromCharCode(97 + n++) + '}}')];
        q.instruction = 'Điền từ hoặc cụm từ thích hợp vào chỗ trống.';
      } else if (d.type === 'short') {
        q.type = 'fill'; q.rows = ['{{a}}']; q.parts = [part('a', d.answers)];
      } else if (d.type === 'order') { q.tokens = d.tokens; q.instruction = 'Chạm các thẻ từ để ghép câu hoàn chỉnh.'; }
      else if (d.type === 'correct') { q.tokens = d.tokens; q.errorIndex = d.errorIndex; q.corrected = d.tokens.map((t, j) => j === d.errorIndex ? d.answers[0] : t).join(' '); }
      else if (d.type === 'match') {
        // Rotate the answer bank so imported pairs do not reveal their own answers.
        const bank = d.pairs.map(p => p.answer); bank.push(bank.shift());
        q.options = bank.map((text, j) => ({ id: String(j), text }));
        q.prompts = d.pairs.map(p => p.prompt); q.parts = d.pairs.map((p, j) => part(String.fromCharCode(97 + j), [String(bank.indexOf(p.answer))]));
      }
      return q;
    });
    return { version: 1, imported: true, title: draft.title.trim().slice(0, 180) || 'Đề của tôi', source: draft.source, questions };
  }
  function hash(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return (n >>> 0).toString(36); }
  const api = { TYPES, LIMITS, norm, clean, alternatives, parse, validate, compile, hash, blankPattern };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.EP_IMPORT_PARSER = api;
})(typeof window !== 'undefined' ? window : globalThis);
