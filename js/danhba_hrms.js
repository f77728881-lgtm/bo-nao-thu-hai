// Danh bạ HRMS trong màn Nhân sự: đồng bộ file HRMS (thư mục Google Drive) vào Google Danh bạ, dự báo nghỉ hưu theo NĐ 135,
// thâm niên trong ngành, xuất CSV (bản đầy đủ / bản rút gọn để cài cho đồng nghiệp).
// Bộ não chỉ giữ bản gọn: số hiệu, tên, năm sinh, chức danh, phòng/tổ, đơn vị, khu vực, ngày vào ngành, tháng nghỉ hưu.
import { call, isDemo } from './api.js';
import { html, fold, today, fmtDate } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';

const KEY = 'bnth.nsdb';
let db = null;            // { cap_nhat, tep, thu_muc, lan_cuoi, lan_thu, ds }
let loading = false, lastLoad = 0;
let within = Number(localStorage.getItem('bnth.nsdbWithin') || 36);
let unit = '', kv = '', busy = '', rr = null;
let mocTab = 'sxtg', mocKv = '';
try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }

export async function loadDb(rerender, force) {
  if (isDemo() || loading || (!force && Date.now() - lastLoad < 60e3 && db)) return db;
  loading = true;
  try {
    db = await call('ns_danh_ba');
    lastLoad = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* đầy bộ nhớ: chỉ giữ trong phiên */ }
    rerender?.();
  } catch (e) { if (!db) errorToast(e); } finally { loading = false; }
  return db;
}

// ---------------- Tính toán ----------------
const ymd = (s) => (s ? { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +(s.slice(8, 10) || 28) } : null);
export const monthsBetween = (a, b) => (a && b ? (b.y - a.y) * 12 + (b.m - a.m) - (b.d < a.d ? 1 : 0) : null);
export const ymText = (mo) => {
  if (mo === null || mo === undefined) return '';
  const y = Math.floor(Math.abs(mo) / 12), m = Math.abs(mo) % 12;
  return [y ? y + ' năm' : '', m ? m + ' tháng' : ''].filter(Boolean).join(' ') || 'dưới 1 tháng';
};
const now = () => ymd(today());
const left = (x) => (x.nh ? monthsBetween(now(), { y: +x.nh.slice(0, 4), m: +x.nh.slice(5, 7), d: 28 }) : null);
const nganh = (x) => (x.vn ? monthsBetween(ymd(x.vn), now()) : null);
const mY = (ym) => (ym ? ym.slice(5) + '/' + ym.slice(0, 4) : '');

/** Một dòng HR cho thẻ danh bạ trong ô Tìm: khu vực · trong ngành · nghỉ hưu. Từ trường tùy chỉnh của liên hệ đã đồng bộ. */
export function hrLineOf(x) {
  const get = (k) => ((x.them || []).find((t) => t.k === k) || {}).v || '';
  const kvv = get('Khu vực trước hợp nhất');
  const vn = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(get('Ngày vào ngành'));
  const nh = /(\d{2})\/(\d{4})/.exec(get('Nghỉ hưu (NĐ 135)'));
  const parts = [];
  if (kvv) parts.push(kvv);
  if (vn) parts.push('trong ngành ' + ymText(monthsBetween({ y: +vn[3], m: +vn[2], d: +vn[1] }, now())));
  if (nh) {
    const c = monthsBetween(now(), { y: +nh[2], m: +nh[1], d: 28 });
    parts.push(c < 0 ? `đủ tuổi nghỉ hưu từ ${nh[1]}/${nh[2]}` : `nghỉ hưu ${nh[1]}/${nh[2]} (còn ${ymText(c)})`);
  }
  return parts.join(' · ');
}


// ---------------- Mốc 01/7/2025 (hợp nhất 3 công ty) ----------------
const KVN = { PT: 'Phú Thọ (cũ)', VP: 'Vĩnh Phúc (cũ)', HB: 'Hòa Bình (cũ)', '?': 'Chưa rõ khu vực' };
const mocBtnOf = () => html`<label class="btn btn-ghost hr-moc-nap">${busy === 'moc' ? 'Đang nạp…' : '⬆︎ Nạp file mốc (.json)'}<input type="file" accept=".json,application/json" data-db-moc hidden></label>`;
function mocView(m) {
  if (!m) return html`<h4 class="ios-g">Mốc 01/7/2025</h4><p class="hr-src">Chưa nạp danh sách gốc trước hợp nhất.</p><div class="hr-tools">${mocBtnOf()}</div>`;
  const sum = (k) => m.khu.reduce((a, g) => a + (g[k] || 0), 0);
  const ly = {};
  m.khu.forEach((g) => Object.keys(g.ly).forEach((k) => { ly[k] = (ly[k] || 0) + g.ly[k]; }));
  const inKv = (x) => !mocKv || x.kv === mocKv;
  const sx = m.nghi.filter((x) => x.nhom === 'CD-SXTG' && inKv(x)), all = m.nghi.filter(inKv), dd = m.dieu_dong.filter(inKv);
  const list = mocTab === 'sxtg' ? sx : mocTab === 'dd' ? dd : all;
  const row = (x) => mocTab === 'dd'
    ? html`<li><div class="hr-qd"><div class="hr-qd-h"><b>${x.ten}${x.ns ? ' - ' + x.ns : ''}</b><span>${KVN[x.kv] || x.kv}</span></div>
        <div class="hr-qd-m">${[x.cd, x.pb].filter(Boolean).join(' · ')} → <b>${x.dv_moi}</b>${x.pb_moi ? ' · ' + x.pb_moi : ''}</div>
        ${x.cd_moi && x.cd_moi !== x.cd ? html`<div class="hr-qd-f"><small>nay: ${x.cd_moi}</small></div>` : ''}</div></li>`
    : html`<li><div class="hr-qd"><div class="hr-qd-h"><b>${x.ten}${x.ns ? ' - ' + x.ns : ''}</b><span>${x.tu || ''}</span></div>
        <div class="hr-qd-m">${[x.cd, x.pb, x.dv].filter(Boolean).join(' · ')}</div>
        <div class="hr-qd-f"><span class="hr-tag ${x.nhom === 'Chưa rõ lý do' ? 'warn' : ''}">${x.nhom === 'Khác' ? x.ly : x.nhom}</span><small>${KVN[x.kv] || x.kv}${x.qd ? ' · QĐ ' + x.qd : ''}</small></div></div></li>`;
  return html`
    <h4 class="ios-g">Mốc 01/7/2025 <small>(trước hợp nhất)</small></h4>
    <ul class="ios-list hr-kv">${m.khu.map((g) => html`<li><span>${KVN[g.kv] || g.kv}</span><b>${g.con}<small class="hr-moc-of"> / ${g.goc}</small></b><small>nghỉ ${g.nghi} · PB→ĐV ${g.dieu_dong}</small></li>`)}
      <li><span><b>Tổng</b></span><b>${sum('con')}<small class="hr-moc-of"> / ${m.tong}</small></b><small>nghỉ ${sum('nghi')} · PB→ĐV ${sum('dieu_dong')}</small></li></ul>
    <p class="hr-src">Còn lại / có mặt ngày 01/7/2025. Đã nghỉ: ${Object.keys(ly).sort((a, b) => ly[b] - ly[a]).map((k) => `${k} ${ly[k]}`).join(' · ')}.</p>
    <div class="hr-chips">${[['sxtg', `Nghỉ SXTG ${m.nghi.filter((x) => x.nhom === 'CD-SXTG').length}`], ['nghi', `Đã nghỉ ${m.nghi.length}`], ['dd', `PB → đơn vị ${m.dieu_dong.length}`]].map(([k, l]) => html`<button class="chip ${mocTab === k ? 'on' : ''}" data-moc-tab="${k}">${l}</button>`)}</div>
    <div class="hr-chips">${['', 'PT', 'VP', 'HB'].map((k) => html`<button class="chip ${mocKv === k ? 'on' : ''}" data-moc-kv="${k}">${k ? KVN[k] : 'Cả 3 khu vực'}</button>`)}</div>
    <h5 class="hr-sub">${list.length} người${mocKv ? ' · ' + KVN[mocKv] : ''}</h5>
    ${list.length ? html`<ul class="ios-list">${list.map(row)}</ul>` : html`<p class="empty">Không có ai.</p>`}
    <p class="hr-src">Gốc: ${m.ten}. Còn lại tự tính lại mỗi lần đồng bộ HRMS; ai không còn trong danh sách mà file biến động chưa ghi thì hiện "Chưa rõ lý do". Nạp mốc ${m.nap_luc ? fmtDate(m.nap_luc.slice(0, 10), true) : ''}.</p>
    <div class="hr-tools">${mocBtnOf()}</div>`;
}

async function napMoc(file, rerender) {
  if (isDemo()) return toast('Bản thử không nạp được');
  busy = 'moc'; rerender();
  try {
    const moc = JSON.parse(await file.text());
    const r = await call('ns_moc_luu', { moc });
    toast(`Đã nạp mốc: ${r.so_nguoi} người`, { kind: 'ok' });
    busy = ''; await loadDb(rerender, true);
  } catch (e) { errorToast(e); } finally { busy = ''; rerender(); }
}
// ---------------- Màn hình ----------------
const runLine = (r, label) => (r ? html`<li><div class="hr-qd">
  <div class="hr-qd-h"><b>${label}</b><span>${r.luc ? new Date(r.luc).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : ''}</span></div>
  <div class="hr-qd-m">${r.loi ? html`<span class="hr-err">${r.loi}</span>` : r.bo_qua ? 'Không có file mới' : `${r.so_nguoi ?? '?'} người · thêm ${r.them ?? 0} · cập nhật ${r.cap_nhat ?? 0} · chuyển nghỉ việc ${r.nghi ?? 0}`}</div></div></li>` : '');

export function dbView() {
  if (!db && !isDemo()) loadDb(rr);
  if (!db) return html`<p class="empty">Đang tải…</p>`;
  const ds = db.ds || [];
  const units = [...new Set(ds.map((x) => x.dv).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const pick = ds.filter((x) => (!unit || x.dv === unit) && (!kv || x.kv === kv));
  const list = pick.map((x) => ({ x, c: left(x) })).filter((o) => o.c !== null && o.c < within).sort((a, b) => a.c - b.c);
  const byYear = {};
  const y0 = +today().slice(0, 4);
  pick.forEach((x) => { const y = x.nh && +x.nh.slice(0, 4); if (y && y >= y0 && y <= y0 + 10) { byYear[y] = byYear[y] || { nam: 0, nu: 0 }; byYear[y][x.gt === 'Nữ' ? 'nu' : 'nam']++; } });
  const kvs = ['Phú Thọ (cũ)', 'Vĩnh Phúc (cũ)', 'Hòa Bình (cũ)', 'Vào sau hợp nhất (từ 01/7/2025)'];
  const kvCount = (k) => ds.filter((x) => x.kv === k).length;
  return html`
    <h4 class="ios-g">Đồng bộ Google Danh bạ</h4>
    <ul class="ios-list">
      <li><div class="hr-qd"><div class="hr-qd-h"><b>File HRMS</b>${db.thu_muc ? html`<span><a href="${db.thu_muc}" target="_blank" rel="noopener">Mở thư mục</a></span>` : ''}</div>
        <div class="hr-qd-m">${db.tep || 'Chưa có — bỏ file vào thư mục "HRMS - Đồng bộ danh bạ" trên Google Drive'}</div></div></li>
      ${runLine(db.lan_cuoi, 'Đồng bộ gần nhất')}${runLine(db.lan_thu, 'Chạy thử gần nhất')}
    </ul>
    <div class="hr-tools">
      <button class="btn" data-db-run="thu" ${busy ? 'disabled' : ''}>${busy === 'thu' ? 'Đang chạy thử…' : 'Chạy thử'}</button>
      <button class="btn btn-primary" data-db-run="that" ${busy ? 'disabled' : ''}>${busy === 'that' ? 'Đang đồng bộ…' : 'Đồng bộ ngay'}</button>
    </div>
    <div class="hr-tools">
      <button class="btn btn-ghost" data-db-csv="day_du" ${busy ? 'disabled' : ''}>⬇︎ CSV đầy đủ</button>
      <button class="btn btn-ghost" data-db-csv="rut_gon" ${busy ? 'disabled' : ''}>⬇︎ CSV rút gọn</button>
    </div>
    <p class="hr-src">Tự đồng bộ 7:10 mỗi sáng khi có file mới. Khớp theo số hiệu nên không tạo trùng; người không còn chuyển nhãn "Nhân sự đã nghỉ việc"; ghi chú và trường anh tự thêm trong danh bạ được giữ. Bản rút gọn (họ tên - năm sinh, SĐT, chức danh, phòng ban, đơn vị) để gửi đồng nghiệp tự nhập.</p>
    ${ds.length ? html`
    <h4 class="ios-g">Khu vực trước hợp nhất</h4>
    <div class="hr-kpis">${kvs.map((k) => html`<button class="hr-kpi ${kv === k ? 'on' : ''}" data-db-kv="${k}"><b>${kvCount(k)}</b><small>${k}</small></button>`)}</div>
    <p class="hr-src">Mốc 01/7/2025 (ai còn, ai đã nghỉ, phòng ban → đơn vị) nay ở tab <b>Tái cơ cấu</b>.</p>
    <h4 class="ios-g">Dự báo nghỉ hưu <small>(NĐ 135/2020)</small></h4>
    <div class="hr-chips">${[[12, '12 tháng'], [24, '24 tháng'], [36, '3 năm'], [60, '5 năm'], [120, '10 năm']].map(([n, l]) => html`<button class="chip ${within === n ? 'on' : ''}" data-db-within="${n}">${l}</button>`)}</div>
    <div class="hr-tools"><select class="hr-unit" data-db-unit><option value="">Tất cả đơn vị</option>${units.map((u) => html`<option ${u === unit ? 'selected' : ''}>${u}</option>`)}</select></div>
    ${Object.keys(byYear).length ? html`<ul class="ios-list hr-kv">${Object.keys(byYear).sort().map((y) => html`<li><span>Năm ${y}</span><b>${byYear[y].nam + byYear[y].nu}</b><small>nam ${byYear[y].nam} · nữ ${byYear[y].nu}</small></li>`)}</ul>` : ''}
    <h5 class="hr-sub">${list.length} người nghỉ hưu trong ${within >= 12 && within % 12 === 0 ? within / 12 + ' năm' : within + ' tháng'} tới${unit ? ' · ' + unit : ''}${kv ? ' · ' + kv : ''}</h5>
    ${list.length ? html`<ul class="ios-list">${list.slice(0, 300).map(({ x, c }) => html`<li><div class="hr-qd">
      <div class="hr-qd-h"><b>${x.ten}${x.ns ? ' - ' + x.ns : ''}</b><span>hết ${mY(x.nh)}</span></div>
      <div class="hr-qd-m">${[x.cd, x.pb, x.dv].filter(Boolean).join(' · ')}</div>
      <div class="hr-qd-f"><span class="hr-tag ${c < 0 ? 'warn' : c < 12 ? 'warn' : ''}">${c < 0 ? 'đã đủ tuổi' : 'còn ' + ymText(c)}</span>
        <small>${x.th}${x.lh ? ' · hưởng lương hưu từ ' + mY(x.lh) : ''}</small>${nganh(x) !== null ? html`<small>trong ngành ${ymText(nganh(x))}</small>` : ''}</div>
    </div></li>`)}</ul>` : html`<p class="empty">Không có ai.</p>`}
    <p class="hr-src">Chưa tính nghỉ hưu sớm do nghề nặng nhọc, độc hại. Cập nhật ${db.cap_nhat ? fmtDate(db.cap_nhat.slice(0, 10), true) : '—'}.</p>` :
    html`<p class="empty">Chưa có số liệu. Bỏ file danh sách nhân sự HRMS vào thư mục "HRMS - Đồng bộ danh bạ" trên Google Drive rồi bấm Chạy thử.</p>`}`;
}

function resultSheet(r) {
  const sec = (t, a) => (a && a.length ? html`<h5 class="hr-sub">${t} <small>${a.length}</small></h5><ul class="ios-list">${a.slice(0, 300).map((s) => html`<li><div class="hr-qd"><div class="hr-qd-m">${typeof s === 'string' ? s : `${s.loai}: ${s.ten} — ${s.chi_tiet || ''}`}</div></div></li>`)}</ul>` : '');
  openSheet(html`
    <p class="hr-note">${r.thu ? 'Chạy thử, chưa ghi gì vào danh bạ.' : 'Đã ghi vào Google Danh bạ.'} File <b>${r.tep}</b>: ${r.so_nguoi} người (${r.so_dong} dòng).</p>
    <div class="hr-kpis">
      <div class="hr-kpi"><b>${(r.them || []).length}</b><small>Thêm mới</small></div>
      <div class="hr-kpi"><b>${r.cap_nhat}</b><small>Cập nhật</small></div>
      <div class="hr-kpi"><b>${r.giu_nguyen}</b><small>Giữ nguyên</small></div>
      <div class="hr-kpi"><b>${(r.nghi || []).length}</b><small>Chuyển nghỉ việc</small></div>
    </div>
    ${r.bien_dong ? html`<p class="hr-note">Biến động so với lần trước: mới ${r.bien_dong.moi}, không còn ${r.bien_dong.nghi}, đổi chức danh/đơn vị ${r.bien_dong.doi}.${r.ghi_chu_id ? ' Đã ghi thành ghi chú.' : ''}${r.nguoi_cap_nhat ? ` Người quen cập nhật: ${r.nguoi_cap_nhat}.` : ''}</p>` : ''}
    ${sec('Thêm mới', r.them)}${sec('Chuyển sang "Nhân sự đã nghỉ việc"', r.nghi)}${sec('Liên hệ trùng số hiệu (không tự xóa, anh xem lại)', r.trung)}${sec('Cảnh báo dữ liệu', r.canh_bao)}`.__raw,
  { title: r.thu ? 'Kết quả chạy thử' : 'Đã đồng bộ' });
}

async function run(kind, rerender) {
  if (isDemo()) return toast('Bản thử không đồng bộ được danh bạ');
  if (kind === 'that') {
    const t = db?.lan_thu;
    const msg = t && !t.loi ? `Ghi vào Google Danh bạ theo lần chạy thử: thêm ${t.them}, cập nhật ${t.cap_nhat}, chuyển nghỉ việc ${t.nghi}. Tiếp tục?` : 'Chưa chạy thử. Vẫn đồng bộ thẳng vào Google Danh bạ?';
    if (!confirm(msg)) return;
  }
  busy = kind; rerender();
  toast(kind === 'thu' ? 'Đang đọc file HRMS và danh bạ… (khoảng 1 phút)' : 'Đang ghi vào Google Danh bạ… (vài phút, đừng đóng app)');
  try {
    const r = await call('ns_dong_bo_danh_ba', { thu: kind === 'thu', ep: kind === 'that' });
    busy = ''; await loadDb(rerender, true);
    if (r.co_file === false) toast(r.loi || 'Chưa có file HRMS', { kind: 'error' }); else if (r.bo_qua) toast('Không có file mới.'); else resultSheet(r);
  } catch (e) { busy = ''; rerender(); errorToast(e); }
}

async function csv(ban, rerender) {
  if (isDemo()) return toast('Bản thử không xuất được');
  busy = 'csv'; rerender();
  try {
    const r = await call('ns_xuat_danh_ba', { ban });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([r.csv], { type: 'text/csv;charset=utf-8' }));
    a.download = r.ten; document.body.appendChild(a); a.click(); a.remove();
    toast(`Đã tải ${r.ten} (${r.so_nguoi} người). Đừng mở rồi lưu lại bằng Excel: mất số 0 đầu.`, { kind: 'ok', ms: 6000 });
  } catch (e) { errorToast(e); } finally { busy = ''; rerender(); }
}

/** Mốc 01/7/2025 — nay nằm ở tab Tái cơ cấu, sáp nhập. */
export function mocPanel(rerender) {
  if (!db && !isDemo()) loadDb(rerender);
  if (!db) return html`<p class="empty">Đang tải…</p>`;
  return mocView(db.moc);
}
export function bindMoc(main, rerender) {
  rr = rerender;
  if (!isDemo()) loadDb(rerender);
  main.querySelectorAll('[data-moc-tab]').forEach((b) => b.addEventListener('click', () => { mocTab = b.dataset.mocTab; rerender(); }));
  main.querySelectorAll('[data-moc-kv]').forEach((b) => b.addEventListener('click', () => { mocKv = b.dataset.mocKv; rerender(); }));
  main.querySelector('[data-db-moc]')?.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) napMoc(f, rerender); });
}

export function bindDb(main, rerender) {
  rr = rerender;
  if (!isDemo()) loadDb(rerender);
  main.querySelectorAll('[data-db-run]').forEach((b) => b.addEventListener('click', () => run(b.dataset.dbRun, rerender)));
  main.querySelectorAll('[data-db-csv]').forEach((b) => b.addEventListener('click', () => csv(b.dataset.dbCsv, rerender)));
  main.querySelectorAll('[data-db-within]').forEach((b) => b.addEventListener('click', () => { within = +b.dataset.dbWithin; localStorage.setItem('bnth.nsdbWithin', within); rerender(); }));
  main.querySelectorAll('[data-db-kv]').forEach((b) => b.addEventListener('click', () => { kv = kv === b.dataset.dbKv ? '' : b.dataset.dbKv; rerender(); }));
  main.querySelector('[data-db-unit]')?.addEventListener('change', (e) => { unit = e.target.value; rerender(); });
}

/** Dùng cho tìm kiếm khác (nếu cần): người trong bản gọn theo số hiệu. */
export function dbPerson(ma) { return (db?.ds || []).find((x) => x.ma === String(ma)) || null; }
export const dbFold = (x) => fold([x.ten, x.cd, x.pb, x.dv, x.kv].join(' '));
