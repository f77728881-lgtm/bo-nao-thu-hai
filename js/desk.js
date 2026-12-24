// Hôm nay kiểu "bàn làm việc": dải thời gian trong ngày (lịch họp + khoảng trống để tập trung),
// việc nên làm xếp vào khoảng trống (kèm số phút ước tính), và "Từ lần xem trước" (văn bản mới, việc đã xong, đang chờ).
import * as store from './store.js';
import { html, dayOf, vnNow } from './util.js';

// Giờ làm việc: sáng 7:30–11:30, chiều 13:30–17:00 (phút trong ngày).
const CA = [[450, 690], [810, 1020]];
const VIEW = [420, 1050];                    // dải hiển thị 7:00–17:30
const MIN_GAP = 20;                          // khoảng trống ngắn hơn thì bỏ qua

const hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const hm2 = (m) => hm(m).padStart(5, '0');
const minOf = (iso) => { const s = String(iso || ''); return s.length >= 16 ? +s.slice(11, 13) * 60 + +s.slice(14, 16) : null; };
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ' ' + (m % 60) + ' phút' : ''}` : `${m} phút`);

/** Số phút ước tính: trường thoi_luong_phut nếu có, không thì theo loại việc. */
export function estMin(v) {
  if (v.thoi_luong_phut) return +v.thoi_luong_phut;
  if (v.nguon === 'Doffice' || (v.van_ban_ids || []).length) return 30;
  return v.gap && v.quan_trong ? 60 : 45;
}

/** Khối bận trong ngày t (phút), gộp chồng lấn. ev: [{ bat_dau, ket_thuc, ca_ngay }] */
export function busyBlocks(ev, t) {
  // Lịch kéo nhiều ngày (chuyến đi, lịch trực…) coi như lịch cả ngày: không chiếm dải giờ.
  const b = ev.filter((e) => !e.ca_ngay && dayOf(e.bat_dau) === t && dayOf(e.ket_thuc || e.bat_dau) === t).map((e) => {
    const s = minOf(e.bat_dau), en = minOf(e.ket_thuc);
    return s === null ? null : [s, en === null || en <= s ? s + 60 : en];
  }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const out = [];
  b.forEach((x) => { const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push(x.slice()); });
  return out;
}

/** Khoảng trống trong giờ làm việc, từ `from` (phút) trở đi. */
export function freeSlots(busy, from = 0) {
  const out = [];
  CA.forEach(([a, b]) => {
    let s = Math.max(a, from);
    busy.forEach(([x, y]) => { if (y <= s || x >= b) return; if (x > s) out.push([s, Math.min(x, b)]); s = Math.max(s, y); });
    if (s < b) out.push([s, b]);
  });
  return out.filter(([a, b]) => b - a >= MIN_GAP);
}

/** Xếp việc vào khoảng trống theo thứ tự ưu tiên (tham lam). Trả [{ v, phut, luc|null }]. */
export function plan(tasks, slots) {
  const free = slots.map((s) => s.slice());
  return tasks.map((v) => {
    const phut = estMin(v);
    const s = free.find(([a, b]) => b - a >= Math.min(phut, 90));
    if (!s) return { v, phut, luc: null };
    const luc = s[0]; s[0] += Math.min(phut, s[1] - s[0]);
    return { v, phut, luc };
  });
}

const short = (s) => String(s || '').replace(/^\s*(\[Doffice\]\s*)?(\[P3\]\s*)?(PC:\s*)?/i, '').slice(0, 42);

/** Các cặp lịch trùng giờ trong ngày (bỏ lịch trước 7:00 và lịch trùng tên — cùng một cuộc họp ở hai lịch). */
export function overlaps(timed) {
  const out = [];
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const a = timed[i], b = timed[j], as = minOf(a.bat_dau), bs = minOf(b.bat_dau);
    const ae = minOf(a.ket_thuc) ?? as + 60, be = minOf(b.ket_thuc) ?? bs + 60;
    if (as < 420 || bs < 420 || short(a.ten).toLowerCase() === short(b.ten).toLowerCase()) continue;
    if (as < be && bs < ae) out.push([a, b]);
  }
  return out.slice(0, 3);
}

// "Lần xem trước": mốc lấy lúc mở app lần đầu trong phiên, giữ nguyên trong phiên để số không nhảy.
function seenMark() {
  let m = sessionStorage.getItem('bnth.deskPrev');
  if (m === null) {
    // Lần đầu: tính từ đầu ngày (0:00 giờ Việt Nam).
    m = localStorage.getItem('bnth.deskSeen') || new Date(Date.parse(new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) + 'T00:00:00+07:00')).toISOString();
    sessionStorage.setItem('bnth.deskPrev', m);
    localStorage.setItem('bnth.deskSeen', new Date().toISOString());
  }
  return m;
}
export function sinceLast(prev) {
  if (!prev) return null;
  const after = (x) => x && x > prev;
  const vb = store.all('van_ban').filter((d) => after(d.created_at));
  const xong = store.all('viec').filter((v) => v.trang_thai === 'Xong' && after(v.hoan_thanh_luc));
  const moi = store.all('viec').filter((v) => v.trang_thai !== 'Xong' && after(v.created_at));
  const cho = store.all('viec').filter((v) => v.trang_thai === 'Chờ');
  return { vb, xong, moi, cho };
}

/**
 * ev: lịch của anh hôm nay [{ ten, bat_dau, ket_thuc, ca_ngay }]; cand: việc ứng viên đã xếp ưu tiên.
 */
export function deskCard({ t, ev, cand, cho = 0, pri = [], agenda = null, agendaN = 0 }) {
  const priIds = new Set(pri.map((v) => v.id)), priDone = pri.filter((v) => v.trang_thai === 'Xong');
  const now = vnNow(), nowMin = now.h * 60 + now.mi;
  // Việc đã xếp giờ ở Lịch ngày giữ đúng giờ đó và chiếm chỗ; việc còn lại gợi ý vào khoảng trống.
  const gio = (v) => (dayOf(v.lam_luc) === t ? minOf(v.lam_luc) : null);
  const daXep = cand.filter((v) => gio(v) !== null);
  const chiem = daXep.map((v) => ({ bat_dau: v.lam_luc, ket_thuc: `${t}T${hm2(Math.min(gio(v) + estMin(v), 1439))}` }));
  const busy = busyBlocks([...ev, ...chiem], t);
  const allFree = freeSlots(busy, 0);
  const freeLeft = freeSlots(busy, nowMin);
  const freeMin = freeLeft.reduce((a, [x, y]) => a + y - x, 0);
  const meetings = ev.filter((e) => !e.ca_ngay && dayOf(e.bat_dau) === t && dayOf(e.ket_thuc || e.bat_dau) === t).length;
  const rows = [...daXep.map((v) => ({ v, phut: estMin(v), luc: gio(v) })), ...plan(cand.filter((v) => gio(v) === null).slice(0, Math.max(0, 5 - daXep.length)), freeLeft)]
    .sort((a, b) => (a.luc ?? 9999) - (b.luc ?? 9999));
  const prev = seenMark(), s = sinceLast(prev);
  const pct = (m) => ((Math.min(Math.max(m, VIEW[0]), VIEW[1]) - VIEW[0]) / (VIEW[1] - VIEW[0]) * 100).toFixed(2);
  const ticks = [480, 600, 720, 840, 960];
  const timed = ev.filter((e) => !e.ca_ngay && dayOf(e.bat_dau) === t && dayOf(e.ket_thuc || e.bat_dau) === t && minOf(e.bat_dau) !== null).sort((a, b) => (a.bat_dau < b.bat_dau ? -1 : 1));
  const trung = overlaps(timed);
  const sub = nowMin >= CA[1][1] ? `${meetings} lịch hôm nay · hết giờ làm việc` : `${meetings} lịch hôm nay · còn ${dur(freeMin)} trống để tập trung`;
  return html`<section class="card desk">
    <h3 class="card-title">🗂️ Bàn làm việc <small class="desk-sub">${sub}</small></h3>
    ${s ? html`<p class="desk-since">Từ lần xem trước: <a href="#/van-ban"><b>${s.vb.length}</b> văn bản mới</a> · <b>${s.xong.length}</b> việc xong${s.moi.length ? html` · <b>${s.moi.length}</b> việc mới` : ''} · <a href="#/cho"><b>${cho}</b> đang chờ</a></p>` : ''}
    <div class="desk-line" aria-label="Dải thời gian hôm nay">
      ${allFree.map(([a, b]) => html`<i class="dl-free" style="left:${pct(a)}%;width:${pct(b) - pct(a)}%" title="Trống ${hm(a)}–${hm(b)}"></i>`)}
      ${busy.map(([a, b]) => html`<i class="dl-busy" style="left:${pct(a)}%;width:${Math.max(pct(b) - pct(a), 0.8)}%" title="Bận ${hm(a)}–${hm(b)}"></i>`)}
      ${nowMin > VIEW[0] && nowMin < VIEW[1] ? html`<i class="dl-now" style="left:${pct(nowMin)}%"></i>` : ''}
      ${ticks.map((m) => html`<span class="dl-tick" style="left:${pct(m)}%">${hm(m).replace(':00', 'h')}</span>`)}
    </div>
    ${trung.map(([a, b]) => html`<p class="desk-warn">⚠️ Trùng giờ ${hm(Math.max(minOf(a.bat_dau), minOf(b.bat_dau)))}: ${short(a.ten)} ↔ ${short(b.ten)}</p>`)}
    ${timed.length && !agenda ? html`<div class="desk-ev">${timed.slice(0, 6).map((e) => html`<span class="desk-chip ${minOf(e.ket_thuc) !== null && dayOf(e.ket_thuc) === t && minOf(e.ket_thuc) < nowMin ? 'past' : ''}"><b>${hm(minOf(e.bat_dau))}</b> ${short(e.ten)}</span>`)}</div>` : ''}
    <div class="desk-cols">
      <div>
        <h4 class="desk-h">Việc nên làm <a class="desk-ln" href="#/lich-ngay">Lịch ngày ›</a></h4>
        ${rows.length ? html`<ul class="desk-plan">${rows.map(({ v, phut, luc }) => html`<li data-open="viec/${v.id}">
            <button class="check" data-toggle-task="${v.id}" aria-label="Đánh dấu xong"></button>
            <span class="dp-t">${priIds.has(v.id) ? html`<b class="dp-pri" title="Ưu tiên chọn từ tối qua">★</b> ` : ''}${v.nguon === 'Doffice' || v.doffice_id ? html`<i class="dp-src" title="Việc từ D-Office">D-Office</i> ` : ''}${v.ten}</span><small>${luc !== null ? hm(luc) + ' · ' : ''}~${phut} phút</small><button type="button" class="dp-tg" data-tg-mo="${v.id}" aria-label="Tập trung vào ${v.ten}">▶</button></li>`)}</ul>`
          : html`<p class="hint">Không còn việc nào cần xếp hôm nay 👏</p>`}
        ${pri.length ? (priDone.length ? html`<p class="desk-pri-done">★ Ưu tiên đã xong ${priDone.length}/${pri.length}${priDone.length === pri.length ? ' 🎉' : ''}</p>` : '')
          : html`<p class="hint desk-pri-hint">★ Tối nay Khép lại ngày, chọn 3 ưu tiên cho mai — sáng ra được xếp lên đầu.</p>`}
      </div>
    </div>
    ${agenda ? html`<div class="desk-agenda"><h4 class="desk-h">Lịch & việc hôm nay <small>${agendaN || ''}</small></h4>
      ${agendaN ? html`<ul class="list">${agenda}</ul>` : html`<p class="hint">Không có lịch hay việc nào hạn hôm nay.</p>`}</div>` : ''}
  </section>`;
}
