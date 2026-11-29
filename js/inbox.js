// Inbox cần xếp: đứng đầu màn Hôm nay, mỗi ghi chú có nút xếp ngay tại chỗ.
// Chỉ biến mất khi đã có chỗ ở (dự án / lĩnh vực / Công việc / Cá nhân / Lưu trữ) hoặc đã thành việc.
import * as store from './store.js';
import { html, raw, fold } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';
import { isInboxNote } from './notes.js';

const MAIN = ['#0_Inbox', '#1_Work', '#2_Life', '#3_Archive'];
const extra = (n) => (n.nhan || []).filter((x) => !MAIN.some((k) => fold(k) === fold(x)));
const title = (n) => n.tieu_de || String(n.noi_dung || '').split('\n')[0].slice(0, 90) || '(không tiêu đề)';

export function inboxCard() {
  const list = store.all('ghi_chu').filter(isInboxNote).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  if (!list.length) return raw('');
  const row = (n) => html`<li class="row ib" data-ib="${n.id}">
    <div class="row-main"><button class="ib-t" data-open="ghi_chu/${n.id}">${title(n)}</button>
      ${n.noi_dung && n.tieu_de ? html`<div class="row-sub">${String(n.noi_dung).slice(0, 110)}</div>` : ''}
      <div class="ib-acts">
        <button class="chip" data-ib-act="noi|${n.id}">📁 Vào dự án / lĩnh vực</button>
        <button class="chip" data-ib-act="viec|${n.id}">✅ Thành việc</button>
        <button class="chip" data-ib-act="#1_Work|${n.id}">💼 Công việc</button>
        <button class="chip" data-ib-act="#2_Life|${n.id}">🏠 Cá nhân</button>
        <button class="chip ib-arch" data-ib-act="#3_Archive|${n.id}">Lưu trữ</button>
      </div></div></li>`;
  return html`<section class="card inbox-now">
    <h3 class="card-title">📥 Inbox cần xếp <span class="count">${list.length}</span></h3>
    <p class="hint">Xếp xong mục nào, mục đó biến mất. Trên điện thoại: vuốt phải để chọn dự án, vuốt trái để lưu trữ.</p>
    <ul class="list">${list.slice(0, 6).map(row)}</ul>
    ${list.length > 6 ? html`<a class="more-link" href="#/ghi-chu" data-open-inbox>Còn ${list.length - 6} mục: mở Inbox</a>` : ''}
  </section>`;
}

async function datNhan(id, key) {
  const n = store.get('ghi_chu', id); if (!n) return;
  const before = { nhan: n.nhan || [] };
  try {
    await store.update('ghi_chu', id, { nhan: [key, ...extra(n)] });
    const ten = { '#1_Work': 'Công việc', '#2_Life': 'Cá nhân', '#3_Archive': 'Lưu trữ' }[key];
    toast(`Đã xếp vào ${ten}`, { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
  } catch (e) { errorToast(e); }
}

/** Chọn dự án đang chạy hoặc lĩnh vực cho một ghi chú. */
export function chonNoi(id) {
  const n = store.get('ghi_chu', id); if (!n) return;
  const da = store.all('du_an').filter((d) => d.trang_thai === 'Đang làm' || d.trang_thai === 'Tạm dừng');
  const lv = store.all('linh_vuc').sort((a, b) => (a.thu_tu || 99) - (b.thu_tu || 99));
  const box = document.createElement('div');
  box.innerHTML = html`<p class="hint">“${title(n)}”</p>
    ${da.length ? html`<h4 class="ios-g">Dự án đang chạy</h4><ul class="ios-list">${da.map((d) => html`<li><button class="ios-row" data-noi="du_an|${d.id}"><span class="ios-t">📁 ${d.ten}<small>${d.han ? 'hạn ' + d.han : ''}</small></span></button></li>`)}</ul>` : ''}
    <h4 class="ios-g">Lĩnh vực</h4><ul class="ios-list">${lv.map((a) => html`<li><button class="ios-row" data-noi="linh_vuc|${a.id}"><span class="ios-t">${a.bieu_tuong || '🗂'} ${a.ten}<small>${a.nhom || ''}</small></span></button></li>`)}</ul>`.__raw;
  const sh = openSheet(box, { title: 'Xếp vào đâu?' });
  box.querySelectorAll('[data-noi]').forEach((b) => (b.onclick = async () => {
    const [t, rid] = b.dataset.noi.split('|');
    const r = store.get(t, rid);
    const key = t === 'linh_vuc' && r?.nhom === 'Cá nhân' ? '#2_Life' : '#1_Work';
    const before = { nhan: n.nhan || [], du_an_id: n.du_an_id || '', linh_vuc_id: n.linh_vuc_id || '' };
    try {
      await store.update('ghi_chu', id, { [t === 'du_an' ? 'du_an_id' : 'linh_vuc_id']: rid, nhan: [key, ...extra(n)] });
      sh.close();
      setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 260); // vẽ lại khi bảng đã đóng
      toast(`Đã xếp vào ${t === 'du_an' ? '📁 ' : ''}${r?.ten || ''}`, { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
    } catch (e) { errorToast(e); }
  }));
}

/** Ghi chú → việc (giữ liên kết hai chiều), ghi chú chuyển Lưu trữ. */
async function thanhViec(id) {
  const n = store.get('ghi_chu', id); if (!n) return;
  try {
    const v = await store.create('viec', { ten: title(n), mo_ta: n.tieu_de ? n.noi_dung || '' : '', du_an_id: n.du_an_id || undefined, linh_vuc_id: n.linh_vuc_id || undefined });
    await store.update('ghi_chu', id, { nhan: ['#3_Archive', ...extra(n)], lien_ket: [...(n.lien_ket || []), v?.id].filter(Boolean) });
    toast('Đã tạo việc, ghi chú chuyển Lưu trữ', { kind: 'ok', actionLabel: 'Mở việc', onAction: () => document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'viec/' + v.id })) });
  } catch (e) { errorToast(e); }
}

export function ibAction(act, id) {
  if (act === 'noi') return chonNoi(id);
  if (act === 'viec') return thanhViec(id);
  return datNhan(id, act);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ib-act]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const [act, id] = b.dataset.ibAct.split('|');
  ibAction(act, id);
}, true);
