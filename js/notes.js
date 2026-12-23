// Ghi chú kiểu Google Keep: tab nhãn #0_Inbox / #1_Work / #2_Life / #3_Archive, lưới thẻ, ghim, màu,
// checklist tick ngay trên thẻ, trình soạn tự lưu khi đóng.
import * as store from './store.js';
import { html, raw, esc, fold, whenLabel } from './util.js';
import { openSheet, closeSheet, toast, errorToast, onTyping } from './ui.js';
import { icon } from './icons.js';
import { stripHtml, addPhotos, openPhoto, onPhotos, thumbUrl } from './photos.js';
import { askBox } from './claude.js';
import { mdNote, mdInline, mdPlain, wrapSel, prefixLines, htmlToMd, richCmd, fixCheck } from './md.js';
import { relatedHtml } from './links.js';
import { docNhap, luuNhap, xoaNhap, theoDoiNhap } from './nhap.js';
import { capTrung, moSoSanh } from './trung.js';
import { chiMuc, veLienKet, batGoiY } from './goiylk.js';
import { boNgoac, ganNhat, tenGhiChu, tenSach } from './lienket.js';
import { moPhienBan } from './phienban.js';
import { dsBoLoc, docDK, khop, moTa, moBoLoc } from './boloc.js';
import { PROMPT_LABEL, isPrompt, promptCardExtra, usePrompt, addStarterPrompts, promptPlain, promptVars } from './prompts.js';

export const MAIN_LABELS = [
  { key: '#0_Inbox', name: 'Inbox', ic: 'inbox', hint: 'Mới nhập, chưa phân loại' },
  { key: '#1_Work', name: 'Work', ic: 'folder', hint: 'Công việc' },
  { key: '#2_Life', name: 'Life', ic: 'sun', hint: 'Cuộc sống' },
  { key: '#3_Archive', name: 'Archive', ic: 'list', hint: 'Lưu trữ, tra cứu' }
];
const MAIN_KEYS = MAIN_LABELS.map((l) => l.key);

/** Chép chữ vào bộ nhớ tạm (có cách dự phòng cho trình duyệt cũ). */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}
const noteText = (n) => [n.tieu_de && n.tieu_de !== n.noi_dung ? n.tieu_de : '', n.noi_dung || '', n.url || ''].filter(Boolean).join('\n\n');
const INBOX = '#0_Inbox';

export const COLORS = ['Trắng', 'Đỏ', 'Cam', 'Vàng', 'Xanh lá', 'Xanh ngọc', 'Xanh dương', 'Tím', 'Hồng', 'Nâu', 'Xám'];
const colorClass = (c) => 'nc-' + fold(c || 'Trắng').replace(/\s+/g, '-');

// ---------- Second Brain: chắt lọc theo lớp, khối dựng sẵn, câu hỏi lớn, gợi ý xếp ----------
export const KHOI = 'Khối dựng sẵn';
export const CAU_HOI = 'Câu hỏi lớn';
const KHOI_TAB = '@khoi', CH_TAB = '@cauhoi';
const isSpecial = (n) => n.loai === KHOI || n.loai === CAU_HOI;
/** Lớp chắt lọc (Progressive Summarization): 1 thô · 2 in đậm · 3 tô sáng · 4 có tóm tắt. */
export function layer(n) {
  const t = String(n.noi_dung || '');
  if (String(n.tom_tat || '').trim()) return 4;
  if (/==[^=\n]+==/.test(t)) return 3;
  if (/\*\*[^*\n]+\*\*/.test(t)) return 2;
  return 1;
}
/** Hiện **đậm** và ==tô sáng== (đã thoát HTML trước). */
function rich(text) {
  return String(text || '').split('\n').map((l) => mdInline(l.replace(/^#{1,2}\s+|^>\s?/, ''))).join('\n');
}
const words = (t) => new Set(fold(t || '').split(/[^a-z0-9]+/).filter((w) => w.length >= 3));
/** Gợi ý dự án đang chạy phù hợp với ghi chú (trùng từ khóa với tên/mô tả dự án). */
export function suggestProjects(n) {
  const w = words([n.tieu_de, n.noi_dung].join(' '));
  return store.all('du_an').filter((d) => d.trang_thai !== 'Xong' && d.id !== n.du_an_id)
    .map((d) => { const dw = words([d.ten, d.mo_ta, d.ket_qua].join(' ')); let s = 0; dw.forEach((x) => { if (w.has(x)) s++; }); return { d, s }; })
    .filter((x) => x.s >= 2).sort((a, b) => b.s - a.s).slice(0, 2).map((x) => x.d);
}

let tab = localStorage.getItem('bnth.noteTab') || INBOX;
if (tab === '#1_Work' || tab === '#2_Life') tab = '@tai_nguyen'; // nhãn cũ trước PARA
let query = '';

/** Nhãn chính của ghi chú (một trong 4); không có thì coi như Inbox. */
export function mainLabel(n) {
  const lbs = (n.nhan || []).map((x) => x.trim());
  for (const k of MAIN_KEYS) if (lbs.some((x) => fold(x) === fold(k))) return k;
  return INBOX;
}
const extraLabels = (n) => (n.nhan || []).filter((x) => !MAIN_KEYS.some((k) => fold(k) === fold(x)));

// ---------------- PARA (Tiago Forte): xếp theo nơi sẽ DÙNG tới, không theo chủ đề ----------------
// Vị trí suy ra từ dữ liệu: gắn dự án → Dự án; gắn lĩnh vực → Lĩnh vực; nhãn #3_Archive hoặc dự án đã xong → Lưu trữ;
// nhãn #0_Inbox → Inbox; còn lại (đã xếp, không gắn gì) → Tài nguyên, nhóm theo nhãn chủ đề.
export const PARA = [
  { key: '#0_Inbox', name: 'Inbox', ic: 'inbox', hint: 'Mới ghi, chưa xếp. Hỏi: ghi chú này giúp dự án nào?' },
  { key: '@du_an', name: 'Dự án', ic: 'folder', hint: 'Dùng cho dự án đang chạy — có kết quả và hạn chót.' },
  { key: '@linh_vuc', name: 'Lĩnh vực', ic: 'grid', hint: 'Trách nhiệm lâu dài: Tuyển dụng, Đào tạo, Lao động, Tài chính…' },
  { key: '@tai_nguyen', name: 'Tài nguyên', ic: 'book', hint: 'Chủ đề quan tâm, tư liệu tham khảo — nhóm theo nhãn chủ đề.' },
  { key: '#3_Archive', name: 'Lưu trữ', ic: 'list', hint: 'Dự án đã xong và thứ không còn dùng. Không mất, vẫn tìm được.' }
];
const PARA_KEYS = PARA.map((x) => x.key);
const SORTED = '#1_Work'; // nhãn kỹ thuật "đã xếp" (không phải Inbox, không lưu trữ)
export function paraOf(n) {
  const ml = mainLabel(n);
  const p = n.du_an_id ? store.get('du_an', n.du_an_id) : null;
  if (ml === '#3_Archive' || (p && p.trang_thai === 'Xong')) return '#3_Archive';
  if (p) return '@du_an';
  if (n.linh_vuc_id && store.get('linh_vuc', n.linh_vuc_id)) return '@linh_vuc';
  if (ml === INBOX) return INBOX;
  // Tài nguyên phải có chủ đề (vd "Luật lao động"); nhãn Work/Life cũ mà không có chỗ → coi như chưa xếp.
  if ((n.nhan || []).includes(PROMPT_LABEL) || extraLabels(n).length) return '@tai_nguyen';
  return INBOX;
}
export const paraName = (k) => PARA.find((x) => x.key === k)?.name || k;
/** Nhóm con trong mỗi ngăn PARA: tên dự án / lĩnh vực / chủ đề. */
function paraGroup(n, key) {
  if (key === '@du_an') return '📁 ' + (store.get('du_an', n.du_an_id)?.ten || '');
  if (key === '@linh_vuc') { const a = store.get('linh_vuc', n.linh_vuc_id); return (a?.bieu_tuong || '🗂') + ' ' + (a?.ten || ''); }
  if (key === '@tai_nguyen') { const t = extraLabels(n).filter((x) => x !== PROMPT_LABEL)[0]; return t ? '🏷 ' + t : 'Chưa có chủ đề'; }
  return '';
}

// ---------------- Checklist trong nội dung: dòng "- [ ] việc" / "- [x] việc" ----------------
const CHECK_RE = /^\s*[-*]\s*\[( |x|X)\]\s?(.*)$/;
export function parseChecklist(text) {
  return String(text || '').split('\n').map((line) => {
    const m = line.match(CHECK_RE);
    return m ? { done: m[1].toLowerCase() === 'x', text: m[2] } : { done: null, text: line };
  });
}
// Dạng danh sách việc khi mọi dòng có chữ đều là ô tích (hoặc loại Checklist còn trống).
// Ghi chú lẫn chữ thường + ô tích luôn là văn bản, kể cả loại Checklist: mở ra đóng lại không biến dòng thường thành ô tích.
const isChecklist = (n) => ((L) => (L.length ? L.every((l) => l.done !== null) : n.loai === 'Checklist'))(parseChecklist(n.noi_dung).filter((l) => l.done !== null || String(l.text || '').trim()));
const mucTu = (text) => parseChecklist(text).filter((l) => l.done !== null || l.text.trim()).map((l) => ({ done: !!l.done, text: l.text }));
const toChecklistText = (items) => items.filter((i) => i.text.trim() || i.done).map((i) => `- [${i.done ? 'x' : ' '}] ${i.text}`).join('\n');

// ---------------- Bộ lọc lưu sẵn: tab "@bl:<mã>" ----------------
const BL = '@bl:';
const locTheo = (notes, d) => notes.filter((n) => (d.loai || !isPrompt(n)) && khop(n, d, paraOf));
const boLocCua = (t) => { const r = t.startsWith(BL) ? store.get('bo_loc', t.slice(BL.length)) : null; return r && !r.archived ? r : null; };
const doiTab = (t) => { tab = t; query = ''; veDau(); localStorage.setItem('bnth.noteTab', t); };
function suaBoLoc(id, rerender, dau) {
  moBoLoc(id, {
    dau, para: PARA, noi: paraOf, loai: ['Ghi chú', 'Checklist', 'Liên kết', 'Biên bản họp', 'Kiến thức', KHOI, CAU_HOI],
    chuDe: [...new Set(store.all('ghi_chu').filter((n) => !isPrompt(n)).flatMap(extraLabels))].sort((a, b) => a.localeCompare(b, 'vi')),
    notes: () => store.all('ghi_chu').filter((n) => !isPrompt(n)),
    xong: (ma) => { doiTab(BL + ma); rerender(); }, xoa: () => { doiTab('all'); rerender(); }
  });
}

// ---------------- Màn danh sách ----------------
function visibleNotes() {
  let notes = store.all('ghi_chu');
  if (query) {
    const q = fold(query).split(' ');
    notes = notes.filter((n) => { const t = fold([n.tieu_de, n.noi_dung, (n.nhan || []).join(' '), n.url].join(' ')); return q.every((x) => t.includes(x)); });
  } else if (tab === PROMPT_LABEL) {
    notes = notes.filter(isPrompt);
  } else if (tab === KHOI_TAB) {
    notes = notes.filter((n) => n.loai === KHOI);
  } else if (tab === CH_TAB) {
    notes = notes.filter((n) => n.loai === CAU_HOI);
  } else if (tab.startsWith(BL)) {
    const d = docDK(store.get('bo_loc', tab.slice(BL.length)));
    notes = locTheo(notes, d);
  } else if (tab !== 'all') {
    notes = notes.filter((n) => !isPrompt(n) && !isSpecial(n) && (PARA_KEYS.includes(tab) ? paraOf(n) === tab : (n.nhan || []).includes(tab)));
  }
  return notes.sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
}

function card(n) {
  const lines = parseChecklist(n.noi_dung);
  const check = isChecklist(n);
  let body;
  if (check) {
    const items = lines.map((l, i) => ({ ...l, i })).filter((l) => l.done !== null);
    const open = items.filter((l) => !l.done), done = items.filter((l) => l.done);
    body = html`<ul class="n-check">${open.slice(0, 10).map((l) => html`<li><button class="n-box" data-note-check="${n.id}:${l.i}" aria-label="Đánh dấu xong"></button><span>${l.text}</span></li>`)}
      ${open.length > 10 ? html`<li class="n-more">+ ${open.length - 10} mục</li>` : ''}
      ${done.length ? html`<li class="n-more">✓ ${done.length} mục đã xong</li>` : ''}</ul>`;
  } else {
    const text = String(n.noi_dung || '');
    const cut = text.length > 600 ? text.slice(0, 600) + '…' : text;
    body = html`${n.tom_tat ? html`<div class="n-sum">${n.tom_tat}</div>` : ''}${text ? html`<div class="n-text">${raw(rich(cut))}</div>` : ''}`;
  }
  const showMain = (tab === 'all' || query) && !isPrompt(n);
  const tags = [...(showMain ? [paraName(paraOf(n))] : []), ...extraLabels(n).filter((x) => x !== PROMPT_LABEL || tab !== PROMPT_LABEL)];
  if (isPrompt(n)) body = html`<div class="n-text n-prompt">${promptPlain(n.noi_dung).slice(0, 200)}${promptPlain(n.noi_dung).length > 200 ? '…' : ''}</div>${promptCardExtra(n)}`;
  return html`<article class="note ${isPrompt(n) ? 'is-prompt' : ''} ${colorClass(n.mau)} ${n._pending ? 'is-pending' : ''}" data-note="${n.id}" tabindex="0">
    ${n.ghim ? html`<span class="n-pin" title="Đã ghim">${icon('pin')}</span>` : ''}
    ${n.tieu_de && n.tieu_de !== n.noi_dung ? html`<h3 class="n-title">${n.tieu_de}</h3>` : ''}
    ${body}
    ${(n.anh || []).length ? stripHtml({ id: n.id, anh: n.anh.slice(0, 3) }) : ''}${(n.anh || []).length > 3 ? html`<small class="ph-more">+${n.anh.length - 3} ảnh</small>` : ''}
    ${n.url ? html`<a class="n-link" href="${n.url}" target="_blank" rel="noopener">🔗 ${n.url.replace(/^https?:\/\//, '').slice(0, 40)}</a>` : ''}
    ${tags.length || layer(n) > 1 || n.loai === CAU_HOI ? html`<div class="n-tags">${layer(n) > 1 && !isPrompt(n) ? html`<span class="tag tag-layer" title="Lớp chắt lọc">L${layer(n)}</span>` : ''}${n.loai === CAU_HOI ? html`<span class="tag">🔗 ${store.all('ghi_chu').filter((x) => x.cau_hoi_id === n.id).length} ghi chú</span>` : ''}${tags.map((t) => html`<span class="tag">${t}</span>`)}</div>` : ''}
    ${(n.du_an_id && store.get('du_an', n.du_an_id)) || (n.linh_vuc_id && store.get('linh_vuc', n.linh_vuc_id)) ? html`<div class="n-tags">${n.du_an_id && store.get('du_an', n.du_an_id) ? html`<span class="tag">📁 ${store.get('du_an', n.du_an_id).ten}</span>` : ''}${n.linh_vuc_id && store.get('linh_vuc', n.linh_vuc_id) ? html`<span class="tag">🗂 ${store.get('linh_vuc', n.linh_vuc_id).ten}</span>` : ''}</div>` : ''}
    ${mainLabel(n) === INBOX && !isPrompt(n) && !isSpecial(n) ? html`${suggestProjects(n).map((d) => html`<button class="n-suggest" data-note-proj="${n.id}|${d.id}">Xếp vào 📁 ${d.ten}</button>`)}` : ''}
    <button class="n-copy" data-note-copy="${n.id}" title="Sao chép nội dung" aria-label="Sao chép nội dung">${icon('copy')}</button>
    <div class="n-actions">
      <button data-note-pin="${n.id}" title="${n.ghim ? 'Bỏ ghim' : 'Ghim'}">${icon('pin')}</button>
      ${mainLabel(n) === '#3_Archive' ? html`<button data-note-move="${n.id}|${SORTED}" title="Bỏ lưu trữ">↩︎</button>` : html`<button data-note-move="${n.id}|#3_Archive" title="Lưu trữ">${icon('list')}</button>`}
    </div>
  </article>`;
}

// ---------------- Danh sách kiểu Ghi chú iPhone: thư mục · dòng gọn (tiêu đề / giờ + xem trước) · nhóm theo ngày ----------------
let activeNote = null;
const vnDay = (iso) => new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
function dateGroup(iso) {
  if (!iso) return 'Cũ hơn';
  const d = vnDay(iso), t = vnDay(new Date().toISOString());
  const diff = Math.round((Date.parse(t) - Date.parse(d)) / 864e5);
  if (diff <= 0) return 'Hôm nay';
  if (diff === 1) return 'Hôm qua';
  if (diff < 7) return '7 ngày trước';
  if (diff < 30) return '30 ngày trước';
  return `Tháng ${+d.slice(5, 7)}/${d.slice(0, 4)}`;
}
function whenShort(iso) {
  if (!iso) return '';
  const local = new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString();
  const d = local.slice(0, 10), t = vnDay(new Date().toISOString());
  if (d === t) return local.slice(11, 16);
  const diff = Math.round((Date.parse(t) - Date.parse(d)) / 864e5);
  if (diff < 7) return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()];
  return `${+d.slice(8)}/${+d.slice(5, 7)}${d.slice(0, 4) !== t.slice(0, 4) ? '/' + d.slice(2, 4) : ''}`;
}
/** Dòng xem trước: dòng chữ đầu tiên khác tiêu đề (bỏ dấu checklist, **, ==). */
function previewOf(n) {
  const lines = boNgoac(n.tom_tat || n.noi_dung).split('\n').map((l) => l.replace(/^\s*[-*]\s*\[( |x|X)\]\s?/, '').replace(/\*\*|==/g, '').trim()).filter(Boolean);
  const title = (n.tieu_de || '').trim();
  return (lines.find((l) => l !== title) || (n.url ? n.url.replace(/^https?:\/\//, '') : '') || (n.anh?.length ? `${n.anh.length} ảnh` : 'Không có văn bản thêm')).slice(0, 140);
}
const titleOf = (n) => (n.tieu_de || '').trim() || boNgoac(n.noi_dung).split('\n').map((l) => l.replace(/^\s*[-*]\s*\[( |x|X)\]\s?/, '').replace(/\*\*|==/g, '').trim()).find(Boolean) || (n.url ? 'Liên kết' : 'Ghi chú mới');

function noteRow(n) {
  const pend = n._pending ? ' is-pending' : '';
  const place = query && !isPrompt(n) ? paraName(paraOf(n)) : '';
  const pr = isPrompt(n);
  const nv = pr ? promptVars(n.noi_dung).length : 0;
  const prev = pr ? promptPlain(n.noi_dung).slice(0, 140) : previewOf(n);
  const tags = pr ? [] : extraLabels(n).slice(0, 2);
  // Phân tầng: tên → tóm tắt/xem trước → dòng phụ (giờ · nơi · nhãn · nút Dùng)
  return html`<li class="nx-row${pend} ${n.id === activeNote ? 'on' : ''}" data-note="${n.id}" tabindex="0">
    <div class="nx-txt"><b>${n.ghim ? html`<span class="nx-pin">${icon('pin')}</span>` : ''}${titleOf(n)}</b>
      <small class="nx-prev">${prev}</small>
      <span class="nx-meta"><time>${whenShort(n.updated_at)}</time>
        ${place ? html`<em class="nx-where">${icon('folder')} ${n.du_an_id && store.get('du_an', n.du_an_id) ? store.get('du_an', n.du_an_id).ten : place}</em>` : ''}
        ${n.ban_trung_cua && capTrung(n) ? html`<i class="nx-tag nx-trung">Hai bản</i>` : ''}${tags.map((t) => html`<i class="nx-tag">${t}</i>`)}
        ${pr ? html`<i class="nx-tag">${nv ? nv + ' chỗ trống' : 'Prompt'}</i><button class="nx-use" data-prompt-use="${n.id}">${icon('spark')} Dùng</button>` : ''}</span></div>
    ${n.anh?.length ? html`<img class="nx-thumb" src="${thumbUrl(n.anh[0])}" alt="" loading="lazy">` : ''}
  </li>`;
}

function folders() {
  const all = store.all('ghi_chu');
  const plain = all.filter((n) => !isPrompt(n) && !isSpecial(n));
  const counts = {}; plain.forEach((n) => { const k = paraOf(n); counts[k] = (counts[k] || 0) + 1; });
  const list = [
    { key: 'all', name: 'Tất cả', ic: 'note', n: plain.length },
    ...PARA.map((l) => ({ key: l.key, name: l.name, ic: l.ic, n: counts[l.key] || 0 })),
    { key: KHOI_TAB, name: 'Khối dựng sẵn', ic: 'grid', n: all.filter((n) => n.loai === KHOI).length, sep: true, sp: true },
    { key: CH_TAB, name: 'Câu hỏi lớn', ic: 'spark', n: all.filter((n) => n.loai === CAU_HOI).length, sp: true },
    { key: PROMPT_LABEL, name: 'Prompt AI', ic: 'copy', n: all.filter(isPrompt).length, sp: true }
  ];
  const dem = new Map(); plain.forEach((n) => new Set(extraLabels(n)).forEach((o) => dem.set(o, (dem.get(o) || 0) + 1)));
  const topics = [...dem].map(([o, n]) => ({ key: o, name: o, ic: 'list', n, topic: true, f: fold(o) })).sort((a, b) => a.f.localeCompare(b.f));
  const loc = dsBoLoc().map((r) => ({ key: BL + r.id, name: r.ten, ic: 'search', n: locTheo(all, docDK(r)).length }));
  return { list, topics, loc };
}

// Chỉ vẽ phần đang nhìn: 60 dòng đầu, cuộn gần hết thì vẽ thêm.
const MOI_LUOT = 60;
let soHien = MOI_LUOT;
const veDau = () => { soHien = MOI_LUOT; };

export function notesView() {
  // Bộ lọc vừa bị xóa (ở đây hoặc máy khác): về Tất cả.
  if (tab.startsWith(BL) && store.schema()?.bo_loc && store.getState().lastSync && !boLocCua(tab)) doiTab('all');
  const { list, topics, loc } = folders(), bl = !query && boLocCua(tab);
  const cur = [...list, ...loc, ...topics].find((f) => f.key === tab) || list[1];
  const notes = visibleNotes();
  const xep = [...notes.filter((n) => n.ghim), ...notes.filter((n) => !n.ghim)].slice(0, soHien);
  const pinned = xep.filter((n) => n.ghim), con = notes.length - xep.length;
  const groups = [];
  xep.filter((n) => !n.ghim).forEach((n) => { const g = dateGroup(n.updated_at); let G = groups.find((x) => x.g === g); if (!G) groups.push(G = { g, items: [] }); G.items.push(n); });
  const hint = PARA.find((l) => l.key === tab)?.hint || (tab === KHOI_TAB ? 'Đoạn văn, mẫu công văn, dàn ý… dùng lại thay vì viết từ đầu.' : tab === CH_TAB ? 'Câu hỏi anh theo đuổi lâu dài; gắn ghi chú vào để ý tưởng tích lũy.' : tab === PROMPT_LABEL ? 'Bấm “Dùng” để điền chỗ trống [ … ] rồi sao chép.' : '');
  return html`<div class="nx">
    <aside class="nx-folders">
      <h2>Thư mục</h2>
      ${list.map((f) => html`${f.sep ? html`<h3>Loại đặc biệt</h3>` : ''}<button class="nx-f ${tab === f.key && !query ? 'on' : ''}" data-note-tab="${f.key}">${icon(f.ic)}<span>${f.name}</span><em>${f.n}</em></button>`)}
      <h3>Bộ lọc của anh</h3>${loc.map((f) => html`<button class="nx-f ${tab === f.key && !query ? 'on' : ''}" data-note-tab="${f.key}">${icon(f.ic)}<span>${f.name}</span><em>${f.n}</em></button>`)}<button class="nx-f nx-f-moi" data-bl-moi>${icon('plus')}<span>Bộ lọc mới</span></button>
      ${topics.length ? html`<h3>Chủ đề</h3>${topics.map((f) => html`<button class="nx-f small ${tab === f.key && !query ? 'on' : ''}" data-note-tab="${f.key}">${icon('list')}<span>${f.name}</span><em>${f.n}</em></button>`)}` : ''}
    </aside>
    <section class="nx-main">
      <header class="nx-head">
        <h1>${query ? 'Tìm kiếm' : cur.name}</h1>
        <select class="nx-sel" data-note-folder aria-label="Thư mục">
        <optgroup label="Nơi xếp (PARA)">${list.filter((f) => !f.sp).map((f) => html`<option value="${f.key}" ${tab === f.key ? raw('selected') : ''}>${f.name} (${f.n})</option>`)}</optgroup>
        <optgroup label="Loại đặc biệt">${list.filter((f) => f.sp).map((f) => html`<option value="${f.key}" ${tab === f.key ? raw('selected') : ''}>${f.name} (${f.n})</option>`)}</optgroup>
        <optgroup label="Bộ lọc của anh">${loc.map((f) => html`<option value="${f.key}" ${tab === f.key ? raw('selected') : ''}>${f.name} (${f.n})</option>`)}<option value="@bl+">＋ Bộ lọc mới…</option></optgroup>
        ${topics.length ? html`<optgroup label="Chủ đề">${topics.map((f) => html`<option value="${f.key}" ${tab === f.key ? raw('selected') : ''}>${f.name} (${f.n})</option>`)}</optgroup>` : ''}
      </select>

        <span class="spacer"></span>
        <button class="icon-btn" data-note-paste title="Dán thành ghi chú mới" aria-label="Dán">${icon('paste')}</button>
        <button class="icon-btn" data-note-new data-note-new-check title="Danh sách việc mới" aria-label="Danh sách mới">${icon('list')}</button>
        <button class="icon-btn nx-compose" data-note-new title="Ghi chú mới" aria-label="Ghi chú mới">${icon('plus')}</button>
      </header>
      <input class="nx-search" type="search" id="note-search" placeholder="Tìm kiếm" aria-label="Tìm trong ghi chú" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="nx-results">
      ${hint && !query ? html`<p class="nx-hint">${hint}${tab === PROMPT_LABEL ? html` <button class="link" data-prompt-starter>Thêm bộ prompt mẫu</button>` : ''}</p>` : ''}
      ${query ? html`<p class="nx-hint">${notes.length} ghi chú khớp “${query}”. <button class="link" data-bl-tu-tim>Lưu thành bộ lọc</button></p>` : ''}
      ${bl ? html`<p class="nx-hint">${moTa(docDK(bl), paraName)} <button class="link" data-bl-sua="${bl.id}">Sửa bộ lọc</button></p>` : ''}
      ${pinned.length ? html`<h4 class="nx-g">Đã ghim</h4><ul class="nx-list">${pinned.map(noteRow)}</ul>` : ''}
      ${groups.map((G) => html`<h4 class="nx-g">${G.g}</h4><ul class="nx-list">${G.items.map(noteRow)}</ul>`)}
      ${con > 0 ? html`<button class="btn btn-ghost nx-them" data-nx-them>Xem thêm ${con} ghi chú</button>` : ''}
      ${!notes.length ? html`<p class="empty big">${tab === INBOX && !query ? 'Inbox trống. Ghi chú mới sẽ vào đây trước khi xếp.' : 'Không có ghi chú.'}</p>` : ''}
      <p class="nx-count">${notes.length} ghi chú</p>
      </div>
    </section>
    <div class="nx-empty-pane">${icon('note')}<p>Chọn một ghi chú để xem</p></div>
  </div>`;
}

// ---------------- Thao tác trên danh sách ----------------
/** Qua luồng mở chung để bấm liên kết trong ghi chú rồi còn "‹ Quay lại" được. */
const moTuDanhSach = (id) => document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'ghi_chu/' + id }));
export function bindNotes(root, rerender) {
  root.querySelectorAll('[data-note-tab]').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.noteTab; query = ''; veDau(); localStorage.setItem('bnth.noteTab', tab); rerender();
  }));
  root.querySelectorAll('[data-bl-moi]').forEach((b) => b.addEventListener('click', () => suaBoLoc(null, rerender)));
  root.querySelector('[data-bl-sua]')?.addEventListener('click', (e) => suaBoLoc(e.currentTarget.dataset.blSua, rerender));
  root.querySelector('[data-bl-tu-tim]')?.addEventListener('click', () => suaBoLoc(null, rerender, { chu: query }));
  const s = root.querySelector('#note-search');
  if (s) {
    s.value = query;
    // Vẽ lại chỉ thay phần khác nên ô đang gõ còn nguyên (bộ gõ tiếng Việt trên điện thoại không bị ngắt).
    onTyping(s, (v) => { query = v.trim(); veDau(); rerender(); });
  }
  const them = root.querySelector('[data-nx-them]');
  if (them) {
    let xong = false;
    const mo = () => { if (xong) return; xong = true; io?.disconnect(); if (!them.isConnected) return; soHien += 120; rerender(); };
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) mo(); }, { rootMargin: '600px' });
    io?.observe(them); them.addEventListener('click', mo);
  }
  root.querySelectorAll('[data-note-new]').forEach((b) => b.addEventListener('click', () => {
    const r = boLocCua(tab), d = r ? docDK(r) : {}, defaults = {}; // đang xem bộ lọc: ghi chú mới mang sẵn dự án, nhãn của bộ lọc
    if (!query) { if (d.du_an_id) defaults.du_an_id = d.du_an_id; if (d.nhan) defaults.nhan = d.nhan; }
    openNote(null, { checklist: b.hasAttribute('data-note-new-check'), defaults });
  }));
  root.querySelector('[data-note-folder]')?.addEventListener('change', (e) => { if (e.target.value === '@bl+') { e.target.value = tab; suaBoLoc(null, rerender); return; } tab = e.target.value; query = ''; veDau(); localStorage.setItem('bnth.noteTab', tab); rerender(); });
  root.querySelectorAll('[data-note]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('button,a')) return;
      document.querySelectorAll('.nx-row.on').forEach((x) => x.classList.remove('on')); el.classList.add('on');
      moTuDanhSach(el.dataset.note);
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === el) moTuDanhSach(el.dataset.note); });
  });
  root.querySelectorAll('.note [data-photo]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openPhoto(b.dataset.photo, b.dataset.noteOf); }));
  root.querySelectorAll('[data-note-check]').forEach((b) => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const [id, idx] = b.dataset.noteCheck.split(':');
    const n = store.get('ghi_chu', id);
    const lines = String(n.noi_dung || '').split('\n');
    lines[+idx] = lines[+idx].replace(/\[( )\]/, '[x]');
    b.classList.add('done');
    try { await store.update('ghi_chu', id, { noi_dung: lines.join('\n') }); } catch (err) { errorToast(err); }
  }));
  root.querySelectorAll('[data-prompt-use]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); usePrompt(b.dataset.promptUse, copyText); }));
  root.querySelector('[data-prompt-starter]')?.addEventListener('click', () => addStarterPrompts());
  root.querySelectorAll('[data-note-copy]').forEach((b) => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const n = store.get('ghi_chu', b.dataset.noteCopy);
    if (await copyText(noteText(n))) { b.classList.add('done'); setTimeout(() => b.classList.remove('done'), 1200); toast('Đã sao chép'); }
  }));
  root.querySelector('[data-note-paste]')?.addEventListener('click', async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch { /* bị từ chối quyền */ }
    if (!text.trim()) { openNote(null); toast('Không đọc được bộ nhớ tạm, hãy dán bằng tay (giữ ngón tay → Dán).'); return; }
    const isUrl = /^https?:\/\/\S+$/.test(text.trim());
    const firstLine = text.trim().split('\n')[0];
    const data = {
      tieu_de: isUrl ? '' : (firstLine.length <= 80 && text.includes('\n') ? firstLine : ''),
      noi_dung: isUrl ? '' : text.trim(), url: isUrl ? text.trim() : '',
      nhan: [tab === '#3_Archive' ? tab : INBOX], loai: isUrl ? 'Liên kết' : 'Ghi chú'
    };
    if (!data.url) delete data.url;
    try {
      const rec = await store.create('ghi_chu', data);
      toast('Đã dán thành ghi chú mới', { kind: 'ok', actionLabel: 'Hoàn tác', onAction: () => rec && store.archive('ghi_chu', rec.id) });
    } catch (err) { errorToast(err); }
  });
  root.querySelectorAll('[data-note-pin]').forEach((b) => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const n = store.get('ghi_chu', b.dataset.notePin);
    try { await store.update('ghi_chu', n.id, { ghim: !n.ghim }); } catch (err) { errorToast(err); }
  }));
  root.querySelectorAll('[data-note-proj]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const [id, pid] = b.dataset.noteProj.split('|');
    const n = store.get('ghi_chu', id); const d = store.get('du_an', pid);
    const before = { nhan: n.nhan || [], du_an_id: n.du_an_id || '' };
    store.update('ghi_chu', id, { du_an_id: pid, nhan: ['#1_Work', ...extraLabels(n)] }).catch(errorToast);
    toast(`Đã xếp vào 📁 ${d.ten}`, { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
  }));
  root.querySelectorAll('[data-note-move]').forEach((b) => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const [id, key] = b.dataset.noteMove.split('|');
    const n = store.get('ghi_chu', id);
    const before = n.nhan || [];
    try {
      await store.update('ghi_chu', id, { nhan: [key, ...extraLabels(n)] });
      toast(key === '#3_Archive' ? 'Đã lưu trữ' : 'Đã bỏ lưu trữ', { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, { nhan: before }) });
    } catch (err) { errorToast(err); }
  }));
}

// ---------------- Trình soạn (tự lưu khi đóng, như Keep) ----------------
export function openNote(id, { checklist = false, defaults = {}, nhap = null, lui = null } = {}) {
  closeSheet({ swap: true }); // khung đang mở (nếu có) lưu và dọn nháp của nó trước
  let n = id ? store.get('ghi_chu', id) : null;
  // Phần viết dở của lần trước (app bị tắt giữa chừng).
  const khoa = () => 'ghi_chu:' + (n ? n.id : 'moi');
  const catRieng = () => { const cu = docNhap('ghi_chu:moi'); if (cu && luuNhap('ghi_chu:moi-' + Date.now(), cu.data)) xoaNhap('ghi_chu:moi'); };
  if (nhap || (!n && Object.keys(defaults).length)) catRieng(); else nhap = docNhap(khoa())?.data || null;
  if (n && nhap) {
    const g = nhap.goc || {};
    if (nhap.st.noi_dung === n.noi_dung && nhap.st.tieu_de === n.tieu_de) { xoaNhap(khoa()); nhap = null; }
    else if ((g.noi_dung || '') !== (n.noi_dung || '') || (g.tieu_de || '') !== (n.tieu_de || '')) {
      // Ghi chú gốc đã đổi ở máy khác: không đè, mở phần viết dở thành ghi chú mới.
      const cu = khoa(); catRieng(); n = null; luuNhap('ghi_chu:moi', nhap); xoaNhap(cu);
      toast('Ghi chú gốc đã được sửa ở nơi khác, nên phần viết dở mở thành ghi chú mới.', { ms: 7000 });
    }
  }
  const startLabel = tab === PROMPT_LABEL || tab === '#3_Archive' ? tab : INBOX;
  const st = {
    tieu_de: n?.tieu_de || defaults.tieu_de || '',
    noi_dung: n?.noi_dung || defaults.noi_dung || '',
    mau: n?.mau || 'Trắng',
    ghim: !!n?.ghim,
    nhan: n ? [...(n.nhan || [])] : [startLabel, ...(defaults.nhan || [])],
    url: n?.url || '',
    checklist: n ? isChecklist(n) : checklist,
    loai: n?.loai && (n.loai !== 'Checklist' || !isChecklist(n)) ? n.loai : (tab === KHOI_TAB ? KHOI : tab === CH_TAB ? CAU_HOI : defaults.loai || 'Ghi chú'),
    tom_tat: n?.tom_tat || '', ly_do: n?.ly_do || '', cau_hoi_id: n?.cau_hoi_id || '', du_an_id: n?.du_an_id || defaults.du_an_id || '',
    linh_vuc_id: n?.linh_vuc_id || defaults.linh_vuc_id || '',
    // Ghi chú đã có nội dung: mở ở chế độ đọc (đã định dạng); chạm vào chữ để sửa.
    editing: !(n && String(n.noi_dung || '').trim()), showSum: !!n?.tom_tat
  };
  st.place = n ? paraOf(n) : defaults.du_an_id ? '@du_an' : PARA_KEYS.includes(tab) && tab !== '@du_an' && tab !== '@linh_vuc' ? tab : INBOX;
  if (!n && !st.nhan.length) st.nhan = [INBOX];
  let items = mucTu(st.noi_dung);
  if (nhap) { Object.assign(st, nhap.st, { editing: true }); items = nhap.items || mucTu(st.noi_dung); }
  // Chữ gốc và chữ đọc lại từ ô soạn ngay sau khi vẽ: chưa sửa gì thì giữ nguyên chữ gốc (không chuẩn hóa ngầm).
  let goc = { raw: st.noi_dung, seen: st.noi_dung };

  const box = document.createElement('div');
  box.className = 'note-editor';
  let closing = null, theo = null, thoiNgheAnh = null, thoiNgheKho = null, dau = '', noiKhac = false;
  activeNote = id || null;
  const sheet = openSheet(box, { title: n ? 'Ghi chú' : 'Ghi chú mới', onClose: () => { activeNote = null; document.querySelectorAll('.nx-row.on').forEach((x) => x.classList.remove('on')); thoiNgheAnh?.(); thoiNgheKho?.(); save(); } });
  sheet.el.classList.add('note-sheet');
  sheet.el.querySelector('.sheet').classList.add(colorClass(st.mau));

  let moreOpen = null;
  function render() {
    const placeTxt = paraName(st.place) + (st.place === '@du_an' && st.du_an_id && store.get('du_an', st.du_an_id) ? ': ' + store.get('du_an', st.du_an_id).ten : st.place === '@linh_vuc' && st.linh_vuc_id && store.get('linh_vuc', st.linh_vuc_id) ? ': ' + store.get('linh_vuc', st.linh_vuc_id).ten : '');
    const topics = extraLabels({ nhan: st.nhan }).filter((x) => x !== PROMPT_LABEL);
    const stamp = n?.updated_at ? new Date(new Date(n.updated_at).getTime() + 7 * 3600e3).toISOString() : '';
    box.innerHTML = html`
      <div class="ne-top">
        <button class="ne-back" data-done aria-label="Quay lại">‹ ${lui ? 'Quay lại' : 'Ghi chú'}</button>
        <span class="spacer"></span>
        <button class="ne-ib" data-copy title="Sao chép nội dung" aria-label="Sao chép">${icon('upload')}</button>
        <button class="ne-ib" data-pop="more" title="Thêm" aria-label="Thêm">${icon('dots')}</button>
        <button class="ne-finish" data-finish hidden>Xong</button>
        <div class="ne-pop" data-popbox="more" hidden>
          <button data-pin>${icon('pin')} ${st.ghim ? 'Bỏ ghim' : 'Ghim'}</button>
          ${n ? html`<button data-totask>${icon('task')} Tạo việc từ ghi chú</button>` : ''}
          ${n && !n.id.startsWith('tmp-') ? html`<button data-phien-ban>${icon('clock')} Lịch sử phiên bản</button>` : ''}
          ${st.nhan.includes(PROMPT_LABEL) ? html`<button data-addvar>{ } Chèn chỗ trống</button>` : ''}
          ${n ? html`<button class="danger" data-trash>${icon('trash')} Xóa ghi chú</button>` : ''}
        </div>
      </div>
      ${noiKhac ? html`<p class="ne-bao" role="status">Ghi chú này vừa được sửa ở máy khác. Phần đang viết ở đây sẽ được giữ thành bản riêng, không đè lên bản kia.</p>` : ''}
      ${n && capTrung(store.get('ghi_chu', n.id)) ? html`<button class="ne-bao" data-so-sanh>Ghi chú này đang có hai bản khác nhau. <b>So sánh và chọn</b></button>` : ''}
      ${stamp ? html`<p class="ne-stamp">${+stamp.slice(8, 10)} tháng ${+stamp.slice(5, 7)}, ${stamp.slice(0, 4)} lúc ${stamp.slice(11, 16)}</p>` : ''}
      <input class="ne-title" placeholder="Tiêu đề" value="${st.tieu_de}" aria-label="Tiêu đề">
      ${st.checklist
        ? html`<ul class="ne-items">${items.map((it, i) => html`<li class="${it.done ? 'done' : ''}"><input type="checkbox" data-i="${i}" ${it.done ? raw('checked') : ''} aria-label="Xong"><input class="ne-item" data-i="${i}" value="${it.text}" placeholder="Mục"><button class="icon-btn sm" data-del="${i}" aria-label="Xóa mục">✕</button></li>`)}
            <li class="ne-add"><span>＋</span><input class="ne-new" placeholder="Thêm mục" enterkeyhint="next"></li></ul>`
        : st.editing
          ? html`${st.showSum || st.tom_tat ? html`<div class="ne-sumtop"><label>Tóm tắt (lớp 4) · 1–3 dòng bằng lời của anh</label><textarea class="ne-sum" rows="2" placeholder="Ý chính của ghi chú này là…">${st.tom_tat}</textarea></div>` : ''}${st.nhan.includes(PROMPT_LABEL) ? html`<textarea class="ne-body" placeholder="Ghi chú…" rows="10">${st.noi_dung}</textarea>` : html`<div class="ne-rich" contenteditable="true" spellcheck="true" data-ph="Ghi chú…" role="textbox" aria-multiline="true">${raw(String(st.noi_dung || '').trim() ? mdNote(st.noi_dung) : '')}</div>`}`
          : html`${st.tom_tat ? html`<div class="ne-sumcard"><span class="ne-sumlab">Tóm tắt</span>${raw(mdInline(st.tom_tat, veLienKet))}</div>` : ''}<div class="ne-view" data-edit title="Chạm để sửa">${raw(mdNote(st.noi_dung, veLienKet))}</div>`}
      <div class="ne-photos">${stripHtml(n ? store.get('ghi_chu', n.id) || n : null, { editable: true })}</div>
      ${st.place === INBOX && n ? html`${suggestProjects({ ...n, tieu_de: st.tieu_de, noi_dung: st.noi_dung }).map((d) => html`<button class="n-suggest" data-place-proj="${d.id}">Gợi ý: xếp vào 📁 ${d.ten}</button>`)}` : ''}
      ${n ? relatedHtml('ghi_chu', { ...(store.get('ghi_chu', n.id) || n), noi_dung: st.noi_dung, du_an_id: st.du_an_id, linh_vuc_id: st.linh_vuc_id }) : ''}
      ${n ? html`<div class="ne-gan"></div>` : ''}
      <details class="ne-more" ${!n || st.place === '@du_an' && !st.du_an_id || st.place === '@linh_vuc' && !st.linh_vuc_id ? 'open' : ''}>
        <summary>${icon('folder')} <b>${placeTxt}</b>${topics.length ? ` · ${topics.join(', ')}` : ''}<span class="spacer"></span><small>Lớp ${layer(st)} · sắp xếp ▾</small></summary>
        <div class="ne-row ne-para"><span class="ne-lab">Xếp vào</span>${PARA.map((l) => html`<button class="chip ${st.place === l.key ? 'on' : ''}" data-place="${l.key}">${icon(l.ic)} ${l.name}</button>`)}</div>
        ${st.place === '@tai_nguyen' && !extraLabels({ nhan: st.nhan }).filter((x) => x !== PROMPT_LABEL).length ? html`<p class="hr-note">Tài nguyên cần một <b>chủ đề</b> (ô Chủ đề bên dưới, vd: Luật lao động, Mẫu văn bản). Không có chủ đề thì ghi chú quay về Inbox.</p>` : ''}
        ${st.place === '@du_an' ? html`<label class="ne-lab2">Dự án sẽ dùng ghi chú này<select class="ne-proj"><option value="">— chọn dự án —</option>${store.all('du_an').filter((d) => (d.trang_thai !== 'Xong' && d.trang_thai !== 'Ý tưởng') || d.id === st.du_an_id).map((d) => html`<option value="${d.id}" ${d.id === st.du_an_id ? raw('selected') : ''}>${d.ten}</option>`)}</select></label>` : ''}
        ${st.place === '@linh_vuc' ? html`<label class="ne-lab2">Lĩnh vực<select class="ne-area"><option value="">— chọn lĩnh vực —</option>${store.all('linh_vuc').sort((a, b) => (a.thu_tu || 99) - (b.thu_tu || 99)).map((a) => html`<option value="${a.id}" ${a.id === st.linh_vuc_id ? raw('selected') : ''}>${a.bieu_tuong || ''} ${a.ten}</option>`)}</select></label>` : ''}
        <div class="ne-row"><span class="ne-lab">Chủ đề</span>${extraLabels({ nhan: st.nhan }).map((x) => html`<button class="chip on" data-rm-label="${x}">${x} ✕</button>`)}<input class="ne-label" placeholder="vd: Luật lao động, HSK" list="ne-labels"><datalist id="ne-labels">${[...new Set(store.all('ghi_chu').flatMap(extraLabels))].map((x) => html`<option value="${x}">`)}</datalist></div>
        <label class="ne-lab2">Vì sao đáng nhớ?<input class="ne-why" value="${st.ly_do}" placeholder="Điều làm mình thấy “à há”…"></label>
        <div class="ne-row"><span class="ne-lab">Loại</span>${['Ghi chú', 'Kiến thức', 'Biên bản họp', KHOI, CAU_HOI].map((l) => html`<button class="chip ${st.loai === l ? 'on' : ''}" data-loai="${l}">${l}</button>`)}</div>
        ${st.loai !== CAU_HOI ? html`<label class="ne-lab2">Gắn với câu hỏi lớn<select class="ne-q"><option value="">—</option>${store.all('ghi_chu').filter((q) => q.loai === CAU_HOI).map((q) => html`<option value="${q.id}" ${q.id === st.cau_hoi_id ? raw('selected') : ''}>${q.tieu_de || q.noi_dung.slice(0, 60)}</option>`)}</select></label>` : ''}
        <input class="ne-url" type="url" placeholder="Liên kết (tùy chọn)" value="${st.url}">
        <div class="ne-row colors" role="radiogroup" aria-label="Màu">${COLORS.map((c) => html`<button class="swatch ${colorClass(c)} ${st.mau === c ? 'on' : ''}" data-color="${c}" title="${c}" aria-label="${c}"></button>`)}</div>
        ${n ? html`<p class="meta">Nguồn: ${n.nguon || '—'}</p>` : ''}
      </details>
      <div class="ne-bar">
        ${!st.checklist && st.editing ? html`<div class="ne-fmt" role="toolbar" aria-label="Định dạng">
          <button data-wrap="**" title="Đậm (lớp 2)"><b>B</b></button><button data-wrap="_" title="Nghiêng"><i>I</i></button><button data-wrap="++" title="Gạch chân"><u>U</u></button><button data-wrap="~~" title="Gạch ngang"><s>S</s></button><button data-wrap="==" title="Tô sáng (lớp 3)"><mark class="ne-hl">A</mark></button>
          <span class="ne-sep"></span><button data-pre="# " title="Tiêu đề">H</button><button data-pre="- " title="Gạch đầu dòng">•</button><button data-pre="1. " title="Đánh số">1.</button><button data-pre="- [ ] " title="Ô tích">☐</button><button data-pre="> " title="Trích dẫn">❝</button>${st.nhan.includes(PROMPT_LABEL) ? '' : html`<button data-lk title="Liên kết tới ghi chú khác (gõ [[)" aria-label="Liên kết ghi chú">${icon('link')}</button>`}
          <span class="ne-sep"></span><button class="ne-sumbtn ${st.showSum || st.tom_tat ? 'on' : ''}" data-sum title="Tóm tắt ý chính (lớp 4)">Tóm tắt</button></div>` : ''}
        <div class="ne-pop up wide" data-popbox="ai" hidden>${n && (st.noi_dung || '').trim() ? raw(String(askBox('ghi_chu', { ...n, tieu_de: st.tieu_de, noi_dung: st.noi_dung }).__raw || '').replace('<details class="ask-box">', '<details class="ask-box" open>')) : html`<p class="hint">Viết vài dòng rồi nhờ Claude tóm tắt, tách việc, soạn văn bản…</p>`}</div>
        ${!st.checklist && !st.editing ? html`<button class="ne-ib" data-edit title="Sửa" aria-label="Sửa">${icon('pen')}</button>` : ''}
        <button class="ne-ib ${st.checklist ? 'on' : ''}" data-mode title="${st.checklist ? 'Chuyển thành văn bản' : 'Danh sách việc'}" aria-label="Danh sách">${icon('list')}</button>
        <label class="ne-ib ne-addph" title="Ảnh" aria-label="Thêm ảnh">${icon('camera')}<input type="file" accept="image/*" multiple hidden data-ph-input></label>
        ${speechOK() && !st.checklist ? html`<button class="ne-ib" data-voice title="Đọc thay gõ" aria-label="Đọc thay gõ">${icon('mic')}</button>` : ''}
        <button class="ne-ib" data-pop="ai" title="Nhờ Claude" aria-label="Nhờ Claude">${icon('spark')}</button>
        <button class="ne-ib" data-new-note title="Ghi chú mới" aria-label="Ghi chú mới">${icon('compose')}</button>
      </div>`.__raw;
    if (moreOpen !== null) box.querySelector('.ne-more').open = moreOpen;
    box.querySelector('.ne-more').addEventListener('toggle', (e) => { moreOpen = e.target.open; });
    wire();
    const muc = toChecklistText(items), r = box.querySelector('.ne-rich');
    goc = st.checklist ? { raw: toChecklistText(mucTu(st.noi_dung)) === muc ? st.noi_dung : muc, seen: muc } : { raw: st.noi_dung, seen: r ? htmlToMd(r) : st.noi_dung };
    theo?.hen();
  }

  /** Đọc các ô đang gõ vào s, its (không đụng tới màn hình, nên gọi lúc đang gõ cũng được). */
  function doc(s, its) {
    const o = (sel, cu) => box.querySelector(sel)?.value ?? cu;
    const giu = (v) => (v === goc.seen ? goc.raw : v);
    s.tieu_de = o('.ne-title', s.tieu_de); s.url = o('.ne-url', s.url).trim();
    if (s.checklist) {
      box.querySelectorAll('.ne-item').forEach((inp) => { if (its[+inp.dataset.i]) its[+inp.dataset.i].text = inp.value; });
      const them = o('.ne-new', '').trim();
      if (them) its.push({ done: false, text: them });
      s.noi_dung = giu(toChecklistText(its));
    } else if (box.querySelector('.ne-rich')) s.noi_dung = giu(htmlToMd(box.querySelector('.ne-rich')));
    else s.noi_dung = o('.ne-body', s.noi_dung);
    s.tom_tat = o('.ne-sum', s.tom_tat); s.ly_do = o('.ne-why', s.ly_do);
    s.du_an_id = o('.ne-proj', s.du_an_id); s.linh_vuc_id = o('.ne-area', s.linh_vuc_id); s.cau_hoi_id = o('.ne-q', s.cau_hoi_id);
    return s;
  }
  function collect() {
    doc(st, items);
    const moi = box.querySelector('.ne-new'); if (moi) moi.value = '';
    const lab = box.querySelector('.ne-label')?.value.trim().replace(/,/g, ' ');
    if (lab && !st.nhan.includes(lab)) st.nhan.push(lab);
  }
  /** Ảnh chụp nội dung hiện tại để cất nháp (bỏ trạng thái hiển thị). */
  function chup() {
    const its = items.map((x) => ({ ...x }));
    const { editing, showSum, ...s } = doc({ ...st, nhan: [...st.nhan] }, its);
    return { st: s, items: its };
  }

  /** Gợi ý ghi chú liên quan: tính lúc máy rảnh, sau khi khung đã hiện. */
  function veGan() {
    const cho = box.querySelector('.ne-gan'); if (!cho || isPrompt({ nhan: st.nhan })) return;
    (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => {
      if (!cho.isConnected || closing) return;
      const nay = { ...(store.get('ghi_chu', n.id) || n), noi_dung: st.noi_dung, tieu_de: st.tieu_de }, I = chiMuc();
      const bo = new Set([...I.toi(nay), ...I.nguoc(n.id).map((x) => x.n)].map((x) => x.id));
      const ds = ganNhat(store.all('ghi_chu').filter((x) => !isPrompt(x) && !x.ban_trung_cua), nay, { bo, ban: store.getState().ban });
      cho.innerHTML = ds.length ? html`<section class="sub related"><h4>Có thể liên quan</h4><ul class="lk-list">${ds.map(({ n: m, cum }) => html`<li class="gan"><button type="button" class="lk" data-open="ghi_chu/${m.id}"><span class="lk-ic">${icon('note')}</span><span class="lk-t">${tenGhiChu(m) || 'Ghi chú'}<small>cùng nhắc “${cum.join('”, “')}”</small></span></button>${st.checklist || I.tim(tenGhiChu(m))?.id !== m.id ? '' : html`<button type="button" class="btn btn-ghost sm" data-gan="${m.id}">Liên kết</button>`}</li>`)}</ul></section>`.__raw : '';
    });
  }

  function wire() {
    veGan();
    const body = box.querySelector('.ne-body');
    if (body) { const grow = () => { body.style.height = 'auto'; body.style.height = Math.min(body.scrollHeight + 2, window.innerHeight * 0.55) + 'px'; }; body.addEventListener('input', grow); grow(); }
    box.querySelectorAll('[data-place]').forEach((b) => b.onclick = () => { collect(); st.place = b.dataset.place; render(); });
    box.querySelectorAll('[data-place-proj]').forEach((b) => b.onclick = () => { collect(); st.place = '@du_an'; st.du_an_id = b.dataset.placeProj; render(); });
    box.querySelectorAll('[data-rm-label]').forEach((b) => b.onclick = () => { collect(); st.nhan = st.nhan.filter((x) => x !== b.dataset.rmLabel); render(); });
    box.querySelector('.ne-label')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); collect(); render(); box.querySelector('.ne-label').focus(); } });
    box.querySelectorAll('[data-color]').forEach((b) => b.onclick = () => {
      collect();
      const sh = sheet.el.querySelector('.sheet'); sh.classList.remove(colorClass(st.mau));
      st.mau = b.dataset.color; sh.classList.add(colorClass(st.mau)); render();
    });
    box.querySelector('[data-pin]').onclick = () => { collect(); st.ghim = !st.ghim; render(); };
    box.querySelectorAll('[data-loai]').forEach((b) => b.onclick = () => { collect(); st.loai = b.dataset.loai; render(); });
    // Định dạng: giữ con trỏ và bàn phím (không vẽ lại cả trình soạn).
    const RICH = { '**': 'bold', _: 'italic', '++': 'underline', '~~': 'strike', '==': 'mark', '# ': 'h', '- ': 'ul', '1. ': 'ol', '- [ ] ': 'check', '> ': 'quote' };
    const fmtBtn = (b, key) => {
      b.onmousedown = (e) => e.preventDefault(); // giữ chữ đang chọn và bàn phím
      b.onclick = () => {
        const rich = box.querySelector('.ne-rich');
        if (rich) { richCmd(rich, RICH[key]); markActive(); return; }
        const ta = box.querySelector('.ne-body'); if (!ta) return; // ghi chú mẫu lệnh: vẫn dùng ký hiệu
        ta.focus(); if (b.dataset.wrap) wrapSel(ta, key); else prefixLines(ta, key); st.noi_dung = ta.value; ta.dispatchEvent(new Event('input'));
      };
    };
    box.querySelectorAll('[data-wrap]').forEach((b) => fmtBtn(b, b.dataset.wrap));
    box.querySelectorAll('[data-pre]').forEach((b) => fmtBtn(b, b.dataset.pre));
    // Nút đang có hiệu lực ở vị trí con trỏ (B, I, U, S) sáng lên
    const markActive = () => {
      if (!box.querySelector('.ne-rich')) return;
      [['**', 'bold'], ['_', 'italic'], ['++', 'underline'], ['~~', 'strikeThrough']].forEach(([w, c]) => { let on = false; try { on = document.queryCommandState(c); } catch { on = false; } box.querySelector(`[data-wrap="${w}"]`)?.classList.toggle('on', on); });
    };
    const rich = box.querySelector('.ne-rich');
    if (rich) {
      fixCheck(rich);
      rich.addEventListener('keyup', markActive); rich.addEventListener('mouseup', markActive); rich.addEventListener('touchend', () => setTimeout(markActive, 50));
      // Chạm ô tích: đánh dấu xong / chưa
      rich.addEventListener('click', (e) => { const bx = e.target.closest('.md-box'); if (!bx) return; const li = bx.parentElement; li.classList.toggle('done'); bx.textContent = li.classList.contains('done') ? '✓' : ''; theo?.hen(); });
      // Dán: chỉ lấy chữ thường (tránh mang định dạng lạ từ web/Word)
      rich.addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text/plain'); if (t == null) return; e.preventDefault(); document.execCommand('insertText', false, t); });
    }
    const lkb = box.querySelector('[data-lk]'); if (lkb) { lkb.onmousedown = (e) => e.preventDefault(); lkb.onclick = (e) => { e.stopPropagation(); goiY.bam(); }; }
    box.querySelector('[data-sum]')?.addEventListener('click', () => { collect(); st.showSum = true; render(); setTimeout(() => box.querySelector('.ne-sum')?.focus(), 30); });
    box.querySelectorAll('[data-edit]').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('a')) return; // bấm link thì mở link
      collect(); st.editing = true; render();
      setTimeout(() => {
        const r = box.querySelector('.ne-rich');
        if (r) { r.focus(); const sel = window.getSelection(), rg = document.createRange(); rg.selectNodeContents(r); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg); return; }
        const ta = box.querySelector('.ne-body'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      }, 30);
    }));
    box.querySelector('[data-voice]')?.addEventListener('click', (e) => dictate(e.currentTarget, box.querySelector('.ne-rich') || box.querySelector('.ne-body')));
    box.querySelector('[data-mode]').onclick = () => {
      collect();
      if (st.checklist) { st.noi_dung = items.map((i) => i.text).join('\n'); st.checklist = false; if (st.loai === 'Checklist') st.loai = 'Ghi chú'; }
      else { items = st.noi_dung.split('\n').filter((x) => x.trim()).map((t) => ({ done: false, text: t.replace(/^\s*[-*•]\s*(\[( |x|X)\]\s?)?/, '') })).map((x, i) => ({ ...x, done: !!mucTu(st.noi_dung)[i]?.done })); st.noi_dung = toChecklistText(items); st.checklist = true; }
      render();
    };
    box.querySelectorAll('.ne-items input[type=checkbox]').forEach((c) => c.onchange = () => { collect(); items[+c.dataset.i].done = c.checked; render(); });
    box.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { collect(); items.splice(+b.dataset.del, 1); render(); });
    const nw = box.querySelector('.ne-new');
    nw?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); collect(); render(); box.querySelector('.ne-new').focus(); } });
    box.querySelector('[data-done]').onclick = () => (lui ? lui() : sheet.close());
    box.querySelector('[data-phien-ban]')?.addEventListener('click', () => { const ma = n.id; sheet.close(); setTimeout(() => moPhienBan(ma), 220); });
    box.querySelector('[data-so-sanh]')?.addEventListener('click', () => { const ma = n.id; sheet.close(); setTimeout(() => moSoSanh(ma), 220); });
    box.querySelectorAll('[data-pop]').forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      const pop = box.querySelector(`[data-popbox="${b.dataset.pop}"]`);
      const show = pop.hidden;
      box.querySelectorAll('[data-popbox]').forEach((x) => { x.hidden = true; });
      pop.hidden = !show;
    });
    box.querySelectorAll('[data-popbox] button').forEach((b) => b.addEventListener('click', () => setTimeout(() => box.querySelectorAll('[data-popbox]').forEach((x) => { x.hidden = true; }), 0)));
    box.querySelector('[data-finish]').onclick = () => { document.activeElement?.blur?.(); };
    box.querySelector('[data-new-note]').onclick = () => { sheet.close(); setTimeout(() => openNote(null), 220); };
    box.querySelector('[data-copy]').onclick = async () => { collect(); if (await copyText(noteText(st))) toast('Đã sao chép'); };
    box.querySelector('[data-addvar]')?.addEventListener('click', () => {
      const ta = box.querySelector('.ne-body'); if (!ta) return;
      const name = prompt('Tên chỗ trống (ví dụ: đơn vị nhận, hạn, nội dung)'); if (!name) return;
      const ins = `{{${name.trim()}}}`; const a = ta.selectionStart, b = ta.selectionEnd;
      ta.value = ta.value.slice(0, a) + ins + ta.value.slice(b); ta.focus(); ta.selectionStart = ta.selectionEnd = a + ins.length;
    });
    box.querySelector('[data-trash]')?.addEventListener('click', async () => {
      closing = 'trash'; theo.dung(); xoaNhap(khoa());
      sheet.close();
      try {
        await store.archive('ghi_chu', n.id);
        toast('Đã xóa ghi chú', { actionLabel: 'Hoàn tác', onAction: () => store.restore('ghi_chu', n.id) });
      } catch (err) { errorToast(err); }
    });
    box.querySelector('[data-totask]')?.addEventListener('click', async () => {
      collect();
      try {
        const pl = placeData(), noi = {};
        ['du_an_id', 'linh_vuc_id'].forEach((k) => { if (pl[k]) noi[k] = pl[k]; });
        const v = await store.createRec('viec', { ten: (st.tieu_de || mdPlain(st.noi_dung).split('\n').find((x) => x.trim()) || 'Việc từ ghi chú').trim().slice(0, 120), mo_ta: st.noi_dung, ...noi });
        // Nối hai chiều: ghi chú hiện "Việc tạo từ ghi chú", việc hiện ghi chú gốc.
        await store.update('ghi_chu', n.id, { lien_ket: [...new Set([...(store.get('ghi_chu', n.id)?.lien_ket || []), v.id])] });
        toast('Đã tạo việc, có liên kết về ghi chú này', { kind: 'ok', actionLabel: 'Mở việc', onAction: () => document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'viec/' + (store.get('viec', v.id)?.id || v.id) })) });
      } catch (err) { errorToast(err); }
    });
    box.querySelector('[data-ph-input]').onchange = (e) => { const fs = [...e.target.files]; e.target.value = ''; attach(fs); };
    box.querySelectorAll('[data-photo]').forEach((b) => b.onclick = () => openPhoto(b.dataset.photo, n?.id));
  }

  /** Trường lưu theo nơi PARA đã chọn. */
  function placeData() {
    const extra = extraLabels({ nhan: st.nhan });
    let place = st.place;
    if (place === '@du_an' && !st.du_an_id) place = INBOX;      // chưa chọn dự án: để Inbox
    if (place === '@linh_vuc' && !st.linh_vuc_id) place = INBOX;
    if (place === INBOX) return { nhan: [INBOX, ...extra], du_an_id: '', linh_vuc_id: '' };
    if (place === '#3_Archive') return { nhan: ['#3_Archive', ...extra], du_an_id: st.du_an_id, linh_vuc_id: st.linh_vuc_id };
    if (place === '@du_an') return { nhan: [SORTED, ...extra], du_an_id: st.du_an_id, linh_vuc_id: store.get('du_an', st.du_an_id)?.linh_vuc_id || st.linh_vuc_id || '' };
    if (place === '@linh_vuc') return { nhan: [SORTED, ...extra], du_an_id: '', linh_vuc_id: st.linh_vuc_id };
    return { nhan: [SORTED, ...extra], du_an_id: '', linh_vuc_id: '' };
  }

  // Ảnh: ghi chú mới thì lưu nháp trước để có mã, rồi xếp ảnh vào hàng gửi.
  async function ensureNote() {
    if (n) return n;
    collect();
    const data = {
      tieu_de: st.tieu_de.trim() || (st.noi_dung.trim() ? '' : 'Ảnh ' + new Date().toLocaleDateString('vi-VN')), noi_dung: st.noi_dung, mau: st.mau, ghim: st.ghim,
      loai: st.checklist ? 'Checklist' : st.loai, ...placeData()
    };
    ['du_an_id', 'linh_vuc_id'].forEach((k) => { if (!data[k]) delete data[k]; });
    try {
      const rec = await store.createRec('ghi_chu', data);
      n = rec; st.tieu_de = rec.tieu_de; xoaNhap('ghi_chu:moi'); theo.hen();
      if (rec.id.startsWith('tmp-')) { toast('Đang mất mạng: ghi chú đã giữ trên máy, có mạng rồi thêm ảnh nhé.', { kind: 'error' }); return null; }
      return n;
    } catch (err) { errorToast(err); return null; }
  }
  async function attach(files) {
    if (!files.length) return;
    const note = await ensureNote();
    if (!note) return;
    collect();
    toast(`Đang nén ${files.length} ảnh…`);
    await addPhotos(note.id, files);
    render();
  }
  const goiY = batGoiY(box, () => n?.id);
  box.addEventListener('click', (e) => {
    const g = e.target.closest('[data-gan]'), moi = e.target.closest('[data-lk-moi]');
    if (g) {
      const m = store.get('ghi_chu', g.dataset.gan); if (!m) return;
      collect(); st.noi_dung = st.noi_dung.replace(/\s+$/, '') + (st.noi_dung.trim() ? '\n\n' : '') + `[[${tenSach(tenGhiChu(m))}]]`; render();
      toast('Đã thêm liên kết vào cuối ghi chú');
    } else if (moi) openNote(null, { defaults: { tieu_de: moi.dataset.lkMoi } });
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.md-lk')) { e.preventDefault(); e.target.click(); } });
  box.addEventListener('paste', (e) => {
    const fs = [...(e.clipboardData?.files || [])].filter((f) => /^image\//.test(f.type));
    if (fs.length) { e.preventDefault(); attach(fs); }
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sheet.close(); });
  box.addEventListener('focusin', (e) => { if (e.target.matches('input, textarea')) { const f = box.querySelector('[data-finish]'); if (f) f.hidden = false; } });
  box.addEventListener('focusout', () => setTimeout(() => { if (!box.contains(document.activeElement) || !document.activeElement.matches('input, textarea')) { const f = box.querySelector('[data-finish]'); if (f) f.hidden = true; } }, 120));
  box.addEventListener('click', (e) => { if (!e.target.closest('[data-popbox],[data-pop]')) box.querySelectorAll('[data-popbox]').forEach((x) => { x.hidden = true; }); });
  const refreshStrip = () => { const el = box.querySelector('.ne-photos'); if (el && n && box.isConnected) el.innerHTML = stripHtml(store.get('ghi_chu', n.id) || n, { editable: true })?.__raw || ''; box.querySelectorAll('[data-photo]').forEach((b) => b.onclick = () => openPhoto(b.dataset.photo, n?.id)); };
  thoiNgheAnh = onPhotos(refreshStrip);

  async function save() {
    if (closing === 'trash') return;
    try { collect(); } catch { theo.cat(); return; }
    theo.dung();
    const data = {
      tieu_de: st.tieu_de.trim(), noi_dung: st.noi_dung, mau: st.mau, ghim: st.ghim, url: st.url,
      loai: st.checklist ? 'Checklist' : st.loai, tom_tat: st.tom_tat.trim(), ly_do: st.ly_do.trim(), cau_hoi_id: st.cau_hoi_id, ...placeData()
    };
    try {
      if (n) {
        const diff = {};
        // Chỉ mở ra xem: màu, loại mặc định không tính là sửa (ghi chú khỏi nhảy lên đầu danh sách).
        if (!n.mau && data.mau === 'Trắng') data.mau = n.mau; if (!n.loai && data.loai === 'Ghi chú') data.loai = n.loai;
        for (const k of Object.keys(data)) if (JSON.stringify(n[k] ?? '') !== JSON.stringify(data[k] ?? '')) diff[k] = data[k];
        const p = Object.keys(diff).length ? store.update('ghi_chu', n.id, diff, { goc: n }) : null; // đã vào hàng chờ gửi trên máy
        xoaNhap(khoa()); await p;
      } else {
        if (!data.tieu_de && !data.noi_dung.trim()) { xoaNhap(khoa()); return; } // ghi chú trống: bỏ, như Keep
        ['url', 'tom_tat', 'ly_do', 'du_an_id', 'linh_vuc_id', 'cau_hoi_id'].forEach((k) => { if (!data[k]) delete data[k]; });
        const p = store.create('ghi_chu', data); xoaNhap(khoa()); await p;
        toast(`Đã lưu vào ${paraName(paraOf(data))}`, { kind: 'ok' });
      }
    } catch (err) { errorToast(err); }
  }

  render();
  dau = JSON.stringify(chup());
  const vanGoc = { tieu_de: n?.tieu_de || '', noi_dung: n?.noi_dung || '' };
  theo = theoDoiNhap(box, () => {
    const c = chup(), trong = !c.st.tieu_de.trim() && !c.st.noi_dung.trim();
    return { khoa: khoa(), data: (!nhap && JSON.stringify(c) === dau) || (!n && trong) ? null : { ...c, goc: vanGoc } };
  });
  // Máy khác vừa sửa ghi chú đang mở: chưa gõ gì thì nạp bản mới, đang gõ dở thì báo và để máy chủ giữ cả hai bản.
  const CHU = ['tieu_de', 'noi_dung', 'tom_tat'];
  thoiNgheKho = store.subscribe(() => {
    if (!n || closing || noiKhac || !box.isConnected) return;
    const cur = store.get('ghi_chu', n.id);
    if (!cur || CHU.every((k) => (cur[k] || '') === (n[k] || ''))) return;
    if (!nhap && JSON.stringify(chup()) === dau && !box.contains(document.activeElement)) { closing = 'trash'; theo.dung(); openNote(cur.id, { lui }); return; }
    noiKhac = true;
    const p = document.createElement('p'); p.className = 'ne-bao'; p.setAttribute('role', 'status');
    p.textContent = 'Ghi chú này vừa được sửa ở máy khác. Phần đang viết ở đây sẽ được giữ thành bản riêng, không đè lên bản kia.';
    box.querySelector('.ne-top').after(p);
  });
  if (nhap) { theo.cat(); toast('Đã khôi phục phần đang viết dở'); }
  setTimeout(() => (n ? null : (box.querySelector('.ne-new') || box.querySelector('.ne-rich') || box.querySelector('.ne-body'))?.focus()), 80);
  return sheet;
}

// ---------- Ghi bằng giọng nói (Web Speech API, tiếng Việt) ----------
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechOK = () => !!SR();
let rec = null;
export function dictate(btn, ta) {
  if (rec) { rec.stop(); return; }
  const R = SR(); if (!R) return;
  rec = new R(); rec.lang = 'vi-VN'; rec.continuous = true; rec.interimResults = false;
  btn.textContent = '⏺ Đang nghe… chạm để dừng'; btn.classList.add('on');
  rec.onresult = (e) => {
    let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
    if (!t) return;
    if (ta.isContentEditable) { // ô soạn trực tiếp: thêm vào cuối
      ta.focus(); const sel = window.getSelection(), rg = document.createRange(); rg.selectNodeContents(ta); rg.collapse(false); sel.removeAllRanges(); sel.addRange(rg);
      document.execCommand('insertText', false, (ta.textContent.trim() ? ' ' : '') + t.trim());
    } else { ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + t.trim(); ta.dispatchEvent(new Event('input')); }
  };
  rec.onerror = (e) => toast('Không nghe được: ' + (e.error || ''));
  rec.onend = () => { rec = null; btn.textContent = '🎤 Nói'; btn.classList.remove('on'); };
  rec.start();
}

export const notesTab = () => tab;
export const notesQuery = () => query;
export const setNotesTab = (t) => { tab = t; query = ''; veDau(); localStorage.setItem('bnth.noteTab', t); };
/** Ghi chú đang nằm ở Inbox (chưa xếp): không có nhãn chính, không phải mẫu lệnh hay khối dựng sẵn/câu hỏi lớn. */
export const isInboxNote = (n) => paraOf(n) === INBOX && !(n.nhan || []).includes('#Prompt') && !isSpecial(n);
/** Số mục Inbox: ghi chú chưa xếp + mục Inbox cũ chưa xử lý (nếu còn). */
export const inboxCount = () => store.all('ghi_chu').filter(isInboxNote).length + store.all('inbox').filter((i) => !i.da_xu_ly).length;
// Liên kết có data-open-inbox → mở Ghi chú ở tab Inbox.
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-open-inbox]')) setNotesTab(INBOX); }, true);
export { esc };
