(function () {
  'use strict';
  let D = window.EP_REVIEW_LIBRARY?.activeData() || window.EP_REVIEW;
  const E = window.EP_REVIEW_ENGINE;
  const $ = id => document.getElementById(id);
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const keys = id => id === 'builtin' ? ['easy-peasy-review-v1', 'easy-peasy-review-previous-round'] : ['easy-peasy-review-' + id, 'easy-peasy-review-previous-' + id];
  let [key, previousKey] = keys(window.EP_REVIEW_LIBRARY?.activeId() || 'builtin');
  let raw = null, storageFailed = false;
  try { raw = localStorage.getItem(key); } catch { storageFailed = true; }
  let state = E.restore(raw, D), pickedWord = null, drag = null, celebrateTimer = null;
  const music = $('background-music');
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let musicUnlocked = false, effectPlaying = false, effectTimer = null;
  let audioCtx = null, bgmGain = null, bgmBuffer = null, bgmSource = null, bgmLoadPromise = null, bgmFailed = false, bgmPlaying = false;
  const question = () => D.questions.find(q => q.id === state.order[state.cursor]);
  const answer = (q, p) => state.answers[q.id]?.[p.id];
  const locked = (q, p) => state.latest[q.id]?.[p.id] === true;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { storageFailed = true; }
    $('storage-note').hidden = !storageFailed;
  }
  function edit(q, p, value) {
    state.answers[q.id] ||= {};
    state.answers[q.id][p.id] = value;
    state.feedback[q.id] = false;
    state.revealed[q.id] = false;
    $('feedback').hidden = true;
    $('retry').hidden = true;
    $('reveal').hidden = true;
    $('answer-notice').hidden = true;
    save();
    renderProgress();
  }
  function showScreen(id) {
    for (const s of ['welcome', 'workspace', 'results']) $(s).hidden = s !== id;
    document.body.classList.toggle('review-working',id==='workspace');
  }
  function archiveRound() {
    if(!D.questions.some(q=>E.progress(state,q)!=='empty'))return;
    try { localStorage.setItem(previousKey,JSON.stringify(state)); $('restore-round').hidden=false; } catch { storageFailed=true; }
  }
  function focusHeading(id) {
    $(id).focus({preventScroll:true});
    if (matchMedia('(max-width:1099px)').matches) $(id).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
  function clearEffectPlaying() {
    clearTimeout(effectTimer);
    effectPlaying = false;
    updateVolume();
  }
  function sound(correct) {
    if (!state.sound) return;
    for (const id of ['correct-audio', 'wrong-audio']) { $(id).pause(); $(id).currentTime = 0; }
    effectPlaying = true;
    clearTimeout(effectTimer);
    effectTimer = setTimeout(clearEffectPlaying, 2500);
    updateVolume();
    $(correct ? 'correct-audio' : 'wrong-audio').play().catch(clearEffectPlaying);
  }
  function showSound() {
    $('sound').textContent = `Âm báo: ${state.sound ? 'Bật' : 'Tắt'}`;
    $('sound').setAttribute('aria-pressed', String(state.sound));
  }
  const targetVolume = () => state.music ? (effectPlaying ? Math.min(.025, state.volume / 100) : state.volume / 100) : 0;
  const isMusicPlaying = () => bgmPlaying || !music.paused;
  function ensureAudioContext() {
    if (!AudioCtx || bgmFailed) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
        bgmGain = audioCtx.createGain();
        bgmGain.gain.value = targetVolume();
        bgmGain.connect(audioCtx.destination);
      } catch {
        bgmFailed = true;
        return null;
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function loadBgmBuffer() {
    if (bgmBuffer) return Promise.resolve(bgmBuffer);
    if (bgmFailed || !audioCtx) return Promise.resolve(null);
    if (!bgmLoadPromise) {
      bgmLoadPromise = fetch(music.currentSrc || music.src)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(buf => audioCtx.decodeAudioData(buf))
        .then(decoded => { bgmBuffer = decoded; return decoded; })
        .catch(() => { bgmFailed = true; return null; });
    }
    return bgmLoadPromise;
  }
  function stopWebAudioBgm() {
    if (bgmSource) {
      try { bgmSource.onended = null; bgmSource.stop(); bgmSource.disconnect(); } catch {}
      bgmSource = null;
    }
    bgmPlaying = false;
  }
  function pauseMusic() {
    stopWebAudioBgm();
    music.pause();
    showMusic();
  }
  function startWebAudioBgm() {
    if (!bgmBuffer || !audioCtx || !bgmGain) return false;
    if (!state.music || !state.started || document.hidden || !musicUnlocked || state.volume <= 0) return false;
    if (bgmPlaying && bgmSource) return true;
    music.pause();
    stopWebAudioBgm();
    const src = audioCtx.createBufferSource();
    src.buffer = bgmBuffer;
    src.loop = true;
    src.connect(bgmGain);
    bgmGain.gain.setValueAtTime(targetVolume(), audioCtx.currentTime);
    src.start(0);
    bgmSource = src;
    bgmPlaying = true;
    showMusic();
    return true;
  }
  function updateVolume() {
    const vol = targetVolume();
    if (bgmGain && audioCtx) {
      try { bgmGain.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.02); }
      catch { bgmGain.gain.value = vol; }
    }
    music.volume = vol;
    if (state.volume <= 0 && (bgmPlaying || !music.paused)) pauseMusic();
  }
  function showMusic() {
    const playing = isMusicPlaying();
    $('music-toggle').textContent = !state.music ? '♪ Nhạc: Tắt' : playing ? '♪ Nhạc: Đang phát' : state.started ? (state.volume <= 0 ? '♪ Nhạc: Đang tắt tiếng' : '♪ Chạm để nghe nhạc') : '♪ Nhạc: Bật';
    $('music-toggle').setAttribute('aria-pressed',String(state.music));
    $('music-toggle').classList.toggle('is-playing',playing);
    $('music-volume').value=state.volume;
    $('volume-label').textContent=state.volume+'%';
  }
  function playMusic() {
    if(!state.music || !state.started || document.hidden || !musicUnlocked)return;
    if(state.volume<=0){pauseMusic();return;}
    const ctx = ensureAudioContext();
    updateVolume();
    if (ctx) {
      if (bgmBuffer) { startWebAudioBgm(); return; }
      loadBgmBuffer().then(buf => {
        if (buf) startWebAudioBgm();
        else if (state.music && state.started && !document.hidden && musicUnlocked && state.volume > 0) {
          updateVolume();
          music.play().then(showMusic).catch(showMusic);
        }
      });
      return;
    }
    music.play().then(showMusic).catch(showMusic);
  }
  function celebrate() {
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    clearTimeout(celebrateTimer);
    $('celebration').innerHTML=Array.from({length:12},(_,i)=>`<span style="--dx:${Math.round(Math.cos(i*Math.PI/6)*(110+i*9))}px;--dy:${Math.round(Math.sin(i*Math.PI/6)*140)-100}px;--rot:${i*47}deg;--delay:${i%3*40}ms;--spark-color:${['#d8a132','#8d68bd','#599b80','#609ecb'][i%4]}">★</span>`).join('');
    celebrateTimer=setTimeout(()=>$('celebration').replaceChildren(),1400);
  }
  function start(fresh) {
    if (fresh) { archiveRound(); state=E.fresh(D,state); }
    pickedWord=null; finishDrag();
    state.started = true;
    musicUnlocked=true; playMusic(); showMusic();
    save(); showScreen('workspace'); render(); $('question-scroll').scrollTop=0; focusHeading('question-title');
  }
  function go(id) {
    if (!state.order.includes(id)) { state.order = D.questions.map(q => q.id); state.mode = 'all'; }
    state.cursor = state.order.indexOf(id); pickedWord = null; save(); showScreen('workspace'); render(); focusHeading('question-title');
    $('question-scroll').scrollTop=0;
  }
  function statusClass(q, p) {
    if (!state.feedback[q.id]) return locked(q,p) ? ' is-correct' : '';
    return state.latest[q.id]?.[p.id] ? ' is-correct' : ' is-wrong';
  }
  function optionText(o) {
    if (!o.range) return escape(o.text);
    return escape(o.text.slice(0,o.range[0])) + '<u>' + escape(o.text.slice(...o.range)) + '</u>' + escape(o.text.slice(o.range[1]));
  }
  function choices(q, p, opts, phonics = false) {
    return `<div class="choices${phonics?' phonics':''}" role="group" aria-label="${escape(q.prompts?.[q.parts.indexOf(p)] || q.label)}">${opts.map((o,i)=>`<button type="button" class="choice${answer(q,p)===o.id?' selected':''}${answer(q,p)===o.id?statusClass(q,p):''}" data-choice="${escape(o.id)}" data-part="${p.id}" aria-pressed="${answer(q,p)===o.id}" ${locked(q,p)?'disabled':''}><span class="marker">${String.fromCharCode(65+i)}</span><span lang="en">${optionText(o)}</span></button>`).join('')}</div>`;
  }
  function renderMatch(q) {
    const bank=q.options.map((o,i)=>{const placed=q.parts.find(p=>answer(q,p)===o.id);return `<button type="button" class="match-button answer-chip drag-word${pickedWord===o.id?' picked':''}${placed?' placed':''}" data-drag-word="${o.id}" aria-pressed="${pickedWord===o.id}" aria-label="Câu trả lời ${String.fromCharCode(65+i)}: ${escape(o.text)}${placed?', đã ghép câu '+(q.parts.indexOf(placed)+1):''}" ${placed&&locked(q,placed)?'disabled':''}><span class="marker">${String.fromCharCode(65+i)}</span><span lang="en">${escape(o.text)}</span>${placed?`<span class="chip-placement">→ ${q.parts.indexOf(placed)+1}</span>`:''}</button>`;}).join('');
    const cards=q.parts.map((p,i)=>{const placed=q.options.find(o=>o.id===answer(q,p));return `<div class="match-question${statusClass(q,p)}"><div class="match-prompt"><span class="marker">${i+1}</span><strong lang="en">${escape(q.prompts[i])}</strong></div><button type="button" class="match-drop-target${statusClass(q,p)}${placed?' filled':''}" data-drop="${p.id}" aria-label="Ô trả lời câu ${i+1}: ${placed?escape(placed.text):'chưa ghép'}" ${locked(q,p)?'disabled':''}><span lang="en">${placed?escape(placed.text):'Kéo câu trả lời vào đây'}</span></button></div>`;}).join('');
    return `<div class="matching-exercise"><div class="match-bank"><div class="column-label">CÂU TRẢ LỜI · KÉO THẺ VÀO Ô DƯỚI CÂU HỎI</div><div class="answer-chips">${bank}</div></div><div class="match-question-grid">${cards}</div></div>`;
  }
  function renderFill(q) {
    return q.rows.map((row,i)=>`<div class="response-row" lang="en"><span class="row-index">${i+1}.</span>${row.split(/(\{\{[a-z]\}\})/g).map(piece=>{
      const m=piece.match(/^\{\{([a-z])\}\}$/);if(!m)return escape(piece);
      const p=q.parts.find(p=>p.id===m[1]); const disabled=locked(q,p)?'disabled':'';
      if(q.bank) return `<select class="blank${statusClass(q,p)}" data-input="${p.id}" aria-label="Chỗ trống ${q.parts.indexOf(p)+1}" ${disabled}><option value="">Chọn…</option>${q.bank.map(w=>`<option value="${escape(w)}" ${answer(q,p)===w?'selected':''}>${escape(w)}</option>`).join('')}</select>`;
      return `<input class="blank text-answer${p.answer[0].length>8?' long-answer':''}${statusClass(q,p)}" data-input="${p.id}" aria-label="Chỗ trống ${q.parts.indexOf(p)+1}" value="${escape(answer(q,p)||'')}" maxlength="1200" autocomplete="off" autocapitalize="off" spellcheck="false" ${disabled}>`;
    }).join('')}</div>`).join('');
  }
  function renderOrder(q) {
    const p=q.parts[0], used=answer(q,p)||[];
    return `<div class="token-caption">CÂU CỦA CON</div><div class="sentence-slot"><div class="token-area">${used.length?used.map(i=>`<button type="button" class="token" data-remove="${i}" aria-label="Lấy lại từ ${escape(q.tokens[i])}" ${locked(q,p)?'disabled':''}>${escape(q.tokens[i])}</button>`).join(''):'<p class="slot-help">Chạm các thẻ từ bên dưới để ghép câu…</p>'}</div></div><div class="token-caption">CÁC THẺ TỪ</div><div class="token-area">${q.tokens.map((t,i)=>`<button id="token-${i}" type="button" class="token" data-token="${i}" ${used.includes(i)||locked(q,p)?'disabled':''}>${escape(t)}</button>`).join('')}</div><button class="quiet clear-order" type="button" id="clear-order" ${locked(q,p)?'disabled':''}>Xếp lại từ đầu</button>`;
  }
  function renderCorrect(q) {
    const p=q.parts[0], a=answer(q,p)||{token:-1,text:''};
    return `<div class="error-sentence" role="group" aria-label="Chọn từ dùng sai trong câu" lang="en">${q.tokens.map((t,i)=>`<button class="error-token${a.token===i?' selected':''}" type="button" data-error="${i}" aria-pressed="${a.token===i}" ${locked(q,p)?'disabled':''}>${escape(t)}</button>`).join('')}</div><label class="correction-label">Từ đúng là: <input id="correction" class="blank text-answer${statusClass(q,p)}" value="${escape(a.text)}" aria-label="Nhập từ sửa lại" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" ${locked(q,p)?'disabled':''}></label>`;
  }
  function renderImageDrop(q) {
    const bank=q.options.map(o=>{const assigned=q.parts.find(p=>answer(q,p)===o.id);return `<button type="button" class="drag-word${pickedWord===o.id?' picked':''}${assigned?' placed':''}" data-drag-word="${o.id}" aria-pressed="${pickedWord===o.id}" aria-label="Thẻ ${escape(o.text)}${assigned?', đã ghép vào hình '+(q.parts.indexOf(assigned)+1):''}" ${assigned&&locked(q,assigned)?'disabled':''}><span aria-hidden="true">⠿ </span><span lang="en">${escape(o.text)}</span></button>`;}).join('');
    return `<div class="drop-bank"><div class="drop-bank-title">✋ CHỌN MỘT THẺ CHỮ RỒI KÉO HOẶC CHẠM VÀO HÌNH</div><div class="drop-words">${bank}</div></div><div class="drop-board">${q.pictures.map((pic,i)=>{const p=q.parts.find(p=>p.id===pic.part),assigned=q.options.find(o=>o.id===answer(q,p));return `<button type="button" class="picture-target${statusClass(q,p)}" data-drop="${p.id}" aria-label="Hình ${i+1}: ${assigned?'đã ghép '+escape(assigned.text):'chưa ghép chữ'}. ${escape(pic.alt)}" ${locked(q,p)?'disabled':''}><span class="picture-number">${i+1}</span><img src="${escape(pic.image)}" width="190" height="190" alt="${escape(pic.alt)}" draggable="false"><span class="picture-prompt" lang="en">${escape(pic.prompt)}</span><span class="drop-slot${assigned?' filled':''}" lang="en">${assigned?escape(assigned.text):'Thả chữ vào đây'}</span></button>`;}).join('')}</div><p class="drag-instruction">Không cần kéo thật chính xác: con có thể chọn thẻ rồi chạm hình. Ô đã ghép có thể chọn lại trước khi kiểm tra.</p>`;
  }
  function renderContent(q) {
    let html='';
    if(q.passage)html+=`<div class="passage" lang="en">${escape(q.passage)}</div>`;
    if(q.prompt)html+=`<p class="question-source-prompt" lang="en">${escape(q.prompt)}</p>`;
    if(q.dialogue)html+=`<div class="passage" lang="en">${q.dialogue.map(([name,line])=>`<p class="dialogue-line"><strong>${escape(name)}:</strong> ${escape(line)}</p>`).join('')}</div>`;
    if(q.table)html+=`<div class="table-wrap"><table><caption class="small" style="text-align:left;padding:10px 14px">${q.imported?'Dữ kiện từ đề':q.id==='7.1'?'Thời gian biểu của Tom':'Khả năng của Mai'}</caption><thead><tr>${q.table.headers.map(h=>`<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(row=>`<tr>${row.map((v,i)=>i===0?`<th scope="row">${escape(v)}</th>`:`<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if(q.type==='image-drop')html+=renderImageDrop(q);
    else if(q.type==='match')html+=renderMatch(q);
    else if(['fill','look'].includes(q.type))html+=renderFill(q);
    else if(q.type==='order')html+=renderOrder(q);
    else if(q.type==='correct')html+=renderCorrect(q);
    else if(q.type==='reading')html+=q.parts.map((p,i)=>`<section class="reading-item"><p lang="en">${i+1}. ${escape(q.prompts[i])}</p>${choices(q,p,q.choices[i])}</section>`).join('');
    else html+=choices(q,q.parts[0],q.options,q.type==='phonics');
    $('question-content').innerHTML=html;
    bindContent(q);
  }
  function bindContent(q) {
    const root=$('question-content');
    root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{edit(q,q.parts.find(p=>p.id===b.dataset.part),b.dataset.choice);render();});
    root.querySelectorAll('[data-input]').forEach(input=>{
      const handler=()=>{edit(q,q.parts.find(p=>p.id===input.dataset.input),input.value);input.classList.remove('is-wrong');};
      input.addEventListener(input.tagName==='SELECT'?'change':'input',handler);
    });
    root.querySelectorAll('[data-token]').forEach(b=>b.onclick=()=>{const p=q.parts[0];edit(q,p,[...(answer(q,p)||[]),Number(b.dataset.token)]);render();root.querySelector('[data-token]:not(:disabled)')?.focus({preventScroll:true});});
    root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{const p=q.parts[0];edit(q,p,(answer(q,p)||[]).filter(i=>i!==Number(b.dataset.remove)));render();$('token-'+b.dataset.remove)?.focus({preventScroll:true});});
    if($('clear-order'))$('clear-order').onclick=()=>{edit(q,q.parts[0],[]);render();};
    root.querySelectorAll('[data-error]').forEach(b=>b.onclick=()=>{const p=q.parts[0],a=answer(q,p)||{token:-1,text:''};edit(q,p,{...a,token:Number(b.dataset.error)});render();$('correction').focus({preventScroll:true});});
    if($('correction'))$('correction').oninput=()=>{const p=q.parts[0],a=answer(q,p)||{token:-1,text:''};edit(q,p,{...a,text:$('correction').value});};
    if(['image-drop','match'].includes(q.type))bindImageDrop(q,root);
  }
  let ignoreClickUntil=0;
  function finishDrag() {
    if(!drag)return;
    drag.node.classList.remove('dragging');
    if(drag.node.hasPointerCapture?.(drag.pointerId))drag.node.releasePointerCapture(drag.pointerId);
    drag.ghost?.remove();
    document.querySelectorAll('.drag-over').forEach(el=>el.classList.remove('drag-over'));
    drag=null;
  }
  function placeOnImage(q,partId,optionId) {
    if(!E.place(state,q,partId,optionId))return;
    pickedWord=null;save();render();
    const i=q.parts.findIndex(p=>p.id===partId),word=q.options.find(o=>o.id===optionId).text;
    $('interaction-note').textContent=`Đã ghép vào ${q.type==='match'?'câu hỏi':'hình'} ${i+1}. Con có thể đổi trước khi kiểm tra.`;
  }
  function bindImageDrop(q,root) {
    root.querySelectorAll('[data-drop]').forEach(target=>target.onclick=()=>{
      const p=q.parts.find(p=>p.id===target.dataset.drop);
      if(pickedWord!==null){placeOnImage(q,p.id,pickedWord);return;}
      if(answer(q,p)!==undefined){edit(q,p,undefined);render();$('interaction-note').textContent='Thẻ đã trở về khay. Con chọn lại nhé!';}
      else $('interaction-note').textContent=`Con chọn một thẻ ở phía trên rồi chạm vào ${q.type==='match'?'ô trả lời':'hình'} nhé.`;
    });
    root.querySelectorAll('[data-drag-word]').forEach(b=>{
      b.onclick=()=>{if(performance.now()<ignoreClickUntil)return;pickedWord=pickedWord===b.dataset.dragWord?null:b.dataset.dragWord;renderContent(q);$('interaction-note').textContent=pickedWord===null?'Đã bỏ chọn thẻ.':`Đã chọn thẻ. Chạm vào ${q.type==='match'?'ô dưới câu hỏi':'hình'} con muốn ghép nhé!`;root.querySelector(`[data-drag-word="${b.dataset.dragWord}"]`)?.focus({preventScroll:true});};
      b.onpointerdown=e=>{
        if(e.button!==0)return;finishDrag();
        drag={node:b,pointerId:e.pointerId,word:b.dataset.dragWord,x:e.clientX,y:e.clientY,active:false};
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove=e=>{
        if(!drag||drag.node!==b||drag.pointerId!==e.pointerId)return;
        if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
        e.preventDefault();
        if(!drag.active){drag.active=true;b.classList.add('dragging');const ghost=document.createElement('div');ghost.className='drag-word drag-ghost';ghost.textContent=q.options.find(o=>o.id===drag.word).text;document.body.append(ghost);drag.ghost=ghost;}
        drag.ghost.style.left=(e.clientX-35)+'px';drag.ghost.style.top=(e.clientY-23)+'px';
        root.querySelectorAll('[data-drop]').forEach(el=>el.classList.remove('drag-over'));
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');
        if(target&&!target.disabled)target.classList.add('drag-over');
        if(matchMedia('(min-width:1100px)').matches){const sc=$('question-scroll'),r=sc.getBoundingClientRect();if(e.clientY>r.bottom-35)sc.scrollBy(0,12);else if(e.clientY<r.top+35)sc.scrollBy(0,-12);}else{if(e.clientY>window.innerHeight-45)window.scrollBy(0,12);else if(e.clientY<45)window.scrollBy(0,-12);}
      };
      b.onpointerup=e=>{
        if(!drag||drag.node!==b)return;
        const moved=drag.active,word=drag.word,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drop]');
        finishDrag();
        if(moved){ignoreClickUntil=performance.now()+350;if(target&&!target.disabled)placeOnImage(q,target.dataset.drop,word);else $('interaction-note').textContent='Thẻ đã về khay. Con thử kéo vào ô hoặc chạm để ghép nhé!';}
      };
      b.onpointercancel=finishDrag;
    });
  }
  function renderProgress() {
    const q=question(),s=E.summary(state,D),total=D.questions.length;
    if(!q)return;
    const statuses=D.questions.map(item=>E.progress(state,item));
    const empty=statuses.filter(v=>v==='empty').length,drafts=statuses.filter(v=>v==='draft').length;
    $('done-count').textContent=`Đã kiểm tra ${s.completed}/${total} bài`;
    $('remaining-count').textContent=`Còn ${empty} bài chưa làm${drafts?` · ${drafts} bài đang làm`:''}`;
    $('progress-fill').style.width=`${s.completed/total*100}%`;
    $('question-nav').innerHTML=D.questions.map((item,i)=>{const status=statuses[i];return `<button type="button" data-nav="${item.id}" class="${status}" ${q.id===item.id?'aria-current="step"':''} aria-label="Bài ${i+1}, câu ${item.id}, ${escape(item.label)}, ${{done:'đã đúng hết',missed:'đã trả lời, cần luyện thêm',draft:'đang làm',empty:'chưa làm'}[status]}">${i+1}</button>`;}).join('');
    $('question-nav').querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.nav));
    const curBtn=$('question-nav').querySelector('[aria-current="step"]');
    if(curBtn&&matchMedia('(max-width:1099px)').matches){const nav=$('question-nav');nav.scrollLeft=curBtn.offsetLeft-(nav.clientWidth-curBtn.offsetWidth)/2;}
    $('milestones').innerHTML=[['🌱','Khởi động',Math.ceil(total/3)],['🧭','Khám phá',Math.ceil(total*2/3)],['🏆','Chinh phục',total]].map(([icon,name,n])=>`<div class="milestone${s.completed>=n?' earned':''}" aria-label="${name}, ${s.completed>=n?'đã nhận':`cần kiểm tra ${n} bài`}"><span aria-hidden="true">${icon}</span>${name}</div>`).join('');
    const score=E.score(state,q);
    $('knowledge-stars').textContent=`★ ${s.nowCorrect}/${s.total} sao`;
    $('live-score').innerHTML=`<div><span>ĐIỂM BÀI NÀY · CÂU ${q.id}</span><strong>${score.checked?score.first:'—'} / ${score.max}</strong><small>${score.checked?`Sau khi luyện: ${score.latest}/${score.max} điểm`:'Chưa kiểm tra đáp án'}</small></div><div><span>TỔNG ĐIỂM LẦN ĐẦU</span><strong>${s.correct*10} / ${s.total*10}</strong><small>Đã hiểu đúng sau luyện: ${s.nowCorrect*10}/${s.total*10} điểm</small></div>`;
    $('score-grid').innerHTML=D.questions.map((item,i)=>{const sc=E.score(state,item);return `<div class="score-tile ${statuses[i]}${q.id===item.id?' current':''}"><span>Bài ${i+1}</span><strong>${sc.checked?sc.first:'—'}/${sc.max}</strong></div>`;}).join('');
  }
  function renderBuddy(q) {
    const happy=state.feedback[q.id]&&q.parts.every(p=>locked(q,p)),needsHelp=state.feedback[q.id]&&!happy;
    const tips={'image-drop':'Chọn chữ, tìm hình — con làm được mà!',reading:'Đọc chậm, tìm manh mối trong đoạn văn nhé!',order:'Chạm từng thẻ từ để ghép câu nhé!',match:'Mỗi câu hỏi có một người bạn trả lời!'};
    $('buddy-message').textContent=happy?'Con đã hiểu bài này rồi. Giỏi lắm!':needsHelp?'Mình cùng xem gợi ý rồi thử lại nhé. Buddy ở đây!':tips[q.type]||'Bình tĩnh quan sát rồi chọn nhé. Không cần vội!';
    $('coach-buddy').src=`../images/buddy/buddy-${happy?'celebrating':'listening'}.png`;
    document.querySelector('.buddy-coach').classList.toggle('is-happy',!!happy);
  }
  function href(meta) {
    const map=window.EP_LESSON_MAP?.find(u=>u.unit===meta.unit);
    let word=map?.words.findIndex(w=>E.normalize(w)===E.normalize(meta.word));
    if(!Number.isInteger(word)||word<0)word=0;
    return `../index.html?unit=${meta.unit}&word=${word}&from=review`;
  }
  function displayedAnswer(q,p,i) {
    if(q.type==='order')return p.answer[0];
    if(q.type==='correct')return q.corrected;
    const opts=q.type==='reading'?q.choices[i]:q.options;
    if(opts)return opts.find(o=>o.id===p.answer[0])?.text || p.answer[0];
    return p.answer.join(' / ');
  }
  function renderFeedback(q) {
    const has=state.feedback[q.id], latest=state.latest[q.id]||{}, n=q.parts.filter(p=>latest[p.id]).length, wrong=n<q.parts.length;
    $('feedback').hidden=!has;
    $('retry').hidden=!has||!wrong;
    $('reveal').hidden=!has||!wrong||state.revealed[q.id]===true;
    $('check').disabled=q.parts.every(p=>locked(q,p));
    $('check').textContent=$('check').disabled?'Đã làm đúng ✓':'Kiểm tra đáp án';
    if(!has)return;
    $('feedback').innerHTML=`<div class="feedback-summary">${wrong?`${n}/${q.parts.length} ý đúng. Cùng xem lại một chút nhé!`:'Đúng hết rồi! Con làm rất tốt.'}</div>${q.parts.map((p,i)=>`<div class="feedback-item ${latest[p.id]?'right':'wrong'}"><strong>${latest[p.id]?'✓':'●'} ${q.parts.length>1?`Ý ${i+1} · `:''}${latest[p.id]?'Chính xác':'Mình luyện thêm nhé'}</strong><p>${escape(p.explanation)}</p>${!latest[p.id]&&p.review.length?`<div class="lesson-links">${p.review.map(m=>`<a href="${href(m)}"><strong>Ôn lại Unit ${m.unit} →</strong>${escape(m.topic)}</a>`).join('')}</div><p class="lesson-note">Xem lại bài học rồi quay lại tab Ôn tập để tiếp tục.</p>`:''}${state.revealed[q.id]?`<div class="answer"><strong>Đáp án:</strong> <span lang="en">${escape(displayedAnswer(q,p,i))}</span></div>`:''}</div>`).join('')}`;
  }
  function render() {
    const q=question();
    $('progress-text').textContent=`Bài ${state.cursor+1}/${state.order.length} · Câu ${q.id}`;
    $('mode-label').textContent=state.mode==='all'?(D.title || 'Bộ ôn tập chung'):'Luyện lại phần sai';
    $('question-card').dataset.type=q.type;
    $('question-card').dataset.imported=String(!!q.imported);
    $('question-type').textContent=q.imported?(window.EP_IMPORT_PARSER.TYPES[q.type] || 'ÔN TẬP').toLocaleUpperCase('vi'):`DẠNG ${q.id.split('.')[0]} · ${q.label.toLocaleUpperCase('vi')}`;
    $('question-title').textContent=q.label;
    $('instruction').textContent=q.instruction;
    $('interaction-note').textContent='';
    $('answer-notice').hidden=true;
    $('previous').disabled=state.cursor===0;
    $('next').textContent=state.cursor===state.order.length-1?'Xem kết quả →':'Bài tiếp →';
    $('all-questions').hidden=state.mode==='all';
    $('retake-question').disabled=E.progress(state,q)==='empty';
    renderContent(q);renderFeedback(q);renderProgress();renderBuddy(q);save();
  }
  function results() {
    save();showScreen('results');const s=E.summary(state,D);
    $('result-progress').textContent=`Con đã kiểm tra ${s.completed}/${D.questions.length} bài · ${s.checked}/${s.total} ý.`;
    $('score-cards').innerHTML=`<div><strong>${s.correct*10}/${s.total*10}</strong><span>Điểm lần đầu</span></div><div><strong>★ ${s.nowCorrect}/${s.total}</strong><span>Sao kiến thức sau luyện</span></div><div><strong>${s.mistakes.length}</strong><span>Bài cần luyện thêm</span></div>`;
    $('practice').disabled=!s.mistakes.length;
    $('continue').textContent=s.completed===D.questions.length?'Xem lại bài làm':'Tiếp tục ôn tập';
    $('result-list').innerHTML=D.questions.map((q,i)=>{const sc=E.score(state,q),pending=E.progress(state,q)==='missed';return `<div class="result-row"><div><strong>${i+1}. ${escape(q.label)}</strong><small>Câu ${q.id} · ${sc.checked?`${sc.first}/${sc.max} điểm lần đầu${pending?' · Cần luyện thêm':' · Đã đúng hết'}`:'Chưa kiểm tra'}</small></div><button class="quiet" type="button" data-open="${q.id}">${sc.checked?'Xem lại':'Làm bài'}</button></div>`;}).join('');
    $('result-list').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>go(b.dataset.open));focusHeading('result-title');
  }
  $('start').onclick=()=>start(true);
  $('resume').onclick=()=>start(false);
  $('new-round').onclick=()=>start(true);
  $('retake-question').onclick=()=>{archiveRound();E.retake(state,question());pickedWord=null;render();$('question-scroll').scrollTop=0;focusHeading('question-title');};
  $('restore-round').onclick=()=>{let prior;try{prior=E.restore(localStorage.getItem(previousKey),D);}catch{return;}if(!prior.started)return;archiveRound();state=prior;start(false);};
  function openPictures(){if(!D.questions.some(q=>q.id==='9.1'))return;state.started=true;musicUnlocked=true;playMusic();go('9.1');}
  $('picture-start').onclick=openPictures;
  const pictureShortcut=document.createElement('button');pictureShortcut.id='picture-shortcut';pictureShortcut.className='quiet picture-shortcut';pictureShortcut.type='button';pictureShortcut.textContent='🧩 Thử 2 bài kéo chữ vào hình';pictureShortcut.onclick=openPictures;document.querySelector('.nav-legend').after(pictureShortcut);
  $('sound').onclick=()=>{state.sound=!state.sound;showSound();save();if(!state.sound){for(const id of ['correct-audio','wrong-audio'])$(id).pause();clearEffectPlaying();}};
  $('music-toggle').onclick=()=>{musicUnlocked=true;if(state.music&&(isMusicPlaying()||!state.started)){state.music=false;pauseMusic();}else{state.music=true;if(state.volume<=0)state.volume=12;playMusic();}showMusic();save();};
  $('music-volume').oninput=()=>{state.volume=Number($('music-volume').value);musicUnlocked=true;if(state.volume>0&&state.music&&state.started&&!isMusicPlaying())playMusic();else updateVolume();showMusic();save();};
  for(const id of ['correct-audio','wrong-audio']){$(id).addEventListener('ended',clearEffectPlaying);$(id).addEventListener('error',clearEffectPlaying);}
  music.addEventListener('playing',showMusic);music.addEventListener('pause',showMusic);music.addEventListener('error',showMusic);
  document.addEventListener('pointerdown',()=>{musicUnlocked=true;playMusic();},{once:true});
  document.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){musicUnlocked=true;playMusic();}});
  $('check').onclick=()=>{const q=question(),before=E.summary(state,D).nowCorrect;if(!E.grade(state,q)){$('answer-notice').textContent='Con hãy trả lời đủ các ý trước khi kiểm tra nhé.';$('answer-notice').hidden=false;return;}save();render();const correct=q.parts.every(p=>state.latest[q.id][p.id]);sound(correct);if(correct&&E.summary(state,D).nowCorrect>before)celebrate();$('feedback').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});};
  $('retry').onclick=()=>{const q=question();for(const p of q.parts)if(!locked(q,p))delete state.answers[q.id][p.id];state.feedback[q.id]=false;state.revealed[q.id]=false;pickedWord=null;save();render();focusHeading('question-title');};
  $('reveal').onclick=()=>{state.revealed[question().id]=true;save();renderFeedback(question());};
  $('previous').onclick=()=>{if(state.cursor>0)go(state.order[state.cursor-1]);};
  $('next').onclick=()=>{if(state.cursor===state.order.length-1)results();else go(state.order[state.cursor+1]);};
  $('show-results').onclick=results;
  $('continue').onclick=()=>{const next=state.order.find(id=>!state.first[id]);go(next||state.order[state.cursor]);};
  $('practice').onclick=()=>{const ids=E.summary(state,D).mistakes;if(!ids.length)return;state.mode='mistakes';state.order=ids;state.cursor=0;for(const id of ids){const q=D.questions.find(q=>q.id===id);for(const p of q.parts)if(!locked(q,p))delete state.answers[id][p.id];state.feedback[id]=false;state.revealed[id]=false;}save();showScreen('workspace');render();focusHeading('question-title');};
  $('restart').onclick=()=>start(true);
  $('all-questions').onclick=()=>{const id=question().id;state.mode='all';state.order=D.questions.map(q=>q.id);go(id);};
  $('feedback').addEventListener('click',e=>{if(e.target.closest('a'))save();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseMusic();for(const id of ['correct-audio','wrong-audio'])$(id).pause();clearEffectPlaying();finishDrag();}else playMusic();});
  document.addEventListener('click',e=>{if(e.target.closest('a[href]')){pauseMusic();for(const id of ['correct-audio','wrong-audio'])$(id).pause();}});
  try {
    const context=JSON.parse(sessionStorage.getItem('easy-peasy-study-context'));
    const map=window.EP_LESSON_MAP?.find(u=>u.unit===context?.unit);
    if(map&&Number.isInteger(context.word)&&context.word>=0&&context.word<map.words.length)$('study-link').href=`../index.html?unit=${context.unit}&word=${context.word}`;
  } catch {}
  function welcome() {
    const imported=!!D.imported,total=D.questions.length;
    $('welcome-title').textContent=imported?D.title:'Chơi một chút, giỏi thêm mỗi ngày!';
    document.querySelector('.welcome-copy>p').textContent=imported?'Bộ đề của bạn đã sẵn sàng. Cùng Buddy luyện từng câu và sưu tầm sao kiến thức!':'Một bộ ôn tập chung cho Tiếng Anh 4 · Tập 1. Khám phá 18 thử thách và sưu tầm sao kiến thức!';
    document.querySelector('.welcome .chips').innerHTML=`<span>${total} bài nhỏ</span><span>${new Set(D.questions.map(q=>q.type)).size} dạng câu hỏi</span><span>${imported?'Đề đã tải lên':'2 bài kéo chữ vào hình'}</span>`;
    $('picture-start').hidden=imported;pictureShortcut.hidden=imported;
    document.querySelector('.navigator').setAttribute('aria-label',`Danh sách ${total} bài ôn tập`);
    $('all-questions').textContent=`Về đủ ${total} bài`;
    document.querySelector('.workspace-top h1').textContent=imported?D.title:'Ôn tập cùng Buddy';
    $('start').textContent='Bắt đầu lượt mới';
    $('resume').hidden=!state.started;$('saved-info').textContent='';
    if(state.started){$('resume').textContent='Tiếp tục lượt đang lưu';const s=E.summary(state,D);$('saved-info').textContent=`Đã lưu: ${s.completed}/${total} bài. Chọn lượt mới để làm lại, hoặc tiếp tục lượt này.`;}
    $('restore-round').hidden=true;
    try{$('restore-round').hidden=!E.restore(localStorage.getItem(previousKey),D).started;}catch{}
  }
  window.EP_REVIEW_APP={
    pause(){pauseMusic();for(const id of ['correct-audio','wrong-audio'])$(id).pause();finishDrag();},
    activate(data,id,run){
      save();this.pause();const prior=state;
      D=data;[key,previousKey]=keys(id);let saved=null;
      try{saved=localStorage.getItem(key);}catch{storageFailed=true;}
      state=E.restore(saved,D);
      if(!saved)for(const preference of ['sound','music','volume'])state[preference]=prior[preference];
      pickedWord=null;showSound();showMusic();welcome();save();showScreen('welcome');
      if(run)start(false);
    }
  };
  showSound();showMusic();save();welcome();
  const reloaded=performance.getEntriesByType?.('navigation')?.[0]?.type==='reload';
  if(new URLSearchParams(location.search).get('resume')==='1'&&state.started&&!reloaded)start(false);
})();
