// Bản tin tổng hợp qua email: thẻ trên Hôm nay + bài đầy đủ (link nguồn bấm được, ý chưa kiểm chứng hiện nhạt).
import * as store from './store.js';
import { html, raw, esc, today, addDays } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';

const all = () => store.all('ban_tin').sort((a, b) => ((a.ngay || '') + (a.gio || '') < (b.ngay || '') + (b.gio || '') ? 1 : -1));
const CHUA_KC = /\(?\s*Chưa kiểm chứng chéo\s*\)?/gi;

/** Chữ → HTML an toàn: [nguồn](url) thành link mở tab mới; ý chưa kiểm chứng đánh dấu ⚠︎. */
export function richText(s) {
  return String(s || '').split(/\n{2,}/).map((p) => {
    const raw0 = p.trim();
    if (/^\d{1,2}\.\s+\S/.test(raw0) && raw0.length < 90 && !raw0.includes('\n')) return `<h4 class="bt-h">${esc(raw0)}</h4>`;
    let h = esc(raw0);
    h = h.replace(/\[([^\]]{1,200})\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => `<a href="${u.replace(/"/g, '%22')}" target="_blank" rel="noopener noreferrer" class="bt-src">${t}</a>`);
    h = h.replace(CHUA_KC, '<span class="bt-chua" title="Nguồn chưa kiểm chứng chéo">⚠︎ chưa kiểm chứng</span>');
    h = h.replace(/\n/g, '<br>');
    return `<p>${h}</p>`;
  }).join('');
}
const plainPoint = (s) => String(s || '').replace(CHUA_KC, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\(\s*\)/g, '').replace(/\s+([.,;:])/g, '$1').trim();
const chuaKC = (s) => /Chưa kiểm chứng chéo/i.test(String(s || ''));
/** Ý chính: mỗi ý một dòng (bản cũ có thể là mảng). */
export const diemOf = (b) => (Array.isArray(b.diem_chinh) ? b.diem_chinh : String(b.diem_chinh || '').split('\n')).map((x) => x.trim()).filter(Boolean);

/** Toàn văn bỏ phần “1. 2. 3.” và lời chào cuối thư (đã hiện ở khung Điểm chính). */
function thanBai(t) {
  const L = String(t || '').split('\n');
  const h = L.findIndex((l) => /(điều cần nhớ|điểm chính|ý chính|tóm tắt nhanh)/i.test(l) && l.length < 80);
  if (h > 0) return L.slice(0, h).join('\n');
  let i = L.length - 1, sawList = false;
  while (i >= 0) {
    const l = L[i].trim();
    if (!l || /^(trân trọng|thư ký)/i.test(l) || (!sawList && l.length < 40)) { i--; continue; }
    if (/^\d{1,2}[.)]\s+/.test(l)) { sawList = true; i--; continue; }
    break;
  }
  return sawList ? L.slice(0, i + 1).join('\n') : String(t || '');
}

/** Thẻ Hôm nay: bản tin mới nhất trong 2 ngày. */
export function banTinCard() {
  const b = all()[0];
  if (!b || !b.ngay || b.ngay < addDays(today(), -1)) return raw('');
  const diem = diemOf(b).slice(0, 3);
  return html`<section class="card bt-card ${b.da_doc ? 'read' : ''}" data-open="ban_tin/${b.id}" tabindex="0" role="button">
    <h3 class="card-title">📰 ${b.tieu_de}${b.da_doc ? '' : html` <span class="bt-new">mới</span>`}</h3>
    ${!b.da_doc && diem.length ? html`<ol class="bt-diem">${diem.map((d) => html`<li>${plainPoint(d)}${chuaKC(d) ? html` <span class="bt-chua">⚠︎ chưa kiểm chứng</span>` : ''}</li>`)}</ol>` : ''}
    <p class="more-link">${b.da_doc ? 'Đọc lại' : 'Đọc đầy đủ'} ›</p>
  </section>`;
}

/** Bài đầy đủ. */
export function openBanTin(id) {
  const b = store.get('ban_tin', id);
  if (!b) { toast('Không thấy bản tin'); return; }
  if (!b.da_doc) store.update('ban_tin', b.id, { da_doc: true }).catch(() => {});
  const truoc = all().filter((x) => x.id !== b.id).slice(0, 8);
  const box = document.createElement('div');
  box.className = 'bt-doc';
  box.innerHTML = html`
    ${diemOf(b).length ? html`<section class="bt-key"><h4>Điểm chính</h4><ol>${diemOf(b).map((d, i) => html`<li><span>${raw(richText(d).replace(/^<p>|<\/p>$/g, ''))}</span><button class="chip" data-bt-viec="${i}">✅ Thành việc</button></li>`)}</ol></section>` : ''}
    <article class="bt-body">${raw(richText(thanBai(b.noi_dung)))}</article>
    <p class="hint">Nhận qua email${b.nguoi_gui ? ' từ ' + b.nguoi_gui : ''}. Ý có ⚠︎ là tin chưa kiểm chứng chéo: kiểm tra nguồn trước khi trích dẫn vào văn bản.</p>
    ${truoc.length ? html`<h4 class="ios-g">Bản tin trước</h4><ul class="ios-list">${truoc.map((x) => html`<li><button class="ios-row lk" data-open="ban_tin/${x.id}"><span class="ios-t">${x.tieu_de}</span><span class="ios-chev">›</span></button></li>`)}</ul>` : ''}
    <div class="form-actions"><button class="btn btn-ghost" data-bt-check>Kiểm tra thư mới</button><span class="spacer"></span><button class="btn btn-ghost" data-bt-from>Đổi người gửi</button></div>`.__raw;
  openSheet(box, { title: '📰 ' + b.tieu_de });
  box.querySelectorAll('[data-bt-viec]').forEach((btn) => (btn.onclick = async () => {
    const d = plainPoint(diemOf(b)[+btn.dataset.btViec]);
    try {
      await store.create('viec', { ten: d.slice(0, 140), mo_ta: `Từ ${b.tieu_de}:\n${d}` });
      btn.disabled = true; btn.textContent = '✓ Đã tạo việc'; toast('Đã tạo việc', { kind: 'ok' });
    } catch (e) { errorToast(e); }
  }));
  box.querySelector('[data-bt-check]').onclick = async () => {
    try {
      const r = await store.action('bt_ngay', {});
      toast(r?.moi ? `Có ${r.moi} bản tin mới` : 'Chưa có bản tin mới', { kind: r?.moi ? 'ok' : undefined });
    } catch (e) { errorToast(e); }
  };
  box.querySelector('[data-bt-from]').onclick = async () => {
    const st = await store.action('bt_trang_thai', {}).catch(() => null);
    const e = prompt('Địa chỉ email gửi bản tin:', st?.nguoi_gui || '');
    if (!e) return;
    try { await store.action('bt_cau_hinh', { nguoi_gui: e.trim() }); toast('Đã đổi người gửi', { kind: 'ok' }); } catch (err) { errorToast(err); }
  };
}
