// Hai máy cùng sửa một ghi chú: máy chủ giữ cả hai bản; ở đây so hai bản cạnh nhau rồi chọn.
import * as store from './store.js';
import { html } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';

const DUOI = / ?\(bản sửa \d\d:\d\d \d\d\/\d\d\)$/;
const con = (n) => n && !n.archived;
/** Cặp [bản gốc, bản sửa trùng] của một ghi chú, null nếu không còn trùng. */
export function capTrung(n) {
  if (!con(n)) return null;
  if (n.ban_trung_cua) { const g = store.get('ghi_chu', n.ban_trung_cua); return con(g) ? [g, n] : null; }
  const s = store.all('ghi_chu').find((x) => x.ban_trung_cua === n.id);
  return s ? [n, s] : null;
}

export function moSoSanh(id) {
  const c = capTrung(store.get('ghi_chu', id));
  if (!c) { toast('Ghi chú này không còn bản trùng.'); return; }
  const [g, s] = c, luc = (n) => (n.updated_at ? new Date(n.updated_at).toLocaleString('vi-VN') : '');
  const dong = (n) => [n.tieu_de && String(n.tieu_de).replace(DUOI, ''), ...String(n.noi_dung || '').split('\n')].filter((x) => x !== undefined);
  const cot = (n, kia, ten, k) => { const co = new Set(dong(kia)); return html`<section class="ss-cot"><h4>${ten}<small>${luc(n)}</small></h4>
    <div class="ss-chu">${dong(n).map((l) => html`<p class="${l && !co.has(l) ? 'khac' : ''}">${l || ' '}</p>`)}</div><button class="btn" data-ss="${k}">Lấy bản này</button></section>`; };
  const box = document.createElement('div'); box.className = 'so-sanh';
  box.innerHTML = html`<p class="hint">Dòng tô màu chỉ có ở một bên. Bản không chọn được đưa vào lưu trữ, không mất.</p>
    <div class="ss">${cot(g, s, 'Bản đang dùng', 'goc')}${cot(s, g, 'Bản sửa tách riêng', 'sao')}</div>
    <div class="form-actions"><button class="btn btn-ghost" data-ss="ca">Giữ cả hai thành hai ghi chú</button></div>`.__raw;
  const sheet = openSheet(box, { title: 'Hai bản của một ghi chú' });
  box.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-ss]')?.dataset.ss; if (!k) return;
    sheet.close();
    try {
      if (k === 'ca') { await store.update('ghi_chu', s.id, { ban_trung_cua: '' }); toast('Đã giữ thành hai ghi chú riêng', { kind: 'ok' }); return; }
      const cu = { tieu_de: g.tieu_de || '', noi_dung: g.noi_dung || '', tom_tat: g.tom_tat || '' };
      if (k === 'sao') await store.update('ghi_chu', g.id, { tieu_de: String(s.tieu_de || '').replace(DUOI, ''), noi_dung: s.noi_dung || '', tom_tat: s.tom_tat || '' }, { goc: g });
      await store.archive('ghi_chu', s.id);
      toast('Đã chọn xong, bản kia nằm trong lưu trữ', { kind: 'ok', actionLabel: 'Hoàn tác', onAction: async () => { try { await store.restore('ghi_chu', s.id); if (k === 'sao') await store.update('ghi_chu', g.id, cu); } catch (err) { errorToast(err); } } });
    } catch (err) { errorToast(err); }
  });
}

/** Báo ngay khi máy chủ vừa tách hai bản. */
export function batBaoTrung() {
  store.onTrung(({ goc, sao, daXoa }) => toast(daXoa ? 'Ghi chú này đã bị xóa ở máy khác. Phần vừa sửa được giữ thành ghi chú mới.' : 'Ghi chú này vừa được sửa ở máy khác. Đã giữ cả hai bản.',
    { ms: 12000, actionLabel: daXoa ? 'Mở' : 'So sánh', onAction: () => (daXoa ? document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'ghi_chu/' + sao })) : moSoSanh(goc)) }));
}
