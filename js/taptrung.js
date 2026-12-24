// Đồng hồ tập trung: chọn một việc, bấm giờ, hết giờ tự ghi số phút đã làm (bảng phien_lam).
// Lượt đang chạy nằm trên máy chủ nên tắt màn hình vẫn đếm đúng và điện thoại vẫn được báo.
import * as store from './store.js';
import { html, today } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';
import { chime, askNotify, running as dangDoc } from './reading.js';
import { dsBuoc } from './viecon.js';

const PHUT = [15, 25, 45, 60];
const KEY = 'bnth.tapTrung', NGHI = 'bnth.nghi';
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const gioPhut = (m) => (m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ' ' + (m % 60) : ''}` : `${m} phút`);

export const dangLam = () => store.all('phien_lam').find((p) => p.trang_thai === 'Đang làm' || p.trang_thai === 'Tạm dừng') || null;
export const conLai = (p, luc = Date.now()) => (p.trang_thai === 'Tạm dừng' ? Number(p.con_lai_giay) || 0 : Math.max(0, Math.round((Date.parse(p.ket_thuc_luc) - luc) / 1000)));
/** Số phút đã làm của một lượt khi dừng lúc này. */
export const daLam = (p, luc) => Math.max(0, Math.floor(((Number(p.so_phut_dat) || 25) * 60 - conLai(p, luc)) / 60));
export function tongPhut(viecId, ds = store.all('phien_lam')) {
  const x = ds.filter((p) => p.viec_id === viecId && Number(p.so_phut) > 0);
  return { phut: x.reduce((a, p) => a + Number(p.so_phut), 0), luot: x.length };
}
const viecCua = (p) => (p?.viec_id ? store.get('viec', p.viec_id) : null);
const nghi = () => { try { const n = JSON.parse(localStorage.getItem(NGHI)); return n?.het ? n : null; } catch { return null; } };

export async function batDau(viecId, phut) {
  if (dangLam()) { toast('Đang có một lượt tập trung. Dừng lượt đó trước nhé.'); return; }
  if (dangDoc()) { toast('Đang đếm giờ đọc sách. Dừng phiên đọc trước nhé.'); return; }
  localStorage.removeItem(NGHI); localStorage.setItem(KEY, phut);
  const now = Date.now();
  askNotify();
  const v = store.get('viec', viecId);
  const p = store.create('phien_lam', { viec_id: viecId, ngay: today(), trang_thai: 'Đang làm', so_phut_dat: phut, bat_dau_luc: new Date(now).toISOString(), ket_thuc_luc: new Date(now + phut * 60e3).toISOString() });
  if (v?.trang_thai === 'Chưa bắt đầu') store.update('viec', viecId, { trang_thai: 'Đang làm' }).catch(errorToast);
  veThanh();
  await p.catch(errorToast);
}
const sua = (p, d) => store.update('phien_lam', p.id, d).catch(errorToast);
const tamDung = (p) => sua(p, { trang_thai: 'Tạm dừng', con_lai_giay: conLai(p), ket_thuc_luc: '' });
const tiep = (p) => sua(p, { trang_thai: 'Đang làm', ket_thuc_luc: new Date(Date.now() + conLai(p) * 1000).toISOString(), con_lai_giay: null });
const dung = (p) => { const m = daLam(p); sua(p, { trang_thai: 'Dừng sớm', so_phut: m, ket_thuc_luc: '', con_lai_giay: null }); return m; };

const daKhep = new Set();
function hetGio(p) {
  if (daKhep.has(p.id)) return; daKhep.add(p.id);
  const tre = Date.now() - Date.parse(p.ket_thuc_luc), phut = Number(p.so_phut_dat) || 25;
  sua(p, { trang_thai: 'Xong', so_phut: phut, ket_thuc_luc: '', con_lai_giay: null });
  if (tre > 5 * 60e3) { toast(`Đã ghi ${phut} phút tập trung`, { kind: 'ok' }); return; }
  chime();
  // Đang gõ dở ở khung khác thì chỉ báo, không giật khung.
  if (document.querySelector('.sheet-wrap:not(.closing)') && !khung) toast(`⏱ Hết ${phut} phút tập trung`, { kind: 'ok', ms: 8000, actionLabel: 'Tiếp theo', onAction: () => moTapTrung(p.viec_id, phut) });
  else moTapTrung(p.viec_id, phut);
}
function batNghi(phut, viecId) { localStorage.setItem(NGHI, JSON.stringify({ het: Date.now() + phut * 60e3, phut, viecId })); veThanh(); }

// ---------------- Khung tập trung ----------------
let khung = null; // { box, viecId, vuaXong, phut, sheet }
export function moTapTrung(viecId, vuaXong = 0) {
  const p = dangLam();
  if (p && viecId && p.viec_id !== viecId) toast('Đang tập trung vào việc khác. Dừng lượt đó trước nhé.');
  const box = document.createElement('div'); box.className = 'tg';
  const k = { box, viecId: p ? p.viec_id : viecId, vuaXong: p ? 0 : vuaXong, phut: Number(localStorage.getItem(KEY)) || 25 };
  k.sheet = openSheet(box, { title: 'Tập trung', onClose: () => { if (khung === k) khung = null; } });
  khung = k;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tg]'); if (!b) return;
    const [lenh, so] = b.dataset.tg.split('|'), cur = dangLam(), v = store.get('viec', k.viecId);
    if (lenh === 'phut') { k.phut = +so; veKhung(); }
    else if (lenh === 'di') { k.vuaXong = 0; batDau(k.viecId, +so || k.phut); veKhung(); }
    else if (lenh === 'dung' && cur) { const m = dung(cur); toast(m ? `Đã ghi ${m} phút` : 'Đã dừng, chưa đủ một phút nên không tính'); k.sheet.close(); }
    else if (lenh === 'nghi') { batNghi(+so, k.viecId); k.sheet.close(); }
    else if (lenh === 'xong' && v) {
      if (cur) dung(cur);
      store.update('viec', v.id, { trang_thai: 'Xong' }).catch(errorToast); k.sheet.close();
      toast(`Xong: ${v.ten}`, { kind: 'ok', actionLabel: 'Hoàn tác', onAction: () => store.update('viec', v.id, { trang_thai: v.trang_thai }) });
    } else if (cur) { if (lenh === 'nghitay') tamDung(cur); else if (lenh === 'tiep') tiep(cur); }
  });
  veKhung();
}
const C = 2 * Math.PI * 52;
function veKhung() {
  if (!khung) return;
  const p = dangLam(), v = store.get('viec', khung.viecId), t = tongPhut(khung.viecId);
  const tam = p?.trang_thai === 'Tạm dừng', f = khung.vuaXong;
  khung.box.innerHTML = html`<p class="tg-ten">${v ? v.ten : 'Việc này không còn trong danh sách'}</p>
    ${p ? html`<div class="rc-ring tg-vong"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rc-bg"/><circle cx="60" cy="60" r="52" class="rc-fg" stroke-dasharray="0 ${C}" transform="rotate(-90 60 60)"/></svg><div class="rc-center"><b class="rc-time" role="timer"></b><small>${tam ? 'tạm dừng' : 'còn lại'}</small></div></div>`
      : f ? html`<p class="tg-het">Hết ${f} phút 👏</p>`
        : html`<div class="tg-phut" role="group" aria-label="Thời gian">${PHUT.map((m) => html`<button type="button" class="opt ${m === khung.phut ? 'on' : ''}" data-tg="phut|${m}" aria-pressed="${m === khung.phut}">${m} phút</button>`)}</div>`}
    ${t.phut ? html`<p class="hint tg-tong">Đã làm việc này ${gioPhut(t.phut)}, ${t.luot} lượt.</p>` : ''}
    ${v ? dsBuoc(v) : ''}
    <div class="tg-nut">${p ? html`${tam ? html`<button class="btn btn-primary" data-tg="tiep">Làm tiếp</button>` : html`<button class="btn btn-primary" data-tg="nghitay">Tạm dừng</button>`}<button class="btn btn-ghost" data-tg="dung">Dừng, ghi giờ</button>`
      : f ? html`<button class="btn btn-primary" data-tg="nghi|5">Nghỉ 5 phút</button><button class="btn btn-ghost" data-tg="di|${f}">Làm tiếp ${f} phút</button>`
        : html`<button class="btn btn-primary" data-tg="di">Bắt đầu ${khung.phut} phút</button>`}${v && v.trang_thai !== 'Xong' && (p || f) ? html`<button class="btn btn-ghost" data-tg="xong">Xong việc</button>` : ''}</div>
    ${p || f ? '' : html`<p class="hint">Tắt màn hình đồng hồ vẫn chạy. Hết giờ app tự ghi số phút vào việc.</p>`}`.__raw;
  veSo();
}
function veSo() {
  const p = dangLam(), g = khung?.box.querySelector('.rc-time'); if (!p || !g) return;
  const s = conLai(p), tong = (Number(p.so_phut_dat) || 25) * 60;
  g.textContent = mmss(s);
  khung.box.querySelector('.rc-fg').setAttribute('stroke-dasharray', `${(C * (tong - s) / tong).toFixed(1)} ${C.toFixed(1)}`);
}

// ---------------- Thanh nổi ----------------
let thanh = null, nhip = null, dau = '';
export function ganThanh() {
  thanh = document.createElement('div'); thanh.className = 'read-bar tg-thanh';
  document.body.appendChild(thanh);
  thanh.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tgb]'); if (!b) return;
    const p = dangLam(), k = b.dataset.tgb;
    if (k === 'bonghi') { localStorage.removeItem(NGHI); veThanh(); }
    else if (!p) { const n = nghi(); if (k === 'mo' && n?.viecId) moTapTrung(n.viecId); }
    else if (k === 'mo') moTapTrung(p.viec_id); else if (k === 'dung') tamDung(p); else if (k === 'tiep') tiep(p);
  });
  store.subscribe(() => { veThanh(); const d = JSON.stringify([dangLam(), khung && store.get('viec', khung.viecId)?.viec_con]); if (khung && d !== dau) { dau = d; veKhung(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) veThanh(); });
  veThanh();
}
function veThanh() {
  if (!thanh) return;
  const p = dangLam(), n = p ? null : nghi();
  thanh.classList.toggle('on', !!(p || n)); document.body.classList.toggle('dang-lam', !!(p || n));
  if (!p && !n) { thanh.innerHTML = ''; clearInterval(nhip); nhip = null; return; }
  if (!nhip) nhip = setInterval(veThanh, 1000);
  const s = p ? conLai(p) : Math.max(0, Math.round((n.het - Date.now()) / 1000));
  if (!s && p?.trang_thai === 'Đang làm') { hetGio(p); return; }
  if (!s && n) {
    localStorage.removeItem(NGHI); veThanh();
    if (Date.now() - n.het < 5 * 60e3) { chime(); toast('Hết giờ nghỉ', { ms: 8000, actionLabel: 'Làm tiếp', onAction: () => moTapTrung(n.viecId) }); }
    return;
  }
  const tong = (p ? Number(p.so_phut_dat) || 25 : n.phut) * 60, tam = p?.trang_thai === 'Tạm dừng';
  const kieu = p ? p.id + tam : 'nghi';
  if (thanh.dataset.kieu !== kieu || !thanh.firstChild) {
    thanh.dataset.kieu = kieu;
    thanh.innerHTML = html`<div class="rb-fill"></div><button class="rb-main" data-tgb="mo"><span class="rb-ic" aria-hidden="true">${p ? '⏱' : '☕'}</span><span class="rb-txt"><b></b><small>${p ? (viecCua(p)?.ten || 'Tập trung') + (tam ? ' · tạm dừng' : '') : 'Đang nghỉ'}</small></span></button>
      ${p ? (tam ? html`<button class="rb-btn" data-tgb="tiep" aria-label="Làm tiếp">▶</button>` : html`<button class="rb-btn" data-tgb="dung" aria-label="Tạm dừng">⏸</button>`) : html`<button class="rb-btn" data-tgb="bonghi" aria-label="Thôi nghỉ">⏹</button>`}`.__raw;
  }
  thanh.querySelector('.rb-fill').style.width = Math.round(100 * (tong - s) / tong) + '%';
  thanh.querySelector('b').textContent = mmss(s);
  veSo();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-tg-mo]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); moTapTrung(b.dataset.tgMo);
}, true);
