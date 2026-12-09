// Xem nhanh một lịch trong app (lịch D-Office, lịch tự tạo): đọc trước, muốn sửa mới bấm Sửa.
import * as store from './store.js';
import { html } from './util.js';
import { openSheet, closeSheet, toast, errorToast, shortTitle } from './ui.js';
import { openRecord } from './form.js';
import { guideFor } from './vankhan.js';

const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const vnDate = (ymd) => { const [y, m, d] = ymd.split('-'); return `${THU[new Date(ymd + 'T00:00:00Z').getUTCDay()]} ${d}/${m}/${y}`; };
// Mô tả lịch D-Office: "Chủ trì: …", "Chuẩn bị: …", "Thành phần: …", "Chi tiết: …" → từng mục.
const KEYS = ['Chủ trì', 'Chuẩn bị', 'Thành phần', 'Chi tiết'];

export function whenText(e) {
  const d0 = String(e.bat_dau || '').slice(0, 10), t0 = String(e.bat_dau || '').slice(11, 16);
  const d1 = String(e.ket_thuc || '').slice(0, 10), t1 = String(e.ket_thuc || '').slice(11, 16);
  if (!d0) return '';
  return `${vnDate(d0)}${t0 ? ' · ' + t0 : ' · cả ngày'}${d1 && d1 !== d0 ? ' → ' + vnDate(d1) + (t1 ? ' ' + t1 : '') : t1 ? '–' + t1 : ''}`;
}

export function openEventView(id) {
  const e = store.get('su_kien', id); if (!e) return openRecord('su_kien', id);
  const st = shortTitle(e.ten || '');
  const parts = [], rest = [];
  let nguon = '';
  String(e.mo_ta || '').split('\n').map((x) => x.trim()).filter(Boolean).forEach((line) => {
    const k = KEYS.find((x) => line.startsWith(x + ':'));
    if (k) parts.push([k, line.slice(k.length + 1).trim()]);
    else if (/^Nguồn:/.test(line)) nguon = line.replace(/^Nguồn:\s*/, '');
    else rest.push(line);
  });
  const g = guideFor(e.ten);
  const box = document.createElement('div');
  box.className = 'gcal-sheet ev-view';
  box.innerHTML = html`${st.tags.length ? html`<p class="gcal-sh-tags">${st.tags.map((x) => html`<span class="tag tag-src ${x === 'P3' ? 'tag-p3' : ''}">${x}</span> `)}</p>` : ''}
    <h3 class="gcal-sh-t">${st.text}</h3>
    <dl class="gcal-sh-dl"><dt>Thời gian</dt><dd>${whenText(e)}</dd>
      ${e.dia_diem ? html`<dt>Địa điểm</dt><dd>${e.dia_diem}</dd>` : ''}
      ${parts.map(([k, v]) => html`<dt>${k}</dt><dd class="ev-multi">${v.replace(/;\s*/g, '\n')}</dd>`)}
      ${e.trang_thai && e.trang_thai !== 'Sắp tới' ? html`<dt>Trạng thái</dt><dd>${e.trang_thai}</dd>` : ''}
      ${e.ket_qua ? html`<dt>Kết quả</dt><dd class="ev-multi">${e.ket_qua}</dd>` : ''}</dl>
    ${rest.length ? html`<p class="ev-note">${rest.join('\n')}</p>` : ''}
    ${g ? html`<a class="ev-guide" href="#/van-khan/${g.id}@${String(e.bat_dau || '').slice(0, 10)}">✦ ${g.id === 'vieng_tang' ? 'Lưu ý khi đi viếng' : 'Lưu ý & văn khấn: ' + g.ten}</a>` : ''}
    ${nguon ? html`<p class="hint">${nguon}${e.doffice_id ? ' · tự cập nhật khi D-Office đổi' : ''}</p>` : ''}
    <div class="form-actions">
      ${e.dia_diem ? html`<a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.dia_diem)}" target="_blank" rel="noopener">Chỉ đường</a>` : ''}
      ${e.trang_thai === 'Sắp tới' || !e.trang_thai ? html`<button type="button" class="btn btn-ghost" data-ev-done>Đã diễn ra</button>` : ''}
      <span class="spacer"></span><button type="button" class="btn btn-primary" data-ev-edit>Sửa · ghi kết quả</button></div>`.__raw;
  openSheet(box, { title: 'Chi tiết lịch' });
  box.querySelector('[data-ev-edit]').onclick = () => { closeSheet(); setTimeout(() => openRecord('su_kien', id), 200); };
  const dn = box.querySelector('[data-ev-done]');
  if (dn) dn.onclick = async () => { try { await store.update('su_kien', id, { trang_thai: 'Đã diễn ra' }); toast('Đã đánh dấu đã diễn ra', { kind: 'ok' }); closeSheet(); } catch (err) { errorToast(err); } };
}
