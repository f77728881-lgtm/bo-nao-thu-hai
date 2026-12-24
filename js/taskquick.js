// Thao tác nhanh trên một việc, không phải mở biểu mẫu: dời hạn (Hôm nay / Mai / Thứ 2 tới), đổi trạng thái, gấp.
// Máy tính: nút hiện khi rê chuột lên dòng. Điện thoại: vuốt trái dòng việc mở bảng thao tác nhanh.
import * as store from './store.js';
import { html, today, addDays, whenLabel } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';
import { moTapTrung } from './taptrung.js';

const keepTime = (han, d) => d + (han && han.length > 10 ? han.slice(10) : '');
const nextMon = (t) => { const wd = new Date(t + 'T00:00:00Z').getUTCDay(); return addDays(t, ((8 - wd) % 7) || 7); };

export async function doQuick(id, kind) {
  const v = store.get('viec', id); if (!v) return;
  const t = today();
  const before = { han: v.han || '', trang_thai: v.trang_thai, gap: !!v.gap };
  let data, msg;
  if (kind === '0') { data = { han: keepTime(v.han, t) }; msg = 'Hạn: hôm nay'; }
  else if (kind === '1') { data = { han: keepTime(v.han, addDays(t, 1)) }; msg = 'Hạn: mai'; }
  else if (kind === 'mon') { data = { han: keepTime(v.han, nextMon(t)) }; msg = 'Hạn: ' + whenLabel(nextMon(t)); }
  else if (kind === 'doing') { data = { trang_thai: 'Đang làm' }; msg = 'Đang làm'; }
  else if (kind === 'wait') { data = { trang_thai: 'Chờ' }; msg = 'Chuyển sang Chờ'; }
  else if (kind === 'done') { data = { trang_thai: 'Xong' }; msg = 'Đã xong'; }
  else if (kind === 'gap') { data = { gap: !v.gap }; msg = v.gap ? 'Bỏ gấp' : 'Đánh dấu gấp'; }
  else return;
  try {
    await store.update('viec', id, data);
    toast(msg, { actionLabel: 'Hoàn tác', onAction: () => store.update('viec', id, before) });
  } catch (e) { errorToast(e); }
}

/** Bảng thao tác nhanh (vuốt trái trên điện thoại). */
export function openTaskActions(id, openFull, opt = {}) {
  const v = store.get('viec', id); if (!v) return;
  const box = document.createElement('div');
  const b = (k, l) => html`<button class="qa-big" data-k="${k}">${l}</button>`;
  box.innerHTML = html`<p class="hint">${v.ten}${v.han ? ' · hạn ' + whenLabel(v.han) : ''}</p>
    <h4 class="ios-g">Dời hạn</h4><div class="qa-grid">${b('0', 'Hôm nay')}${b('1', 'Mai')}${b('mon', 'Thứ 2 tới')}</div>
    <h4 class="ios-g">Trạng thái</h4><div class="qa-grid">${b('doing', 'Đang làm')}${b('wait', 'Chờ')}${b('done', 'Xong')}</div>
    <div class="qa-grid" style="margin-top:12px">${b('gap', v.gap ? 'Bỏ gấp' : 'Gấp')}${b('xep', 'Xếp giờ làm')}${v.trang_thai !== 'Xong' ? b('tg', '▶ Tập trung') : ''}${b('open', 'Mở chi tiết')}${opt.archive ? b('arch', 'Bỏ (lưu trữ)') : ''}</div>`.__raw;
  const sh = openSheet(box, { title: 'Thao tác nhanh' });
  box.querySelectorAll('[data-k]').forEach((x) => (x.onclick = () => {
    sh.close();
    if (x.dataset.k === 'open') setTimeout(() => openFull?.(id), 200);
    else if (x.dataset.k === 'arch') opt.archive();
    else if (x.dataset.k === 'tg') setTimeout(() => moTapTrung(id), 60);
    else if (x.dataset.k === 'xep') document.dispatchEvent(new CustomEvent('bnth-xep', { detail: id }));
    else doQuick(id, x.dataset.k);
  }));
}

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-qa-task]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const [id, k] = b.dataset.qaTask.split('|');
  doQuick(id, k);
}, true);
