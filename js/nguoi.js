// Người quen: sổ ghi nhớ về người anh gặp (không phải danh bạ nhân sự).
// Hồ sơ = thông tin chính + sở thích/tính cách + người thân & quan hệ (nối hai chiều) + dòng thời gian "điều mới biết" + nơi từng gặp.
// Lấy từ danh bạ máy: Android Chrome có bộ chọn danh bạ (anh chọn từng người, app chỉ nhận tên, số, email đã chọn).
import * as store from './store.js';
import { html, raw, fold, today, fmtDate } from './util.js';
import { openSheet, toast, errorToast, closeSheet } from './ui.js';
import { icon } from './icons.js';
import { openRecord } from './form.js';
import { addPhotos } from './photos.js';
import { timNguoi } from './timnguoi.js';
import { ciPhotos, peoplePicker } from './places.js';
import { isBoss, headExtra, bossSections, bindBoss, ptDetail, ptColors, ggLookup, ggLabel, saveContact, relHints } from './hoso.js';
import { phongThuy } from './phongthuy.js';
import { BEN, xepGiaDinh, doiTen, conThieu, hoHang, laGiCua, TU_GOI_Y } from './giadinh.js';
export { namXua } from './giadinh.js';
import { personKetNoi, canLienLac, ttOf, VONG, vongOf, MUC_TEN, toiOf, hxLine } from './ketnoi_ui.js';

const QUAN_HE = ['Gia đình', 'Họ hàng', 'Bạn bè', 'Đồng nghiệp', 'Sếp', 'Đối tác', 'Hàng xóm', 'Khác'];
const HUE = { 'Gia đình': 'red', 'Họ hàng': 'red', 'Bạn bè': 'green', 'Đồng nghiệp': 'blue', 'Sếp': 'purple', 'Đối tác': 'yellow', 'Hàng xóm': 'green', 'Khác': 'gray' };
export const canPickContacts = () => !!(navigator.contacts && navigator.contacts.select);
const goi = (n) => (n ? n.ten_goi || n.ten : '');
const FAMILY = /^(vợ|chồng|con|bố|mẹ|cha|anh|chị|em|cháu|chắt|ông|bà|bá|cụ|chú|bác|cô|dì|cậu|mợ|thím|dượng|thông gia)/;
const ggPick = (la) => ({ lookup: (q) => ggLookup(q, 5), label: ggLabel, save: (x) => saveContact(x, FAMILY.test(la() || '') ? { quan_he: 'Gia đình' } : {}) });
const initials = (n) => { const w = String(n.ten_goi || n.ten || '?').trim().split(/\s+/); return (w[w.length - 1] || '?').charAt(0).toUpperCase(); };
const notesOf = (id) => store.all('ghi_nho').filter((g) => (g.nguoi_ids || []).includes(id)).sort((a, b) => (String(a.ngay || a.created_at) < String(b.ngay || b.created_at) ? 1 : -1));
const relsOf = (id) => store.all('quan_he').filter((q) => q.nguoi_id === id || q.voi_id === id);

/** Cách xưng hô ngắn cho thẻ: "bác gái (bá) · chị dâu của bố". Dựng một lần mỗi lần vẽ. */
function xhNgan() {
  const allP = store.all('nguoi'), allR = store.all('quan_he'), toi = toiOf();
  if (!toi || !allR.length) return () => '';
  const hh = hoHang(allP, allR), tuToi = hh.tu(toi.id);
  const gan = (y) => (tuToi.get(y)?.length === 1 ? hh.goi(toi.id, y)?.ten : '');
  return (n) => {
    const st = tuToi.get(n.id); if (!st) return '';
    const xung = n.xung_ho || hh.goi(toi.id, n.id)?.ten || '';
    if (st.length <= 1) return xung;
    const qua = laGiCua(allP, allR, n.id, { hh }).map((x) => ({ ten: x.ten, y: x.ids.find((y) => y !== toi.id && gan(y)) })).find((x) => x.y);
    return [xung, qua ? `${qua.ten} của ${gan(qua.y)}` : ''].filter(Boolean).join(' · ');
  };
}
let nhom = '';
let filt = 'all', q = '', mode = localStorage.getItem('bnth.pmode') || 'vong', gdBen = localStorage.getItem('bnth.gdBen') || 'Nhà mình';
const MODES = [['gd', 'Gia đình'], ['vong', 'Theo vòng'], ['can', 'Cần liên lạc'], ['qh', 'Quan hệ']];

// ---------------- Gia đình: theo bên (nội, ngoại…) và theo đời ----------------
function gdHtml(list) {
  const toi = toiOf();
  const m = xepGiaDinh(store.all('nguoi'), store.all('quan_he'), toi?.id);
  const ids = new Set(list.map((n) => n.id));
  const mem = [...m.entries()].filter(([id]) => ids.has(id)).map(([id, x]) => ({ p: store.get('nguoi', id), x })).filter((y) => y.p);
  const dem = (b) => mem.filter((y) => (y.x.ben || '') === b).length;
  const chuaBen = mem.filter((y) => !y.x.ben);
  const tabs = [...BEN.filter((b) => b !== 'Bên chồng' || dem(b)), ...(chuaBen.length ? [''] : [])];
  const cur = tabs.includes(gdBen) ? gdBen : tabs[0];
  const ds = mem.filter((y) => (y.x.ben || '') === cur);
  const doiList = [...new Set(ds.map((y) => y.x.doi))].sort((a, b) => (a === null ? 1 : b === null ? -1 : b - a));
  const xh = xhNgan();
  const row = ({ p, x }) => {
    const tel = String(p.dien_thoai || '').split(/[,;/]/)[0].replace(/[^\d+]/g, '');
    const thieu = conThieu(p);
    const sub = [(() => { const t = xh(p) || x.xung; return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; })(), p.nam_sinh || (p.ngay_sinh || '').slice(0, 4), p.da_mat ? '✝' + (p.ngay_gio ? ' giỗ ' + p.ngay_gio + ' ÂL' : '') : '', p.chi, p.noi_o].filter(Boolean).join(' · ');
    const card = html`<button class="pp-card gd-card ${p.da_mat ? 'gd-mat' : ''}" data-person="${p.id}">
      <span class="pp-av av-${HUE[p.quan_he] || 'red'}">${initials(p)}</span>
      <span class="pp-txt"><b>${goi(p)}</b>${sub ? html`<small>${sub}</small>` : ''}${thieu.length ? html`<em class="gd-thieu">còn thiếu: ${thieu.join(', ')}</em>` : ''}</span></button>`;
    return tel && !p.da_mat ? html`<div class="pp-card-w">${card}<a class="pp-call" href="tel:${tel}" aria-label="Gọi ${goi(p)}">📞</a></div>` : card;
  };
  return html`
    <div class="chips gd-ben">${tabs.map((b) => html`<button class="chip ${b === cur ? 'on' : ''}" data-gd-ben="${b}">${b || 'Chưa xếp bên'} ${b ? dem(b) : chuaBen.length}</button>`)}</div>
    ${!mem.length ? html`<p class="empty big">Chưa có người thân. Bấm “＋ Người thân”, rồi trong hồ sơ chọn “Nối với người khác” (vd: … là bố của ${toi ? goi(toi) : 'anh'}).</p>`
      : doiList.map((d) => html`<h4 class="ios-g">${d === null ? 'Chưa rõ đời' : doiTen(d)} <small>${ds.filter((y) => y.x.doi === d).length} người</small></h4>
        <div class="pp-grid">${ds.filter((y) => y.x.doi === d).sort((a, b) => (+(a.p.nam_sinh || 9999)) - (+(b.p.nam_sinh || 9999))).map(row)}</div>`)}
    ${(() => { const kn = store.all('ghi_nho').filter((g) => g.loai === 'Kỉ niệm').sort((a, b) => (String(a.ngay) < String(b.ngay) ? 1 : -1));
      return html`<h4 class="ios-g">✨ Kỉ niệm gia đình <small>${kn.length}</small></h4>${kn.length ? html`<ol class="pf-tl gd-kn">${kn.slice(0, 5).map((g) => html`<li class="pf-kn-i"><time>${(g.ngay || '').slice(0, 10).split('-').reverse().join('/')} · ${(g.nguoi_ids || []).map((x) => goi(store.get('nguoi', x))).join(', ')}</time>${g.tieu_de ? html`<b class="pf-kn-h">${g.tieu_de}</b>` : ''}<p>${String(g.noi_dung || '').slice(0, 160)}${String(g.noi_dung || '').length > 160 ? '…' : ''}</p></li>`)}</ol>` : html`<p class="hint">Mở hồ sơ một con, chọn “✨ Kỉ niệm” để kể lại một khoảnh khắc. Hôm nay sẽ nhắc lại vào đúng ngày đó các năm sau.</p>`}`; })()}
    <p class="gd-add"><button class="btn btn-ghost" data-gd-new>＋ Người thân ${cur ? '(' + cur.toLowerCase() + ')' : ''}</button></p>
    <p class="hint">Nối người với người trong hồ sơ (“… là bố của …”, “… là em trai của …”): app tự suy ra bên nội/ngoại và đời, kể cả người không có số điện thoại. Ghi tay “Thuộc bên”, “Thế hệ” khi cần.</p>`;
}
export function peopleView() {
  const toi = toiOf();
  let list = store.all('nguoi').filter((n) => n.quan_he !== 'Bản thân');
  const counts = {}; list.forEach((n) => { counts[n.quan_he || 'Khác'] = (counts[n.quan_he || 'Khác'] || 0) + 1; });
  if (filt !== 'all') list = list.filter((n) => (n.quan_he || 'Khác') === filt);
  const nhoms = nhomCo(); if (nhom && !nhoms.has(nhom)) nhom = '';
  let vi = null;
  if (q.trim()) { // tìm thì tìm hết, không theo nhóm hay kiểu xem đang chọn
    const kq = timNguoi(q, { nguoi: store.all('nguoi').filter((n) => n.quan_he !== 'Bản thân'), quan_he: store.all('quan_he'), ghi_nho: store.all('ghi_nho'), check_in: store.all('check_in'), dia_diem: store.all('dia_diem') });
    list = kq.map((x) => x.n); vi = new Map(kq.map((x) => [x.n.id, x.vi]));
  } else if (nhom) list = nhoms.get(nhom);
  const last = (n) => notesOf(n.id)[0];
  if (!vi) list.sort((a, b) => String(last(b)?.ngay || last(b)?.created_at || b.updated_at) .localeCompare(String(last(a)?.ngay || last(a)?.created_at || a.updated_at)));
  const xh = xhNgan();
  const card = (n) => { const g = last(n), tt = ttOf(n), xn = xh(n); return html`<button class="pp-card" data-person="${n.id}">
    <span class="pp-av av-${HUE[n.quan_he] || 'gray'}">${initials(n)}${tt ? html`<i class="kn-dot kn-${tt.muc}" title="${MUC_TEN[tt.muc]}"></i>` : ''}</span>
    <span class="pp-txt"><b>${goi(n)}</b>${tt && (tt.muc === 'do' || tt.muc === 'lau') ? html`<small class="kn-due">${tt.lan_cuoi ? tt.cach + ' ngày chưa liên lạc' : 'chưa ghi liên lạc'}</small>` : ''}${xn ? html`<small class="pp-xh">${xn}</small>` : ''}<small>${[n.quan_he && n.quan_he !== 'Khác' && !xn ? n.quan_he : '', n.chuc_vu, n.don_vi].filter(Boolean).join(' · ')}</small>
      ${vi?.get(n.id) ? html`<small class="pp-vi">${vi.get(n.id)}</small>` : n.dau_hieu ? html`<small class="pp-dh">${n.dau_hieu}</small>` : ''}
      ${(n.so_thich || []).length ? html`<span class="pp-tags">${n.so_thich.slice(0, 3).map((t) => html`<i>${t}</i>`)}</span>` : ''}
      ${g ? html`<em>${String(g.noi_dung).slice(0, 70)}</em>` : ''}</span></button>`; };
  // Thẻ + nút gọi nhanh (khi có số).
  const cardW = (n) => { const tel = String(n.dien_thoai || '').split(/[,;/]/)[0].replace(/[^\d+]/g, '');
    return tel ? html`<div class="pp-card-w">${card(n)}<a class="pp-call" href="tel:${tel}" aria-label="Gọi ${goi(n)}">📞</a></div>` : card(n); };
  // Dải "Cần hỏi thăm": ảnh đại diện cuộn ngang, chạm để mở hồ sơ.
  const can = mode === 'vong' && !q && !nhom ? canLienLac(list).slice(0, 12) : [];
  const strip = can.length ? html`<div class="pp-strip" aria-label="Cần hỏi thăm"><span class="pp-strip-t">Cần hỏi thăm</span>${can.map((x) => html`<button class="pp-mini" data-person="${x.n.id}"><span class="pp-av av-${HUE[x.n.quan_he] || 'gray'}">${initials(x.n)}<i class="kn-dot kn-${ttOf(x.n)?.muc || 'do'}"></i></span><small>${goi(x.n).split(' ').pop()}</small></button>`)}</div>` : '';
  return html`<header class="page-head"><h1>Người quen</h1><div class="filters" style="margin:0">
      ${canPickContacts() ? html`<button class="icon-btn" data-pick-contacts aria-label="Lấy từ danh bạ máy" title="Lấy từ danh bạ máy">${icon('phone')}</button>` : ''}
      <button class="btn btn-ghost" data-new="nguoi">＋ Người</button></div></header>
    <input class="nx-search" type="search" id="people-search" placeholder="Quên tên? Gõ điều anh nhớ…" aria-label="Tìm người từ một điều anh nhớ" value="${q}" autocomplete="off">
    ${q.trim() ? '' : html`<div class="chips pp-filt pp-nhom" aria-label="Nhóm hay gặp">${[...nhoms].map(([t, ds]) => html`<button type="button" class="chip ${t === nhom ? 'on' : ''}" data-nhom="${t}" aria-pressed="${t === nhom}">${t} ${ds.length}</button>`)}<button type="button" class="chip" data-nhom-moi>＋ Nhóm hay gặp</button></div>`}
    ${vi || nhom ? '' : html`<div class="seg pp-mode">${MODES.map(([k, l]) => html`<button class="${mode === k ? 'on' : ''}" data-pmode="${k}">${l}${k === 'can' && canLienLac(list).length ? html` <em class="kn-badge">${canLienLac(list).length}</em>` : ''}</button>`)}</div>`}
    ${strip}
    ${!toi ? html`<p class="hint kn-toi-hint">Thêm <button type="button" class="link" data-kn-toi>hồ sơ của anh</button> (năm sinh, giới tính) để xem hợp/xung tuổi với từng người.</p>` : ''}
    ${mode === 'qh' && !vi && !nhom ? html`<div class="chips pp-filt"><button class="chip ${filt === 'all' ? 'on' : ''}" data-pfilt="all">Tất cả ${Object.values(counts).reduce((a, b) => a + b, 0)}</button>${QUAN_HE.filter((k) => counts[k]).map((k) => html`<button class="chip ${filt === k ? 'on' : ''}" data-pfilt="${k}">${k} ${counts[k]}</button>`)}</div>` : ''}
    ${vi ? (list.length ? html`<div class="pp-grid">${list.slice(0, 60).map(cardW)}</div>${list.length > 60 ? html`<p class="hint">Còn ${list.length - 60} người khớp, gõ thêm để thu hẹp.</p>` : ''}` : html`<p class="empty big">Chưa thấy ai khớp. Thử một từ khác: tên người thân, nơi ở, chỗ từng gặp.</p>`)
      : nhom ? html`<p class="hint nhom-dau">Lướt qua tên, dấu hiệu và chuyện lần trước rồi hãy đi. <button type="button" class="link" data-nhom-sua>Thêm, bớt người</button></p><div class="pp-grid">${list.map(cardW)}</div>`
      : mode === 'gd' ? gdHtml(list) : !list.length ? html`<p class="empty big">${store.all('nguoi').length ? 'Không ai khớp.' : 'Chưa có ai. Bấm “＋ Người”, hoặc ở nút ＋ chọn “Ghi về người” mỗi khi biết thêm điều gì về ai đó.'}</p>`
      : mode === 'can' ? (() => { const c = canLienLac(list); return c.length ? html`<p class="hint">Xếp theo mức "nguội": quá nhịp càng lâu càng lên đầu. Mở hồ sơ để xem câu hỏi thăm gợi ý.</p><div class="pp-grid">${c.map((x) => cardW(x.n))}</div>` : html`<p class="empty big">Không ai quá hạn liên lạc. Tốt lắm!</p>`; })()
      : mode === 'vong' ? html`${VONG.map((v) => { const g = list.filter((n) => vongOf(n)?.k === v.k); return g.length ? html`<h4 class="ios-g">Vòng ${v.n} · ${v.ten} <small>${g.length} người · nhịp ~${v.nhip} ngày · ${v.kenh.toLowerCase()}</small></h4><div class="pp-grid">${g.map(cardW)}</div>` : ''; })}
        ${(() => { const g = list.filter((n) => !vongOf(n)); return g.length ? html`<h4 class="ios-g">Chưa xếp vòng <small>${g.length} người · mở hồ sơ để chọn vòng</small></h4><div class="pp-grid">${g.map(cardW)}</div>` : ''; })()}`
      : html`<div class="pp-grid">${list.map(cardW)}</div>`}
    <p class="hint center">Chỉ lưu điều anh tự ghi. <a href="#/danh-ba">Đơn vị trực thuộc</a></p>`;
}

/** Các nhóm hay gặp: Map(tên nhóm → người trong nhóm). */
function nhomCo() {
  const m = new Map();
  store.all('nguoi').filter((n) => n.quan_he !== 'Bản thân').forEach((n) => new Set(n.nhom_gap || []).forEach((t) => { if (!m.has(t)) m.set(t, []); m.get(t).push(n); }));
  return new Map([...m].sort((a, b) => a[0].localeCompare(b[0], 'vi')));
}
/** Tạo nhóm, đổi tên hoặc thêm bớt người trong nhóm. */
function suaNhom(ten, xong) {
  const cu = ten ? (nhomCo().get(ten) || []).map((n) => n.id) : [], box = document.createElement('div'), pp = peoplePicker(cu);
  box.innerHTML = html`<label class="ci-lab" for="nhom-ten">Tên nhóm</label><input id="nhom-ten" value="${ten}" placeholder="vd: Cà phê sáng, Phụ huynh lớp con" autocomplete="off">
    <label class="ci-lab">Những ai</label><div class="nhom-pp"></div>
    <p class="hint">Một người ở nhiều nhóm được. Bớt hết người thì nhóm tự mất, hồ sơ của họ vẫn còn.</p>
    <div class="form-actions"><span class="spacer"></span><button type="button" class="btn btn-primary" data-save>Lưu</button></div>`.__raw;
  box.querySelector('.nhom-pp').appendChild(pp.el);
  const sh = openSheet(box, { title: ten ? 'Sửa nhóm' : 'Nhóm hay gặp' });
  box.querySelector('[data-save]').onclick = async () => {
    const moi = box.querySelector('#nhom-ten').value.replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim(), ids = pp.get();
    if (!moi || (!ids.length && !cu.length)) { toast('Đặt tên nhóm và chọn ít nhất một người', { kind: 'error' }); return; }
    try {
      for (const id of new Set([...cu, ...ids])) {
        const co = store.get('nguoi', id)?.nhom_gap || [], bo = co.filter((t) => t !== ten && t !== moi), ra = ids.includes(id) ? [...bo, moi] : bo;
        if (JSON.stringify(ra) !== JSON.stringify(co)) await store.update('nguoi', id, { nhom_gap: ra });
      }
      nhom = ids.length ? moi : ''; sh.close(); xong();
    } catch (e) { errorToast(e); }
  };
}

export function bindPeople(root, rerender) {
  root.querySelectorAll('[data-nhom]').forEach((b) => b.addEventListener('click', () => { nhom = nhom === b.dataset.nhom ? '' : b.dataset.nhom; rerender(); }));
  root.querySelector('[data-nhom-moi]')?.addEventListener('click', () => suaNhom('', rerender));
  root.querySelector('[data-nhom-sua]')?.addEventListener('click', () => suaNhom(nhom, rerender));
  root.querySelectorAll('[data-pfilt]').forEach((b) => b.addEventListener('click', () => { filt = b.dataset.pfilt; rerender(); }));
  root.querySelectorAll('[data-pmode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.pmode; localStorage.setItem('bnth.pmode', mode); if (mode !== 'qh') filt = 'all'; rerender(); }));
  root.querySelectorAll('[data-gd-ben]').forEach((b) => b.addEventListener('click', () => { gdBen = b.dataset.gdBen; localStorage.setItem('bnth.gdBen', gdBen); rerender(); }));
  root.querySelector('[data-gd-new]')?.addEventListener('click', () => openRecord('nguoi', null, { quan_he: 'Gia đình', vong: '1 · Ruột thịt', ...(gdBen ? { ben: gdBen } : {}) }));
  const s = root.querySelector('#people-search');
  s?.addEventListener('input', () => { q = s.value; const pos = s.selectionStart; rerender(); const n = document.getElementById('people-search'); n?.focus(); n?.setSelectionRange(pos, pos); });
  root.querySelectorAll('[data-person]').forEach((b) => b.addEventListener('click', () => openPerson(b.dataset.person)));
  root.querySelector('[data-pick-contacts]')?.addEventListener('click', () => importContacts());
}

/** Chọn người từ danh bạ máy → tạo người quen (bỏ qua ai đã có cùng số / cùng tên). */
export async function importContacts() {
  try {
    const picked = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: true });
    let n = 0, dup = 0;
    for (const c of picked || []) {
      const ten = (c.name || [])[0]?.trim(); if (!ten) continue;
      const tel = ((c.tel || [])[0] || '').replace(/\s+/g, '');
      const ex = store.all('nguoi').find((x) => (tel && String(x.dien_thoai || '').replace(/\s+/g, '') === tel) || fold(x.ten) === fold(ten));
      if (ex) { dup++; if (tel && !ex.dien_thoai) await store.update('nguoi', ex.id, { dien_thoai: tel }); continue; }
      await store.create('nguoi', { ten, ...(tel ? { dien_thoai: tel } : {}), ...((c.email || [])[0] ? { email: c.email[0] } : {}) });
      n++;
    }
    toast(`Đã thêm ${n} người${dup ? `, ${dup} người đã có` : ''}. Mở từng người để ghi quan hệ, sở thích.`, { kind: 'ok' });
  } catch (e) { if (e?.name !== 'AbortError' && e?.name !== 'InvalidStateError') errorToast(e); }
}

/** Lấy số/email cho một người đã có từ danh bạ máy. */
async function fillFromContacts(id) {
  try {
    const [c] = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: false });
    if (!c) return;
    const data = {};
    if ((c.tel || [])[0]) data.dien_thoai = c.tel[0].replace(/\s+/g, '');
    if ((c.email || [])[0]) data.email = c.email[0];
    if (Object.keys(data).length) { await store.update('nguoi', id, data); toast('Đã lấy số từ danh bạ', { kind: 'ok' }); }
  } catch (e) { if (e?.name !== 'AbortError') errorToast(e); }
}

// ---------------- Hồ sơ một người ----------------
export function openPerson(id) {
  const n = store.get('nguoi', id); if (!n) return openRecord('nguoi', id);
  const box = document.createElement('div');
  box.className = 'pf';
  let ftOpen = false, hints = [], kn = null;
  const draw = () => {
    const p = store.get('nguoi', id) || n;
    const rels = relsOf(id).map((r) => r.nguoi_id === id
      ? { r, other: store.get('nguoi', r.voi_id), cau: html`là <b>${r.la}</b> của` }
      : { r, other: store.get('nguoi', r.nguoi_id), cau: html`<span class="pf-rev">là ${r.la} của ${goi(p)}</span>`, rev: true });
    const gn = notesOf(id);
    const met = store.all('check_in').filter((c) => (c.nguoi_ids || []).includes(id)).sort((a, b) => (String(a.luc) < String(b.luc) ? 1 : -1));
    const boss = isBoss(p), pt = phongThuy(p);
    ftOpen = box.querySelector('.ft-box')?.open || false;
    // Tên viết hoa trong ô Người thân ("con ông Nguyễn Văn Yên") mà chưa nối → gợi ý nối.
    const linkedNames = rels.map(({ other }) => fold(other?.ten || ''));
    hints = relHints(p.nguoi_than).filter((h) => !linkedNames.includes(fold(h.ten)));
    // Con, cháu: ô ghi mặc định là Kỉ niệm
    const allP = store.all('nguoi'), allR = store.all('quan_he'), hh = hoHang(allP, allR), toi = toiOf();
    const gd = xepGiaDinh(allP, allR, toi?.id, hh).get(id);
    if (kn === null) kn = !!gd && gd.doi !== null && gd.doi < 0;
    const laGi = gd ? laGiCua(allP, allR, id, { hh }).map((x) => ({ ten: x.ten, ai: x.ids.map((y) => { if (y === toi?.id) return 'anh'; const t = toi && hh.goi(toi.id, y); return goi(store.get('nguoi', y)) + (t?.ro && hh.duong(toi.id, y)?.length <= 2 ? ` (${t.ten})` : ''); }) })) : [];
    const knN = gn.filter((g) => g.loai === 'Kỉ niệm').length;
    box.innerHTML = html`
      <div class="pf-head"><span class="pp-av big av-${HUE[p.quan_he] || 'gray'}">${initials(p)}</span>
        <div><h3>${goi(p)}</h3>${p.ten_goi && p.ten_goi !== p.ten ? html`<small>${p.ten}</small>` : ''}
          <p>${[p.quan_he && p.quan_he !== 'Khác' ? p.quan_he : '', p.chuc_vu, p.don_vi, p.noi_o ? 'sống ở ' + p.noi_o : ''].filter(Boolean).join(' · ')}</p>${headExtra(p)}</div></div>
      ${p.dau_hieu || gn.length ? html`<div class="pf-truoc">${p.dau_hieu ? html`<p><span>Nhận ra nhờ</span> ${p.dau_hieu}</p>` : ''}${gn.length ? html`<p><span>Lần trước${gn[0].ngay ? ' (' + fmtDate(gn[0].ngay) + ')' : ''}</span> ${String(gn[0].noi_dung).slice(0, 160)}</p>` : ''}</div>` : ''}
      ${hxLine(p)}
      <div class="pf-acts">${p.dien_thoai ? html`<a class="btn btn-ghost" href="tel:${p.dien_thoai}" data-kn-log="${p.id}" data-kieu="Gọi">${icon('phone')} Gọi</a><a class="btn btn-ghost" href="sms:${p.dien_thoai}" data-kn-log="${p.id}" data-kieu="Nhắn">Nhắn</a>` : canPickContacts() ? html`<button type="button" class="btn btn-ghost" data-pf-contact>${icon('phone')} Lấy số từ danh bạ</button>` : ''}
        <button type="button" class="btn btn-ghost" data-pf-edit>${icon('pen')} Sửa</button>
        <button type="button" class="btn btn-ghost pf-delbtn" data-pf-remove aria-label="Xóa người này">Xóa</button></div>
      ${(p.so_thich || []).length || (p.tinh_cach || []).length ? html`<div class="pf-tags">${(p.so_thich || []).map((t) => html`<span class="tag tag-like">${t}</span>`)}${(p.tinh_cach || []).map((t) => html`<span class="tag">${t}</span>`)}</div>` : html`<p class="hint">Chưa ghi sở thích, tính cách: bấm Sửa.</p>`}
      ${personKetNoi(p)}
      ${boss ? bossSections(p) : ''}
      <h4 class="ios-g">Người thân & quan hệ</h4>
      ${gd && (gd.xung || laGi.length) ? html`<div class="pf-xh">${gd.xung ? html`<p><span>Anh gọi là</span> <b>${gd.xung}</b>${gd.ben ? html` · ${gd.ben.toLowerCase()}` : ''}${gd.doi !== null ? html` · ${doiTen(gd.doi).toLowerCase()}` : ''}</p>` : ''}${laGi.map((x) => html`<p><span>Là ${x.ten} của</span> ${x.ai.join(', ')}</p>`)}</div>` : ''}
      <ul class="ios-list">${rels.map(({ r, other, cau, rev }) => html`<li class="pf-rel"><button type="button" class="ios-row" data-pf-go="${other?.id || ''}"><span class="ios-t"><span class="pf-sent">${rev ? html`<b>${goi(other)}</b> ${cau}` : html`${goi(p)} ${cau} <b>${goi(other)}</b>`}</span></span><span class="ios-chev">›</span></button><button type="button" class="icon-btn sm" data-pf-unrel="${r.id}" aria-label="Bỏ liên kết">✕</button></li>`)}
        ${p.nguoi_than ? html`<li><div class="ios-row pf-free"><span class="ios-t">${p.nguoi_than}</span></div></li>` : ''}
        ${hints.map((h, i) => html`<li><button type="button" class="ios-row pf-hint" data-pf-hint="${i}"><span class="ios-ic">${icon('link')}</span><span class="ios-t">Nối: ${h.flip ? html`<b>${h.ten}</b> là ${h.la} của ${goi(p)}` : html`${goi(p)} là ${h.la} của <b>${h.ten}</b>`}<small>tìm trong Người quen và danh bạ Google</small></span><span class="ios-chev">›</span></button></li>`)}
        <li><button type="button" class="ios-row" data-pf-link><span class="ios-ic">${icon('link')}</span><span class="ios-t">Nối với người khác<small>vd: ${goi(p)} là bố của …</small></span></button></li></ul>
      <h4 class="ios-g">${kn ? '✨ Kỉ niệm' : 'Điều mới biết'}${knN ? html` <small>${knN} kỉ niệm</small>` : ''}</h4>
      <div class="pf-add ${kn ? 'pf-kn' : ''}"><div class="seg pf-kind"><button type="button" class="${kn ? '' : 'on'}" data-pf-kind="0">Điều mới biết</button><button type="button" class="${kn ? 'on' : ''}" data-pf-kind="1">✨ Kỉ niệm</button></div>
        ${kn ? html`<input class="pf-kn-t" placeholder="Tên kỉ niệm (vd: Lần đầu con tự đi xe đạp)"><label class="pf-kn-d">Ngày <input type="date" value="${today()}" max="${today()}"></label>` : ''}
        <textarea rows="${kn ? 5 : 2}" placeholder="${kn ? 'Kể lại: chuyện gì, ở đâu, con nói gì, anh thấy thế nào… Sau này đọc lại sẽ quý.' : 'Vừa biết thêm gì về ' + goi(p) + '?'}"></textarea><div class="pf-add-row"><label class="btn btn-ghost sm">${icon('camera')}<input type="file" accept="image/*" multiple hidden></label><span class="pf-files"></span><span class="spacer"></span><button type="button" class="btn btn-primary" data-pf-note>Lưu</button></div></div>
      ${gn.length ? html`<ol class="pf-tl">${gn.map((g) => html`<li class="${g.loai === 'Kỉ niệm' ? 'pf-kn-i' : ''}"><time>${g.loai === 'Kỉ niệm' ? '✨ ' + (g.ngay || '').slice(0, 10).split('-').reverse().join('/') : g.ngay ? fmtDate(g.ngay) : ''}</time>${g.tieu_de ? html`<b class="pf-kn-h">${g.tieu_de}</b>` : ''}<p>${g.noi_dung}</p>${ciPhotos(g)}${(g.nguoi_ids || []).length > 1 ? html`<small>cùng ${(g.nguoi_ids || []).filter((x) => x !== id).map((x) => goi(store.get('nguoi', x))).join(', ')}</small>` : ''}<button type="button" class="link pf-del" data-pf-del="${g.id}">xóa</button></li>`)}</ol>` : ''}
      ${met.length ? html`<h4 class="ios-g">Từng gặp ở</h4><ul class="ios-list">${met.slice(0, 10).map((c) => { const d = store.get('dia_diem', c.dia_diem_id); return html`<li><button type="button" class="ios-row" data-pf-open="dia_diem/${c.dia_diem_id}"><span class="ios-ic">${icon('place')}</span><span class="ios-t">${d ? d.ten : '?'}<small>${String(c.luc || '').slice(0, 10)}${c.ghi_chu ? ' · ' + c.ghi_chu : ''}</small></span></button></li>`; })}</ul>` : ''}
      ${pt || boss ? html`<details class="ft-box" ${ftOpen ? 'open' : ''}><summary><b>Phong thủy & thần số học</b>${pt ? html`<small>mệnh ${pt.menh.ten}</small>` : ''}</summary>${pt ? ptColors(pt) : ''}${ptDetail(p)}</details>` : ''}
      ${p.gap_lan_dau ? html`<p class="hint">Quen nhau: ${p.gap_lan_dau}</p>` : ''}
      ${p.ghi_chu ? html`<p class="pf-note">${p.ghi_chu}</p>` : ''}`.__raw;
    wire();
  };
  const files = [];
  const wire = () => {
    box.querySelector('[data-pf-edit]').onclick = () => { closeSheet(); setTimeout(() => openRecord('nguoi', id), 200); };
    const pc = box.querySelector('[data-pf-contact]'); if (pc) pc.onclick = () => fillFromContacts(id).then(draw);
    box.querySelectorAll('[data-pf-go]').forEach((b) => (b.onclick = () => { if (b.dataset.pfGo) openPerson(b.dataset.pfGo); }));
    box.querySelectorAll('[data-pf-open]').forEach((b) => (b.onclick = () => document.dispatchEvent(new CustomEvent('bnth-open', { detail: b.dataset.pfOpen }))));
    box.querySelectorAll('[data-pf-unrel]').forEach((b) => (b.onclick = async () => { await store.archive('quan_he', b.dataset.pfUnrel).catch(errorToast); draw(); }));
    box.querySelectorAll('[data-pf-del]').forEach((b) => (b.onclick = async () => { const gid = b.dataset.pfDel; await store.archive('ghi_nho', gid).catch(errorToast); toast('Đã xóa (lưu trữ)', { actionLabel: 'Hoàn tác', onAction: () => store.restore('ghi_nho', gid).then(draw) }); draw(); }));
    box.querySelector('[data-pf-link]').onclick = () => linkSheet(id, draw);
    box.querySelector('[data-pf-remove]').onclick = () => removePerson(id);
    box.querySelectorAll('[data-pf-hint]').forEach((b) => (b.onclick = () => { const h = hints[+b.dataset.pfHint]; if (h) linkSheet(id, draw, h); }));
    bindBoss(box, store.get('nguoi', id) || n, draw);
    const fi = box.querySelector('.pf-add input[type=file]');
    fi.onchange = () => { files.push(...fi.files); box.querySelector('.pf-files').textContent = files.length + ' ảnh'; };
    box.querySelectorAll('[data-pf-kind]').forEach((b) => (b.onclick = () => { kn = b.dataset.pfKind === '1'; draw(); }));
    box.querySelector('[data-pf-note]').onclick = async () => {
      const t = box.querySelector('.pf-add textarea').value.trim(); if (!t) return;
      const extra = kn ? { loai: 'Kỉ niệm', tieu_de: box.querySelector('.pf-kn-t')?.value.trim() || '', ngay: box.querySelector('.pf-kn-d input')?.value || today() } : {};
      try {
        const g = await store.createRec('ghi_nho', { nguoi_ids: [id], ngay: today(), noi_dung: t, ...extra });
        if (files.length && g) await addPhotos(g.id, files.splice(0), 'ghi_nho');
        draw();
      } catch (e) { errorToast(e); }
    };
  };
  draw();
  openSheet(box, { title: goi(n) });
  const unsub = store.subscribe(() => { if (!box.isConnected) return unsub(); if (!box.contains(document.activeElement)) draw(); });
  const re = () => { if (!box.isConnected) return document.removeEventListener('bnth-rerender', re); draw(); };
  document.addEventListener('bnth-rerender', re);
}

/** Xóa người lưu nhầm: đưa vào lưu trữ cùng các liên kết quan hệ, quá trình công tác; ghi chú chỉ về riêng người này. Hoàn tác được. */
async function removePerson(id) {
  const p = store.get('nguoi', id); if (!p) return;
  const rels = relsOf(id), qt = store.all('qua_trinh').filter((q) => q.nguoi_id === id);
  const notes = notesOf(id).filter((g) => (g.nguoi_ids || []).length <= 1);
  const extra = [rels.length ? rels.length + ' liên kết quan hệ' : '', qt.length ? qt.length + ' chặng công tác' : '', notes.length ? notes.length + ' ghi chú riêng' : ''].filter(Boolean).join(', ');
  if (!confirm(`Xóa “${p.ten}” khỏi Người quen?${extra ? ' Kèm ' + extra + '.' : ''} Vẫn hoàn tác được ngay sau đó.`)) return;
  const items = [['nguoi', id], ...rels.map((r) => ['quan_he', r.id]), ...qt.map((q) => ['qua_trinh', q.id]), ...notes.map((g) => ['ghi_nho', g.id])];
  try {
    for (const [t, x] of items) await store.archive(t, x);
    closeSheet();
    toast('Đã xóa ' + p.ten, { actionLabel: 'Hoàn tác', onAction: async () => { for (const [t, x] of items) await store.restore(t, x); toast('Đã khôi phục ' + p.ten, { kind: 'ok' }); } });
  } catch (e) { errorToast(e); }
}

/** Nối hai người: "<A> là <…> của <B>" (chọn chiều bằng nút đảo). */
function linkSheet(id, done, preset = {}) {
  const box = document.createElement('div');
  const p = store.get('nguoi', id);
  let flip = !!preset.flip;
  const pp = peoplePicker([], { google: ggPick(() => box.querySelector('.lk-la')?.value) });
  box.innerHTML = html`<p class="hint">Chọn người kia (gõ tên; chưa có thì tạo nhanh), rồi điền quan hệ.</p>
    <div class="lk-pick"></div>
    <div class="lk-sent"><span class="lk-a"></span> là <input class="lk-la" list="lk-sug" placeholder="bố, anh trai, vợ, chị dâu, bác…"> của <span class="lk-b"></span></div>
    <datalist id="lk-sug">${[...TU_GOI_Y, 'bạn', 'sếp', 'đồng nghiệp', 'bạn học', 'hàng xóm', 'người yêu', 'thông gia'].map((x) => html`<option value="${x}">`)}</datalist>
    <div class="form-actions"><button type="button" class="btn btn-ghost" data-flip>⇄ Đảo chiều</button><span class="spacer"></span><button type="button" class="btn btn-primary" data-save>Nối</button></div>`.__raw;
  box.querySelector('.lk-pick').appendChild(pp.el);
  const other = () => store.get('nguoi', pp.get()[0] || '');
  const sent = () => { const o = other(); box.querySelector('.lk-a').textContent = flip ? goi(o) || '…' : goi(p); box.querySelector('.lk-b').textContent = flip ? goi(p) : goi(o) || '…'; };
  pp.el.addEventListener('pp-change', sent);
  box.querySelector('[data-flip]').onclick = () => { flip = !flip; sent(); };
  if (preset.la) box.querySelector('.lk-la').value = preset.la;
  if (preset.ten) { const inp = pp.el.querySelector('input'); inp.value = preset.ten; inp.dispatchEvent(new Event('input')); }
  sent();
  const sh = openSheet(box, { title: 'Nối với người khác' });
  box.querySelector('[data-save]').onclick = async () => {
    const o = other(), la = box.querySelector('.lk-la').value.trim();
    if (!o || !la) { toast('Chọn người và điền quan hệ', { kind: 'error' }); return; }
    try {
      await store.create('quan_he', flip ? { nguoi_id: o.id, la, voi_id: id } : { nguoi_id: id, la, voi_id: o.id });
      sh.close(); setTimeout(() => openPerson(id), 220);
    } catch (e) { errorToast(e); }
  };
}

// ---------------- Ghi về người (từ nút ＋) ----------------
export function openPersonNote(prefillText = '', personId = '') {
  const box = document.createElement('div');
  const pp = peoplePicker(personId ? [personId] : []);
  box.innerHTML = html`<label class="ci-lab">Về ai</label><div class="pn-pp"></div>
    <textarea class="pn-t" rows="3" placeholder="vd: thích uống cà phê sáng ở quán Cộng; vợ làm ở Phù Ninh">${prefillText}</textarea>
    <div class="pf-add-row"><label class="btn btn-ghost sm">${icon('camera')} Ảnh<input type="file" accept="image/*" multiple hidden></label><span class="pn-files"></span></div>
    <p class="hint">Sở thích, tính cách cố định thì nên thêm thẳng vào hồ sơ (nút Sửa); điều mới biết thì ghi ở đây, có ngày.</p>
    <div class="form-actions"><span class="spacer"></span><button type="button" class="btn btn-primary" data-save>Lưu</button></div>`.__raw;
  box.querySelector('.pn-pp').appendChild(pp.el);
  const files = [];
  const fi = box.querySelector('input[type=file]');
  fi.onchange = () => { files.push(...fi.files); box.querySelector('.pn-files').textContent = files.length + ' ảnh'; };
  const sh = openSheet(box, { title: 'Ghi về người' });
  box.querySelector('[data-save]').onclick = async () => {
    const ids = pp.get(), t = box.querySelector('.pn-t').value.trim();
    if (!ids.length || !t) { toast('Chọn người và ghi nội dung', { kind: 'error' }); return; }
    try {
      const g = await store.createRec('ghi_nho', { nguoi_ids: ids, ngay: today(), noi_dung: t });
      if (files.length && g) await addPhotos(g.id, files, 'ghi_nho');
      sh.close();
      toast('Đã ghi về ' + ids.map((x) => goi(store.get('nguoi', x))).join(', '), { kind: 'ok', actionLabel: 'Mở hồ sơ', onAction: () => openPerson(ids[0]) });
    } catch (e) { errorToast(e); }
  };
  setTimeout(() => (personId ? box.querySelector('.pn-t') : pp.el.querySelector('input'))?.focus(), 250);
}

/** Câu gõ tự do bắt đầu bằng tên một người quen ("sếp Đại thích cf sáng") → người đó. */
export function personInText(text) {
  const f = fold(text).trim();
  if (f.length < 4) return null;
  let best = null;
  store.all('nguoi').forEach((n) => [n.ten_goi, n.ten].filter(Boolean).forEach((nm) => {
    const k = fold(nm); if (k.length >= 3 && f.startsWith(k + ' ') && (!best || k.length > best.k.length)) best = { n, k };
  }));
  return best?.n || null;
}
export { raw };
