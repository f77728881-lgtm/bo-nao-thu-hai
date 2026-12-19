// Nhân sự › Tái cơ cấu, sáp nhập: biểu theo mẫu Tổng công ty (đầu mối, cấp phó, lao động tại 01/7/2025 và hiện nay),
// người tăng và sổ biến động cấp phó từ 01/7/2025, mốc danh sách trước hợp nhất (ai còn, ai đã nghỉ, phòng ban → đơn vị).
import { call, isDemo } from './api.js';
import { html } from './util.js';
import { toast, errorToast } from './ui.js';
import { mocPanel, bindMoc } from './danhba_hrms.js';

const KEY = 'bnth.nstcc';
let d = null, loading = false, lastLoad = 0, nhom = 'A';
try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }

async function load(rerender, force) {
  if (isDemo() || loading || (!force && d && Date.now() - lastLoad < 60e3)) return;
  loading = true;
  try {
    d = await call('ns_tai_co_cau', {});
    lastLoad = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* đầy bộ nhớ */ }
    rerender?.();
  } catch (e) { if (!d) errorToast(e); } finally { loading = false; }
}

const dmy = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '…');
const n = (v) => (v === null || v === undefined ? '—' : String(v));
const pm = (v) => (v === null || v === undefined ? '—' : v > 0 ? '+' + v : String(v));
const DM = { phong: 'Khối giúp việc (phòng chuyên môn, Ban QLDA chuyên trách)', don_vi: 'Đơn vị trực thuộc (Điện lực, XN, TT, Hotline)', phong_to_doi: 'Phòng/Tổ/Đội thuộc đơn vị trực thuộc' };
const tsv = (a) => a.map((v) => (v === null || v === undefined ? '' : v)).join('\t');

/** Dòng dán thẳng vào biểu Excel của Tổng công ty (cột C trở đi của dòng CTĐL Phú Thọ). */
function dongDan(b) {
  const cp = Object.fromEntries(b.cap_pho.map((x) => [x.k, x]));
  const dm = Object.fromEntries(b.dau_moi.map((x) => [x.k, x]));
  const k4 = ['pgd', 'A', 'B', 'C'];
  return {
    cap_pho: tsv([...k4.map((k) => cp[k].moc), ...k4.map((k) => cp[k].nay), ...k4.map((k) => cp[k].hieu)]),
    dau_moi: tsv(['', dm.phong.moc, dm.don_vi.moc, dm.phong_to_doi.moc, '', dm.phong.nay, dm.don_vi.nay, dm.phong_to_doi.nay, '', dm.phong.hieu, dm.don_vi.hieu, dm.phong_to_doi.hieu]),
    lao_dong: tsv(['', b.lao_dong.moc, b.lao_dong.nay, b.lao_dong.hieu])
  };
}

export function tccView(rerender) {
  load(rerender);
  if (!d) return html`<p class="empty">Đang tổng hợp…</p>`;
  const b = d.bang, bd = d.bien_dong, t = bd.tang, g = bd.nhom[nhom];
  const head = html`<tr><th></th><th>${dmy(d.moc_ngay)}</th><th>${dmy(d.nay_ngay)}</th><th>±</th></tr>`;
  return html`
    <h4 class="ios-g">Biểu theo mẫu Tổng công ty <small>(TH số liệu SXTG)</small></h4>
    <div class="tcc-wrap"><table class="tcc-t">
      <tbody><tr class="tcc-sec"><td colspan="4">Bảng 01 · Số đầu mối</td></tr>${head}
      ${b.dau_moi.map((x) => html`<tr><td>${DM[x.k]}</td><td>${n(x.moc)}</td><td>${n(x.nay)}</td><td>${pm(x.hieu)}</td></tr>`)}
      <tr class="tcc-sec"><td colspan="4">Số lượng cấp phó</td></tr>${head}
      ${b.cap_pho.map((x) => html`<tr><td>${x.ten}${x.moc_dem !== null && x.moc_dem !== undefined ? html`<small>01/7/2025 chốt theo ${x.moc_nguon || 'số nhập tay'} (DS bàn giao đếm được ${x.moc_dem})</small>` : ''}${x.so_rong !== null ? html`<small>theo QĐ: ${pm(x.so_rong)} (+${x.so_tang}/−${x.so_giam})</small>` : ''}</td><td><button class="link tcc-chot" data-tcc-chot="${x.k}" title="Chốt số tại 01/7/2025">${n(x.moc)}</button></td><td>${n(x.nay)}</td><td><b>${pm(x.hieu)}</b></td></tr>`)}
      <tr class="tcc-sec"><td colspan="4">Lao động (người)</td></tr>${head}
      <tr><td>Tổng số</td><td>${n(b.lao_dong.moc)}</td><td>${n(b.lao_dong.nay)}</td><td><b>${pm(b.lao_dong.hieu)}</b></td></tr>
      <tr><td>Trong đó khối cơ quan Công ty</td><td>${n(b.lao_dong.co_quan_moc)}</td><td>${n(b.lao_dong.co_quan_nay)}</td><td>${pm(b.lao_dong.co_quan_nay - b.lao_dong.co_quan_moc)}</td></tr>
      </tbody></table></div>
    <div class="hr-tools">
      <button class="btn" data-tcc-dan="cap_pho">⧉ Dòng cấp phó</button>
      <button class="btn" data-tcc-dan="dau_moi">⧉ Dòng đầu mối</button>
      <button class="btn" data-tcc-dan="lao_dong">⧉ Dòng lao động</button>
    </div>
    <p class="hr-src">Đếm thẳng theo chức danh: cột ${dmy(d.moc_ngay)} từ danh sách bàn giao khi hợp nhất (phòng của 3 công ty cũ tính riêng; danh sách này không ghi phòng/tổ/đội của đơn vị nên để trống${d.moc_di_ngay ? `; cấp phó không tính ${d.moc_di_ngay} người điều chuyển đi ngay khi hợp nhất` : ''}), cột ${dmy(d.nay_ngay)} từ bản HRMS mới nhất. "Theo QĐ" là cộng dồn quyết định trong sổ bên dưới — lệch với ± khi đổi tên chức danh theo mô hình mới (vd. Đội phó Đội QLĐLKV → Phó Trưởng Điện lực) mà không có quyết định riêng. Phó trưởng Ban QLDA chuyên trách tính vào khối giúp việc theo mẫu. Nút ⧉ chép một dòng số (cách nhau bằng Tab) để dán vào ô cột C của dòng CTĐL Phú Thọ trong biểu.</p>

    <h4 class="ios-g">Người tăng từ ${dmy(bd.tu_ngay)}</h4>
    <ul class="ios-list hr-kv">
      <li><span>Tuyển mới</span><b>${t.tuyen_moi}</b>${t.tiep_nhan ? html`<small>+${t.tiep_nhan} tiếp nhận</small>` : ''}</li>
      <li><span>Điều chuyển nội bộ (lượt)</span><b>${t.dieu_chuyen_noi_bo}</b></li>
      <li><span>Bổ nhiệm mới (lên vị trí cao hơn)</span><b>${t.bo_nhiem_moi}</b></li>
      ${Object.keys(t.theo_ky || {}).map((k) => html`<li><span><small>${k}</small></span><small>tuyển ${t.theo_ky[k].tuyen_moi} · điều chuyển ${t.theo_ky[k].dieu_chuyen_noi_bo} · bổ nhiệm mới ${t.theo_ky[k].bo_nhiem_moi}</small></li>`)}
    </ul>

    <h4 class="ios-g">Giải trình biến động cấp phó</h4>
    <div class="hr-chips">${['A', 'B', 'C'].map((k) => html`<button class="chip ${nhom === k ? 'on' : ''}" data-tcc-nhom="${k}">${bd.nhom[k].ten} ${pm(bd.nhom[k].rong)}</button>`)}</div>
    <p class="hr-src">Mỗi dòng: ±SL | hình thức | vị trí cũ → mới | đơn vị nguồn/đích | thời điểm. Tăng ${g.tang}, giảm ${g.giam}${g.luan_chuyen ? ', luân chuyển ' + g.luan_chuyen : ''}.</p>
    ${g.dong_van_ban.length ? html`<pre class="bc-text tcc-pre">${g.dong_van_ban.join('\n')}</pre>` : html`<p class="empty">Không có biến động.</p>`}
    <div class="hr-tools"><button class="btn" data-tcc-chep="nhom">⧉ Chép nhóm này</button><button class="btn btn-primary" data-tcc-chep="all">⧉ Chép cả báo cáo</button></div>

    ${mocPanel(rerender)}
    <div class="hr-tools"><button class="btn btn-ghost" data-tcc-reload ${loading ? 'disabled' : ''}>↻ Tính lại</button></div>`;
}

async function chep(text, what) {
  try { await navigator.clipboard.writeText(text); toast('Đã chép ' + what, { kind: 'ok' }); } catch (e) { errorToast(e); }
}

export function bindTcc(main, rerender) {
  bindMoc(main, rerender);
  main.querySelectorAll('[data-tcc-nhom]').forEach((b) => b.addEventListener('click', () => { nhom = b.dataset.tccNhom; rerender(); }));
  main.querySelectorAll('[data-tcc-dan]').forEach((b) => b.addEventListener('click', () => { if (d) chep(dongDan(d.bang)[b.dataset.tccDan], 'dòng số — dán vào cột C của dòng CTĐL Phú Thọ'); }));
  main.querySelectorAll('[data-tcc-chep]').forEach((b) => b.addEventListener('click', () => {
    if (!d) return;
    const g = d.bien_dong.nhom[nhom];
    chep(b.dataset.tccChep === 'all' ? d.bien_dong.van_ban : g.ten + ': ' + pm(g.rong) + '\n' + g.dong_van_ban.join('\n'), b.dataset.tccChep === 'all' ? 'báo cáo' : 'nhóm ' + g.ten);
  }));
  main.querySelectorAll('[data-tcc-chot]').forEach((b) => b.addEventListener('click', async () => {
    const x = d?.bang.cap_pho.find((r) => r.k === b.dataset.tccChot); if (!x) return;
    const so = prompt(`${x.ten} tại 01/7/2025 (để trống = đếm theo danh sách bàn giao):`, x.moc_dem !== null && x.moc_dem !== undefined ? x.moc : '');
    if (so === null) return;
    const nguon = so.trim() ? prompt('Nguồn số chốt (vd. Biểu 05):', x.moc_nguon || '') : '';
    if (nguon === null) return;
    try { await call('ns_tcc_chot', { k: x.k, so: so.trim(), nguon }); toast('Đã lưu', { kind: 'ok' }); lastLoad = 0; await load(rerender, true); } catch (e) { errorToast(e); }
  }));
  main.querySelector('[data-tcc-reload]')?.addEventListener('click', () => { lastLoad = 0; load(rerender, true); rerender(); });
}
