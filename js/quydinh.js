// Nhân sự › Quy định: tra cứu văn bản nội bộ theo từ khóa, đến tận Điều (máy Mac nạp từ OneDrive Van_ban_phap_ly).
import { call, isDemo } from './api.js';
import { html } from './util.js';
import { openSheet, errorToast, onTyping, toast } from './ui.js';

let q = '', nhom = localStorage.getItem('bnth.qdNhom') || '', caHet = false;
let ds = null, kq = null, busy = false, loadErr = '';
let che = localStorage.getItem('bnth.qdChe') || 'tra', bang = null, bangErr = '', loc = 'tat_ca', locMuc = '', soat = null;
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

const ngayVn = (d) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');
const ttCls = (t) => ({ 'Đang hiệu lực': 'on', 'Sắp hiệu lực': 'soon', 'Đã bị thay thế': 'old', 'Hết hiệu lực': 'old', 'Dự thảo': 'draft', 'Cần xác nhận': 'ask' }[t] || '');
const LOC = [['tat_ca', 'Tất cả'], ['con', 'Còn hiệu lực'], ['het', 'Hết hạn, bị thay thế'], ['hoi', 'Cần xác nhận']];
const hop = (r) => loc === 'tat_ca' || (loc === 'con' && /Đang|Sắp/.test(r.trang_thai)) || (loc === 'het' && /thay thế|Hết/.test(r.trang_thai)) || (loc === 'hoi' && /Cần|Dự thảo/.test(r.trang_thai));

const DEMO_BANG = { dem: { 'Đang hiệu lực': 2, 'Đã bị thay thế': 1, 'Cần xác nhận': 1 }, muc: ['Công ty Điện lực Phú Thọ', 'Đơn vị trực thuộc'], trang_thai: ['Đang hiệu lực', 'Sắp hiệu lực', 'Đã bị thay thế', 'Hết hiệu lực', 'Dự thảo', 'Cần xác nhận'],
  van_ban: [
    { k: '900/QĐ-GIA', so: '900/QĐ-GIA', ngay: '2025-07-18', hl: '', ten: 'Quy định giả về chức năng nhiệm vụ các phòng', muc: 'Công ty Điện lực Phú Thọ', trang_thai: 'Đang hiệu lực', thay_the: ['800/QĐ-GIA'], thay_boi: '', sua_doi: ['901/QĐ-GIA'], sua_cho: '', gc: '', kho: [], vien_dan: 'Căn cứ Quyết định số 900/QĐ-GIA ngày 18/07/2025 về việc ban hành Quy định giả; được sửa đổi và bổ sung theo Quyết định số 901/QĐ-GIA;' },
    { k: '901/QĐ-GIA', so: '901/QĐ-GIA', ngay: '2025-10-27', hl: '', ten: 'Sửa đổi, bổ sung Quy định giả', muc: 'Công ty Điện lực Phú Thọ', trang_thai: 'Đang hiệu lực', thay_the: [], thay_boi: '', sua_doi: [], sua_cho: '900/QĐ-GIA', gc: '', kho: [], vien_dan: '' },
    { k: '800/QĐ-GIA', so: '800/QĐ-GIA', ngay: '2023-09-08', hl: '', ten: 'Quy định giả bản cũ', muc: 'Công ty Điện lực Phú Thọ', trang_thai: 'Đã bị thay thế', thay_the: [], thay_boi: '900/QĐ-GIA', sua_doi: [], sua_cho: '', gc: '', kho: [], vien_dan: '' },
    { k: '700/QĐ-GIA', so: '700/QĐ-GIA', ngay: '', hl: '2026-04-01', ten: 'Phê duyệt mô hình đơn vị giả', muc: 'Đơn vị trực thuộc', trang_thai: 'Cần xác nhận', thay_the: [], thay_boi: '', sua_doi: [], sua_cho: '', gc: 'Ghi chú giả.', kho: [], vien_dan: '' }] };

// Thẻ Sổ tay NLĐ cần soát lại theo văn bản căn cứ + văn bản mới vào kho
const DEMO_SOAT = { so_the: 3, dem: { the: 1, kho: 1 }, moc_kho: '',
  the: [{ id: 'GC-gia', tieu_de: 'Thẻ giả: nghỉ phép năm', can_cu: ['800/QĐ-GIA'], ly_do: ['800/QĐ-GIA đã bị thay thế bởi 900/QĐ-GIA'] }],
  kho_moi: [{ id: 'gia', ten: 'Quy định giả mới', nhom: 'Lương', k: '900/QĐ-GIA', moi: true, ngay: '2026-12-19', the: [] }] };

function loadBang(rerender, force) {
  if (isDemo()) { bang = DEMO_BANG; soat = DEMO_SOAT; return; }
  if (bang && !force) return;
  if (!bang) bang = { van_ban: [], dem: {}, muc: [], trang_thai: [], loading: true };
  call('qd_bang').then((r) => { bang = r; bangErr = ''; rerender(); }).catch((e) => { bangErr = e.message || String(e); rerender(); });
  call('qd_soat').then((r) => { soat = r; rerender(); }).catch(() => { soat = null; });
}

function soatBar() {
  if (!soat) return '';
  const { the = 0, kho = 0 } = soat.dem || {};
  if (!the && !kho) return html`<p class="qdb-ok">✓ ${soat.so_the} thẻ Sổ tay khớp văn bản căn cứ, không có văn bản mới trong kho.</p>`;
  return html`<button type="button" class="qdb-soat" data-qdb-soat><b>Cần soát</b><span>${the ? html`${the} thẻ Sổ tay` : ''}${the && kho ? ' · ' : ''}${kho ? html`${kho} văn bản mới, đổi nội dung trong kho` : ''}</span><i aria-hidden="true">›</i></button>`;
}

function openSoat(rerender) {
  const body = html`<div class="qdb-soat-ds">
    ${soat.the.length ? html`<h3 class="qdb-g">Thẻ Sổ tay cần soát <small>${soat.the.length}</small></h3>
      <div class="qdb-soat-list">${soat.the.map((t) => html`<div class="qdb-soat-the">
        <div class="qdb-h"><b>${t.tieu_de}</b></div>
        <ul class="qdb-ly">${t.ly_do.map((l) => html`<li>${l}</li>`)}</ul>
        ${t.can_cu.length ? html`<div class="qdb-gc">Căn cứ: ${t.can_cu.join(', ')}</div>` : ''}
        <div class="qd-nav"><button type="button" class="btn ghost" data-soat-mo="${t.id}">Mở thẻ</button><button type="button" class="btn" data-soat-xong="${t.id}">Đã soát</button></div>
      </div>`)}</div>` : ''}
    ${soat.kho_moi.length ? html`<h3 class="qdb-g">Văn bản mới, đổi nội dung trong kho <small>${soat.kho_moi.length}</small></h3>
      <ul class="qdb-list">${soat.kho_moi.map((d) => html`<li><button type="button" data-qd-open="${d.id}" data-qd-i="0" data-qd-toc="1">
        <div class="qdb-h"><b>${d.k && !d.k.startsWith('kho:') ? d.k : (d.so || d.nhom || '')}</b><small>${ngayVn(d.ngay)}</small><span class="qdb-tt ${d.moi ? 'soon' : 'ask'}">${d.moi ? 'Mới' : 'Đổi nội dung'}</span></div>
        <div class="qdb-ten">${d.ten}</div>
        <div class="qdb-gc">${d.the.length ? 'Thẻ đang căn cứ: ' + d.the.map((t) => t.tieu_de).join('; ') : 'Chưa có thẻ Sổ tay nào căn cứ vào văn bản này'}</div>
      </button></li>`)}</ul>
      <div class="qd-nav"><button type="button" class="btn ghost" data-soat-kho>Đã xem hết văn bản mới</button></div>` : ''}
    <p class="hint">Nhờ Claude soát: nhắn "soát Sổ tay theo văn bản mới". Sửa xong thẻ thì bấm Đã soát.</p>
  </div>`;
  const sh = openSheet(body.__raw, { title: 'Soát Sổ tay theo văn bản' });
  const root = sh.body;
  bindOpen(root);
  const done = async (p) => {
    if (isDemo()) { toast('Bản thử: không lưu'); return; }
    try { soat = await call('qd_soat_xong', p); toast('Đã đánh dấu'); sh.close?.(); rerender(); } catch (e) { errorToast(e); }
  };
  root.querySelectorAll('[data-soat-mo]').forEach((b) => b.addEventListener('click', () => { sh.close?.(); document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'ghi_chu/' + b.dataset.soatMo })); }));
  root.querySelectorAll('[data-soat-xong]').forEach((b) => b.addEventListener('click', () => done({ id: b.dataset.soatXong })));
  root.querySelector('[data-soat-kho]')?.addEventListener('click', () => done({ kho: true }));
}

function bangView() {
  if (bangErr) return html`<p class="hr-err">${bangErr}</p>`;
  if (!bang || bang.loading) return html`<p class="hint">Đang tải bảng…</p>`;
  const d = bang.dem || {};
  const rows = bang.van_ban.filter((r) => hop(r) && (!locMuc || r.muc === locMuc));
  const groups = {};
  rows.forEach((r) => { (groups[r.muc] = groups[r.muc] || []).push(r); });
  return html`<div class="qdb">
    ${soatBar()}
    <div class="qdb-sum"><span><b>${(d['Đang hiệu lực'] || 0) + (d['Sắp hiệu lực'] || 0)}</b> còn hiệu lực</span><span><b>${(d['Đã bị thay thế'] || 0) + (d['Hết hiệu lực'] || 0)}</b> hết hạn, bị thay thế</span>${d['Cần xác nhận'] ? html`<span class="ask"><b>${d['Cần xác nhận']}</b> cần xác nhận</span>` : ''}</div>
    <div class="qd-chips">${LOC.map(([k, l]) => html`<button type="button" class="${loc === k ? 'on' : ''}" data-qdb-loc="${k}">${l}</button>`)}</div>
    <div class="qd-chips"><button type="button" class="${!locMuc ? 'on' : ''}" data-qdb-muc="">Mọi nhóm</button>${(bang.muc || []).map((m) => html`<button type="button" class="${locMuc === m ? 'on' : ''}" data-qdb-muc="${m}">${m}</button>`)}</div>
    <button type="button" class="btn ghost" data-qdb-them>+ Thêm văn bản</button>
    ${!rows.length ? html`<p class="hint">Không có văn bản nào khớp bộ lọc.</p>` : ''}
    ${Object.keys(groups).map((g) => html`<h3 class="qdb-g">${g} <small>${groups[g].length}</small></h3>
      <ul class="qdb-list">${groups[g].map((r) => html`<li class="${ttCls(r.trang_thai) === 'old' ? 'is-old' : ''}"><button type="button" data-qdb-k="${r.k}">
        <div class="qdb-h"><b>${r.so || 'Không số'}</b>${r.ngay ? html`<small>${ngayVn(r.ngay)}</small>` : ''}<span class="qdb-tt ${ttCls(r.trang_thai)}">${r.trang_thai}</span></div>
        <div class="qdb-ten">${r.ten}</div>
        <div class="qdb-rel">${r.hl ? html`<span>Hiệu lực từ ${ngayVn(r.hl)}</span>` : ''}${r.thay_boi ? html`<span>→ thay bởi <b>${r.thay_boi}</b></span>` : ''}${r.thay_the.length ? html`<span>thay thế ${r.thay_the.join(', ')}</span>` : ''}${r.sua_cho ? html`<span>sửa đổi, bổ sung ${r.sua_cho}</span>` : ''}${r.sua_doi.length ? html`<span>được sửa đổi bởi <b>${r.sua_doi.join(', ')}</b></span>` : ''}${r.kho.length ? html`<span class="kho">có trong kho</span>` : ''}</div>
        ${r.gc ? html`<div class="qdb-gc">${r.gc}</div>` : ''}
      </button></li>`)}</ul>`)}
  </div>`;
}

function openRow(r, rerender) {
  const isNew = !r;
  r = r || { k: '', so: '', ngay: '', hl: '', ten: '', muc: locMuc || bang.muc[0], trang_thai: '', thay_the: [], sua_cho: '', gc: '', kho: [], sua_doi: [], tu: 'tay' };
  const kho = r.k.startsWith('kho:');
  const body = html`<div class="qdb-form">
    ${!isNew && r.vien_dan ? html`<div class="qdb-vd"><small>Viện dẫn</small><p>${r.vien_dan}</p><button type="button" class="btn ghost" data-qdb-copy>Chép viện dẫn</button></div>` : ''}
    ${r.kho.length ? html`<p class="hint">Trong kho: ${r.kho.map((x) => html`<button type="button" class="linkish" data-qd-open="${x.id}" data-qd-i="0" data-qd-toc="1">${x.ten}</button>`)}</p>` : ''}
    <label class="field"><span>Số, ký hiệu</span><input name="k" value="${kho ? r.so : r.k}" ${isNew ? '' : 'readonly'} placeholder="VD: 381/QĐ-PCPT"></label>
    <label class="field"><span>Tên, trích yếu</span><textarea name="ten" rows="2">${r.ten}</textarea></label>
    <div class="row2"><label class="field"><span>Ngày ban hành</span><input type="date" name="ngay" value="${r.ngay}"></label>
      <label class="field"><span>Hiệu lực từ</span><input type="date" name="hl" value="${r.hl}"></label></div>
    <label class="field"><span>Nhóm</span><select name="muc">${bang.muc.map((m) => html`<option ${m === r.muc ? 'selected' : ''}>${m}</option>`)}</select></label>
    <label class="field"><span>Trạng thái</span><select name="tt"><option value="">Tự tính (${r.trang_thai || 'Đang hiệu lực'})</option>${bang.trang_thai.map((t) => html`<option ${r.da_sua && t === r.trang_thai ? 'selected' : ''}>${t}</option>`)}</select></label>
    <label class="field"><span>Thay thế các văn bản (ký hiệu, cách nhau dấu phẩy)</span><input name="thay_the" value="${r.thay_the.join(', ')}"></label>
    <label class="field"><span>Sửa đổi, bổ sung cho văn bản</span><input name="sua_cho" value="${r.sua_cho}"></label>
    <label class="field"><span>Ghi chú</span><textarea name="gc" rows="2">${r.gc}</textarea></label>
    <div class="qd-nav"><button type="button" class="btn" data-qdb-save>Lưu</button>${!isNew ? html`<button type="button" class="btn ghost" data-qdb-an>Ẩn khỏi bảng</button>` : ''}</div>
  </div>`;
  const sh = openSheet(body.__raw, { title: isNew ? 'Thêm văn bản' : (r.so || r.ten) });
  const root = sh.body;
  bindOpen(root);
  root.querySelector('[data-qdb-copy]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.vien_dan); toast('Đã chép viện dẫn'); } catch (e) { errorToast(e); } });
  const save = async (extra) => {
    const v = (n) => root.querySelector(`[name=${n}]`).value.trim();
    const p = { k: isNew ? v('k') : r.k, ten: v('ten'), ngay: v('ngay'), hl: v('hl'), muc: v('muc'), tt: v('tt'), thay_the: v('thay_the'), sua_cho: v('sua_cho'), gc: v('gc'), ...extra };
    if (!p.k) return toast('Nhập số, ký hiệu văn bản');
    try { await call('qd_bang_luu', p); toast('Đã lưu'); sh.close?.(); loadBang(rerender, true); } catch (e) { errorToast(e); }
  };
  root.querySelector('[data-qdb-save]').addEventListener('click', () => save({}));
  root.querySelector('[data-qdb-an]')?.addEventListener('click', () => save({ an: true }));
}

export function qdView(rerender) {
  const seg = html`<div class="seg qd-che"><button class="${che === 'tra' ? 'on' : ''}" data-qd-che="tra">Tra cứu</button><button class="${che === 'bang' ? 'on' : ''}" data-qd-che="bang">Bảng theo dõi</button></div>`;
  if (che === 'bang') { loadBang(rerender); return html`<div class="qd">${seg}${bangView()}</div>`; }
  loadList(rerender);
  return html`<div class="qd">${seg}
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
  main.querySelectorAll('[data-qd-che]').forEach((b) => b.addEventListener('click', () => { che = b.dataset.qdChe; localStorage.setItem('bnth.qdChe', che); rerender(); }));
  main.querySelectorAll('[data-qdb-loc]').forEach((b) => b.addEventListener('click', () => { loc = b.dataset.qdbLoc; rerender(); }));
  main.querySelectorAll('[data-qdb-muc]').forEach((b) => b.addEventListener('click', () => { locMuc = b.dataset.qdbMuc; rerender(); }));
  main.querySelector('[data-qdb-them]')?.addEventListener('click', () => openRow(null, rerender));
  main.querySelector('[data-qdb-soat]')?.addEventListener('click', () => openSoat(rerender));
  main.querySelectorAll('[data-qdb-k]').forEach((b) => b.addEventListener('click', () => openRow(bang.van_ban.find((r) => r.k === b.dataset.qdbK), rerender)));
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
