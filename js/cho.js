// Chờ phản hồi: những gì anh đã giao hoặc đang đợi người khác — việc trạng thái "Chờ" và văn bản yêu cầu đơn vị gửi.
// Mỗi mục: chờ ai, bao nhiêu ngày, nút soạn lời nhắc (chép để dán Zalo/email) và "Đã nhận".
import * as store from './store.js';
import { html, today, dayOf, fmtDate } from './util.js';
import { toast, errorToast } from './ui.js';

const days = (from) => (from ? Math.max(0, Math.round((Date.parse(today()) - Date.parse(String(from).slice(0, 10))) / 864e5)) : null);
const lvl = (n) => (n === null ? '' : n >= 7 ? 'old' : n >= 3 ? 'mid' : '');

/** Việc đang chờ: [{ v, ai, tu, n }] — lâu nhất trước. */
export function waitingTasks() {
  return store.all('viec').filter((v) => v.trang_thai === 'Chờ').map((v) => {
    const ai = v.cho_ai || (v.nguoi_ids || []).map((id) => store.get('nguoi', id)?.ten).filter(Boolean).join(', ');
    const tu = v.cho_tu || (v.updated_at || v.created_at || '').slice(0, 10);
    return { v, ai, tu, n: days(tu) };
  }).sort((a, b) => (b.n ?? -1) - (a.n ?? -1));
}

/** Văn bản yêu cầu đơn vị gửi, chưa xong: [{ d, thieu: [tên đơn vị], tong }] */
export function waitingDocs() {
  const td = store.all('theo_doi_dv');
  return store.all('van_ban').filter((d) => d.yeu_cau_dv_gui && d.trang_thai !== 'Xong').map((d) => {
    const rows = td.filter((r) => r.van_ban_id === d.id);
    const thieu = rows.filter((r) => !r.da_gui).map((r) => store.get('don_vi', r.don_vi_id)?.ten || '?');
    return { d, thieu, tong: rows.length };
  }).filter((x) => x.thieu.length).sort((a, b) => ((a.d.han_xu_ly || '9999') < (b.d.han_xu_ly || '9999') ? -1 : 1));
}

export const waitingCount = () => waitingTasks().length + waitingDocs().length;

function nhacViec(x) {
  return `Chào ${x.ai || 'anh/chị'}, em nhắc lại việc "${x.v.ten}"${x.tu ? ` (gửi từ ${fmtDate(x.tu)})` : ''}${x.v.han ? `, hạn ${fmtDate(dayOf(x.v.han))}` : ''}. Anh/chị xem giúp em tiến độ và phản hồi khi có kết quả nhé. Em cảm ơn!`;
}
function nhacVb(x) {
  const d = x.d;
  return `Kính gửi các đơn vị: ${x.thieu.join(', ')}.\nĐề nghị các đơn vị khẩn trương gửi báo cáo/văn bản theo ${d.so_hieu || 'văn bản'}${d.trich_yeu ? ' về ' + d.trich_yeu : ''}${d.han_xu_ly ? ` (hạn ${fmtDate(dayOf(d.han_xu_ly))})` : ''} về Phòng Tổ chức và Nhân sự. Trân trọng!`;
}

export function choView() {
  const ts = waitingTasks(), ds = waitingDocs();
  const tag = (n) => (n === null ? '' : html`<span class="cho-n ${lvl(n)}">${n === 0 ? 'hôm nay' : n + ' ngày'}</span>`);
  return html`<header class="page-head"><h1>Chờ phản hồi</h1></header>
    <p class="hint">Việc đặt trạng thái <b>Chờ</b> (ghi "Chờ ai" trong việc) và văn bản yêu cầu đơn vị gửi còn đơn vị chưa gửi. Chờ từ 3 ngày tô vàng, từ 7 ngày tô đỏ.</p>
    <section class="section"><h2>Việc đang chờ người khác <span class="count">${ts.length}</span></h2>
      ${ts.length ? html`<ul class="list cho-list">${ts.map((x) => html`<li class="row" data-open="viec/${x.v.id}">
        <div class="row-main"><div class="row-title">${x.v.ten}</div>
          <div class="row-meta">${x.ai ? html`<span>👤 ${x.ai}</span>` : html`<span class="hint">chưa ghi chờ ai</span>`}${x.tu ? html`<span>từ ${fmtDate(x.tu)}</span>` : ''}${tag(x.n)}</div></div>
        <div class="cho-act"><button class="chip" data-cho-nhac="v:${x.v.id}">✉️ Soạn nhắc</button><button class="chip" data-cho-xong="${x.v.id}">✓ Đã nhận</button></div>
      </li>`)}</ul>` : html`<p class="empty">Không có việc nào đang chờ.</p>`}
    </section>
    <section class="section"><h2>Văn bản chờ đơn vị gửi <span class="count">${ds.length}</span></h2>
      ${ds.length ? html`<ul class="list cho-list">${ds.map((x) => html`<li class="row" data-open="van_ban/${x.d.id}">
        <div class="row-main"><div class="row-title">${x.d.so_hieu} · ${x.d.trich_yeu || ''}</div>
          <div class="row-meta"><span>📮 còn <b>${x.thieu.length}</b>/${x.tong} đơn vị chưa gửi</span>${x.d.han_xu_ly ? html`<span>hạn ${fmtDate(dayOf(x.d.han_xu_ly))}</span>` : ''}</div>
          <div class="row-sub">${x.thieu.slice(0, 8).join(', ')}${x.thieu.length > 8 ? ` và ${x.thieu.length - 8} đơn vị khác` : ''}</div></div>
        <div class="cho-act"><button class="chip" data-cho-nhac="d:${x.d.id}">✉️ Soạn nhắc</button></div>
      </li>`)}</ul>` : html`<p class="empty">Không có văn bản nào đang chờ đơn vị.</p>`}
    </section>`;
}

// Bấm trong màn Chờ phản hồi (bắt ở tầng tài liệu, chạy trước "mở bản ghi").
document.addEventListener('click', async (e) => {
  const b = e.target.closest?.('[data-cho-nhac],[data-cho-xong]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.choXong) {
    try { await store.update('viec', b.dataset.choXong, { trang_thai: 'Xong' }); toast('Đã đánh dấu xong'); } catch (err) { errorToast(err); }
    return;
  }
  const [k, id] = b.dataset.choNhac.split(':');
  const text = k === 'v' ? nhacViec(waitingTasks().find((x) => x.v.id === id)) : nhacVb(waitingDocs().find((x) => x.d.id === id));
  try { await navigator.clipboard.writeText(text); toast('Đã chép lời nhắc — dán vào Zalo hoặc email'); } catch (err) { prompt('Chép lời nhắc:', text); }
}, true);
