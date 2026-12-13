// Giao diện giữ mối quan hệ: thẻ "Hôm nay nên liên lạc", khối "Giữ liên lạc" trong hồ sơ, hợp/xung tuổi với anh.
// Nút bấm dùng ủy quyền sự kiện (data-kn-*) nên chạy được ở mọi màn.
import * as store from './store.js';
import { html, raw, today, fmtDate } from './util.js';
import { toast, errorToast } from './ui.js';
import { VONG, KIEU, MUC_TEN, MEO, NHOM, vongOf, trangThai, kichBan, tinhHuongOf, goiYHomNay, tuanNay, kieuIc, nhomOf, tenNgan } from './ketnoi.js';
import { phongThuy, hopXung, dungHoa, namTuTen } from './phongthuy.js';

const HOAN_KEY = 'bnth.kn.hoan';
const hoanMap = () => { try { return JSON.parse(localStorage.getItem(HOAN_KEY) || '{}'); } catch { return {}; } };
const DIP_TEN = { sinh_nhat: 'Sinh nhật', tet: 'Tết', lau: 'Nối lại', dinh_ky: 'Đến hạn' };
const TH_TEN = { sinh_nhat: '🎂 Sinh nhật', tet: '🧧 Chúc Tết', le: '🎉 Dịp lễ', lau: '🔁 Lâu chưa liên lạc', dinh_ky: '⏰ Đến hạn hỏi thăm' };
const xoay = {}; // người → câu đang chọn (bấm "Câu khác")

export const toiOf = () => store.all('nguoi').find((n) => n.quan_he === 'Bản thân') || null;
export const dbNow = () => ({ tuong_tac: store.all('tuong_tac'), ghi_nho: store.all('ghi_nho'), check_in: store.all('check_in') });
const telOf = (v) => String(v || '').split(/[,;/]/)[0].replace(/[^\d+]/g, '');

/** Quán cafe hay đến / yêu thích để gợi ý chỗ hẹn. */
function quanQuen() {
  const cf = store.all('dia_diem').filter((p) => p.loai === 'Cà phê' && p.trang_thai !== 'Muốn đến');
  cf.sort((a, b) => (b.trang_thai === 'Yêu thích') - (a.trang_thai === 'Yêu thích') || (Number(b.so_lan_den) || 0) - (Number(a.so_lan_den) || 0));
  return cf[0]?.ten || '';
}
/** Điều gần nhất anh ghi về người này: để mở lời tự nhiên. */
function chuyenGanNhat(id) {
  const g = store.all('ghi_nho').filter((x) => (x.nguoi_ids || []).includes(id)).sort((a, b) => (String(a.ngay || a.created_at) < String(b.ngay || b.created_at) ? 1 : -1))[0];
  return g ? { ngay: g.ngay, text: String(g.noi_dung || '').slice(0, 120) } : null;
}

/** So tuổi với anh (null nếu thiếu năm sinh của một trong hai). */
export function hxVoiToi(p) {
  const toi = toiOf();
  if (!toi || !p || p.id === toi.id || p.quan_he === 'Bản thân') return null;
  const a = phongThuy(toi), b = phongThuy({ ...p, nam_sinh: p.nam_sinh || namTuTen(p.ten) });
  return a && b ? { ...hopXung(a, b), toi: a, ho: b } : null;
}
const MUC_CLS = { 'Hợp': 'hx-hop', 'Khá hợp': 'hx-hop', 'Bình hòa': 'hx-bh', 'Hơi kỵ': 'hx-ky', 'Xung': 'hx-xung' };
const MUC_IC = { 'Hợp': '💚', 'Khá hợp': '💚', 'Bình hòa': '⚪', 'Hơi kỵ': '🟠', 'Xung': '⚠️' };

/** Một dòng ngắn cho thẻ danh bạ: "Với anh (Canh Ngọ): ⚠️ Xung · Tý – Ngọ lục xung". */
export function hxLine(p) {
  const hx = hxVoiToi(p);
  if (!hx) return '';
  const chinh = hx.ly_do.filter((l) => l.d !== 0).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  return html`<small class="hx-line ${MUC_CLS[hx.muc]}">${MUC_IC[hx.muc]} Với anh (${hx.toi.canChi}): <b>${hx.muc}</b>${chinh ? ' · ' + chinh.t.replace(/ \([^)]*\)/g, '').replace(/:.*$/, '') : ''}</small>`;
}

/** Chi tiết hợp/xung + việc nên làm để dung hòa (trong mục Phong thủy). */
export function hxDetail(p) {
  const toi = toiOf();
  if (p && p.quan_he === 'Bản thân') return '';
  if (!toi || !phongThuy(toi)) return html`<p class="hint">Để xem hợp/xung với anh: <button type="button" class="link" data-kn-toi>thêm hồ sơ của anh (năm sinh)</button>.</p>`;
  const hx = hxVoiToi(p);
  if (!hx) return '';
  const cauNoi = store.all('nguoi').filter((n) => n.quan_he !== 'Bản thân' && n.id !== p.id).map((n) => ({ n, pt: phongThuy({ ...n, nam_sinh: n.nam_sinh || namTuTen(n.ten) }) }))
    .filter((x) => x.pt && hx.cauNoi.includes(x.pt.chi)).slice(0, 3);
  return html`<section class="hx ${MUC_CLS[hx.muc]}"><h5>${MUC_IC[hx.muc]} Hợp/xung với anh: <b>${hx.muc}</b> <small>${hx.toi.canChi} – ${hx.ho.canChi}</small></h5>
    <ul class="hx-ly">${hx.ly_do.map((l) => html`<li class="${l.d > 0 ? 'up' : l.d < 0 ? 'down' : ''}">${l.d > 0 ? '＋' : l.d < 0 ? '－' : '·'} ${l.t}</li>`)}</ul>
    <h6>${hx.diem < 0 ? 'Cách hạn chế, dung hòa' : 'Cách giữ thuận hòa'}</h6>
    <ul class="hx-tips">${dungHoa(hx, p.quan_he).map((t) => html`<li>${t}</li>`)}</ul>
    ${hx.diem < 0 && cauNoi.length ? html`<p class="hint">Người quen có thể làm cầu nối (tuổi ${hx.cauNoi.join(', ')}): ${cauNoi.map((x) => html`<button type="button" class="link" data-kn-open="${x.n.id}">${x.n.ten_goi || x.n.ten}</button>`).reduce((a, b) => html`${a}, ${b}`)}</p>` : ''}
  </section>`;
}

// ---------------- Thẻ gợi ý ----------------
function goiYRow(n, th, { compact = false } = {}) {
  const toi = toiOf();
  const list = kichBan(n, { tinhHuong: th.tinhHuong, dip: th.dip, toi, quan: quanQuen() });
  const i = (xoay[n.id] || 0) % Math.max(list.length, 1), kb = list[i];
  const tel = telOf(n.dien_thoai);
  const ch = chuyenGanNhat(n.id);
  const hx = hxVoiToi(n);
  const dip = th.dip ? th.dip.ten : DIP_TEN[th.tinhHuong];
  return html`<li class="kn-row" data-kn-row="${n.id}">
    <div class="kn-top"><button type="button" class="kn-name" data-kn-open="${n.id}"><b>${n.ten_goi || n.ten}</b></button>
      <span class="kn-th">${th.nhan || (th.tinhHuong === 'le' ? '🎉 ' + th.dip.ten : TH_TEN[th.tinhHuong])}${th.tt.lan_cuoi ? html` · lần cuối ${fmtDate(th.tt.lan_cuoi)}` : ''}</span></div>
    ${kb ? html`<p class="kn-kb"><span class="kn-kenh">${kieuIc(kb.kenh === 'Gặp' ? 'Gặp' : kb.kenh)} ${kb.kenh}</span>${kb.text}</p>` : ''}
    ${!compact && ch ? html`<p class="kn-hint">Lần gần nhất anh ghi: “${ch.text}”</p>` : ''}
    ${!compact && hx && hx.diem < 0 ? html`<p class="kn-hint hx-xung">${MUC_IC[hx.muc]} Tuổi ${hx.muc.toLowerCase()} với anh: nhắn trước, nói ngắn, tránh tranh luận.</p>` : ''}
    <div class="kn-acts">
      ${kb ? html`<button type="button" class="chip" data-kn-copy="${n.id}">📋 Chép</button>` : ''}
      ${tel ? html`<a class="chip" href="sms:${tel}${kb ? raw('?&body=' + encodeURIComponent(kb.text)) : ''}" data-kn-log="${n.id}" data-kieu="Nhắn" data-dip="${dip}">💬 Nhắn</a>
        <a class="chip" href="https://zalo.me/${tel}" target="_blank" rel="noopener" data-kn-zalo="${n.id}" data-dip="${dip}">Zalo</a>
        <a class="chip" href="tel:${tel}" data-kn-log="${n.id}" data-kieu="Gọi" data-dip="${dip}">📞 Gọi</a>` : ''}
      ${list.length > 1 ? html`<button type="button" class="chip" data-kn-next="${n.id}">↻ Câu khác</button>` : ''}
      <button type="button" class="chip chip-ok" data-kn-done="${n.id}" data-dip="${dip}">✓ Đã liên lạc</button>
      <button type="button" class="chip" data-kn-hoan="${n.id}">Để sau</button>
    </div>
    <div class="kn-kieu" hidden data-kn-kieu="${n.id}">${KIEU.map((k) => html`<button type="button" class="chip" data-kn-log="${n.id}" data-kieu="${k.k}" data-dip="${dip}">${k.ic} ${k.k}</button>`)}</div>
  </li>`;
}

/** Thẻ màn Hôm nay: tối đa 3 người nên liên lạc + tiến độ tuần 5–3–1. */
export function goiYCard() {
  const d = today();
  const people = store.all('nguoi');
  if (!people.some((n) => vongOf(n))) return raw('');
  const g = goiYHomNay(people, dbNow(), d, { hoan: hoanMap() });
  const w = tuanNay(store.all('tuong_tac'), d);
  const bar = (v, max, ten) => html`<span class="kn-w ${v >= max ? 'full' : ''}"><b>${Math.min(v, max)}/${max}</b> ${ten}</span>`;
  return html`<section class="card kn-card"><header class="kn-head"><h3>🤝 Giữ liên lạc</h3><a class="link" href="#/nguoi">Người quen ›</a></header>
    <p class="kn-week">Tuần này: ${bar(w.nhe, 5, 'nhắn')}${bar(w.goi, 3, 'gọi')}${bar(w.gap, 1, 'gặp')}</p>
    ${g.length ? html`<ul class="kn-list">${g.map(({ n, th }) => goiYRow(n, th, { compact: true }))}</ul>` : html`<p class="hint">Hôm nay không ai đến hạn. Muốn thì nhắn hỏi thăm một người bất kỳ: người nhận thường vui hơn anh nghĩ.</p>`}
  </section>`;
}

/** Khối "Giữ liên lạc" trong hồ sơ một người. */
export function personKetNoi(p) {
  if (p.quan_he === 'Bản thân') return html`<p class="hint">Đây là hồ sơ của anh: dùng để so hợp/xung tuổi với mọi người.</p>`;
  const db = dbNow(), d = today();
  const v = vongOf(p), tt = trangThai(p, db, d);
  const th = tinhHuongOf(p, db, d) || (tt ? { tinhHuong: tt.muc === 'lau' ? 'lau' : 'dinh_ky', dip: null, tt, nhan: '💬 Câu gợi ý cho lần tới' } : null);
  const hist = store.all('tuong_tac').filter((t) => t.nguoi_id === p.id).sort((a, b) => (String(a.ngay) < String(b.ngay) ? 1 : -1));
  return html`<section class="kn-pf">
    <h4 class="ios-g">Giữ liên lạc</h4>
    <div class="chips kn-vong">${VONG.map((x) => html`<button type="button" class="chip ${v && v.k === x.k ? 'on' : ''}" data-kn-vong="${p.id}" data-v="${x.k}" title="${x.mo_ta}">${x.n} · ${x.ten}</button>`)}<button type="button" class="chip ${!v ? 'on' : ''}" data-kn-vong="${p.id}" data-v="Không theo dõi">Không theo dõi</button></div>
    ${v && tt ? html`<p class="kn-st"><span class="kn-dot kn-${tt.muc}"></span>${MUC_TEN[tt.muc]} · nhịp ${tt.nhip} ngày (${v.kenh.toLowerCase()})${tt.lan_cuoi ? ' · lần cuối ' + (tt.cach ? fmtDate(tt.lan_cuoi) + ' (' + tt.cach + ' ngày trước)' : 'hôm nay') : ' · chưa ghi lần nào'}${p.vong ? '' : html` <small>(vòng đoán theo quan hệ ${p.quan_he})</small>`}</p>` : ''}
    ${v && th ? html`<ul class="kn-list">${goiYRow(p, th)}</ul><p class="hint">${MEO[th.tinhHuong === 'le' ? (th.dip.k === 'nganh_dien' ? 'nganh_dien' : 'le') : th.tinhHuong]}</p>` : ''}
    ${!v ? html`<p class="hint">Chọn vòng để app nhắc hỏi thăm đúng nhịp.</p>` : ''}
    <div class="chips kn-quick">${KIEU.slice(0, 8).map((k) => html`<button type="button" class="chip" data-kn-log="${p.id}" data-kieu="${k.k}">${k.ic} ${k.k}</button>`)}</div>
    ${hist.length ? html`<ul class="kn-hist">${hist.slice(0, 6).map((t) => html`<li>${kieuIc(t.kieu)} ${t.kieu}${t.dip ? ' · ' + t.dip : ''}<time>${fmtDate(t.ngay)}</time></li>`)}</ul>` : ''}
  </section>`;
}

/** Danh sách người cần liên lạc cho màn Người quen. */
export function canLienLac(people) {
  const db = dbNow(), d = today();
  return people.map((n) => ({ n, tt: trangThai(n, db, d) })).filter((x) => x.tt && (x.tt.muc === 'do' || x.tt.muc === 'lau')).sort((a, b) => b.tt.ti - a.tt.ti);
}
export const ttOf = (n) => trangThai(n, dbNow(), today());
export { VONG, vongOf, MUC_TEN, NHOM, nhomOf };

// ---------------- Thao tác (ủy quyền) ----------------
async function logTT(id, kieu, dip = '') {
  try {
    await store.create('tuong_tac', { nguoi_id: id, ngay: today(), kieu, ...(dip ? { dip } : {}) });
    toast(`Đã ghi: ${kieuIc(kieu)} ${kieu}`, { kind: 'ok' });
  } catch (e) { errorToast(e); }
}
const textOf = (el) => el.closest('.kn-row')?.querySelector('.kn-kb')?.lastChild?.textContent?.trim() || '';

let bound = false;
export function bindKetNoiOnce(openPerson) {
  if (bound) return; bound = true;
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-kn-copy],[data-kn-log],[data-kn-zalo],[data-kn-next],[data-kn-done],[data-kn-hoan],[data-kn-vong],[data-kn-open],[data-kn-toi]');
    if (!el) return;
    const ds = el.dataset;
    if (ds.knCopy) { try { await navigator.clipboard.writeText(textOf(el)); toast('Đã chép câu, dán vào Zalo/Messenger'); } catch { toast('Không chép được: giữ tay vào câu để chép'); } return; }
    if (ds.knZalo) { try { await navigator.clipboard.writeText(textOf(el)); } catch { /* bỏ qua */ } toast('Đã chép câu: dán vào khung chat Zalo'); logTT(ds.knZalo, 'Nhắn', ds.dip); return; }
    if (ds.knLog) { logTT(ds.knLog, ds.kieu, ds.dip || ''); el.closest('.kn-kieu')?.setAttribute('hidden', ''); return; }
    if (ds.knNext) { e.preventDefault(); xoay[ds.knNext] = (xoay[ds.knNext] || 0) + 1; document.dispatchEvent(new CustomEvent('bnth-rerender')); return; }
    if (ds.knDone) { const k = el.closest('.kn-row')?.querySelector('.kn-kieu'); if (k) k.hidden = !k.hidden; return; }
    if (ds.knHoan) { const m = hoanMap(); m[ds.knHoan] = new Date(Date.now() + 3 * 864e5 + 7 * 3600e3).toISOString().slice(0, 10); localStorage.setItem(HOAN_KEY, JSON.stringify(m)); toast('Để 3 ngày nữa nhắc lại'); document.dispatchEvent(new CustomEvent('bnth-rerender')); return; }
    if (ds.knVong) { try { await store.update('nguoi', ds.knVong, { vong: ds.v }); } catch (err) { errorToast(err); } return; }
    if (ds.knOpen) { openPerson(ds.knOpen); return; }
    if (ds.knToi !== undefined) { document.dispatchEvent(new CustomEvent('bnth-open-new', { detail: { table: 'nguoi', data: { quan_he: 'Bản thân', ten: '' } } })); }
  });
}
