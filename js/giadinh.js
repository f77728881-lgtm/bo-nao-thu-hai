// Gia đình: xếp người thân theo bên (Nhà mình, Nội, Ngoại, Bên vợ/chồng) và theo đời (cụ → cháu), so với anh.
// Ai đã ghi "Thuộc bên" / "Thế hệ" thì theo đó; chưa ghi thì suy ra từ các mối nối (quan_he: "A là bố của B")
// đi từ hồ sơ Bản thân. Hàm thuần, không đụng kho dữ liệu, để chạy thử được và sau này vẽ sơ đồ nhánh/chi/cành.
import { fold } from './util.js';

export const BEN = ['Nhà mình', 'Nội', 'Ngoại', 'Bên vợ', 'Bên chồng'];
export const DOI = ['Đời cụ', 'Đời ông bà', 'Đời bố mẹ', 'Đời anh chị em', 'Đời con', 'Đời cháu', 'Đời chắt'];
const DOI_SO = { 'Đời cụ': 3, 'Đời ông bà': 2, 'Đời bố mẹ': 1, 'Đời anh chị em': 0, 'Đời con': -1, 'Đời cháu': -2, 'Đời chắt': -3 };
export const doiTen = (g) => DOI.find((d) => DOI_SO[d] === g) || (g > 3 ? 'Đời cụ' : 'Đời chắt');

/** "A là <la> của B" → A hơn B bao nhiêu đời (null = không rõ, vd "cháu" trơn). Đọc chữ đã bỏ dấu. */
export function doLech(la) {
  const f = ' ' + fold(la).trim() + ' ';
  if (/ (cu|cu ong|cu ba|ky|ong co|ba co) /.test(f)) return 3;
  if (/ (ong|ba)( noi| ngoai| tro| chu| bac)? /.test(f)) return 2;
  if (/ (bo|me|cha|ba me|bo me|bac|chu|co|di|cau|mo|thim|duong|dong|bo vo|me vo|bo chong|me chong|bo de|me de|cha de|me ke|bo duong|me nuoi|cha nuoi) /.test(f)) return 1;
  if (/ (chat) /.test(f)) return -3;
  if (/ (chau noi|chau ngoai|chau dich ton) /.test(f)) return -2;
  if (/ (con|con trai|con gai|con dau|con re|con nuoi) /.test(f)) return -1;
  if (/ (anh|chi|em|vo|chong|anh trai|chi gai|em trai|em gai|anh re|chi dau|em re|em dau|anh ho|chi ho|em ho|anh ruot|em ruot|chi ruot|ban doi) /.test(f)) return 0;
  return null;
}
/** Bên của người nối trực tiếp với anh: "X là <la> của anh". */
export function benTu(la) {
  const f = ' ' + fold(la).trim() + ' ';
  if (/ vo | bo vo | me vo /.test(f)) return 'Bên vợ';
  if (/ chong | bo chong | me chong /.test(f)) return 'Bên chồng';
  if (/ noi | (bo|cha|chu|bac|thim|co) /.test(f)) return 'Nội';
  if (/ ngoai | (me|cau|mo|di) /.test(f)) return 'Ngoại';
  if (/ (con|anh|chi|em|chau|chat) /.test(f)) return 'Nhà mình';
  return '';
}

/**
 * Xếp người thân. people: hồ sơ nguoi; rels: quan_he; toiId: id hồ sơ Bản thân.
 * Trả Map id → { ben, doi (số đời so với anh), tu: 'ghi' | 'suy' | '' , xung (cách anh gọi nếu nối thẳng) }.
 */
export function xepGiaDinh(people, rels, toiId) {
  const out = new Map(), byId = new Map(people.map((p) => [p.id, p]));
  const ke = new Map(); // id → [{ id khác, lech (đời của khác − đời của id), la, chieu }]
  const add = (a, b, d, la, aLaCuaB) => { if (!ke.has(a)) ke.set(a, []); ke.get(a).push({ id: b, lech: d, la, aLaCuaB }); };
  rels.filter((r) => !r.archived).forEach((r) => {
    const d = doLech(r.la);
    // r: nguoi_id là <la> của voi_id → đời(nguoi) = đời(voi) + d
    add(r.voi_id, r.nguoi_id, d, r.la, false); // nhìn từ voi_id: người kia lệch +d
    add(r.nguoi_id, r.voi_id, d === null ? null : -d, r.la, true);
  });
  // Duyệt rộng từ anh: đời và bên lan theo mối nối
  const seen = new Map();
  if (toiId) {
    seen.set(toiId, { doi: 0, ben: '' });
    const q = [toiId];
    while (q.length) {
      const id = q.shift(), cur = seen.get(id);
      for (const e of ke.get(id) || []) {
        if (seen.has(e.id) || e.lech === null || cur.doi === null) continue;
        // Nối thẳng với anh: bên theo chữ quan hệ ("X là bố của anh" → Nội); xa hơn: theo bên của người nối
        let ben = cur.ben, xung = '';
        if (id === toiId) {
          if (!e.aLaCuaB) { ben = benTu(e.la); xung = e.la; }
          else if (e.lech === 1) { // "anh là con của X": X là bố/mẹ → bên theo giới tính của X
            const g = (byId.get(e.id) || {}).gioi_tinh;
            ben = g === 'Nam' ? 'Nội' : g === 'Nữ' ? 'Ngoại' : '';
            xung = g === 'Nam' ? 'bố' : g === 'Nữ' ? 'mẹ' : '';
          } else ben = e.lech <= 0 ? 'Nhà mình' : '';
        }
        seen.set(e.id, { doi: cur.doi + e.lech, ben, xung });
        q.push(e.id);
      }
    }
  }
  people.forEach((p) => {
    if (p.id === toiId) return;
    const s = seen.get(p.id);
    const ghiDoi = p.doi && DOI_SO[p.doi] !== undefined ? DOI_SO[p.doi] : null;
    const doi = ghiDoi !== null ? ghiDoi : s ? s.doi : null;
    const ben = p.ben || (s && s.ben) || '';
    const la = p.quan_he === 'Gia đình' || p.quan_he === 'Họ hàng' || !!p.ben || !!p.doi || !!s;
    if (!la) return;
    out.set(p.id, { ben, doi, tu: p.ben || p.doi ? 'ghi' : s ? 'suy' : '', xung: p.xung_ho || (s && s.xung) || '' });
  });
  return out;
}

/** Thông tin còn thiếu của một người thân (để thu thập dần). */
export function conThieu(p) {
  const t = [];
  if (!p.nam_sinh && !p.ngay_sinh) t.push('năm sinh');
  if (!p.noi_o) t.push('nơi ở');
  if (!p.dien_thoai && !p.da_mat) t.push('số điện thoại');
  if (p.da_mat && !p.ngay_gio) t.push('ngày giỗ');
  if (!p.chi) t.push('chi/nhánh');
  return t;
}

/** Kỉ niệm cùng ngày tháng ở các năm trước (ngày này năm xưa). day: YYYY-MM-DD. */
export function namXua(notes, day) {
  const md = day.slice(5), y = +day.slice(0, 4);
  return notes.filter((g) => !g.archived && g.loai === 'Kỉ niệm' && g.ngay && g.ngay.slice(5, 10) === md && +g.ngay.slice(0, 4) < y)
    .map((g) => ({ g, nam: y - +g.ngay.slice(0, 4) })).sort((a, b) => b.nam - a.nam);
}
