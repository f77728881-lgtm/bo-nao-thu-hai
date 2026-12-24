// Thành phần giao diện dùng chung.
import { nhanCon, dongCon } from './viecon.js';
import { html, raw, esc, whenLabel, dayOf, today } from './util.js';
import * as store from './store.js';
import { icon, iconHtml } from './icons.js';
import { tenLap } from './laplai.js';
import { butPheList } from './md.js';

export const TABLE_META = {
  viec: { icon: '✅', ic: 'task', label: 'Việc', plural: 'Việc' },
  van_ban: { icon: '📄', ic: 'doc', label: 'Văn bản', plural: 'Văn bản' },
  su_kien: { icon: '📅', ic: 'event', label: 'Sự kiện', plural: 'Sự kiện' },
  ghi_chu: { icon: '🗒', ic: 'note', label: 'Ghi chú', plural: 'Ghi chú' },
  dia_diem: { icon: '📍', ic: 'place', label: 'Địa điểm', plural: 'Địa điểm' },
  nguoi: { icon: '👤', ic: 'user', label: 'Người quen', plural: 'Người quen' },
  quan_he: { icon: '🔗', ic: 'link', label: 'Mối quan hệ', plural: 'Mối quan hệ' },
  ghi_nho: { icon: '💬', ic: 'user', label: 'Ghi nhớ về người', plural: 'Ghi nhớ về người' },
  qua_trinh: { icon: '💼', ic: 'user', label: 'Quá trình công tác', plural: 'Quá trình công tác' },
  check_in: { icon: '📍', ic: 'place', label: 'Check-in', plural: 'Check-in' },
  du_an: { icon: '📁', ic: 'folder', label: 'Dự án', plural: 'Dự án' },
  linh_vuc: { icon: '🗂', ic: 'grid', label: 'Lĩnh vực', plural: 'Lĩnh vực' },
  inbox: { icon: '📥', ic: 'inbox', label: 'Inbox', plural: 'Inbox' },
  ban_tin: { icon: '📰', ic: 'doc', label: 'Bản tin', plural: 'Bản tin' },
  don_vi: { icon: '🏢', ic: 'building', label: 'Đơn vị', plural: 'Đơn vị' },
  theo_doi_dv: { icon: '📮', ic: 'list', label: 'Theo dõi đơn vị', plural: 'Theo dõi đơn vị' },
  chuyen_di: { icon: '✈️', ic: 'travel', label: 'Chuyến đi', plural: 'Chuyến đi' },
  nhat_ky_chuyen_di: { icon: '📓', ic: 'note', label: 'Nhật ký chuyến đi', plural: 'Nhật ký chuyến đi' },
  thoi_quen: { icon: '🔁', ic: 'check', label: 'Thói quen', plural: 'Thói quen' },
  lich_con: { icon: '🚸', ic: 'calendar', label: 'Lịch học của con', plural: 'Lịch học của con' },
  diem_danh: { icon: '✔️', ic: 'check', label: 'Điểm danh', plural: 'Điểm danh' },
  lo_trinh: { icon: '🧭', ic: 'travel', label: 'Lộ trình', plural: 'Lộ trình' },
  buoi_hoc: { icon: '📘', ic: 'note', label: 'Buổi học/tập', plural: 'Buổi học/tập' },
  nhat_ky_ngay: { icon: '🌙', ic: 'moon', label: 'Nhật ký ngày', plural: 'Nhật ký ngày' },
  the_hoc: { icon: '🀄', ic: 'note', label: 'Câu cần nhớ', plural: 'Sổ câu' },
  sach: { icon: '📕', ic: 'book', label: 'Sách', plural: 'Tủ sách' },
  phien_lam: { icon: '⏱', ic: 'clock', label: 'Lượt tập trung', plural: 'Lượt tập trung' },
  phien_doc: { icon: '📖', ic: 'note', label: 'Phiên đọc', plural: 'Phiên đọc' },
  gia_thi_truong: { icon: '💵', ic: 'list', label: 'Tỉ giá & vàng', plural: 'Tỉ giá & vàng' },
  muc_tieu_doc: { icon: '🎯', ic: 'spark', label: 'Mục tiêu đọc', plural: 'Mục tiêu đọc' },
  tai_khoan: { icon: '👛', ic: 'cash', label: 'Nguồn tiền', plural: 'Nguồn tiền' },
  danh_muc: { icon: '🏷', ic: 'list', label: 'Danh mục thu chi', plural: 'Danh mục thu chi' },
  ngan_sach_thang: { icon: '📊', ic: 'list', label: 'Hạn mức tháng', plural: 'Hạn mức tháng' },
  giao_dich: { icon: '💸', ic: 'cash', label: 'Giao dịch', plural: 'Giao dịch' }
};

export const LABELS = {
  ten: 'Tên', tieu_de: 'Tiêu đề', noi_dung: 'Nội dung', trang_thai: 'Trạng thái', gap: 'Gấp', quan_trong: 'Quan trọng',
  han: 'Hạn', thoi_luong_phut: 'Thời lượng (phút)', du_an_id: 'Dự án', linh_vuc_id: 'Lĩnh vực', van_ban_ids: 'Văn bản liên quan',
  nguoi_ids: 'Người liên quan', mo_ta: 'Mô tả', lap_lai: 'Lặp lại (RRULE)', so_hieu: 'Số hiệu', trich_yeu: 'Trích yếu',
  loai: 'Loại', chieu: 'Chiều', ngay_ban_hanh: 'Ngày ban hành', han_xu_ly: 'Hạn xử lý', vai_tro: 'Vai trò', chu_tri: 'Chủ trì',
  phoi_hop: 'Phối hợp', nguoi_ban_hanh: 'Người ban hành', but_phe: 'Bút phê', link_doffice: 'Link D-Office',
  yeu_cau_dv_gui: 'Yêu cầu đơn vị gửi', ghi_chu: 'Ghi chú', bat_dau: 'Bắt đầu', ket_thuc: 'Kết thúc', dia_diem: 'Địa điểm',
  nhac_truoc_phut: 'Nhắc trước (phút)', nhan: 'Nhãn', mau: 'Màu', ghim: 'Ghim', url: 'Liên kết web', lien_ket: 'Liên kết tới',
  dia_diem_id: 'Địa điểm', anh: 'Ảnh', dia_chi: 'Địa chỉ', lat: 'Vĩ độ', lng: 'Kinh độ', link_goc: 'Link gốc (Maps)',
  danh_gia: 'Đánh giá (1–5)', mon_nen_thu: 'Món nên thử', muc_gia: 'Mức giá', dien_thoai: 'Điện thoại', gio_mo: 'Giờ mở cửa',
  ngay_den: 'Ngày đến', so_lan_den: 'Số lần đến', tinh: 'Tỉnh/thành', don_vi: 'Đơn vị', don_vi_id: 'Đơn vị',
  chuc_vu: 'Chức vụ', email: 'Email', da_xu_ly: 'Đã xử lý', xu_ly_thanh: 'Đã chuyển thành', nhom: 'Nhóm', bieu_tuong: 'Biểu tượng',
  thu_tu: 'Thứ tự', ket_qua: 'Kết quả mong muốn', ma: 'Mã', stt: 'STT', dau_moi: 'Đầu mối', van_ban_id: 'Văn bản',
  da_gui: 'Đã gửi', ngay_gui: 'Ngày gửi', so_vb_phan_hoi: 'Số VB phản hồi', khong_dong_bo_lich: 'Không đưa lên lịch',
  nguon: 'Nguồn', archived: 'Đã lưu trữ', diem_den: 'Điểm đến', tu_ngay: 'Ngày đi', den_ngay: 'Ngày về', phuong_tien: 'Phương tiện',
  di_cung: 'Đi cùng', ngay: 'Ngày', tam_trang: 'Tâm trạng (emoji)', dia_diem_ids: 'Địa điểm đã ghé', chi_tieu: 'Chi tiêu (đ)', chuyen_di_id: 'Chuyến đi',
  tan_suat: 'Tần suất', ngay_trong_tuan: 'Các ngày (T2, T3… CN)', so_lan_tuan: 'Số lần/tuần', gio_nhac: 'Giờ (HH:mm)', muc_tieu: 'Mục tiêu',
  bat_dau: 'Bắt đầu', thoi_quen_id: 'Thói quen', lo_trinh_id: 'Lộ trình', so_tuan: 'Số tuần', cach_hoc: 'Cách học/tập mỗi buổi',
  tuan: 'Tuần', thu_tu: 'Thứ tự', gio: 'Giờ', bai_tap: 'Bài tập', tai_lieu: 'Tài liệu (link)', cam_nhan: 'Cảm nhận', ngay_xong: 'Ngày xong', gia_tri: 'Giá trị', buoi_id: 'Buổi',
  ngan_sach: 'Ngân sách (đ)', chi_phi: 'Chi phí thực tế (đ)', album: 'Link album ảnh', anh_bia: 'Ảnh bìa (link)', viec_con: 'Việc con', lam_luc: 'Xếp làm lúc'
};
export const label = (k) => LABELS[k] || k;

// ---------------- Thông báo ----------------
export function toast(msg, { kind = 'info', ms = 3200, actionLabel, onAction } = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button class="toast-btn">${esc(actionLabel)}</button>` : ''}`;
  if (actionLabel) el.querySelector('button').onclick = () => { onAction?.(); el.remove(); };
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

export function errorToast(e) {
  toast(e?.message || String(e), { kind: 'error', ms: 6000 });
}

// ---------------- Bảng trượt (sheet) ----------------
// Mở khung = thêm một bước vào lịch sử (cùng địa chỉ). Vuốt/bấm Back trên điện thoại chỉ đóng khung,
// ở lại đúng mục đang xem, không nhảy sang tab trước đó. Đóng bằng nút thì lùi bước đã thêm.
const SHEET_STATE = 'bnthSheet';
let popSkip = false, backTimer = null;
const sheetInHistory = () => !!(history.state && history.state[SHEET_STATE]);
const themBuoc = () => { try { history.pushState({ ...(history.state || {}), [SHEET_STATE]: 1 }, '', location.href); } catch (e) { /* bỏ qua */ } };
window.addEventListener('popstate', () => {
  const w = document.querySelector('.sheet-wrap:not(.closing)');
  // Lùi bước của khung vừa đóng. Khung khác đã mở trong lúc chờ: thêm lại bước cho nó, nếu không Back sẽ thoát app.
  if (popSkip) { popSkip = false; if (w && !sheetInHistory()) themBuoc(); return; }
  if (w) (w._boQua || w._close)?.({ fromPop: true });
});
/** canHoi(): có nội dung chưa lưu → hỏi trước khi người dùng tự đóng khung; onBo(): người dùng đồng ý bỏ. */
export function openSheet(content, { title = '', onClose, canHoi, onBo } = {}) {
  closeSheet({ swap: true });
  clearTimeout(backTimer);
  if (!sheetInHistory()) themBuoc();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-backdrop"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Đóng">${iconHtml('close')}</button></header>
    <div class="sheet-body"></div></section>`;
  const body = wrap.querySelector('.sheet-body');
  if (typeof content === 'string') body.innerHTML = content; else body.appendChild(content);
  // Bàn phím điện thoại: khung bám theo phần màn hình còn nhìn thấy (visualViewport) để ô đang gõ không bị che.
  const vv = window.visualViewport;
  const fit = () => {
    if (!vv) return;
    const kb = window.innerHeight - vv.height - vv.offsetTop;
    if (kb > 60) { wrap.style.top = vv.offsetTop + 'px'; wrap.style.height = vv.height + 'px'; wrap.style.bottom = 'auto'; wrap.classList.add('kb'); }
    else { wrap.style.top = wrap.style.height = wrap.style.bottom = ''; wrap.classList.remove('kb'); }
  };
  const onFocus = (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select,[contenteditable]')) return;
    setTimeout(() => { fit(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 320);
  };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  wrap.addEventListener('focusin', onFocus);
  const close = (o = {}) => {
    if (wrap._closed) return; wrap._closed = true;
    // Đóng bằng nút / chạm nền: lùi bước lịch sử của khung (trừ khi đang thay bằng khung khác)
    if (!o.fromPop && !o.swap && sheetInHistory()) {
      clearTimeout(backTimer);
      // Chờ một nhịp: nếu ngay sau đó mở khung khác (sửa, nối…) thì giữ bước lịch sử cho khung mới
      backTimer = setTimeout(() => { if (!document.querySelector('.sheet-wrap:not(.closing)')) { popSkip = true; history.back(); } }, 0);
    }
    wrap.classList.add('closing'); setTimeout(() => wrap.remove(), 180); onClose?.(); document.removeEventListener('keydown', onKey); vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); };
  // Người dùng tự đóng (chạm nền, ✕, Esc, vuốt Back); mã gọi close() sau khi lưu thì không hỏi.
  const boQua = (o = {}) => {
    if (wrap._closed) return;
    if (canHoi?.() && !confirm('Nội dung đang nhập chưa lưu. Bỏ luôn?')) {
      if (o.fromPop) themBuoc();
      return;
    }
    onBo?.(); close(o);
  };
  const onKey = (e) => { if (e.key === 'Escape') boQua(); };
  wrap.querySelector('.sheet-backdrop').onclick = () => boQua();
  wrap.querySelector('[data-close]').onclick = () => boQua();
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  wrap._close = close; wrap._boQua = boQua;
  requestAnimationFrame(() => wrap.classList.add('open'));
  return { el: wrap, body, close: () => close() };
}
/** Ô tìm gõ tiếng Việt an toàn: chờ bộ gõ ghép dấu xong (Telex/VNI trên iPhone) rồi mới báo, có giãn cách. */
export function onTyping(input, fn, ms = 160) {
  let t = null, composing = false;
  const fire = () => { clearTimeout(t); t = setTimeout(() => fn(input.value), ms); };
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; fire(); });
  input.addEventListener('input', (e) => { if (composing || e.isComposing) return; fire(); });
}
export function closeSheet(o) { document.querySelector('.sheet-wrap:not(.closing)')?._close?.(o); }

// ---------------- Mảnh giao diện ----------------
export function statusClass(s) {
  return { 'Xong': 'st-done', 'Đã hoàn thành': 'st-done', 'Đang làm': 'st-doing', 'Chờ': 'st-wait', 'Tạm dừng': 'st-wait' }[s] || 'st-todo';
}

export function quadrant(v) {
  if (v.gap && v.quan_trong) return 'q1';
  if (v.quan_trong) return 'q2';
  if (v.gap) return 'q3';
  return 'q4';
}

export function dueClass(when, done) {
  if (!when || done) return '';
  const d = dayOf(when);
  const t = today();
  if (d < t) return 'due-over';
  if (d === t) return 'due-today';
  return '';
}

export function areaName(id) {
  const a = id && store.get('linh_vuc', id);
  return a ? `${a.bieu_tuong || ''} ${a.ten}`.trim() : '';
}

/** Một dòng việc: ô tick + tên + hạn + nhãn. */
/** Nút thao tác nhanh hiện khi rê chuột (máy tính); xử lý ở taskquick.js. */
export const hoverActions = (v) => (v.trang_thai === 'Xong' ? '' : html`<span class="qa-hover">
  <button type="button" data-qa-task="${v.id}|0" title="Hạn hôm nay">Hôm nay</button><button type="button" data-qa-task="${v.id}|1" title="Dời sang mai">Mai</button>${v.trang_thai !== 'Đang làm' ? html`<button type="button" data-qa-task="${v.id}|doing">Đang làm</button>` : ''}</span>`);

export function taskRow(v, { showArea = true } = {}) {
  const done = v.trang_thai === 'Xong';
  const due = v.han ? whenLabel(v.han, { overdue: !done }) : '';
  const proj = v.du_an_id && store.get('du_an', v.du_an_id);
  return html`<li class="row task ${done ? 'is-done' : ''} ${v._pending ? 'is-pending' : ''}" data-open="viec/${v.id}">
    <button class="check ${quadrant(v)}" data-toggle-task="${v.id}" aria-label="${done ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong'}">${done ? '✓' : ''}</button>
    <div class="row-main">
      <div class="row-title">${v.ten}</div>
      <div class="row-meta">
        ${due ? html`<span class="due ${dueClass(v.han, done)}">${due}</span>` : ''}
        ${v.gap && v.quan_trong && !done ? html`<span class="tag tag-q1">Gấp & QT</span>` : ''}
        ${v.trang_thai !== 'Chưa bắt đầu' && !done ? html`<span class="tag ${statusClass(v.trang_thai)}">${v.trang_thai}</span>` : ''}
        ${showArea && v.linh_vuc_id ? html`<span class="tag">${areaName(v.linh_vuc_id)}</span>` : ''}
        ${proj ? html`<span class="tag">📁 ${proj.ten}</span>` : ''}
        ${nhanCon(v)}
        ${v.lap_lai && !done ? html`<span class="tag">↻ ${tenLap(v.lap_lai)}</span>` : ''}
        ${v._pending ? html`<span class="tag tag-pending">chờ gửi</span>` : ''}
      </div>
      ${dongCon(v)}
    </div>
    ${hoverActions(v)}
  </li>`;
}

export function butPheHtml(text) {
  return html`<ol class="bp-list">${butPheList(text).map((b) => html`<li class="${b.y.length ? 'has-y' : ''}">
    <div class="bp-h">${b.ai ? html`<b>${b.ai}</b>` : ''}${b.ngay ? html`<time>${b.gio ? b.gio + ' · ' : ''}${b.ngay}</time>` : ''}</div>
    ${b.y.length ? html`<p>${b.y.join(' ')}</p>` : html`<p class="bp-none">Chuyển tiếp, không ghi ý kiến</p>`}</li>`)}</ol>`;
}

export function docRow(d, diff = '') {
  const done = d.trang_thai === 'Xong';
  let prog = '';
  if (d.yeu_cau_dv_gui) {
    const rows = store.all('theo_doi_dv').filter((r) => r.van_ban_id === d.id);
    if (rows.length) {
      const sent = rows.filter((r) => r.da_gui).length;
      const pct = Math.round((100 * sent) / rows.length);
      prog = html`<div class="unit-prog" title="${sent}/${rows.length} đơn vị đã gửi"><div class="progress"><span style="width:${pct}%"></span></div><small>${sent}/${rows.length} đơn vị đã gửi</small></div>`;
    }
  }
  return html`<li class="row doc ${done ? 'is-done' : ''}" data-open="van_ban/${d.id}">
    <div class="doc-icon">${icon('doc')}</div>
    <div class="row-main">
      <div class="row-title"><b>${d.so_hieu}</b>${d.trich_yeu ? html` · ${d.trich_yeu}` : ''}</div>
      ${diff ? html`<div class="doc-diff">≠ ${diff}</div>` : ''}
      <div class="row-meta">
        ${d.han_xu_ly ? html`<span class="due ${dueClass(d.han_xu_ly, done)}">Hạn ${whenLabel(d.han_xu_ly, { overdue: !done })}</span>` : ''}
        ${d.vai_tro ? html`<span class="tag ${d.vai_tro === 'Chủ trì' ? 'tag-lead' : ''}">${d.vai_tro}</span>` : ''}
        ${d.trang_thai && d.trang_thai !== 'Chưa bắt đầu' ? html`<span class="tag ${statusClass(d.trang_thai)}">${d.trang_thai}</span>` : ''}
      </div>
      ${prog}
    </div>
  </li>`;
}

/** Tiêu đề gọn: bỏ "[Doffice]", "PC:" và hiện thành nhãn nhỏ. */
export function shortTitle(t) {
  let s = String(t || '');
  const tags = [];
  if (/\[P3\]/i.test(s)) tags.push('P3');
  if (/(^|\s)PC:/.test(s)) tags.push('PC');
  s = s.replace(/\[Doffice\]\s*/gi, '').replace(/\[P3\]\s*/gi, '').replace(/^\s*PC:\s*/i, '').trim();
  return { text: s, tags };
}

export function eventRow(e) {
  const t = e.bat_dau && e.bat_dau.length > 10 ? e.bat_dau.slice(11, 16) : 'Cả ngày';
  const end = e.ket_thuc && e.ket_thuc.length > 10 ? '–' + e.ket_thuc.slice(11, 16) : '';
  return html`<li class="row event ${e.trang_thai === 'Đã diễn ra' ? 'is-done' : ''} ${e.trang_thai === 'Hủy' ? 'is-cancel' : ''}" data-open="su_kien/${e.id}">
    <div class="ev-time">${t}${end}</div>
    <div class="row-main"><div class="row-title">${shortTitle(e.ten).tags.map((x) => html`<span class="tag tag-src ${x === 'P3' ? 'tag-p3' : ''}">${x}</span> `)}${shortTitle(e.ten).text}</div>
      <div class="row-meta">${e.dia_diem ? html`<span class="loc">📍 ${e.dia_diem}</span>` : ''}${e.lap_lai ? html`<span class="tag">🔁 lặp lại</span>` : ''}</div></div>
  </li>`;
}

export function genericRow(table, r) {
  const meta = TABLE_META[table];
  const title = store.titleOf(table, r);
  const sub = r.trich_yeu || r.dia_chi || r.don_vi || r.mo_ta || (r.noi_dung && r.noi_dung !== title ? r.noi_dung : '') || '';
  return html`<li class="row" data-open="${table}/${r.id}">
    <div class="doc-icon">${icon(r.ghim ? 'pin' : meta.ic)}</div>
    <div class="row-main"><div class="row-title">${title}</div>
      ${sub ? html`<div class="row-sub">${String(sub).slice(0, 140)}</div>` : ''}
      <div class="row-meta">${(r.nhan || []).map((n) => html`<span class="tag">${n}</span>`)}${r.trang_thai ? html`<span class="tag">${r.trang_thai}</span>` : ''}</div>
    </div></li>`;
}

const EMOJI_HEAD = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2600-\u27BF])\uFE0F?\s*/u;
export function section(title, items, { empty = '', count = true, more, limit = 0 } = {}) {
  if (!items.length && !empty) return raw('');
  title = String(title).replace(EMOJI_HEAD, ''); // tiêu đề tối giản, không emoji
  const shown = limit && items.length > limit + 1 ? items.slice(0, limit) : items;
  const rest = shown.length < items.length ? items.slice(limit) : [];
  return html`<section class="card">
    <h3 class="card-title">${title}${count && items.length ? html` <span class="count">${items.length}</span>` : ''}</h3>
    ${items.length ? html`<ul class="list">${shown}</ul>` : html`<p class="empty">${empty}</p>`}
    ${rest.length ? html`<details class="more-items"><summary>Xem thêm ${rest.length}</summary><ul class="list">${rest}</ul></details>` : ''}
    ${more ? more : ''}
  </section>`;
}
