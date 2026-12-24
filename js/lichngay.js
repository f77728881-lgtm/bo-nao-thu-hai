// Lịch ngày: các cuộc họp trong ngày (chỉ xem) cùng những việc anh xếp vào giờ (trường lam_luc, không đổi hạn).
// Kéo việc từ "Chưa xếp" vào khung giờ; chạm vào việc để chọn giờ mà không cần kéo.
import * as store from './store.js';
import { html, raw, today, addDays, dayOf, timeOf, fmtDate, weekdayName, whenLabel, vnNow, pad } from './util.js';
import { openSheet, toast, errorToast, quadrant } from './ui.js';
import { iconHtml } from './icons.js';
import { estMin, busyBlocks, freeSlots } from './desk.js';
import { gioPhut } from './taptrung.js';
import { tienDo } from './viecon.js';
import { todayPriorities } from './review.js';

const NAC = 15, LAM = [[450, 690], [810, 1020]], DU = 450; // bước 15 phút; giờ làm 7:30–11:30, 13:30–17:00
const DAI = [15, 30, 45, 60, 90, 120];
const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const phutCua = (s) => { const t = timeOf(s); return t ? +t.slice(0, 2) * 60 + +t.slice(3, 5) : null; };
const mo = (v) => v.trang_thai !== 'Xong';
let ngay = '';
export const ngayDangXem = () => ngay || today();
export const datNgay = (d) => { ngay = d === today() ? '' : d; };

/** Giờ của việc trong ngày d: giờ đã xếp; chưa xếp mà hạn có giờ thì lấy giờ của hạn. null = không nằm trên lịch ngày đó. */
export function gioCua(v, d) {
  if (phutCua(v.lam_luc) !== null && !(mo(v) && dayOf(v.lam_luc) < today())) return dayOf(v.lam_luc) === d ? { luc: phutCua(v.lam_luc), xep: true } : null;
  return phutCua(v.han) !== null && dayOf(v.han) === d ? { luc: phutCua(v.han), xep: false } : null;
}
/** Xếp các khối chồng giờ thành cột cạnh nhau: thêm cot (thứ tự) và soCot cho từng khối { a, b }. */
export function xepCot(ks) {
  const ds = ks.slice().sort((x, y) => x.a - y.a || y.b - x.b);
  let nhom = [], het = -1;
  const chot = () => { const n = Math.max(0, ...nhom.map((k) => k.cot + 1)); nhom.forEach((k) => { k.soCot = n; }); nhom = []; };
  ds.forEach((k) => {
    if (k.a >= het) { chot(); het = -1; }
    let c = 0; while (nhom.some((x) => x.cot === c && x.b > k.a)) c++;
    k.cot = c; nhom.push(k); het = Math.max(het, k.b);
  });
  chot();
  return ds;
}
/** Tự xếp: đặt lần lượt vào khoảng trống đầu tiên đủ dài, theo bước 15 phút. Trả [{ v, luc|null }]. */
export function tuXep(viec, trong) {
  const cho = trong.map(([a, b]) => [Math.ceil(a / NAC) * NAC, b]);
  return viec.map((v) => { const p = estMin(v), s = cho.find(([a, b]) => b - a >= p); if (!s) return { v, luc: null }; const luc = s[0]; s[0] = Math.ceil((luc + p) / NAC) * NAC; return { v, luc }; });
}
/** Số phút của các khối [a, b] nằm trong giờ làm. */
export const trongGio = (ks) => ks.reduce((t, [a, b]) => t + LAM.reduce((x, [m, n]) => x + Math.max(0, Math.min(b, n) - Math.max(a, m)), 0), 0);

function duLieu(d, ev) {
  const viec = store.all('viec'), dat = [], chua = [], khac = [];
  const uu = new Set(d === today() ? todayPriorities().map((v) => v.id) : []);
  viec.forEach((v) => {
    const g = gioCua(v, d);
    if (g) { dat.push({ v, a: g.luc, b: g.luc + estMin(v), xep: g.xep }); return; }
    if (!mo(v) || (phutCua(v.lam_luc) !== null && dayOf(v.lam_luc) >= today())) return; // đã xếp ở ngày khác
    ((v.han && dayOf(v.han) <= d) || uu.has(v.id) || v.trang_thai === 'Đang làm' || (v.gap && v.quan_trong) ? chua : khac).push(v);
  });
  const thu = (v) => (uu.has(v.id) ? '0' : '1') + (v.han || '9999');
  const sap = (x, y) => (thu(x) < thu(y) ? -1 : 1);
  const hop = busyBlocks(ev, d);
  const viecKhoi = dat.map((k) => ({ bat_dau: `${d}T${hm(k.a)}`, ket_thuc: `${d}T${hm(Math.min(k.b, 1439))}` }));
  const tu = d === today() ? vnNow().h * 60 + vnNow().mi : d < today() ? 1440 : 0;
  return { dat, chua: chua.sort(sap), khac: khac.sort(sap), hop, trong: freeSlots(busyBlocks([...ev, ...viecKhoi], d), tu) };
}

let evCuoi = [];
export function lichNgayView(ev) {
  const d = ngayDangXem(), t = today(); evCuoi = ev;
  const { dat, chua, khac, hop } = duLieu(d, ev);
  const caNgay = ev.filter((e) => e.ca_ngay || phutCua(e.bat_dau) === null || dayOf(e.bat_dau) !== dayOf(e.ket_thuc || e.bat_dau));
  const khoi = xepCot([
    ...ev.filter((e) => !caNgay.includes(e)).map((e) => { const a = phutCua(e.bat_dau), b = phutCua(e.ket_thuc); return { e, a, b: b !== null && b > a ? b : a + 60 }; }),
    ...dat.map((k) => ({ ...k }))]);
  const dau = Math.min(6 * 60, ...khoi.map((k) => Math.floor(k.a / 60) * 60)), cuoi = Math.min(1440, Math.max(21 * 60, ...khoi.map((k) => Math.ceil(k.b / 60) * 60)));
  const mHop = trongGio(hop), mViec = dat.reduce((x, k) => x + k.b - k.a, 0), con = DU - mHop - mViec;
  const now = d === t ? vnNow().h * 60 + vnNow().mi : -1;
  const the = (v) => html`<button type="button" class="ln-the ${quadrant(v)}" data-ln-viec="${v.id}"><b>${v.ten}</b><small>${gioPhut(estMin(v))}${v.thoi_luong_phut ? '' : ' (ước tính)'}${v.han ? ' · hạn ' + whenLabel(v.han) : ''}</small></button>`;
  const vi = (k) => `top:${k.a - dau}px;height:${Math.max(Math.min(k.b, cuoi) - k.a, 22)}px;left:${(100 * k.cot / k.soCot).toFixed(2)}%;width:${(100 / k.soCot).toFixed(2)}%`;
  const cao = (k) => (k.b - k.a < 40 ? 'thap' : '');
  return html`<header class="page-head"><h1>Lịch ngày</h1>
      <div class="cal-nav"><button class="icon-btn" data-ln-ngay="-1" aria-label="Ngày trước">‹</button><b>${d === t ? 'Hôm nay' : weekdayName(d, true)}, ${fmtDate(d)}</b><button class="icon-btn" data-ln-ngay="1" aria-label="Ngày sau">›</button>${d !== t ? html`<button class="btn btn-ghost" data-ln-ngay="0">Hôm nay</button>` : ''}</div></header>
    <div class="ln-tong"><p>Họp ${gioPhut(mHop)} · Việc ${gioPhut(mViec)} · ${con >= 0 ? html`còn ${gioPhut(con)}` : html`<b class="qua">quá ${gioPhut(-con)}</b>`} <small>trên ${gioPhut(DU)} làm việc</small></p>
      <div class="ln-vach" aria-hidden="true"><i class="hop" style="width:${Math.min(100, 100 * mHop / DU)}%"></i><i class="viec ${con < 0 ? 'qua' : ''}" style="width:${Math.min(100 - Math.min(100, 100 * mHop / DU), 100 * mViec / DU)}%"></i></div></div>
    <div class="ln"><section class="ln-khay" data-ln-khay><h2>Chưa xếp <small>${chua.length || ''}</small>${chua.length && d >= t ? html`<button type="button" class="link" data-ln-tu>Tự xếp vào chỗ trống</button>` : ''}</h2>
        ${chua.length ? html`<div class="ln-ds">${chua.map(the)}</div>` : html`<p class="hint">Không còn việc nào cần xếp cho ngày này.</p>`}
        ${khac.length ? html`<details><summary>Việc khác (${khac.length})</summary><div class="ln-ds">${khac.map(the)}</div></details>` : ''}
        <p class="hint ln-meo">Kéo việc vào khung giờ (điện thoại: chạm giữ rồi kéo), hoặc chạm để chọn giờ. Hạn của việc không đổi.</p></section>
      <section class="ln-lich">${caNgay.length ? html`<p class="ln-ca">${caNgay.map((e) => html`<span>${e.ten}</span>`)}</p>` : ''}
        <div class="ln-luoi" data-ln-luoi data-dau="${dau}" data-cuoi="${cuoi}" style="height:${cuoi - dau}px">
          ${LAM.map(([a, b]) => html`<i class="ln-ca-lam" style="top:${a - dau}px;height:${b - a}px"></i>`)}
          ${Array.from({ length: (cuoi - dau) / 60 }, (_, i) => html`<div class="ln-gio" style="top:${i * 60}px"><span>${(dau / 60) + i}:00</span></div>`)}
          <div class="ln-cot">${khoi.map((k) => (k.e
            ? html`<div class="ln-k ln-hop ${cao(k)}" style="${vi(k)}" ${k.e.id && store.get('su_kien', k.e.id) ? raw(`data-open="su_kien/${k.e.id}"`) : ''}><b>${k.e.ten}</b><small>${hm(k.a)}–${hm(k.b)}</small></div>`
            : html`<div class="ln-k ln-viec ${quadrant(k.v)} ${cao(k)} ${mo(k.v) ? '' : 'xong'}" style="${vi(k)}" data-ln-viec="${k.v.id}" role="button" tabindex="0"><b>${mo(k.v) ? '' : '✓ '}${k.v.ten}</b><small>${hm(k.a)}–${hm(k.b)}${k.xep ? '' : ' · theo hạn'}${tienDo(k.v).tong ? ` · ${tienDo(k.v).xong}/${tienDo(k.v).tong} bước` : ''}</small>${mo(k.v) ? html`<i class="ln-keo" data-ln-dai title="Kéo để đổi thời lượng"></i>` : ''}</div>`))}</div>
          ${now >= dau && now <= cuoi ? html`<i class="ln-nay" style="top:${now - dau}px"></i>` : ''}
        </div></section></div>`;
}

const luuLoi = (p) => p.catch(errorToast);
/** Đặt giờ (luc = phút trong ngày, null = gỡ), có hoàn tác. */
function dat(id, d, luc, them = {}) {
  const v = store.get('viec', id); if (!v) return;
  const cu = { lam_luc: v.lam_luc || '', thoi_luong_phut: v.thoi_luong_phut ?? null };
  const moi = { lam_luc: luc === null ? '' : `${d}T${hm(luc)}`, ...them };
  if (moi.lam_luc === cu.lam_luc && !Object.keys(them).length) return;
  luuLoi(store.update('viec', id, moi));
  toast(luc === null ? 'Đã gỡ khỏi lịch' : `Xếp làm lúc ${hm(luc)}${d === today() ? '' : ', ' + fmtDate(d)}`, { actionLabel: 'Hoàn tác', onAction: () => luuLoi(store.update('viec', id, cu)) });
}

/** Chọn giờ không cần kéo: thời lượng, các chỗ trống gợi ý, hoặc gõ giờ. */
export function moXep(id, { d = ngayDangXem(), ev = null, moChiTiet } = {}) {
  const v = store.get('viec', id); if (!v) return;
  let ds = ev || evCuoi, dai = estMin(v), doiDai = false;
  if (d < today()) d = today();
  const g = gioCua(v, d), box = document.createElement('div'); box.className = 'ln-xep';
  const ve = () => {
    const khacViec = store.all('viec').filter((x) => x.id !== id).map((x) => ({ x, g: gioCua(x, d) })).filter((x) => x.g)
      .map(({ x, g: q }) => ({ bat_dau: `${d}T${hm(q.luc)}`, ket_thuc: `${d}T${hm(Math.min(q.luc + estMin(x), 1439))}` }));
    const tu = d === today() ? vnNow().h * 60 + vnNow().mi : 0;
    const goi = [];
    freeSlots(busyBlocks([...ds, ...khacViec], d), tu).forEach(([a, b]) => { for (let s = Math.ceil(a / NAC) * NAC; s + dai <= b && goi.length < 8; s += Math.max(dai, 60)) goi.push(s); });
    const gio = box.querySelector('input')?.value || (g ? hm(g.luc) : '');
    box.innerHTML = html`<p class="tg-ten">${v.ten}</p>${v.han ? html`<p class="hint">Hạn ${whenLabel(v.han)}, giữ nguyên khi xếp giờ làm.</p>` : ''}
      <h4 class="ios-g">Làm trong</h4><div class="date-chips">${[...new Set([...DAI, dai])].sort((a, b) => a - b).map((m) => html`<button type="button" class="dq ${m === dai ? 'on' : ''}" data-x="dai|${m}" aria-pressed="${m === dai}">${gioPhut(m)}</button>`)}</div>
      <h4 class="ios-g">Chỗ trống ${d === today() ? 'hôm nay' : fmtDate(d)}</h4>${goi.length ? html`<div class="date-chips">${goi.map((s) => html`<button type="button" class="dq" data-x="luc|${s}">${hm(s)}</button>`)}</div>` : html`<p class="hint">Không còn khoảng trống đủ dài trong giờ làm. Anh vẫn đặt được giờ khác ở dưới.</p>`}
      <div class="ln-gio-khac"><label for="ln-gio">Giờ khác</label><input id="ln-gio" type="time" step="900" value="${gio}"><button type="button" class="btn btn-primary" data-x="dat">Xếp</button></div>
      <div class="tg-nut">${mo(v) ? html`<button type="button" class="btn btn-ghost" data-tg-mo="${id}">Tập trung</button>` : ''}<button type="button" class="btn btn-ghost" data-x="mo">Mở chi tiết</button>${g?.xep ? html`<button type="button" class="btn btn-ghost" data-x="go">Gỡ khỏi lịch</button>` : ''}</div>`.__raw;
  };
  ve();
  const sh = openSheet(box, { title: 'Xếp giờ làm', onClose: () => { if (doiDai && store.get('viec', id)) luuLoi(store.update('viec', id, { thoi_luong_phut: dai })); } });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const [k, so] = b.dataset.x.split('|');
    if (k === 'dai') { dai = +so; doiDai = dai !== Number(v.thoi_luong_phut); ve(); return; }
    if (k === 'mo') { sh.close(); setTimeout(() => (moChiTiet ? moChiTiet(id) : document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'viec/' + id }))), 60); return; }
    const luc = k === 'luc' ? +so : k === 'dat' ? phutCua('0000-00-00T' + box.querySelector('input').value) : null;
    if (k === 'dat' && luc === null) { box.querySelector('input').focus(); return; }
    const them = doiDai ? { thoi_luong_phut: dai } : {}; doiDai = false;
    sh.close(); dat(id, d, luc, them);
  });
}

function xepHet() {
  const d = ngayDangXem(), { chua, trong } = duLieu(d, evCuoi), kq = tuXep(chua, trong).filter((x) => x.luc !== null);
  if (!kq.length) { toast('Không còn khoảng trống đủ dài trong giờ làm.'); return; }
  const cu = kq.map(({ v }) => [v.id, v.lam_luc || '']);
  kq.forEach(({ v, luc }) => luuLoi(store.update('viec', v.id, { lam_luc: `${d}T${hm(luc)}` })));
  const du = chua.length - kq.length;
  toast(`Đã xếp ${kq.length} việc${du ? `, ${du} việc chưa có chỗ` : ''}`, { kind: 'ok', ms: 7000, actionLabel: 'Hoàn tác', onAction: () => cu.forEach(([id, l]) => luuLoi(store.update('viec', id, { lam_luc: l }))) });
}

export function bindLichNgay(root, veLai, moi) {
  root.querySelectorAll('[data-ln-ngay]').forEach((b) => (b.onclick = () => { const n = +b.dataset.lnNgay; datNgay(n ? addDays(ngayDangXem(), n) : today()); veLai(); }));
  root.querySelector('[data-ln-tu]')?.addEventListener('click', xepHet);
  root.querySelectorAll('[data-ln-viec]').forEach((b) => {
    b.addEventListener('click', () => moXep(b.dataset.lnViec));
    if (b.matches('div')) b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moXep(b.dataset.lnViec); } });
  });
  if (moi && ngayDangXem() === today() && innerWidth >= 900) { const n = root.querySelector('.ln-nay'); if (n) window.scrollTo(0, Math.max(0, n.getBoundingClientRect().top + scrollY - innerHeight / 2)); }
}

// ---------------- Kéo thả ----------------
let k = null, vuaKeo = false;
const luoi = () => document.querySelector('[data-ln-luoi]');
function batDauKeo() {
  const r = k.el.getBoundingClientRect(), v = store.get('viec', k.id); if (!v) { k = null; return; }
  k.on = true; k.dai = estMin(v); k.dy = k.el.matches('.ln-k') ? k.y - r.top : 12;
  k.el.classList.add('drag-src'); document.body.classList.add('dragging'); window.__bnthDrag = true;
  if (!k.doiDai) {
    const g = document.createElement('div'); g.className = 'drag-ghost ln-ma'; g.textContent = v.ten; document.body.appendChild(g); k.ma = g;
  }
  k.bong = document.createElement('div'); k.bong.className = 'ln-bong'; k.bong.hidden = true;
  navigator.vibrate?.(10);
  const cuon = () => { if (!k?.on) return; const h = innerHeight, n = k.y < 110 ? -8 : k.y > h - 120 ? 8 : 0; if (n && !k.doiDai) { window.scrollBy(0, n); doi(); } k.raf = requestAnimationFrame(cuon); };
  k.raf = requestAnimationFrame(cuon);
  doi();
}
function doi() {
  const L = luoi(); if (!L) return;
  const r = L.getBoundingClientRect(), dau = +L.dataset.dau, cuoi = +L.dataset.cuoi;
  if (k.ma) k.ma.style.transform = `translate(${k.x + 10}px, ${k.y - 16}px)`;
  if (k.bong.parentNode !== L) L.appendChild(k.bong);
  if (k.doiDai) {
    const a = gioCua(store.get('viec', k.id), ngayDangXem())?.luc ?? dau;
    k.dai = Math.max(NAC, Math.min(cuoi - a, Math.round((k.y - r.top + dau - a) / NAC) * NAC)); k.luc = a; k.dich = 'dai';
  } else {
    const kh = document.querySelector('[data-ln-khay]'), q = kh?.getBoundingClientRect();
    const trongKhay = q && k.x >= q.left && k.x <= q.right && k.y >= q.top && k.y <= q.bottom;
    const trongLuoi = !trongKhay && k.x >= r.left && k.x <= r.right && k.y >= r.top - 10 && k.y <= r.bottom + 10;
    kh?.classList.toggle('drop-on', !!trongKhay && !!k.el.matches('.ln-k'));
    k.dich = trongLuoi ? 'luoi' : trongKhay ? 'khay' : '';
    k.luc = Math.max(dau, Math.min(cuoi - k.dai, Math.round((k.y - k.dy - r.top + dau) / NAC) * NAC));
  }
  k.bong.hidden = !(k.dich === 'luoi' || k.dich === 'dai');
  k.bong.style.top = k.luc - dau + 'px'; k.bong.style.height = k.dai + 'px'; k.bong.textContent = `${hm(k.luc)}–${hm(k.luc + k.dai)}`;
}
function ketThuc(huy) {
  const x = k; k = null; clearTimeout(x.hen); if (!x.on) return;
  cancelAnimationFrame(x.raf); x.ma?.remove(); x.bong.remove(); x.el.classList.remove('drag-src'); document.body.classList.remove('dragging');
  document.querySelector('[data-ln-khay]')?.classList.remove('drop-on');
  vuaKeo = true; setTimeout(() => { vuaKeo = false; window.__bnthDrag = false; }, 60);
  if (huy) return;
  const d = ngayDangXem(), v = store.get('viec', x.id);
  if (x.dich === 'luoi') dat(x.id, d, x.luc);
  else if (x.dich === 'khay' && v?.lam_luc) dat(x.id, d, null);
  else if (x.dich === 'dai' && v && x.dai !== estMin(v)) {
    const cu = v.thoi_luong_phut ?? null; luuLoi(store.update('viec', x.id, { thoi_luong_phut: x.dai }));
    toast('Thời lượng ' + gioPhut(x.dai), { actionLabel: 'Hoàn tác', onAction: () => luuLoi(store.update('viec', x.id, { thoi_luong_phut: cu })) });
  }
}
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('[data-ln-viec]'); if (!el || e.button !== 0 || k) return;
  const doiDai = !!e.target.closest('[data-ln-dai]'), cham = e.pointerType !== 'mouse';
  if (el.classList.contains('xong')) return;
  k = { el, id: el.dataset.lnViec, x: e.clientX, y: e.clientY, pid: e.pointerId, doiDai, cham };
  if (cham && !doiDai) k.hen = setTimeout(() => { if (k && !k.on) batDauKeo(); }, 350);
});
document.addEventListener('pointermove', (e) => {
  if (!k || e.pointerId !== k.pid) return;
  const xa = Math.hypot(e.clientX - k.x, e.clientY - k.y) > 6;
  if (!k.on) {
    if (!xa) return;
    if (k.cham && !k.doiDai) { clearTimeout(k.hen); k = null; return; } // cuộn bình thường
    batDauKeo(); if (!k) return;
  }
  k.x = e.clientX; k.y = e.clientY; e.preventDefault(); doi();
}, { passive: false });
document.addEventListener('touchmove', (e) => { if (k?.on) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (k && k.cham) e.preventDefault(); });
document.addEventListener('pointerup', (e) => { if (k && e.pointerId === k.pid) ketThuc(false); });
document.addEventListener('pointercancel', (e) => { if (k && e.pointerId === k.pid) ketThuc(true); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && k?.on) ketThuc(true); });
document.addEventListener('click', (e) => { if (vuaKeo && e.target.closest?.('[data-ln-viec], [data-ln-luoi]')) { e.preventDefault(); e.stopPropagation(); } }, true);
