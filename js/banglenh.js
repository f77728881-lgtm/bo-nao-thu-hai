// Bảng lệnh (Cmd+K / Ctrl+K): gõ để tìm bản ghi, tạo mới, chuyển màn. Mở được cả khi đang gõ dở chỗ khác.
import * as store from './store.js';
import { html, fold } from './util.js';
import { icon } from './icons.js';
import { onTyping, TABLE_META } from './ui.js';
import { parse } from './quickadd.js';
import { dsBoLoc } from './boloc.js';

const MAN = [['hom-nay', 'Hôm nay', 'today'], ['ghi-chu', 'Ghi chú', 'note'], ['viec', 'Việc', 'task'], ['kanban', 'Bảng Kanban', 'task'], ['ma-tran', 'Ma trận ưu tiên', 'task'], ['lich-ngay', 'Lịch ngày, xếp giờ làm', 'calendar'], ['cho', 'Đang chờ người khác', 'clock'], ['van-ban', 'Văn bản', 'doc'], ['lich', 'Lịch', 'calendar'], ['lich-con', 'Lịch học của con', 'calendar'], ['para', 'PARA', 'grid'], ['dia-diem', 'Địa điểm', 'place'], ['nguoi', 'Người quen', 'people'], ['danh-ba', 'Danh bạ', 'user'], ['hanh-trinh', 'Chuyến đi', 'travel'], ['tu-sach', 'Tủ sách', 'book'], ['ren-luyen', 'Rèn luyện, thói quen', 'spark'], ['nhat-ky', 'Nhìn lại', 'moon'], ['on-tuan', 'Ôn tuần', 'calendar'], ['nhan-su', 'Nhân sự', 'people'], ['tai-chinh', 'Tài chính', 'cash'], ['tim', 'Tìm và hỏi', 'search'], ['cai-dat', 'Cài đặt, sao lưu, xuất nhập', 'settings'], ['them', 'Tất cả mục', 'more']];
let mo = null;

/** Các dòng cho câu gõ q. lam: việc app làm được { taoGhiChu, taoViec, taoLoai, dongBo, hoi, khepNgay, doiSangToi, moBanGhi, diToi }. */
export function dongLenh(q, lam) {
  const f = fold(q), khop = (s) => f.split(' ').every((t) => fold(s).includes(t));
  const tao = [['Ghi chú mới', 'note', () => lam.taoGhiChu('')], ['Danh sách việc mới (ô tích)', 'list', () => lam.taoGhiChu('', true)], ['Việc mới', 'task', () => lam.taoLoai('viec')], ['Sự kiện mới', 'calendar', () => lam.taoLoai('su_kien')], ['Văn bản mới', 'doc', () => lam.taoLoai('van_ban')], ['Dự án mới', 'folder', () => lam.taoLoai('du_an')], ['Nhập nhanh', 'plus', () => lam.nhapNhanh()]];
  const khac = [['Đồng bộ ngay', 'refresh', lam.dongBo], ['Khép lại ngày', 'moon', lam.khepNgay], ['Hỏi Claude', 'spark', () => lam.hoi(q)], ['Đổi giao diện sáng / tối', 'sun', lam.doiSangToi]];
  const L = [], them = (nhom, ds) => ds.forEach(([ten, ic, chay, phu]) => L.push({ nhom, ten, ic, chay, phu }));
  const man = MAN.filter(([, t]) => khop(t)).map(([r, t, ic]) => [t, ic, () => lam.diToi(r)]);
  const loc = dsBoLoc().map((r) => ['Bộ lọc: ' + r.ten, 'search', () => lam.moBoLoc(r.id)]);
  if (!f) {
    const gan = store.all('ghi_chu').sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).slice(0, 4);
    them('Tạo', tao); them('Ghi chú vừa sửa', gan.map((n) => [tenBanGhi('ghi_chu', n), 'note', () => lam.moBanGhi('ghi_chu', n.id)]));
    them('Đi tới', man.slice(0, 8)); them('Bộ lọc ghi chú', loc.slice(0, 6)); them('Lệnh', khac);
    return L;
  }
  const kq = store.search(q, { limit: 8 }).map(({ table, rec }) => [tenBanGhi(table, rec), TABLE_META[table]?.ic || 'doc', () => lam.moBanGhi(table, rec.id), TABLE_META[table]?.label]);
  // Gõ đúng tên màn hay lệnh thì đưa lên trước kết quả tìm.
  const dau = (ds) => ds.filter(([t]) => khop(t));
  them('Đi tới', man.slice(0, 5)); them('Bộ lọc ghi chú', dau(loc)); them('Tạo', dau(tao)); them('Lệnh', dau(khac));
  them('Tìm thấy', kq);
  const p = parse(q, { areas: store.all('linh_vuc'), projects: store.all('du_an') });
  them('Tạo từ câu này', [[`Thêm việc “${(p.title || q).trim().slice(0, 80)}”`, 'task', () => lam.taoViec(q)], [`Thêm ghi chú “${q.trim().slice(0, 80)}”`, 'note', () => lam.taoGhiChu(q.trim())], [`Tìm và hỏi “${q.trim().slice(0, 60)}”`, 'search', () => lam.tim(q.trim())]]);
  return L;
}
const tenBanGhi = (t, r) => String((t === 'ghi_chu' ? r.tieu_de || String(r.noi_dung || '').split('\n').find((x) => x.trim()) : t === 'van_ban' ? [r.so_hieu, r.trich_yeu].filter(Boolean).join(' · ') : store.titleOf(t, r)) || '(không tiêu đề)').replace(/^\s*[-*]\s*\[[ xX]\]\s?|\*\*|==/g, '').slice(0, 110);

export const dangMo = () => !!mo;
export function dongBangLenh() { mo?.dong(); }

export function moBangLenh(lam) {
  if (mo) { mo.dong(); return; }
  const truoc = document.activeElement, w = document.createElement('div');
  w.className = 'bl-nen';
  w.innerHTML = html`<div class="bl" role="dialog" aria-modal="true" aria-label="Bảng lệnh">
    <div class="bl-o">${icon('search')}<input id="bl-input" type="text" role="combobox" aria-expanded="true" aria-controls="bl-ds" aria-autocomplete="list" placeholder="Tìm, tạo, hoặc đi tới…" autocomplete="off" autocorrect="off" spellcheck="false"><kbd>Esc</kbd></div>
    <div class="bl-ds" id="bl-ds" role="listbox" aria-label="Kết quả"></div></div>`.__raw;
  const inp = w.querySelector('input'), ds = w.querySelector('.bl-ds');
  let L = [], chon = 0, daGo = '';
  const danh = () => { ds.querySelectorAll('[role=option]').forEach((el, i) => el.setAttribute('aria-selected', String(i === chon))); const el = ds.querySelector(`#bl-${chon}`); inp.setAttribute('aria-activedescendant', el ? el.id : ''); el?.scrollIntoView({ block: 'nearest' }); };
  const ve = () => {
    daGo = inp.value; L = dongLenh(inp.value.trim(), lam); chon = 0;
    let nhom = '';
    ds.innerHTML = L.map((x, i) => { const h = x.nhom !== nhom ? html`<h4 role="presentation">${nhom = x.nhom}</h4>` : ''; return html`${h}<div role="option" id="bl-${i}" data-i="${i}">${icon(x.ic)}<span>${x.ten}</span>${x.phu ? html`<small>${x.phu}</small>` : ''}</div>`.__raw; }).join('');
    danh();
  };
  const dong = (tra = true) => { w.remove(); mo = null; document.removeEventListener('keydown', phim, true); if (tra) truoc?.focus?.(); };
  const chay = (i) => { const x = L[i]; if (!x) return; dong(false); x.chay(); };
  const phim = (e) => {
    if (e.isComposing) return; // đang ghép dấu tiếng Việt
    const k = e.key;
    if (k === 'Escape') dong();
    else if (k === 'ArrowDown' || k === 'ArrowUp') { chon = (chon + (k === 'ArrowDown' ? 1 : -1) + L.length) % Math.max(L.length, 1); danh(); }
    else if (k === 'Enter') { if (inp.value !== daGo) ve(); chay(chon); }
    else if (k === 'Tab') inp.focus();
    else if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'k') dong();
    else { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  };
  document.addEventListener('keydown', phim, true);
  onTyping(inp, ve, 60);
  w.addEventListener('mousedown', (e) => { if (e.target === w) { e.preventDefault(); dong(); } });
  ds.addEventListener('mousemove', (e) => { const o = e.target.closest('[data-i]'); if (o && +o.dataset.i !== chon) { chon = +o.dataset.i; danh(); } });
  ds.addEventListener('click', (e) => { const o = e.target.closest('[data-i]'); if (o) chay(+o.dataset.i); });
  mo = { dong }; document.body.appendChild(w); ve(); inp.focus();
}
