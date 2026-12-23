// Liên kết [[tên ghi chú]] hai chiều và gợi ý ghi chú liên quan. Không đụng tới màn hình hay kho: nhận danh sách ghi chú, trả kết quả.

/** Tên đưa về dạng so khớp (trùng LienKet.khoa ở máy chủ). */
export const khoa = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[[\]|#\s]+/g, ' ').trim();
/** Tên dùng được trong [[ ]]. */
export const tenSach = (s) => String(s || '').replace(/[[\]|#\s]+/g, ' ').trim();
/** Tên hiển thị của ghi chú (trùng LienKet.ten ở máy chủ). */
export function tenGhiChu(n) {
  let t = String(n.tieu_de || '').trim();
  if (!t) String(n.noi_dung || '').split('\n').some((l) => { t = l.replace(/^\s*[-*•]\s*(\[[ xX]\]\s?)?|^\s*(#{1,2}|>)\s*/, '').replace(/\*\*|\+\+|~~|==|\[\[|\]\]/g, '').trim(); return !!t; });
  return t.slice(0, 80).trim();
}
const LK = /\[\[([^[\]\n]{1,200})\]\]/g;
/** Chữ thường thay cho [[tên|chữ hiện]] (dùng khi xem trước). */
export const boNgoac = (s) => String(s || '').replace(LK, (m, x) => x.split('|').pop().trim() || m);
/** Các tên được nhắc trong một đoạn chữ. */
export const tenTrong = (text) => (String(text || '').includes('[[') ? [...String(text).matchAll(LK)].map((m) => m[1].split('|')[0].trim()).filter(Boolean) : []);

/** Chỉ mục: tên → ghi chú, và ghi chú → những nơi nhắc tới nó. Trùng tên thì lấy ghi chú tạo trước. */
export function lapChiMuc(notes) {
  const theoTen = new Map(), theoCu = new Map(), nguoc = new Map();
  const xep = [...notes].sort((a, b) => (!!a.ban_trung_cua - !!b.ban_trung_cua) || (a.created_at < b.created_at ? -1 : 1));
  xep.forEach((n) => {
    const k = khoa(tenGhiChu(n)); if (k && !theoTen.has(k)) theoTen.set(k, n);
    String(n.ten_cu || '').split('\n').forEach((t) => { const c = khoa(t); if (c && !theoCu.has(c)) theoCu.set(c, n); });
  });
  const tim = (ten) => { const k = khoa(ten), g = khoa(String(ten).split('#')[0]); return theoTen.get(k) || theoTen.get(g) || theoCu.get(k) || theoCu.get(g) || null; };
  notes.forEach((n) => {
    if (!String(n.noi_dung || '').includes('[[')) return;
    const da = new Set();
    String(n.noi_dung).split('\n').forEach((dong) => tenTrong(dong).forEach((t) => {
      const d = tim(t); if (!d || d.id === n.id || da.has(d.id)) return;
      da.add(d.id); if (!nguoc.has(d.id)) nguoc.set(d.id, []);
      nguoc.get(d.id).push({ n, doan: boNgoac(dong).replace(/^\s*[-*•]\s*(\[[ xX]\]\s?)?|^\s*(#{1,2}|>)\s*/, '').replace(/\*\*|\+\+|~~|==/g, '').trim() });
    }));
  });
  return { tim, nguoc: (id) => nguoc.get(id) || [], toi: (n) => { const m = new Map(); tenTrong(n.noi_dung).forEach((t) => { const d = tim(t); if (d && d.id !== n.id) m.set(d.id, d); }); return [...m.values()]; } };
}

// ---------------- Ghi chú liên quan: so các cụm hai tiếng (vd "định biên", "đào tạo") và số hiệu, cụm hiếm nặng hơn ----------------
const BO = new Set('và của các cho với được là có trong khi này đó những một không thì mà để từ đến về theo tại do bị ra vào lên xuống cũng đã đang sẽ rất nhiều hay hoặc nếu như trên dưới sau trước còn chỉ nên cần phải việc làm người ngày tháng năm số anh em chị mình tôi bạn gì nào ở bằng đi lại nữa thêm khác mỗi cả hết hơn nhất the and for with that this from you are not'.split(' '));
const vec = new WeakMap(); // bản ghi → Map cụm → trọng số (sửa ghi chú tạo bản ghi mới nên tự tính lại)
function vecto(n) {
  let v = vec.get(n); if (v) return v;
  v = new Map();
  const them = (text, w) => {
    const dem = new Map(), cong = (k) => dem.set(k, (dem.get(k) || 0) + 1);
    String(text || '').normalize('NFC').toLowerCase().replace(/https?:\/\/\S+/g, ' ').split(/[^\p{L}\p{N}\s]+/u).forEach((cau) => {
      const t = cau.split(/\s+/).filter(Boolean);
      t.forEach((x, i) => {
        if (/\d{3}/.test(x) || (x.length >= 6 && /^[a-z]+$/.test(x))) cong(x);
        const y = t[i + 1]; if (y && !BO.has(x) && !BO.has(y) && !/^\d+$/.test(x + y) && x.length > 1 && y.length > 1) cong(x + ' ' + y);
      });
    });
    dem.forEach((c, k) => v.set(k, (v.get(k) || 0) + w * (1 + Math.log(c))));
  };
  them(n.tieu_de, 3); them(n.tom_tat, 1.5); them(boNgoac(n.noi_dung), 1);
  vec.set(n, v); return v;
}
let doDai = null; // { khoa, df, dai }
function thongKe(notes, ban) {
  if (doDai && doDai.khoa === ban && doDai.n === notes.length) return doDai;
  const df = new Map(), dai = new Map();
  notes.forEach((n) => vecto(n).forEach((_, k) => df.set(k, (df.get(k) || 0) + 1)));
  const idf = (k) => Math.log(1 + notes.length / (df.get(k) || 1));
  notes.forEach((n) => { let s = 0; vecto(n).forEach((w, k) => { const x = w * idf(k); s += x * x; }); dai.set(n.id, Math.sqrt(s) || 1); });
  return (doDai = { khoa: ban, n: notes.length, idf, dai, df });
}
/** Các ghi chú gần với n nhất: [{ n, diem, cum: [cụm chung] }]. bo: mã các ghi chú không gợi ý; ban: số đổi mỗi khi kho đổi. */
export function ganNhat(notes, n, { bo = new Set(), ban = 0, toiDa = 4, nguong = 0.1 } = {}) {
  const T = thongKe(notes, ban), v = vecto(n), nh = new Set((n.nhan || []).filter((x) => !/^#\d_/.test(x)));
  let dn = 0; v.forEach((w, k) => { dn += (w * T.idf(k)) ** 2; }); dn = Math.sqrt(dn) || 1;
  const chung = [...v].filter(([k]) => T.df.get(k) > 1 || !T.dai.has(n.id));
  return notes.filter((m) => m.id !== n.id && !bo.has(m.id)).map((m) => {
    const u = vecto(m), cum = []; let s = 0;
    chung.forEach(([k, w]) => { const x = u.get(k); if (!x) return; const d = w * x * T.idf(k) ** 2; s += d; cum.push([k, d]); });
    let diem = s / (dn * T.dai.get(m.id));
    if (cum.length < 2) diem = 0;
    if (diem && (m.nhan || []).some((x) => nh.has(x))) diem += 0.03;
    return { n: m, diem, cum: cum.sort((a, b) => b[1] - a[1]).map((x) => x[0]) };
  }).filter((x) => x.diem >= nguong).sort((a, b) => b.diem - a.diem).slice(0, toiDa).map((x) => ({ ...x, cum: haiCum(x.cum) }));
}
/** Hai cụm nặng nhất, không lặp tiếng ("đào tạo" rồi thì bỏ "tạo nội"). */
function haiCum(ds) {
  const dung = ds[0].split(' '), hai = ds.find((x) => !x.split(' ').some((t) => dung.includes(t)));
  return hai ? [ds[0], hai] : [ds[0]];
}
