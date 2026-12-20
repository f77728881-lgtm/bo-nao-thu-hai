// Địa điểm (thanh dưới): ô theo loại + Gần tôi + Bản đồ + Muốn đến; "Vừa check-in", "Hay đến"; chuyến đi thu gọn ở cuối.
// Check-in: lấy vị trí → chọn nơi đã lưu gần nhất (hoặc tạo nơi mới tại chỗ) → ghi chú, đi cùng ai, ảnh.
import * as store from './store.js';
import { html, raw, fold, today, fmtDate } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';
import { icon } from './icons.js';
import { call } from './api.js';
import { addPhotos, thumbUrl, fullUrl, pendingFor, openPhoto, uploadNow } from './photos.js';

export const LOAI = [
  { k: 'an', ten: 'Quán ăn', loai: ['Quán ăn'], ic: 'bowl' },
  { k: 'cf', ten: 'Cà phê', loai: ['Cà phê'], ic: 'coffee' },
  { k: 'tq', ten: 'Tham quan', loai: ['Điểm tham quan', 'Trải nghiệm'], ic: 'mountain' },
  { k: 'lt', ten: 'Lưu trú', loai: ['Lưu trú'], ic: 'bed' },
  { k: 'ms', ten: 'Mua sắm', loai: ['Mua sắm'], ic: 'bag' },
  { k: 'kh', ten: 'Khác', loai: ['Cơ quan', 'Nhà riêng', 'Khác', ''], ic: 'place' }
];
const NEW_LOAI = ['Quán ăn', 'Cà phê', 'Điểm tham quan', 'Lưu trú', 'Mua sắm', 'Cơ quan', 'Nhà riêng', 'Khác'];

export function distKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const fmtKm = (d) => (d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(d < 10 ? 1 : 0) + ' km');
const hasPos = (p) => p.lat !== null && p.lat !== undefined && p.lat !== '' && p.lng !== null && p.lng !== undefined && p.lng !== '';
const vnNowStr = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 16);

const checkins = () => store.all('check_in').sort((a, b) => (String(a.luc || a.created_at) < String(b.luc || b.created_at) ? 1 : -1));
/** Ảnh đại diện của một nơi: ảnh check-in gần nhất. */
const isPhotoId = (v) => /^(\d{4}|demo)\//.test(String(v || ''));
const imgUrl = (v, big = false) => (isPhotoId(v) ? (big ? fullUrl(v) : thumbUrl(v)) : encodeURI(v));
/** Ảnh bìa: anh chọn thì lấy ảnh đó; chưa chọn thì lấy ảnh check-in đầu tiên. */
function coverOf(p, big = false) {
  if (p.anh_bia) return imgUrl(p.anh_bia, big);
  const c = checkins().find((x) => x.dia_diem_id === p.id && (x.anh || []).length);
  return c ? (big ? fullUrl(c.anh[0]) : thumbUrl(c.anh[0])) : '';
}

// ---------------- Ảnh bìa + ảnh menu của một địa điểm ----------------
/** Khối ảnh trong biểu mẫu địa điểm: bìa (đổi nhanh), menu/bảng giá (thêm nhiều ảnh, chạm xem lớn). */
export function placeGallery(p) {
  if (!p || !p.id) return html`<p class="hint">Lưu địa điểm xong, mở lại để thêm ảnh bìa và ảnh menu.</p>`;
  const cov = coverOf(p, true);
  const ciPics = [...new Set(checkins().filter((c) => c.dia_diem_id === p.id).flatMap((c) => c.anh || []))].filter((x) => x !== p.anh_bia).slice(0, 10);
  const menu = p.anh_menu || [];
  return html`<section class="sub pg" data-pg="${p.id}">
    <div class="pg-hero ${cov ? '' : 'ph'}" ${cov ? raw(`style="background-image:url('${cov}')"`) : ''}>
      <label class="trip-hero-btn">📷 ${p.anh_bia ? 'Đổi ảnh bìa' : 'Thêm ảnh bìa'}<input type="file" accept="image/*" hidden data-pg-cover="${p.id}"></label>
      ${p.anh_bia ? html`<button type="button" class="pg-x" data-pg-nocover="${p.id}" aria-label="Bỏ ảnh bìa">✕</button>` : ''}
    </div>
    ${ciPics.length || menu.length ? html`<p class="hint">Chạm ảnh nhỏ để đặt làm bìa:</p><div class="trip-pics">${[...ciPics, ...menu].map((x) => html`<button type="button" class="trip-pic" data-pg-pick="${p.id}" data-v="${x}" style="background-image:url('${imgUrl(x)}')" aria-label="Đặt làm ảnh bìa"></button>`)}</div>` : ''}
    <h4>Menu, bảng giá <span class="count">${menu.length}</span> <label class="link pg-add">＋ Thêm ảnh<input type="file" accept="image/*" multiple hidden data-pg-menu="${p.id}"></label></h4>
    ${menu.length ? html`<div class="pg-menu">${menu.map((x) => html`<span class="pg-m"><button type="button" class="ph" data-ci-photo="${x}"><img src="${imgUrl(x)}" alt="Ảnh menu" loading="lazy"></button><button type="button" class="pg-x sm" data-pg-del="${p.id}" data-v="${x}" aria-label="Gỡ ảnh menu">✕</button></span>`)}</div>` : html`<p class="hint">Chụp menu, bảng giá để lần sau gọi món nhanh.</p>`}
  </section>`;
}
async function pgUpdate(id, patch, msg) {
  try { await store.update('dia_diem', id, patch); if (msg) toast(msg, { kind: 'ok' }); } catch (e) { errorToast(e); }
  const sec = document.querySelector(`[data-pg="${id}"]`), p = store.get('dia_diem', id);
  if (sec && p) sec.outerHTML = placeGallery(p).__raw;
}
document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset?.pgCover) {
    const f = el.files[0]; el.value = ''; if (!f) return;
    toast('Đang tải ảnh bìa…');
    try { await pgUpdate(el.dataset.pgCover, { anh_bia: await uploadNow(f) }, 'Đã đổi ảnh bìa'); } catch (err) { errorToast(err); }
  } else if (el.dataset?.pgMenu) {
    const id = el.dataset.pgMenu, files = [...el.files]; el.value = ''; if (!files.length) return;
    toast(`Đang tải ${files.length} ảnh…`);
    try {
      const ids = []; for (const f of files) ids.push(await uploadNow(f));
      const p = store.get('dia_diem', id);
      await pgUpdate(id, { anh_menu: [...(p?.anh_menu || []), ...ids] }, `Đã thêm ${ids.length} ảnh menu`);
    } catch (err) { errorToast(err); }
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-pg-pick],[data-pg-nocover],[data-pg-del]'); if (!b) return;
  e.preventDefault();
  if (b.dataset.pgPick) pgUpdate(b.dataset.pgPick, { anh_bia: b.dataset.v }, 'Đã đặt làm ảnh bìa');
  else if (b.dataset.pgNocover) pgUpdate(b.dataset.pgNocover, { anh_bia: '' }, 'Đã bỏ ảnh bìa');
  else if (b.dataset.pgDel && confirm('Gỡ ảnh này khỏi menu? (Ảnh vẫn còn trong kho.)')) { const p = store.get('dia_diem', b.dataset.pgDel); pgUpdate(b.dataset.pgDel, { anh_menu: (p?.anh_menu || []).filter((x) => x !== b.dataset.v) }, 'Đã gỡ ảnh'); }
});

let sub = ''; // '' = trang chính; khóa loại (an, cf…) hoặc 'want'
export function setPlaceSub(k) { sub = k || ''; }

function placeCard(p, extra = '') {
  const cov = coverOf(p);
  const g = LOAI.find((x) => x.loai.includes(p.loai || '')) || LOAI[5];
  const card = html`<button class="pl-card" data-open="dia_diem/${p.id}">
    <span class="pl-cover ${cov ? '' : 'ph'}" ${cov ? raw(`style="background-image:url('${cov}')"`) : ''}>${cov ? '' : icon(g.ic)}</span>
    <span class="pl-txt"><b>${p.trang_thai === 'Yêu thích' ? '♥ ' : ''}${p.ten}</b>
      <small>${[p.dia_danh || p.tinh, p.so_lan_den ? p.so_lan_den + ' lần' : '', p.danh_gia ? '★'.repeat(Math.round(p.danh_gia)) : ''].filter(Boolean).join(' · ')}</small>${extra}</span>
  </button>`;
  const tel = String(p.dien_thoai || '').split(/[,;/]/)[0].replace(/[^\d+]/g, '');
  const canShare = p.lat && p.lng || p.dia_chi || p.link_goc;
  return tel || canShare ? html`<div class="pl-card-w">${card}${canShare ? html`<button class="pl-share ${tel ? 'two' : ''}" data-share-place="${p.id}" aria-label="Chia sẻ vị trí ${p.ten}" title="Chia sẻ vị trí">📤</button>` : ''}${tel ? html`<a class="pl-call" href="tel:${tel}" aria-label="Gọi ${p.ten}" title="Gọi ${p.dien_thoai}">📞</a>` : ''}</div>` : card;
}

export function placesView() {
  const places = store.all('dia_diem');
  if (sub) {
    const g = LOAI.find((x) => x.k === sub);
    const list = sub === 'want' ? places.filter((p) => p.trang_thai === 'Muốn đến') : places.filter((p) => g && g.loai.includes(p.loai || '') && p.trang_thai !== 'Muốn đến');
    list.sort((a, b) => (b.trang_thai === 'Yêu thích') - (a.trang_thai === 'Yêu thích') || (Number(b.so_lan_den) || 0) - (Number(a.so_lan_den) || 0) || (b.danh_gia || 0) - (a.danh_gia || 0));
    return html`<header class="page-head"><button class="rm-back pl-back" data-pl-sub="">‹ Địa điểm</button><h1>${sub === 'want' ? 'Muốn đến' : g?.ten}</h1></header>
      ${list.length ? html`<div class="pl-grid">${list.map((p) => placeCard(p))}</div>` : html`<p class="empty big">Chưa có nơi nào.</p>`}`;
  }
  const count = (g) => places.filter((p) => g.loai.includes(p.loai || '') && p.trang_thai !== 'Muốn đến').length;
  const want = places.filter((p) => p.trang_thai === 'Muốn đến').length;
  const recent = checkins().slice(0, 6);
  const often = places.filter((p) => Number(p.so_lan_den) >= 2).sort((a, b) => b.so_lan_den - a.so_lan_den).slice(0, 6);
  const trips = store.all('chuyen_di');
  const tile = (attrs, ic, ten, n) => html`<button class="pl-tile" ${raw(attrs)}><span class="pl-ti">${icon(ic)}</span><b>${ten}</b><small>${n}</small></button>`;
  return html`<header class="page-head"><h1>Địa điểm</h1><div class="filters" style="margin:0"><button class="btn btn-ghost" data-new="dia_diem">＋ Nơi mới</button></div></header>
    <button class="ci-big" data-checkin>${icon('place')}<span><b>Check-in ở đây</b><small>Lấy vị trí, chọn nơi, chụp ảnh</small></span></button>
    <div class="pl-tiles">
      ${LOAI.filter((g) => ['an', 'cf'].includes(g.k) || count(g)).map((g) => tile(`data-pl-sub="${g.k}"`, g.ic, g.ten, count(g) + ' nơi'))}
      ${tile('data-pl-go="near"', 'travel', 'Gần tôi', 'theo vị trí')}
      ${tile('data-pl-go="map"', 'globe', 'Bản đồ', places.filter(hasPos).length + ' điểm')}
      ${want ? tile('data-pl-sub="want"', 'star', 'Muốn đến', want + ' nơi') : ''}
    </div>
    ${recent.length ? html`<h4 class="ios-g">Vừa check-in</h4><ul class="ios-list ci-list">${recent.map(ciRow)}</ul>` : ''}
    ${often.length ? html`<h4 class="ios-g">Hay đến</h4><div class="pl-grid">${often.map((p) => placeCard(p))}</div>` : ''}
    <h4 class="ios-g">Chuyến đi</h4>
    <a class="ios-row pl-trips" href="#/hanh-trinh"><span class="ios-ic">${icon('suitcase')}</span><span class="ios-t">Xem lại các chuyến đi<small>${trips.length} chuyến · lưu vết, nhật ký, ảnh</small></span><span class="ios-chev">›</span></a>`;
}

// ---------------- Chia sẻ vị trí ----------------
/** Nội dung gửi đi: tên, địa chỉ, link Google Maps (toạ độ nếu có, không thì link gốc hoặc tìm theo địa chỉ). */
export function shareText(p, ci) {
  const la = ci?.lat || p.lat, ln = ci?.lng || p.lng;
  const url = la && ln ? `https://maps.google.com/?q=${la},${ln}`
    : p.link_goc || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.ten, p.dia_chi].filter(Boolean).join(', '))}`;
  return { title: p.ten, text: [p.ten, p.dia_chi, p.dien_thoai ? '☎ ' + p.dien_thoai : ''].filter(Boolean).join('\n'), url };
}
/** Điện thoại: mở bảng chia sẻ (Zalo, Messenger…); máy tính hoặc khi không có: chép vào bộ nhớ để dán. */
export async function sharePlace(id, ciId) {
  const p = store.get('dia_diem', id); if (!p) return;
  const s = shareText(p, ciId ? store.get('check_in', ciId) : null);
  const all = s.text + '\n' + s.url;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: s.title, text: s.text, url: s.url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(all); toast('Đã chép vị trí — dán vào Zalo/tin nhắn để gửi'); }
  catch (e) { prompt('Chép nội dung này để gửi:', all); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-share-place]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); sharePlace(b.dataset.sharePlace, b.dataset.shareCi);
}, true);

export function ciRow(c) {
  const p = store.get('dia_diem', c.dia_diem_id);
  const who = (c.nguoi_ids || []).map((id) => store.get('nguoi', id)).filter(Boolean).map((n) => n.ten_goi || n.ten);
  const ph = (c.anh || [])[0] ? thumbUrl(c.anh[0]) : (pendingFor(c.id)[0]?.url || '');
  return html`<li><button class="ios-row" data-open="check_in/${c.id}">
    ${ph ? html`<img class="ci-th" src="${ph}" alt="" loading="lazy">` : html`<span class="ios-ic">${icon('place')}</span>`}
    <span class="ios-t">${p ? p.ten : 'Địa điểm'}<small>${c.luc ? fmtDate(String(c.luc).slice(0, 10)) + (String(c.luc).length > 10 ? ' ' + String(c.luc).slice(11, 16) : '') : ''}${who.length ? ' · với ' + who.join(', ') : ''}${c.ghi_chu ? ' · ' + String(c.ghi_chu).slice(0, 60) : ''}</small></span>
    ${(c.anh || []).length > 1 ? html`<em class="ci-n">${c.anh.length} ảnh</em>` : ''}</button></li>`;
}

export function bindPlaces(root, rerender, goTravel) {
  root.querySelectorAll('[data-pl-sub]').forEach((b) => b.addEventListener('click', () => { sub = b.dataset.plSub; rerender(); window.scrollTo(0, 0); }));
  root.querySelectorAll('[data-pl-go]').forEach((b) => b.addEventListener('click', () => goTravel(b.dataset.plGo)));
  root.querySelector('[data-checkin]')?.addEventListener('click', () => openCheckIn());
}

// ---------------- Check-in ----------------
/** Chọn người (nhiều): ô tìm + chip đã chọn. Trả { el, get() }. */
/** opts.google = { lookup(q) → Promise<[người danh bạ]>, label(x), save(x) → Promise<id> }: gợi ý thêm người trong danh bạ Google. */
export function peoplePicker(initial = [], opts = {}) {
  const el = document.createElement('div');
  el.className = 'pp';
  let picked = [...initial];
  const draw = () => {
    const q = fold(el.querySelector('input')?.value || '');
    const all = store.all('nguoi');
    const hits = q ? all.filter((n) => !picked.includes(n.id) && fold([n.ten, n.ten_goi, n.don_vi].join(' ')).includes(q)).slice(0, 6) : [];
    el.querySelector('.pp-chips').innerHTML = picked.map((id) => { const n = store.get('nguoi', id); return n ? `<button type="button" class="chip on" data-pp-del="${id}">${(n.ten_goi || n.ten).replace(/</g, '&lt;')} ✕</button>` : ''; }).join('');
    el.querySelector('.pp-hits').innerHTML = hits.map((n) => `<button type="button" class="chip" data-pp-add="${n.id}">＋ ${(n.ten_goi || n.ten).replace(/</g, '&lt;')}</button>`).join('')
      + (q && !hits.some((n) => fold(n.ten_goi || n.ten) === q) ? `<button type="button" class="chip" data-pp-new>＋ Người mới “${el.querySelector('input').value.replace(/</g, '&lt;')}”</button>` : '');
  };
  el.innerHTML = '<div class="pp-chips"></div><input type="search" placeholder="Gõ tên người…" autocomplete="off"><div class="pp-hits"></div><div class="pp-gg"></div>';
  el.querySelector('input').addEventListener('input', draw);
  const G = opts.google;
  let ggItems = [], ggT = null;
  const ggBox = el.querySelector('.pp-gg');
  const ggDraw = () => {
    ggBox.innerHTML = ggItems.length ? '<small class="pp-gg-h">Trong danh bạ Google · chạm để lấy về</small>' + ggItems.map((x, i) => `<button type="button" class="chip pp-gg-c" data-pp-gg="${i}">＋ ${G.label(x).replace(/</g, '&lt;')}</button>`).join('') : '';
  };
  if (G) el.querySelector('input').addEventListener('input', () => {
    clearTimeout(ggT);
    const q = el.querySelector('input').value.trim();
    if (q.length < 3) { ggItems = []; ggDraw(); return; }
    ggT = setTimeout(async () => {
      const r = await G.lookup(q);
      if (el.querySelector('input').value.trim() !== q) return;
      ggItems = r; ggDraw();
    }, 600);
  });
  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-pp-add]'), d = e.target.closest('[data-pp-del]'), n = e.target.closest('[data-pp-new]'), g = e.target.closest('[data-pp-gg]');
    if (g) {
      g.disabled = true;
      try { const id = await G.save(ggItems[+g.dataset.ppGg]); if (id && !picked.includes(id)) picked.push(id); el.querySelector('input').value = ''; ggItems = []; ggDraw(); }
      catch (err) { errorToast(err); g.disabled = false; return; }
    } else if (a) { picked.push(a.dataset.ppAdd); el.querySelector('input').value = ''; }
    else if (d) picked = picked.filter((x) => x !== d.dataset.ppDel);
    else if (n) {
      const ten = el.querySelector('input').value.trim(); if (!ten) return;
      try { const r = await store.createRec('nguoi', { ten }); if (r) picked.push(r.id); el.querySelector('input').value = ''; } catch (err) { errorToast(err); }
    } else return;
    draw();
    el.dispatchEvent(new Event('pp-change'));
  });
  draw();
  return { el, get: () => picked };
}

export function openCheckIn({ placeId = '' } = {}) {
  const box = document.createElement('div');
  box.className = 'ci';
  let pos = null, chosen = placeId ? store.get('dia_diem', placeId) : null, newLoai = 'Quán ăn';
  const files = [];
  const pp = peoplePicker();
  box.innerHTML = html`
    <div class="ci-step1">
      <p class="hint ci-gps">Đang lấy vị trí…</p>
      <ul class="ios-list ci-near"></ul>
      <input type="search" class="ci-q" placeholder="Tìm nơi đã lưu, hoặc gõ tên nơi mới" autocomplete="off">
      <div class="ci-hits"></div>
    </div>
    <div class="ci-step2" hidden>
      <div class="ci-place"></div>
      <div class="ci-newloai" hidden>${NEW_LOAI.map((l) => html`<button type="button" class="chip ${l === newLoai ? 'on' : ''}" data-loai="${l}">${l}</button>`)}</div>
      <textarea class="ci-note" rows="2" placeholder="Ghi chú: ăn gì, ngon không, chuyện gì đáng nhớ…"></textarea>
      <label class="ci-lab">Đi cùng</label><div class="ci-pp"></div>
      <label class="ci-photo btn btn-ghost">${icon('camera')} Thêm ảnh<input type="file" accept="image/*" multiple hidden></label>
      <div class="ci-thumbs"></div>
      <div class="form-actions"><button type="button" class="btn btn-ghost" data-ci-back>‹ Chọn nơi khác</button><span class="spacer"></span><button type="button" class="btn btn-primary" data-ci-save>Check-in</button></div>
    </div>`.__raw;
  box.querySelector('.ci-pp').appendChild(pp.el);
  const sh = openSheet(box, { title: 'Check-in' });
  const s1 = box.querySelector('.ci-step1'), s2 = box.querySelector('.ci-step2');

  const pickRow = (p, d) => html`<li><button type="button" class="ios-row" data-ci-pick="${p.id}"><span class="ios-ic">${icon((LOAI.find((g) => g.loai.includes(p.loai || '')) || LOAI[5]).ic)}</span><span class="ios-t">${p.ten}<small>${d !== undefined ? fmtKm(d) + ' · ' : ''}${p.dia_chi || p.dia_danh || ''}</small></span><span class="ios-chev">›</span></button></li>`;
  const drawNear = () => {
    const ul = box.querySelector('.ci-near');
    if (!pos) { ul.innerHTML = ''; return; }
    const near = store.all('dia_diem').filter(hasPos).map((p) => ({ p, d: distKm(pos, p) })).filter((x) => x.d <= 0.5).sort((a, b) => a.d - b.d).slice(0, 5);
    ul.innerHTML = near.length ? near.map(({ p, d }) => pickRow(p, d).__raw).join('') : '';
    box.querySelector('.ci-gps').textContent = near.length ? `Gần bạn (sai số ~${pos.acc} m): chạm để chọn` : `Chưa lưu nơi nào trong 500 m quanh đây. Gõ tên để tạo nơi mới tại vị trí này.`;
  };
  const drawHits = () => {
    const q = fold(box.querySelector('.ci-q').value);
    const hits = q ? store.all('dia_diem').filter((p) => fold([p.ten, p.dia_chi, p.dia_danh].join(' ')).includes(q)).slice(0, 6) : [];
    box.querySelector('.ci-hits').innerHTML = `<ul class="ios-list">${hits.map((p) => pickRow(p, pos && hasPos(p) ? distKm(pos, p) : undefined).__raw).join('')}</ul>`
      + (q ? `<button type="button" class="btn btn-ghost ci-new" data-ci-new>＋ Nơi mới: “${box.querySelector('.ci-q').value.replace(/</g, '&lt;')}”${pos ? ' tại vị trí này' : ''}</button>` : '');
  };
  const toStep2 = (p, newName) => {
    chosen = p || { ten: newName, _new: true };
    s1.hidden = true; s2.hidden = false;
    box.querySelector('.ci-place').innerHTML = html`<p class="ci-where">${icon('place')} <b>${chosen.ten}</b>${chosen._new ? html` <small>nơi mới</small>` : chosen.so_lan_den ? html` <small>đã đến ${chosen.so_lan_den} lần</small>` : ''}</p>`.__raw;
    box.querySelector('.ci-newloai').hidden = !chosen._new;
    box.querySelector('.ci-note').focus();
  };
  if (chosen) toStep2(chosen);

  if (navigator.geolocation) navigator.geolocation.getCurrentPosition((g) => {
    pos = { lat: +g.coords.latitude.toFixed(6), lng: +g.coords.longitude.toFixed(6), acc: Math.round(g.coords.accuracy) };
    drawNear(); drawHits();
  }, (err) => { box.querySelector('.ci-gps').textContent = err.code === 1 ? 'Chưa cho phép dùng vị trí: tìm nơi theo tên bên dưới.' : 'Không lấy được vị trí: tìm nơi theo tên bên dưới.'; },
  { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  else box.querySelector('.ci-gps').textContent = 'Máy không hỗ trợ định vị: tìm nơi theo tên.';

  box.querySelector('.ci-q').addEventListener('input', drawHits);
  box.addEventListener('click', (e) => {
    const pk = e.target.closest('[data-ci-pick]'); if (pk) return toStep2(store.get('dia_diem', pk.dataset.ciPick));
    if (e.target.closest('[data-ci-new]')) return toStep2(null, box.querySelector('.ci-q').value.trim());
    const lo = e.target.closest('[data-loai]'); if (lo) { newLoai = lo.dataset.loai; box.querySelectorAll('[data-loai]').forEach((b) => b.classList.toggle('on', b === lo)); }
    if (e.target.closest('[data-ci-back]')) { s2.hidden = true; s1.hidden = false; chosen = null; }
  });
  box.querySelector('.ci-photo input').addEventListener('change', (e) => {
    files.push(...e.target.files);
    box.querySelector('.ci-thumbs').innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" alt="">`).join('');
  });
  box.querySelector('[data-ci-save]').addEventListener('click', async () => {
    if (!chosen) return;
    const btn = box.querySelector('[data-ci-save]'); btn.disabled = true;
    try {
      let place = chosen;
      if (chosen._new) {
        place = await store.createRec('dia_diem', { ten: chosen.ten, loai: newLoai, trang_thai: 'Đã đến', ...(pos ? { lat: pos.lat, lng: pos.lng } : {}) });
        if (pos && navigator.onLine) call('dia_chi_tu_toa_do', { lat: pos.lat, lng: pos.lng }).then((a) => { const id = store.tmpMap.get(place.id) || place.id; if (a?.dia_chi && !String(id).startsWith('tmp-')) store.update('dia_diem', id, { dia_chi: a.dia_chi, ...(a.tinh ? { tinh: a.tinh } : {}) }); }).catch(() => {});
      }
      const ci = await store.createRec('check_in', { dia_diem_id: place.id, luc: vnNowStr(), ghi_chu: box.querySelector('.ci-note').value.trim(), nguoi_ids: pp.get(), ...(pos ? { lat: pos.lat, lng: pos.lng } : {}) });
      if (files.length && ci) await addPhotos(ci.id, files, 'check_in');
      sh.close();
      toast(`Đã check-in: ${place.ten}${files.length ? ` · ${files.length} ảnh đang gửi` : ''}`, { kind: 'ok' });
    } catch (err) { btn.disabled = false; errorToast(err); }
  });
  if (!chosen) setTimeout(() => box.querySelector('.ci-q')?.focus({ preventScroll: true }), 250);
}

/** Thêm vào biểu mẫu địa điểm: nút check-in + các lần đã ghé (kèm ảnh). */
export function placeVisitsHtml(p) {
  const list = checkins().filter((c) => c.dia_diem_id === p.id);
  return html`<section class="sub"><h4>Các lần ghé <span class="count">${list.length}</span> <button type="button" class="link" data-checkin-here="${p.id}">＋ Check-in</button></h4>
    ${list.length ? html`<ul class="ios-list ci-list">${list.slice(0, 20).map(ciRow)}</ul>` : html`<p class="hint">Chưa check-in lần nào.</p>`}</section>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-checkin-here]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  openCheckIn({ placeId: b.dataset.checkinHere });
}, true);
/** Ảnh của một check-in / ghi nhớ (chạm xem lớn) + ảnh đang chờ gửi. */
export function ciPhotos(r) {
  const ids = r.anh || [], pend = pendingFor(r.id);
  if (!ids.length && !pend.length) return '';
  return html`<div class="photo-strip">${ids.map((id) => html`<button type="button" class="ph" data-ci-photo="${id}"><img src="${thumbUrl(id)}" alt="Ảnh" loading="lazy"></button>`)}${pend.map((x) => html`<span class="ph pending"><img src="${x.url}" alt="Ảnh chờ gửi"><i>⏳</i></span>`)}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ci-photo]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); openPhoto(b.dataset.ciPhoto);
}, true);
