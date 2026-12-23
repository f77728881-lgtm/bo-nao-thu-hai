// Lịch sử phiên bản của một ghi chú: máy chủ dựng lại từ nhật ký; xem khác gì so với bản hiện tại rồi khôi phục.
import * as store from './store.js';
import { call } from './api.js';
import { html } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';

const CHU = ['tieu_de', 'noi_dung', 'tom_tat'];
const ai = (x) => (x === 'app' ? 'trên app' : /^claude/.test(x) ? 'Claude' : 'tự động');
const gio = (iso) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
const ngay = (iso) => new Date(iso).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });

/** So hai đoạn chữ theo dòng: [[' ' | '-' | '+', dòng]] ('-' chỉ có ở a, '+' chỉ có ở b). */
export function soDong(a, b) {
  const x = String(a || '').split('\n'), y = String(b || '').split('\n'), out = [];
  let d = 0; while (d < x.length && d < y.length && x[d] === y[d]) d++;
  let c = 0; while (c < x.length - d && c < y.length - d && x[x.length - 1 - c] === y[y.length - 1 - c]) c++;
  const p = x.slice(d, x.length - c), q = y.slice(d, y.length - c), giu = (ds) => ds.forEach((l) => out.push([' ', l]));
  giu(x.slice(0, d));
  if (p.length * q.length > 1e6) { p.forEach((l) => out.push(['-', l])); q.forEach((l) => out.push(['+', l])); } // quá dài: coi cả đoạn giữa là đổi
  else {
    const w = q.length + 1, L = new Uint16Array((p.length + 1) * w);
    for (let i = p.length - 1; i >= 0; i--) for (let j = q.length - 1; j >= 0; j--) L[i * w + j] = p[i] === q[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < p.length || j < q.length) {
      if (i < p.length && j < q.length && p[i] === q[j]) { out.push([' ', p[i]]); i++; j++; }
      else if (i < p.length && (j >= q.length || L[(i + 1) * w + j] >= L[i * w + j + 1])) out.push(['-', p[i++]]);
      else out.push(['+', q[j++]]);
    }
  }
  giu(c ? x.slice(-c) : []);
  return out;
}

export async function moPhienBan(id) {
  const box = document.createElement('div'); box.className = 'pb';
  box.innerHTML = '<p class="hint" role="status">Đang lấy các bản cũ…</p>';
  const sheet = openSheet(box, { title: 'Lịch sử phiên bản' });
  // Lần sửa vừa rồi còn đang gửi thì chờ một chút cho đủ.
  for (let i = 0; i < 20 && store.getState().online && store.getState().outbox.some((o) => o.id === id); i++) await new Promise((r) => setTimeout(r, 200));
  let r;
  try { r = await call('phien_ban', { id }); } catch (e) {
    box.innerHTML = html`<p class="empty">${e.code === 'MAT_MANG' ? 'Cần có mạng để xem các bản cũ.' : e.message}</p>`.__raw; return;
  }
  if (sheet.el._closed) return;
  const lietKe = () => {
    let truoc = '';
    box.innerHTML = html`${r.ds.length < 2 ? html`<p class="empty">Ghi chú này chưa sửa lần nào nên chưa có bản cũ.</p>` : html`<p class="hint">Chọn một bản để xem khác gì so với hiện tại. Khôi phục không làm mất bản hiện tại.</p>`}
      <ul class="pb-ds">${r.ds.map((v, i) => { const g = ngay(v.luc), h = g !== truoc ? html`<li class="pb-ngay">${truoc = g}</li>` : ''; const d = r.ds[i + 1] ? soDong(r.ds[i + 1].noi_dung, v.noi_dung) : []; const them = d.filter((x) => x[0] === '+').length, bot = d.filter((x) => x[0] === '-').length;
        return html`${h}<li><button type="button" data-pb="${i}" ${i ? '' : 'disabled'}><b>${gio(v.luc)}</b><span>${!i ? 'Bản hiện tại' : v.viec === 'tao' ? 'Lúc tạo' : v.viec === 'hoan_tac' ? 'Hoàn tác' : v.tieu_de || v.noi_dung.split('\n')[0].slice(0, 60) || '(trống)'}<small>${ai(v.ai)}${them ? ` · thêm ${them} dòng` : ''}${bot ? ` · bớt ${bot} dòng` : ''}${v.thieu ? ' · không đủ chữ' : ''}</small></span></button></li>`; })}</ul>
      ${r.con_nua ? html`<p class="hint">Chỉ hiện các bản gần nhất.</p>` : ''}`.__raw;
  };
  const xem = (i) => {
    const v = r.ds[i], n = store.get('ghi_chu', id) || r.ds[0], d = soDong(v.noi_dung, n.noi_dung), khac = CHU.some((k) => (v[k] || '') !== (n[k] || ''));
    const truong = (k, ten) => ((v[k] || '') !== (n[k] || '') ? html`<p><b>${ten} bản này:</b> ${v[k] || '(trống)'}</p>` : '');
    box.innerHTML = html`<button type="button" class="link" data-pb-ve>‹ Các bản khác</button>
      <h4>Bản lúc ${gio(v.luc)}, ${ngay(v.luc)}</h4>
      ${v.thieu ? html`<p class="ne-bao">Nhật ký cũ không giữ đủ chữ của bản này nên chỉ xem được, không khôi phục được.</p>` : ''}
      ${khac ? html`<p class="pb-chu"><span class="bot">Có ở bản này, nay không còn</span><span class="them">Mới thêm sau bản này</span></p>` : html`<p class="hint">Bản này giống hệt hiện tại.</p>`}
      ${truong('tieu_de', 'Tiêu đề')}${truong('tom_tat', 'Tóm tắt')}
      <div class="pb-so">${d.map(([k, l]) => html`<p class="${k === '-' ? 'bot' : k === '+' ? 'them' : ''}">${k === ' ' ? '' : html`<span class="an">${k === '-' ? 'Có ở bản này: ' : 'Mới thêm: '}</span>`}${l || ' '}</p>`)}</div>
      ${khac && !v.thieu ? html`<div class="form-actions"><button type="button" class="btn btn-primary" data-pb-lay="${i}">Khôi phục bản này</button></div>` : ''}`.__raw;
    sheet.body.scrollTop = 0;
  };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pb],[data-pb-ve],[data-pb-lay]'); if (!b) return;
    if (b.dataset.pb) { xem(+b.dataset.pb); return; }
    if (b.hasAttribute('data-pb-ve')) { lietKe(); return; }
    const n = store.get('ghi_chu', id), v = r.ds[+b.dataset.pbLay]; if (!n) return;
    const lay = (x) => Object.fromEntries(CHU.map((k) => [k, x[k] || ''])), cu = lay(n);
    sheet.close();
    try { await store.update('ghi_chu', id, lay(v), { goc: n }); toast('Đã khôi phục', { kind: 'ok', actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, cu).catch(errorToast) }); } catch (err) { errorToast(err); }
  });
  lietKe();
}
