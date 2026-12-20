// Lịch học hằng tuần của các con: mỗi lớp lặp theo thứ; app nhắc đưa trước giờ vào và nhắc đón trước giờ tan
// (máy chủ gửi thông báo), hiện trong Hôm nay, Bàn làm việc và Lịch. Cùng cách tính với máy chủ (40_LichCon.js).
import * as store from './store.js';
import { html, today, addDays } from './util.js';

export const THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad = (n) => (n < 10 ? '0' : '') + n;
export function gio(s) {
  const m = String(s || '').trim().match(/^(\d{1,2})(?:\s*[:hH.]\s*(\d{1,2})?)?$/);
  if (!m || +m[1] > 23 || +(m[2] || 0) > 59) return '';
  return pad(+m[1]) + ':' + pad(+(m[2] || 0));
}
const phut = (hm) => +hm.slice(0, 2) * 60 + +hm.slice(3, 5);
const hm = (n) => pad(Math.floor(n / 60)) + ':' + pad(n % 60);
const truoc = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? 30 : Math.max(0, +v));
export const thuCua = (day) => WD[new Date(day + 'T00:00:00Z').getUTCDay()];

export function coHoc(r, day) {
  if (!r || r.archived || (r.trang_thai && r.trang_thai !== 'Đang học') || !gio(r.gio_bat_dau)) return false;
  if (!(r.thu || []).includes(thuCua(day))) return false;
  return !(r.tu_ngay && day < r.tu_ngay) && !(r.den_ngay && day > r.den_ngay);
}

/** Các buổi học trong ngày: { id, con, mon, bat_dau, ket_thuc, dua_luc, don_luc, ten } (ten để xếp chung với lịch). */
export function buoi(day, list = store.all('lich_con')) {
  return list.filter((r) => coHoc(r, day)).map((r) => {
    const vao = gio(r.gio_bat_dau), tan = gio(r.gio_ket_thuc), nhac = r.nhac || 'Đưa và đón';
    return {
      id: r.id, con: r.con, mon: r.mon, dia_diem: r.dia_diem || '', ten: `🚸 ${r.con} · ${r.mon}`,
      bat_dau: day + 'T' + vao, ket_thuc: tan ? day + 'T' + tan : '',
      dua_luc: nhac === 'Đưa và đón' || nhac === 'Chỉ đưa' ? hm(Math.max(0, phut(vao) - truoc(r.nhac_dua_phut))) : '',
      don_luc: tan && (nhac === 'Đưa và đón' || nhac === 'Chỉ đón') ? hm(Math.max(0, phut(tan) - truoc(r.nhac_don_phut))) : ''
    };
  }).sort((a, b) => (a.bat_dau < b.bat_dau ? -1 : 1));
}

/** Nhắc làm bài tập tối hôm trước (day = hôm nay): [{ con, gio, lop: ['Dolphin 19:15'] }], gộp theo con và giờ. */
export function baiTap(day, list = store.all('lich_con')) {
  const nhom = new Map();
  buoi(addDays(day, 1), list).forEach((b) => {
    const r = list.find((x) => x.id === b.id) || {};
    if (r.nhac_bai_tap === 'Không') return;
    const g = gio(r.gio_bai_tap) || '20:00', k = b.con + '|' + g;
    if (!nhom.has(k)) nhom.set(k, { con: b.con, gio: g, lop: [], id: b.id });
    nhom.get(k).lop.push(`${b.mon} ${b.bat_dau.slice(11)}`);
  });
  return [...nhom.values()].sort((a, b) => (a.gio < b.gio ? -1 : a.gio > b.gio ? 1 : a.con < b.con ? -1 : 1));
}
export function baiTapRow(g) {
  return html`<li class="row lc-row" data-open="lich_con/${g.id}">
    <div class="lc-time"><b>${g.gio}</b></div>
    <div class="row-main"><div class="row-title">📚 Nhắc ${g.con} làm bài tập</div>
      <div class="row-sub">Mai học: ${g.lop.join(', ')}</div></div></li>`;
}

/** Dòng trong danh sách Hôm nay / Lịch: giờ học + giờ nên đi đưa, đi đón. */
export function buoiRow(b) {
  const vao = b.bat_dau.slice(11), tan = b.ket_thuc ? b.ket_thuc.slice(11) : '';
  const nhac = [b.dua_luc ? `đưa ${b.dua_luc}` : '', b.don_luc ? `đón ${b.don_luc}` : ''].filter(Boolean).join(' · ');
  return html`<li class="row lc-row" data-open="lich_con/${b.id}">
    <div class="lc-time"><b>${vao}</b>${tan ? html`<small>${tan}</small>` : ''}</div>
    <div class="row-main"><div class="row-title">🚸 ${b.con} · ${b.mon}</div>
      <div class="row-sub">${nhac ? html`<span class="lc-nhac">⏰ ${nhac}</span>` : ''}${b.dia_diem ? html` · ${b.dia_diem}` : ''}</div></div></li>`;
}

// ---------------- Trang Lịch học của con ----------------
export function lichConView() {
  const t = today();
  const all = store.all('lich_con').filter((r) => !r.archived);
  const dang = all.filter((r) => (r.trang_thai || 'Đang học') === 'Đang học');
  const khac = all.filter((r) => (r.trang_thai || 'Đang học') !== 'Đang học');
  // Lịch hằng tuần (mẫu, không theo ngày): mọi lớp đang học, kể cả lớp chưa tới ngày áp dụng (ghi "từ …").
  const hn = thuCua(t);
  const theoThu = (d) => dang.filter((r) => (r.thu || []).includes(d) && gio(r.gio_bat_dau)).sort((a, b) => (gio(a.gio_bat_dau) < gio(b.gio_bat_dau) ? -1 : 1));
  const tuNgay = (r) => (r.tu_ngay && r.tu_ngay > t ? `từ ${r.tu_ngay.slice(8)}/${r.tu_ngay.slice(5, 7)}` : '');
  const bt = baiTap(t, dang);
  const kids = [...new Set(dang.map((r) => r.con))];
  const lop = (r) => html`<li class="row" data-open="lich_con/${r.id}"><div class="row-main">
      <div class="row-title">${r.mon}</div>
      <div class="row-sub">${(r.thu || []).join(', ') || 'chưa chọn thứ'} · ${gio(r.gio_bat_dau) || '?'}${gio(r.gio_ket_thuc) ? '–' + gio(r.gio_ket_thuc) : ''}${r.dia_diem ? ' · ' + r.dia_diem : ''}</div>
      <div class="row-sub">${r.nhac_bai_tap === 'Không' ? 'Không nhắc bài tập' : `📚 nhắc làm bài tối hôm trước lúc ${gio(r.gio_bai_tap) || '20:00'}`}${tuNgay(r) ? ' · ' + tuNgay(r) : ''}</div>
      <div class="row-sub">${r.nhac === 'Không nhắc' ? 'Không nhắc' : `⏰ ${r.nhac && r.nhac !== 'Đưa và đón' ? r.nhac.toLowerCase() : 'nhắc đưa và đón'}, trước ${r.nhac === 'Chỉ đón' ? truoc(r.nhac_don_phut) : truoc(r.nhac_dua_phut)} phút`}</div>
    </div></li>`;
  return html`<header class="page-head"><h1>Lịch học của con</h1>
      <button class="btn btn-ghost" data-new="lich_con">＋ Lớp học</button></header>
    <p class="hint">Mỗi lớp nhập một lần (con, lớp, các thứ, giờ vào – tan). App nhắc <b>đưa</b> trước giờ vào và <b>đón</b> trước giờ tan
      (mặc định 30 phút), tối hôm trước nhắc con <b>làm bài tập</b> (mặc định 20:00). Lịch có trên Google Lịch, Hôm nay và Bàn làm việc.</p>
    ${bt.length ? html`<section class="card"><h3 class="card-title">Tối nay nhắc làm bài</h3><ul class="list">${bt.map(baiTapRow)}</ul></section>` : ''}
    <section class="card lc-week"><h3 class="card-title">Lịch hằng tuần</h3>
      <div class="lc-grid">${THU.map((d) => { const rs = theoThu(d); return html`<div class="lc-day ${d === hn ? 'today' : ''}">
        <div class="lc-d">${d}</div>
        ${rs.length ? rs.map((r) => html`<button class="lc-chip ${tuNgay(r) ? 'later' : ''}" data-open="lich_con/${r.id}"><b>${gio(r.gio_bat_dau)}</b> ${String(r.con).split(' ').pop()}<small>${r.mon}</small>${tuNgay(r) ? html`<small class="lc-from">${tuNgay(r)}</small>` : ''}</button>`) : html`<span class="lc-none">–</span>`}
      </div>`; })}</div></section>
    ${kids.length ? kids.map((k) => html`<section class="card"><h3 class="card-title">${k}</h3><ul class="list">${dang.filter((r) => r.con === k).sort((a, b) => ((a.thu || [])[0] || '') < ((b.thu || [])[0] || '') ? -1 : 1).map(lop)}</ul></section>`)
      : html`<p class="empty big">Chưa có lớp nào. Bấm “＋ Lớp học”, vd: Đức Phong · Dolphin · T2 · 19:15–21:15.</p>`}
    ${khac.length ? html`<details class="card sr-fold"><summary><span class="sr-t">Tạm nghỉ / đã nghỉ</span><span class="count">${khac.length}</span></summary><ul class="list">${khac.map(lop)}</ul></details>` : ''}`;
}
