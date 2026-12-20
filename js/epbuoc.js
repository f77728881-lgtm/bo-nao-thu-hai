// Ép làm thói quen (bật "Ép làm" trong thói quen, vd Học tiếng Trung, Tập thể dục):
// quá giờ hẹn mà chưa điểm danh thì mỗi lần mở app là một màn chắn toàn trang. Chỉ qua được bằng cách:
//   ▶ làm ngay bản 2 phút (đồng hồ đếm lùi), ✓ báo đã làm, ⏰ hoãn 15 phút (tối đa 2 lần/ngày),
//   hoặc bỏ hôm nay — phải gõ lý do (hôm qua đã bỏ thì lý do phải dài hơn: quy tắc "không bỏ hai ngày liền").
import * as store from './store.js';
import { html, today, addDays, vnNow } from './util.js';
import { dueOn, checkins, streak, toggleHabit } from './training.js';

const pad = (n) => (n < 10 ? '0' : '') + n;
const gio = (s) => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? pad(+m[1]) + ':' + m[2] : ''; };
const K = (kind, id, day) => `bnth.ep.${kind}.${id}.${day}`;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
// Dọn khóa cũ (quá 14 ngày)
(() => { try { const old = addDays(today(), -14); Object.keys(localStorage).filter((k) => k.startsWith('bnth.ep.') && k.slice(-10) < old).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* bỏ qua */ } })();

export const daBo = (id, day = today()) => get(K('bo', id, day));
const hoan = (id, day) => get(K('hoan', id, day)) || { n: 0, den: 0 };

/** Thói quen "Ép làm" đang đến hạn mà chưa làm, chưa bỏ, chưa hoãn — theo thứ tự giờ hẹn. */
export function canEp(now = vnNow(), t = today()) {
  const hm = pad(now.h) + ':' + pad(now.mi);
  return store.all('thoi_quen').filter((h) => {
    const g = gio(h.gio_nhac);
    if (!h.ep_buoc || h.trang_thai !== 'Đang theo' || !g || hm < g || !dueOn(h, t)) return false;
    if (checkins(h.id).has(t) || daBo(h.id, t)) return false;
    return hoan(h.id, t).den <= Date.now();
  }).sort((a, b) => (gio(a.gio_nhac) < gio(b.gio_nhac) ? -1 : 1));
}
/** Hôm qua có lịch mà không làm (và không phải ngày đầu). */
export function boHomQua(h, t = today()) {
  const y = addDays(t, -1);
  return dueOn(h, y) && (!h.bat_dau || h.bat_dau <= y) && !checkins(h.id).has(y);
}

let timer = null;
function close() { clearInterval(timer); timer = null; document.querySelector('.ep-wrap')?.remove(); document.body.classList.remove('ep-on'); }

export function epCheck() {
  if (document.querySelector('.ep-wrap') || document.querySelector('.lock-screen')) return;
  const h = canEp()[0];
  if (h) show(h);
}

function show(h) {
  const t = today(), now = vnNow();
  const tre = now.h * 60 + now.mi - (+gio(h.gio_nhac).slice(0, 2) * 60 + +gio(h.gio_nhac).slice(3));
  const lan2 = boHomQua(h, t), s = streak(h), hn = hoan(h.id, t);
  const can = lan2 ? 40 : 15; // số ký tự tối thiểu của lý do bỏ
  const el = document.createElement('div');
  el.className = 'ep-wrap';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Đến giờ ' + h.ten);
  el.innerHTML = html`<div class="ep">
    <div class="ep-ic">${h.bieu_tuong || '🔥'}</div>
    <h2>Đến giờ ${h.ten}</h2>
    <p class="ep-sub">Hẹn ${gio(h.gio_nhac)} · đã trễ ${tre >= 60 ? Math.floor(tre / 60) + ' giờ ' : ''}${tre % 60} phút</p>
    ${lan2 ? html`<p class="ep-warn">⚠️ Hôm qua đã bỏ. Quy tắc: <b>không bỏ hai ngày liền</b> — hôm nay làm bản 2 phút cũng được.</p>`
      : s ? html`<p class="ep-streak">🔥 Chuỗi ${s} ngày — đừng để đứt.</p>` : html`<p class="ep-streak">Bắt đầu chuỗi mới từ hôm nay.</p>`}
    ${h.ban_sac ? html`<p class="ep-id">“Tôi là ${String(h.ban_sac).replace(/^tôi là\s*/i, '')}.”</p>` : ''}
    <div class="ep-timer" hidden><b data-ep-left>2:00</b><small>Làm ngay: ${h.ban_2_phut || 'bắt tay vào 2 phút'}</small></div>
    <div class="ep-acts">
      <button class="btn btn-primary ep-big" data-ep="2p">▶ Làm bản 2 phút ngay${h.ban_2_phut ? html`<small>${h.ban_2_phut}</small>` : ''}</button>
      <button class="btn" data-ep="xong">✓ Tôi đã làm xong</button>
      ${hn.n < 2 ? html`<button class="btn btn-ghost" data-ep="hoan">⏰ 15 phút nữa <small>(còn ${2 - hn.n} lần)</small></button>` : ''}
      <button class="link ep-skip" data-ep="bo">Bỏ hôm nay…</button>
    </div>
    <div class="ep-bo" hidden>
      <label for="ep-ly-do">Vì sao bỏ? (ít nhất ${can} ký tự${lan2 ? ' — hôm qua đã bỏ rồi' : ''})</label>
      <textarea id="ep-ly-do" rows="3" placeholder="Lý do thật, không phải cái cớ…"></textarea>
      <button class="btn btn-ghost" data-ep="bo-ok" disabled>Bỏ hôm nay</button>
    </div>
  </div>`.__raw;
  document.body.appendChild(el);
  document.body.classList.add('ep-on');
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } });
  const ta = el.querySelector('#ep-ly-do'), ok = el.querySelector('[data-ep="bo-ok"]');
  ta.addEventListener('input', () => { ok.disabled = ta.value.trim().length < can; });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ep]'); if (!b) return;
    const k = b.dataset.ep;
    if (k === 'xong') { toggleHabit(h.id, t, 'Đủ'); close(); setTimeout(epCheck, 400); }
    else if (k === 'hoan') { set(K('hoan', h.id, t), { n: hn.n + 1, den: Date.now() + 15 * 60e3 }); close(); }
    else if (k === 'bo') { el.querySelector('.ep-bo').hidden = false; ta.focus(); }
    else if (k === 'bo-ok') { if (ta.value.trim().length < can) return; set(K('bo', h.id, t), { ly_do: ta.value.trim(), luc: new Date().toISOString() }); close(); setTimeout(epCheck, 400); }
    else if (k === '2p') {
      el.querySelector('.ep-acts').hidden = true; el.querySelector('.ep-timer').hidden = false;
      let left = 120; const out = el.querySelector('[data-ep-left]');
      timer = setInterval(() => {
        left--; out.textContent = `${Math.floor(left / 60)}:${pad(left % 60)}`;
        if (left <= 0) {
          clearInterval(timer); timer = null;
          el.querySelector('.ep-timer').innerHTML = html`<b>Xong 2 phút 👏</b><small>Đã bắt đầu thì làm tiếp thêm chút nữa nhé.</small>
            <div class="ep-acts"><button class="btn btn-primary" data-ep="2p-xong">Ghi bản 2 phút</button><button class="btn" data-ep="xong">Tôi làm đủ rồi</button></div>`.__raw;
        }
      }, 1000);
    } else if (k === '2p-xong') { toggleHabit(h.id, t, '2 phút'); close(); setTimeout(epCheck, 400); }
  });
}
