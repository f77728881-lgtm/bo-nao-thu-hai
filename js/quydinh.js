// Nhân sự › Quy định: tra cứu văn bản nội bộ theo từ khóa, đến tận Điều (máy Mac nạp từ OneDrive Van_ban_phap_ly).
import { call, isDemo } from './api.js';
import { html } from './util.js';
import { openSheet, errorToast, onTyping, toast } from './ui.js';

let q = '', nhom = localStorage.getItem('bnth.qdNhom') || '', caHet = false;
let ds = null, kq = null, busy = false, loadErr = '';
const NHOM = ['Lương', 'Nội quy', 'Thỏa ước', 'Công tác cán bộ', 'Chức danh', 'Tổ chức bộ máy', 'Nghỉ phép, nước ngoài'];
const GOI_Y = ['nghỉ phép năm', 'làm thêm giờ', 'an toàn điện', 'phụ cấp trách nhiệm', 'kỷ luật', 'bổ nhiệm lại', 'nâng bậc lương', 'trợ cấp'];

const badge = (hl) => (hl && hl !== 'Đang hiệu lực' ? html`<span class="qd-hl ${hl === 'Dự thảo' ? 'draft' : 'old'}">${hl}</span>` : '');

function loadList(rerender) {
  if (ds || isDemo()) return;
  ds = [];
  call('qd_danh_sach').then((r) => { ds = r.van_ban || []; rerender(); }).catch((e) => { loadErr = e.message || String(e); rerender(); });
}

function hits() {
  if (busy) return html`<p class="hint">Đang tìm…</p>`;
  if (!kq) return '';
  if (!kq.ket_qua.length) return html`<p class="hint">Không thấy mục nào có “${kq.q}”${nhom ? ` trong nhóm ${nhom}` : ''}.</p>`;
  return html`${kq.du_tu ? '' : html`<p class="hint">Không mục nào có đủ mọi từ — đang hiện mục khớp nhiều từ nhất.</p>`}
    <ul class="qd-hits">${kq.ket_qua.map((h) => html`<li><button type="button" data-qd-open="${h.id}" data-qd-i="${h.i}">
      <div class="qd-h1"><b>${h.muc}</b>${h.ten_muc ? html` · ${h.ten_muc}` : ''}${badge(h.hieu_luc)}</div>
      <small class="qd-src">${h.van_ban}${h.trang ? ` · tr. ${h.trang}` : ''}</small>
      <p>${h.trich}</p></button></li>`)}</ul>`;
}

function docs() {
  if (loadErr) return html`<p class="hr-err">${loadErr}</p>`;
  if (!ds) return '';
  if (!ds.length) return html`<p class="hint">Kho chưa có văn bản. Máy Mac tự nạp từ OneDrive <b>HRMS/03_RESOURCES/Van_ban_phap_ly</b> (20 phút một lần, chỉ gửi tệp mới/đổi).</p>`;
  const groups = {};
  ds.filter((d) => !nhom || d.nhom === nhom).forEach((d) => { (groups[d.nhom] = groups[d.nhom] || []).push(d); });
  return html`<details class="qd-docs"><summary>${ds.length} văn bản trong kho</summary>
    ${Object.keys(groups).map((g) => html`<h3>${g}</h3><ul>${groups[g].map((d) => html`<li><button type="button" data-qd-open="${d.id}" data-qd-i="0" data-qd-toc="1">
      <span>${d.ten}${d.so ? html` <small>(số ${d.so})</small>` : ''}</span>${badge(d.hieu_luc)}<small>${d.n} mục${d.it_chu ? ' · bản quét, ít chữ' : ''}${d.thay_boi ? ` · thay bởi ${d.thay_boi}` : ''}</small></button></li>`)}</ul>`)}
  </details>`;
}

export function qdView(rerender) {
  loadList(rerender);
  return html`<div class="qd">
    <div class="field"><input type="search" data-qd-q placeholder="Tra quy định: nghỉ phép, làm thêm giờ, Điều 12…" value="${q}" autocomplete="off"></div>
    <div class="qd-chips"><button type="button" class="${!nhom ? 'on' : ''}" data-qd-nhom="">Tất cả</button>${NHOM.map((n) => html`<button type="button" class="${nhom === n ? 'on' : ''}" data-qd-nhom="${n}">${n}</button>`)}</div>
    <label class="lg-chk"><input type="checkbox" data-qd-het ${caHet ? 'checked' : ''}> Gồm cả văn bản hết hiệu lực, bị thay thế</label>
    ${!q ? html`<div class="qd-chips sug">${GOI_Y.map((g) => html`<button type="button" data-qd-goi="${g}">${g}</button>`)}</div>` : ''}
    <div class="qd-res">${hits()}</div>
    ${docs()}
  </div>`;
}

async function search(main) {
  const box = main.querySelector('.qd-res');
  if (!q.trim()) { kq = null; if (box) box.innerHTML = ''; return; }
  busy = true; if (box) box.innerHTML = hits().__raw;
  const mine = q;
  try { const r = await call('qd_tim', { q, nhom, ca_het: caHet, so: 20 }); if (mine === q) kq = r; } catch (e) { errorToast(e); } finally { busy = false; }
  if (box && mine === q) { box.innerHTML = hits().__raw; bindOpen(box); }
}

async function openUnit(id, i, toc) {
  let x;
  try { x = await call('qd_xem', { id, i, muc_luc: true }); } catch (e) { return errorToast(e); }
  const v = x.van_ban;
  const body = () => html`<div class="qd-read">
    <p class="qd-src"><b>${v.ten}</b>${badge(v.hieu_luc)}${v.thay_boi ? html` · thay bởi ${v.thay_boi}` : ''}${v.ghi_chu ? html`<br><small>${v.ghi_chu}</small>` : ''}</p>
    ${x.chuong ? html`<p class="qd-ch">${x.chuong}</p>` : ''}
    <h3>${x.muc}${x.ten_muc ? ' · ' + x.ten_muc : ''}${x.trang ? html` <small>tr. ${x.trang}</small>` : ''}</h3>
    <div class="qd-text">${x.noi_dung}</div>
    <div class="qd-nav"><button class="btn ghost" data-qd-go="${x.i - 1}" ${x.i <= 0 ? 'disabled' : ''}>‹ Mục trước</button>
      <button class="btn ghost" data-qd-copy>Chép trích dẫn</button>
      <button class="btn ghost" data-qd-go="${x.i + 1}" ${x.i >= x.tong - 1 ? 'disabled' : ''}>Mục sau ›</button></div>
    <details class="qd-toc" ${toc ? 'open' : ''}><summary>Mục lục (${x.tong})</summary><ul>${(x.muc_luc || []).map((m) => html`<li><button type="button" class="${m.i === x.i ? 'on' : ''}" data-qd-go="${m.i}">${m.muc}${m.ten ? ' · ' + m.ten : ''}</button></li>`)}</ul></details>
  </div>`;
  const sh = openSheet(body().__raw, { title: 'Quy định' });
  const root = sh.body;
  root.querySelectorAll('[data-qd-go]').forEach((b) => b.addEventListener('click', () => openUnit(id, Number(b.dataset.qdGo), false)));
  root.querySelector('[data-qd-copy]')?.addEventListener('click', async () => {
    const t = `${x.muc}${x.ten_muc ? '. ' + x.ten_muc : ''} — ${v.ten}${v.hieu_luc !== 'Đang hiệu lực' ? ' (' + v.hieu_luc + ')' : ''}\n\n${x.noi_dung}`;
    try { await navigator.clipboard.writeText(t); toast('Đã chép'); } catch (e) { errorToast(e); }
  });
}

function bindOpen(root) {
  root.querySelectorAll('[data-qd-open]').forEach((b) => b.addEventListener('click', () => openUnit(b.dataset.qdOpen, Number(b.dataset.qdI || 0), !!b.dataset.qdToc)));
}

export function bindQd(main, rerender) {
  const qi = main.querySelector('[data-qd-q]');
  if (qi) onTyping(qi, (val) => { q = val; search(main); }, 350);
  main.querySelectorAll('[data-qd-nhom]').forEach((b) => b.addEventListener('click', () => { nhom = b.dataset.qdNhom; localStorage.setItem('bnth.qdNhom', nhom); kq = null; rerender(); if (q) search(document.querySelector('main') || main); }));
  main.querySelector('[data-qd-het]')?.addEventListener('change', (e) => { caHet = e.target.checked; if (q) search(main); });
  main.querySelectorAll('[data-qd-goi]').forEach((b) => b.addEventListener('click', () => { q = b.dataset.qdGoi; rerender(); search(document.querySelector('main') || main); }));
  bindOpen(main);
}

/** Mở thẳng một Điều từ chỗ khác (vd. bước tính lương dẫn căn cứ). */
export async function openQuyDinh(query) {
  try {
    const r = await call('qd_tim', { q: query, so: 1 });
    if (r.ket_qua[0]) openUnit(r.ket_qua[0].id, r.ket_qua[0].i, false); else toast('Kho quy định chưa có mục này');
  } catch (e) { errorToast(e); }
}
