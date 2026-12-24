// Khung app: điều hướng, thanh tab, nhập nhanh, đồng bộ định kỳ.
import { bindGg } from './hoso.js';
import { vanKhanView, bindVanKhan } from './vankhan.js';
import { openEventView } from './eventview.js';
import { isLocked, lockView, bindLock } from './lock.js';
import { micButton } from './voice.js';
import './emojicon.js';
import './dnd.js';
import { ibAction } from './inbox.js';
import { openTaskActions } from './taskquick.js';
import { CONFIG } from './config.js';
import { Auth, isDemo } from './api.js';
import * as store from './store.js';
import * as V from './views.js';
import { choView } from './cho.js';
import { openRecord } from './form.js';
import { parse, ghiChuTu } from './quickadd.js';
import { docNhap, xoaNhap, dsNhap, theoDoiNhap } from './nhap.js';
import { notesView, bindNotes, openNote, notesQuery, setNotesTab } from './notes.js';
import { travelView, bindTravel, openTrip, setTravelTab } from './travel.js';
import { settingsView, bindSettings, applyPrefs, setPref } from './settings.js';
import { veMoi, vePhanKhac } from './vedan.js';
import { moBangLenh, dongBangLenh, dangMo } from './banglenh.js';
import { batBaoTrung } from './trung.js';
import { captureShare, handlePendingShare } from './share.js';
import { journalView, bindJournal, openReview } from './review.js';
import { lichConView } from './lichcon.js';
import { epCheck } from './epbuoc.js';
import { trainingView, bindTraining, toggleHabit, openSession, openProgram } from './training.js';
import { toast, errorToast, openSheet, closeSheet, TABLE_META, onTyping } from './ui.js';
import { html, esc, whenLabel, debounce, today } from './util.js';
import * as gcal from './extcal.js';
import { handleFlash } from './flashcards.js';
import * as weather from './weather.js';
import { openWeekly, weeklyView } from './weekly.js';
import { openHabitWizard, openChain } from './habitwizard.js';
import { startPhotoQueue } from './photos.js';
import { paraView, bindPara } from './para.js';
import { iconHtml } from './icons.js';
import { lichNgayView, bindLichNgay, ngayDangXem, moXep, datNgay } from './lichngay.js';
import { ganThanh } from './taptrung.js';
import { placesView, bindPlaces, openCheckIn, setPlaceSub } from './places.js';
import { peopleView, bindPeople, openPerson, openPersonNote, personInText } from './nguoi.js';
import { bindKetNoiOnce } from './ketnoi_ui.js';
import { openMarket } from './market.js';
import { openAsk } from './claude.js';
import { tasksView, bindTasks, openTaskList } from './tasks.js';
import { hrView, bindHr, bindHrLinks } from './hr.js';
import { financeView, bindFinance } from './finance.js';
import { shelfView, bindShelf, openReadStart, askPages, mountReadBar, refreshBar, openBook, readCardAction, quickStart } from './reading.js';

const main = document.getElementById('main');
let searchQ = '';

// ---------------- Điều hướng ----------------
const ROUTES = {
  'hom-nay': () => V.todayView(),
  'ghi-chu': () => notesView(),
  'hanh-trinh': () => travelView(),
  'dia-diem': () => placesView(),
  nguoi: () => peopleView(),
  'cai-dat': () => settingsView(),
  'ren-luyen': () => trainingView(),
  'lich-con': () => lichConView(),
  'nhat-ky': () => journalView(),
  'on-tuan': () => weeklyView(),
  'tu-sach': () => shelfView(),
  para: () => paraView(),
  'danh-ba': () => V.contactsView(),
  viec: () => tasksView(),
  'ma-tran': () => { V.setTaskMode('matrix'); return V.tasksView(); },
  kanban: () => { V.setTaskMode('kanban'); return V.tasksView(); },
  'lich-ngay': () => lichNgayView(V.lichCuaAnh(ngayDangXem())),
  cho: () => choView(),
  'nhan-su': () => hrView(render),
  'tai-chinh': () => financeView(),
  'van-ban': () => V.docsView(),
  lich: () => V.calendarView(),
  tim: () => V.searchView(searchQ, render),
  them: () => V.moreView(),
  'van-khan': (a) => vanKhanView(a),
  bang: (t) => (TABLE_META[t] ? V.tableView(t) : V.moreView())
};

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return parts.length ? parts : ['hom-nay'];
}

/** Khóa nhận diện mục <details>: chỉ chữ và số (emoji có thể đã đổi thành icon). */
const sumKey = (s) => s.textContent.replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);

// Mốc lần vẽ gần nhất: đồng bộ nền chỉ vẽ lại khi dữ liệu đổi, sang ngày mới, hoặc quá 5 phút (dải giờ, việc sắp tới).
let veNgam = false, srcCu = '', dauCu = '', mocVe = '', lucVe = 0;
const mocHien = () => { const s = store.getState(); return [s.ban, today(), document.body.dataset.route === 'cai-dat' ? [s.outbox.length, s.lastSync].join() : ''].join('|'); };
function ghiMoc() { mocVe = mocHien(); lucVe = Date.now(); }

function render() {
  if (!Auth.valid() && !store.all('viec').length && !isDemo()) return renderLogin();
  const [route, arg] = parseHash();
  // Lối tắt "Đọc sách 30 phút" (giữ lâu biểu tượng app): về Hôm nay rồi bắt đầu đếm.
  if (route === 'doc-ngay') { history.replaceState(null, '', '#/hom-nay'); setTimeout(() => quickStart(), 900); return render(); }
  document.body.dataset.route = route;
  // Liên kết từ Google Calendar: #/viec/V-xxx → mở bản ghi
  if (arg && store.schema()?.[route.replace('-', '_')] && route !== 'bang') {
    const table = route.replace('-', '_');
    // Bỏ mã bản ghi khỏi địa chỉ: đóng khung (kể cả vuốt Back) thì về danh sách, không mở lại bản ghi
    history.replaceState(history.state, '', '#/' + route);
    setTimeout(() => (table === 'ghi_chu' ? openNote(arg) : table === 'chuyen_di' ? openTrip(arg) : openRecord(table, arg)), 0);
  }
  const view = ROUTES[route] || ROUTES['hom-nay'];
  const focusId = ['search-input', 'note-search'].includes(document.activeElement?.id) ? document.activeElement.id : null;
  if (focusId === 'search-input') searchQ = document.activeElement.value;
  const keepFocus = !!focusId;
  const caret = keepFocus ? document.activeElement.selectionStart : 0;
  // Tài chính, Nhân sự: khóa riêng tư (PIN / Face ID) nếu anh đã bật.
  const LOCKED = { 'tai-chinh': 'Tài chính', 'nhan-su': 'Nhân sự' };
  if (LOCKED[route] && isLocked()) {
    main.innerHTML = lockView(LOCKED[route]).__raw;
    document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.route === 'them'));
    bindLock(main, render); renderStatus(); return;
  }
  // Giữ các mục đang mở (<details>) khi vẽ lại cùng trang: nhận diện bằng chữ ở dòng tóm tắt.
  const openKeys = document.body.dataset.lastRoute === route ? new Set([...main.querySelectorAll('details[open] > summary')].map(sumKey)) : new Set();
  const newRoute = document.body.dataset.lastRoute !== route;
  if (newRoute && route === 'dia-diem') setPlaceSub(''); // bấm Địa điểm ở thanh dưới: về trang chính
  document.body.dataset.lastRoute = route;
  const src = view(arg).__raw;
  // Hôm nay và Ghi chú: chỉ thay khối nào khác lần vẽ trước. Màn khác vẽ lại cả màn, trừ lần vẽ ngầm mà không có gì đổi.
  const vePhan = route === 'hom-nay' || route === 'ghi-chu';
  const nen = veNgam; veNgam = false;
  const dau = route + '/' + (arg || '');
  if (nen && !newRoute && !vePhan && src === srcCu && dau === dauCu) { ghiMoc(); renderStatus(); return; }
  srcCu = src; dauCu = dau;
  if (vePhan && !newRoute) vePhanKhac(main, src, route === 'ghi-chu' ? (h) => bindNotes(h, render) : null);
  else if (vePhan) { veMoi(main, src); if (route === 'ghi-chu') bindNotes(main, render); }
  else main.innerHTML = src;
  ghiMoc();
  if (newRoute) { main.classList.remove('view-enter'); void main.offsetWidth; main.classList.add('view-enter'); } // hiện dần khi đổi màn
  if (openKeys.size) main.querySelectorAll('details > summary').forEach((s) => { if (openKeys.has(sumKey(s))) s.parentElement.open = true; });
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.route === route || ((route === 'bang' || route === 'van-khan') && a.dataset.route === 'them') || ((route === 'ma-tran' || route === 'kanban' || route === 'lich-ngay' || route === 'cho') && a.dataset.route === 'viec')));
  if (route === 'ghi-chu') { const o = main.querySelector('#note-search'); if (o && o !== document.activeElement) o.value = notesQuery(); }
  if (route === 'hanh-trinh') bindTravel(main, render);
  if (route === 'dia-diem') bindPlaces(main, render, (k) => { setTravelTab(k); location.hash = '#/hanh-trinh'; });
  if (route === 'nguoi') bindPeople(main, render);
  if (route === 'cai-dat') bindSettings(main, render);
  if (route === 'ren-luyen') bindTraining(main, render);
  if (route === 'nhat-ky') bindJournal(main);
  if (route === 'tu-sach') bindShelf(main, render);
  if (route === 'para') bindPara(main);
  if (route === 'van-khan') { bindVanKhan(main, render); if (newRoute) window.scrollTo(0, 0); }
  if (route === 'viec') bindTasks(main, render);
  if (route === 'lich-ngay') bindLichNgay(main, render, newRoute);
  if (route === 'nhan-su') bindHr(main, render);
  if (route === 'tai-chinh') bindFinance(main, render);
  if (route === 'tim') {
    const inp = main.querySelector('#search-input');
    if (inp) onTyping(inp, (v) => { searchQ = v; refreshSearch(); });
    bindSearchResults();
  }
  if (route === 'danh-ba') main.querySelectorAll('[data-contact-tab]').forEach((b) => b.addEventListener('click', () => { V.setContactTab(b.dataset.contactTab); render(); }));
  if (keepFocus || route === 'tim') {
    const inp = document.getElementById(focusId || 'search-input');
    if (inp && inp !== document.activeElement) { inp.focus(); if (keepFocus) inp.setSelectionRange(caret, caret); }
  }
  renderStatus();
  const nc = V.navCounts();
  document.querySelectorAll('[data-nav-n]').forEach((el) => { const n = nc[el.dataset.navN] || 0; el.hidden = !n; el.textContent = n > 99 ? '99+' : n; });
}

function renderLogin() {
  main.innerHTML = `<div class="login">
    <img class="login-logo" src="icons/icon.svg" alt="" width="72" height="72">
    <h1>${esc(CONFIG.APP_NAME)}</h1>
    <p>Đăng nhập bằng tài khoản Google chủ sở hữu để mở dữ liệu của bạn.</p>
    <div id="gsi-btn"></div>
    ${CONFIG.GOOGLE_CLIENT_ID ? '' : '<p class="hint">Chưa cấu hình GOOGLE_CLIENT_ID trong web/js/config.js. Xem docs/GIAI_DOAN_2.md, hoặc mở <a href="?demo">bản demo</a>.</p>'}
  </div>`;
  Auth.renderButton(document.getElementById('gsi-btn'));
}

function renderStatus() {
  const s = store.getState();
  const el = document.getElementById('sync-status');
  let text, cls;
  if (s.luuLoi) { text = '⚠️ Máy hết chỗ lưu, đừng đóng app khi chưa có mạng'; cls = 'warn'; }
  else if (s.syncing) { text = 'Đang đồng bộ…'; cls = 'busy'; }
  else if (!s.online) { text = s.outbox.length ? `Ngoại tuyến · ${s.outbox.length} thay đổi chờ gửi` : 'Ngoại tuyến'; cls = 'off'; }
  else if ((s.failed || []).length) { text = `⚠️ ${s.failed.length} thay đổi chưa lưu`; cls = 'warn'; }
  else if (!Auth.valid()) { text = 'Cần đăng nhập lại'; cls = 'warn'; }
  else if (s.error && s.error.code !== 'CANH_BAO') { text = 'Lỗi đồng bộ'; cls = 'warn'; }
  else { text = isDemo() ? 'Bản demo' : (s.lastSync ? 'Đã đồng bộ' : ''); cls = 'ok'; }
  el.textContent = text;
  el.className = `sync-status ${cls}`;
  el.title = s.error ? s.error.message : '';
}

/** Thay đổi bị máy chủ từ chối: mở lại để sửa (nội dung đã gõ vẫn còn) hoặc bỏ. */
function openFailed() {
  const box = document.createElement('div');
  const draw = () => {
    const L = store.failedList();
    if (!L.length) { closeSheet(); renderStatus(); return; }
    box.innerHTML = `<p class="hint">Máy chủ không nhận các thay đổi này. Nội dung anh gõ vẫn còn: mở lại để sửa rồi lưu, hoặc bỏ.</p>
      <ul class="ios-list">${L.map((f, i) => `<li class="fail-row"><div class="ios-t">${esc((TABLE_META[f.table]?.icon || '') + ' ' + (f.data.ten || f.data.tieu_de || f.data.so_hieu || f.data.noi_dung || '(không tên)').toString().slice(0, 80))}<small>${f.op === 'create' ? 'Thêm mới' : 'Sửa'} · ${esc(f.msg)}</small></div>
        <div class="fail-acts"><button class="btn btn-primary" data-f-open="${i}">Mở lại để sửa</button><button class="btn btn-ghost" data-f-drop="${i}">Bỏ</button></div></li>`).join('')}</ul>`;
    box.querySelectorAll('[data-f-open]').forEach((b) => (b.onclick = () => {
      const f = store.failedList()[+b.dataset.fOpen];
      // Chỉ gỡ khỏi danh sách khi đã bấm Lưu lại; đóng ngang thì mục này vẫn còn.
      const onLuu = () => { const i = store.failedList().indexOf(f); if (i >= 0) store.dropFailed(i); };
      openRecord(f.table, f.op === 'create' || !store.get(f.table, f.id) ? null : f.id, {}, { phu: f.data, onLuu });
    }));
    box.querySelectorAll('[data-f-drop]').forEach((b) => (b.onclick = () => { store.dropFailed(+b.dataset.fDrop); draw(); }));
  };
  openSheet(box, { title: 'Thay đổi chưa lưu được' });
  draw();
}

// ---------------- Sự kiện giao diện ----------------
document.addEventListener('click', async (e) => {
  const hint = e.target.closest?.('main .hint');
  if (hint && !e.target.closest('a,button,input,select,label') && (hint.scrollHeight > hint.clientHeight + 2 || hint.classList.contains('open'))) { hint.classList.toggle('open'); return; }
  if (e.target.closest('[data-bang-lenh]')) { e.preventDefault(); moBangLenh(lamLenh); return; }
  const tip = e.target.closest('[data-ask-go],[data-ask-tip-off]');
  if (tip) {
    if (tip.matches('[data-ask-tip-off]')) { localStorage.setItem('bnth.askTip', today()); tip.closest('.ask-tip')?.remove(); return; }
    searchQ = tip.dataset.askGo; location.hash = '#/tim'; return;
  }
  const t = e.target.closest('[data-ln-toi],[data-nx-go],[data-top-add],[data-cal-layer],[data-doc-area],[data-rm-goto],[data-ask-open],[data-market],[data-rc],[data-read-start],[data-read-pages],[data-weather],[data-habit-new],[data-chain],[data-weekly],[data-habit-mini],[data-today-tab],[data-stat],[data-weather-loc],[data-flash],[data-review],[data-habit-toggle],[data-session],[data-trip],[data-lunar],[data-toggle-task],[data-open],[data-new],[data-task-mode],[data-doc-filter],[data-cal-day],[data-cal-nav],[data-cal-today],#sync-status,#fab,[data-nav-plus]');
  if (!t) return;
  if (t.closest('.sheet') && !t.matches('[data-toggle-task], .lk, .md-lk')) return; // trong biểu mẫu tự xử lý (trừ liên kết “Liên quan”)
  if (t.matches('[data-toggle-task]')) {
    e.stopPropagation();
    const v = store.get('viec', t.dataset.toggleTask);
    if (!v) return;
    const done = v.trang_thai !== 'Xong';
    store.update('viec', v.id, { trang_thai: done ? 'Xong' : 'Chưa bắt đầu' }).catch(errorToast);
    if (navigator.vibrate) navigator.vibrate(12);
    if (done) toast(`Xong: ${v.ten}`, { kind: 'ok', actionLabel: 'Hoàn tác', onAction: () => store.update('viec', v.id, { trang_thai: v.trang_thai }) });
    return;
  }
  if (t.matches('[data-ln-toi]')) { datNgay(t.dataset.lnToi); location.hash = '#/lich-ngay'; return; }
  if (t.matches('[data-cal-layer]')) { V.toggleLayer(t.dataset.calLayer); render(); return; }
  if (t.matches('[data-rm-goto]')) { openTaskList(t.dataset.rmGoto); return; }
  if (t.matches('[data-doc-area]')) {
    e.stopPropagation();
    const [id, lv] = t.dataset.docArea.split('|');
    const a = store.get('linh_vuc', lv);
    store.update('van_ban', id, { linh_vuc_id: lv }).then(() => setTimeout(() => store.sync(), 600)).catch(errorToast);
    toast(`Đã xếp vào ${a?.ten || 'lĩnh vực'}`, { kind: 'ok', actionLabel: 'Hoàn tác', onAction: () => store.update('van_ban', id, { linh_vuc_id: '' }) });
    return;
  }
  if (t.matches('[data-top-add]')) { openQuickAdd(); return; }
  if (t.matches('[data-ask-open]')) { openAsk(parseHash()[0], t.dataset.askQ || (parseHash()[0] === 'tim' ? searchQ || '' : '')); return; }
  if (t.matches('[data-market]')) { openMarket(); return; }
  if (t.matches('[data-rc]')) { e.stopPropagation(); readCardAction(t.dataset.rc); return; }
  if (t.matches('[data-read-start]')) { e.stopPropagation(); openReadStart(t.dataset.readStart || null); return; }
  if (t.matches('[data-read-pages]')) { askPages(t.dataset.readPages); return; }
  if (t.matches('[data-review]')) { openReview(); return; }
  if (t.matches('[data-weather]')) {
    const box = document.createElement('div'); box.innerHTML = V.weatherDetail().__raw;
    box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-weather-loc]'); if (!b) return; if (/hiện tại/.test(b.textContent)) weather.useCurrentPosition(); else weather.useDefault(); closeSheet(); toast('Đang cập nhật thời tiết…'); });
    openSheet(box, { title: 'Thời tiết' }); return;
  }
  if (t.matches('[data-habit-new]')) { openHabitWizard(); return; }
  if (t.matches('[data-chain]')) { const T = await import('./training.js'); openChain(t.dataset.chain, T.activeHabits(), T.doneToday, T.toggleHabit); return; }
  if (t.matches('[data-weekly]')) { openWeekly(); return; }
  if (t.matches('[data-habit-mini]')) { e.stopPropagation(); toggleHabit(t.dataset.habitMini, undefined, '2 phút'); return; }
  if (t.matches('[data-habit-toggle]')) { toggleHabit(t.dataset.habitToggle); return; }
  if (t.matches('[data-session]')) { openSession(t.dataset.session); return; }
  if (t.matches('[data-trip]')) { openTrip(t.dataset.trip); return; }
  if (t.matches('[data-lunar]')) {
    const d = t.dataset.lunar;
    openSheet(V.lunarDetail(d).__raw, { title: `🌙 Âm lịch ${d.split('-').reverse().join('/')}` });
    return;
  }
  if (t.matches('[data-open]')) { openTarget(t.dataset.open, !!t.closest('.sheet')); return; }
  if (t.matches('[data-nx-go]')) { if (t.dataset.nxGo) openPerson(t.dataset.nxGo); return; }
  if (t.matches('[data-today-tab]')) { V.setTodayTab(t.dataset.todayTab); render(); return; }
  if (t.matches('[data-stat]')) { V.setStatFilter(t.dataset.stat); render(); return; }
  if (t.matches('[data-weather-loc]')) { if (/hiện tại/.test(t.textContent)) weather.useCurrentPosition(); else weather.useDefault(); closeSheet(); toast('Đang cập nhật thời tiết…'); return; }
  if (t.matches('[data-flash]')) { handleFlash(t.dataset.flash); return; }
  if (t.matches('[data-new]')) { openRecord(t.dataset.new, null); return; }
  if (t.matches('[data-task-mode]')) { V.setTaskMode(t.dataset.taskMode); render(); return; }
  if (t.matches('[data-doc-filter]')) { V.setDocFilter(t.dataset.docFilter); render(); return; }
  if (t.matches('[data-cal-day]')) { V.calPick(t.dataset.calDay); render(); return; }
  if (t.matches('[data-cal-nav]')) { V.calNav(+t.dataset.calNav); render(); return; }
  if (t.matches('[data-cal-today]')) { V.calPick(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)); render(); return; }
  if (t.id === 'sync-status') {
    if (store.failedList().length) { openFailed(); return; }
    if (!Auth.valid() && !isDemo()) { Auth.refresh(); return; }
    gcal.refresh(); store.sync(); return;
  }
  if (t.id === 'fab' || t.matches('[data-nav-plus]')) { if (parseHash()[0] === 'ghi-chu') openNote(null); else openQuickAdd(); }
});

document.addEventListener('change', (e) => {
  const f = e.target.closest('[data-task-filter]');
  if (f) { V.setTaskFilter(f.dataset.taskFilter, f.value); render(); }
});

// Ô Tìm: chỉ vẽ lại phần kết quả, giữ nguyên ô gõ (bộ gõ tiếng Việt trên điện thoại không bị ngắt khi đang ghép dấu).
function refreshSearch() {
  const box = document.getElementById('search-results');
  if (!box) return render();
  box.innerHTML = V.searchResults(searchQ, refreshSearch).__raw;
  bindSearchResults();
}
function bindSearchResults() {
  const box = document.getElementById('search-results');
  if (!box) return;
  bindHrLinks(box);
  bindGg(box, openPerson);
  box.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => {
    searchQ = b.dataset.ask;
    const inp = document.getElementById('search-input'); if (inp) inp.value = searchQ;
    refreshSearch();
  }));
}

// Bảng lệnh: ⌘K (Mac) hoặc Ctrl+K, mở được cả khi đang gõ dở.
const lamLenh = {
  taoGhiChu: async (t, checklist = false) => {
    if (!t) { openNote(null, { checklist }); return; }
    try { const r = await store.createRec('ghi_chu', { ...ghiChuTu(t), nhan: ['#0_Inbox'] }); toast('Đã thêm ghi chú vào Inbox', { kind: 'ok', actionLabel: 'Mở', onAction: () => openNote(r.id) }); } catch (err) { errorToast(err); }
  },
  taoViec: async (q) => {
    const p = reshape(parse(q, { areas: store.all('linh_vuc'), projects: store.all('du_an') }), 'viec', q);
    try { const r = await store.createRec('viec', p.data); toast(`Đã thêm việc: ${r.ten}`, { kind: 'ok', actionLabel: 'Mở', onAction: () => openRecord('viec', r.id) }); } catch (err) { errorToast(err); }
  },
  taoLoai: (t) => openRecord(t, null),
  nhapNhanh: () => openQuickAdd(),
  dongBo: () => { gcal.refresh(); store.sync(); toast('Đang đồng bộ…'); },
  khepNgay: () => openReview(),
  hoi: (q) => openAsk(parseHash()[0], q),
  doiSangToi: () => { setPref('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); render(); },
  moBanGhi: (t, id) => openTarget(t + '/' + id, false),
  moBoLoc: (id) => { setNotesTab('@bl:' + id); lamLenh.diToi('ghi-chu'); },
  diToi: (r) => { if (parseHash()[0] === r) render(); else location.hash = '#/' + r; },
  tim: (q) => { searchQ = q; if (parseHash()[0] === 'tim') render(); else location.hash = '#/tim'; }
};
document.addEventListener('keydown', (e) => {
  if (dangMo() || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
  if (!store.schema() || document.querySelector('.login')) return;
  e.preventDefault(); moBangLenh(lamLenh);
});
document.addEventListener('keydown', (e) => {
  // Đang gõ (ô nhập, ô chữ, ô soạn trực tiếp của ghi chú, bộ gõ tiếng Việt đang ghép chữ): không bắt phím tắt.
  const ae = document.activeElement;
  const typing = /INPUT|TEXTAREA|SELECT/.test(ae?.tagName) || ae?.isContentEditable || e.target?.closest?.('[contenteditable="true"]') || e.isComposing;
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'n' || e.key === '+') { e.preventDefault(); if (parseHash()[0] === 'ghi-chu') openNote(null); else openQuickAdd(); }
  if (e.key === '/') { e.preventDefault(); location.hash = '#/tim'; }
});

// ---------------- Nhập nhanh ----------------
const TYPE_LABEL = { viec: '✅ Việc', su_kien: '📅 Sự kiện', ghi_chu: '🗒 Ghi chú', inbox: '📥 Inbox' };

function openQuickAdd() {
  const box = document.createElement('div');
  box.className = 'quick';
  box.innerHTML = `<div class="qa-tiles">
      <button type="button" class="qa-tile" data-qt="ci">${iconHtml('place')}<b>Check-in</b></button>
      <button type="button" class="qa-tile" data-qt="ng">${iconHtml('user')}<b>Ghi về người</b></button>
      <button type="button" class="qa-tile" data-qt="viec">${iconHtml('task')}<b>Việc</b></button>
      <button type="button" class="qa-tile" data-qt="ghi_chu">${iconHtml('note')}<b>Ghi chú</b></button>
    </div>
    <div class="qa-wrap"><textarea id="qa-input" rows="2" placeholder="Ví dụ: mai 9h họp giao ban @phòng họp #đào tạo !gấp" enterkeyhint="done"></textarea>${micButton('qa-input')}</div>
    <div class="qa-types">${Object.entries(TYPE_LABEL).map(([k, l]) => `<button type="button" class="chip" data-qa-type="${k}">${l}</button>`).join('')}</div>
    <div class="qa-person"></div>
    <div class="qa-preview" aria-live="polite"></div>
    <p class="hint">Hiểu: hôm nay, mai, mốt, thứ 6, thứ 3 tuần sau, cuối tuần, 25/12 · 9h, 14h30, 3h chiều · 2 tiếng, 45p · #lĩnh vực · !gấp !qt · @địa điểm · tiền tố “việc:”, “ghi chú:”</p>
    <div class="form-actions"><button type="button" class="btn btn-ghost" data-qa-full>Mở biểu mẫu đầy đủ</button><span class="spacer"></span><button type="button" class="btn btn-primary" data-qa-save>Thêm</button></div>`;
  const input = box.querySelector('#qa-input');
  let forced = null;
  const theo = theoDoiNhap(box, () => ({ khoa: 'nhanh', data: input.value.trim() ? { v: input.value, forced } : null }));
  const xongNhap = () => { theo.dung(); xoaNhap('nhanh'); };
  const sheet = openSheet(box, { title: 'Nhập nhanh', canHoi: () => !!input.value.trim(), onBo: xongNhap, onClose: () => { theo.cat(); theo.dung(); } });
  let parsed = null;
  const update = () => {
    parsed = parse(input.value, { areas: store.all('linh_vuc'), projects: store.all('du_an') });
    if (forced) parsed = reshape(parsed, forced, input.value);
    box.querySelectorAll('[data-qa-type]').forEach((b) => b.classList.toggle('on', b.dataset.qaType === parsed.type));
    // Ghi chú lưu nguyên văn: không hiện nhãn ngày giờ vì không tách ra lưu riêng.
    const nguyenVan = parsed.type === 'ghi_chu' || parsed.type === 'inbox';
    const c = (nguyenVan ? parsed.chips.filter((ch) => ch.k === 'area' && parsed.data.linh_vuc_id) : parsed.chips).map((ch) => ({
      when: `🗓 ${whenLabel(ch.v, { overdue: false })}`, minutes: `⏱ ${ch.v} phút`, gap: '⚡ Gấp', qt: '⭐ Quan trọng',
      area: `🗂 ${ch.v}`, project: `📁 ${ch.v}`, place: `📍 ${ch.v}`, repeat: `↻ ${ch.v}`
    })[ch.k]);
    box.querySelector('.qa-preview').innerHTML = input.value.trim()
      ? `<b>${esc(nguyenVan ? input.value.trim() : parsed.title || input.value)}</b> ${c.map((x) => `<span class="tag">${esc(x)}</span>`).join(' ')}`
      : '';
  };
  // Gõ bắt đầu bằng tên người quen ("sếp Đại thích cf sáng") → gợi ý ghi vào hồ sơ người đó.
  const personHint = () => {
    const p = personInText(input.value);
    box.querySelector('.qa-person').innerHTML = p ? `<button type="button" class="chip on" data-qa-person="${p.id}">${iconHtml('user')} Ghi vào hồ sơ ${esc(p.ten_goi || p.ten)}</button>` : '';
  };
  input.addEventListener('input', personHint);
  box.querySelector('.qa-person').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-qa-person]'); if (!b) return;
    const t = input.value.trim(); xongNhap(); sheet.close();
    try { await store.create('ghi_nho', { nguoi_ids: [b.dataset.qaPerson], ngay: today(), noi_dung: t }); toast('Đã ghi vào hồ sơ', { kind: 'ok', actionLabel: 'Mở', onAction: () => openPerson(b.dataset.qaPerson) }); } catch (err) { errorToast(err); }
  });
  box.querySelectorAll('[data-qt]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.qt;
    if (k === 'ci') { sheet.close(); setTimeout(() => openCheckIn(), 200); return; }
    if (k === 'ng') { const t = input.value.trim(); xongNhap(); sheet.close(); setTimeout(() => openPersonNote(t), 200); return; }
    forced = k; update(); input.focus();
    box.querySelectorAll('[data-qt]').forEach((x) => x.classList.toggle('on', x === b));
  }));
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); } });
  box.querySelectorAll('[data-qa-type]').forEach((b) => b.addEventListener('click', () => { forced = b.dataset.qaType; update(); input.focus(); }));
  box.querySelector('[data-qa-full]').addEventListener('click', () => { const p = input.value.trim() ? parsed : null; xongNhap(); sheet.close(); const nb = p?.type === 'inbox'; setTimeout(() => (p ? openRecord(nb ? 'ghi_chu' : p.type, null, {}, { phu: nb ? { noi_dung: p.data.noi_dung, nhan: ['#0_Inbox'] } : p.data, doi: true }) : openRecord(forced || 'viec', null)), 200); });
  box.querySelector('[data-qa-save]').addEventListener('click', save);
  async function save() {
    if (!input.value.trim()) return;
    const p = parsed;
    xongNhap(); sheet.close();
    try {
      if (p.type === 'ghi_chu' && !p.data.nhan) p.data.nhan = ['#0_Inbox'];
      // Inbox duy nhất = ghi chú nhãn #0_Inbox.
      if (p.type === 'inbox') await store.create('ghi_chu', { noi_dung: p.data.noi_dung, nhan: ['#0_Inbox'] });
      else await store.create(p.type, p.data);
      toast(`Đã thêm ${TYPE_LABEL[p.type].slice(2).toLowerCase()}: ${p.type === 'ghi_chu' ? p.data.tieu_de : p.type === 'inbox' ? p.data.noi_dung.slice(0, 80) : p.title}`, { kind: 'ok' });
    } catch (err) { errorToast(err); }
  }
  const cu = docNhap('nhanh')?.data;
  if (cu?.v) { input.value = cu.v; forced = cu.forced || null; update(); personHint(); }
  // Đợi bảng trượt mở xong mới đặt con trỏ (iOS chỉ bật bàn phím khi focus trong cùng thao tác)
  input.focus();
  setTimeout(() => input.focus(), 220);
}

/** Đổi loại theo lựa chọn của người dùng, giữ ngày giờ đã đọc. */
function reshape(p, type, raw) {
  if (p.type === type) return p;
  const when = p.chips.find((c) => c.k === 'when')?.v || '';
  const title = p.title || raw.trim();
  const data = {
    viec: { ten: title, han: when, gap: p.data.gap || false, quan_trong: p.data.quan_trong || false, linh_vuc_id: p.data.linh_vuc_id },
    su_kien: { ten: title, bat_dau: when || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), dia_diem: p.data.dia_diem || '' },
    ghi_chu: ghiChuTu(raw),
    inbox: { noi_dung: raw.trim() }
  }[type];
  const rep = p.chips.find((c) => c.k === 'repeat');
  if (rep && (type === 'viec' || type === 'su_kien')) data.lap_lai = rep.rule;
  if ((type === 'viec' || type === 'su_kien') && /\n/.test(raw.trim())) data.mo_ta = raw.trim();
  Object.keys(data).forEach((k) => (data[k] === undefined || data[k] === '') && delete data[k]);
  return { ...p, type, data };
}

// ---------------- Mở theo luồng: ghi chú → dự án → việc …, có nút "‹ Quay lại" ----------------
let curOpen = null, backStack = [];
function openTarget(target, fromSheet, isBack = false) {
  const [table, id] = target.split('/');
  if (!isBack) { if (fromSheet && curOpen && curOpen !== target) backStack.push(curOpen); else if (!fromSheet) backStack = []; }
  curOpen = target;
  const lui = () => { const prev = backStack.pop(); if (prev) openTarget(prev, true, true); };
  if (table === 'ghi_chu') openNote(id, { lui: backStack.length ? lui : null }); else if (table === 'sach') openBook(id); else if (table === 'chuyen_di') openTrip(id); else if (table === 'nguoi') openPerson(id); else if (table === 'lo_trinh') openProgram(id); else if (table === 'buoi_hoc') openSession(id); else if (table === 'su_kien' && !fromSheet) openEventView(id); else openRecord(table, id);
  const head = [...document.querySelectorAll('.sheet-wrap:not(.closing) .sheet-head')].pop();
  if (head && backStack.length && !head.querySelector('[data-back]')) {
    const b = document.createElement('button');
    b.className = 'sheet-back'; b.type = 'button'; b.dataset.back = '1'; b.textContent = '‹ Quay lại';
    b.onclick = lui;
    head.prepend(b);
  }
}
document.addEventListener('bnth-open', (e) => openTarget(e.detail, false));
document.addEventListener('bnth-rerender', () => render());
document.addEventListener('bnth-xep', (e) => { const d = parseHash()[0] === 'lich-ngay' ? ngayDangXem() : today(); moXep(e.detail, { d, ev: V.lichCuaAnh(d) }); });
document.addEventListener('bnth-open-new', (e) => openRecord(e.detail.table, null, e.detail.data || {}));
bindKetNoiOnce((id) => openPerson(id));

// ---------------- Vuốt trên điện thoại: việc (phải = xong, trái = thao tác nhanh); Inbox (phải = chọn chỗ xếp, trái = lưu trữ) ----------------
let swipe = null;
main.addEventListener('touchstart', (e) => {
  const row = e.target.closest('.row.task, .row.ib, .rm-row');
  if (!row || e.touches.length > 1) return;
  swipe = { row, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, locked: null };
}, { passive: true });
main.addEventListener('touchmove', (e) => {
  if (window.__bnthDrag && swipe) { swipe.row.style.transform = ''; swipe = null; return; } // đang kéo thả
  if (!swipe) return;
  const dx = e.touches[0].clientX - swipe.x, dy = e.touches[0].clientY - swipe.y;
  if (swipe.locked === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) swipe.locked = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y';
  if (swipe.locked !== 'x') return;
  swipe.dx = dx;
  swipe.row.style.transform = `translateX(${Math.max(-120, Math.min(120, dx))}px)`;
  swipe.row.classList.toggle('swipe-done', dx > 70);
  swipe.row.classList.toggle('swipe-open', dx < -70);
}, { passive: true });
main.addEventListener('touchend', () => {
  if (!swipe) return;
  const { row, dx, locked } = swipe;
  swipe = null;
  row.style.transform = '';
  row.classList.remove('swipe-done', 'swipe-open');
  if (locked !== 'x') return;
  if (row.dataset.ib) { if (dx > 70) ibAction('noi', row.dataset.ib); else if (dx < -70) ibAction('#3_Archive', row.dataset.ib); return; }
  if (row.dataset.ibv) { if (dx > 70) ibAction('noiv', row.dataset.ibv); else if (dx < -70) ibAction('morev', row.dataset.ibv); return; }
  const id = row.dataset.open?.split('/')[1] || row.querySelector('[data-toggle-task]')?.dataset.toggleTask;
  if (dx > 70) row.querySelector('[data-toggle-task]')?.click();
  else if (dx < -70 && id) openTaskActions(id, (x) => openRecord('viec', x)); // vuốt trái: thao tác nhanh
});

// ---------------- Khởi động ----------------
async function start() {
  applyPrefs();
  captureShare(); // nội dung chia sẻ từ app khác (Zalo, tin nhắn…)
  if (isDemo()) document.body.classList.add('demo');
  // Lần mở app: các ô Hôm nay "bật đèn" lần lượt (chỉ một lần mỗi lần mở).
  document.body.classList.add('boot'); setTimeout(() => document.body.classList.remove('boot'), 1800);
  Auth.load();
  await store.init();
  let batBuoc = false, choKhung = null;
  const veLai = debounce(() => {
    const ae = document.activeElement;
    if (!batBuoc && mocHien() === mocVe && Date.now() - lucVe < 5 * 60e3) { renderStatus(); return; }
    // Đang gõ trong ô tìm: chỉ làm mới kết quả, không vẽ lại ô gõ (tránh ngắt bộ gõ tiếng Việt).
    if (ae?.id === 'search-input') { batBuoc = false; refreshSearch(); ghiMoc(); renderStatus(); return; }
    if (ae?.matches?.('#note-search, [data-hr-q]')) { renderStatus(); return; }
    if (document.querySelector('.sheet-wrap') || ae?.closest?.('[data-doffice-form]')) {
      renderStatus(); clearTimeout(choKhung); choKhung = setTimeout(veLai, 600); return; // vẽ khi khung đã đóng
    }
    batBuoc = false; veNgam = true; render(); veNgam = false;
  }, 60);
  const epVe = () => { batBuoc = true; veLai(); };
  store.subscribe(veLai);
  store.subscribe(() => refreshBar());
  mountReadBar();
  ganThanh();
  startPhotoQueue();
  gcal.subscribe(epVe);
  weather.subscribe(epVe);
  batBaoTrung();
  Auth.onChange((ok) => { if (ok) store.sync(); render(); });
  window.addEventListener('hashchange', () => { dongBangLenh(); closeSheet(); render(); });
  render();
  setTimeout(handlePendingShare, 300);
  setTimeout(() => { thanhNhap(); store.subscribe(thanhNhap); }, 900);
  Auth.init().then(() => {
    if (Auth.valid() || isDemo()) return;
    // Có dữ liệu trên máy: vẫn cho xem (ngoại tuyến), thử xin phiên mới lặng lẽ. Chưa có gì: hiện màn đăng nhập.
    if (!store.all('viec').length) renderLogin();
    if (Auth.hadSession()) Auth.refresh();
  }).catch(errorToast);
  if (Auth.valid()) store.sync();
  // Máy đang đăng nhập bằng mã Google cũ: đổi sang phiên 90 ngày.
  if (!isDemo() && Auth.token && !Auth.session && Auth.valid()) Auth.exchange();
  setInterval(() => { if (document.visibilityState === 'visible' && Auth.valid()) store.sync(); }, CONFIG.SYNC_EVERY_MS);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Auth.valid()) store.sync(); });
  // Ép làm thói quen: mở app / quay lại app / mỗi phút kiểm tra một lần.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(epCheck, 800); });
  setInterval(() => { if (document.visibilityState === 'visible') epCheck(); }, 60e3);
  setTimeout(epCheck, 1500);

  if ('serviceWorker' in navigator && !isDemo() && location.protocol === 'https:') {
    const hadCtl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // Kiểm tra bản mới khi quay lại app và 30 phút một lần (app mở lâu trên điện thoại).
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60e3);
    }).catch(() => {});
    // Bản mới đã cài xong (sw.js đổi VERSION): mã đang chạy vẫn là bản cũ cho đến khi tải lại.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) showUpdateBar(); });
  }
}

// ---------------- Phần đang viết dở từ lần mở trước (điện thoại tắt app, tải lại trang) ----------------
let daXemNhap = false;
// Đang khóa riêng tư: không để lộ phần viết dở của mục tài chính.
const NHAP_KIN = new Set(['giao_dich', 'tai_khoan', 'danh_muc', 'ngan_sach_thang']);
const nhapXem = () => dsNhap().filter((n) => !(isLocked() && NHAP_KIN.has(n.data.table)));
function moNhap(n) {
  const { khoa, data } = n;
  if (khoa === 'nhanh') { openQuickAdd(); return; }
  if (khoa.startsWith('ghi_chu:')) {
    const id = khoa.slice(8);
    if (id === 'moi') openNote(null);
    else if (store.get('ghi_chu', id)) openNote(id);
    else { xoaNhap(khoa); openNote(null, { nhap: data }); }
    return;
  }
  if (!store.schema()?.[data.table]) { toast('Chưa tải xong dữ liệu, thử lại sau giây lát.'); return; }
  if (data.id && !store.get(data.table, data.id)) { xoaNhap(khoa); openRecord(data.table, null, {}, { phu: data.gt, doi: true }); return; }
  openRecord(data.table, data.id, data.defaults || {});
}
const tenNhap = (n) => String(n.data.v || n.data.st?.tieu_de || n.data.st?.noi_dung || n.data.gt?.ten || n.data.gt?.tieu_de || n.data.gt?.noi_dung || 'Biểu mẫu ' + (TABLE_META[n.data.table]?.label || '')).split('\n')[0].slice(0, 80);
function dsNhapSheet() {
  const box = document.createElement('div');
  const draw = () => {
    const L = nhapXem(); if (!L.length) { closeSheet(); return; }
    box.innerHTML = `<ul class="ios-list">${L.map((n, i) => `<li class="fail-row"><div class="ios-t">${esc(tenNhap(n))}<small>${esc(new Date(n.at).toLocaleString('vi-VN'))}</small></div>
      <div class="fail-acts"><button class="btn btn-primary" data-n-mo="${i}">Mở lại</button><button class="btn btn-ghost" data-n-bo="${i}">Bỏ</button></div></li>`).join('')}</ul>`;
    box.querySelectorAll('[data-n-mo]').forEach((b) => (b.onclick = () => moNhap(L[+b.dataset.nMo])));
    box.querySelectorAll('[data-n-bo]').forEach((b) => (b.onclick = () => { if (confirm('Bỏ hẳn phần viết dở này?')) { xoaNhap(L[+b.dataset.nBo].khoa); draw(); } }));
  };
  openSheet(box, { title: 'Phần đang viết dở' }); draw();
}
function thanhNhap() {
  if (daXemNhap || !store.schema() || !(Auth.valid() || isDemo()) || document.querySelector('.sheet-wrap')) return;
  daXemNhap = true;
  const L = nhapXem(); if (!L.length) return;
  const b = document.createElement('button');
  b.className = 'update-bar nhap-bar'; b.type = 'button';
  b.innerHTML = `✍️ ${L.length > 1 ? L.length + ' phần' : 'Có phần'} đang viết dở · <b>chạm để mở lại</b>`;
  b.onclick = () => { b.remove(); if (L.length > 1) dsNhapSheet(); else moNhap(L[0]); };
  document.body.appendChild(b);
}

function showUpdateBar() {
  if (document.querySelector('.update-bar')) return;
  const b = document.createElement('button');
  b.className = 'update-bar';
  b.type = 'button';
  b.innerHTML = '✨ Có bản mới · <b>chạm để tải lại</b>';
  b.onclick = () => location.reload();
  document.body.appendChild(b);
}

start();
export { html };
