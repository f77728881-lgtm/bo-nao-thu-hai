// Kéo thả việc giữa các ô ma trận Eisenhower ([data-drop-quad]) và các cột Kanban ([data-drop-status]).
// Chuột: nhấn giữ rồi kéo. Cảm ứng: chạm giữ khoảng 0,4 giây rồi kéo (để không lẫn với cuộn/vuốt).
import * as store from './store.js';
import { toast, errorToast } from './ui.js';

const ZONE = '[data-drop-quad], [data-drop-status]';
const QUAD = { q1: { gap: true, quan_trong: true }, q2: { gap: false, quan_trong: true }, q3: { gap: true, quan_trong: false }, q4: { gap: false, quan_trong: false } };
const QTEN = { q1: 'Làm ngay', q2: 'Lên lịch', q3: 'Giao / làm nhanh', q4: 'Để sau' };
let st = null;

const idOf = (row) => row.dataset.open?.split('/')[1] || row.querySelector('[data-toggle-task]')?.dataset.toggleTask;

function begin() {
  const r = st.row.getBoundingClientRect();
  const g = st.row.cloneNode(true);
  g.classList.add('drag-ghost');
  g.style.width = r.width + 'px';
  document.body.appendChild(g);
  st.ghost = g; st.dx = st.x - r.left; st.dy = st.y - r.top; st.on = true;
  st.row.classList.add('drag-src');
  window.__bnthDrag = true;
  document.body.classList.add('dragging');
  navigator.vibrate?.(10);
  move(st.x, st.y);
}

function move(x, y) {
  st.ghost.style.transform = `translate(${x - st.dx}px, ${y - st.dy}px)`;
  st.ghost.style.visibility = 'hidden';
  const z = document.elementFromPoint(x, y)?.closest(ZONE);
  st.ghost.style.visibility = '';
  if (z !== st.zone) { st.zone?.classList.remove('drop-on'); z?.classList.add('drop-on'); st.zone = z; }
}

async function end() {
  const { row, zone, from } = st;
  st.ghost?.remove(); row.classList.remove('drag-src'); zone?.classList.remove('drop-on');
  document.body.classList.remove('dragging');
  setTimeout(() => { window.__bnthDrag = false; }, 50);
  st = null;
  if (!zone || zone === from) return;
  const id = idOf(row); const v = store.get('viec', id); if (!v) return;
  let data, msg;
  if (zone.dataset.dropQuad) { data = QUAD[zone.dataset.dropQuad]; msg = 'Chuyển sang “' + QTEN[zone.dataset.dropQuad] + '”'; }
  else { data = { trang_thai: zone.dataset.dropStatus }; msg = 'Trạng thái: ' + zone.dataset.dropStatus; }
  const before = { gap: !!v.gap, quan_trong: !!v.quan_trong, trang_thai: v.trang_thai };
  try { await store.update('viec', id, data); toast(msg, { actionLabel: 'Hoàn tác', onAction: () => store.update('viec', id, before) }); } catch (e) { errorToast(e); }
}

document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const row = e.target.closest('.row.task');
  const from = row?.closest(ZONE);
  if (!row || !from || e.target.closest('button, a, input')) return;
  st = { row, from, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse', pid: e.pointerId };
  if (st.touch) st.timer = setTimeout(() => { if (st && !st.on && !st.cancel) begin(); }, 420);
});
document.addEventListener('pointermove', (e) => {
  if (!st || e.pointerId !== st.pid) return;
  const far = Math.hypot(e.clientX - st.x, e.clientY - st.y) > 8;
  if (!st.on) {
    if (st.touch) { if (far) { st.cancel = true; clearTimeout(st.timer); st = null; } return; } // cuộn/vuốt bình thường
    if (far) begin(); else return;
  }
  e.preventDefault();
  move(e.clientX, e.clientY);
}, { passive: false });
document.addEventListener('touchmove', (e) => { if (st?.on) e.preventDefault(); }, { passive: false });
const stop = (e) => {
  if (!st || e.pointerId !== st.pid) return;
  clearTimeout(st.timer);
  if (st.on) { e.preventDefault(); end(); } else st = null;
};
document.addEventListener('pointerup', stop);
document.addEventListener('pointercancel', (e) => { if (st && e.pointerId === st.pid) { if (st.on) { st.zone = null; end(); } else st = null; } });
// Sau khi thả: chặn cú bấm mở bản ghi.
document.addEventListener('click', (e) => { if (window.__bnthDrag) { e.stopPropagation(); e.preventDefault(); } }, true);
