// Việc con: các bước của một việc, lưu ngay trong trường viec_con, mỗi dòng "- [ ] bước" hoặc "- [x] bước".
import * as store from './store.js';
import { html, raw } from './util.js';
import { toast, errorToast } from './ui.js';
import { iconHtml } from './icons.js';

/** Chữ → [{ x: đã xong, t: tên bước }]. Dòng không có ô tích vẫn nhận là bước chưa xong. */
export function docBuoc(text) {
  return String(text || '').split('\n').map((l) => {
    const m = /^\s*(?:[-*•]\s*)?(?:\[([ xX]?)\]\s*)?(.*)$/.exec(l);
    return { x: /x/i.test(m[1] || ''), t: m[2].trim() };
  }).filter((b) => b.t);
}
export const ghiBuoc = (ds) => ds.filter((b) => b.t.trim()).map((b) => `- [${b.x ? 'x' : ' '}] ${b.t.trim()}`).join('\n');
export function tienDo(v) { const ds = docBuoc(v?.viec_con); return { xong: ds.filter((b) => b.x).length, tong: ds.length }; }

/** Tìm lại đúng bước sau khi danh sách có thể đã đổi ở máy khác: ưu tiên cùng vị trí, rồi cùng tên. */
export const timBuoc = (ds, i, t) => (ds[i]?.t === t ? i : ds.findIndex((b) => b.t === t));

/** Tích / bỏ tích một bước. Xong hết các bước thì mời đánh dấu xong cả việc. */
export function tichBuoc(id, i, t) {
  const v = store.get('viec', id); if (!v) return;
  const ds = docBuoc(v.viec_con), k = timBuoc(ds, i, t); if (k < 0) return;
  ds[k].x = !ds[k].x;
  navigator.vibrate?.(10);
  store.update('viec', id, { viec_con: ghiBuoc(ds) }).catch(errorToast);
  moiXong(id, ds);
}
function moiXong(id, ds) {
  const v = store.get('viec', id);
  if (!ds.length || !ds.every((b) => b.x) || !v || v.trang_thai === 'Xong') return;
  toast(`Đã xong cả ${ds.length} bước`, { kind: 'ok', ms: 6000, actionLabel: 'Xong việc', onAction: () => store.update('viec', id, { trang_thai: 'Xong' }).catch(errorToast) });
}

// ---------------- Trong danh sách việc ----------------
const dangMo = new Set();
/** Nhãn "2/5" trên dòng việc, chạm để mở các bước ngay tại chỗ. */
export function nhanCon(v) {
  const { xong, tong } = tienDo(v); if (!tong) return '';
  const mo = dangMo.has(v.id);
  return html`<button type="button" class="vc-chip ${xong === tong ? 'du' : ''}" data-vc-mo="${v.id}" aria-expanded="${mo}" aria-label="${xong} trên ${tong} bước đã xong, ${mo ? 'thu lại' : 'xem các bước'}">${raw(iconHtml('list'))}${xong}/${tong}</button>`;
}
export const dongCon = (v) => (dangMo.has(v.id) ? dsBuoc(v) : '');
export function dsBuoc(v) {
  const ds = docBuoc(v?.viec_con); if (!ds.length) return '';
  return html`<ul class="vc-ds">${ds.map((b, i) => html`<li><button type="button" class="vc-dong ${b.x ? 'xong' : ''}" data-vc-tich="${v.id}|${i}" data-t="${b.t}" role="checkbox" aria-checked="${b.x}"><i></i><span>${b.t}</span></button></li>`)}</ul>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-vc-mo], [data-vc-tich]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.vcMo) { const id = b.dataset.vcMo; if (!dangMo.delete(id)) dangMo.add(id); document.dispatchEvent(new CustomEvent('bnth-rerender')); return; }
  const [id, i] = b.dataset.vcTich.split('|');
  tichBuoc(id, +i, b.dataset.t);
}, true);

// ---------------- Ô soạn trong biểu mẫu việc ----------------
/** Khung trong biểu mẫu. Việc mới: giữ trong ô ẩn, lưu cùng biểu mẫu. Việc đã có: tích, sửa, thêm là lưu ngay. */
export const khungCon = (v, coMa) => html`<div class="field vc" data-vc="${coMa ? v.id : ''}"><label for="vc-them">Việc con <small class="vc-dem"></small></label>
  ${coMa ? '' : html`<input type="hidden" name="viec_con" value="${v.viec_con || ''}">`}<ul class="vc-soan"></ul>
  <input id="vc-them" class="vc-them" placeholder="＋ Thêm bước" enterkeyhint="next" autocomplete="off"></div>`;

export function batCon(form) {
  const box = form.querySelector('.vc'); if (!box) return;
  const id = box.dataset.vc, an = box.querySelector('input[type=hidden]'), ul = box.querySelector('.vc-soan'), them = box.querySelector('.vc-them');
  const lay = () => (id ? store.get('viec', id)?.viec_con : an.value) || '';
  const ve = () => {
    const ds = docBuoc(lay()), x = ds.filter((b) => b.x).length;
    box.querySelector('.vc-dem').textContent = ds.length ? `${x}/${ds.length} đã xong` : '';
    ul.innerHTML = html`${ds.map((b, i) => html`<li data-i="${i}" data-t="${b.t}" class="${b.x ? 'xong' : ''}"><button type="button" class="vc-o" role="checkbox" aria-checked="${b.x}" aria-label="${b.t}"><i></i></button><input value="${b.t}" aria-label="Tên bước" autocomplete="off"><button type="button" class="vc-bo" aria-label="Bỏ bước ${b.t}">${raw(iconHtml('close'))}</button></li>`)}`.__raw;
  };
  // Mỗi thao tác áp lên bản mới nhất, để không đè mất bước vừa thêm ở máy khác.
  const lam = (fn) => {
    const ds = docBuoc(lay()), cu = ghiBuoc(ds); fn(ds);
    const moi = ghiBuoc(ds); if (moi === cu) return ds;
    if (id) store.update('viec', id, { viec_con: moi }).catch(errorToast);
    else { an.value = moi; an.dispatchEvent(new Event('input', { bubbles: true })); }
    return ds;
  };
  const cua = (li) => (ds) => timBuoc(ds, +li.dataset.i, li.dataset.t);
  const themVao = () => {
    const moi = docBuoc(them.value); if (!moi.length) return false;
    them.value = ''; lam((ds) => ds.push(...moi)); ve(); return true;
  };
  ul.addEventListener('click', (e) => {
    const li = e.target.closest('li'), b = e.target.closest('button'); if (!b) return;
    const k = cua(li);
    if (b.matches('.vc-bo')) {
      let cu = null;
      lam((ds) => { const i = k(ds); if (i >= 0) cu = [i, ds.splice(i, 1)[0]]; }); ve();
      if (cu) toast('Đã bỏ bước', { actionLabel: 'Hoàn tác', onAction: () => { lam((ds) => ds.splice(cu[0], 0, cu[1])); ve(); } });
      return;
    }
    const ds = lam((x) => { const i = k(x); if (i >= 0) x[i].x = !x[i].x; }); ve();
    if (id) moiXong(id, ds);
  });
  ul.addEventListener('change', (e) => {
    const li = e.target.closest('li'), k = cua(li), t = e.target.value.replace(/\s+/g, ' ').trim();
    lam((ds) => { const i = k(ds); if (i < 0) return; if (t) ds[i].t = t; else ds.splice(i, 1); });
    setTimeout(() => { const a = ul.contains(document.activeElement) ? document.activeElement.closest('li')?.dataset.i : null; ve(); if (a != null) ul.querySelector(`li[data-i="${a}"] input`)?.focus(); }, 0);
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (!e.target.matches('input')) return;
    e.preventDefault(); // không gửi cả biểu mẫu
    if (e.target === them) themVao(); else them.focus();
  });
  them.addEventListener('paste', (e) => {
    const s = e.clipboardData?.getData('text/plain') || ''; if (!s.includes('\n')) return;
    e.preventDefault(); them.value = ''; lam((ds) => ds.push(...docBuoc(s))); ve();
  });
  them.addEventListener('change', themVao);
  form.addEventListener('submit', themVao, true); // bấm Lưu khi còn chữ trong ô thêm bước
  ve();
}
