// Nhân sự › Lương: dự tính tiền lương tháng của một người theo QĐ 4678/PCPT (tham khảo).
// Quỹ đơn vị lấy từ Sổ giao lương (file Cơ cấu), hệ số lương/phụ cấp từ bản gọn HRMS, lương cơ sở từ Tham số lương.
import { call, isDemo } from './api.js';
import { html, fold } from './util.js';
import { errorToast } from './ui.js';
import { loadDb } from './danhba_hrms.js';

let q = '', ma = localStorage.getItem('bnth.luongMa') || '', kq = null, busy = false, ds = null;
let opt = { dot: '', cong: '', N: '22', khd: '1', p1: '', p2: '1', p3: '1', at: '15', co_at: true, bsk: '0', ca_don_vi: false };

const vnd = (n) => (n === undefined || n === null ? '' : Math.round(n).toLocaleString('vi-VN'));
const so = (n) => String(n).replace('.', ',');

function pickList() {
  const w = fold(q.trim()).split(/\s+/).filter(Boolean);
  if (!w.length || !ds) return [];
  return ds.filter((x) => { const s = fold([x.ten, x.ma, x.cd, x.pb, x.dv].join(' ')); return w.every((t) => s.includes(t)); }).slice(0, 8);
}

function form() {
  const p1s = kq?.bang_p1 || [];
  const sel = (name, list) => html`<select name="${name}">${list.map(([v, l]) => html`<option value="${v}" ${String(opt[name]) === String(v) ? 'selected' : ''}>${l}</option>`)}</select>`;
  return html`<form class="lg-form" data-lg-form>
    <div class="lg-grid">
      <div class="field"><label>Đợt giao lương</label>${sel('dot', (kq?.cac_dot || []).slice().reverse().map((d) => [d, d]).concat(kq ? [] : [['', 'Mới nhất']]))}</div>
      <div class="field"><label>Ngày công (ni / N)</label><div class="lg-pair"><input name="cong" inputmode="decimal" placeholder="đủ" value="${opt.cong}"><span>/</span><input name="N" inputmode="numeric" value="${opt.N}"></div></div>
      <div class="field"><label>KHĐ (Phụ lục I)</label>${sel('khd', [['1', 'A · 1,0'], ['0.9', 'B · 0,9'], ['0.8', 'C · 0,8'], ['0.7', 'D · 0,7']])}</div>
      <div class="field"><label>P1 vị trí công việc</label>${sel('p1', [['', kq ? `Tự khớp · ${so(kq.ca_nhan.p1.h)} (${kq.ca_nhan.p1.ma})` : 'Tự khớp theo chức danh']].concat(p1s.map((b) => [b.h, `${b.ma} · ${so(b.h)} — ${b.mo_ta}`])))}</div>
      <div class="field"><label>P2 năng lực</label>${sel('p2', [['1.2', '1,2 (≥ 90 điểm)'], ['1.1', '1,1 (75–90)'], ['1', '1,0 (60–75)'], ['0.9', '0,9 (50–60)'], ['0.8', '0,8 (< 50)']])}</div>
      <div class="field"><label>P3 kết quả tháng</label><input name="p3" inputmode="decimal" value="${opt.p3}"></div>
      <div class="field"><label>An toàn điện (%T)</label><div class="lg-pair"><label class="lg-chk"><input type="checkbox" name="co_at" ${opt.co_at ? 'checked' : ''}> hưởng</label><input name="at" inputmode="decimal" value="${opt.at}"><span>%</span></div></div>
      <div class="field"><label>Khoản bổ sung khác (% quỹ)</label><input name="bsk" inputmode="decimal" value="${opt.bsk}"></div>
    </div>
    <label class="lg-chk"><input type="checkbox" name="ca_don_vi" ${opt.ca_don_vi ? 'checked' : ''}> Xem ước tính cả đơn vị</label>
    <button class="btn" type="submit" ${busy ? 'disabled' : ''}>${busy ? 'Đang tính…' : 'Tính'}</button>
  </form>`;
}

function result() {
  if (!kq) return '';
  const c = kq.ca_nhan, d = kq.don_vi, n = kq.nguoi;
  const line = (ten, x, cc) => html`<li><div><b>${ten}</b><small>${x.cach}${cc ? ' · ' + cc : ''}</small></div><span>${vnd(x.gia_tri)}</span></li>`;
  return html`<section class="lg-res">
    <div class="lg-total"><small>Dự tính lương tháng · ${n.ten}</small><b>${vnd(c.tong)} đ</b>
      <small>${n.cd} · ${n.dv}${n.luong ? ` · ${n.luong.ng} bậc ${n.luong.bac} · HS ${so(n.luong.hs)}` : ' · chưa có hệ số lương'}</small></div>
    <h3>Của người này</h3>
    <ul class="lg-steps">
      ${line('Lương hợp đồng (TLHĐ)', c.tlhd, 'Phụ lục I')}
      ${line('Lương hiệu quả (TLHQ, 3P)', c.tlhq, 'Phụ lục II')}
      ${line('An toàn điện', c.atd, 'Phụ lục III')}
      ${line('Phụ cấp', c.pc, 'Phụ lục V')}
    </ul>
    <h3>Quỹ đơn vị · ${d.ten_giao}</h3>
    <ul class="lg-steps">${kq.buoc.map((b) => html`<li><div><b>${b.ten}</b><small>${b.cach} · ${b.can_cu}</small></div><span>${typeof b.gia_tri === 'number' && b.gia_tri > 1000 ? vnd(b.gia_tri) : so(b.gia_tri)}</span></li>`)}</ul>
    <p class="hint">${d.so_nguoi} người trong danh bạ (định biên giao ${d.dinh_bien || '?'}, lúc giao ${d.ld_luc_giao || '?'}) · lương cơ sở ${vnd(kq.luong_co_so)} đ${d.thieu_he_so ? ` · ${d.thieu_he_so} người chưa có hệ số (lấy bình quân)` : ''}${d.p1_chua_khop ? ` · ${d.p1_chua_khop} người P1 lấy mức mặc định` : ''}.</p>
    ${kq.ca_don_vi ? html`<details class="lg-all" open><summary>Ước tính cả đơn vị (${kq.ca_don_vi.length})</summary><table><tr><th>Họ tên</th><th>Chức danh</th><th>P1</th><th>Ước tính</th></tr>
      ${kq.ca_don_vi.slice().sort((a, b) => b.uoc_tinh - a.uoc_tinh).map((z) => html`<tr class="${z.ma === n.ma ? 'on' : ''}"><td>${z.ten}</td><td>${z.cd}</td><td>${so(z.p1)}${z.khop ? '' : '*'}</td><td>${vnd(z.uoc_tinh)}</td></tr>`)}</table><p class="hint">* P1 mặc định vì chức danh chưa khớp bảng.</p></details>` : ''}
    <details><summary>Giả định đang dùng</summary><ul>${kq.gia_dinh.map((g) => html`<li>${g}</li>`)}</ul></details>
  </section>`;
}

export function luongView() {
  if (!ds && !isDemo()) loadDb(null).then((d) => { ds = d?.ds || []; document.dispatchEvent(new Event('bnth:luong')); });
  const me = ds && ma ? ds.find((x) => x.ma === ma) : null;
  const list = pickList();
  return html`<div class="lg">
    <p class="hint">Dự tính tham khảo theo QĐ 4678/PCPT: quỹ giao quý của đơn vị (Sổ giao lương, file Cơ cấu) → trừ lương hợp đồng, an toàn điện, phụ cấp → chia lương hiệu quả theo P1 × P2 × P3.</p>
    <div class="field"><label>Người cần tính</label><input data-lg-q placeholder="Gõ tên, số hiệu, chức danh…" value="${q}" autocomplete="off"></div>
    <div class="lg-pick">${list.map((x) => html`<button type="button" data-lg-ma="${x.ma}"><b>${x.ten}</b><small>${x.cd} · ${x.dv}${x.l ? ` · HS ${so(x.l.hs)}` : ''}</small></button>`)}</div>
    ${me ? html`<p class="lg-me"><b>${me.ten}</b> · ${me.cd} · ${me.dv}${me.l ? ` · ${me.l.ng} bậc ${me.l.bac} · HS ${so(me.l.hs)}${me.l.pc?.cv ? ` · PCCV ${so(me.l.pc.cv)}` : ''}` : html` · <span class="hr-err">chưa có hệ số lương — bấm Đồng bộ ngay ở mục Danh bạ</span>`}</p>${form()}` : ''}
    ${result()}
  </div>`;
}

async function compute(rerender) {
  busy = true; rerender();
  try {
    const p = { ma, ...opt, at: Number(String(opt.at).replace(',', '.')) / 100, co_at: opt.co_at };
    kq = await call('ns_luong_du_tinh', p);
    if (!opt.dot) opt.dot = kq.dot;
  } catch (e) { errorToast(e); kq = null; } finally { busy = false; rerender(); }
}

export function bindLuong(main, rerender) {
  document.removeEventListener('bnth:luong', rerender);
  document.addEventListener('bnth:luong', rerender, { once: true });
  const qi = main.querySelector('[data-lg-q]');
  qi?.addEventListener('input', () => {
    q = qi.value;
    const box = main.querySelector('.lg-pick');
    box.innerHTML = pickList().map((x) => html`<button type="button" data-lg-ma="${x.ma}"><b>${x.ten}</b><small>${x.cd} · ${x.dv}${x.l ? ` · HS ${so(x.l.hs)}` : ''}</small></button>`.__raw).join('');
    bindPick(box, rerender);
  });
  bindPick(main, rerender);
  const f = main.querySelector('[data-lg-form]');
  f?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    Object.keys(opt).forEach((k) => { if (k === 'co_at' || k === 'ca_don_vi') opt[k] = fd.get(k) === 'on'; else if (fd.has(k)) opt[k] = String(fd.get(k)); });
    compute(rerender);
  });
}
function bindPick(root, rerender) {
  root.querySelectorAll('[data-lg-ma]').forEach((b) => b.addEventListener('click', () => {
    ma = b.dataset.lgMa; localStorage.setItem('bnth.luongMa', ma); q = ''; kq = null; opt.p1 = ''; opt.dot = '';
    compute(rerender);
  }));
}
