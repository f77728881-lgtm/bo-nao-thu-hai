// Định dạng ghi chú (lưu dạng ký hiệu, hiển thị đẹp):
//   **đậm**  _nghiêng_  ++gạch chân++  ~~gạch ngang~~  ==tô sáng==  [chữ](link)
//   # Tiêu đề   ## Tiêu đề nhỏ   - gạch đầu dòng   1. đánh số   - [ ] việc / - [x] đã xong   > trích dẫn
import { esc } from './util.js';

/** Định dạng trong một dòng (đã thoát HTML trước). */
export function mdInline(s) {
  return esc(s)
    .replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => `<a href="${u.replace(/"/g, '%22')}" target="_blank" rel="noopener noreferrer">${t}</a>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/\+\+([^+\n]+)\+\+/g, '<u>$1</u>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
    .replace(/(^|[\s(>])_([^_\n]+)_(?=$|[\s).,!?:;<])/g, '$1<i>$2</i>')
    .replace(/(^|[\s(>])\*([^*\n]+)\*(?=$|[\s).,!?:;<])/g, '$1<i>$2</i>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
}

/** Cả ghi chú → HTML (khối: tiêu đề, danh sách, ô tích, trích dẫn, đoạn). */
export function mdNote(text) {
  const out = [];
  let list = null; // 'ul' | 'ol' | 'chk'
  const close = () => { if (list) { out.push(list === 'ol' ? '</ol>' : '</ul>'); list = null; } };
  String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((line) => {
    let m;
    if ((m = /^\s*[-*•]\s+\[( |x|X)\]\s+(.*)$/.exec(line))) {
      if (list !== 'chk') { close(); out.push('<ul class="md-check">'); list = 'chk'; }
      out.push(`<li class="${m[1] !== ' ' ? 'done' : ''}"><span class="md-box">${m[1] !== ' ' ? '✓' : ''}</span>${mdInline(m[2])}</li>`);
    } else if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) {
      if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; }
      out.push(`<li>${mdInline(m[1])}</li>`);
    } else if ((m = /^\s*\d{1,3}[.)]\s+(.*)$/.exec(line))) {
      if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; }
      out.push(`<li>${mdInline(m[1])}</li>`);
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
export const mdPlain = (s) => String(s || '').replace(/\*\*|\+\+|~~|==/g, '').replace(/(^|\s)[_*]([^_*\n]+)[_*](?=\s|$)/g, '$1$2').replace(/^#{1,2}\s+|^>\s?/gm, '');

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
