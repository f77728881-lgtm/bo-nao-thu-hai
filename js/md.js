// Định dạng ghi chú (lưu dạng ký hiệu, hiển thị đẹp):
//   **đậm**  _nghiêng_  ++gạch chân++  ~~gạch ngang~~  ==tô sáng==  [chữ](link)
//   # Tiêu đề   ## Tiêu đề nhỏ   - gạch đầu dòng   1. đánh số   - [ ] việc / - [x] đã xong   > trích dẫn
import { esc } from './util.js';
import { boNgoac } from './lienket.js';

/** Định dạng trong một dòng (đã thoát HTML trước). lk(tên, chữ hiện, esc): cách vẽ [[liên kết]]; không truyền thì giữ nguyên chữ (ô soạn). */
export function mdInline(s, lk) {
  // Thẻ liên kết cất riêng vào kho, để dấu \u0000n\u0000 giữ chỗ: các bước sau không thể chen vào trong địa chỉ.
  const kho = [];
  const cat = (h) => { kho.push(h); return `\u0000${kho.length - 1}\u0000`; };
  const mo = (u) => cat(`<a href="${u}" target="_blank" rel="noopener noreferrer">`);
  s = String(s ?? '').replace(/\u0000/g, '');
  if (lk) s = s.replace(/\[\[([^[\]\n]{1,200})\]\]/g, (m, x) => { const [t, c] = x.split('|').map((y) => y.trim()); return t ? cat(lk(t, c, esc)) : m; });
  return esc(s)
    .replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => mo(u) + t.replace(/https?:\/\//g, cat) + cat('</a>'))
    .replace(/(^|[\s(])(https?:\/\/[^\s<\u0000]+[^\s<\u0000.,;:!?)])/g, (m, p, u) => p + mo(u) + cat(u) + cat('</a>'))
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/\+\+([^+\n]+)\+\+/g, '<u>$1</u>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
    .replace(/(^|[\s(>])_([^_\n]+)_(?=$|[\s).,!?:;<])/g, '$1<i>$2</i>')
    .replace(/(^|[\s(>])\*([^*\n]+)\*(?=$|[\s).,!?:;<])/g, '$1<i>$2</i>')
    .replace(/\u0000(\d+)\u0000/g, (m, i) => kho[i]);
}

const mdDong = mdInline;
/** Cả ghi chú → HTML (khối: tiêu đề, danh sách, ô tích, trích dẫn, đoạn). */
export function mdNote(text, lk) {
  const mdInline = (s) => mdDong(s, lk);
  const out = [];
  let list = null; // 'ul' | 'ol' | 'chk'
  const close = () => { if (list) { out.push(list === 'ol' ? '</ol>' : '</ul>'); list = null; } };
  String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((line) => {
    let m;
    // Mục con (thụt đầu dòng) giữ độ thụt để lưu lại không bị san phẳng.
    const lui = (/^[ \t]*/.exec(line)[0]).replace(/\t/g, '    ').length, li = lui ? ` data-in="${lui}" style="margin-left:${Math.min(4, Math.ceil(lui / 2)) * 1.2}em"` : '';
    if ((m = /^\s*[-*•]\s+\[( |x|X)\]\s+(.*)$/.exec(line))) {
      if (list !== 'chk') { close(); out.push('<ul class="md-check">'); list = 'chk'; }
      out.push(`<li class="${m[1] !== ' ' ? 'done' : ''}"${li}><span class="md-box" contenteditable="false">${m[1] !== ' ' ? '✓' : ''}</span>${mdInline(m[2])}</li>`);
    } else if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) {
      if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; }
      out.push(`<li${li}>${mdInline(m[1])}</li>`);
    } else if ((m = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(line))) {
      // Giữ đúng số người viết (mục 8 tách khỏi mục 7 bởi một đoạn văn vẫn là 8, không đếm lại từ 1)
      if (list !== 'ol') { close(); out.push(+m[1] > 1 ? `<ol start="${+m[1]}">` : '<ol>'); list = 'ol'; }
      out.push(`<li${li}>${mdInline(m[2])}</li>`);
    } else {
      close();
      if ((m = /^##\s+(.*)$/.exec(line))) out.push(`<h4>${mdInline(m[1])}</h4>`);
      else if ((m = /^#\s+(.*)$/.exec(line))) out.push(`<h3>${mdInline(m[1])}</h3>`);
      else if ((m = /^>\s?(.*)$/.exec(line))) out.push(`<blockquote>${mdInline(m[1])}</blockquote>`);
      else if (!line.trim()) out.push('<div class="md-gap"></div>');
      else out.push(`<p>${mdInline(line)}</p>`);
    }
  });
  close();
  return out.join('');
}

/** Bỏ ký hiệu định dạng (để xem trước gọn trong danh sách). */
export const mdPlain = (s) => boNgoac(s).replace(/\*\*|\+\+|~~|==/g, '').replace(/(^|\s)[_*]([^_*\n]+)[_*](?=\s|$)/g, '$1$2').replace(/^#{1,2}\s+|^>\s?/gm, '');

/** Bọc / bỏ bọc đoạn đang chọn trong ô gõ bằng ký hiệu w. Không chọn gì: chèn cặp ký hiệu, con trỏ ở giữa. */
export function wrapSel(ta, w) {
  const a = ta.selectionStart, z = ta.selectionEnd, v = ta.value;
  const sel = v.slice(a, z);
  if (sel.startsWith(w) && sel.endsWith(w) && sel.length >= w.length * 2) { ta.setRangeText(sel.slice(w.length, sel.length - w.length), a, z, 'select'); return; }
  if (v.slice(a - w.length, a) === w && v.slice(z, z + w.length) === w) { ta.setRangeText(sel, a - w.length, z + w.length, 'select'); return; }
  ta.setRangeText(w + sel + w, a, z, 'end');
  if (!sel) ta.setSelectionRange(a + w.length, a + w.length); else ta.setSelectionRange(a + w.length, z + w.length);
}

/** Thêm / bỏ tiền tố ở đầu các dòng đang chọn (# , - , 1. , - [ ] , > ). */
export function prefixLines(ta, p) {
  const v = ta.value;
  const a = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
  let z = v.indexOf('\n', ta.selectionEnd); if (z < 0) z = v.length;
  const lines = v.slice(a, z).split('\n');
  const strip = (l) => l.replace(/^(#{1,2}\s+|>\s?|\s*[-*•]\s+\[( |x|X)\]\s+|\s*[-*•]\s+|\s*\d{1,3}[.)]\s+)/, '');
  const has = lines.every((l) => !l.trim() || (p === '1. ' ? /^\s*\d{1,3}[.)]\s+/.test(l) : l.startsWith(p)));
  const next = lines.map((l, i) => (!l.trim() && lines.length > 1 ? l : has ? strip(l) : (p === '1. ' ? `${i + 1}. ` : p) + strip(l))).join('\n');
  ta.setRangeText(next, a, z, 'end');
  ta.setSelectionRange(a + next.length, a + next.length);
}

// ---------------- Soạn trực tiếp (WYSIWYG) ----------------
/** HTML trong ô soạn → ký hiệu để lưu (ngược với mdNote). */
export function htmlToMd(root) {
  const inl = (node) => {
    let s = '';
    node.childNodes.forEach((c) => {
      if (c.nodeType === 3) { s += c.nodeValue.replace(/ /g, ' '); return; }
      if (c.nodeType !== 1) return;
      const t = c.tagName, inner = () => inl(c);
      if (c.classList?.contains('md-box')) return;
      if (t === 'BR') s += '\n';
      else if (t === 'B' || t === 'STRONG') s += wrapM('**', inner());
      else if (t === 'I' || t === 'EM') s += wrapM('_', inner());
      else if (t === 'U' || t === 'INS') s += wrapM('++', inner());
      else if (t === 'S' || t === 'STRIKE' || t === 'DEL') s += wrapM('~~', inner());
      else if (t === 'MARK') s += wrapM('==', inner());
      else if (t === 'A') { const h = c.getAttribute('href') || ''; const x = inner(); s += /^https?:/.test(h) && x !== h ? `[${x}](${h})` : x; }
      else if (t === 'SPAN') {
        const st = c.getAttribute('style') || '';
        let x = inner();
        if (/font-weight:\s*(bold|[6-9]00)/.test(st)) x = wrapM('**', x);
        if (/font-style:\s*italic/.test(st)) x = wrapM('_', x);
        if (/text-decoration[^;]*underline/.test(st)) x = wrapM('++', x);
        if (/text-decoration[^;]*line-through/.test(st)) x = wrapM('~~', x);
        if (/background(-color)?:/.test(st)) x = wrapM('==', x);
        s += x;
      } else if (/^(DIV|P|H\d|BLOCKQUOTE|UL|OL|LI)$/.test(t)) s += '\n' + blocks(c).join('\n') + '\n';
      else s += inner();
    });
    return s;
  };
  // Ký hiệu bọc phải sát chữ: "** đậm **" → " **đậm** "
  const wrapM = (m, x) => { if (!x.trim()) return x; const a = x.match(/^\s*/)[0], z = x.match(/\s*$/)[0]; return a + m + x.trim() + m + z; };
  const blocks = (node) => {
    const out = [];
    let buf = '';
    const flush = () => { if (buf !== '') { buf.split('\n').forEach((l) => out.push(l)); buf = ''; } };
    node.childNodes.forEach((c) => {
      const t = c.nodeType === 1 ? c.tagName : '';
      if (t === 'UL' || t === 'OL') {
        flush();
        const chk = c.classList.contains('md-check'), st0 = +(c.getAttribute && c.getAttribute('start')) || 1;
        [...c.children].filter((li) => li.tagName === 'LI').forEach((li, i) => {
          const txt = inl(li).replace(/\n+/g, ' ').trim();
          const lui = ' '.repeat(+(li.getAttribute && li.getAttribute('data-in')) || 0);
          out.push(lui + (chk ? `- [${li.classList.contains('done') ? 'x' : ' '}] ${txt}` : t === 'OL' ? `${st0 + i}. ${txt}` : `- ${txt}`));
        });
      } else if (t === 'H3' || t === 'H1' || t === 'H2') { flush(); out.push('# ' + inl(c).trim()); }
      else if (t === 'H4' || t === 'H5') { flush(); out.push('## ' + inl(c).trim()); }
      else if (t === 'BLOCKQUOTE') { flush(); inl(c).split('\n').filter((l) => l.trim()).forEach((l) => out.push('> ' + l.trim())); }
      else if (t === 'DIV' || t === 'P') {
        flush();
        // Dòng trống dựng sẵn; trình duyệt nhân bản lớp này cho dòng mới gõ sau Enter → chỉ coi là trống khi không có chữ.
        if (c.classList.contains('md-gap') && !c.textContent.trim()) { out.push(''); return; }
        const inner = c.querySelector('ul,ol,h3,h4,blockquote,div,p') ? blocks(c) : inl(c).split('\n');
        if (!inner.length || (inner.length === 1 && !inner[0].trim() && !c.querySelector('br'))) out.push('');
        else inner.forEach((l) => out.push(l));
      } else buf += c.nodeType === 3 ? c.nodeValue.replace(/ /g, ' ') : t === 'BR' ? '\n' : inl({ childNodes: [c] });
    });
    flush();
    return out;
  };
  return blocks(root).join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Lệnh định dạng cho ô soạn trực tiếp. k: bold | italic | underline | strike | mark | h | ul | ol | check | quote */
export function richCmd(el, k) {
  el.focus();
  const sel = window.getSelection();
  const blockOf = (n) => { while (n && n !== el) { if (n.nodeType === 1 && /^(H3|H4|BLOCKQUOTE|LI|DIV|P)$/.test(n.tagName)) return n; n = n.parentNode; } return null; };
  if (k === 'bold' || k === 'italic' || k === 'underline') { document.execCommand(k); return; }
  if (k === 'strike') { document.execCommand('strikeThrough'); return; }
  if (k === 'mark') {
    const r = sel.rangeCount ? sel.getRangeAt(0) : null; if (!r) return;
    let m = r.commonAncestorContainer; while (m && m !== el && m.tagName !== 'MARK') m = m.parentNode;
    if (m && m.tagName === 'MARK') { m.replaceWith(...m.childNodes); return; } // bỏ tô sáng
    if (r.collapsed) return;
    const mk = document.createElement('mark');
    mk.appendChild(r.extractContents()); r.insertNode(mk);
    sel.removeAllRanges(); const nr = document.createRange(); nr.selectNodeContents(mk); sel.addRange(nr);
    return;
  }
  const b = blockOf(sel.anchorNode);
  if (k === 'h') { document.execCommand('formatBlock', false, b && b.tagName === 'H3' ? 'div' : 'h3'); return; }
  if (k === 'quote') { document.execCommand('formatBlock', false, b && b.tagName === 'BLOCKQUOTE' ? 'div' : 'blockquote'); return; }
  if (k === 'ul') { document.execCommand('insertUnorderedList'); fixCheck(el, false); return; }
  if (k === 'ol') { document.execCommand('insertOrderedList'); return; }
  if (k === 'check') {
    let ul = sel.anchorNode; while (ul && ul !== el && ul.tagName !== 'UL') ul = ul.parentNode;
    if (!ul || ul === el || ul.tagName !== 'UL') { document.execCommand('insertUnorderedList'); ul = sel.anchorNode; while (ul && ul !== el && ul.tagName !== 'UL') ul = ul.parentNode; }
    if (ul && ul.tagName === 'UL') { const on = !ul.classList.contains('md-check'); ul.classList.toggle('md-check', on); fixCheck(el, true); }
  }
}
/** Ô tích trong danh sách md-check: thêm hộp chạm được (không sửa chữ được). */
export function fixCheck(el) {
  el.querySelectorAll('ul').forEach((ul) => {
    const chk = ul.classList.contains('md-check');
    [...ul.children].forEach((li) => {
      const box = li.querySelector(':scope > .md-box');
      if (chk && !box) { const s = document.createElement('span'); s.className = 'md-box'; s.contentEditable = 'false'; s.textContent = li.classList.contains('done') ? '✓' : ''; li.prepend(s); }
      if (!chk && box) box.remove();
    });
  });
}

/** Bút phê D-Office là chuỗi dòng “Tên - dd/mm/yyyy hh:mm:ss” xen dòng ý kiến: tách thành từng lượt. */
export function butPheList(text) {
  const out = [];
  String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const m = l.match(/^(.+?)\s+-\s+(\d{1,2}\/\d{1,2}\/\d{4})(?:\s+(\d{1,2}:\d{2}))?/);
    if (m) out.push({ ai: m[1], ngay: m[2].replace(/\/\d{4}$/, ''), gio: m[3] || '', y: [] });
    else if (out.length) out[out.length - 1].y.push(l);
    else out.push({ ai: '', ngay: '', gio: '', y: [l] });
  });
  return out;
}
