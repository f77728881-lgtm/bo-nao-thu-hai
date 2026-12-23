// Liên quan: từ một bản ghi đi tiếp sang những thứ gắn với nó (ghi chú → dự án → việc → văn bản…).
// Mỗi dòng là một liên kết data-open; mở xong có nút "‹ Quay lại" để về chỗ cũ.
import * as store from './store.js';
import { chiMuc } from './goiylk.js';
import { html, raw, whenLabel, today, dayOf } from './util.js';

const g = (t, id) => (id ? store.get(t, id) : null);
const open = (v) => v.trang_thai !== 'Xong';
const byHan = (a, b) => ((a.han || '9999') < (b.han || '9999') ? -1 : 1);
const dueCls = (h) => (h && dayOf(h) < today() ? 'due over' : h && dayOf(h) === today() ? 'due today' : 'due');
const noteTitle = (n) => n.tieu_de || String(n.noi_dung || '').split('\n')[0].slice(0, 70) || '(không tiêu đề)';

const item = (target, ic, label, meta = '') => html`<li><button type="button" class="lk" data-open="${target}"><span class="lk-ic">${ic}</span><span class="lk-t">${label}${meta ? html`<small>${meta}</small>` : ''}</span><span class="ios-chev">›</span></button></li>`;
const task = (v) => item('viec/' + v.id, v.trang_thai === 'Xong' ? '✅' : '◻️', v.ten, v.han ? raw(`<span class="${dueCls(v.han)}">${whenLabel(v.han)}</span>`) : '');
const group = (ten, rows) => (rows.length ? html`<h5 class="lk-h">${ten}</h5><ul class="lk-list">${rows}</ul>` : '');

/** Khối "Liên quan" cho bản ghi; trả '' nếu không có gì. */
export function relatedHtml(table, r) {
  if (!r) return raw('');
  const parts = [];
  const da = g('du_an', r.du_an_id), lv = g('linh_vuc', r.linh_vuc_id || da?.linh_vuc_id);
  const thuoc = [];
  if (table !== 'du_an' && da) thuoc.push(item('du_an/' + da.id, '📁', da.ten, [da.trang_thai, da.han ? 'hạn ' + whenLabel(da.han) : ''].filter(Boolean).join(' · ')));
  if (table !== 'linh_vuc' && lv) thuoc.push(item('linh_vuc/' + lv.id, lv.bieu_tuong || '🗂', lv.ten, 'lĩnh vực'));
  parts.push(group('Thuộc', thuoc));

  if (table === 'ghi_chu') {
    const I = chiMuc(), toi = I.toi(r), ve = I.nguoc(r.id);
    parts.push(group(`Được nhắc tới ở (${ve.length})`, ve.slice(0, 20).map(({ n, doan }) => item('ghi_chu/' + n.id, '🗒', noteTitle(n), doan && doan !== noteTitle(n) ? doan.slice(0, 120) : ''))));
    parts.push(group('Nhắc tới', toi.slice(0, 20).map((n) => item('ghi_chu/' + n.id, '🗒', noteTitle(n)))));
    const lk = (r.lien_ket || []).map((id) => g('viec', id)).filter(Boolean);
    parts.push(group('Việc tạo từ ghi chú', lk.map(task)));
    if (da) parts.push(group(`Việc cần làm của dự án`, store.all('viec').filter((v) => v.du_an_id === da.id && open(v) && !lk.includes(v)).sort(byHan).slice(0, 6).map(task)));
  }
  if (table === 'viec') {
    parts.push(group('Văn bản', (r.van_ban_ids || []).map((id) => g('van_ban', id)).filter(Boolean).map((d) => item('van_ban/' + d.id, '📄', d.so_hieu, d.trich_yeu ? String(d.trich_yeu).slice(0, 60) : ''))));
    parts.push(group('Ghi chú', store.all('ghi_chu').filter((n) => (n.lien_ket || []).includes(r.id)).map((n) => item('ghi_chu/' + n.id, '🗒', noteTitle(n)))));
    if (da) parts.push(group('Việc khác của dự án', store.all('viec').filter((v) => v.du_an_id === da.id && v.id !== r.id && open(v)).sort(byHan).slice(0, 6).map(task)));
    const truoc = g('viec', r.lap_tu);
    if (truoc) parts.push(group('Kỳ trước', [task(truoc)]));
  }
  if (table === 'du_an') {
    const vs = store.all('viec').filter((v) => v.du_an_id === r.id);
    const mo = vs.filter(open).sort(byHan), xong = vs.length - mo.length;
    parts.push(group(`Việc phải làm (${mo.length} còn · ${xong} xong)`, mo.map(task)));
    parts.push(group('Ghi chú của dự án', store.all('ghi_chu').filter((n) => n.du_an_id === r.id).map((n) => item('ghi_chu/' + n.id, '🗒', noteTitle(n)))));
    const vbIds = [...new Set(vs.flatMap((v) => v.van_ban_ids || []))];
    parts.push(group('Văn bản', vbIds.map((id) => g('van_ban', id)).filter(Boolean).map((d) => item('van_ban/' + d.id, '📄', d.so_hieu, d.han_xu_ly ? 'hạn ' + whenLabel(d.han_xu_ly) : ''))));
  }
  if (table === 'van_ban') {
    const vs = store.all('viec').filter((v) => (v.van_ban_ids || []).includes(r.id));
    const das = [...new Set(vs.map((v) => v.du_an_id).filter(Boolean))].map((id) => g('du_an', id)).filter(Boolean);
    parts.push(group('Dự án', das.map((d) => item('du_an/' + d.id, '📁', d.ten, d.trang_thai))));
  }
  if (table === 'linh_vuc') {
    parts.push(group('Dự án đang chạy', store.all('du_an').filter((d) => d.linh_vuc_id === r.id && d.trang_thai !== 'Xong').map((d) => item('du_an/' + d.id, '📁', d.ten, d.han ? 'hạn ' + whenLabel(d.han) : d.trang_thai))));
    parts.push(group('Việc đang mở', store.all('viec').filter((v) => v.linh_vuc_id === r.id && open(v)).sort(byHan).slice(0, 8).map(task)));
  }
  const body = parts.filter((p) => p && (p.__raw ?? p)).map((p) => p.__raw ?? p).join('');
  return body ? html`<section class="sub related"><h4>🔗 Liên quan</h4>${raw(body)}</section>` : raw('');
}
