// Văn khấn & lễ cúng: tra theo tiết lễ âm lịch, tự điền ngày, năm, tín chủ; đọc khấn chữ to; nhắc trước ngày lễ.
// Nội dung nằm sẵn trong app (vankhan_data.js), dùng được khi mất mạng. Thông tin tín chủ là một ghi chú của anh (đồng bộ mọi máy).
import * as store from './store.js';
import { html, raw, fold, today } from './util.js';
import { toast, errorToast, openSheet } from './ui.js';
import { icon } from './icons.js';
import { toLunar, lunarInfo, CAN, CHI } from './lunar.js';
import { NHOM, LE, HANH_KHIEN } from './vankhan_data.js';

const TC_TITLE = 'Tín chủ – Văn khấn';
const byId = (id) => LE.find((x) => x.id === id);
const pad = (n) => String(n).padStart(2, '0');
const ymdOf = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const addDays = (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); return ymdOf(new Date(Date.UTC(y, m - 1, d + n))); };
const lunarOf = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return toLunar(d, m, y); };
const canChiNam = (y) => `${CAN[(y + 6) % 10]} ${CHI[(y + 8) % 12]}`;
const THANG = ['', 'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Chạp'];
const thuOf = (ymd) => ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][new Date(ymd + 'T00:00:00Z').getUTCDay()];
const dmy = (ymd) => ymd.slice(8, 10) + '/' + ymd.slice(5, 7);

// ---------------- Ngày lễ ----------------
/** Ngày dương có khớp mốc lễ không: '15' (mỗi tháng), '15/1', 'cuoi_nam' (ngày cuối tháng Chạp), 'thanh_minh'. */
function hit(khi, ymd, L) {
  if (L.leap) return false;
  if (khi === 'cuoi_nam') return L.month === 12 && lunarOf(addDays(ymd, 1)).day === 1;
  if (khi === 'thanh_minh') return ymd.slice(5, 7) === '04' && lunarInfo(ymd).tietKhi === 'Thanh minh' && lunarInfo(addDays(ymd, -1)).tietKhi !== 'Thanh minh';
  const [d, m] = khi.split('/').map(Number);
  return L.day === d && (!m || L.month === m);
}

/** Ngày gần nhất (từ hôm nay) của một lễ; null nếu không gắn ngày. */
export function nextDate(le, from = today(), span = 400) {
  if (!le.khi) return null;
  for (let i = 0; i < span; i++) {
    const ymd = addDays(from, i), L = lunarOf(ymd);
    if (le.khi.some((k) => hit(k, ymd, L))) return ymd;
  }
  return null;
}

/** Các lễ trong n ngày tới: [{ le, ymd, con }] (con = còn bao nhiêu ngày). Mùng 1, Rằm thường chỉ nhắc trước 1 ngày. */
export function upcoming(n = 3, from = today(), { all = false } = {}) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const ymd = addDays(from, i), L = lunarOf(ymd);
    for (const le of LE) {
      if (!le.khi) continue;
      const k = le.khi.find((x) => hit(x, ymd, L)); if (!k) continue;
      if (le.id === 'soc_vong' && ((!all && i > 1) || (L.month === 1 && L.day === 1) || (L.day === 15 && [1, 7, 8].includes(L.month)))) continue; // ngày lễ lớn đã có bài riêng
      out.push({ le, ymd, con: i, ten: le.id === 'soc_vong' ? (L.day === 1 ? `Mùng 1 tháng ${THANG[L.month]}` : `Rằm tháng ${THANG[L.month]}`) : le.ten });
    }
  }
  return out;
}

// ---------------- Tín chủ (ghi chú của anh) ----------------
const tcNote = () => store.all('ghi_chu').find((n) => n.tieu_de === TC_TITLE);
const META_KEYS = ['ho', 'ngu tai', 'dia chi cu'];
export function tinChu() {
  const n = tcNote(); if (!n) return null;
  const tc = { members: [], ho: '', diaChi: '', diaChiCu: '', noteId: n.id };
  String(n.noi_dung || '').split('\n').forEach((line) => {
    const m = line.replace(/^[-*•\s]+/, '').match(/^([^:]{1,30}):\s*(.+)$/); if (!m) return;
    const k = fold(m[1]).trim(), v = m[2].trim();
    if (k === 'ho') tc.ho = v; else if (k === 'ngu tai') tc.diaChi = v; else if (k === 'dia chi cu') tc.diaChiCu = v;
    else if (!META_KEYS.includes(k)) {
      const y = v.match(/^(.*?)[\s,–-]*\(?(\d{4})\)?\s*$/);
      tc.members.push({ vai: m[1].trim(), ten: (y ? y[1] : v).trim(), nam: y ? +y[2] : 0 });
    }
  });
  if (!tc.ho && tc.members[0]) tc.ho = tc.members[0].ten.split(/\s+/)[0];
  return tc;
}
const sinh = (p) => (p.nam ? `, sinh năm ${canChiNam(p.nam)} (${p.nam})` : '');
function tinChuText(tc) {
  if (!tc || !tc.members.length) return '';
  const [a, ...rest] = tc.members;
  return a.ten + sinh(a) + (rest.length ? '; cùng ' + rest.map((p) => `${fold(p.vai) === 'tin chu' ? '' : p.vai.toLowerCase() + ' '}${p.ten}${sinh(p)}`).join('; ') : '');
}

// ---------------- Điền chỗ trống ----------------
const HK_NAME = (row) => ({ hk: row[1].replace(/ Hành Khiển$/, ''), hb: row[2].replace(/ hành binh chi thần$/i, ''), pq: row[3].replace(/ phán quan$/i, '') });
const hkOf = (lunarYear) => HK_NAME(HANH_KHIEN[(lunarYear + 8) % 12]);
const F = (s) => `\u0001${s}\u0002`;

function ctxFor(ymd) {
  const L = lunarOf(ymd);
  return { L, cc: canChiNam(L.year), ccNext: canChiNam(L.year + 1), tc: tinChu(), old: hkOf(L.year), neu: hkOf(L.year + 1), le: lunarInfo(ymd) };
}

export function fillLine(s, c, leId) {
  const { L, tc } = c;
  const thang = L.month === 1 ? 'Giêng' : L.month === 12 ? 'Chạp' : String(L.month);
  const ngay = L.day <= 10 ? 'mùng ' + L.day : String(L.day);
  const who = tinChuText(tc);
  let t = s;
  if (who) t = t.replace(/(Tín chủ \(chúng\) con là|Tín chủ con là|Đệ tử con tên là|Đệ tử con là): \.\.\.\s*Ngụ tại: \.\.\./, (m, a) => `${a}: ${F(who)}. Ngụ tại: ${tc.diaChi ? F(tc.diaChi) : '...'}`);
  if (tc?.ho) t = t.replace(/họ \.\.\./g, `họ ${F(tc.ho)}`);
  if (leId === 'giao_thua') {
    // Giao thừa: lễ vào đêm cuối năm cũ, năm mới là năm sau.
    t = t.replace(/từ năm \.\.\. sang năm \.\.\./, `từ năm ${F(c.cc)} sang năm ${F(c.ccNext)}`)
      .replace(/Giao Thừa năm \.\.\. bước sang năm \.\.\./, `Giao Thừa năm ${F(c.cc)} bước sang năm ${F(c.ccNext)}`)
      .replace(/Cựu Niên Hành Khiển \.\.\., Cựu Hành Binh Chi Thần \.\.\., Cựu Phán Quan \.\.\. \(tra theo năm cũ\)/, `Cựu Niên Hành Khiển ${F(c.old.hk)}, Cựu Hành Binh Chi Thần ${F(c.old.hb)}, Cựu Phán Quan ${F(c.old.pq)}`)
      .replace(/Đương Niên Hành Khiển \.\.\., Đương Niên Hành Binh Chi Thần \.\.\., Đương Niên Phán Quan \.\.\. \(tra theo năm mới\)/, `Đương Niên Hành Khiển ${F(c.neu.hk)}, Đương Niên Hành Binh Chi Thần ${F(c.neu.hb)}, Đương Niên Phán Quan ${F(c.neu.pq)}`);
  }
  t = t.replace(/ngày \.\.\. tháng \.\.\. năm \.\.\./g, `ngày ${F(ngay)} tháng ${F(thang)} năm ${F(c.cc)}`)
    .replace(/ngày \.\.\. tháng (Chạp|7|Giêng) năm \.\.\./g, (m, th) => `ngày ${F(ngay)} tháng ${th} năm ${F(c.cc)}`)
    .replace(/ngày mùng \.\.\. tháng Giêng năm \.\.\./g, `ngày ${F(ngay)} tháng Giêng năm ${F(c.cc)}`)
    .replace(/(tháng [^\s,.]+|Chạp|Giêng) năm \.\.\./g, (m, th) => `${th} năm ${F(c.cc)}`)
    .replace(/chuẩn bị đón năm mới \.\.\./, `chuẩn bị đón năm mới ${F(c.ccNext)}`);
  return t;
}
const toHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\u0001/g, '<mark class="vk-fill">').replace(/\u0002/g, '</mark>').replace(/\.\.\./g, '<span class="vk-blank">…</span>');

// ---------------- Trang ----------------
let openGroup = '';
const nhomTen = (k) => (NHOM.find((x) => x[0] === k) || [, ''])[1];
const parseArg = (arg) => { const [id, d] = String(arg || '').split('@'); return { id, d: /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '' }; };

export function vanKhanView(arg) {
  const { id, d } = parseArg(arg);
  const le = id && byId(id);
  return le ? detailView(le, d) : listView();
}

function lunarHead(ymd) {
  const li = lunarInfo(ymd);
  return `${thuOf(ymd)} ${dmy(ymd)} · âm lịch ${li.label} năm ${li.canChiYear}`;
}

function tcBox() {
  const tc = tinChu();
  return tc && tc.members.length
    ? html`<div class="vk-tc"><span class="vk-tc-ic">${icon('user')}</span><div><small>Tín chủ</small><b>${tc.members[0].ten}${tc.members[0].nam ? ` · ${canChiNam(tc.members[0].nam)}` : ''}</b>
        <small>${tc.members.length > 1 ? `cùng ${tc.members.length - 1} người trong gia đình · ` : ''}họ ${tc.ho}${tc.diaChi ? ' · ' + tc.diaChi : ''}</small></div>
        <button type="button" class="btn btn-ghost sm" data-vk-tc>Sửa</button></div>`
    : html`<div class="vk-tc vk-tc-empty"><div><b>Thêm thông tin tín chủ</b><small>Họ tên, năm sinh của gia đình và nơi ở: bài khấn sẽ tự điền vào chỗ "…".</small></div><button type="button" class="btn btn-primary sm" data-vk-tc>Nhập</button></div>`;
}

function listView() {
  const t = today();
  const next = LE.filter((x) => x.khi).map((le) => ({ le, ymd: nextDate(le, t, 400) })).filter((x) => x.ymd)
    .sort((a, b) => (a.ymd < b.ymd ? -1 : 1));
  const sap = upcoming(60, t, { all: true }).filter((x, i, a) => a.findIndex((y) => y.le.id === x.le.id && y.ymd === x.ymd) === i).slice(0, 4);
  const row = (le) => { const n = next.find((x) => x.le === le); return html`<li><a class="vk-row" href="#/van-khan/${le.id}"><span class="vk-dot"></span><span class="vk-rt"><b>${le.ten}</b><small>${le.phu}${n ? ` · ${dmy(n.ymd)}` : ''}</small></span><span class="ios-chev">›</span></a></li>`; };
  return html`<div class="vk">
    <header class="vk-hero"><div class="vk-orn">✦ ❁ ✦</div><h1>Văn khấn & Lễ cúng</h1><p>${lunarHead(t)}</p></header>
    ${tcBox()}
    ${sap.length ? html`<h4 class="vk-g">Sắp tới</h4><div class="vk-soon">${sap.map((x) => html`<a class="vk-soon-c" href="#/van-khan/${x.le.id}@${x.ymd}"><em>${x.con === 0 ? 'Hôm nay' : x.con === 1 ? 'Ngày mai' : `còn ${x.con} ngày`}</em><b>${x.ten}</b><small>${thuOf(x.ymd)} ${dmy(x.ymd)}</small></a>`)}</div>` : ''}
    ${NHOM.map(([k, ten]) => { const ls = LE.filter((x) => x.nhom === k); return html`<details class="vk-grp" data-vk-grp="${k}" ${openGroup === k || k === 'nha' ? 'open' : ''}><summary><span>${ten}</span><small>${ls.length}</small></summary><ul class="vk-list">${ls.map(row)}</ul></details>`; })}
    <p class="vk-foot">Lễ bạc tâm thành · nội dung theo cẩm nang của anh và phong tục phổ biến miền Bắc, để tham khảo.</p>
  </div>`;
}

function detailView(le, d) {
  const ymd = d || nextDate(le) || today();
  const c = ctxFor(ymd);
  const tc = c.tc;
  const tinhMoc = le.tinh_moc ? html`<section class="vk-card"><h3>Tính các mốc lễ</h3>
      <div class="vk-moc-in"><label>Người mất<input type="text" data-moc-ten placeholder="vd: ông Phùng Văn A"></label><label>Ngày mất (dương lịch)<input type="date" data-moc-ngay></label></div>
      <div data-moc-out><p class="hint">Nhập ngày mất để xem ngày 3, 49, 100 ngày, giỗ đầu, giỗ hết.</p></div></section>` : '';
  const hk = le.hanh_khien ? html`<section class="vk-card"><h3>Hành Khiển, Hành Binh, Phán Quan theo năm</h3>
      <table class="vk-hk"><thead><tr><th>Năm</th><th>Hành Khiển</th><th>Hành Binh</th><th>Phán Quan</th></tr></thead><tbody>${HANH_KHIEN.map((r) => { const cur = r[0] === CHI[(c.L.year + 8) % 12], nx = r[0] === CHI[(c.L.year + 9) % 12]; return html`<tr class="${cur ? 'vk-old' : nx ? 'vk-new' : ''}"><td>${r[0]}${cur ? html`<small>năm cũ</small>` : nx ? html`<small>năm mới</small>` : ''}</td><td>${HK_NAME(r).hk}</td><td>${HK_NAME(r).hb}</td><td>${HK_NAME(r).pq}</td></tr>`; })}</tbody></table></section>` : '';
  return html`<div class="vk vk-detail">
    <a class="vk-back" href="#/van-khan">‹ Văn khấn</a>
    <header class="vk-hero sm"><div class="vk-orn">✦ ❁ ✦</div><h1>${le.ten}</h1><p>${le.phu}</p><small class="vk-nhom">${nhomTen(le.nhom)}</small></header>
    ${le.bai.length ? html`<div class="vk-date"><label>Ngày cúng <input type="date" value="${ymd}" data-vk-date></label><span>${lunarHead(ymd)}</span></div>
      ${!tc ? html`<p class="hint vk-warn">Chưa có thông tin tín chủ: <button class="link" data-vk-tc>nhập một lần</button> để bài khấn tự điền họ tên, năm sinh, nơi ở.</p>` : ''}` : ''}
    ${le.muc.map((m) => html`<section class="vk-card"><h3>${m.t}</h3><ul class="vk-ul">${m.ds.map((x) => html`<li>${x}</li>`)}</ul></section>`)}
    ${hk}${tinhMoc}
    ${le.bai.map((b, i) => html`<section class="vk-card vk-bai"><div class="vk-bai-h"><h3>${b.t}</h3><span class="spacer"></span>
        <button type="button" class="btn btn-ghost sm" data-vk-copy="${i}">Chép</button><button type="button" class="btn btn-primary sm" data-vk-read="${i}">${icon('book')} Đọc khấn</button></div>
      <div class="vk-text">${b.ds.map((x) => html`<p>${raw(toHtml(fillLine(x, c, le.id)))}</p>`)}</div></section>`)}
    ${le.bai.length ? html`<p class="vk-foot"><mark class="vk-fill">Chữ tô vàng</mark> là phần app tự điền · <span class="vk-blank">…</span> là chỗ anh tự đọc theo hoàn cảnh.</p>` : ''}
  </div>`;
}

// ---------------- Tương tác ----------------
export function bindVanKhan(root, rerender) {
  root.querySelectorAll('[data-vk-grp]').forEach((d) => d.addEventListener('toggle', () => { if (d.open) openGroup = d.dataset.vkGrp; }));
  root.querySelectorAll('[data-vk-tc]').forEach((b) => (b.onclick = () => editTinChu(rerender)));
  const di = root.querySelector('[data-vk-date]');
  if (di) di.onchange = () => { const { id } = parseArg(location.hash.split('/')[2]); if (di.value) location.hash = `#/van-khan/${id}@${di.value}`; };
  const cur = () => { const { id, d } = parseArg(location.hash.split('/')[2]); const le = byId(id); return { le, c: ctxFor(d || nextDate(le) || today()) }; };
  root.querySelectorAll('[data-vk-copy]').forEach((b) => (b.onclick = async () => {
    const { le, c } = cur(); const txt = le.bai[+b.dataset.vkCopy].ds.map((x) => fillLine(x, c, le.id).replace(/[\u0001\u0002]/g, '')).join('\n\n');
    try { await navigator.clipboard.writeText(txt); toast('Đã chép bài khấn', { kind: 'ok' }); } catch (e) { errorToast(e); }
  }));
  root.querySelectorAll('[data-vk-read]').forEach((b) => (b.onclick = () => { const { le, c } = cur(); reader(le.bai[+b.dataset.vkRead], c, le.id); }));
  const mi = root.querySelector('[data-moc-ngay]');
  if (mi) { const run = () => mocOut(root); mi.onchange = run; root.querySelector('[data-moc-ten]').oninput = run; }
}

/** Đọc khấn: toàn màn hình, chữ to, giữ màn hình sáng. */
async function reader(b, c, leId) {
  let size = +(localStorage.getItem('bnth.vk.size') || 24), lock = null;
  const el = document.createElement('div');
  el.className = 'vk-reader';
  el.innerHTML = html`<div class="vk-rd-bar"><button type="button" data-x aria-label="Đóng">✕</button><b>${b.t}</b><span class="spacer"></span><button type="button" data-s="-1" aria-label="Chữ nhỏ hơn">A−</button><button type="button" data-s="1" aria-label="Chữ to hơn">A+</button></div>
    <div class="vk-rd-body"><div class="vk-orn">✦ ❁ ✦</div>${b.ds.map((x) => html`<p>${raw(toHtml(fillLine(x, c, leId)))}</p>`)}<div class="vk-orn">✦</div></div>`.__raw;
  const body = el.querySelector('.vk-rd-body');
  const apply = () => { body.style.fontSize = size + 'px'; localStorage.setItem('bnth.vk.size', size); };
  apply();
  document.body.appendChild(el);
  document.body.classList.add('vk-reading');
  try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* máy không hỗ trợ */ }
  const close = () => { lock?.release?.().catch(() => {}); el.remove(); document.body.classList.remove('vk-reading'); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  el.querySelector('[data-x]').onclick = close;
  el.querySelectorAll('[data-s]').forEach((x) => (x.onclick = () => { size = Math.max(16, Math.min(44, size + 2 * +x.dataset.s)); apply(); }));
}

/** Sửa thông tin tín chủ: lưu thành một ghi chú (đồng bộ các máy). */
function editTinChu(rerender) {
  const n = tcNote();
  const mau = 'Tín chủ: Nguyễn Văn A - 1985\nVợ: Trần Thị B - 1987\nCon trai: Nguyễn Văn C - 2012\nHọ: Nguyễn\nNgụ tại: số nhà …, phường …, tỉnh …';
  const wrap = document.createElement('div');
  wrap.className = 'vk-tc-edit';
  wrap.innerHTML = html`<p class="hint">Mỗi dòng một người: <b>Vai: Họ tên - năm sinh</b>. Dòng đầu là người đứng khấn. Thêm dòng <b>Họ:</b> (họ nội, dùng cho "chư vị Hương Linh nội ngoại họ …") và <b>Ngụ tại:</b>.</p>
    <textarea rows="10" placeholder="${mau}">${n?.noi_dung || ''}</textarea>
    <div class="form-actions"><span class="spacer"></span><button type="button" class="btn btn-primary" data-save>Lưu</button></div>`.__raw;
  {
    const sh = openSheet(wrap, { title: 'Thông tin tín chủ' });
    wrap.querySelector('[data-save]').onclick = async () => {
      const v = wrap.querySelector('textarea').value.trim(); if (!v) return;
      try {
        if (n) await store.update('ghi_chu', n.id, { noi_dung: v });
        else await store.createRec('ghi_chu', { tieu_de: TC_TITLE, noi_dung: v, nhan: ['#2_Life', 'Văn khấn'] }); // đã xếp vào Tài nguyên, không nằm ở Cần xếp
        sh.close?.(); toast('Đã lưu thông tin tín chủ', { kind: 'ok' }); rerender();
      } catch (e) { errorToast(e); }
    };
  }
}

// ---------------- Mốc lễ sau khi mất ----------------
function solarOfLunar(day, month, lunarYear, from) {
  for (let i = 0; i < 800; i++) { const ymd = addDays(from, i), L = lunarOf(ymd); if (!L.leap && L.year === lunarYear && L.month === month && L.day === day) return ymd; if (L.year > lunarYear) break; }
  return null;
}
export function mocTang(ngayMat) {
  const L = lunarOf(ngayMat);
  const gio = (k) => solarOfLunar(L.day, L.month, L.year + k, addDays(ngayMat, 300 * k)) || solarOfLunar(L.day - 1, L.month, L.year + k, addDays(ngayMat, 300 * k));
  return [
    ['Lễ 3 ngày (mở cửa mả)', addDays(ngayMat, 2), 'nếu an táng muộn thì tính 3 ngày từ ngày an táng'],
    ['Lễ 49 ngày (chung thất)', addDays(ngayMat, 48), ''],
    ['Lễ 100 ngày (tốt khốc)', addDays(ngayMat, 99), ''],
    ['Giỗ đầu (tiểu tường)', gio(1), `ngày ${L.day}/${L.month} âm lịch`],
    ['Giỗ hết (đại tường)', gio(2), `ngày ${L.day}/${L.month} âm lịch`]
  ].filter((x) => x[1]);
}
function mocOut(root) {
  const ngay = root.querySelector('[data-moc-ngay]').value, ten = root.querySelector('[data-moc-ten]').value.trim();
  const out = root.querySelector('[data-moc-out]');
  if (!ngay) return;
  const ls = mocTang(ngay);
  out.innerHTML = html`<ul class="vk-moc">${ls.map(([t, d, g]) => html`<li><b>${t}</b><span>${thuOf(d)} ${dmy(d)}/${d.slice(0, 4)} · âm ${lunarInfo(d).label}</span>${g ? html`<small>${g}</small>` : ''}</li>`)}</ul>
    <p class="hint">Mỗi nhà tính có thể khác 1 ngày (tính từ ngày mất hay ngày an táng): nên hỏi thầy cúng hoặc nhà chùa.</p>
    <button type="button" class="btn btn-ghost" data-moc-add>${icon('calendar')} Thêm các mốc vào lịch</button>`.__raw;
  out.querySelector('[data-moc-add]').onclick = async (e) => {
    e.target.disabled = true;
    try {
      for (const [t, d] of ls) if (d >= today()) await store.createRec('su_kien', { ten: `${t}${ten ? ' – ' + ten : ''}`, bat_dau: d, loai: 'Âm lịch', mo_ta: 'Xem sắm lễ, văn khấn: mục Văn khấn trong app.' });
      toast('Đã thêm các mốc vào lịch', { kind: 'ok' });
    } catch (err) { errorToast(err); e.target.disabled = false; }
  };
}

// ---------------- Tìm, Hôm nay ----------------
/** Từ khóa trong tên lịch/việc → mục hướng dẫn. So khớp CÓ DẤU (giỗ ≠ giờ, chùa ≠ chữa), cả từ, cụ thể trước chung sau. */
const W = (s) => new RegExp('(?:^|[^\\p{L}\\d])(?:' + s + ')(?=$|[^\\p{L}\\d])', 'u');
const LICH_KEYS = [
  [W('cải táng|sang cát|bốc mộ|bốc mả|chuyển mả|chuyển mộ|di dời mộ|di chuyển mộ|xây mộ'), 'cai_tang'],
  [W('49 ngày|100 ngày|chung thất|tốt khốc|giỗ đầu|giỗ hết|đại tường|tiểu tường|đám hiếu|nhà có tang'), 'nha_co_tang'],
  [W('viếng|đám tang|đám ma|phúng viếng|lễ tang|lễ truy điệu|an táng|hỏa táng|đưa tang|tang lễ'), 'vieng_tang'],
  [W('giỗ|cúng giỗ|ngày giỗ'), 'ngay_gio'],
  [W('tảo mộ|thanh minh|chạp mả|thăm mộ|ra mộ'), 'tao_mo'],
  [W('ông công|ông táo|táo quân'), 'ong_tao'],
  [W('tất niên'), 'tat_nien'],
  [W('giao thừa|đêm 30|trừ tịch'), 'giao_thua'],
  [W('hóa vàng|hoá vàng'), 'hoa_vang'],
  [W('rằm tháng giêng|nguyên tiêu'), 'ram_gieng'],
  [W('vu lan|rằm tháng bảy|rằm tháng 7|cúng cô hồn|cúng chúng sinh'), 'vu_lan'],
  [W('trung thu|cơm mới'), 'trung_thu'],
  [W('đoan ngọ|tết diệt sâu bọ'), 'doan_ngo'],
  [W('hàn thực|bánh trôi'), 'han_thuc'],
  [W('ăn tết|về quê ăn tết|tết nguyên đán|mùng 1 tết|mồng 1 tết|chúc tết'), 'mung1_tet'],
  [W('đi chùa|lễ chùa|chùa|lễ đền|đi đền|lễ phủ|đi lễ|dâng hương|dâng sao|giải hạn'), 'le_chua'],
  [W('rằm|mùng 1|mồng 1|mùng một|cúng'), 'soc_vong']
];
export function guideFor(title) {
  const f = ' ' + String(title || '').normalize('NFC').toLowerCase() + ' ';
  const k = LICH_KEYS.find(([re]) => re.test(f));
  return k ? byId(k[1]) : null;
}

/** Kết quả trong ô Tìm: tên lễ, từ khóa (văn khấn rằm, cúng ông Táo, viếng đám tang…). */
export function vkSearch(q) {
  const f = fold(q).replace(/\b(van khan|bai khan|khan|bai cung|cung|le|sam le|kinh)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const generic = /\b(van khan|khan|cung|sam le|kinh|tho cung)\b/.test(fold(q));
  if (!f && !generic) return [];
  const sc = (le) => {
    if (!f) return 1;
    let s = 0;
    if (fold(le.ten).includes(f)) s += 5;
    le.tu_khoa.forEach((k) => { if (f.includes(k) || (f.length >= 3 && k.includes(f))) s += 3; });
    if (fold(le.phu).includes(f)) s += 1;
    if (le.id === 'soc_vong' && /^(ram|mung 1|mung mot)$/.test(f)) s += 6; // "văn khấn rằm" thường là rằm hằng tháng
    return s;
  };
  return LE.map((le) => ({ le, s: sc(le) })).filter((x) => x.s > 0 && (generic || x.s >= 3)).sort((a, b) => b.s - a.s).slice(0, generic && !f ? 6 : 4).map((x) => x.le);
}
export function vkSection(q) {
  const ls = q && q.trim().length >= 2 ? vkSearch(q) : [];
  return ls.length ? html`<section class="vk-sr"><h4 class="ios-g">Văn khấn</h4><ul class="ios-list">${ls.map((le) => html`<li><a class="ios-row" href="#/van-khan/${le.id}"><span class="ios-ic vk-ic">✦</span><span class="ios-t">${le.ten}<small>${le.phu}</small></span><span class="ios-chev">›</span></a></li>`)}</ul></section>` : '';
}

/** Thẻ Hôm nay: lễ âm lịch trong 3 ngày tới + lịch, việc 7 ngày tới có liên quan (viếng, giỗ, cải táng, lễ chùa…). */
export function leCard(gEvents = []) {
  const t = today(), in7 = addDays(t, 7);
  const rows = upcoming(3, t).map((x) => ({ href: `#/van-khan/${x.le.id}@${x.ymd}`, ten: x.ten, sub: `${x.con === 0 ? 'Hôm nay' : x.con === 1 ? 'Ngày mai' : `${thuOf(x.ymd)}, còn ${x.con} ngày`} · xem sắm lễ & văn khấn` }));
  const seen = new Set();
  const plans = [
    ...store.all('su_kien').filter((e) => e.trang_thai !== 'Hủy').map((e) => ({ ten: e.ten, d: String(e.bat_dau || '').slice(0, 10) })),
    ...store.all('viec').filter((v) => v.trang_thai !== 'Xong' && v.han).map((v) => ({ ten: v.ten, d: String(v.han).slice(0, 10) })),
    ...gEvents.map((e) => ({ ten: e.ten || e.summary || '', d: String(e.bat_dau || '').slice(0, 10) }))
  ].filter((x) => x.d >= t && x.d <= in7);
  for (const p of plans) {
    const g = guideFor(p.ten); if (!g || seen.has(p.ten)) continue;
    seen.add(p.ten);
    rows.push({ href: `#/van-khan/${g.id}@${p.d}`, ten: p.ten, sub: `${p.d === t ? 'Hôm nay' : thuOf(p.d) + ' ' + dmy(p.d)} · ${g.id === 'vieng_tang' ? 'lưu ý khi đi viếng' : 'lưu ý & văn khấn: ' + g.ten.toLowerCase()}` });
  }
  if (!rows.length) return '';
  return html`<section class="card vk-today"><h3 class="card-title"><span class="vk-ic">✦</span> Lễ cúng & hiếu sự</h3><ul class="ios-list">${rows.slice(0, 5).map((r) => html`<li><a class="ios-row" href="${r.href}"><span class="ios-t">${r.ten}<small>${r.sub}</small></span><span class="ios-chev">›</span></a></li>`)}</ul></section>`;
}
