// Gõ [[ trong ghi chú: hiện danh sách ghi chú để chọn, chèn [[tên]].
import * as store from './store.js';
import { html, fold } from './util.js';
import { icon } from './icons.js';
import { lapChiMuc, tenGhiChu, tenSach, khoa } from './lienket.js';
import { isPrompt } from './prompts.js';

let cm = null, cmBan = -1;
/** Chỉ mục liên kết, chỉ lập lại khi dữ liệu đổi. */
export function chiMuc() {
  const b = store.getState().ban;
  if (!cm || cmBan !== b) { cm = lapChiMuc(store.all('ghi_chu')); cmBan = b; }
  return cm;
}

/** Cho mdNote/mdInline: [[tên]] → liên kết bấm được; chưa có ghi chú thì bấm để tạo. */
export function veLienKet(ten, chu, esc) {
  const n = chiMuc().tim(ten);
  return n ? `<a class="md-lk" role="link" tabindex="0" data-open="ghi_chu/${esc(n.id)}">${esc(chu || tenGhiChu(n))}</a>`
    : `<a class="md-lk moi" role="link" tabindex="0" data-lk-moi="${esc(ten)}" title="Chưa có ghi chú này, bấm để tạo">${esc(chu || ten)}</a>`;
}

/** box: khung soạn; maNay(): mã ghi chú đang soạn. Danh sách hiện ngay trên thanh công cụ để không bị bàn phím che. */
export function batGoiY(box, maNay) {
  let mo = null; // { o, dau, het, ds, chon }
  const khung = () => { let k = box.querySelector('.lk-goi'); if (!k) { k = document.createElement('div'); k.className = 'lk-goi'; k.id = 'lk-goi'; k.setAttribute('role', 'listbox'); k.setAttribute('aria-label', 'Chọn ghi chú để liên kết'); box.querySelector('.ne-bar')?.prepend(k); } return k; };
  const dong = () => { mo = null; box.querySelector('.lk-goi')?.remove(); };
  /** Đoạn [[… ngay trước con trỏ. */
  function doc() {
    const e = document.activeElement; let o, chu, vt;
    if (!box.contains(e)) return null;
    if (e.matches('.ne-rich')) { const s = window.getSelection(); o = s.anchorNode; if (!s.isCollapsed || o?.nodeType !== 3) return null; chu = o.data; vt = s.anchorOffset; }
    else if (e.matches('.ne-item,.ne-new')) { o = e; chu = e.value; vt = e.selectionStart; }
    else return null;
    const m = /\[\[([^[\]\n|]{0,80})$/.exec(chu.slice(0, vt)); if (!m) return null;
    return { o, dau: vt - m[0].length, het: vt + (chu.slice(vt, vt + 2) === ']]' ? 2 : 0), q: m[1] };
  }
  function cap() {
    const d = doc(); if (!d) { if (mo) dong(); return; }
    const t = fold(d.q).split(' ').filter(Boolean), I = chiMuc();
    let ds = store.all('ghi_chu').filter((n) => n.id !== maNay() && !isPrompt(n)).map((n) => ({ n, ten: tenGhiChu(n) }))
      .filter((x) => x.ten && t.every((w) => fold(x.ten).includes(w)) && I.tim(x.ten)?.id === x.n.id);
    const dau = (x) => (t.length && fold(x.ten).startsWith(t[0]) ? 0 : 1);
    ds = ds.sort((a, b) => dau(a) - dau(b) || (a.n.updated_at < b.n.updated_at ? 1 : -1)).slice(0, 6);
    if (tenSach(d.q) && !ds.some((x) => khoa(x.ten) === khoa(d.q))) ds.push({ ten: d.q.trim(), moi: true });
    mo = { ...d, ds, chon: 0 };
    khung().innerHTML = ds.length ? ds.map((x, i) => html`<button type="button" role="option" data-gy="${i}" aria-selected="${String(i === 0)}">${icon(x.moi ? 'plus' : 'note')}<span>${x.moi ? `Liên kết tới “${x.ten}” (chưa có ghi chú)` : x.ten}</span></button>`.__raw).join('') : '<p class="hint">Không có ghi chú nào khớp.</p>';
  }
  function chon(i) {
    const x = mo?.ds[i]; if (!x) return;
    const { o, dau } = mo, chu = `[[${tenSach(x.ten)}]]`, het = Math.min(mo.het, (o.data ?? o.value).length); dong();
    if (o.nodeType === 3) {
      const r = document.createRange(), s = window.getSelection(); r.setStart(o, dau); r.setEnd(o, het); s.removeAllRanges(); s.addRange(r);
      document.execCommand('insertText', false, chu);
    } else { o.setRangeText(chu, dau, het, 'end'); o.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  const danh = () => box.querySelectorAll('[data-gy]').forEach((b, i) => { b.setAttribute('aria-selected', String(i === mo.chon)); if (i === mo.chon) b.scrollIntoView({ block: 'nearest' }); });
  box.addEventListener('input', cap);
  box.addEventListener('keyup', (e) => { if (/^Arrow(Left|Right)|Home|End$/.test(e.key)) cap(); });
  box.addEventListener('keydown', (e) => {
    if (!mo || e.isComposing || !mo.ds.length || !box.querySelector('.lk-goi')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { mo.chon = (mo.chon + (e.key === 'ArrowDown' ? 1 : -1) + mo.ds.length) % mo.ds.length; danh(); }
    else if ((e.key === 'Enter' && !e.metaKey && !e.ctrlKey) || e.key === 'Tab') chon(mo.chon);
    else if (e.key === 'Escape') dong();
    else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  box.addEventListener('mousedown', (e) => { if (e.target.closest('.lk-goi')) e.preventDefault(); }); // giữ con trỏ trong ô soạn
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-gy]'); if (b) { e.stopPropagation(); chon(+b.dataset.gy); } else if (mo) cap(); });
  box.addEventListener('focusout', () => setTimeout(() => { if (mo && !doc()) dong(); }, 200));
  return {
    /** Nút trên thanh định dạng: chèn [[ ở con trỏ rồi mở danh sách (bàn phím điện thoại khó gõ dấu ngoặc vuông). */
    bam() {
      const r = box.querySelector('.ne-rich'); if (!r) return;
      const s = window.getSelection();
      if (!s.anchorNode || !r.contains(s.anchorNode)) { r.focus(); const g = document.createRange(); g.selectNodeContents(r); g.collapse(false); s.removeAllRanges(); s.addRange(g); }
      document.execCommand('insertText', false, '[['); cap();
    }
  };
}
