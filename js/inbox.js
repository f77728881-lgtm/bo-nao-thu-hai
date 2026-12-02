// "Cần xếp" (đầu màn Hôm nay): ghi chú chưa có chỗ + việc chưa có hạn mà chưa gắn dự án/lĩnh vực.
// Xếp = trả lời một câu "dùng cho đâu?": 📁 Dự án · 🗂 Lĩnh vực · 📚 Tài nguyên (bắt buộc chủ đề) · Lưu trữ.
// Công việc / Cá nhân tự suy ra từ nhóm của lĩnh vực, không chọn riêng nữa.
import * as store from './store.js';
import { html, raw, fold } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';
import { isInboxNote } from './notes.js';

const MAIN = ['#0_Inbox', '#1_Work', '#2_Life', '#3_Archive'];
const extra = (n) => (n.nhan || []).filter((x) => !MAIN.some((k) => fold(k) === fold(x)));
const title = (n) => n.tieu_de || n.ten || String(n.noi_dung || '').split('\n')[0].slice(0, 90) || '(không tiêu đề)';
const redraw = () => setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 260); // vẽ lại khi bảng đã đóng

/** Việc chưa có chỗ: chưa xong, không hạn, không dự án, không lĩnh vực. Việc có hạn đã hiện ở lịch/Hôm nay. */
export const looseTasks = () => store.all('viec').filter((v) => v.trang_thai !== 'Xong' && !v.han && !v.du_an_id && !v.linh_vuc_id);

export function inboxCard() {
  const notes = store.all('ghi_chu').filter(isInboxNote).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const tasks = looseTasks().sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const total = notes.length + tasks.length;
  if (!total) return raw('');
  const noteRow = (n) => html`<li class="row ib" data-ib="${n.id}">
    <div class="row-main"><button class="ib-t" data-open="ghi_chu/${n.id}">🗒 ${title(n)}</button>
      ${n.noi_dung && n.tieu_de ? html`<div class="row-sub">${String(n.noi_dung).slice(0, 110)}</div>` : ''}
      <div class="ib-acts">
        <button class="chip" data-ib-act="noi|${n.id}">📁 Dự án / lĩnh vực</button>
        <button class="chip" data-ib-act="tn|${n.id}">📚 Tài nguyên</button>
        <button class="chip" data-ib-act="viec|${n.id}">✅ Thành việc</button>
        <button class="chip ib-arch" data-ib-act="arch|${n.id}">Lưu trữ</button>
      </div></div></li>`;
  const taskRow = (v) => html`<li class="row ib" data-ibv="${v.id}">
    <div class="row-main"><button class="ib-t" data-open="viec/${v.id}">◻️ ${v.ten}</button>
      <div class="ib-acts">
        <button class="chip" data-ib-act="noiv|${v.id}">📁 Dự án / lĩnh vực</button>
        <button class="chip" data-qa-task="${v.id}|0">Hôm nay</button><button class="chip" data-qa-task="${v.id}|1">Mai</button>
        <button class="chip" data-qa-task="${v.id}|done">✓ Xong</button>
        <button class="chip ib-arch" data-ib-act="archv|${v.id}">Bỏ</button>
      </div></div></li>`;
  const shown = [...notes.slice(0, 6).map(noteRow), ...tasks.slice(0, Math.max(0, 6 - Math.min(notes.length, 6))).map(taskRow)];
  return html`<section class="card inbox-now">
    <h3 class="card-title">📥 Cần xếp <span class="count">${total}</span></h3>
    <p class="hint">Mỗi mục trả lời một câu: dùng cho đâu? Xếp xong là biến mất. Điện thoại: vuốt phải để chọn chỗ, vuốt trái để lưu trữ / thao tác nhanh.</p>
    <ul class="list">${shown}</ul>
    ${total > shown.length ? html`<p class="more-link">Còn ${total - shown.length} mục: <a href="#/ghi-chu" data-open-inbox>ghi chú</a>${tasks.length ? html` · <a href="#/viec" data-rm-goto="loose">việc chưa xếp</a>` : ''}</p>` : ''}
  </section>`;
}

/** Bảng chọn dự án đang chạy / lĩnh vực. extra: [[nhãn, giá trị]] thêm vào cuối. */
function chonCho(tieuDe, onPick, more = []) {
  const da = store.all('du_an').filter((d) => d.trang_thai === 'Đang làm' || d.trang_thai === 'Tạm dừng');
  const lv = store.all('linh_vuc').sort((a, b) => (a.thu_tu || 99) - (b.thu_tu || 99));
  const box = document.createElement('div');
  box.innerHTML = html`<p class="hint">“${tieuDe}”</p>
    ${da.length ? html`<h4 class="ios-g">Dự án đang chạy</h4><ul class="ios-list">${da.map((d) => html`<li><button class="ios-row" data-noi="du_an|${d.id}"><span class="ios-t">📁 ${d.ten}<small>${d.han ? 'hạn ' + d.han : ''}</small></span></button></li>`)}</ul>` : ''}
    ${['Công việc', 'Cá nhân'].map((g) => { const L = lv.filter((a) => (a.nhom === 'Cá nhân' ? 'Cá nhân' : 'Công việc') === g); return L.length ? html`<h4 class="ios-g">Lĩnh vực · ${g}</h4><ul class="ios-list">${L.map((a) => html`<li><button class="ios-row" data-noi="linh_vuc|${a.id}"><span class="ios-t">${a.bieu_tuong || '🗂'} ${a.ten}</span></button></li>`)}</ul>` : ''; })}
    ${more.length ? html`<ul class="ios-list" style="margin-top:12px">${more.map(([l, v]) => html`<li><button class="ios-row" data-noi="${v}"><span class="ios-t">${l}</span></button></li>`)}</ul>` : ''}`.__raw;
  const sh = openSheet(box, { title: 'Dùng cho đâu?' });
  box.querySelectorAll('[data-noi]').forEach((b) => (b.onclick = async () => { sh.close(); await onPick(b.dataset.noi); redraw(); }));
}

const placeData = (pick) => {
  const [t, rid] = pick.split('|');
  if (t === 'du_an') return { du_an_id: rid, linh_vuc_id: store.get('du_an', rid)?.linh_vuc_id || '' };
  return { du_an_id: '', linh_vuc_id: rid };
};
const placeName = (pick) => { const [t, rid] = pick.split('|'); return (t === 'du_an' ? '📁 ' : '') + (store.get(t, rid)?.ten || ''); };

/** Ghi chú → dự án / lĩnh vực. */
function xepGhiChu(id) {
  const n = store.get('ghi_chu', id); if (!n) return;
  chonCho(title(n), async (pick) => {
    const before = { nhan: n.nhan || [], du_an_id: n.du_an_id || '', linh_vuc_id: n.linh_vuc_id || '' };
    try {
      await store.update('ghi_chu', id, { ...placeData(pick), nhan: ['#1_Work', ...extra(n)] });
      toast('Đã xếp vào ' + placeName(pick), { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
    } catch (e) { errorToast(e); }
  });
}

/** Ghi chú → Tài nguyên: bắt buộc một chủ đề (chọn chủ đề có sẵn hoặc gõ mới). */
function taiNguyen(id) {
  const n = store.get('ghi_chu', id); if (!n) return;
  const topics = [...new Set(store.all('ghi_chu').flatMap((x) => extra(x)).filter((x) => x !== '#Prompt'))].sort((a, b) => fold(a).localeCompare(fold(b)));
  const box = document.createElement('div');
  box.innerHTML = html`<p class="hint">Tài nguyên là tư liệu tham khảo, xếp theo <b>chủ đề</b> để sau này tìm lại.</p>
    ${topics.length ? html`<div class="tc-chips wrap">${topics.map((t) => html`<button class="chip" data-tp="${t}">🏷 ${t}</button>`)}</div>` : ''}
    <div class="kw-add" style="margin-top:12px"><input data-tp-new placeholder="Chủ đề mới, vd: Luật lao động"><button class="btn btn-primary" data-tp-ok>Lưu</button></div>`.__raw;
  const sh = openSheet(box, { title: '📚 Xếp vào Tài nguyên' });
  const save = async (tp) => {
    tp = String(tp || '').trim(); if (!tp) return toast('Chọn hoặc gõ một chủ đề');
    const before = { nhan: n.nhan || [] };
    try {
      await store.update('ghi_chu', id, { nhan: ['#1_Work', ...new Set([...extra(n), tp])], du_an_id: '', linh_vuc_id: '' });
      sh.close(); redraw();
      toast('Đã xếp vào Tài nguyên · ' + tp, { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
    } catch (e) { errorToast(e); }
  };
  box.querySelectorAll('[data-tp]').forEach((b) => (b.onclick = () => save(b.dataset.tp)));
  box.querySelector('[data-tp-ok]').onclick = () => save(box.querySelector('[data-tp-new]').value);
  box.querySelector('[data-tp-new]').onkeydown = (e) => { if (e.key === 'Enter') save(e.target.value); };
}

/** Ghi chú → việc: chọn chỗ cho việc; ghi chú đi theo cùng chỗ và giữ liên kết (không vào Lưu trữ). */
function thanhViec(id) {
  const n = store.get('ghi_chu', id); if (!n) return;
  chonCho(title(n), async (pick) => {
    try {
      const place = pick === 'none' ? {} : placeData(pick);
      const v = await store.create('viec', { ten: title(n).slice(0, 140), mo_ta: n.tieu_de ? String(n.noi_dung || '') : '', ...(place.du_an_id ? { du_an_id: place.du_an_id } : {}), ...(place.linh_vuc_id ? { linh_vuc_id: place.linh_vuc_id } : {}) });
      const lk = [...(n.lien_ket || []), v?.id].filter(Boolean);
      // Không chọn chỗ: ghi chú vào Lưu trữ (việc mới là thứ cần theo dõi); có chỗ: ghi chú ở cạnh việc.
      await store.update('ghi_chu', id, pick === 'none' ? { nhan: ['#3_Archive', ...extra(n)], lien_ket: lk } : { ...place, nhan: ['#1_Work', ...extra(n)], lien_ket: lk });
      toast(pick === 'none' ? 'Đã tạo việc, ghi chú vào Lưu trữ' : 'Đã tạo việc trong ' + placeName(pick), { kind: 'ok', actionLabel: v?.id ? 'Mở việc' : undefined, onAction: v?.id ? () => document.dispatchEvent(new CustomEvent('bnth-open', { detail: 'viec/' + v.id })) : undefined });
    } catch (e) { errorToast(e); }
  }, [['Chỉ tạo việc, không gắn chỗ (ghi chú vào Lưu trữ)', 'none']]);
}

/** Việc chưa có chỗ → dự án / lĩnh vực. */
function xepViec(id) {
  const v = store.get('viec', id); if (!v) return;
  chonCho(v.ten, async (pick) => {
    const before = { du_an_id: v.du_an_id || '', linh_vuc_id: v.linh_vuc_id || '' };
    try { await store.update('viec', id, placeData(pick)); toast('Đã xếp vào ' + placeName(pick), { actionLabel: 'Hoàn tác', onAction: () => store.update('viec', id, before) }); } catch (e) { errorToast(e); }
  });
}

async function luuTru(table, id) {
  const rec = store.get(table, id); if (!rec) return;
  try {
    if (table === 'ghi_chu') {
      const before = { nhan: rec.nhan || [] };
      await store.update('ghi_chu', id, { nhan: ['#3_Archive', ...extra(rec)] });
      toast('Đã chuyển vào Lưu trữ', { actionLabel: 'Hoàn tác', onAction: () => store.update('ghi_chu', id, before) });
    } else {
      await store.archive('viec', id);
      toast('Đã bỏ việc (lưu trữ)', { actionLabel: 'Hoàn tác', onAction: () => store.restore('viec', id) });
    }
  } catch (e) { errorToast(e); }
}

export function ibAction(act, id) {
  if (act === 'noi') return xepGhiChu(id);
  if (act === 'tn') return taiNguyen(id);
  if (act === 'viec') return thanhViec(id);
  if (act === 'noiv') return xepViec(id);
  if (act === 'archv') return luuTru('viec', id);
  if (act === 'arch' || act === '#3_Archive') return luuTru('ghi_chu', id);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ib-act]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const [act, id] = b.dataset.ibAct.split('|');
  ibAction(act, id);
}, true);
