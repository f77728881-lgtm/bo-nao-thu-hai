// Xuất và nhập dữ liệu: JSON (đủ mọi bảng), Markdown (ghi chú), ảnh. Nhập luôn có bước xem trước và không tự ghi đè.
import * as store from './store.js';
import { call, isDemo } from './api.js';
import { html, esc } from './util.js';
import { openSheet, toast, TABLE_META } from './ui.js';
import { isLocked } from './lock.js';
import { paraOf, paraName } from './notes.js';
import { fullUrl, khoiPhucAnh } from './photos.js';
import { taoZip, docZip, raMd, tuMd, tenTep, tuJson, chiaLuot } from './tep.js';

const KIN = ['tai_khoan', 'danh_muc', 'ngan_sach_thang', 'giao_dich'];
const LA_ANH = /^\d{4}\/[0-9a-f]{32}$/;
const ANH_DA = 'bnth.anhDaTai', LAN_CUOI = 'bnth.xuatLuc';
const tenBang = (t) => TABLE_META[t]?.plural || store.schema()?.[t]?.label || t;
const TEN = { tieu_de: 'tiêu đề', noi_dung: 'nội dung', tom_tat: 'tóm tắt', nhan: 'nhãn', ten: 'tên', trang_thai: 'trạng thái', han: 'hạn', mo_ta: 'mô tả', ghi_chu: 'ghi chú', du_an_id: 'dự án', linh_vuc_id: 'lĩnh vực', archived: 'lưu trữ', ghim: 'ghim', mau: 'màu', loai: 'loại', anh: 'ảnh', bat_dau: 'bắt đầu', ket_thuc: 'kết thúc', dia_diem: 'địa điểm', nguoi_ids: 'người' };
const tenTruong = (t, k) => TEN[k] || store.schema()?.[t]?.fields?.[k]?.label || k.replace(/_ids?$/, '').replace(/_/g, ' ');
const hai = (n) => String(n).padStart(2, '0');
const ngayTep = () => { const d = new Date(); return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}-${hai(d.getHours())}${hai(d.getMinutes())}`; };
const co = (b) => (b > 1e6 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
const sach = ({ _pending, ...r }) => r;

const st = { ban: false, msg: '', tep: null, kin: true };
let ve = () => {};

const dsAnh = () => {
  const s = new Set();
  Object.values(store.getState().tables).forEach((m) => m.forEach((r) => { (r.anh || []).forEach?.((x) => LA_ANH.test(x) && s.add(x)); if (LA_ANH.test(r.anh_bia || '')) s.add(r.anh_bia); }));
  return [...s].sort();
};
const anhDa = () => { try { return new Set(JSON.parse(localStorage.getItem(ANH_DA) || '[]')); } catch { return new Set(); } };

export function xuatNhapCard() {
  const anh = dsAnh(), da = anhDa(), moi = anh.filter((x) => !da.has(x)).length, luc = localStorage.getItem(LAN_CUOI), khoa = isLocked();
  const nut = (k, l) => html`<button class="btn btn-ghost" data-xn="${k}" ${st.ban ? 'disabled' : ''}>${l}</button>`;
  return html`<section class="card settings">
    <h3 class="card-title">Xuất và nhập dữ liệu</h3>
    <p class="row-meta">Tải về máy này một bản đọc được, không phụ thuộc app.${luc ? ` Lần xuất gần nhất: ${new Date(luc).toLocaleString('vi-VN')}.` : ' Chưa xuất lần nào trên máy này.'}</p>
    <div class="opts">${nut('json', 'Xuất toàn bộ (JSON)')}${nut('md', 'Xuất ghi chú (Markdown)')}
      ${anh.length ? nut('anh', `Tải ${anh.length} ảnh`) : ''}${moi && moi < anh.length ? nut('anhmoi', `Chỉ ${moi} ảnh mới`) : ''}</div>
    <label class="ref-opt"><input type="checkbox" data-xn-kin ${st.kin && !khoa ? 'checked' : ''} ${khoa ? 'disabled' : ''}> Kèm Tài chính trong bản JSON${khoa ? ' (mở khóa mục Tài chính trước)' : ''}</label>
    <div class="opts"><label class="btn btn-ghost ${st.ban ? 'is-off' : ''}">Nhập từ tệp…<input type="file" data-xn-file multiple hidden accept=".json,.md,.markdown,.txt,.zip,application/json,application/zip,text/markdown,text/plain" ${st.ban ? 'disabled' : ''}></label></div>
    ${st.msg ? html`<p class="hint" role="status">${st.msg}</p>` : ''}
    ${st.tep ? html`<div class="opts"><button class="btn btn-primary" data-xn-luu>Lưu tệp ${st.tep.name} (${co(st.tep.size)})</button></div>` : ''}
    <p class="hint">Tệp xuất ra không đặt mật khẩu: ai mở được tệp là đọc được. Nên cất ở chỗ riêng.</p>
  </section>`;
}

const noi = (msg, tep) => { st.msg = msg; if (tep !== undefined) st.tep = tep; ve(); };
async function lam(fn) {
  if (st.ban) return;
  st.ban = true; st.tep = null;
  try { await fn(); } catch (e) { st.msg = 'Chưa xong: ' + (e.message || e); }
  st.ban = false; ve();
}

/** Lấy phần mới nhất trước khi xuất; mất mạng thì vẫn xuất bản trên máy và nói rõ. */
async function moiNhat() {
  noi('Đang lấy dữ liệu mới nhất…');
  await store.sync();
  const s = store.getState();
  const cu = s.error || !s.online;
  return (cu ? ` Chưa nối được máy chủ nên đây là dữ liệu trên máy, đồng bộ lần cuối ${s.lastSync ? new Date(s.lastSync).toLocaleString('vi-VN') : 'chưa rõ'}.` : '') + (s.outbox.length ? ` Có ${s.outbox.length} thay đổi chưa gửi lên máy chủ, đã nằm trong tệp.` : '');
}

async function xuatJson() {
  const luuY = await moiNhat(), s = store.getState(), bang = {};
  const boKin = !st.kin || isLocked();
  for (const t of Object.keys(s.schema || s.tables)) {
    if (boKin && KIN.includes(t)) continue;
    if (s.tables[t]) bang[t] = [...s.tables[t].values()].map(sach);
    else if (s.online) { // bảng app không dùng tới nhưng vẫn có trên máy chủ
      bang[t] = [];
      for (let o = 0, tong = 1; o < tong; o += 1000) { const r = await call('list', { table: t, include_archived: true, limit: 1000, offset: o }); bang[t].push(...r.items); tong = r.total; }
    }
  }
  const n = Object.values(bang).reduce((a, x) => a + x.length, 0);
  const f = new File([JSON.stringify({ ung_dung: 'bo-nao-thu-hai', phien_ban: 1, xuat_luc: new Date().toISOString(), so_ban_ghi: n, bang }, null, 1)], `bo-nao-${ngayTep()}.json`, { type: 'application/json' });
  localStorage.setItem(LAN_CUOI, new Date().toISOString());
  noi(`Đã gói ${n.toLocaleString('vi-VN')} bản ghi, kể cả mục đã lưu trữ${boKin ? ', không có Tài chính' : ''}. Ảnh tải riêng.${luuY}`, f);
}

async function xuatMd() {
  const luuY = await moiNhat(), daCo = new Set(), ds = [];
  store.all('ghi_chu').forEach((n) => {
    const p = paraOf(n), da = store.get('du_an', n.du_an_id), lv = store.get('linh_vuc', n.linh_vuc_id);
    const thu = [paraName(p), p === '@du_an' ? da?.ten : p === '@linh_vuc' ? lv?.ten : ''].filter(Boolean);
    ds.push({ ten: tenTep(thu, n.tieu_de || String(n.noi_dung || '').split('\n').find((x) => x.trim()), '.md', daCo), du_lieu: new TextEncoder().encode(raMd(sach(n), { du_an: da?.ten, linh_vuc: lv?.ten })) });
  });
  const f = new File(taoZip(ds), `ghi-chu-${ngayTep()}.zip`, { type: 'application/zip' });
  localStorage.setItem(LAN_CUOI, new Date().toISOString());
  noi(`Đã gói ${ds.length.toLocaleString('vi-VN')} ghi chú thành tệp .md, xếp theo thư mục PARA. Mở được bằng Obsidian, Notion, Word…${luuY}`, f);
}

async function xuatAnh(chiMoi) {
  const da = anhDa(), ds = dsAnh().filter((x) => !chiMoi || !da.has(x)), ra = [], hong = [];
  let i = 0, xong = 0;
  await Promise.all([1, 2, 3, 4].map(async () => {
    while (i < ds.length) {
      const id = ds[i++];
      try {
        const r = await fetch(fullUrl(id)); if (!r.ok) throw new Error(String(r.status));
        const b = await r.blob(); ra.push({ ten: `anh/${id}.${/jpeg/.test(b.type) ? 'jpg' : /png/.test(b.type) ? 'png' : 'webp'}`, du_lieu: new Uint8Array(await b.arrayBuffer()) });
      } catch { hong.push(id); }
      if (++xong % 5 === 0) noi(`Đang tải ảnh ${xong}/${ds.length}…`);
    }
  }));
  if (!ra.length) throw new Error('Không tải được ảnh nào. Kiểm tra mạng rồi thử lại.');
  const f = new File(taoZip(ra.sort((a, b) => (a.ten < b.ten ? -1 : 1))), `anh-bo-nao-${ngayTep()}.zip`, { type: 'application/zip' });
  f.daTai = ra.map((x) => x.ten.slice(4).replace(/\.\w+$/, ''));
  noi(`Đã gói ${ra.length} ảnh.${hong.length ? ` ${hong.length} ảnh không tải được, lần sau bấm lại sẽ lấy bù.` : ''} Nhập lại tệp này khi cần khôi phục ảnh.`, f);
}

async function luuTep(f) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (ios && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; throw e; }
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
  }
  // Chỉ coi là đã tải khi người dùng đã lưu tệp.
  if (f.daTai) localStorage.setItem(ANH_DA, JSON.stringify([...new Set([...anhDa(), ...f.daTai])]));
}

// ---------------- Nhập ----------------
const giaiNen = async (u8) => {
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt này chưa giải nén được tệp zip kiểu này. Giải nén trước rồi chọn các tệp .md.');
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
};
async function docTep(files) {
  const rows = [], anh = [], bo = [], chu = (u) => new TextDecoder().decode(u);
  const mot = async (ten, lay) => {
    const a = ten.match(/(\d{4}\/[0-9a-f]{32})\.(webp|jpg|png)$/);
    if (a) anh.push({ id: a[1], loai: a[2] === 'jpg' ? 'image/jpeg' : 'image/' + a[2], lay });
    else if (/\.json$/i.test(ten)) rows.push(...tuJson(chu(await lay())));
    else if (/\.(md|markdown|txt)$/i.test(ten)) rows.push({ bang: 'ghi_chu', rec: tuMd(ten, chu(await lay())) });
    else bo.push(ten);
  };
  for (const f of files) {
    const u8 = new Uint8Array(await f.arrayBuffer());
    if (/\.zip$/i.test(f.name)) for (const x of await docZip(u8, giaiNen)) await mot(x.ten, x.lay);
    else await mot(f.name, async () => u8);
  }
  return { rows, anh, bo };
}
async function gui(buoc, rows, them, tien) {
  const g = { moi: 0, giong: 0, khac: 0, da_them: 0, da_sua: 0, da_noi: 0, ds_moi: [], ds_khac: [], loi: [], thieu_noi: [] };
  let xong = 0;
  for (const luot of chiaLuot(rows)) {
    const r = await call('nhap_du_lieu', { buoc, rows: luot, ...them });
    Object.keys(g).forEach((k) => { g[k] = Array.isArray(g[k]) ? g[k].concat(r[k]) : g[k] + r[k]; });
    tien?.(xong += luot.length, rows.length);
  }
  return g;
}

async function nhap(files) {
  const box = document.createElement('div'); box.className = 'nhap-tep';
  const sheet = openSheet(box, { title: 'Nhập từ tệp' });
  const bao = (t) => { box.innerHTML = `<p class="hint" role="status">${esc(t)}</p>`; };
  const tien = (viec) => (a, b) => bao(`${viec} ${a.toLocaleString('vi-VN')}/${b.toLocaleString('vi-VN')}…`);
  try {
    bao('Đang đọc tệp…');
    const { rows, anh, bo } = await docTep(files);
    if (!rows.length && !anh.length) throw new Error('Không thấy dữ liệu nhập được trong tệp đã chọn (nhận .json, .md, .zip).');
    const x = await gui('xem', rows, {}, tien('Đang so với dữ liệu trong app'));
    const theoBang = {}; rows.forEach((r) => { theoBang[r.bang] = (theoBang[r.bang] || 0) + 1; });
    box.innerHTML = html`<p>Chưa ghi gì cả. Trong tệp có <b>${rows.length.toLocaleString('vi-VN')}</b> bản ghi${anh.length ? html` và <b>${anh.length}</b> ảnh` : ''}:</p>
      <ul class="nt-dem">
        <li><b>${x.moi}</b> mục mới, app chưa có</li>
        <li><b>${x.giong}</b> mục giống hệt, bỏ qua</li>
        <li><b>${x.khac}</b> mục đã có nhưng nội dung khác</li>
        ${x.loi.length ? html`<li class="nt-loi"><b>${x.loi.length}</b> mục không nhập được</li>` : ''}
      </ul>
      ${x.ds_moi.length ? html`<details><summary>Xem mục mới</summary><ul class="nt-ds">${x.ds_moi.map((r) => html`<li>${r.ten || '(không tên)'}<small>${tenBang(r.bang)}</small></li>`)}${x.moi > x.ds_moi.length ? html`<li><small>và ${x.moi - x.ds_moi.length} mục nữa</small></li>` : ''}</ul></details>` : ''}
      ${x.ds_khac.length ? html`<details open><summary>Xem mục khác nhau</summary><ul class="nt-ds">${x.ds_khac.map((r) => html`<li>${r.ten || '(không tên)'}<small>${tenBang(r.bang)} · khác: ${r.truong.map((k) => tenTruong(r.bang, k)).join(', ')} · ${r.moi_hon === 'tep' ? 'tệp mới hơn' : 'app mới hơn'}</small></li>`)}${x.khac > x.ds_khac.length ? html`<li><small>và ${x.khac - x.ds_khac.length} mục nữa</small></li>` : ''}</ul></details>
        <label class="ref-opt"><input type="checkbox" data-ghi-de> Lấy theo tệp cho ${x.khac} mục khác nhau (không chọn: giữ nguyên bản trong app)</label>` : ''}
      ${x.loi.length ? html`<details><summary>Vì sao không nhập được</summary><ul class="nt-ds">${x.loi.slice(0, 40).map((r) => html`<li>${r.ten || '(không tên)'}<small>${tenBang(r.bang)} · ${r.loi}</small></li>`)}</ul></details>` : ''}
      ${bo.length ? html`<p class="hint">Bỏ qua ${bo.length} tệp không phải dữ liệu của app.</p>` : ''}
      <div class="form-actions"><button class="btn btn-ghost" data-huy>Hủy</button><span class="spacer"></span><button class="btn btn-primary" data-nhap></button></div>`.__raw;
    const nut = box.querySelector('[data-nhap]'), de = box.querySelector('[data-ghi-de]');
    const chu = () => { const n = x.moi + (de?.checked ? x.khac : 0); nut.textContent = n ? `Nhập ${n.toLocaleString('vi-VN')} mục${anh.length ? ` và ${anh.length} ảnh` : ''}` : anh.length ? `Khôi phục ${anh.length} ảnh` : 'Không có gì để nhập'; nut.disabled = !n && !anh.length; };
    chu(); de?.addEventListener('change', chu);
    box.querySelector('[data-huy]').onclick = () => sheet.close();
    nut.onclick = async () => {
      const ghi_de = !!de?.checked;
      try {
        let g = { da_them: 0, da_sua: 0, loi: [], thieu_noi: [] };
        if (x.moi || ghi_de) {
          g = await gui('ghi', rows, { ghi_de }, tien('Đang nhập'));
          // Bản ghi trỏ tới bản nằm ở lượt sau: gửi lại khi các bản kia đã vào.
          let cho = g.thieu_noi.filter((r) => r.tao_lai);
          const noi2 = g.thieu_noi.filter((r) => !r.tao_lai);
          for (let i = 0; cho.length && i < 5; i++) {
            const h = await gui('ghi', cho, {}); g.da_them += h.da_them; g.loi.push(...h.loi); noi2.push(...h.thieu_noi.filter((r) => !r.tao_lai));
            const con = h.thieu_noi.filter((r) => r.tao_lai); if (con.length === cho.length) { con.forEach((r) => g.loi.push({ bang: r.bang, ten: r.rec.ten || r.rec.id, loi: 'thiếu bản ghi mà nó trỏ tới' })); break; } cho = con;
          }
          if (noi2.length) await gui('noi', noi2, {}, tien('Đang nối liên kết'));
        }
        let anhXong = 0, anhCo = 0, anhLoi = 0;
        for (const [i, a] of anh.entries()) {
          if (i % 5 === 0) tien('Đang khôi phục ảnh')(i, anh.length);
          try { (await khoiPhucAnh(a.id, new Blob([await a.lay()], { type: a.loai }))) ? anhXong++ : anhCo++; } catch { anhLoi++; }
        }
        await store.sync();
        box.innerHTML = html`<p><b>Đã nhập xong.</b></p><ul class="nt-dem"><li>Thêm <b>${g.da_them}</b> mục mới</li>${ghi_de ? html`<li>Sửa <b>${g.da_sua}</b> mục theo tệp</li>` : ''}
          ${anh.length ? html`<li>Khôi phục <b>${anhXong}</b> ảnh, ${anhCo} ảnh vẫn còn sẵn${anhLoi ? `, ${anhLoi} ảnh lỗi` : ''}</li>` : ''}${g.loi.length ? html`<li class="nt-loi"><b>${g.loi.length}</b> mục không nhập được: ${g.loi.slice(0, 5).map((r) => `${r.ten} (${r.loi})`).join('; ')}</li>` : ''}</ul>
          <div class="form-actions"><span class="spacer"></span><button class="btn btn-primary" data-xong>Xong</button></div>`.__raw;
        box.querySelector('[data-xong]').onclick = () => sheet.close();
      } catch (e) { box.innerHTML = html`<p class="nt-loi">Dừng giữa chừng: ${e.message || String(e)}</p><p class="hint">Phần đã nhập vẫn còn. Chọn lại đúng tệp này để nhập tiếp, app không tạo trùng.</p>`.__raw; }
    };
  } catch (e) { box.innerHTML = html`<p class="nt-loi">${e.message || String(e)}</p>`.__raw; }
}

export function bindXuatNhap(root, rerender) {
  ve = rerender;
  const viec = { json: xuatJson, md: xuatMd, anh: () => xuatAnh(false), anhmoi: () => xuatAnh(true) };
  root.querySelectorAll('[data-xn]').forEach((b) => b.addEventListener('click', () => {
    if (isDemo() && b.dataset.xn.startsWith('anh')) { toast('Bản demo không có ảnh trên máy chủ.'); return; }
    lam(viec[b.dataset.xn]);
  }));
  root.querySelector('[data-xn-kin]')?.addEventListener('change', (e) => { st.kin = e.target.checked; });
  root.querySelector('[data-xn-file]')?.addEventListener('change', (e) => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) nhap(fs); });
  root.querySelector('[data-xn-luu]')?.addEventListener('click', () => luuTep(st.tep).catch((e) => toast('Chưa lưu được: ' + (e.message || e), { kind: 'error' })));
}
