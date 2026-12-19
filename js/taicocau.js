// Nhân sự › Tái cơ cấu, sáp nhập: biểu theo mẫu Tổng công ty (đầu mối, cấp phó, lao động tại 01/7/2025 và hiện nay),
// người tăng và sổ biến động cấp phó từ 01/7/2025, mốc danh sách trước hợp nhất (ai còn, ai đã nghỉ, phòng ban → đơn vị).
import { call, isDemo } from './api.js';
import { html } from './util.js';
import { toast, errorToast } from './ui.js';
import { mocPanel, bindMoc } from './danhba_hrms.js';

const KEY = 'bnth.nstcc';
let d = null, gg = null, loading = false, lastLoad = 0, nhom = 'A', moHang = '';
try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }

async function load(rerender, force) {
  if (isDemo() || loading || (!force && d && Date.now() - lastLoad < 60e3)) return;
  loading = true;
  try {
    [d, gg] = await Promise.all([call('ns_tai_co_cau', {}), call('ns_tcc_goc', {})]);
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
      ${b.cap_pho.map((x) => html`<tr><td>${x.ten}${x.moc_dem !== null && x.moc_dem !== undefined ? html`<small>01/7/2025 chốt theo ${x.moc_nguon || 'số nhập tay'} (DS bàn giao đếm được ${x.moc_dem})</small>` : ''}${x.so_rong !== null ? html`<small>${x.goc ? 'giải trình' : 'theo QĐ'}: ${pm(x.so_rong)} (+${x.so_tang}/−${x.so_giam})${x.goc ? ' ✓ khớp' : ''}</small>` : ''}</td><td>${x.goc ? n(x.moc) : html`<button class="link tcc-chot" data-tcc-chot="${x.k}" title="Chốt số tại 01/7/2025">${n(x.moc)}</button>`}</td><td>${n(x.nay)}</td><td><b>${pm(x.hieu)}</b></td></tr>`)}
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

    ${gocView()}

    ${gtView()}

    ${mocPanel(rerender)}
    <div class="hr-tools"><button class="btn btn-ghost" data-tcc-reload ${loading ? 'disabled' : ''}>↻ Tính lại</button></div>`;
}

const NH = { pgd: 'PGĐ Công ty', A: 'Khối giúp việc', B: 'Phó Trưởng đơn vị', C: 'Phó Phòng/Tổ/Đội' };
const NGUON = { qd: '', tay: '✍︎ ', suy_ra: '≈ ', quy_uoc: '' };
function gocView() {
  if (!gg) return '';
  const gt = gg.giai_trinh, goc = gg.goc;
  if (!goc) return html`<h4 class="ios-g">Danh sách gốc cấp phó 01/7/2025</h4>
    <p class="hr-src">Chưa lập. Lập từ danh sách bàn giao: trưởng phòng cũ sau hợp nhất là phó, kế toán trưởng là cấp phó, bỏ người điều chuyển đi ngay khi hợp nhất. Sau đó anh rà theo Biểu 05 rồi chốt.</p>
    <div class="hr-tools"><button class="btn btn-primary" data-tcc-lap>Lập danh sách gốc</button></div>`;
  const lech = gt.hang.filter((h) => h.b05 !== undefined && h.b05 !== null && h.b05 !== h.goc);
  const khongB05 = gt.hang.filter((h) => (h.b05 === undefined || h.b05 === null) && h.goc > 0);
  const ds = goc.ds, g = gt.nhom[nhom];
  const nguoi = (h) => ds.filter((x) => x.g === h.g && x.o === h.o);
  const hangRow = (h) => html`<li><button class="ios-row tcc-h ${moHang === h.g + '|' + h.o ? 'on' : ''}" data-tcc-hang="${h.g}|${h.o}">
      <span class="ios-t">${NH[h.g]} · ${h.o}</span><span class="tcc-hn">Biểu 05 <b>${h.b05 ?? '—'}</b> · gốc <b class="${h.b05 !== undefined && h.b05 !== h.goc ? 'warn' : ''}">${h.goc}</b></span></button>
    ${moHang === h.g + '|' + h.o ? html`<ul class="tcc-ng">${nguoi(h).map((x) => html`<li><span>${x.t}${x.ns ? ' - ' + x.ns : ''} <small>${x.cd}${x.ghi ? ' · ' + x.ghi : ''}</small></span>
        <button class="link" data-tcc-doi="${x.k}">Đổi</button><button class="link danger" data-tcc-xoa="${x.k}">Bỏ</button></li>`)}
      <li><button class="link" data-tcc-them="${h.g}|${h.o}">+ Thêm người vào ${h.o}</button></li></ul>` : ''}</li>`;
  return html`
    <h4 class="ios-g">Danh sách gốc cấp phó 01/7/2025 ${goc.chot_luc ? html`<small>· đã chốt ${fmtD(goc.chot_luc)}</small>` : html`<small>· chưa chốt</small>`}</h4>
    <ul class="ios-list hr-kv">${['pgd', 'A', 'B', 'C'].map((k) => { const m = gt.nhom[k]; return html`<li><span>${NH[k]}</span><b>${m.goc} → ${m.nay}</b><small>+${m.tang} / −${m.giam} ${m.khop ? '✓' : '✗'}</small></li>`; })}</ul>
    ${lech.length || khongB05.length ? html`<h5 class="hr-sub">Lệch với Biểu 05: ${lech.length + khongB05.length} nơi — chạm để xem người, Bỏ / Đổi / Thêm cho khớp</h5>
      <ul class="ios-list">${lech.concat(khongB05).map(hangRow)}</ul>` : html`<p class="hr-src">✓ Khớp Biểu 05 ở mọi phòng, đơn vị.</p>`}
    <details class="tcc-all"><summary>Xem cả danh sách gốc theo nơi (${ds.length} người)</summary><ul class="ios-list">${gt.hang.filter((h) => h.goc > 0 || h.b05).map(hangRow)}</ul></details>

    <h4 class="ios-g">Cần anh xác nhận lý do <small>(${gt.chua_ro.length})</small></h4>
    ${gt.chua_ro.length ? html`<p class="hr-src">Không tìm thấy quyết định trong tệp biến động 2025, 2026. Gợi ý (≈) suy ra từ chức danh hiện nay — sửa nếu cần rồi Lưu.</p>
      <ul class="ios-list tcc-ly">${gt.chua_ro.map((x) => html`<li><div><b>${x.ten}${x.ns ? ' - ' + x.ns : ''}</b> <small>${NH[x.nhom]}</small><div class="hr-qd-m">${x.cu} → ${x.moi}</div>
        <div class="tcc-ly-r"><input value="${x.ly}" placeholder="Lý do, số QĐ, ngày…" data-tcc-ly-in="${x.k}"><button class="btn" data-tcc-ly="${x.k}">Lưu</button></div></div></li>`)}</ul>` : html`<p class="hr-src">✓ Mọi biến động đều có lý do.</p>`}

    <h4 class="ios-g">Giải trình biến động cấp phó <small>(${dmy(gt.ngay)} → ${dmy(gt.nay_ngay)})</small></h4>
    <div class="hr-chips">${['pgd', 'A', 'B', 'C'].map((k) => html`<button class="chip ${nhom === k ? 'on' : ''}" data-tcc-nhom="${k}">${NH[k]} ${pm(gt.nhom[k].nay - gt.nhom[k].goc)}</button>`)}</div>
    <p class="hr-src">${g.ten}: ${g.goc} + ${g.tang} − ${g.giam} = ${g.nay} ${g.khop ? '✓' : '✗'}. Mỗi dòng: ±1 | lý do (QĐ) | vị trí cũ → mới | họ tên. ≈ suy ra, ✍︎ anh điền.</p>
    ${g.dong.length ? html`<pre class="bc-text tcc-pre">${g.dong.map((x) => (x.dau > 0 ? '+1' : '-1') + ' | ' + NGUON[x.nguon || 'qd'] + (x.ly || 'CHƯA RÕ LÝ DO') + ' | ' + x.cu + ' → ' + x.moi + ' | ' + x.ten + (x.ns ? ' (' + x.ns + ')' : '')).join('\n')}</pre>` : html`<p class="empty">Không có biến động.</p>`}
    <div class="hr-tools"><button class="btn" data-tcc-chep="nhom">⧉ Chép nhóm này</button><button class="btn" data-tcc-chep="all">⧉ Chép cả 4 nhóm</button>
      <button class="btn ${goc.chot_luc ? '' : 'btn-primary'}" data-tcc-chot-goc="${goc.chot_luc ? '0' : '1'}">${goc.chot_luc ? 'Bỏ chốt' : '✓ Chốt danh sách gốc'}</button></div>`;
}
const fmtD = (iso) => dmy(String(iso).slice(0, 10));
let gtMo = '';
function gtView() {
  const g = gg?.gian_tiep; if (!g) return '';
  const LO = { tuyen_moi: 'Tuyển mới/tiếp nhận', tu_truc_tiep: 'Từ LĐ trực tiếp', khac: 'Khác', nghi: 'Nghỉ hưu/thôi việc/chấm dứt', sang_truc_tiep: 'Sang LĐ trực tiếp' };
  const ds = gtMo === 'tang' ? g.ds_tang : gtMo === 'giam' ? g.ds_giam : [];
  return html`
    <h4 class="ios-g">Lao động gián tiếp (BGĐ, 12 phòng, Đảng ủy, Công đoàn) ${g.chot_luc ? html`<small>· mốc đã chốt ${fmtD(g.chot_luc)}</small>` : html`<small>· mốc chưa chốt</small>`}</h4>
    <div class="tcc-wrap"><table class="tcc-t"><tbody>
      <tr><th></th><th>${dmy(g.ngay)}</th><th>${dmy(g.nay_ngay)}</th><th>±</th></tr>
      <tr><td>Tổng số (gồm BGĐ)</td><td>${g.goc}</td><td>${g.nay}</td><td><b>${pm(g.hieu)}</b></td></tr>
      <tr><td><small>Không tính BGĐ</small></td><td>${g.khong_bgd.goc}</td><td>${g.khong_bgd.nay}</td><td>${pm(g.khong_bgd.nay - g.khong_bgd.goc)}</td></tr>
      <tr><td>ĐBLĐ ${g.dbld ? g.dbld.nam : ''} gián tiếp (không gồm BGĐ)${g.dbld?.qd ? html`<small>QĐ ${g.dbld.qd}${g.dbld.ngay ? ' ngày ' + dmy(g.dbld.ngay) : ''}</small>` : ''}</td><td colspan="2"><button class="link" data-tcc-dbld>${g.dbld ? g.dbld.gian_tiep : 'Nhập định biên'}</button></td><td>${g.so_dbld === null ? '' : html`<b>${pm(g.so_dbld)}</b>`}</td></tr>
      <tr class="tcc-sec"><td colspan="4">Tăng ${g.tang.tong}: tuyển mới/tiếp nhận ${g.tang.tuyen_moi} · từ LĐ trực tiếp ${g.tang.tu_truc_tiep} · khác ${g.tang.khac}</td></tr>
      <tr class="tcc-sec"><td colspan="4">Giảm ${g.giam.tong}: nghỉ hưu/thôi việc/chấm dứt ${g.giam.nghi} · sang LĐ trực tiếp ${g.giam.sang_truc_tiep} · khác ${g.giam.khac}</td></tr>
      ${g.phong.map((x) => html`<tr><td><small>${x.o}</small></td><td>${x.goc}</td><td>${x.nay}</td><td>${pm(x.nay - x.goc)}</td></tr>`)}
    </tbody></table></div>
    <p class="hr-src">${g.goc} + ${g.tang.tong} − ${g.giam.tong} = ${g.nay} ${g.khop ? '✓ khớp' : '✗'}. ${g.tom_tat}</p>
    <div class="hr-chips"><button class="chip ${gtMo === 'giam' ? 'on' : ''}" data-tcc-gt="giam">Người giảm ${g.giam.tong}</button><button class="chip ${gtMo === 'tang' ? 'on' : ''}" data-tcc-gt="tang">Người tăng ${g.tang.tong}</button></div>
    ${ds.length ? html`<pre class="bc-text tcc-pre">${ds.map((x) => (gtMo === 'tang' ? '+1' : '-1') + ' | ' + LO[x.loai] + ' | ' + (x.ly || 'CHƯA RÕ LÝ DO') + ' | ' + x.cu + ' → ' + x.moi + ' | ' + x.ten + (x.ns ? ' (' + x.ns + ')' : '')).join('\n')}</pre>` : ''}
    <div class="hr-tools"><button class="btn" data-tcc-gt-dan>⧉ Dòng số (cột C → P)</button><button class="btn" data-tcc-gt-chep>⧉ Chép giải trình từng người</button>
      <button class="btn ${g.chot_luc ? '' : 'btn-primary'}" data-tcc-gt-chot="${g.chot_luc ? '0' : '1'}">${g.chot_luc ? 'Bỏ chốt mốc' : '✓ Chốt mốc 01/7/2025'}</button></div>
    <p class="hr-src">Dòng số dán vào cột C của dòng CTĐL Phú Thọ, sheet "SL lao dong gian tiep". Cột G = lao động gián tiếp hiện nay không tính BGĐ − ĐBLĐ gián tiếp của năm. Định biên giao lại hằng năm: chạm số định biên để nhập năm mới theo quyết định giao.</p>`;
}

async function chep(text, what) {
  try { await navigator.clipboard.writeText(text); toast('Đã chép ' + what, { kind: 'ok' }); } catch (e) { errorToast(e); }
}

export function bindTcc(main, rerender) {
  bindMoc(main, rerender);
  main.querySelectorAll('[data-tcc-nhom]').forEach((b) => b.addEventListener('click', () => { nhom = b.dataset.tccNhom; rerender(); }));
  main.querySelectorAll('[data-tcc-dan]').forEach((b) => b.addEventListener('click', () => { if (d) chep(dongDan(d.bang)[b.dataset.tccDan], 'dòng số — dán vào cột C của dòng CTĐL Phú Thọ'); }));
  main.querySelectorAll('[data-tcc-chep]').forEach((b) => b.addEventListener('click', () => {
    const gt = gg?.giai_trinh; if (!gt) return;
    const one = (k) => { const m = gt.nhom[k]; return m.ten + ': ' + m.goc + ' → ' + m.nay + ' (' + pm(m.nay - m.goc) + ')\n' + m.dong_van_ban.join('\n'); };
    chep(b.dataset.tccChep === 'all' ? ['pgd', 'A', 'B', 'C'].map(one).join('\n\n') : one(nhom), b.dataset.tccChep === 'all' ? 'giải trình 4 nhóm' : 'nhóm ' + gt.nhom[nhom].ten);
  }));
  const goi = async (p, ok) => { try { await call('ns_tcc_goc', p); if (ok) toast(ok, { kind: 'ok' }); lastLoad = 0; await load(rerender, true); } catch (e) { errorToast(e); } };
  main.querySelector('[data-tcc-lap]')?.addEventListener('click', () => goi({ lap: true }, 'Đã lập danh sách gốc'));
  main.querySelectorAll('[data-tcc-hang]').forEach((b) => b.addEventListener('click', () => { moHang = moHang === b.dataset.tccHang ? '' : b.dataset.tccHang; rerender(); }));
  main.querySelectorAll('[data-tcc-xoa]').forEach((b) => b.addEventListener('click', () => { if (confirm('Bỏ người này khỏi danh sách gốc 01/7/2025?')) goi({ sua: { k: b.dataset.tccXoa, xoa: true } }, 'Đã bỏ'); }));
  main.querySelectorAll('[data-tcc-doi]').forEach((b) => b.addEventListener('click', () => {
    const x = gg.goc.ds.find((r) => r.k === b.dataset.tccDoi); if (!x) return;
    const g = prompt('Nhóm: pgd (PGĐ Công ty), A (khối giúp việc), B (Phó Trưởng đơn vị), C (Phó Phòng/Tổ/Đội)', x.g); if (g === null) return;
    const o = prompt('Phòng / đơn vị (đúng tên dòng Biểu 05):', x.o); if (o === null) return;
    goi({ sua: { k: x.k, g: g.trim(), o: o.trim() } }, 'Đã sửa');
  }));
  main.querySelectorAll('[data-tcc-them]').forEach((b) => b.addEventListener('click', () => {
    const [g, o] = b.dataset.tccThem.split('|');
    const t = prompt(`Thêm vào ${o} — họ tên (có thể kèm " - năm sinh"):`); if (!t) return;
    const m = /^(.*?)\s*-\s*(\d{4})$/.exec(t.trim());
    goi({ sua: { them: { t: m ? m[1] : t.trim(), ns: m ? m[2] : '', g, o } } }, 'Đã thêm');
  }));
  main.querySelectorAll('[data-tcc-ly]').forEach((b) => b.addEventListener('click', () => {
    const v = main.querySelector(`[data-tcc-ly-in="${CSS.escape(b.dataset.tccLy)}"]`)?.value || '';
    goi({ ly_do: { k: b.dataset.tccLy, ly: v } }, 'Đã lưu lý do');
  }));
  main.querySelectorAll('[data-tcc-gt]').forEach((b) => b.addEventListener('click', () => { gtMo = gtMo === b.dataset.tccGt ? '' : b.dataset.tccGt; rerender(); }));
  main.querySelector('[data-tcc-gt-dan]')?.addEventListener('click', () => {
    const g = gg?.gian_tiep; if (!g) return;
    chep(tsv([g.dbld ? g.dbld.gian_tiep : '', g.goc, g.nay, g.hieu, g.so_dbld ?? '', g.tang.tong, g.tang.tuyen_moi, g.tang.tu_truc_tiep, g.tang.khac, g.giam.tong, g.giam.nghi, g.giam.sang_truc_tiep, g.giam.khac, g.tom_tat]), 'dòng lao động gián tiếp — dán vào cột C');
  });
  main.querySelector('[data-tcc-dbld]')?.addEventListener('click', () => {
    const c = gg?.gian_tiep?.dbld || {}, y = String(gg?.gian_tiep?.nay_ngay || new Date().toISOString()).slice(0, 4);
    const nam = prompt('Năm định biên:', c.nam || y); if (!nam) return;
    const gt = prompt(`ĐBLĐ ${nam} — LĐ quản lý gián tiếp (người; để trống = xóa năm này):`, c.nam === nam ? c.gian_tiep : ''); if (gt === null) return;
    if (!gt.trim()) { if (confirm('Xóa định biên năm ' + nam + '?')) goi({ dinh_bien: { nam, xoa: true } }, 'Đã xóa'); return; }
    const tong = prompt('Tổng ĐBLĐ SXKD điện và DV phụ trợ (không bắt buộc):', c.nam === nam ? c.tong ?? '' : ''); if (tong === null) return;
    const qd = prompt('Số quyết định giao (vd. 1340/QĐ-EVNNPC):', c.nam === nam ? c.qd || '' : ''); if (qd === null) return;
    const ngay = prompt('Ngày quyết định (YYYY-MM-DD):', c.nam === nam ? c.ngay || '' : ''); if (ngay === null) return;
    goi({ dinh_bien: { nam, gian_tiep: gt.trim(), tong: tong.trim(), qd: qd.trim(), ngay: ngay.trim(), sxkd_khac: c.nam === nam ? c.sxkd_khac : '', dv: c.nam === nam ? c.dv : '', qlda: c.nam === nam ? c.qlda : '' } }, 'Đã lưu định biên ' + nam);
  });
  main.querySelector('[data-tcc-gt-chep]')?.addEventListener('click', () => { const g = gg?.gian_tiep; if (g) chep(g.van_ban, 'giải trình lao động gián tiếp'); });
  main.querySelector('[data-tcc-gt-chot]')?.addEventListener('click', (e) => goi({ gt_chot: e.currentTarget.dataset.tccGtChot === '1' }, e.currentTarget.dataset.tccGtChot === '1' ? 'Đã chốt mốc lao động gián tiếp' : 'Đã bỏ chốt'));
  main.querySelector('[data-tcc-chot-goc]')?.addEventListener('click', (e) => goi({ sua: { chot: e.currentTarget.dataset.tccChotGoc === '1' } }, e.currentTarget.dataset.tccChotGoc === '1' ? 'Đã chốt danh sách gốc' : 'Đã bỏ chốt'));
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
