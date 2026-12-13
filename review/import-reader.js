(function () {
  'use strict';
  const P = window.EP_IMPORT_PARSER;
  let mammothPromise;
  function loadWordReader() {
    if (window.mammoth) return Promise.resolve(window.mammoth);
    if (!mammothPromise) mammothPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = 'vendor/mammoth.browser.min.js';
      script.onload = () => resolve(window.mammoth);
      script.onerror = () => { mammothPromise = null; script.remove(); reject(new Error('Chưa tải được bộ đọc Word. Hãy kiểm tra kết nối và thử lại.')); };
      document.head.append(script);
    });
    return mammothPromise;
  }
  function wordText(html) {
    // The detached document is never inserted into the live page. No uploaded HTML executes.
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const inline = el => {
      if (el.nodeType === 3) return el.textContent;
      if (el.nodeName === 'BR') return '\n';
      if (['SCRIPT', 'STYLE', 'IMG', 'IFRAME', 'OBJECT'].includes(el.nodeName)) return '';
      return Array.from(el.childNodes).map(inline).join('');
    };
    function block(el) {
      const text = inline(el).trim();
      if (/^H[1-6]$/.test(el.nodeName)) return '#'.repeat(Number(el.nodeName[1])) + ' ' + text;
      if (el.nodeName === 'TABLE') return Array.from(el.rows).map((r, i) => '| ' + Array.from(r.cells).map(c => inline(c).replace(/\n/g, ' ')).join(' | ') + ' |' + (i === 0 ? '\n| ' + Array.from(r.cells).map(() => '---').join(' | ') + ' |' : '')).join('\n');
      if (['OL', 'UL'].includes(el.nodeName)) return Array.from(el.children).map((c, i) => (el.nodeName === 'OL' ? (Number(el.start) || 1) + i + '. ' : '- ') + inline(c).trim()).join('\n');
      if (el.nodeName === 'BLOCKQUOTE') return text.split('\n').map(l => '> ' + l).join('\n');
      return text;
    }
    return Array.from(doc.body.children).map(block).filter(Boolean).join('\n\n');
  }
  function pdfLines(items) {
    const lines = []; let row = [], y = null, right = null;
    const flush = () => { if (row.length) lines.push(row.join('').trim()); row = []; right = null; };
    for (const item of items) {
      if (typeof item.str !== 'string') continue;
      const nextY = item.transform?.[5] ?? y;
      if (y !== null && Math.abs(nextY - y) > 3) flush();
      const x = item.transform?.[4] ?? 0;
      if (row.length && right !== null && x > right + 2) row.push(x - right > 45 ? ' | ' : ' ');
      row.push(item.str); right = x + (item.width || 0); y = nextY;
      if (item.hasEOL) { flush(); y = null; }
    }
    flush(); return lines.join('\n');
  }
  async function read(file, status) {
    if (!file || !file.size) throw new Error('Tệp trống. Hãy chọn một tệp đề có nội dung.');
    if (file.size > P.LIMITS.bytes) throw new Error('Tệp vượt quá 20 MB. Hãy chia đề hoặc giảm dung lượng rồi tải lại.');
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'doc') throw new Error('Word .doc là định dạng cũ. Hãy mở bằng Word, chọn Lưu thành (Save As) → .docx, rồi tải tệp mới.');
    if (ext === 'json') {
      const data = JSON.parse(await file.text());
      if (data.format !== 'easy-peasy-review' || data.version !== 1 || !data.draft || typeof data.draft.title !== 'string' || !Array.isArray(data.draft.questions)) throw new Error('Đây không phải bản đề Easy Peasy English.');
      P.compile(data.draft); // Validate before the library can activate anything.
      return { draft: data.draft };
    }
    if (['md', 'markdown', 'txt'].includes(ext)) return { text: (await file.text()).replace(/^\uFEFF/, '') };
    if (ext === 'docx') {
      status('Đang đọc nội dung Word…');
      const mammoth = await loadWordReader();
      const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { externalFileAccess: false, convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: '' })) });
      const text = wordText(result.value);
      if (text.length > P.LIMITS.text) throw new Error('Nội dung quá dài. Hãy chia đề thành các tệp nhỏ hơn.');
      return { text };
    }
    if (ext === 'pdf') {
      status('Đang mở PDF…');
      const pdfjs = await import('./vendor/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
      const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, useSystemFonts: true });
      // Password-protected documents fail explicitly; never leave the UI waiting for an invisible prompt.
      task.onPassword = () => task.destroy();
      let pdf;
      try {
        pdf = await task.promise;
        if (pdf.numPages > P.LIMITS.pages) throw new Error('PDF có hơn 100 trang. Hãy chia đề thành các tệp nhỏ hơn.');
        const pages = []; let length = 0, scans = 0;
        for (let i = 1; i <= pdf.numPages; i++) {
          status('Đang đọc PDF · trang ' + i + '/' + pdf.numPages);
          const page = await pdf.getPage(i), content = await page.getTextContent();
          const text = pdfLines(content.items); if (text.replace(/\s/g, '').length < 8) scans++;
          length += text.length; if (length > P.LIMITS.text) throw new Error('Nội dung quá dài. Hãy chia đề thành các tệp nhỏ hơn.');
          pages.push(text); page.cleanup();
        }
        if (scans === pdf.numPages) throw new Error('PDF này không có lớp chữ đọc được (có thể là bản scan/ảnh). Hãy dùng OCR rồi lưu lại PDF có thể chọn chữ, hoặc dán nội dung đề.');
        return { text: pages.join('\n\n'), warning: scans ? scans + ' trang không có chữ đọc được. Hãy đối chiếu với tệp gốc để bổ sung phần còn thiếu.' : '' };
      } catch (error) {
        if (/password|destroy/i.test(error.message)) throw new Error('PDF có mật khẩu. Hãy tải bản đã bỏ mật khẩu để đọc đề.');
        throw error;
      } finally { await task.destroy(); }
    }
    throw new Error('Chọn tệp Word (.docx), PDF, Markdown (.md), văn bản (.txt) hoặc bản đề Easy Peasy (.json).');
  }
  window.EP_IMPORT_READER = { read, wordText, pdfLines };
})();
