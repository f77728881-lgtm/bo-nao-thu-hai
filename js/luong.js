// Nhân sự › Lương: máy tính lương tháng theo QĐ 4678/PCPT (tham khảo). Tính cho bất kỳ ai: chọn trong danh bạ hoặc nhập hệ số.
// Quỹ của phòng/đơn vị để trống cho anh nhập; hệ số lương lấy từ bản gọn HRMS, lương cơ sở từ Tham số lương.
import { call, isDemo } from './api.js';
import { html, fold } from './util.js';
import { errorToast } from './ui.js';
import { loadDb } from './danhba_hrms.js';

const MAC_DINH = { hs: '', hs_pc: '', cong: '', N: '22', le: '0', khd: '1', p1: '2,1', p2: '1', p3: '1', at: '0', quy: '', loai_quy: 'hq', tru: '', tong_h: '' };
let q = '', ma = localStorage.getItem('bnth.luongMa') || '', tay = false, kq = null, busy = false, ds = null, opt = { ...MAC_DINH };

const vnd = (n) => (n === undefined || n === null ? '' : Math.round(n).toLocaleString('vi-VN'));
const so = (n) => String(n).replace('.', ',');

function pickList() {
  const w = fold(q.trim()).split(/\s+/).filter(Boolean);
  if (!w.length || !ds) return [];
  return ds.filter((x) => { const s = fold([x.ten, x.ma, x.cd, x.pb, x.dv].join(' ')); return w.every((t) => s.includes(t)); }).slice(0, 8);
}
const pickHtml = () => pickList().map((x) => html`<button type="button" data-lg-ma="${x.ma}"><b>${x.ten}</b><small>${x.cd} · ${x.dv}${x.l ? ` · HS ${so(x.l.hs)}` : ''}</small></button>`);

function form(me) {
  const sel = (name, list) => html`<select id="lg-${name}" name="${name}">${list.map(([v, l]) => html`<option value="${v}" ${String(opt[name]) === String(v) ? 'selected' : ''}>${l}</option>`)}</select>`;
  const o = (name, ph = '', mode = 'decimal') => html`<input id="lg-${name}" name="${name}" inputmode="${mode}" placeholder="${ph}" value="${opt[name]}" autocomplete="off">`;
  const f = (name, nhan, noi, chu = '') => html`<div class="field"><label for="lg-${name}">${nhan}</label>${noi}${chu ? html`<small class="hint">${chu}</small>` : ''}</div>`;
  const cd = kq?.p1_theo_chuc_danh;
  return html`<form class="lg-form" data-lg-form>
    <div class="lg-grid">
      ${f('hs', 'Hệ số lương', o('hs', me?.l ? so(me.l.hs) : 'vd 3,00'), me?.l ? 'Trống = theo danh bạ' : '')}
      ${f('hs_pc', 'Hệ số phụ cấp', o('hs_pc', me?.l ? 'theo danh bạ' : '0'))}
      ${f('p1', 'P1 vị trí công việc', o('p1', '2,1'), cd && cd.khop ? `Theo chức danh: ${so(cd.h)} (${cd.ma})` : '')}
      ${f('p2', 'P2 năng lực', sel('p2', [['1.2', '1,2 (từ 90 điểm)'], ['1.1', '1,1 (75 đến dưới 90)'], ['1', '1,0 (60 đến dưới 75)'], ['0.9', '0,9 (50 đến dưới 60)'], ['0.8', '0,8 (dưới 50)']]))}
      ${f('p3', 'P3 kết quả tháng', o('p3', '1'), '105% nhập 1,05')}
      ${f('khd', 'KHĐ nghĩa vụ hợp đồng', sel('khd', [['1', 'A · 1,0'], ['0.9', 'B · 0,9'], ['0.8', 'C · 0,8'], ['0.7', 'D · 0,7']]))}
      ${f('N', 'Công chế độ', o('N', '22'), 'Tính cả ngày lễ')}
      ${f('le', 'Ngày lễ, phép', o('le', '0'))}
      ${f('cong', 'Công thực tế', o('cong', 'đủ công'))}
      ${f('at', 'An toàn điện', sel('at', [['0', 'Không hưởng'], ['15', '15%'], ['20', '20%']]))}
    </div>
    <h3 class="lg-h">Quỹ lương của phòng, đơn vị</h3>
    <div class="lg-grid">
      ${f('loai_quy', 'Loại quỹ', sel('loai_quy', [['hq', 'Quỹ hiệu quả (đã trừ lương hợp đồng)'], ['tong', 'Tổng quỹ lương tháng']]))}
      ${f('quy', 'Số tiền (đ)', o('quy', 'để trống nếu chưa có', 'numeric'))}
      ${f('tong_h', 'Tổng hệ số ΣH', o('tong_h', kq?.tong_h_danh_ba ? `${so(kq.tong_h_danh_ba)} từ danh bạ` : me ? 'tự cộng từ danh bạ' : 'cần nhập'))}
      <div class="field" data-lg-tru ${opt.loai_quy === 'tong' ? '' : 'hidden'}><label for="lg-tru">Khoản khác trừ khỏi quỹ (đ)</label>${o('tru', 'an toàn điện, thêm giờ…', 'numeric')}</div>
    </div>
    <div class="lg-pair"><button class="btn" type="submit" ${busy ? 'disabled' : ''}>${busy ? 'Đang tính…' : 'Tính lương'}</button><button class="btn ghost" type="button" data-lg-lai>Về mặc định</button></div>
    <details><summary>Tra bảng hệ số P1</summary><div class="lg-pick">${(kq?.bang_p1 || []).map((b) => html`<button type="button" data-lg-p1="${so(b.h)}"><b>${so(b.h)}</b><small>${b.ma} · ${b.mo_ta}</small></button>`)}${kq ? '' : html`<p class="hint">Bấm Tính lương để xem bảng.</p>`}</div></details>
  </form>`;
}

function result() {
  if (!kq) return '';
  const line = (ten, cach, gt) => html`<li><div><b>${ten}</b><small>${cach}</small></div><span>${gt}</span></li>`;
  const n = kq.nhom;
  return html`<section class="lg-res" aria-live="polite">
    <div class="lg-total"><small>${kq.co_quy ? 'Tổng lương tháng' : 'Tổng, chưa có lương hiệu quả'}${kq.nguoi ? ` · ${kq.nguoi.ten}` : ''}</small><b>${vnd(kq.tong)} đ</b>
      <small>Cả tháng về tay ${vnd(kq.ve_tay)} đ, chưa trừ thuế</small></div>
    <ul class="lg-steps">${kq.khoan.map((k) => line(k.ten, `${k.cach} · ${k.can_cu}`, k.gia_tri === null ? '—' : vnd(k.gia_tri)))}</ul>
    <h3>Nhận tiền</h3>
    <ul class="lg-steps">${line('Kỳ 1, ngày 5', 'Tạm ứng 50% lương hợp đồng', vnd(kq.ky_1))}${line('Bảo hiểm', '10,5% × (hệ số + phụ cấp) × lương cơ sở', '−' + vnd(kq.bao_hiem))}${line('Kỳ 2, ngày 20', 'Tổng − kỳ 1 − bảo hiểm', vnd(kq.ky_2))}</ul>
    ${kq.buoc.length ? html`<h3>Quỹ${n.ten ? ` · ${n.ten}` : ''}</h3><ul class="lg-steps">${kq.buoc.map((b) => line(b.ten, b.cach, b.he_so ? so(b.gia_tri) : vnd(b.gia_tri)))}</ul>` : ''}
    ${n.chua_khop || n.thieu_he_so ? html`<p class="hint">${n.chua_khop ? `${n.chua_khop} người có chức danh chưa khớp bảng P1, đang lấy mức mặc định. ` : ''}${n.thieu_he_so ? `${n.thieu_he_so} người chưa có hệ số lương nên chưa trừ vào tổng quỹ. ` : ''}Nhập ΣH nếu anh có số chính xác.</p>` : ''}
    <p class="hint">${kq.ghi_chu.join(' ')}</p>
  </section>`;
}

export function luongView() {
  if (!ds && !isDemo()) loadDb(null).then((d) => { ds = d?.ds || []; document.dispatchEvent(new Event('bnth:luong')); });
  const me = !tay && ds && ma ? ds.find((x) => x.ma === ma) : null;
  return html`<div class="lg">
    <p class="hint">Dự tính theo QĐ 4678/PCPT, để tham khảo.</p>
    <div class="seg" role="group" aria-label="Cách chọn người"><button type="button" data-lg-tay="" class="${tay ? '' : 'on'}" aria-pressed="${!tay}">Chọn người</button><button type="button" data-lg-tay="1" class="${tay ? 'on' : ''}" aria-pressed="${tay}">Nhập hệ số</button></div>
    ${tay ? '' : html`<div class="field"><label for="lg-q">Người cần tính</label><input id="lg-q" data-lg-q placeholder="Gõ tên, số hiệu, chức danh…" value="${q}" autocomplete="off"></div><div class="lg-pick" data-lg-ds>${pickHtml()}</div>`}
    ${me ? html`<p class="lg-me"><b>${me.ten}</b> · ${me.cd} · ${me.pb || me.dv}${me.l ? ` · ${me.l.ng} bậc ${me.l.bac} · HS ${so(me.l.hs)}` : html` · <span class="hr-err">chưa có hệ số lương, nhập tay bên dưới</span>`}</p>` : ''}
    ${me || tay ? form(me) : ''}
    ${result()}
  </div>`;
}

async function compute(rerender) {
  busy = true; rerender();
  try { kq = await call('ns_luong_du_tinh', { ma: tay ? '' : ma, ...opt }); } catch (e) { errorToast(e); } finally { busy = false; rerender(); }
}

export function bindLuong(main, rerender) {
  document.removeEventListener('bnth:luong', rerender);
  document.addEventListener('bnth:luong', rerender, { once: true });
  const qi = main.querySelector('[data-lg-q]');
  qi?.addEventListener('input', () => {
    q = qi.value;
    const box = main.querySelector('[data-lg-ds]');
    box.innerHTML = pickHtml().map((x) => x.__raw).join('');
    bindPick(box, rerender);
  });
  bindPick(main, rerender);
  main.querySelectorAll('[data-lg-tay]').forEach((b) => b.addEventListener('click', () => { tay = !!b.dataset.lgTay; kq = null; rerender(); }));
  const f = main.querySelector('[data-lg-form]');
  if (!f) return;
  const doc = () => { const fd = new FormData(f); Object.keys(opt).forEach((k) => { if (fd.has(k)) opt[k] = String(fd.get(k)).trim(); }); };
  f.addEventListener('submit', (e) => { e.preventDefault(); doc(); compute(rerender); });
  f.quy.addEventListener('input', () => { const s = f.quy.value.replace(/\D/g, ''); f.quy.value = s ? Number(s).toLocaleString('vi-VN') : ''; });
  f.loai_quy.addEventListener('change', () => { f.querySelector('[data-lg-tru]').hidden = f.loai_quy.value !== 'tong'; });
  f.querySelector('[data-lg-lai]').addEventListener('click', () => { opt = { ...MAC_DINH }; kq = null; rerender(); });
  f.querySelectorAll('[data-lg-p1]').forEach((b) => b.addEventListener('click', () => { f.p1.value = b.dataset.lgP1; doc(); compute(rerender); }));
}
function bindPick(root, rerender) {
  root.querySelectorAll('[data-lg-ma]').forEach((b) => b.addEventListener('click', () => {
    ma = b.dataset.lgMa; localStorage.setItem('bnth.luongMa', ma); q = ''; kq = null;
    opt = { ...opt, hs: '', hs_pc: '', tong_h: '' }; // người khác: hệ số và ΣH lấy lại theo danh bạ
    rerender();
  }));
}
