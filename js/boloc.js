// Bộ lọc ghi chú lưu sẵn: kết hợp chữ, nhãn, dự án, thời gian… Lưu ở bảng bo_loc nên máy nào cũng có.
import * as store from './store.js';
import { html, raw, fold } from './util.js';
import { openSheet, toast, errorToast } from './ui.js';

const NGAY = 864e5;
export const SUA = [['', 'Bất kỳ lúc nào'], ['1', 'Trong 24 giờ qua'], ['7', 'Trong 7 ngày qua'], ['30', 'Trong 30 ngày qua'], ['90', 'Trong 90 ngày qua'], ['-90', 'Đã hơn 90 ngày chưa sửa'], ['-365', 'Đã hơn 1 năm chưa sửa']];
const trongHan = (iso, d) => { if (!d) return true; const tuoi = Date.now() - Date.parse(iso || 0); return +d > 0 ? tuoi <= +d * NGAY : tuoi > -d * NGAY; };

export function docDK(r) { try { const d = JSON.parse(r?.dieu_kien || '{}'); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } }
/** Ghi chú n có hợp điều kiện d không. noi(n): nơi xếp PARA. Nhiều nhãn: phải có đủ. */
export function khop(n, d, noi = () => '') {
  const nh = (n.nhan || []).map(fold);
  if (d.nhan?.length && !d.nhan.every((x) => nh.includes(fold(x)))) return false;
  if (d.du_an_id && n.du_an_id !== d.du_an_id) return false;
  if (d.linh_vuc_id && n.linh_vuc_id !== d.linh_vuc_id) return false;
  if (d.loai && (n.loai || 'Ghi chú') !== d.loai) return false;
  if (d.noi && noi(n) !== d.noi) return false;
  if (d.ghim && !n.ghim) return false;
  if (d.anh && !(n.anh || []).length) return false;
  if (!trongHan(n.updated_at, d.sua) || !trongHan(n.created_at, d.tao)) return false;
  if (d.chu) { const t = fold([n.tieu_de, n.noi_dung, n.tom_tat, (n.nhan || []).join(' '), n.url].join(' ')); if (!fold(d.chu).split(' ').every((x) => t.includes(x))) return false; }
  return true;
}
export const dsBoLoc = () => store.all('bo_loc').sort((a, b) => (a.thu_tu || 99) - (b.thu_tu || 99) || (a.created_at < b.created_at ? -1 : 1));
/** Mô tả ngắn điều kiện. */
export function moTa(d, tenNoi = (x) => x) {
  const ten = (t, id) => store.get(t, id)?.ten || '(đã lưu trữ)', luc = (k, chu) => (d[k] ? chu + ' ' + (SUA.find((x) => x[0] === String(d[k]))?.[1] || '').toLowerCase() : '');
  return [d.chu && `có chữ “${d.chu}”`, ...(d.nhan || []).map((x) => 'nhãn ' + x), d.du_an_id && 'dự án ' + ten('du_an', d.du_an_id), d.linh_vuc_id && 'lĩnh vực ' + ten('linh_vuc', d.linh_vuc_id), d.noi && 'ở ' + tenNoi(d.noi), d.loai && 'loại ' + d.loai, luc('sua', 'sửa'), luc('tao', 'tạo'), d.ghim && 'đã ghim', d.anh && 'có ảnh'].filter(Boolean).join(' · ');
}

/** Tạo / sửa bộ lọc. o: { dau: điều kiện điền sẵn, para: [{key,name}], noi, chuDe: [tên], loai: [tên], notes: () => ghi chú để đếm, xong(id), xoa() } */
export function moBoLoc(id, o) {
  const r = id ? store.get('bo_loc', id) : null, d = { ...(r ? docDK(r) : o.dau || {}) }; d.nhan = [...(d.nhan || [])];
  const chon = (ds, cu) => ds.map(([v, t]) => html`<option value="${v}" ${String(cu ?? '') === String(v) ? raw('selected') : ''}>${t}</option>`);
  const da = store.all('du_an').filter((x) => x.trang_thai !== 'Xong' || x.id === d.du_an_id), nhan = [...new Set([...d.nhan, ...o.chuDe])];
  const box = document.createElement('form'); box.className = 'bo-loc form';
  box.innerHTML = html`<label class="field"><span>Tên bộ lọc</span><input name="ten" value="${r?.ten || ''}" placeholder="vd: Luật lao động mới sửa" required maxlength="60" autocomplete="off"></label>
    <label class="field"><span>Có chữ</span><input name="chu" value="${d.chu || ''}" autocomplete="off"></label>
    ${nhan.length ? html`<fieldset class="field"><legend>Chủ đề (phải có đủ các nhãn đã chọn)</legend><div class="chips-pick">${nhan.map((x) => html`<label class="chip-pick"><input type="checkbox" name="nhan" value="${x}" ${d.nhan.includes(x) ? raw('checked') : ''}><span>${x}</span></label>`)}</div></fieldset>` : ''}
    <div class="bl-luoi">
      <label class="field"><span>Dự án</span><select name="du_an_id">${chon([['', 'Bất kỳ'], ...da.map((x) => [x.id, x.ten])], d.du_an_id)}</select></label>
      <label class="field"><span>Lĩnh vực</span><select name="linh_vuc_id">${chon([['', 'Bất kỳ'], ...store.all('linh_vuc').map((x) => [x.id, x.ten])], d.linh_vuc_id)}</select></label>
      <label class="field"><span>Lần sửa cuối</span><select name="sua">${chon(SUA, d.sua)}</select></label>
      <label class="field"><span>Ngày tạo</span><select name="tao">${chon(SUA.filter((x) => !(+x[0] < 0)), d.tao)}</select></label>
      <label class="field"><span>Nơi xếp</span><select name="noi">${chon([['', 'Bất kỳ'], ...o.para.map((p) => [p.key, p.name])], d.noi)}</select></label>
      <label class="field"><span>Loại</span><select name="loai">${chon([['', 'Bất kỳ'], ...o.loai.map((x) => [x, x])], d.loai)}</select></label>
    </div>
    <div class="chips-pick"><label class="chip-pick"><input type="checkbox" name="ghim" ${d.ghim ? raw('checked') : ''}><span>Đã ghim</span></label><label class="chip-pick"><input type="checkbox" name="anh" ${d.anh ? raw('checked') : ''}><span>Có ảnh</span></label></div>
    <p class="hint" data-bl-dem role="status"></p>
    <div class="form-actions">${r ? html`<button type="button" class="btn btn-ghost" data-bl-xoa>Xóa bộ lọc</button>` : ''}<span class="spacer"></span><button class="btn btn-primary">Lưu</button></div>`.__raw;
  const doc = () => {
    const f = new FormData(box), out = {};
    ['chu', 'du_an_id', 'linh_vuc_id', 'sua', 'tao', 'noi', 'loai'].forEach((k) => { const v = String(f.get(k) || '').trim(); if (v) out[k] = v; });
    const n = f.getAll('nhan'); if (n.length) out.nhan = n;
    if (f.get('ghim')) out.ghim = true; if (f.get('anh')) out.anh = true;
    return out;
  };
  const dem = () => { const c = doc(); box.querySelector('[data-bl-dem]').textContent = Object.keys(c).length ? `${o.notes().filter((n) => khop(n, c, o.noi)).length} ghi chú khớp.` : 'Chọn ít nhất một điều kiện.'; };
  const sheet = openSheet(box, { title: r ? 'Sửa bộ lọc' : 'Bộ lọc mới' });
  box.addEventListener('input', dem); box.addEventListener('change', dem); dem();
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = doc(), ten = box.elements.ten.value.trim();
    if (!ten) { box.elements.ten.focus(); return; }
    if (!Object.keys(c).length) { toast('Chọn ít nhất một điều kiện cho bộ lọc.', { kind: 'error' }); return; }
    sheet.close();
    try {
      const data = { ten, dieu_kien: JSON.stringify(c) };
      if (r) { const p = store.update('bo_loc', r.id, data); o.xong(r.id); await p; } else { const m = await store.createRec('bo_loc', data); o.xong(m.id); }
      toast('Đã lưu bộ lọc', { kind: 'ok' });
    } catch (err) { errorToast(err); }
  });
  box.querySelector('[data-bl-xoa]')?.addEventListener('click', () => {
    sheet.close(); o.xoa(); store.archive('bo_loc', r.id).catch(errorToast);
    toast('Đã xóa bộ lọc. Ghi chú vẫn còn nguyên.', { actionLabel: 'Hoàn tác', onAction: () => store.restore('bo_loc', r.id).catch(errorToast) });
  });
}
