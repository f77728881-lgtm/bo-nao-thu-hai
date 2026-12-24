// Mở/sửa/tạo bản ghi bất kỳ bằng biểu mẫu sinh từ lược đồ máy chủ.
import * as store from './store.js';
import { call } from './api.js';
import { html, raw, esc, fold, whenLabel, fmtDate, today, addDays } from './util.js';
import { openSheet, label, TABLE_META, toast, errorToast, closeSheet, butPheHtml } from './ui.js';
import { butPheList } from './md.js';
import { docNhap, xoaNhap, theoDoiNhap } from './nhap.js';
import { askBox } from './claude.js';
import { PRESETS, tenLap } from './laplai.js';
import { THANH_PHO, TINH_CU } from './diadanh.js';
import { relatedHtml } from './links.js';
import { khungCon, batCon } from './viecon.js';
import { tongPhut, gioPhut } from './taptrung.js';
import { placeVisitsHtml, ciPhotos , placeGallery } from './places.js';

// Trường hiện trước, theo bảng (còn lại xếp sau, trong mục "Thêm").
const PRIMARY = {
  viec: ['ten', 'viec_con', 'han', 'thoi_luong_phut', 'gap', 'quan_trong', 'trang_thai', 'linh_vuc_id', 'du_an_id', 'mo_ta'],
  van_ban: ['so_hieu', 'trich_yeu', 'han_xu_ly', 'vai_tro', 'trang_thai', 'loai', 'chieu', 'but_phe', 'link_doffice', 'yeu_cau_dv_gui'],
  su_kien: ['ten', 'bat_dau', 'ket_thuc', 'dia_diem', 'trang_thai', 'ket_qua', 'loai', 'mo_ta', 'nhac_truoc_phut'],
  ghi_chu: ['tieu_de', 'noi_dung', 'loai', 'nhan', 'ghim', 'url'],
  dia_diem: ['ten', 'dia_chi', 'dien_thoai', 'loai', 'trang_thai', 'danh_gia', 'mon_nen_thu', 'ghi_chu', 'link_goc'],
  nguoi: ['ten', 'ten_goi', 'dau_hieu', 'nhom_gap', 'quan_he', 'vong', 'nhip_ngay', 'don_vi', 'chuc_vu', 'ngay_sinh', 'nam_sinh', 'gioi_tinh', 'mau_tinh_cach', 'noi_o', 'so_thich', 'tinh_cach', 'nguoi_than', 'ben', 'doi', 'xung_ho', 'chi', 'que_quan', 'da_mat', 'ngay_gio', 'mo_phan', 'gap_lan_dau', 'dien_thoai', 'email', 'ghi_chu'],
  qua_trinh: ['nguoi_id', 'tu', 'den', 'chuc_vu', 'don_vi', 'ghi_chu'],
  check_in: ['dia_diem_id', 'luc', 'ghi_chu', 'nguoi_ids'],
  ghi_nho: ['nguoi_ids', 'ngay', 'noi_dung', 'dia_diem_id'],
  quan_he: ['nguoi_id', 'la', 'voi_id', 'ghi_chu'],
  du_an: ['ten', 'trang_thai', 'cau_hemingway', 'han', 'linh_vuc_id', 'ket_qua', 'mo_ta'],
  inbox: ['noi_dung', 'da_xu_ly'],
  linh_vuc: ['ten', 'nhom', 'bieu_tuong', 'thu_tu', 'mo_ta'],
  don_vi: ['ten', 'loai', 'dau_moi', 'dien_thoai', 'email', 'ghi_chu'],
  chuyen_di: ['ten', 'diem_den', 'tu_ngay', 'den_ngay', 'trang_thai', 'loai', 'phuong_tien', 'di_cung', 'ngan_sach', 'chi_phi', 'danh_gia', 'album', 'ghi_chu'],
  thoi_quen: ['ten', 'loai', 'ep_buoc', 'ban_sac', 'noi_sau', 'moc', 'gio_nhac', 'dia_diem_lam', 'ban_2_phut', 'phan_thuong', 'lam_kho_hon', 'tu_dong', 'chuoi', 'bieu_tuong', 'tan_suat', 'ngay_trong_tuan', 'so_lan_tuan', 'thoi_luong_phut', 'muc_tieu', 'bat_dau', 'trang_thai'],
  lich_con: ['con', 'mon', 'thu', 'gio_bat_dau', 'gio_ket_thuc', 'dia_diem', 'dia_diem_id', 'nhac', 'nhac_dua_phut', 'nhac_don_phut', 'nhac_bai_tap', 'gio_bai_tap', 'tu_ngay', 'den_ngay', 'trang_thai', 'ghi_chu'],
  lo_trinh: ['ten', 'loai', 'muc_tieu', 'bat_dau', 'so_tuan', 'thoi_quen_id', 'trang_thai', 'cach_hoc', 'mo_ta'],
  the_hoc: ['cau', 'pinyin', 'nghia', 'vi_du', 'chu_de', 'muc', 'on_ngay', 'ghi_chu'],
  buoi_hoc: ['tieu_de', 'ngay', 'gio', 'tuan', 'thu_tu', 'muc_tieu', 'noi_dung', 'bai_tap', 'tai_lieu', 'trang_thai'],
  nhat_ky_chuyen_di: ['ngay', 'tieu_de', 'noi_dung', 'tam_trang', 'dia_diem_ids', 'chi_tieu', 'chuyen_di_id']
};
// Khi tạo mới chỉ hỏi chừng này (còn lại nằm trong "Thêm thông tin"); khi sửa thì hiện thêm các trường đã có giá trị.
const CREATE = {
  viec: ['ten', 'viec_con', 'han', 'thoi_luong_phut', 'lap_lai', 'gap', 'quan_trong', 'du_an_id'],
  van_ban: ['so_hieu', 'trich_yeu', 'han_xu_ly', 'vai_tro', 'link_doffice'],
  dia_diem: ['ten', 'loai', 'link_goc', 'trang_thai'],
  su_kien: ['ten', 'bat_dau', 'ket_thuc', 'dia_diem', 'loai'],
  ghi_chu: ['tieu_de', 'noi_dung', 'nhan'],
  nguoi: ['ten', 'dau_hieu', 'ten_goi', 'quan_he', 'don_vi', 'so_thich'],
  du_an: ['ten', 'han', 'linh_vuc_id', 'ket_qua'],
  chuyen_di: ['ten', 'diem_den', 'tu_ngay', 'den_ngay', 'loai'],
  thoi_quen: ['ten', 'loai', 'gio_nhac', 'tan_suat', 'ban_2_phut', 'bieu_tuong'],
  lich_con: ['con', 'mon', 'thu', 'gio_bat_dau', 'gio_ket_thuc', 'dia_diem', 'nhac', 'nhac_bai_tap']
};
const SHORT = new Set(['bool', 'date', 'num', 'ref', 'enum']);
const hasVal = (x) => x !== undefined && x !== null && x !== '' && x !== false && !(Array.isArray(x) && !x.length);
/** Lựa chọn ít, chữ ngắn → hiện thành nút chạm thay cho ô thả xuống. */
const asChips = (f) => f.type === 'enum' && f.values.length <= 4 && f.values.join('').length <= 40;
const HIDDEN = new Set(['id', 'created_at', 'updated_at', 'archived', 'cal_event_id', 'cal_pending', 'hoan_thanh_luc', 'nguon', 'checklist', 'tim_hieu', 'lich_trinh', 'dat_cho']);

/** Nút chọn ngày nhanh: Hôm nay · Mai · Thứ 2 tới · Cuối tuần · Xóa. */
const QUICK_DAYS = [['0', 'Hôm nay'], ['1', 'Mai'], ['mon', 'Thứ 2 tới'], ['sat', 'Cuối tuần'], ['x', 'Xóa']];
const dateChips = (id) => html`<div class="date-chips" role="group" aria-label="Chọn nhanh">${QUICK_DAYS.map(([k, l]) => html`<button type="button" class="dq" data-dq="${k}" data-dq-for="${id}">${l}</button>`)}</div>`;
export function quickDay(k, t = today()) {
  const wd = new Date(t + 'T00:00:00Z').getUTCDay(); // 0 = CN
  if (k === '0') return t;
  if (k === '1') return addDays(t, 1);
  if (k === 'mon') return addDays(t, ((8 - wd) % 7) || 7);
  if (k === 'sat') return addDays(t, (6 - wd + 7) % 7);
  return '';
}

// Nút ngày nhanh (Hôm nay, Mai…) chỉ ở trường hạn chính; ngày khác chọn bằng lịch để biểu mẫu gọn.
const CHIP_FIELDS = new Set(['han', 'han_xu_ly']);
const PHUT = [15, 30, 60, 120];
function fieldInput(table, k, f, v, rec) {
  if (table === 'viec' && k === 'viec_con') return khungCon({ id: rec?.id, viec_con: v }, !!rec);
  const id = `f-${k}`;
  const lab = html`<label for="${id}">${f.label || label(k)}${f.required ? html` <i class="req">*</i>` : ''}</label>`;
  if (k === 'lap_lai') {
    const cur = String(v || '').replace(/^RRULE:/i, '').toUpperCase();
    const known = PRESETS.some(([r]) => r === cur);
    return html`<div class="field">${lab}<select id="${id}" name="${k}">${PRESETS.map(([r, t]) => html`<option value="${r}" ${r === cur ? raw('selected') : ''}>${t}</option>`)}${!known && cur ? html`<option value="${cur}" selected>${tenLap(cur).charAt(0).toUpperCase() + tenLap(cur).slice(1)}</option>` : ''}</select>
      ${table === 'viec' ? html`<small class="hint">Tích xong thì app tự tạo việc kỳ sau. Cần có hạn.</small>` : ''}</div>`;
  }
  switch (f.type) {
    case 'bool':
      return html`<div class="field field-bool"><label class="switch"><input type="checkbox" id="${id}" name="${k}" ${v ? raw('checked') : ''}><span></span> ${f.label || label(k)}</label></div>`;
    case 'longtext':
      return html`<div class="field">${lab}<textarea id="${id}" name="${k}" rows="${k === 'noi_dung' ? 8 : 4}">${v || ''}</textarea></div>`;
    case 'num':
      return html`<div class="field">${lab}<input id="${id}" name="${k}" type="number" step="any" inputmode="decimal" value="${v ?? ''}">${table === 'viec' && k === 'thoi_luong_phut' ? html`<div class="date-chips" role="group" aria-label="Chọn nhanh">${PHUT.map((m) => html`<button type="button" class="dq ${+v === m ? 'on' : ''}" data-phut="${m}">${gioPhut(m)}</button>`)}</div>` : ''}</div>`;
    case 'enum':
      if (asChips(f)) return html`<div class="field">${html`<label>${f.label || label(k)}</label>`}<div class="seg seg-pick">${f.values.map((o) => html`<label><input type="radio" name="${k}" value="${o}" ${o === v ? raw('checked') : ''}><span>${o}</span></label>`)}</div></div>`;
      return html`<div class="field">${lab}<select id="${id}" name="${k}"><option value=""></option>${f.values.map((o) => html`<option ${o === v ? raw('selected') : ''}>${o}</option>`)}</select></div>`;
    case 'date':
      return html`<div class="field">${lab}<input id="${id}" name="${k}" type="date" value="${v || ''}">${CHIP_FIELDS.has(k) ? dateChips(id) : ''}</div>`;
    case 'when': {
      const d = v ? v.slice(0, 10) : '';
      const t = v && v.length > 10 ? v.slice(11, 16) : '';
      return html`<div class="field">${lab}<div class="when"><input id="${id}" name="${k}" type="date" value="${d}"><input name="${k}__time" type="time" value="${t}" aria-label="Giờ"></div>${CHIP_FIELDS.has(k) ? dateChips(id) : ''}</div>`;
    }
    case 'ref': {
      const opts = store.all(f.ref).sort((a, b) => fold(store.titleOf(f.ref, a)).localeCompare(fold(store.titleOf(f.ref, b))));
      return html`<div class="field">${lab}<select id="${id}" name="${k}"><option value=""></option>${opts.map((o) => html`<option value="${o.id}" ${o.id === v ? raw('selected') : ''}>${o.bieu_tuong ? o.bieu_tuong + ' ' : ''}${store.titleOf(f.ref, o)}</option>`)}</select></div>`;
    }
    case 'refs': {
      const opts = store.all(f.ref);
      const cur = new Set(v || []);
      return html`<details class="field"><summary>${f.label || label(k)} (${cur.size})</summary><div class="refs">${opts.map((o) => html`<label class="ref-opt"><input type="checkbox" name="${k}" value="${o.id}" ${cur.has(o.id) ? raw('checked') : ''}> ${store.titleOf(f.ref, o)}</label>`)}</div></details>`;
    }
    case 'list':
      if (f.options) { const cur = new Set(v || []); return html`<div class="field">${lab}<div class="chips-pick">${f.options.map((o) => html`<label class="chip-pick"><input type="checkbox" name="${k}" value="${o}" ${cur.has(o) ? raw('checked') : ''}><span>${o}</span></label>`)}</div></div>`; }
      return html`<div class="field">${lab}<input id="${id}" name="${k}" value="${(v || []).join(', ')}" placeholder="phân cách bằng dấu phẩy"></div>`;
    default:
      if (k === 'dia_danh') return html`<div class="field">${lab}<input id="${id}" name="${k}" value="${v ?? ''}" list="dl-dia-danh" placeholder="để trống: app tự đoán từ địa chỉ"><datalist id="dl-dia-danh">${[...new Set([...store.all('dia_diem').map((p) => p.dia_danh).filter(Boolean), ...THANH_PHO, ...TINH_CU])].map((n) => html`<option value="${n}">`)}</datalist></div>`;
      return html`<div class="field">${lab}<input id="${id}" name="${k}" value="${v ?? ''}" ${k === 'dien_thoai' ? raw('type="tel"') : k === 'email' ? raw('type="email"') : k.startsWith('link') || k === 'url' ? raw('type="url"') : ''}></div>`;
  }
}

function readForm(form, fields) {
  const out = {};
  for (const [k, f] of Object.entries(fields)) {
    if (HIDDEN.has(k) || f.type === 'sys') continue;
    if (f.type === 'bool') { const el = form.elements[k]; if (el) out[k] = el.checked; continue; }
    if (f.type === 'refs' || (f.type === 'list' && f.options)) { out[k] = [...form.querySelectorAll(`input[name="${k}"]:checked`)].map((i) => i.value); continue; }
    const el = form.elements[k];
    if (!el) continue;
    let v = el.value;
    if (f.type === 'when') { const t = form.elements[k + '__time']?.value; v = v ? (t ? `${v}T${t}` : v) : ''; }
    if (f.type === 'num') v = v === '' ? null : Number(v);
    if (f.type === 'list') v = v.split(',').map((x) => x.trim()).filter(Boolean);
    out[k] = v;
  }
  return out;
}

function changed(before, after) {
  const d = {};
  for (const k of Object.keys(after)) if (JSON.stringify(before[k] ?? (Array.isArray(after[k]) ? [] : '')) !== JSON.stringify(after[k] ?? '')) d[k] = after[k];
  return d;
}

/**
 * Mở biểu mẫu. id = null để tạo mới (defaults = giá trị điền sẵn).
 * phu: nội dung chưa lưu đặt đè lên (mở lại thay đổi bị từ chối); doi: coi như đã nhập dở; onLuu: gọi khi bấm Lưu.
 */
export function openRecord(table, id, defaults = {}, { phu = null, doi = false, onLuu } = {}) {
  const sch = store.schema()?.[table];
  if (!sch) { toast('Chưa tải xong dữ liệu, thử lại sau giây lát.'); return; }
  const rec = id ? store.get(table, id) : null;
  if (id && !rec) { toast('Không tìm thấy bản ghi (có thể đã bị lưu trữ).'); return; }
  const khoa = `form:${table}:${rec ? rec.id : 'moi' + (Object.keys(defaults).length ? '~' + JSON.stringify(defaults).slice(0, 200) : '')}`;
  closeSheet({ swap: true });
  const nhap = phu ? null : docNhap(khoa)?.data;
  const v = { ...(rec || defaults), ...(phu || {}), ...(nhap?.gt || {}) };
  const fields = sch.fields;
  const usable = (k) => fields[k] && !HIDDEN.has(k) && fields[k].type !== 'sys';
  const base = (!rec && CREATE[table]) || PRIMARY[table] || [];
  // Trường đã có giá trị (sửa, hoặc điền sẵn khi tạo) luôn hiện ra ngoài, theo thứ tự PRIMARY rồi lược đồ.
  const order = [...new Set([...base, ...(PRIMARY[table] || []), ...Object.keys(fields)])].filter(usable);
  const primary = order.filter((k) => base.includes(k) || fields[k].required || (hasVal(v[k]) && (rec || fields[k].def === undefined || v[k] !== fields[k].def)));
  const rest = order.filter((k) => !primary.includes(k));
  const cell = (k) => {
    const h = fieldInput(table, k, fields[k], v[k], rec).__raw;
    return raw(SHORT.has(fields[k].type) && !asChips(fields[k]) ? h.replace('class="field', 'class="half field') : h);
  };

  const extra = rec ? extraFor(table, rec) : table === 'dia_diem' ? placeTools(null) : '';
  const meta = rec ? html`<p class="meta">Nguồn: ${rec.nguon || '—'} · tạo ${fmtDate((rec.created_at || '').slice(0, 10), true)} · sửa ${whenLabel((rec.updated_at || '').slice(0, 10), { overdue: false })}${rec.cal_event_id ? ' · 📅 đã lên lịch' : ''}</p>` : '';

  const form = document.createElement('form');
  form.className = 'record-form';
  form.innerHTML = html`
    <div class="fgrid">${primary.map(cell)}</div>
    ${rest.length ? html`<details class="more"><summary>Thêm thông tin (${rest.length})</summary><div class="fgrid">${rest.map(cell)}</div></details>` : ''}
    ${extra}
    ${meta}
    ${rec && ['viec', 'van_ban', 'du_an', 'sach'].includes(table) ? askBox(table, rec) : ''}
    <div class="form-actions">
      ${rec ? html`<button type="button" class="btn btn-ghost" data-archive>${rec.archived ? 'Khôi phục' : 'Lưu trữ'}</button>` : ''}
      ${rec && table === 'van_ban' && rec.trang_thai !== 'Xong' ? html`<button type="button" class="btn btn-ghost" data-doc-project>📁 Thành dự án</button>` : ''}
      <span class="spacer"></span>
      <button type="submit" class="btn btn-primary">${rec ? 'Lưu' : 'Thêm'}</button>
    </div>`.__raw;

  const title = rec ? `${TABLE_META[table].icon} ${store.titleOf(table, rec)}` : `Thêm ${TABLE_META[table].label.toLowerCase()}`;
  // Trường bắt buộc: trình duyệt tự chặn nút Lưu và chỉ ra ô còn trống (không đóng biểu mẫu, không mất chữ).
  Object.keys(fields).filter((k) => fields[k].required).forEach((k) => form.querySelectorAll(`input[name="${k}"]:not([type=checkbox]):not([type=radio]), select[name="${k}"], textarea[name="${k}"]`).forEach((el) => { el.required = true; }));
  form.querySelectorAll('[data-dq]').forEach((b) => b.addEventListener('click', () => {
    const el = form.querySelector('#' + b.dataset.dqFor); if (!el) return;
    el.value = quickDay(b.dataset.dq);
    el.dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelectorAll(`[data-dq-for="${b.dataset.dqFor}"]`).forEach((x) => x.classList.toggle('on', x === b && b.dataset.dq !== 'x'));
  }));
  form.querySelectorAll('[data-phut]').forEach((b) => b.addEventListener('click', () => {
    const el = form.elements.thoi_luong_phut; el.value = +el.value === +b.dataset.phut ? '' : b.dataset.phut;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelectorAll('[data-phut]').forEach((x) => x.classList.toggle('on', x.dataset.phut === el.value));
  }));
  if (table === 'viec') batCon(form);
  const dau = JSON.stringify(readForm(form, fields));
  const daDoi = () => doi || !!nhap || JSON.stringify(readForm(form, fields)) !== dau;
  const theo = theoDoiNhap(form, () => {
    if (!daDoi()) return { khoa, data: null };
    const now = readForm(form, fields);
    return { khoa, data: { table, id: rec ? rec.id : null, defaults, gt: rec ? changed(rec, now) : now } };
  });
  const xongNhap = () => { theo.dung(); xoaNhap(khoa); };
  const sheet = openSheet(form, { title, canHoi: daDoi, onBo: xongNhap, onClose: () => { theo.cat(); theo.dung(); if (location.hash.split('/').length > 2) history.replaceState(null, '', location.hash.split('/').slice(0, 2).join('/') || '#/hom-nay'); } });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = readForm(form, fields);
    // Lưu tức thì: dữ liệu hiện ngay trên máy, form đóng luôn; gửi lên máy chủ chạy ngầm (lỗi mới báo).
    let p;
    if (rec) {
      const d = changed(rec, data);
      p = Object.keys(d).length ? store.update(table, rec.id, d) : Promise.resolve();
      toast('Đã lưu');
    } else {
      const clean = Object.fromEntries(Object.entries(data).filter(([, x]) => x !== '' && x !== null && !(Array.isArray(x) && !x.length) && x !== false));
      p = store.create(table, clean);
      toast(`Đã thêm ${TABLE_META[table].label.toLowerCase()}`);
    }
    xongNhap(); onLuu?.();
    sheet.close();
    p.catch((err) => errorToast(err));
  });
  form.querySelector('[data-doc-project]')?.addEventListener('click', async () => {
    const name = prompt('Tên dự án (kết quả cần đạt):', `${rec.so_hieu}: ${String(rec.trich_yeu || '').slice(0, 80)}`);
    if (!name) return;
    sheet.close();
    try {
      const d = await store.create('du_an', { ten: name.trim(), trang_thai: 'Đang làm', han: (rec.han_xu_ly || '').slice(0, 10), linh_vuc_id: rec.linh_vuc_id || '', ket_qua: 'Hoàn thành xử lý văn bản ' + rec.so_hieu, mo_ta: [rec.trich_yeu, rec.but_phe ? 'Bút phê: ' + rec.but_phe : ''].filter(Boolean).join('\n') });
      if (!d) { toast('Đang mất mạng: thử lại khi có mạng.'); return; }
      for (const v of store.all('viec').filter((x) => (x.van_ban_ids || []).includes(rec.id))) await store.update('viec', v.id, { du_an_id: d.id });
      toast('Đã tạo dự án — thêm các bước ở màn Việc', { kind: 'ok' });
      location.hash = '#/viec';
    } catch (err) { errorToast(err); }
  });
  form.querySelector('[data-archive]')?.addEventListener('click', () => {
    if (rec.archived) { store.restore(table, rec.id).catch(errorToast); toast('Đã khôi phục'); }
    else {
      store.archive(table, rec.id).catch(errorToast);
      toast('Đã lưu trữ', { actionLabel: 'Hoàn tác', onAction: () => store.restore(table, rec.id) });
    }
    xongNhap(); sheet.close();
  });
  if (nhap) toast('Đã khôi phục phần đang nhập dở');
  wireExtra(form, table, rec);
  if (table === 'dia_diem') wirePlaceTools(form);
  return sheet;
}

// ---------------- Phần riêng theo bảng ----------------
/** Số điện thoại để bấm gọi: bỏ khoảng trắng, dấu chấm, gạch; giữ + và số. Nhiều số thì lấy số đầu. */
export const telOf = (v) => String(v || '').split(/[,;/]|\s{2,}/)[0].replace(/[^\d+]/g, '');

function placeTools(rec) {
  return html`<div class="place-tools">
    <button type="button" class="btn btn-ghost" data-gps>📍 Vị trí hiện tại</button>
    <button type="button" class="btn btn-ghost" data-readlink>🔗 Đọc link Google Maps</button>
    ${rec && rec.dien_thoai ? html`<a class="btn btn-ghost pl-call-btn" href="tel:${telOf(rec.dien_thoai)}">📞 Gọi ${rec.dien_thoai}</a>` : ''}
    ${rec && rec.lat && rec.lng ? html`<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${rec.lat},${rec.lng}">🧭 Chỉ đường</a>` : ''}
    ${rec && (rec.lat && rec.lng || rec.dia_chi || rec.link_goc) ? html`<button type="button" class="btn btn-ghost" data-share-place="${rec.id}">📤 Chia sẻ vị trí</button>` : ''}
  </div><p class="hint place-hint"></p>`;
}

/** Nút GPS / đọc link cho biểu mẫu địa điểm (tạo mới hoặc sửa). */
function wirePlaceTools(form) {
  const set = (k, v, onlyEmpty = false) => { const el = form.elements[k]; if (el && v !== undefined && v !== null && v !== '' && (!onlyEmpty || !el.value)) el.value = v; };
  const hint = form.querySelector('.place-hint');
  form.elements.dia_chi?.addEventListener('change', () => {
    const v = form.elements.dia_chi.value.trim();
    if (!/^https?:\/\//.test(v) || !form.elements.link_goc) return;
    form.elements.link_goc.value = v; form.elements.dia_chi.value = '';
    form.querySelector('[data-readlink]')?.click();
  });
  form.querySelector('[data-gps]')?.addEventListener('click', () => {
    if (!navigator.geolocation) { hint.textContent = 'Thiết bị không hỗ trợ định vị.'; return; }
    hint.textContent = 'Đang lấy vị trí…';
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = +pos.coords.latitude.toFixed(6), lng = +pos.coords.longitude.toFixed(6);
      set('lat', lat); set('lng', lng);
      hint.textContent = `Đã lấy toạ độ (sai số khoảng ${Math.round(pos.coords.accuracy)} m). Đang tra địa chỉ…`;
      try { const a = await call('dia_chi_tu_toa_do', { lat, lng }); set('dia_chi', a.dia_chi, true); set('tinh', a.tinh, true); hint.textContent = a.dia_chi || 'Đã lấy toạ độ.'; }
      catch { hint.textContent = 'Đã lấy toạ độ; chưa tra được địa chỉ (mất mạng?).'; }
    }, (err) => { hint.textContent = err.code === 1 ? 'Bạn chưa cho phép app dùng vị trí (bật trong cài đặt trình duyệt).' : 'Không lấy được vị trí, thử lại ngoài trời.'; },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
  form.querySelector('[data-readlink]')?.addEventListener('click', async () => {
    let url = form.elements.link_goc?.value.trim();
    if (!url) { try { url = (await navigator.clipboard.readText()).trim(); } catch { /* không đọc được */ } }
    if (!/^https?:\/\//.test(url || '')) { hint.textContent = 'Dán link Google Maps vào ô "Link gốc (Maps)" rồi bấm lại.'; form.elements.link_goc?.focus(); return; }
    set('link_goc', url);
    hint.textContent = 'Đang đọc link…';
    try {
      const { info } = await call('dia_diem_tu_link', { url, tao: false });
      set('ten', info.ten, true); set('lat', info.lat); set('lng', info.lng); set('dia_chi', info.dia_chi, true); set('tinh', info.tinh, true);
      hint.textContent = info.lat !== null ? `Đã đọc: ${info.ten || ''} ${info.dia_chi || ''}` : 'Link không chứa vị trí rõ ràng; bạn bổ sung tên/địa chỉ giúp.';
    } catch (e) { hint.textContent = 'Không đọc được link: ' + e.message; }
  });
}

function extraFor(table, rec) {
  return html`${extraFor0(table, rec)}${relatedHtml(table, rec)}`;
}
function extraFor0(table, rec) {
  if (table === 'van_ban') {
    const rows = store.all('theo_doi_dv').filter((r) => r.van_ban_id === rec.id);
    const tasks = store.all('viec').filter((v) => (v.van_ban_ids || []).includes(rec.id));
    const units = Object.fromEntries(store.all('don_vi', { archived: true }).map((u) => [u.id, u]));
    rows.sort((a, b) => (units[a.don_vi_id]?.stt || 999) - (units[b.don_vi_id]?.stt || 999));
    const sent = rows.filter((r) => r.da_gui).length;
    return html`
      ${rec.but_phe ? html`<section class="sub"><h4>Bút phê <span class="count">${butPheList(rec.but_phe).length}</span></h4>${butPheHtml(rec.but_phe)}</section>` : ''}
      <section class="sub">
        <h4>Việc phát sinh (${tasks.length}) <button type="button" class="link" data-new-task>+ Thêm việc</button></h4>
        <ul class="mini">${tasks.map((t) => html`<li data-open="viec/${t.id}">${t.trang_thai === 'Xong' ? '✅' : '◻️'} ${t.ten}${t.han ? html` · ${whenLabel(t.han)}` : ''}</li>`)}</ul>
      </section>
      <section class="sub">
        <h4>Đơn vị gửi văn bản ${rows.length ? html`<span class="count">${sent}/${rows.length}</span>` : ''}</h4>
        ${rows.length
          ? html`<p class="hint">Chạm vào đơn vị để đánh dấu đã gửi / chưa gửi.</p><div class="units">${rows.map((r) => html`<button type="button" class="unit ${r.da_gui ? 'sent' : ''}" data-unit="${r.don_vi_id}" data-sent="${r.da_gui ? 1 : 0}" title="${r.ngay_gui ? 'Gửi ' + fmtDate(r.ngay_gui) : ''}">${(units[r.don_vi_id]?.ten || '?').replace(/^Điện lực /, 'ĐL ').replace(/^Phòng /, 'P. ')}</button>`)}</div>`
          : html`<button type="button" class="btn btn-ghost" data-track>📮 Tạo danh sách theo dõi 47 đơn vị</button>`}
      </section>`;
  }
  if (table === 'du_an') {
    const tasks = store.all('viec').filter((v) => v.du_an_id === rec.id);
    const done = tasks.filter((t) => t.trang_thai === 'Xong').length;
    return html`<section class="sub"><h4>Việc của dự án <span class="count">${done}/${tasks.length} xong</span> <button type="button" class="link" data-new-task>+ Thêm việc</button></h4></section>`;
  }
  if (table === 'viec') {
    const t = tongPhut(rec.id), xong = rec.trang_thai === 'Xong';
    return xong && !t.phut ? raw('') : html`<div class="vc-nut">${xong ? '' : html`<button type="button" class="btn btn-ghost" data-tg-mo="${rec.id}">▶ Tập trung</button><button type="button" class="btn btn-ghost" data-xep>Xếp giờ làm</button>`}${t.phut ? html`<span class="hint">Đã làm ${gioPhut(t.phut)}, ${t.luot} lượt</span>` : ''}</div>`;
  }
  if (table === 'dia_diem') return html`${placeGallery(rec)}${placeTools(rec)}${placeVisitsHtml(rec)}`;
  if (table === 'check_in') { const p = store.get('dia_diem', rec.dia_diem_id); const la = rec.lat || p?.lat, ln = rec.lng || p?.lng;
    return html`${ciPhotos(rec)}${p ? html`<div class="place-tools">${la && ln ? html`<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${la},${ln}">🧭 Chỉ đường</a>` : ''}<button type="button" class="btn btn-ghost" data-share-place="${p.id}" data-share-ci="${rec.id}">📤 Chia sẻ vị trí</button></div>` : ''}`; }
  if (table === 'su_kien') {
    return html`<section class="sub"><h4>Thao tác</h4><div class="chips">
      ${rec.trang_thai !== 'Đã diễn ra' ? html`<button type="button" class="chip" data-ev="done">✅ Đã diễn ra</button>` : ''}
      <button type="button" class="chip" data-ev="minutes">📝 Ghi biên bản</button>
      <button type="button" class="chip" data-ev="task">➕ Việc phát sinh</button>
      <button type="button" class="chip" data-ev="move">⏭ Dời lịch</button>
      ${rec.trang_thai !== 'Hủy' ? html`<button type="button" class="chip" data-ev="cancel">✖ Hủy</button>` : ''}
    </div><p class="hint">Sự kiện là việc diễn ra theo giờ (họp, hẹn…). Sau khi diễn ra: ghi kết quả, biên bản và giao việc phát sinh.</p></section>`;
  }
  if (table === 'inbox' && !rec.da_xu_ly) {
    return html`<section class="sub"><h4>Chuyển thành</h4><div class="chips">
      <button type="button" class="chip" data-convert="viec">✅ Việc</button>
      <button type="button" class="chip" data-convert="su_kien">📅 Sự kiện</button>
      <button type="button" class="chip" data-convert="ghi_chu">🗒 Ghi chú</button>
      <button type="button" class="chip" data-convert="nguoi">👤 Người</button></div></section>`;
  }
  return raw('');
}

function wireExtra(form, table, rec) {
  if (!rec) return;
  form.querySelector('[data-xep]')?.addEventListener('click', () => document.dispatchEvent(new CustomEvent('bnth-xep', { detail: rec.id })));
  form.querySelectorAll('[data-ev]').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.ev;
    try {
      if (k === 'done') { await store.update('su_kien', rec.id, { trang_thai: 'Đã diễn ra' }); toast('Đã đánh dấu diễn ra. Ghi kết quả vào ô “Kết quả” nếu cần.'); form.elements.trang_thai.value = 'Đã diễn ra'; form.elements.ket_qua?.focus(); }
      else if (k === 'cancel') { await store.update('su_kien', rec.id, { trang_thai: 'Hủy' }); toast('Đã hủy, sự kiện được gỡ khỏi lịch', { actionLabel: 'Hoàn tác', onAction: () => store.update('su_kien', rec.id, { trang_thai: 'Sắp tới' }) }); closeSheet(); }
      else if (k === 'move') { form.elements.bat_dau.focus(); form.elements.bat_dau.showPicker?.(); }
      else if (k === 'task') { closeSheet(); setTimeout(() => openRecord('viec', null, { ten: '', mo_ta: `Phát sinh từ: ${rec.ten} (${fmtDate(rec.bat_dau.slice(0, 10))})`, linh_vuc_id: rec.linh_vuc_id }), 200); }
      else if (k === 'minutes') {
        closeSheet();
        const { openNote } = await import('./notes.js');
        setTimeout(() => openNote(null, { defaults: { tieu_de: `Biên bản: ${rec.ten} – ${fmtDate(rec.bat_dau.slice(0, 10))}`,
          noi_dung: `Thời gian: ${rec.bat_dau.replace('T', ' ')}\nĐịa điểm: ${rec.dia_diem || ''}\nThành phần: \n\nNội dung:\n- \n\nKết luận:\n- \n\nViệc giao (ai – việc – hạn):\n- ` } }), 200);
      }
    } catch (err) { errorToast(err); }
  }));
  form.querySelectorAll('[data-open]:not(.lk)').forEach((el) => el.addEventListener('click', () => { const [t, id] = el.dataset.open.split('/'); openRecord(t, id); }));
  form.querySelector('[data-new-task]')?.addEventListener('click', () => {
    openRecord('viec', null, table === 'van_ban' ? { van_ban_ids: [rec.id], ten: '', linh_vuc_id: rec.linh_vuc_id } : { du_an_id: rec.id, linh_vuc_id: rec.linh_vuc_id });
  });
  form.querySelector('[data-track]')?.addEventListener('click', async (e) => {
    e.target.disabled = true; e.target.textContent = 'Đang tạo…';
    try { await store.action('theo_doi_tao', { van_ban_id: rec.id }); toast('Đã tạo danh sách theo dõi'); closeSheet(); openRecord('van_ban', rec.id); }
    catch (err) { errorToast(err); e.target.disabled = false; }
  });
  form.querySelectorAll('[data-unit]').forEach((btn) => btn.addEventListener('click', async () => {
    const was = btn.dataset.sent === '1';
    btn.classList.toggle('sent', !was); btn.dataset.sent = was ? '0' : '1'; btn.disabled = true;
    try { await store.action('theo_doi_danh_dau', { van_ban_id: rec.id, don_vi: [btn.dataset.unit], da_gui: !was }); }
    catch (err) { btn.classList.toggle('sent', was); btn.dataset.sent = was ? '1' : '0'; errorToast(err); }
    btn.disabled = false;
    const all = form.querySelectorAll('[data-unit]').length;
    const sent = form.querySelectorAll('[data-unit].sent').length;
    const c = btn.closest('.sub').querySelector('.count'); if (c) c.textContent = `${sent}/${all}`;
  }));
  form.querySelectorAll('[data-convert]').forEach((btn) => btn.addEventListener('click', () => {
    const t = btn.dataset.convert;
    const text = rec.noi_dung || '';
    const defaults = { viec: { ten: text }, su_kien: { ten: text }, ghi_chu: { tieu_de: text.slice(0, 80), noi_dung: text }, nguoi: { ten: text } }[t];
    closeSheet();
    setTimeout(() => {
      const s = openRecord(t, null, defaults);
      // Sau khi tạo xong, đánh dấu inbox đã xử lý.
      const f = s?.body.querySelector('form');
      f?.addEventListener('submit', () => store.update('inbox', rec.id, { da_xu_ly: true, xu_ly_thanh: t }), { once: true });
    }, 200);
  }));
}

export { esc };
