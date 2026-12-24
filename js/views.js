// Các màn hình chính. Mỗi hàm trả về HTML (đã thoát) cho vùng nội dung.
import { ggSection } from './hoso.js';
import { vkSection, leCard, upcoming as vkUpcoming } from './vankhan.js';
import * as store from './store.js';
import { html, raw, today, addDays, dayOf, weekdayName, fmtDate, fold, pad, vnNow, whenLabel } from './util.js';
import { taskRow, docRow, eventRow, genericRow, section, TABLE_META, quadrant, areaName } from './ui.js';
import { lunarInfo, hourChiIndex } from './lunar.js';
import { icon } from './icons.js';
import { todayReadCard, running as dangDoc } from './reading.js';
import { marketChips } from './market.js';
import { upcomingTripCard } from './travel.js';
import { goiYCard } from './ketnoi_ui.js';
import { habitStrip, sessionRows } from './training.js';
import { todayPriorities, closeDayCard } from './review.js';
import { isInboxNote, inboxCount } from './notes.js';
import { healthCard } from './health.js';
import { inboxCard } from './inbox.js';
import { isLocked } from './lock.js';
import { micButton } from './voice.js';
import * as gcal from './extcal.js';
import { flashRow } from './flashcards.js';
import { weeklyCta } from './weekly.js';
import * as weather from './weather.js';
import { hrSubtitle, hrForSearch, answerHtml, hrHitsHtml } from './hr.js';
import { financeSummary, tien } from './finance.js';
import { deskCard } from './desk.js';
import { namXua } from './giadinh.js';
import { buoi as conBuoi, buoiRow as conRow, baiTap as conBaiTap, baiTapRow as conBtRow } from './lichcon.js';
import { waitingCount } from './cho.js';
const financeSub = () => { const s = financeSummary(today().slice(0, 7)); return store.all('danh_muc').length ? `tháng này chi ${tien(s.chi)}${s.cho_duyet ? ' · ' + s.cho_duyet + ' chờ duyệt' : ''}` : 'thu chi, ngân sách'; };
import { understand, hrHits, BOOK, BOOK_IDS, tipOfDay } from './ask.js';

const isOpen = (v) => v.trang_thai !== 'Xong';
/** Thời điểm ISO (giờ quốc tế, có Z) → ngày theo giờ Việt Nam. */
const vnDayOf = (iso) => new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const byWhen = (f) => (a, b) => ((a[f] || '9999') < (b[f] || '9999') ? -1 : (a[f] || '9999') > (b[f] || '9999') ? 1 : 0);

/** Số đếm cạnh mục trên thanh bên (máy tính): việc quá hạn, Inbox chưa xếp, văn bản cần làm trong 7 ngày. */
export function navCounts() {
  const t = today(), in7 = addDays(t, 7);
  return {
    viec: store.all('viec').filter((v) => isOpen(v) && v.han && dayOf(v.han) < t).length,
    'ghi-chu': store.all('ghi_chu').filter(isInboxNote).length,
    'van-ban': store.all('van_ban').filter((d) => d.trang_thai !== 'Xong' && d.vai_tro !== 'Xem để biết' && d.han_xu_ly && dayOf(d.han_xu_ly) <= in7).length
  };
}

// ---------------- Hôm nay ----------------
let todayTab = localStorage.getItem('bnth.todayTab') || 'tat_ca';   // tat_ca | ca_nhan | doffice
let statFilter = '';                                                  // '' | quahan | homnay | daxong
export function setTodayTab(t) { todayTab = t; statFilter = ''; localStorage.setItem('bnth.todayTab', t); }
export function setStatFilter(f) { statFilter = statFilter === f ? '' : f; }

// Phân loại D-Office (công việc cơ quan) và cá nhân.
const DOF_TITLE = /^\s*(\[Doffice\]|\[P3\]|PC:|EVN:|NPC:)/i;
const isDofTask = (v) => v.nguon === 'Doffice' || (v.van_ban_ids || []).length > 0;
const isDofEvent = (e) => e.nguon === 'Doffice' || !!e.doffice_id || DOF_TITLE.test(e.ten || '');
const isMine = (title) => /\[P3\]/.test(title || '');
const isUpper = (title) => /^\s*(\[Doffice\]\s*)?(\[P3\]\s*)?(EVN|NPC):/i.test(title || ''); // lịch cấp trên: không hiện (chỉ lấy lịch công ty)
const inTab = (isDof) => todayTab === 'tat_ca' || (todayTab === 'doffice' ? isDof : !isDof);

export function todayView() {
  const t = today();
  const in7 = addDays(t, 7);
  const allTasks = store.all('viec');
  const tasks = allTasks.filter(isOpen).filter((v) => inTab(isDofTask(v)));
  const overdue = tasks.filter((v) => v.han && dayOf(v.han) < t).sort(byWhen('han'));
  const due = tasks.filter((v) => dayOf(v.han) === t).sort(byWhen('han'));
  const shown = new Set([...overdue, ...due].map((v) => v.id));
  const doneToday = allTasks.filter((v) => v.trang_thai === 'Xong' && inTab(isDofTask(v)) && v.hoan_thanh_luc && vnDayOf(v.hoan_thanh_luc) === t); // giờ Việt Nam, không phải giờ quốc tế

  // Lịch hôm nay: sự kiện trong app + lịch Google khác; bỏ lịch cấp trên.
  const events = store.all('su_kien').filter((e) => e.trang_thai !== 'Hủy').filter((e) => {
    const st = dayOf(e.bat_dau), en = dayOf(e.ket_thuc) || st;
    return (st <= t && en >= t) || (e.lap_lai && st <= t && lapHom(e.lap_lai, st, t));
  }).filter((e) => !isUpper(e.ten) && inTab(isDofEvent(e)));
  const [gTu, gDen] = gridRange(t.slice(0, 7));
  const conToday = todayTab === 'doffice' ? [] : conBuoi(t);
  const gToday = khongTrung(gcal.eventsOn(t, gcal.eventsIn(gTu, gDen)), [...conBuoi(t), ...store.all('su_kien')].filter((e) => dayOf(e.bat_dau) <= t && (dayOf(e.ket_thuc) || dayOf(e.bat_dau)) >= t)).filter((e) => !isUpper(e.ten) && inTab(DOF_TITLE.test(e.ten)));
  const items = [...events.map((e) => ({ k: gcal.timeKey(e.bat_dau), mine: !isDofEvent(e) || isMine(e.ten), row: eventRow(e) })),
    ...gToday.map((e) => ({ k: gcal.timeKey(e.bat_dau), mine: !DOF_TITLE.test(e.ten) || isMine(e.ten), row: gcal.gcalRow(e) })),
    ...conToday.map((b) => ({ k: gcal.timeKey(b.bat_dau), mine: true, row: conRow(b) })),
    ...(todayTab === 'doffice' ? [] : conBaiTap(t)).map((g) => ({ k: gcal.timeKey(t + 'T' + g.gio), mine: true, row: conBtRow(g) }))]
    .sort((a, b) => (a.k < b.k ? -1 : 1));
  const mineRows = items.filter((x) => x.mine).map((x) => x.row);
  // Bàn làm việc: lịch của anh (bỏ lịch công ty khác) + việc ứng viên theo thứ tự ưu tiên.
  const deskEv = [...events.filter((e) => !isDofEvent(e) || isMine(e.ten)), ...gToday.filter((e) => !DOF_TITLE.test(e.ten) || isMine(e.ten)), ...conToday];
  const seen = new Set(), deskCand = [];
  const pushC = (v) => { if (v && isOpen(v) && !seen.has(v.id)) { seen.add(v.id); deskCand.push(v); } };
  todayPriorities().forEach(pushC); tasks.filter((v) => dayOf(v.lam_luc) === t).sort(byWhen('lam_luc')).forEach(pushC); overdue.forEach(pushC); due.forEach(pushC);
  tasks.filter((v) => v.gap && v.quan_trong).sort(byWhen('han')).forEach(pushC);
  tasks.filter((v) => v.trang_thai === 'Đang làm').sort(byWhen('han')).forEach(pushC);
  tasks.filter((v) => v.han && dayOf(v.han) <= addDays(t, 3)).sort(byWhen('han')).forEach(pushC);
  const otherRows = items.filter((x) => !x.mine).map((x) => x.row);

  const docs = store.all('van_ban').filter((d) => todayTab !== 'ca_nhan' && d.trang_thai !== 'Xong' && d.vai_tro !== 'Xem để biết' && d.han_xu_ly && dayOf(d.han_xu_ly) <= in7).sort(byWhen('han_xu_ly'));
  const personal = todayTab !== 'doffice';

  const p = vnNow();
  const hello = p.h < 11 ? 'Chào buổi sáng' : p.h < 14 ? 'Chào buổi trưa' : p.h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const todayCount = due.length + items.length;
  const stat = (k, n, label, cls = '') => html`<button class="stat ${cls} ${statFilter === k ? 'on' : ''}" data-stat="${k}" aria-pressed="${statFilter === k}"><b>${n}</b><span>${label}</span></button>`;
  const agenda = html`${mineRows}${otherRows.length ? html`<li class="row more-company"><details><summary>${otherRows.length} lịch công ty khác</summary><ul class="list">${otherRows}</ul></details></li>` : ''}`;
  const agendaSection = section('Lịch & việc hôm nay', [...(items.length ? [agenda] : []), ...due.map((v) => taskRow(v))], { empty: 'Không có việc hay lịch nào hôm nay.', count: false, limit: 0 });

  let body;
  if (statFilter === 'quahan') body = section('Quá hạn', overdue.map((v) => taskRow(v)), { empty: 'Không có việc quá hạn 👏' });
  else if (statFilter === 'homnay') body = agendaSection;
  else if (statFilter === 'daxong') body = section('Đã xong hôm nay', doneToday.map((v) => taskRow(v)), { empty: 'Chưa xong việc nào hôm nay.' });
  else body = !overdue.length && !docs.length ? raw('') : html`
      ${section('Quá hạn', overdue.map((v) => taskRow(v)), { limit: 5 })}
      ${section('Văn bản sắp hạn (7 ngày)', docs.map(docRow), { limit: 5 })}`; // Lịch & việc hôm nay nằm trong Bàn làm việc

  // Điện thoại: một cột theo thứ tự "o" (order). Máy tính rộng: cột chính (công việc) + cột phải (cá nhân).
  const o = (n, x) => (x && (x.__raw ?? x) ? html`<div class="tw" style="order:${n}">${x}</div>` : '');
  const tabs = html`<div class="seg today-tabs">${[['tat_ca', 'Tất cả'], ['ca_nhan', 'Cá nhân'], ['doffice', 'D-Office']].map(([k, l]) => html`<button class="${todayTab === k ? 'on' : ''}" data-today-tab="${k}">${l}</button>`)}</div>`;
  const stats = html`<div class="stat-row stat-bar">
      ${stat('quahan', overdue.length, 'quá hạn', overdue.length ? 'stat-red' : '')}
      ${stat('homnay', todayCount, 'hôm nay')}
      ${stat('daxong', doneToday.length, 'đã xong', 'stat-green')}
    </div>${statFilter ? html`<p class="hint filter-hint">Đang lọc. Chạm lại ô số để xem đầy đủ.</p>` : ''}`;
  // Bốn khối: đầu trang · Bàn làm việc · Cần xử lý · Cá nhân. Thứ ít dùng gập vào "Xem thêm", dòng tóm tắt ghi rõ có gì bên trong.
  const co = (x) => x && (x.__raw ?? x);
  const phu = [['chuyến đi', personal && upcomingTripCard()], ['học và tập', personal && learnCard()], ['đọc sách', dangDoc() ? '' : todayReadCard()], ['ngày lễ', leCard(gToday)], ['nên liên lạc', personal && goiYCard()], ['ngày này năm xưa', namXuaCard(t)]].filter(([, x]) => co(x));
  return html`
    ${topCard(t)}
    ${healthCard()}
    <div class="today">
      <div class="today-main">
        ${o(0, deskCard({ t, ev: deskEv, cand: deskCand, cho: waitingCount(), pri: todayPriorities(), agenda: html`${items.length ? agenda : ''}${due.map((v) => taskRow(v))}`, agendaN: items.length + due.length }))}
        ${o(1, weeklyCta())}
        ${p.h >= 18 && personal ? o(1, closeDayCard()) : ''}
        ${o(2, html`<section class="card xl"><h3 class="card-title">Cần xử lý</h3>${tabs}${stats}<div class="xl-than">${body}${co(body) || statFilter ? '' : html`<p class="hint">Không có việc quá hạn hay văn bản sắp hạn 👏</p>`}</div>${inboxCard()}</section>`)}
      </div>
      <aside class="today-rail" aria-label="Cá nhân">
        ${dangDoc() ? o(3, todayReadCard()) : ''}
        ${personal ? o(3, habitStrip()) : ''}
        ${phu.length ? o(4, html`<details class="card tn-them"><summary><b>Xem thêm</b><small>${phu.map(([k]) => k).join(' · ')}</small></summary><div class="tn-ds">${phu.map(([, x]) => x)}</div></details>`) : ''}
        ${p.h < 18 && personal ? o(5, closeDayCard()) : ''}
      </aside>
    </div>`;
}

/** Lịch của anh trong một ngày (sự kiện, lịch Google, giờ đưa đón con; bỏ lịch cấp trên và lịch công ty khác), dùng cho Lịch ngày. */
export function lichCuaAnh(d) {
  const [tu, den] = gridRange(d.slice(0, 7));
  const sk = store.all('su_kien').filter((e) => e.trang_thai !== 'Hủy').filter((e) => {
    const s = dayOf(e.bat_dau); return (s <= d && (dayOf(e.ket_thuc) || s) >= d) || (e.lap_lai && s <= d && lapHom(e.lap_lai, s, d));
  });
  const g = khongTrung(gcal.eventsOn(d, gcal.eventsIn(tu, den)), [...conBuoi(d), ...sk]);
  const cung = (s) => (s && s.length > 10 ? d + s.slice(10) : s);
  return [...sk.filter((e) => !isDofEvent(e) || isMine(e.ten)).map((e) => (e.lap_lai && dayOf(e.bat_dau) !== d ? { ...e, bat_dau: cung(e.bat_dau), ket_thuc: cung(e.ket_thuc) } : e)),
    ...g.filter((e) => !DOF_TITLE.test(e.ten || '') || isMine(e.ten)), ...conBuoi(d)].filter((e) => !isUpper(e.ten));
}

/** Học & tập hôm nay (cột phải): buổi học/tập + câu cần ôn. Ưu tiên việc đã gộp vào Bàn làm việc. */
function learnCard() {
  const rows = [...sessionRows(), flashRow()].filter(Boolean);
  if (!rows.length) return raw('');
  return html`<section class="card focus">
    <h3 class="card-title">${icon('spark')} Học & tập hôm nay</h3>
    <ul class="list">${rows}</ul>
  </section>`;
}

/** Thẻ đầu trang: chào + ngày + âm lịch (chạm xem chi tiết) + thời tiết (chạm xem theo giờ) + một hàng nhắc. */
function topCard(t) {
  const l = lunarInfo(t);
  const p = vnNow();
  const hello = p.h < 11 ? 'Chào buổi sáng' : p.h < 14 ? 'Chào buổi trưa' : p.h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const evening = p.h >= 18;
  const w = weather.summary(evening ? 1 : 0);
  const chips = [];
  if (w && w.umbrella) chips.push(html`<span class="tt-chip rain">☔ Mang ô · mưa ${w.rainWork}%${evening ? ' (mai)' : ''}</span>`);
  else if (w && w.maybeRain) chips.push(html`<span class="tt-chip maybe">🌂 Có thể mưa ${w.rainWork}%</span>`);
  if (w) chips.push(html`<span class="tt-chip">👕 ${w.clothes.split(',')[0]}</span>`);
  const mk = marketChips();
  return html`<section class="card today-top">
    <div class="tt-main">
      <div class="tt-left">
        <p class="tt-date">${weekdayName(t, true)}, ${fmtDate(t)}</p>
        <h1 class="tt-hello">${hello}</h1>
        <button class="linklike tt-lunar" data-lunar="${t}">🌙 ${l.label} ÂL · <b class="${l.hoangDao ? 'good' : 'bad'}">${l.hoangDao ? 'Hoàng đạo' : 'Hắc đạo'}</b>${l.le ? html` · <b class="le">${l.le}</b>` : ''}</button>
      </div>
      <button class="tt-wx" data-weather aria-label="Chi tiết thời tiết">
        ${w ? html`<span class="tt-temp">${w.icon}<b>${w.now !== null ? w.now : w.tmax}°</b></span><small>${evening ? 'Mai · ' : ''}${w.tmin}–${w.tmax}°</small>` : html`<small>Thời tiết…</small>`}
      </button>
    </div>
    ${chips.length || mk.length ? html`<div class="tt-chips">${chips.length ? html`<div class="tt-g wx">${chips}</div>` : ''}${mk.length ? html`<div class="tt-g mk">${mk}</div>` : ''}</div>` : ''}
  </section>`;
}

/** Bảng thời tiết chi tiết: theo giờ hôm nay/ngày mai + chọn vị trí. */
export function weatherDetail() {
  const loc = weather.location();
  const day = (i) => {
    const w = weather.summary(i); const hs = weather.hourly(i);
    if (!w) return '';
    return html`<h4>${i ? 'Ngày mai' : 'Hôm nay'} · ${w.text} · ${w.tmin}–${w.tmax}°</h4>
      <div class="wx-hours">${hs.map((x) => html`<div class="wx-h"><small>${x.h}h</small><span>${x.icon}</span><b>${x.temp}°</b><i class="wx-rain" style="--r:${x.rain}%"></i><small class="${x.rain >= 70 ? 'rain' : ''}">${x.rain}%</small></div>`)}</div>
      <p class="row-meta">👕 ${w.clothes}${w.umbrella ? ' · ☔ nhớ mang ô' : ''}</p>`;
  };
  return html`<div class="wx">${day(0)}${day(1)}
    <p class="row-meta">📍 ${loc.ten} · <button class="linklike" data-weather-loc>${loc.ten === 'Việt Trì' ? 'Dùng vị trí hiện tại' : 'Về Việt Trì'}</button></p>
    <p class="hint">Nguồn: Open-Meteo. Bản tin 6:30 sáng trên điện thoại cũng nhắc mang ô khi mưa từ 70%.</p></div>`;
}

// ---------------- Việc ----------------
let taskMode = localStorage.getItem('bnth.taskMode') || 'list';
let taskFilter = { area: '', show: 'open' };

export function setTaskMode(m) { taskMode = m; localStorage.setItem('bnth.taskMode', m); }
export function setTaskFilter(k, v) { taskFilter[k] = v; }

export function tasksView() {
  let tasks = store.all('viec');
  if (taskFilter.area) tasks = tasks.filter((v) => v.linh_vuc_id === taskFilter.area);
  if (taskFilter.show === 'open') tasks = tasks.filter(isOpen);
  const areas = store.all('linh_vuc').sort((a, b) => (a.thu_tu || 99) - (b.thu_tu || 99));

  let body;
  if (taskMode === 'matrix') {
    const q = { q1: [], q2: [], q3: [], q4: [] };
    tasks.filter(isOpen).sort(byWhen('han')).forEach((v) => q[quadrant(v)].push(v));
    const box = (k, title, hint) => html`<section class="quad quad-${k}" data-drop-quad="${k}"><h3>${title}<small>${hint}</small></h3><ul class="list">${q[k].map((v) => taskRow(v))}</ul></section>`;
    body = html`<div class="matrix">
      ${box('q1', '🔥 Làm ngay', 'Gấp · Quan trọng')}${box('q2', '📌 Lên lịch', 'Quan trọng · Không gấp')}
      ${box('q3', '🤝 Giao / làm nhanh', 'Gấp · Không quan trọng')}${box('q4', '🧹 Để sau', 'Không gấp · Không quan trọng')}</div>`;
  } else if (taskMode === 'kanban') {
    const cols = ['Chưa bắt đầu', 'Đang làm', 'Chờ', 'Xong'];
    body = html`<div class="kanban">${cols.map((c) => {
      const items = tasks.filter((v) => v.trang_thai === c).sort(byWhen('han'));
      return html`<section class="kcol" data-drop-status="${c}"><h3>${c} <span class="count">${items.length}</span></h3><ul class="list">${items.slice(0, c === 'Xong' ? 15 : 200).map((v) => taskRow(v))}</ul></section>`;
    })}</div>`;
  } else {
    const t = today();
    const groups = [
      ['⏰ Quá hạn', (v) => v.han && dayOf(v.han) < t && isOpen(v)],
      ['📅 Hôm nay', (v) => dayOf(v.han) === t],
      ['🗓 Tuần này', (v) => { const d = dayOf(v.han); return d > t && d <= addDays(t, 7); }],
      ['🔭 Sau này', (v) => dayOf(v.han) > addDays(t, 7)],
      ['📝 Chưa có hạn', (v) => !v.han],
      ['✅ Đã xong (gần đây)', (v) => !isOpen(v) && dayOf(v.han) < t]
    ];
    const used = new Set();
    body = html`<div class="grid">${groups.map(([title, fn]) => {
      const items = tasks.filter((v) => !used.has(v.id) && fn(v)).sort(byWhen('han'));
      items.forEach((v) => used.add(v.id));
      return section(title, (title.startsWith('✅') ? items.slice(-20).reverse() : items).map((v) => taskRow(v)));
    })}</div>`;
  }

  return html`
    <header class="page-head"><h1>${taskMode === 'kanban' ? 'Bảng Kanban' : 'Ma trận ưu tiên'}</h1>
      <div class="seg" role="tablist">
        <a href="#/viec">Danh sách</a>${[['matrix', 'Eisenhower', '#/ma-tran'], ['kanban', 'Kanban', '#/kanban']].map(([k, l, h]) => html`<a role="tab" class="${taskMode === k ? 'on' : ''}" href="${h}">${l}</a>`)}
      </div>
    </header>
    <p class="hint">Kéo một việc sang ô${taskMode === 'kanban' ? '/cột' : ''} khác để đổi ${taskMode === 'kanban' ? 'trạng thái' : 'mức gấp, quan trọng'}. Trên điện thoại: chạm giữ việc rồi kéo.</p>
    <div class="filters">
      <select data-task-filter="area" aria-label="Lọc lĩnh vực"><option value="">Mọi lĩnh vực</option>${areas.map((a) => html`<option value="${a.id}" ${taskFilter.area === a.id ? raw('selected') : ''}>${a.bieu_tuong || ''} ${a.ten}</option>`)}</select>
      <select data-task-filter="show" aria-label="Lọc trạng thái"><option value="open" ${taskFilter.show === 'open' ? raw('selected') : ''}>Chưa xong</option><option value="all" ${taskFilter.show === 'all' ? raw('selected') : ''}>Tất cả</option></select>
      <button class="btn btn-ghost" data-new="viec">+ Việc mới</button>
    </div>
    ${body}`;
}

// ---------------- Văn bản ----------------
let docFilter = 'open';
export function setDocFilter(v) { docFilter = v; }

/** Gợi ý lĩnh vực cho văn bản theo từ khóa (chỉ gợi ý những lĩnh vực đang có). */
const AREA_RULES = [
  [/tuyen dung|thi tuyen|tiep nhan ho so|tuyen lao dong/, /tuyen dung/],
  [/dao tao|boi huan|huan luyen|sat hach|e-?learning|boi duong/, /dao tao/],
  [/luong|bhxh|bao hiem|phu cap|thu nhap|che do|nang bac/, /luong|bhxh/],
  [/dieu dong|tiep nhan|bo tri cong viec|lao dong|bhld|bao ho|trang phuc|noi quy|ky luat|thoi viec|nghi huu|hop dong/, /lao dong/],
  [/uy quyen|to chuc|bo may|co cau|bo nhiem|quy hoach|can bo|phan cong|mo hinh/, /mo hinh|to chuc/],
  [/thi dua|khen thuong/, /thi dua|khen/],
  [/bao cao/, /bao cao/]
];
export function suggestArea(d) {
  const t = fold([d.trich_yeu, d.so_hieu, d.but_phe].join(' '));
  const areas = store.all('linh_vuc');
  for (const [kw, nameRe] of AREA_RULES) {
    if (!kw.test(t)) continue;
    const a = areas.find((x) => nameRe.test(fold(x.ten)));
    if (a) return a;
  }
  return null;
}
function weekBucket(han) {
  if (!han) return 'Chưa có hạn';
  const d = dayOf(han), t = today();
  if (d < t) return 'Quá hạn';
  const wd = (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const sun = addDays(t, 6 - wd), nextSun = addDays(sun, 7);
  return d <= sun ? 'Tuần này' : d <= nextSun ? 'Tuần sau' : 'Sau đó';
}
/** Văn bản trích yếu gần giống nhau (cùng 40 ký tự đầu): tìm phần khác biệt để hiện thêm một dòng phân biệt. */
function docDiffs(docs) {
  const g = {}; docs.forEach((d) => { const k = fold(d.trich_yeu || '').slice(0, 40); if (k.length >= 20) (g[k] = g[k] || []).push(d); });
  const out = {};
  Object.values(g).filter((xs) => xs.length > 1).forEach((xs) => {
    const ts = xs.map((d) => String(d.trich_yeu || ''));
    let i = 0; while (ts.every((t) => t[i] !== undefined && fold(t[i]) === fold(ts[0][i]))) i++;
    while (i > 0 && !/\s/.test(ts[0][i - 1])) i--; // lùi về đầu từ
    xs.forEach((d, j) => {
      const tail = ts[j].slice(i).trim();
      const day = d.ngay_den || d.ngay_ban_hanh || (d.created_at || '').slice(0, 10);
      out[d.id] = (tail ? '…' + tail.slice(0, 80) : 'cùng trích yếu') + (day ? ' · ' + fmtDate(day.slice(0, 10)) : '');
    });
  });
  return out;
}
let DIFF = {};
function docItem(d) {
  const area = d.linh_vuc_id && store.get('linh_vuc', d.linh_vuc_id);
  const sug = !area && d.trang_thai !== 'Xong' ? suggestArea(d) : null;
  const task = store.all('viec').find((v) => (v.van_ban_ids || []).includes(d.id));
  const proj = task?.du_an_id && store.get('du_an', task.du_an_id);
  return html`${docRow(d, DIFF[d.id])}<li class="doc-para">${area ? html`<span class="tag">${area.bieu_tuong || '🗂'} ${area.ten}</span>` : sug ? html`<button class="chip sug" data-doc-area="${d.id}|${sug.id}">Gợi ý: ${sug.bieu_tuong || ''} ${sug.ten} ✓</button>` : html`<button class="chip" data-open="van_ban/${d.id}">＋ Chọn lĩnh vực</button>`}${proj ? html`<span class="tag">📁 ${proj.ten}</span>` : task ? html`<span class="tag">${task.trang_thai === 'Xong' ? '✓ Việc đã xong' : 'Việc: ' + task.trang_thai.toLowerCase()}</span>` : ''}</li>`;
}
export function docsView() {
  const f = ['open', 'track', 'info', 'done'].includes(docFilter) ? docFilter : 'open';
  const all = store.all('van_ban');
  const pick = {
    open: (d) => d.trang_thai !== 'Xong' && (d.vai_tro === 'Chủ trì' || d.vai_tro === 'Phối hợp'),
    track: (d) => d.trang_thai !== 'Xong' && d.yeu_cau_dv_gui,
    info: (d) => d.trang_thai !== 'Xong' && d.vai_tro !== 'Chủ trì' && d.vai_tro !== 'Phối hợp',
    done: (d) => d.trang_thai === 'Xong'
  };
  let docs = all.filter(pick[f]);
  DIFF = docDiffs(docs);
  let body;
  if (f === 'open') {
    docs.sort((a, b) => ((a.han_xu_ly || '9999') < (b.han_xu_ly || '9999') ? -1 : 1));
    const order = ['Quá hạn', 'Tuần này', 'Tuần sau', 'Sau đó', 'Chưa có hạn'];
    const g = {}; docs.forEach((d) => (g[weekBucket(d.han_xu_ly)] = g[weekBucket(d.han_xu_ly)] || []).push(d));
    body = order.filter((k) => g[k]).map((k) => section(k, g[k].map(docItem), { count: true }));
    if (!docs.length) body = html`<p class="empty big">Không còn văn bản cần xử lý 👏</p>`;
  } else {
    docs.sort((a, b) => (f === 'done' ? ((a.updated_at < b.updated_at) ? 1 : -1) : ((a.han_xu_ly || '9999') < (b.han_xu_ly || '9999') ? -1 : 1)));
    body = section(`${docs.length} văn bản`, (f === 'done' ? docs.slice(0, 100) : docs).map(f === 'done' ? (d) => docRow(d, DIFF[d.id]) : docItem), { count: false, empty: 'Không có văn bản nào.' });
  }
  const n = (k) => all.filter(pick[k]).length;
  return html`
    <header class="page-head"><h1>Văn bản</h1><div class="filters" style="margin:0"><button class="btn btn-ghost" data-new="van_ban">＋ Văn bản</button></div></header>
    <div class="seg doc-tabs">${[['open', 'Cần làm'], ['track', 'Theo dõi'], ['info', 'Để biết'], ['done', 'Xong']].map(([k, l]) => html`<button class="${f === k ? 'on' : ''}" data-doc-filter="${k}">${l}${k !== 'done' && n(k) ? html` <small>${n(k)}</small>` : ''}</button>`)}</div>
    ${f === 'open' ? html`<p class="hint">Xếp lĩnh vực cho từng văn bản (chạm gợi ý ✓). Văn bản nhiều bước: mở ra, chọn “Thành dự án”.</p>` : ''}
    ${body}`;
}

// ---------------- Lịch ----------------
let calMonth = today().slice(0, 7);
let calDay = today();
export function calNav(delta) {
  const [y, m] = calMonth.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  calMonth = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
export function calPick(day) { calDay = day; calMonth = day.slice(0, 7); }

/** Ô đầu và ô cuối của lưới tháng (thứ Hai → Chủ nhật). */
function gridRange(month) {
  const first = `${month}-01`;
  const off = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const [y, m] = month.split('-').map(Number);
  const last = `${month}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
  const offEnd = (7 - ((new Date(last + 'T00:00:00Z').getUTCDay() + 6) % 7) - 1);
  return [addDays(first, -off), addDays(last, offEnd)];
}

// Lớp lịch: 🏢 công ty (D-Office) · 👤 cá nhân · 🔔 lời nhắc (việc/hạn văn bản, mặc định tắt: đã có ở màn Việc)
const LAYERS_KEY = 'bnth.calLayers';
let layers = (() => { try { return { co: true, ca: true, nh: false, ...JSON.parse(localStorage.getItem(LAYERS_KEY) || '{}') }; } catch { return { co: true, ca: true, nh: false }; } })();
export function toggleLayer(k) { layers = { ...layers, [k]: !layers[k] }; localStorage.setItem(LAYERS_KEY, JSON.stringify(layers)); }
const COMPANY_CAL = /lịch công ty/i;
/** Tên rút gọn để so trùng: bỏ ✅, [Doffice], [P3], PC:/EVN:/NPC:, dấu, ký tự lạ; lấy 40 ký tự đầu. */
const evKey = (s) => fold(String(s || '')).replace(/^(\s*(✅|\[doffice\]|\[p3\]|pc:|evn:|npc:)\s*)+/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
/** Sự kiện Google không trùng với sự kiện trong app cùng ngày (lịch công ty do app đẩy lên, bản [Doffice] cũ ở lịch chính…). */
export function khongTrung(gEvents, appEvents) {
  const keys = new Set(appEvents.map((e) => evKey(e.ten)));
  return gEvents.filter((e) => !COMPANY_CAL.test(gcal.calOf(e.lich_id)?.ten || '') && !keys.has(evKey(e.ten)));
}
/** Sự kiện lặp (RRULE) có rơi vào ngày day không; s = ngày bắt đầu. Hiểu DAILY, WEEKLY (kể cả BYDAY nhiều thứ), MONTHLY, YEARLY, UNTIL. */
export function lapHom(rule, s, day) {
  const until = (rule.match(/UNTIL=(\d{4})(\d{2})(\d{2})/) || []).slice(1).join('-');
  if (until && day > until) return false;
  if (/FREQ=DAILY/.test(rule)) return true;
  if (/FREQ=WEEKLY/.test(rule)) { const by = (rule.match(/BYDAY=([A-Z,]+)/) || [])[1]; return by ? by.split(',').includes(['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][new Date(day + 'T00:00:00Z').getUTCDay()]) : weekdayName(s) === weekdayName(day); }
  if (/FREQ=MONTHLY/.test(rule)) return s.slice(8) === day.slice(8);
  if (/FREQ=YEARLY/.test(rule)) return s.slice(5) === day.slice(5);
  return false;
}
function itemsOn(day) {
  const allTasks = store.all('viec').filter((v) => dayOf(v.han) === day);
  const allDocs = store.all('van_ban').filter((d) => dayOf(d.han_xu_ly) === day);
  const tasks = layers.nh ? allTasks : [];
  const docs = layers.nh ? allDocs : [];
  const events = store.all('su_kien').filter((e) => {
    const s = dayOf(e.bat_dau), en = dayOf(e.ket_thuc) || s;
    if (s <= day && en >= day) return true;
    return !!e.lap_lai && s <= day && lapHom(e.lap_lai, s, day);
  });
  const ev2 = events.filter((e) => (isDofEvent(e) ? layers.co : layers.ca));
  const con = layers.ca ? conBuoi(day) : [];
  const g = khongTrung(gcal.eventsOn(day, gList), [...events, ...conBuoi(day)]).filter((e) => (DOF_TITLE.test(e.ten || '') ? layers.co : layers.ca));
  const remind = allTasks.filter((v) => v.trang_thai !== 'Xong').length + allDocs.filter((d) => d.trang_thai !== 'Xong' && !store.all('viec').some((v) => (v.van_ban_ids || []).includes(d.id))).length;
  return { tasks, docs, events: ev2, g, remind, con };
}
let gList = [];

export function calendarView() {
  const [y, m] = calMonth.split('-').map(Number);
  const first = `${calMonth}-01`;
  const startOffset = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7; // tuần bắt đầu thứ Hai
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const [gTu, gDen] = gridRange(calMonth);
  gList = gcal.eventsIn(gTu, gDen);
  const gErr = gcal.lastError(gTu, gDen);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(first, i - startOffset);
    if (i >= 35 && d.slice(0, 7) !== calMonth) break;
    const it = itemsOn(d);
    const dots = [
      ...[...it.events, ...it.con].slice(0, 2).map(() => 'ev'),
      ...it.tasks.filter((v) => isOpen(v)).slice(0, 3).map((v) => quadrant(v)),
      ...it.docs.slice(0, 2).map(() => 'doc')
    ];
    const gdots = it.g.slice(0, Math.max(0, 5 - dots.length)).map((e) => gcal.calOf(e.lich_id).mau);
    const lu = lunarInfo(d);
    cells.push(html`<button class="day ${d.slice(0, 7) !== calMonth ? 'other' : ''} ${d === today() ? 'is-today' : ''} ${d === calDay ? 'is-picked' : ''} ${lu.special ? 'lunar-special' : ''}" data-cal-day="${d}" title="${lu.label} ${lu.le}">
      <span class="dnum">${+d.slice(8)}</span><span class="dlunar ${lu.hoangDao ? 'hd' : ''}">${lu.day === 1 ? lu.label : lu.day}</span><span class="dots">${dots.map((c) => html`<i class="dot dot-${c}"></i>`)}${gdots.map((c) => html`<i class="dot" style="background:${c}"></i>`)}</span></button>`);
  }
  const it = itemsOn(calDay);
  void daysInMonth;
  return html`
    <header class="page-head"><h1>Lịch</h1>
      <div class="cal-nav"><button class="icon-btn" data-cal-nav="-1" aria-label="Tháng trước">‹</button>
        <b>Tháng ${m}/${y}</b><button class="icon-btn" data-cal-nav="1" aria-label="Tháng sau">›</button>
        <button class="btn btn-ghost" data-cal-today>Hôm nay</button></div>
    </header>
    <div class="cal">
      <div class="cal-grid">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => html`<div class="wd">${w}</div>`)}${cells}</div>
      <div class="cal-legend"><span><b class="hd-mark">16</b> ngày âm · xanh = hoàng đạo</span><span><i class="dot dot-ev"></i>Sự kiện</span><span><i class="dot dot-q1"></i>Gấp & QT</span><span><i class="dot dot-q2"></i>Quan trọng</span><span><i class="dot dot-doc"></i>Văn bản</span><span><i class="dot dot-gcal"></i>Lịch Google khác</span></div>
      ${gErr ? html`<p class="hint">⚠️ ${gErr}.</p>` : ''}
    </div>
    <div class="cal-layers">${[['co', '🏢 Công ty'], ['ca', '👤 Cá nhân'], ['nh', '🔔 Lời nhắc']].map(([k, l]) => html`<button class="chip ${layers[k] ? 'on' : ''}" data-cal-layer="${k}">${l}</button>`)}</div>
    <p class="cal-ln"><button type="button" class="link" data-ln-toi="${calDay}">Mở Lịch ngày để xếp giờ làm ›</button></p>
    ${lunarCard(calDay, { compact: true })}
    ${section(`${weekdayName(calDay, true)} ${fmtDate(calDay, true)}`, [
      ...[...it.events.map((e) => [gcal.timeKey(e.bat_dau), eventRow(e)]), ...it.con.map((b) => [gcal.timeKey(b.bat_dau), conRow(b)]), ...it.g.map((e) => [gcal.timeKey(e.bat_dau), gcal.gcalRow(e)])]
        .sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]),
      ...it.tasks.map((v) => taskRow(v)),
      ...it.docs.map(docRow),
      ...(!layers.nh && it.remind ? [html`<li class="row cal-remind"><a href="#/viec" data-rm-goto="sched">🔔 ${it.remind} lời nhắc đến hạn ngày này →</a></li>`] : [])
    ], { empty: 'Không có lịch. Chạm ＋ để thêm.', count: false })}`;
}

// ---------------- Tìm kiếm ----------------
// ---------------- Hỏi nhanh: sổ tay câu hỏi, mẫu đã dùng, mẹo mỗi ngày ----------------
const USED_KEY = 'bnth.askUsed';
export const askUsed = () => { try { return JSON.parse(localStorage.getItem(USED_KEY) || '[]'); } catch (e) { return []; } };
function markUsed(id) {
  if (!id) return;
  const u = askUsed();
  if (!u.includes(id)) { u.push(id); localStorage.setItem(USED_KEY, JSON.stringify(u)); }
}
function askTipCard() {
  if (localStorage.getItem('bnth.askTip') === today()) return '';
  const used = askUsed();
  const [, q, note] = tipOfDay(used, today());
  return html`<div class="ask-tip"><span>💡</span><button class="ask-tip-q" data-ask-go="${q}"><small>Hỏi thử · đã dùng ${used.filter((x) => BOOK_IDS.includes(x)).length}/${BOOK_IDS.length} mẫu</small><b>“${q}”</b>${note ? html`<small>${note}</small>` : ''}</button><button class="icon-btn sm" data-ask-tip-off aria-label="Ẩn hôm nay">✕</button></div>`;
}
function askBook() {
  const used = askUsed();
  const n = used.filter((x) => BOOK_IDS.includes(x)).length;
  return html`<div class="ask-book-h"><h4 class="ios-g">Sổ tay câu hỏi</h4><small>${n}/${BOOK_IDS.length} mẫu đã dùng</small></div>
    <div class="ask-prog"><i style="width:${Math.round(n / BOOK_IDS.length * 100)}%"></i></div>
    ${BOOK.map(([g, xs]) => html`<h5 class="hr-sub">${g}</h5><ul class="ios-list ask-list">${xs.map(([id, q, note]) => html`<li><button class="ask-row" data-ask="${q}"><span class="ask-ok ${used.includes(id) ? 'on' : ''}">${used.includes(id) ? '✓' : ''}</span><span class="ios-t">${q}${note ? html`<small>${note}</small>` : ''}</span><span class="ios-chev">›</span></button></li>`)}</ul>`)}
    <p class="hint">Mẹo: gõ không dấu cũng được; đổi tên đơn vị, người, tháng, ngày tùy ý. Câu nào app chưa hiểu thì vẫn tìm khắp dữ liệu như bình thường.</p>`;
}
const pick = (table, list) => list.map((r) => (table === 'viec' ? taskRow(r) : table === 'van_ban' ? docRow(r) : table === 'su_kien' ? eventRow(r) : genericRow(table, r)));
const sortOf = { viec: 'han', van_ban: 'han_xu_ly' };
function lifeCard(a) {
  const head = (ic, t, n) => html`<div class="ans-h"><span>${ic} ${t}</span>${n !== undefined ? html`<small>${n}</small>` : ''}</div>`;
  const ICON = { viec: '✅', van_ban: '📄', su_kien: '📅', ghi_chu: '🗒', inbox: '📥', du_an: '📁', sach: '📚', dia_diem: '📍', chuyen_di: '🧳', buoi_hoc: '🎓', nhat_ky_ngay: '🌙', ban_tin: '📰' };
  const lst = (t, list) => (list.length ? html`<ul class="list">${pick(t, sortOf[t] ? list.slice().sort(byWhen(sortOf[t])) : list).slice(0, 40)}</ul>` : html`<p class="empty">Không có.</p>`);
  if (a.kind === 'list') return html`<section class="ans">${head(ICON[a.table] || '🔎', a.tieu_de, a.list.length)}${lst(a.table, a.list)}</section>`;
  if (a.kind === 'hom_nay') return html`<section class="ans">${head('☀️', 'Hôm nay')}
    <h5 class="hr-sub">Lịch <small>${a.su_kien.length}</small></h5>${lst('su_kien', a.su_kien)}
    <h5 class="hr-sub">Việc hôm nay <small>${a.viec.length}</small></h5>${lst('viec', a.viec)}
    ${a.qua_han.length ? html`<h5 class="hr-sub">Quá hạn <small>${a.qua_han.length}</small></h5>${lst('viec', a.qua_han)}` : ''}
    ${a.van_ban.length ? html`<h5 class="hr-sub">Văn bản hạn trong 3 ngày <small>${a.van_ban.length}</small></h5>${lst('van_ban', a.van_ban)}` : ''}</section>`;
  if (a.kind === 'stats') return html`<section class="ans">${head('📊', a.tieu_de)}<div class="hr-kpis">${a.items.map(([v, l]) => html`<div class="hr-kpi"><b>${v}</b><small>${l}</small></div>`)}</div>
    ${a.list && a.list.length ? html`<div style="margin-top:10px">${lst(a.table, a.list)}</div>` : ''}</section>`;
  if (a.kind === 'thoi_quen') return html`<section class="ans">${head('🔁', a.tieu_de, a.items.filter((x) => x.xong).length + '/' + a.items.length)}
    <ul class="ios-list hr-kv">${a.items.map((x) => html`<li><span>${x.xong ? '✅' : '⚪️'} ${x.ten}</span><small>${x.chuoi ? '🔥 ' + x.chuoi + ' ngày' : ''}</small></li>`)}</ul></section>`;
  if (a.kind === 'the_hoc') return html`<section class="ans">${head('🀄', a.tieu_de, a.list.length)}
    ${a.list.length ? html`<ul class="ios-list hr-kv">${a.list.slice(0, 30).map((c) => html`<li><span><b>${c.cau}</b> ${c.pinyin ? html`<small>${c.pinyin}</small>` : ''}</span><small>${c.nghia || ''}</small></li>`)}</ul>` : html`<p class="empty">Hôm nay không có câu đến hạn ôn.</p>`}
    ${a.hay_quen.length ? html`<h5 class="hr-sub">Hay quên</h5><ul class="ios-list hr-kv">${a.hay_quen.map((c) => html`<li><span><b>${c.cau}</b> <small>${c.nghia || ''}</small></span><small>quên ${c.so_lan_quen} lần</small></li>`)}</ul>` : ''}
    <button class="link" data-flash="review">Ôn ngay ›</button></section>`;
  if (a.kind === 'danh_ba') return html`<section class="ans">${head('📇', a.tieu_de, a.nguoi.length + a.don_vi.length)}
    ${a.nguoi.length || a.don_vi.length ? html`<ul class="ios-list hr-kv">${a.nguoi.map((n) => html`<li><span>${n.ten}<small class="hr-d">${[n.chuc_vu, n.don_vi].filter(Boolean).join(' · ')}</small></span>${n.dien_thoai ? html`<a class="ans-tel" href="tel:${n.dien_thoai}">📞 ${n.dien_thoai}</a>` : html`<small>${n.email || ''}</small>`}</li>`)}
      ${a.don_vi.map((d) => html`<li><span>${d.ten}<small class="hr-d">${d.dau_moi ? 'Đầu mối: ' + d.dau_moi : ''}</small></span>${d.dien_thoai ? html`<a class="ans-tel" href="tel:${d.dien_thoai}">📞 ${d.dien_thoai}</a>` : html`<small>${d.email || ''}</small>`}</li>`)}</ul>` : html`<p class="empty">Không thấy trong danh bạ.</p>`}</section>`;
  if (a.kind === 'chua_gui') {
    const vb = Object.fromEntries(a.van_ban.map((d) => [d.id, d]));
    const dv = Object.fromEntries(store.all('don_vi').map((d) => [d.id, d]));
    const by = {}; a.list.forEach((x) => { (by[x.van_ban_id] = by[x.van_ban_id] || []).push(x); });
    return html`<section class="ans">${head('📮', a.tieu_de, a.list.length)}
      ${Object.keys(by).length ? Object.entries(by).map(([id, xs]) => html`<h5 class="hr-sub">${vb[id] ? vb[id].so_hieu + ' · ' + (vb[id].trich_yeu || '') : 'Văn bản'} <small>${xs.length}</small></h5>
        <p class="hr-note">${xs.map((x) => (dv[x.don_vi_id] || {}).ten || x.ten || '?').join(', ')}</p>`) : html`<p class="empty">Các đơn vị đã gửi đủ.</p>`}</section>`;
  }
  if (a.kind === 'goi_y_quan') return html`<section class="ans">${head(a.tieu_de.startsWith('Chỗ ở') ? '🏨' : '🍽', a.tieu_de, a.list.length)}
    ${a.list.length ? html`<ul class="ios-list">${a.list.map(({ p, ly }) => html`<li><button class="tc-g" data-open="dia_diem/${p.id}">
      <span class="tc-ic">${p.trang_thai === 'Yêu thích' ? '❤️' : p.loai === 'Lưu trú' ? '🏨' : p.loai === 'Cà phê' ? '☕' : '🍜'}</span>
      <span class="tc-t"><b>${p.ten.split(',')[0]}</b><small>${[p.dia_danh || p.tinh, ly ? 'có ' + ly : '', p.mon_nen_thu && !ly.includes(p.mon_nen_thu) ? 'nên gọi: ' + p.mon_nen_thu : '', p.muc_gia].filter(Boolean).join(' · ')}</small></span>
      ${p.danh_gia ? html`<span class="tc-so">${'★'.repeat(Math.round(p.danh_gia))}</span>` : ''}</button></li>`)}</ul>`
      : html`<p class="empty">Chưa có nơi nào trong Sổ địa điểm khớp${a.dish ? ' món “' + a.dish + '”' : ''}${a.dd ? ' ở ' + a.dd : ''}. Khi lưu quán, điền “Món” và “Đặc sản” để lần sau app gợi ý được.</p>`}</section>`;
  if (a.kind === 'gia') return html`<section class="ans">${head('💰', 'Tỉ giá & giá vàng')}<div class="tt-chips">${marketChips()}</div><button class="link" data-market>Chi tiết ›</button></section>`;
  return '';
}

export function searchView(q, rerender) {
  return html`
    <header class="page-head"><h1>Tìm kiếm</h1></header>
    <div class="search-box"><input id="search-input" type="search" placeholder="Tìm hoặc hỏi · “danh bạ Tên” để tra danh bạ" value="${q}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search">${raw(micButton('search-input'))}</div>
    <div id="search-results">${searchResults(q, rerender)}</div>`;
}

/** Phần kết quả (cập nhật riêng khi gõ, không vẽ lại ô gõ để bộ gõ tiếng Việt không bị ngắt). */
// Kết quả tìm: "Phù hợp nhất" (trộn mọi loại, điểm cao nhất) rồi các nhóm xếp theo độ khớp; nhóm đứng đầu mở sẵn,
// các nhóm sau thu gọn một dòng, chạm để xem (nhớ nhóm đã mở).
const srOpened = new Set();
document.addEventListener('toggle', (e) => {
  const d = e.target; if (!d.matches?.('details[data-sr]')) return;
  if (d.open) srOpened.add(d.dataset.sr); else srOpened.delete(d.dataset.sr);
}, true);
const srRow = (t, r) => (t === 'viec' ? taskRow(r) : t === 'van_ban' ? docRow(r) : t === 'su_kien' ? eventRow(r) : genericRow(t, r));
const srLabel = (t) => String(TABLE_META[t]?.plural || t).replace(/^\p{Extended_Pictographic}\s*/u, '');
function srGroups(hits) {
  const groups = new Map();
  hits.forEach((h) => { if (!groups.has(h.table)) groups.set(h.table, []); groups.get(h.table).push(h.rec); });
  const ents = [...groups.entries()]; // đã theo thứ tự điểm cao nhất của mỗi nhóm
  const tables = ents.length;
  // Nhiều loại kết quả: hiện 5 kết quả khớp nhất lên đầu, kèm nhãn loại.
  const best = tables > 1 && hits.length > 5 ? hits.slice(0, 5) : [];
  const bestHtml = best.length ? html`<section class="card sr-best"><h3 class="card-title">Phù hợp nhất</h3><ul class="list">${best.map((h) => html`<li class="sr-best-i"><small class="sr-kind">${srLabel(h.table)}</small><ul class="list">${srRow(h.table, h.rec)}</ul></li>`)}</ul></section>` : '';
  return html`${bestHtml}<div class="sr-folds">${ents.map(([t, recs], i) => html`<details class="card sr-fold" data-sr="${t}" ${srOpened.has(t) || (i === 0 && !best.length) || tables === 1 ? 'open' : ''}><summary><span class="sr-t">${srLabel(t)}</span><span class="count">${recs.length}</span><span class="sr-chev">›</span></summary><ul class="list">${recs.slice(0, 30).map((r) => srRow(t, r))}</ul>${recs.length > 30 ? html`<p class="hint">Còn ${recs.length - 30} mục nữa: gõ cụ thể hơn để thu hẹp.</p>` : ''}</details>`)}</div>`;
}

// Danh bạ (Google + HRMS) chỉ tra khi câu bắt đầu bằng "danh bạ", "sđt", "số điện thoại", "liên hệ" — tra danh bạ chậm
// (gọi máy chủ) nên không chen lên đầu mọi lần tìm.
const DB_PREFIX = /^(danh ba|db|sdt|so dien thoai|dien thoai|so dt|lien he)\b\s*(cua\s+)?/;
export function contactQuery(q) {
  const f = fold(q).trim();
  const m = f.match(DB_PREFIX);
  if (!m) return '';
  // Giữ nguyên chữ có dấu người dùng gõ sau tiền tố.
  const words = String(q).trim().split(/\s+/), n = m[0].trim().split(/\s+/).filter(Boolean).length;
  return words.slice(n).join(' ').trim();
}

export function searchResults(q, rerender) {
  q = String(q || '').trim();
  const locked = isLocked();
  const cq = contactQuery(q);
  const hr = locked ? null : hrForSearch(rerender);
  let ans = q ? understand(q, { hr, now: today(), all: (t) => store.all(t) }) : null;
  if (ans) markUsed(ans.mau);
  const hits = ans && ans.kind === 'goi_y_quan' ? [] : cq ? (cq.length >= 2 ? store.search(cq, { tables: ['nguoi', 'don_vi'], limit: 20 }) : []) : store.search(q, { limit: 150 }); // tra danh bạ / gợi ý quán: không chen kết quả tìm thường
  const HR_KINDS = ['chuc_danh', 'don_vi', 'quyet_dinh', 'tong_quan', 'ho_so', 'bao_cao_cc', 'lanh_dao', 'cbql_tong', 'tieu_chuan', 'cho_so_lieu'];
  const hrLocked = locked && ans && HR_KINDS.includes(ans.kind);
  const hh = !locked && q && !cq && (!ans || (!HR_KINDS.includes(ans.kind) && ans.kind !== 'goi_y_quan')) ? hrHits(q, hr) : { qd: [], don_vi: [], ho_so: [] };
  const hrN = hh.qd.length + hh.don_vi.length + hh.ho_so.length;
  const card = !ans ? '' : hrLocked ? html`<section class="ans"><p>🔒 Số liệu Nhân sự đang khóa. <a href="#/nhan-su">Mở khóa</a> rồi tìm lại.</p></section>` : HR_KINDS.includes(ans.kind) ? answerHtml(ans) : lifeCard(ans);
  const dbHint = q && !cq && q.length >= 3 && q.split(/\s+/).length <= 4 && !(ans && ans.kind === 'danh_ba')
    ? html`<p class="sr-db"><button class="link" data-ask="danh bạ ${q}">${icon('user')} Tra danh bạ “${q.length > 30 ? q.slice(0, 30) + '…' : q}”</button></p>` : '';
  return html`${card}${cq ? ggSection(cq) : ''}${vkSection(q)}
    ${q && !cq ? (hits.length || hrN ? html`${srGroups(hits)}${hrN ? hrHitsHtml(hh) : ''}`
      : ans ? '' : html`<p class="empty big">Không thấy trong app kết quả cho “${q}”.</p>`)
      : !q ? html`${askTipCard()}${askBook()}` : cq.length < 3 ? html`<p class="hint">Gõ tên người sau “danh bạ”, vd: danh bạ Phạm Hồng Hải.</p>` : hits.length ? srGroups(hits) : ''}
    ${dbHint}
    ${q && !cq ? (hits.length || hrN || ans
      ? html`<p class="ask-ai-more"><button class="link" data-ask-open data-ask-q="${q}">✨ Chưa đúng ý? Hỏi AI câu này</button></p>`
      : html`<div class="ask-ai-cta"><button class="btn btn-primary" data-ask-open data-ask-q="${q}">✨ Hỏi AI: “${q.length > 40 ? q.slice(0, 40) + '…' : q}”</button><small>Claude đọc được dữ liệu app (tốn lượt); Gemini chỉ soạn thảo, kiến thức chung.</small></div>`) : ''}`;
}

// ---------------- Bảng chung ----------------
export function tableView(table) {
  const meta = TABLE_META[table];
  let recs = store.all(table);
  if (table === 'inbox') recs = recs.filter((r) => !r.da_xu_ly);
  if (table === 'don_vi') recs.sort((a, b) => (a.stt || 999) - (b.stt || 999));
  else recs.sort((a, b) => (b.ghim ? 1 : 0) - (a.ghim ? 1 : 0) || (a.updated_at < b.updated_at ? 1 : -1));
  if (table === 'du_an') {
    return html`<header class="page-head"><h1>${meta.plural}</h1></header>
      <div class="filters"><button class="btn btn-ghost" data-new="du_an">+ Dự án mới</button></div>
      <div class="grid">${recs.map((d) => {
        const tasks = store.all('viec').filter((v) => v.du_an_id === d.id);
        const done = tasks.filter((v) => !isOpen(v)).length;
        const pct = tasks.length ? Math.round((100 * done) / tasks.length) : 0;
        return html`<section class="card project" data-open="du_an/${d.id}"><h3 class="card-title">${icon('folder')} ${d.ten}</h3>
          <p class="row-meta">${d.trang_thai}${d.han ? html` · hạn ${whenLabel(d.han)}` : ''}${d.linh_vuc_id ? html` · ${areaName(d.linh_vuc_id)}` : ''}</p>
          <div class="progress"><span style="width:${pct}%"></span><em>${done}/${tasks.length} việc</em></div>
          ${d.cau_hemingway ? html`<p class="hemingway">➡️ <b>Lần sau bắt đầu:</b> ${d.cau_hemingway}</p>` : d.trang_thai === 'Đang làm' ? html`<p class="hint">Chưa có “cầu Hemingway”: dừng lại thì ghi một dòng lần sau bắt đầu từ đâu.</p>` : ''}
          ${(() => { const nx = tasks.filter((v) => v.trang_thai !== 'Xong').sort((a, b) => ((a.han || '9') < (b.han || '9') ? -1 : 1))[0]; return nx ? html`<p class="row-meta">Việc tiếp theo: ${nx.ten}</p>` : ''; })()}
          ${store.all('ghi_chu').filter((n) => n.du_an_id === d.id).length ? html`<p class="row-meta">🗒 ${store.all('ghi_chu').filter((n) => n.du_an_id === d.id).length} ghi chú gắn dự án</p>` : ''}</section>`;
      })}</div>`;
  }
  return html`<header class="page-head"><h1>${meta.plural}</h1></header>
    <div class="filters"><button class="btn btn-ghost" data-new="${table}">+ Thêm</button></div>
    ${section(`${recs.length} mục`, recs.map((r) => (table === 'su_kien' ? eventRow(r) : genericRow(table, r))), { count: false, empty: 'Chưa có gì ở đây.' })}`;
}

const GHIM_KEY = 'bnth.ghim_them', GHIM_MAX = 4;
const ghimList = () => { try { return JSON.parse(localStorage.getItem(GHIM_KEY) || '[]'); } catch { return []; } };
/** Ghim / bỏ ghim một mục trong trang Thêm (lưu trên máy này). */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ghim]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  let g = ghimList(); const h = b.dataset.ghim;
  g = g.includes(h) ? g.filter((x) => x !== h) : [...g, h].slice(-GHIM_MAX);
  localStorage.setItem(GHIM_KEY, JSON.stringify(g));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}, true);

/** Mục Thêm: danh sách nhóm kiểu Cài đặt iPhone, mỗi thứ một lối vào (không trùng với PARA). */
function vkSub() { const u = vkUpcoming(14)[0]; return u ? `${u.ten}: ${u.con === 0 ? 'hôm nay' : u.con === 1 ? 'ngày mai' : 'còn ' + u.con + ' ngày'}` : 'tiết lễ trong năm, lễ chùa, kinh, hiếu sự'; }
export function moreView() {
  const n = (t, f) => store.all(t).filter(f || (() => true)).length;
  const activeP = n('du_an', (d) => d.trang_thai === 'Đang làm' || d.trang_thai === 'Tạm dừng');
  const groups = [
    ['Công việc', [
      ['#/van-ban', 'doc', 'Văn bản', `${n('van_ban', (d) => d.trang_thai !== 'Xong' && (d.vai_tro === 'Chủ trì' || d.vai_tro === 'Phối hợp'))} cần xử lý`],
      ['#/cho', 'list', 'Chờ phản hồi', `${waitingCount()} mục đang chờ người khác`],
      ['#/nhan-su', 'people', 'Nhân sự', isLocked() ? '🔒 đang khóa' : hrSubtitle()]]],
    ['Tài chính', [
      ['#/tai-chinh', 'cash', 'Tài chính', isLocked() ? '🔒 đang khóa' : financeSub()]]],
    ['Sắp xếp', [
      ['#/para', 'grid', 'Bản đồ PARA', `${activeP} dự án · ${n('linh_vuc')} lĩnh vực · chuyến đi`],
      ['#/ghi-chu', 'inbox', 'Inbox', `${inboxCount()} chưa xếp · ghi chú #0_Inbox`],
      ]],
    ['Bản thân', [
      ['#/tu-sach', 'book', 'Tủ sách', `${n('sach', (b) => b.trang_thai === 'Đã đọc' && String(b.xong_ngay || '').startsWith(today().slice(0, 4)))} cuốn năm nay`],
      ['#/ren-luyen', 'spark', 'Rèn luyện', 'thói quen, lộ trình học & tập'],
      ['#/nhat-ky', 'moon', 'Nhìn lại ngày & tuần', 'khép lại ngày · ôn tuần · tâm trạng'],
      ['#/nguoi', 'people', 'Người quen', `${n('nguoi')} người · ${n('ghi_nho')} điều đã ghi`],
      ['#/lich-con', 'calendar', 'Lịch học của con', `${n('lich_con', (r) => (r.trang_thai || 'Đang học') === 'Đang học')} lớp · nhắc đưa đón`],
      ['#/hanh-trinh', 'travel', 'Chuyến đi', `${n('chuyen_di')} chuyến · xem lại, nhật ký`]]],
    ['Tiện ích', [
      ['#/lich', 'calendar', 'Lịch & sự kiện', 'tháng này, lịch Google'],
      ['#/van-khan', 'book', 'Văn khấn & Lễ cúng', vkSub()],
      ['market', 'cash', 'Tỉ giá & vàng', 'USD, SJC, nhẫn 999.9'],
      ['#/danh-ba', 'building', 'Đơn vị trực thuộc', `${n('don_vi')} đơn vị`],
      ['#/cai-dat', 'settings', 'Cài đặt', 'giao diện, thông báo, D-Office']]]
  ];
  const ghim = ghimList();
  const all = groups.flatMap(([, rows]) => rows);
  const pinned = ghim.map((h) => all.find((r) => r[0] === h)).filter(Boolean);
  const star = (href) => html`<button class="ghim-btn ${ghim.includes(href) ? 'on' : ''}" data-ghim="${href}" aria-label="${ghim.includes(href) ? 'Bỏ ghim' : 'Ghim lên đầu'}">${ghim.includes(href) ? '★' : '☆'}</button>`;
  const row = ([href, ic, label, sub]) => href === 'market'
    ? html`<li class="ghim-li"><button class="ios-row" data-market><span class="ios-ic">${icon(ic)}</span><span class="ios-t">${label}<small>${sub}</small></span><span class="ios-chev">›</span></button>${star(href)}</li>`
    : html`<li class="ghim-li"><a class="ios-row" href="${href}" ${label === 'Inbox' ? raw('data-open-inbox') : ''}><span class="ios-ic">${icon(ic)}</span><span class="ios-t">${label}<small>${sub}</small></span><span class="ios-chev">›</span></a>${star(href)}</li>`;
  return html`<header class="page-head"><h1>Thêm</h1></header>
    ${pinned.length ? html`<h4 class="ios-g">Hay dùng</h4><ul class="ios-list">${pinned.map(row)}</ul>` : html`<p class="hint">Chạm ☆ cạnh mục hay dùng để ghim lên đầu (tối đa ${GHIM_MAX} mục).</p>`}
    ${groups.map(([g, rows]) => html`<h4 class="ios-g">${g}</h4><ul class="ios-list">${rows.filter((r) => !ghim.includes(r[0])).map(row)}</ul>`)}
    ${pinned.length ? html`<p class="hint center">Chạm ★ để bỏ ghim · tối đa ${GHIM_MAX} mục.</p>` : ''}`;
}

/** Danh bạ: Người liên hệ (gắn vào việc) + Đơn vị (47 đơn vị trực thuộc, dùng để theo dõi đơn vị gửi văn bản). */
let contactTab = 'don_vi';
export const setContactTab = (t) => { contactTab = t; };
export function contactsView() {
  const t = contactTab;
  let recs = store.all(t);
  if (t === 'don_vi') recs.sort((a, b) => (a.stt || 999) - (b.stt || 999));
  else recs.sort((a, b) => fold(a.ten || '').localeCompare(fold(b.ten || '')));
  return html`<header class="page-head"><h1>Danh bạ</h1><div class="filters" style="margin:0"><button class="btn btn-ghost" data-new="${t}">＋ ${t === 'nguoi' ? 'Người' : 'Đơn vị'}</button></div></header>
    <div class="seg" style="margin-bottom:10px">${[['nguoi', 'Người liên hệ'], ['don_vi', 'Đơn vị']].map(([k, l]) => html`<button class="${t === k ? 'on' : ''}" data-contact-tab="${k}">${l} <small>${store.all(k).length}</small></button>`)}</div>
    <p class="hint">${t === 'nguoi' ? 'Số điện thoại, chức vụ, đơn vị của người hay làm việc cùng. Gắn vào việc (mục “Người liên quan”) để biết cần gọi ai; Claude cũng tra được (“SĐT anh Hùng?”).' : 'Danh sách đơn vị trực thuộc. Dùng khi một văn bản yêu cầu các đơn vị gửi báo cáo: mở văn bản → chạm từng đơn vị để đánh dấu đã gửi.'}</p>
    ${section(`${recs.length} mục`, recs.map((r) => genericRow(t, r)), { count: false, empty: 'Chưa có gì ở đây.' })}`;
}

export { fold };

// ---------------- Âm lịch ----------------
export function lunarChip(ymd) {
  const l = lunarInfo(ymd);
  return html`<button class="lunar-chip" data-lunar="${ymd}">🌙 ${l.label} ${l.canChiYear} · ngày ${l.canChiDay} · <b class="${l.hoangDao ? 'good' : 'bad'}">${l.hoangDao ? 'Hoàng đạo' : 'Hắc đạo'}</b>${l.le ? html` · <b class="le">${l.le}</b>` : ''}</button>`;
}

export function lunarCard(ymd, { compact = false } = {}) {
  const l = lunarInfo(ymd);
  const isToday = ymd === today();
  const nowIdx = isToday ? hourChiIndex(vnNow().h) : -1;
  return html`<section class="card lunar-card" data-lunar="${ymd}">
    <h3 class="card-title">${icon('moon')} Âm lịch ${compact ? html`<span class="muted-inline">${l.label} · ngày ${l.canChiDay}</span>` : ''}${l.le ? html` <span class="tag tag-le">${l.le}</span>` : ''}</h3>
    ${compact ? '' : html`<p class="lunar-line"><b>${l.label}</b> năm ${l.canChiYear} · tháng ${l.canChiMonth} · ngày ${l.canChiDay}</p>`}
    <p class="lunar-line">${l.hoangDao ? html`<span class="good">● Ngày hoàng đạo</span>` : html`<span class="bad">● Ngày hắc đạo</span>`} (${l.than}) · trực <b>${l.truc}</b> · tiết <b>${l.tietKhi}</b></p>
    <div class="hours">${l.goodHours.map((h) => html`<span class="hour ${CHI_INDEX[h.chi] === nowIdx ? 'now' : ''}">${h.chi} <small>${h.range}h</small></span>`)}</div>
    <p class="lunar-line small"><span class="good">Nên:</span> ${l.nen}</p>
    <p class="lunar-line small"><span class="bad">Tránh:</span> ${l.tranh}</p>
  </section>`;
}
const CHI_INDEX = { 'Tý': 0, 'Sửu': 1, 'Dần': 2, 'Mão': 3, 'Thìn': 4, 'Tỵ': 5, 'Ngọ': 6, 'Mùi': 7, 'Thân': 8, 'Dậu': 9, 'Tuất': 10, 'Hợi': 11 };

/** Chi tiết âm lịch đầy đủ (mở trong bảng trượt). */
export function lunarDetail(ymd) {
  const l = lunarInfo(ymd);
  return html`<div class="lunar-detail">
    <p class="big-lunar">${l.label}<small>${l.leap ? 'tháng nhuận · ' : ''}năm ${l.canChiYear}</small></p>
    <table class="kv">
      <tr><th>Dương lịch</th><td>${weekdayName(ymd, true)}, ${fmtDate(ymd, true)}</td></tr>
      <tr><th>Ngày</th><td>${l.canChiDay}</td></tr><tr><th>Tháng</th><td>${l.canChiMonth}</td></tr><tr><th>Năm</th><td>${l.canChiYear}</td></tr>
      <tr><th>Tiết khí</th><td>${l.tietKhi}</td></tr>
      <tr><th>Ngày</th><td>${l.hoangDao ? html`<span class="good">Hoàng đạo</span>` : html`<span class="bad">Hắc đạo</span>`} · ${l.than}</td></tr>
      <tr><th>Trực</th><td>${l.truc}</td></tr>
      ${l.le ? html`<tr><th>Ngày lễ</th><td>${l.le}</td></tr>` : ''}
    </table>
    <h4>Giờ trong ngày</h4>
    <div class="hours all">${l.hours.map((h) => html`<span class="hour ${h.good ? 'good-h' : 'bad-h'}">${h.chi}<small>${h.range}h · ${h.than}</small></span>`)}</div>
    <h4>Việc nên làm</h4><p>${l.nen}</p>
    <h4>Nên tránh</h4><p>${l.tranh}</p>
    <p class="hint">Theo lịch vạn niên truyền thống (ngày/giờ hoàng đạo theo 12 thần, 12 trực). Mỗi sách lịch có thể ghi hơi khác, chỉ để tham khảo.</p>
  </div>`;
}

/** Ngày này năm xưa: kỉ niệm (ghi về người, loại Kỉ niệm) cùng ngày ở các năm trước. */
function namXuaCard(t) {
  const ds = namXua(store.all('ghi_nho'), t);
  if (!ds.length) return '';
  return html`<section class="card nx-card"><h3>✨ Ngày này năm xưa</h3><ul class="list">${ds.slice(0, 3).map(({ g, nam }) => html`<li class="row"><button type="button" class="row-main" data-nx-go="${(g.nguoi_ids || [])[0] || ''}"><span class="row-title">${nam} năm trước${g.tieu_de ? ' · ' + g.tieu_de : ''}</span><span class="row-meta">${(g.nguoi_ids || []).map((x) => store.get('nguoi', x)?.ten_goi || store.get('nguoi', x)?.ten || '').join(', ')} — ${String(g.noi_dung || '').slice(0, 120)}</span></button></li>`)}</ul></section>`;
}
