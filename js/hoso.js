// Hồ sơ sếp (quá trình công tác, màu tính cách), thẻ phong thủy + thần số học, và tra danh bạ Google (chỉ đọc).
import * as store from './store.js';
import { call } from './api.js';
import { html, fold, today, fmtDate } from './util.js';
import { toast, errorToast } from './ui.js';
import { icon } from './icons.js';
import { phongThuy, thanSoHoc, SO_Y_NGHIA, MAU_TINH_CACH, parseBirth, TINH_CACH_CHI, namTuTen } from './phongthuy.js';
import { hrLineOf } from './danhba_hrms.js';
import { hxLine, hxDetail } from './ketnoi_ui.js';

export const isBoss = (n) => !!n && (n.quan_he === 'Sếp' || /giam doc|truong|pho |chu tich|bi thu|tong giam/.test(' ' + fold(n.chuc_vu) + ' '));

// ---------------- Phong thủy ----------------
const sw = (hex, names) => html`<span class="ft-sw">${hex.map((h) => html`<i style="background:${h}"></i>`)}<em>${names.join(', ')}</em></span>`;

/** Một dòng: "62 tuổi · Giáp Thìn · mệnh Phú Đăng Hỏa". */
export function ptLine(pt) {
  if (!pt) return '';
  return [pt.tuoi ? `${pt.tuoi.duong} tuổi` : '', pt.canChi, 'mệnh ' + pt.menh.ten].filter(Boolean).join(' · ');
}

/** Dải màu ngắn: hợp / nên tránh. */
export function ptColors(pt) {
  if (!pt) return '';
  return html`<div class="ft-mini"><span>Hợp</span>${sw(pt.swatchHop.concat(pt.swatchSinh), pt.mauHop.concat(pt.mauSinh))}<span>Tránh</span>${sw(pt.swatchKy, pt.mauKy)}</div>`;
}

/** Chi tiết phong thủy + thần số học. src = { ngay_sinh, nam_sinh, gioi_tinh, ten }. */
export function ptDetail(src) {
  src = { ...src, nam_sinh: src.nam_sinh || namTuTen(src.ten) };
  const pt = phongThuy(src);
  if (!pt) return html`<p class="hint">Chưa có năm sinh. Thêm ngày sinh (hoặc năm sinh) để xem mệnh, màu hợp, tuổi hợp.</p>`;
  const ts = thanSoHoc(src.ngay_sinh, src.ten);
  const row = (k, v) => html`<div class="ft-row"><dt>${k}</dt><dd>${v}</dd></div>`;
  return html`<dl class="ft">
    ${row('Năm âm lịch', html`<b>${pt.canChi}</b> (${pt.namAm})${pt.tuoi ? ` · ${pt.tuoi.duong} tuổi, ${pt.tuoi.mu} tuổi mụ` : ''}`)}
    ${row('Mệnh', html`<b>${pt.menh.ten}</b> · hành ${pt.hanh} (${pt.menh.nghia})`)}
    ${row('Màu bản mệnh', sw(pt.swatchHop, pt.mauHop))}
    ${row('Màu tương sinh', html`${sw(pt.swatchSinh, pt.mauSinh)} <small>(${pt.hanhSinh} sinh ${pt.hanh}, rất tốt)</small>`)}
    ${row('Màu nên tránh', html`${sw(pt.swatchKy, pt.mauKy)} <small>(${pt.hanhKy} khắc ${pt.hanh})</small>`)}
    ${row('Nghề, lĩnh vực hợp', pt.nghe)}
    ${row('Cây hợp', pt.cay)}
    ${row('Đá, vật phẩm hợp', pt.da)}
    ${row('Con số hợp', pt.so)}
    ${row('Tuổi hợp', `tam hợp ${pt.tamHop.join(', ')} · lục hợp ${pt.lucHop}`)}
    ${row('Tuổi xung', pt.xung.join(', '))}
    ${pt.cung ? row('Cung mệnh', html`<b>${pt.cung.ten}</b> (${pt.cung.hanh}, ${pt.cung.nhom}) · hướng tốt: Sinh khí <b>${pt.cung.huong.sinhKhi}</b>, Thiên y ${pt.cung.huong.thienY}, Diên niên ${pt.cung.huong.dienNien}, Phục vị ${pt.cung.huong.phucVi}`)
      : row('Cung mệnh', html`<small>Cần giới tính để tính cung mệnh và hướng hợp.</small>`)}
    ${ts.chuDao ? row('Số chủ đạo', html`<b>${ts.chuDao}</b> · ${SO_Y_NGHIA[ts.chuDao]}`) : ''}
    ${ts.linhHon ? row('Số linh hồn', html`<b>${ts.linhHon}</b> <small>(mong muốn bên trong)</small>`) : ''}
    ${ts.suMenh ? row('Số sứ mệnh', html`<b>${ts.suMenh}</b> <small>(theo họ tên)</small>`) : ''}
  </dl>
  ${hxDetail(src)}
  ${!pt.exact ? html`<p class="hint">Chỉ biết năm sinh: nếu sinh tháng 1–2 dương lịch (trước Tết) thì có thể thuộc năm âm trước. Thêm ngày sinh để tính đúng${ts.chuDao ? '' : ' và xem số chủ đạo'}.</p>` : ''}
  <p class="hint ft-note">Theo phong thủy, thần số học dân gian: để tham khảo khi chọn quà, chọn màu, không dùng để đánh giá con người.</p>`;
}

// ---------------- Hồ sơ sếp: màu tính cách + quá trình công tác ----------------
const histOf = (id) => store.all('qua_trinh').filter((q) => q.nguoi_id === id).sort((a, b) => (String(a.tu || '') < String(b.tu || '') ? 1 : -1));
const yrs = (tu) => {
  const m = String(tu || '').match(/^(\d{4})(?:-(\d{2}))?/); if (!m) return '';
  const t = today(); const months = (+t.slice(0, 4) - +m[1]) * 12 + (+t.slice(5, 7) - (+m[2] || 1));
  if (months < 1) return 'mới nhận';
  const y = Math.floor(months / 12), mo = months % 12;
  return [y ? y + ' năm' : '', mo ? mo + ' tháng' : ''].filter(Boolean).join(' ');
};

/** Dòng phụ ở đầu hồ sơ: tuổi, năm âm, thời gian giữ chức vụ hiện tại. */
export function headExtra(p) {
  const pt = phongThuy(p);
  const cur = histOf(p.id).find((q) => !q.den);
  const giu = cur && cur.tu ? `giữ chức ${yrs(cur.tu)}` : '';
  const s = [pt ? `${pt.tuoi ? pt.tuoi.duong + ' tuổi · ' : ''}${pt.canChi}` : '', giu].filter(Boolean).join(' · ');
  return s ? html`<p class="pf-sub">${s}</p>` : '';
}

export function bossSections(p) {
  const hist = histOf(p.id);
  const mau = p.mau_tinh_cach || [];
  return html`
    <h4 class="ios-g">Màu tính cách</h4>
    <div class="mt-chips">${Object.entries(MAU_TINH_CACH).map(([k, v]) => html`<button type="button" class="mt-chip ${mau.includes(k) ? 'on' : ''}" data-mt="${k}" style="--c:${v.hex}"><i></i>${k}</button>`)}</div>
    ${mau.length ? mau.map((k) => MAU_TINH_CACH[k] ? html`<div class="mt-tip" style="--c:${MAU_TINH_CACH[k].hex}"><b>${k}:</b> ${MAU_TINH_CACH[k].net}<br><span>Làm việc cùng: ${MAU_TINH_CACH[k].cach}</span></div>` : '') : html`<p class="hint">Chọn một hoặc hai màu gần nhất với tính cách (mô hình 4 màu DISC).</p>`}
    <h4 class="ios-g">Quá trình công tác</h4>
    ${hist.length ? html`<ol class="qt-tl">${hist.map((q) => html`<li><time>${q.tu || '?'} – ${q.den || 'nay'}</time><p><b>${q.chuc_vu}</b>${q.don_vi ? ' · ' + q.don_vi : ''}</p>${q.ghi_chu ? html`<small>${q.ghi_chu}</small>` : ''}<button type="button" class="link pf-del" data-qt-del="${q.id}">xóa</button></li>`)}</ol>` : html`<p class="hint">Chưa có. Thêm từng chặng: năm, chức vụ, đơn vị.</p>`}
    <div class="qt-add">
      <input class="qt-tu" inputmode="numeric" placeholder="Từ (2018)"><input class="qt-den" inputmode="numeric" placeholder="Đến (trống = nay)">
      <input class="qt-cv" placeholder="Chức vụ" value="${hist.length ? '' : p.chuc_vu || ''}"><input class="qt-dv" placeholder="Đơn vị" value="${hist.length ? '' : p.don_vi || ''}">
      <button type="button" class="btn btn-ghost" data-qt-add>＋ Thêm chặng</button>
    </div>`;
}

/** Gắn sự kiện cho các phần trên (trong hộp hồ sơ). */
export function bindBoss(box, p, redraw) {
  box.querySelectorAll('[data-mt]').forEach((b) => (b.onclick = async () => {
    const cur = new Set((store.get('nguoi', p.id) || p).mau_tinh_cach || []);
    cur.has(b.dataset.mt) ? cur.delete(b.dataset.mt) : cur.add(b.dataset.mt);
    try { await store.update('nguoi', p.id, { mau_tinh_cach: [...cur] }); redraw(); } catch (e) { errorToast(e); }
  }));
  box.querySelectorAll('[data-qt-del]').forEach((b) => (b.onclick = async () => {
    const id = b.dataset.qtDel; await store.archive('qua_trinh', id).catch(errorToast);
    toast('Đã xóa chặng (lưu trữ)', { actionLabel: 'Hoàn tác', onAction: () => store.restore('qua_trinh', id).then(redraw) }); redraw();
  }));
  const add = box.querySelector('[data-qt-add]');
  if (add) add.onclick = async () => {
    // Đọc hết ô nhập trước: mỗi lần lưu, hồ sơ vẽ lại và các ô trống trở lại.
    const v = (c) => box.querySelector(c).value.trim();
    const tu = v('.qt-tu'), den = v('.qt-den'), cv = v('.qt-cv'), dv = v('.qt-dv');
    if (!cv) { toast('Điền chức vụ', { kind: 'error' }); return; }
    try {
      // Thêm chặng "đến nay" mới thì khép chặng đang mở trước đó.
      if (!den) for (const q of histOf(p.id).filter((x) => !x.den && x.tu && tu && x.tu < tu)) await store.update('qua_trinh', q.id, { den: tu });
      await store.createRec('qua_trinh', { nguoi_id: p.id, tu, den, chuc_vu: cv, don_vi: dv });
      if (!den) await store.update('nguoi', p.id, { chuc_vu: cv, ...(dv ? { don_vi: dv } : {}) });
      redraw();
    } catch (e) { errorToast(e); }
  };
}

// ---------------- Tra danh bạ Google (chỉ đọc, không lưu) ----------------
const ggCache = new Map();
let ggTimer = null, ggOpen = null;
const digits = (s) => String(s || '').replace(/\D/g, '');
const tail = (s) => digits(s).slice(-9);

export function findLocal(x) {
  const phones = (x.dien_thoai || []).map(tail).filter((d) => d.length >= 8);
  return store.all('nguoi').find((n) => (phones.length && phones.includes(tail(n.dien_thoai))) || fold(n.ten) === fold(x.ten)) || null;
}

function ggCard(x, i) {
  const pt = phongThuy({ ...x, nam_sinh: x.nam_sinh || namTuTen(x.ten) });
  const local = findLocal(x);
  const b = parseBirth(x.ngay_sinh);
  const priv = maNs(x) || x.cccd || (x.dia_chi || []).length || (x.them || []).length || x.ghi_chu;
  const hr = hrLineOf(x);
  return html`<article class="gg-card">
    <div class="gg-top"><span class="pp-av av-blue">${(String(x.ten).trim().split(/\s+/).pop() || '?').charAt(0).toUpperCase()}</span>
      <div class="gg-main"><b>${x.ten}${pt ? html` <span class="gg-cc">${namTuTen(x.ten) ? '' : pt.birth.y + ' '}${pt.canChi}</span>` : ''}</b><small>${[x.chuc_vu, x.don_vi, x.cong_ty].filter(Boolean).join(' · ')}</small>
        ${pt ? html`<small class="gg-pt">${[pt.tuoi ? pt.tuoi.duong + ' tuổi' : '', 'mệnh ' + pt.menh.ten + (pt.menh.ten.endsWith(pt.hanh) ? '' : ' (' + pt.hanh + ')')].filter(Boolean).join(' · ')}</small>` : b.m ? html`<small class="gg-pt">Sinh nhật ${b.d}/${b.m}</small>` : ''}
        ${hr ? html`<small class="gg-pt">${hr}</small>` : ''}</div></div>
    ${pt ? ptColors(pt) : ''}
    ${pt ? hxLine(x) : ''}
    ${pt && TINH_CACH_CHI[pt.chi] ? html`<p class="gg-tc"><span>Tính cách · tuổi ${pt.chi}</span>${TINH_CACH_CHI[pt.chi]}</p>` : ''}
    <div class="gg-acts">
      ${(x.dien_thoai || []).slice(0, 2).map((d) => html`<a class="btn btn-ghost sm" href="tel:${digits(d)}">${icon('phone')} ${d}</a>`)}
      ${(x.email || []).slice(0, 1).map((e) => html`<a class="btn btn-ghost sm" href="mailto:${e}">${e}</a>`)}
    </div>
    <div class="gg-acts">
      ${pt ? html`<button type="button" class="btn btn-ghost sm" data-gg-pt="${i}">Phong thủy</button>` : ''}
      ${priv ? html`<button type="button" class="btn btn-ghost sm" data-gg-priv="${i}">Thông tin riêng</button>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn ${local ? 'btn-ghost' : 'btn-primary'} sm" data-gg-save="${i}">${local ? 'Cập nhật Người quen' : '＋ Lưu về Người quen'}</button>
    </div>
    <div class="gg-more" data-gg-box="${i}" hidden></div>
  </article>`;
}

const maNs = (x) => x.ma_ns || (/^[\d\s.-]{5,}$/.test(String(x.ten_goi || '')) ? String(x.ten_goi).replace(/\s/g, '') : '');

function privHtml(x) {
  return html`<dl class="ft">
    ${x.ngay_sinh ? html`<div class="ft-row"><dt>Ngày sinh</dt><dd>${/^\d{4}-/.test(x.ngay_sinh) ? fmtDate(x.ngay_sinh, true) : x.ngay_sinh.replace(/^--/, '')}</dd></div>` : ''}
    ${maNs(x) ? html`<div class="ft-row"><dt>Số hiệu nhân sự</dt><dd>${maNs(x)}</dd></div>` : ''}
    ${x.cccd ? html`<div class="ft-row"><dt>CCCD</dt><dd>${x.cccd}</dd></div>` : ''}
    ${(x.dia_chi || []).map((a) => html`<div class="ft-row"><dt>Địa chỉ</dt><dd>${a}</dd></div>`)}
    ${(x.them || []).map((t) => html`<div class="ft-row"><dt>${t.k}</dt><dd>${t.v}</dd></div>`)}
    ${x.ghi_chu ? html`<div class="ft-row"><dt>Ghi chú</dt><dd class="pf-free">${x.ghi_chu}</dd></div>` : ''}
  </dl><p class="hint">Chỉ hiện tại đây, không lưu vào app.</p>`;
}

/** Lưu (hoặc cập nhật) người từ danh bạ Google vào Người quen: không lấy CCCD, địa chỉ, ghi chú. */
const noiLamViec = (x) => (x.cong_ty && !/^cong ty dien luc phu tho$/.test(fold(x.cong_ty)) ? x.cong_ty : x.don_vi || x.cong_ty || '');

export async function saveContact(x, extra = {}) {
  x = { ...x, don_vi: noiLamViec(x) };
  const b = parseBirth(x.ngay_sinh);
  const birth = b.y && b.m ? { ngay_sinh: x.ngay_sinh } : b.y ? { nam_sinh: b.y } : {};
  const local = findLocal(x);
  if (local) {
    const patch = {};
    if (x.chuc_vu && x.chuc_vu !== local.chuc_vu) patch.chuc_vu = x.chuc_vu;
    if (x.don_vi && x.don_vi !== local.don_vi) patch.don_vi = x.don_vi;
    if (!local.dien_thoai && x.dien_thoai?.[0]) patch.dien_thoai = x.dien_thoai[0];
    if (!local.email && x.email?.[0]) patch.email = x.email[0];
    if (!local.ngay_sinh && !local.nam_sinh) Object.assign(patch, birth);
    if (!local.gioi_tinh && x.gioi_tinh) patch.gioi_tinh = x.gioi_tinh;
    if (!Object.keys(patch).length) { toast('Người quen đã khớp với danh bạ', { kind: 'ok' }); return local.id; }
    await store.update('nguoi', local.id, patch);
    if (patch.chuc_vu) {
      const m = today().slice(0, 7);
      for (const q of store.all('qua_trinh').filter((q) => q.nguoi_id === local.id && !q.den)) await store.update('qua_trinh', q.id, { den: m });
      await store.createRec('qua_trinh', { nguoi_id: local.id, tu: m, chuc_vu: x.chuc_vu, don_vi: x.don_vi || local.don_vi || '', ghi_chu: 'Cập nhật từ danh bạ Google' });
      toast(`Chức vụ mới: ${local.chuc_vu || '?'} → ${x.chuc_vu}. Đã thêm vào quá trình công tác.`, { kind: 'ok' });
    } else toast('Đã cập nhật ' + (local.ten_goi || local.ten), { kind: 'ok' });
    return local.id;
  }
  const rec = await store.createRec('nguoi', {
    ten: x.ten, ten_goi: '', quan_he: extra.quan_he || (x.chuc_vu || (x.nhom || []).some((g) => /dong nghiep|cong ty|evn/.test(fold(g))) ? 'Đồng nghiệp' : 'Khác'),
    chuc_vu: x.chuc_vu || '', don_vi: x.don_vi || '', dien_thoai: x.dien_thoai?.[0] || '', email: x.email?.[0] || '', gioi_tinh: x.gioi_tinh || '', ...birth
  });
  toast('Đã lưu ' + x.ten + ' vào Người quen', { kind: 'ok' });
  return rec?.id;
}

/** Chỗ giữ trong trang Tìm; kết quả nạp sau (gọi máy chủ). */
export function ggSection(q) {
  q = String(q || '').trim();
  if (q.length < 3) return '';
  return html`<section class="gg gg-top" data-gg-q="${q}" hidden><h4 class="ios-g">${icon('user')} Danh bạ Google</h4><div class="gg-body"><p class="hint">Đang tra danh bạ…</p></div></section>`;
}

export function bindGg(root, openPerson) {
  const sec = root.querySelector('[data-gg-q]'); if (!sec) return;
  const q = sec.dataset.ggQ;
  const body = sec.querySelector('.gg-body');
  const show = (r) => {
    if (r.error) { sec.hidden = false; body.innerHTML = html`<p class="hint">${r.error}</p>`.__raw; return; }
    if (!r.items.length) { sec.hidden = true; return; }
    sec.hidden = false;
    const more = r.items.length - 3;
    const note = r.nhanh ? 'Kết quả nhanh từ danh sách HRMS trong Bộ não · đang lấy số điện thoại từ Google…'
      : r.loi_gg ? 'Kết quả từ danh sách HRMS trong Bộ não. ' + r.loi_gg
      : `Tra trực tiếp ${r.tong} liên hệ trong danh bạ Google${r.luc ? ', bản đọc lúc ' + r.luc.slice(11, 16) : ''}. Không lưu vào app.`;
    body.innerHTML = html`${r.items.slice(0, 3).map(ggCard)}${more > 0 ? html`<div class="gg-rest" hidden>${r.items.slice(3).map((x, k) => ggCard(x, k + 3))}</div><button type="button" class="btn btn-ghost gg-morebtn" data-gg-more>Xem thêm ${more} người</button>` : ''}<p class="hint">${note}</p>`.__raw;
    const mb = body.querySelector('[data-gg-more]');
    if (mb) mb.onclick = () => { body.querySelector('.gg-rest').hidden = false; mb.remove(); };
    body.querySelectorAll('[data-gg-pt],[data-gg-priv]').forEach((bt) => (bt.onclick = () => {
      const i = +(bt.dataset.ggPt ?? bt.dataset.ggPriv), box = body.querySelector(`[data-gg-box="${i}"]`);
      const kind = bt.dataset.ggPt !== undefined ? 'pt' : 'priv';
      if (!box.hidden && box.dataset.kind === kind) { box.hidden = true; return; }
      box.dataset.kind = kind; box.hidden = false;
      box.innerHTML = (kind === 'pt' ? ptDetail(r.items[i]) : privHtml(r.items[i])).__raw;
    }));
    body.querySelectorAll('[data-gg-save]').forEach((bt) => (bt.onclick = async () => {
      bt.disabled = true;
      try { const id = await saveContact(r.items[+bt.dataset.ggSave]); show(r); if (id) openPerson(id); } catch (e) { errorToast(e); bt.disabled = false; }
    }));
  };
  if (ggCache.has(q)) { show(ggCache.get(q)); return; }
  clearTimeout(ggTimer);
  ggOpen = q;
  ggTimer = setTimeout(async () => {
    if (!navigator.onLine) { show({ error: 'Đang ngoại tuyến: không tra được danh bạ Google.' }); return; }
    // Hai đường song song: bản gọn HRMS trong Bộ não (nhanh, hiện ngay) và Google Danh bạ (có số điện thoại, chậm hơn).
    let xong = false;
    const fastP = call('danh_ba_nhanh', { q }).then((d) => d.items || []).catch(() => []);
    fastP.then((items) => { if (!xong && items.length && ggOpen === q && sec.isConnected) show({ items, nhanh: true }); });
    let g;
    try { const d = await call('danh_ba_google', { q }); g = { items: d.items || [], tong: d.tong, luc: d.luc }; }
    catch (e) {
      const m = String(e.message || e);
      g = { error: /CHUA_BAT|People|scope|quyền|permission|LENH_KHONG/i.test(m + (e.code || '')) ? 'Danh bạ Google chưa được bật (cần dán bản mới vào Apps Script và cho phép quyền xem danh bạ).' : 'Không tra được danh bạ Google: ' + m };
    }
    xong = true;
    const r = mergeGg(await fastP, g);
    if (!r.error && !r.loi_gg) ggCache.set(q, r);
    if (ggOpen === q && sec.isConnected) show(r);
  }, 400);
}

/**
 * Ghép kết quả nhanh (bản gọn HRMS) với Google Danh bạ: cùng số hiệu thì lấy thẻ Google (có điện thoại),
 * giữ thứ tự của kết quả nhanh; người chỉ có trong Google (liên hệ riêng) xếp sau.
 */
export function mergeGg(fast, g) {
  fast = fast || [];
  if (g.error) return fast.length ? { items: fast, loi_gg: g.error } : g;
  const used = new Set(), items = [];
  for (const x of fast) {
    const m = g.items.find((y) => !used.has(y) && y.ma_ns && y.ma_ns === x.ma_ns);
    if (m) { used.add(m); items.push({ ...m, them: (m.them || []).length ? m.them : x.them }); } else items.push(x);
  }
  for (const y of g.items) if (!used.has(y)) items.push(y);
  return { items, tong: g.tong, luc: g.luc };
}

/** Tra danh bạ Google cho ô chọn người (có bộ đệm). Lỗi/ngoại tuyến → []. */
export async function ggLookup(q, limit = 5) {
  q = String(q || '').trim();
  if (q.length < 3 || !navigator.onLine) return [];
  const k = 'pick:' + limit + ':' + fold(q);
  if (ggCache.has(k)) return ggCache.get(k);
  try { const d = await call('danh_ba_google', { q, limit }); const r = d.items || []; ggCache.set(k, r); return r; }
  catch (e) { return []; }
}

/** Một dòng nhận diện người trong danh bạ: tên · năm sinh · chức vụ, đơn vị (để phân biệt người trùng tên). */
export function ggLabel(x) {
  const b = parseBirth(x.ngay_sinh);
  return [x.ten, b.y || '', [x.chuc_vu, x.don_vi].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
}

export { relHints } from './quanhe_text.js';
