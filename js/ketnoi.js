// Giữ mối quan hệ: vòng thân thiết + nhịp liên lạc + kịch bản hỏi thăm theo nhóm và theo dịp.
// Thuần logic (không đụng giao diện) để kiểm thử được. Dữ liệu vào là các bản ghi người, tương tác, ghi nhớ, check-in.
//
// Căn cứ:
// - Dunbar: mạng quan hệ xếp lớp ~5 / 15 / 50 / 150 người; tần suất liên lạc đi cùng độ thân.
// - Liu, Rim, Min & Min (JPSP 2022): người chủ động hỏi thăm luôn đánh giá thấp mức người nhận trân trọng,
//   nhất là khi bất ngờ → một tin nhắn ngắn cũng đáng gửi, không cần lý do lớn.
// - Levin, Walter & Murnighan (Organization Science 2011): nối lại quan hệ "ngủ quên" lâu năm vẫn rất có giá trị,
//   miễn là có câu mở tự nhiên và cập nhật lại cho nhau.
// - Hall (2018): bạn thân cần hàng trăm giờ bên nhau, thời gian gặp mặt trò chuyện có giá trị hơn gặp vì công việc.
import { addDays, diffDays, fold } from './util.js';
import { toLunar } from './lunar.js';

export const VONG = [
  { k: '1 · Ruột thịt', n: 1, ten: 'Ruột thịt', nhip: 7, kenh: 'Gọi điện, về thăm', mo_ta: '~5 người: bố mẹ, vợ con, anh chị em' },
  { k: '2 · Thân', n: 2, ten: 'Thân', nhip: 21, kenh: 'Gọi, cafe, ăn trưa', mo_ta: '~15 người: bạn thân, sếp trực tiếp, đồng nghiệp gần' },
  { k: '3 · Quan trọng', n: 3, ten: 'Quan trọng', nhip: 60, kenh: 'Nhắn hỏi thăm, cafe khi tiện', mo_ta: '~50 người: lãnh đạo, đầu mối đơn vị, bạn cũ' },
  { k: '4 · Quen biết', n: 4, ten: 'Quen biết', nhip: 180, kenh: 'Chúc mừng, bình luận, hiếu hỉ', mo_ta: '~150 người: quen biết rộng' }
];
const VONG_THEO_QH = { 'Gia đình': '1 · Ruột thịt', 'Sếp': '2 · Thân', 'Bạn bè': '3 · Quan trọng', 'Đồng nghiệp': '3 · Quan trọng', 'Họ hàng': '3 · Quan trọng', 'Đối tác': '3 · Quan trọng', 'Hàng xóm': '4 · Quen biết' };

/** Vòng của một người: anh chọn thì theo anh, không thì đoán theo quan hệ. null = không theo dõi. */
export function vongOf(n) {
  if (!n || n.quan_he === 'Bản thân' || n.vong === 'Không theo dõi') return null;
  const k = n.vong || VONG_THEO_QH[n.quan_he];
  return VONG.find((v) => v.k === k) || null;
}
export const nhipOf = (n) => { const v = vongOf(n); return v ? Math.max(1, Number(n.nhip_ngay) || v.nhip) : null; };

export const KIEU = [
  { k: 'Nhắn', ic: '💬', nhom: 'nhe' }, { k: 'Bình luận', ic: '👍', nhom: 'nhe' }, { k: 'Chúc mừng', ic: '🎉', nhom: 'nhe' },
  { k: 'Gọi', ic: '📞', nhom: 'goi' }, { k: 'Thăm hỏi', ic: '🤝', nhom: 'goi' },
  { k: 'Cafe', ic: '☕', nhom: 'gap' }, { k: 'Ăn', ic: '🍲', nhom: 'gap' }, { k: 'Gặp', ic: '👋', nhom: 'gap' },
  { k: 'Giúp đỡ', ic: '🙌', nhom: 'goi' }, { k: 'Quà', ic: '🎁', nhom: 'goi' }
];
export const kieuIc = (k) => (KIEU.find((x) => x.k === k) || {}).ic || '•';

/**
 * Lần liên lạc gần nhất (ngày yyyy-mm-dd): tương tác, ghi nhớ về người, check-in đi cùng; chưa có thì lấy ngày thêm vào sổ
 * (người mới thêm không bị coi là "lâu chưa liên lạc").
 */
export function lastContact(n, db) {
  const ds = [];
  for (const t of db.tuong_tac || []) if (t.nguoi_id === n.id && t.ngay) ds.push(String(t.ngay).slice(0, 10));
  for (const g of db.ghi_nho || []) if ((g.nguoi_ids || []).includes(n.id)) ds.push(String(g.ngay || g.created_at || '').slice(0, 10));
  for (const c of db.check_in || []) if ((c.nguoi_ids || []).includes(n.id)) ds.push(String(c.luc || '').slice(0, 10));
  const real = ds.filter(Boolean).sort().pop() || '';
  return { ngay: real || String(n.created_at || '').slice(0, 10), that: !!real };
}

/** Độ ấm: 'xanh' (vừa liên lạc), 'vang' (sắp đến hạn), 'do' (đến hạn), 'lau' (quá gấp đôi nhịp). */
export function trangThai(n, db, ngay) {
  const nhip = nhipOf(n); if (!nhip) return null;
  const lc = lastContact(n, db);
  const cach = lc.ngay ? diffDays(lc.ngay, ngay) : nhip;
  const ti = cach / nhip;
  const muc = ti >= 2 ? 'lau' : ti >= 1 ? 'do' : ti >= 0.75 ? 'vang' : 'xanh';
  return { nhip, cach, ti, muc, lan_cuoi: lc.that ? lc.ngay : '', han: lc.ngay ? addDays(lc.ngay, nhip) : ngay };
}
export const MUC_TEN = { xanh: 'Vừa liên lạc', vang: 'Sắp đến hạn', do: 'Đến hạn hỏi thăm', lau: 'Lâu chưa liên lạc' };

// ---------------- Xưng hô ----------------
const THAN_TOC = /^(bố|mẹ|ba|má|cha|u|ông|bà|chú|bác|cô|dì|cậu|mợ|thím|anh|chị|em|con|cháu|vợ|chồng)(?=\s|$)/i;
/** Tên ngắn để gọi: tên gọi anh ghi, không thì chữ cuối của họ tên ("Phùng Đức Nam - 1990" → "Nam"). */
export function tenNgan(n) {
  if (n.ten_goi) return n.ten_goi;
  const w = String(n.ten || '').replace(/\s*[-–]\s*\d{4}\s*$/, '').trim().split(/\s+/);
  return w[w.length - 1] || '';
}
/**
 * Xưng hô trong tin nhắn: x = gọi người kia, t = anh tự xưng, goi = "anh Đại", "bố".
 * Dựa vào tên gọi có sẵn chữ thân tộc ("Bố", "Chú Hùng"), quan hệ và chênh tuổi với anh.
 */
export function xungHo(n, toi) {
  const tg = String(n.ten_goi || '').trim();
  const m = tg.match(THAN_TOC);
  const yN = Number(n.nam_sinh) || Number(String(n.ngay_sinh || '').slice(0, 4)) || Number((String(n.ten || '').match(/(\d{4})\s*$/) || [])[1]) || 0;
  const yT = toi ? Number(toi.nam_sinh) || Number(String(toi.ngay_sinh || '').slice(0, 4)) || 0 : 0;
  if (m) {
    const w = m[1].toLowerCase();
    const t = ['em', 'con', 'cháu', 'vợ'].includes(w) ? 'anh' : ['anh', 'chị', 'chồng'].includes(w) ? 'em' : ['bố', 'mẹ', 'ba', 'má', 'cha', 'u'].includes(w) ? 'con' : 'cháu';
    return { x: w, t, goi: tg.charAt(0).toLowerCase() + tg.slice(1) };
  }
  const nu = n.gioi_tinh === 'Nữ';
  // Tên gọi kiểu "Sếp Đại", "Thầy Hùng": giữ nguyên làm cách gọi, xưng anh/chị – em.
  if (/^(sếp|thầy|cô giáo|giám đốc|trưởng|phó)\s/i.test(tg)) return { x: nu ? 'chị' : 'anh', t: 'em', goi: tg.charAt(0).toLowerCase() + tg.slice(1) };
  const ten = tenNgan(n);
  if (yN && yT) {
    const d = yT - yN; // dương: họ lớn tuổi hơn anh
    if (d >= 18 && n.quan_he !== 'Sếp') return { x: nu ? 'cô' : 'chú', t: 'cháu', goi: (nu ? 'cô ' : 'chú ') + ten };
    if (d >= 1 || n.quan_he === 'Sếp') return { x: nu ? 'chị' : 'anh', t: 'em', goi: (nu ? 'chị ' : 'anh ') + ten };
    if (d <= -1) return { x: 'em', t: 'anh', goi: 'em ' + ten };
    return { x: n.quan_he === 'Bạn bè' ? (nu ? 'bà' : 'ông') : nu ? 'chị' : 'anh', t: n.quan_he === 'Bạn bè' ? 'tôi' : 'em', goi: ten };
  }
  if (n.quan_he === 'Sếp' || n.quan_he === 'Đối tác') return { x: nu ? 'chị' : 'anh', t: 'em', goi: (nu ? 'chị ' : 'anh ') + ten };
  return { x: nu ? 'chị' : 'anh', t: 'em', goi: (nu ? 'chị ' : 'anh ') + ten };
}

// ---------------- Dịp trong năm ----------------
/** Các dịp dương lịch: [tháng, ngày, khóa, tên, áp cho ai]. */
const DIP_DUONG = [
  [1, 1, 'nam_moi', 'Năm mới', () => true],
  [3, 8, 'phu_nu', 'Quốc tế Phụ nữ 8/3', (n) => n.gioi_tinh === 'Nữ'],
  [6, 28, 'gia_dinh', 'Ngày Gia đình Việt Nam 28/6', (n) => n.quan_he === 'Gia đình' || n.quan_he === 'Họ hàng'],
  [10, 20, 'phu_nu_vn', 'Ngày Phụ nữ Việt Nam 20/10', (n) => n.gioi_tinh === 'Nữ'],
  [11, 20, 'nha_giao', 'Ngày Nhà giáo 20/11', (n) => /giao vien|giang vien|nha giao|thay giao|co giao|dao tao|truong (dai hoc|cao dang|thpt|thcs|tieu hoc)/.test(fold([n.chuc_vu, n.don_vi, n.ten_goi, (n.nhan || []).join(' ')].join(' ')))],
  [12, 21, 'nganh_dien', 'Ngày truyền thống ngành Điện 21/12', (n) => /dien luc|evn|dien|truyen tai|npc|pc /.test(fold([n.don_vi, n.chuc_vu].join(' ')) + ' ')]
];

/** Dịp của một người trong khoảng [ngay, ngay+truoc]: sinh nhật, lễ, Tết. Trả [{ k, ten, ngay, con }]. */
export function dipSapToi(n, ngay, truoc = 2) {
  const out = [];
  const y = +ngay.slice(0, 4);
  const md = String(n.ngay_sinh || '').match(/^(?:\d{4}|-)-(\d{2})-(\d{2})/);
  if (md) {
    for (const yy of [y, y + 1]) {
      const d = `${yy}-${md[1]}-${md[2]}`, con = diffDays(ngay, d);
      if (con >= 0 && con <= truoc) out.push({ k: 'sinh_nhat', ten: con ? `Sinh nhật (còn ${con} ngày)` : 'Sinh nhật hôm nay', ngay: d, con });
    }
  }
  for (const [m, d, k, ten, ok] of DIP_DUONG) {
    for (const yy of [y, y + 1]) {
      const dd = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, con = diffDays(ngay, dd);
      if (con >= 0 && con <= truoc && ok(n)) out.push({ k, ten, ngay: dd, con });
    }
  }
  // Tết Nguyên đán: chúc từ 23 tháng Chạp (ông Công ông Táo) tới mùng 7.
  const L = toLunar(+ngay.slice(8, 10), +ngay.slice(5, 7), y);
  if ((L.month === 12 && L.day >= 23) || (L.month === 1 && L.day <= 7)) out.push({ k: 'tet', ten: L.month === 1 ? `Tết (mùng ${L.day})` : 'Sắp Tết', ngay, con: 0 });
  return out;
}

// ---------------- Kịch bản ----------------
// Chỗ trống: {X} gọi người kia (anh/chị/em/bố…), {T} anh tự xưng, {G} gọi kèm tên ("anh Đại"), {ten} tên ngắn,
// {chuyen} chuyện gần nhất anh ghi về họ, {quan} quán cafe yêu thích. Câu viết hoa chữ đầu sau khi điền.
export const NHOM = {
  gia_dinh: { ten: 'Gia đình, họ hàng', qh: ['Gia đình', 'Họ hàng'] },
  ban: { ten: 'Bạn bè, hàng xóm', qh: ['Bạn bè', 'Hàng xóm'] },
  dong_nghiep: { ten: 'Đồng nghiệp', qh: ['Đồng nghiệp'] },
  sep: { ten: 'Sếp, lãnh đạo', qh: ['Sếp'] },
  doi_tac: { ten: 'Đối tác, quen biết', qh: ['Đối tác', 'Khác'] }
};
export const nhomOf = (n) => Object.keys(NHOM).find((k) => NHOM[k].qh.includes(n.quan_he || 'Khác')) || 'doi_tac';

/** Mẹo chung cho từng tình huống (hiện dưới câu gợi ý). */
export const MEO = {
  dinh_ky: 'Một câu cụ thể, không cần lý do lớn: người nhận thường quý tin nhắn bất ngờ hơn anh nghĩ.',
  lau: 'Lâu không liên lạc thì mở bằng kỷ niệm chung hoặc một lời khen thật, không xin lỗi dài dòng, không nhờ việc ngay lần đầu.',
  sinh_nhat: 'Nhắn sớm trong ngày; nhắc một điều riêng về họ thay vì câu chúc chung chung.',
  tet: 'Chúc Tết riêng từng người, gọi tên; với người lớn tuổi, sếp: gọi điện hoặc đến chúc trực tiếp nếu được.',
  le: 'Chỉ cần một tin ngắn, đúng ngày.',
  nganh_dien: 'Dịp tốt để hỏi thăm đồng nghiệp cũ, các đơn vị: ngắn gọn, gợi lại kỷ niệm làm việc chung.'
};

const KB = {
  dinh_ky: {
    gia_dinh: [
      { kenh: 'Gọi', text: '{X} ơi, {T} đây. Dạo này {X} ăn ngủ thế nào? Sức khỏe có ổn không?' },
      { kenh: 'Gọi', text: 'Cuối tuần này {T} qua nhà {X} chơi nhé, {X} có cần {T} mua gì mang về không?' },
      { kenh: 'Nhắn', text: '{X} ơi, trời chuyển lạnh rồi, {X} nhớ giữ ấm nhé. Có gì cần {T} cứ bảo.' },
      { kenh: 'Gọi', text: '{X} ơi, chuyện {chuyen} hôm trước giờ thế nào rồi {X}?' }
    ],
    ban: [
      { kenh: 'Nhắn', text: '{G} ơi, lâu lâu hỏi thăm chút: dạo này công việc, nhà cửa ổn không?' },
      { kenh: 'Cafe', text: '{G}, tuần này rảnh hôm nào làm ly cafe ở {quan} không? Lâu rồi chưa ngồi nói chuyện.' },
      { kenh: 'Nhắn', text: 'Vừa thấy cái này lại nhớ {X}: {chuyen}. Dạo này thế nào rồi?' },
      { kenh: 'Gọi', text: 'Gọi hỏi thăm chút thôi {X}, dạo này bận không, mọi người ở nhà khỏe chứ?' }
    ],
    dong_nghiep: [
      { kenh: 'Nhắn', text: '{G} ơi, dạo này bên {X} công việc nhiều không? Có gì cần {T} phối hợp cứ nhắn nhé.' },
      { kenh: 'Cafe', text: '{G}, hôm nào {X} rảnh đi cafe sáng ở {quan} với {T} nhé, tiện trao đổi mấy việc bên nhân sự.' },
      { kenh: 'Nhắn', text: '{G}, việc {chuyen} hôm trước ổn chưa {X}? Cần {T} hỗ trợ gì không?' },
      { kenh: 'Gặp', text: 'Ghé phòng/đơn vị {X} 5 phút hỏi thăm khi đi ngang, không bàn việc.' }
    ],
    sep: [
      { kenh: 'Gặp', text: 'Gặp {G} 5–10 phút: báo nhanh 1–2 việc đã xong, xin ý kiến 1 việc đang làm, hỏi {X} có cần {T} chuẩn bị gì thêm.' },
      { kenh: 'Nhắn', text: 'Em chào {G}, việc {chuyen} em đã làm xong, em gửi {X} kết quả ạ. {X} cần em bổ sung gì em làm ngay.' },
      { kenh: 'Nhắn', text: 'Em chào {G}, dạo này {X} đi công tác nhiều, {X} giữ sức khỏe ạ. Có việc gì em đỡ được {X} cứ giao em.' }
    ],
    doi_tac: [
      { kenh: 'Nhắn', text: 'Chào {G}, lâu rồi không trao đổi, dạo này công việc bên {X} thuận lợi chứ?' },
      { kenh: 'Nhắn', text: '{G} ơi, {T} vừa đọc được thông tin này nghĩ có ích cho {X}: … Gửi {X} tham khảo nhé.' },
      { kenh: 'Cafe', text: '{G}, khi nào {X} qua Phú Thọ báo {T}, mình ngồi cafe ở {quan} nhé.' }
    ]
  },
  lau: {
    gia_dinh: [
      { kenh: 'Gọi', text: '{X} ơi, {T} đây. Dạo này {T} bận quá ít hỏi thăm, {X} và mọi người ở nhà vẫn khỏe chứ?' },
      { kenh: 'Gặp', text: 'Thu xếp về thăm {X} một buổi cuối tuần, mang chút quà quê/đồ {X} thích.' }
    ],
    ban: [
      { kenh: 'Nhắn', text: '{G} ơi! Tự nhiên nhớ hồi {chuyen}, cười một mình. Dạo này {X} thế nào rồi?' },
      { kenh: 'Nhắn', text: 'Lâu quá không hỏi thăm {X}. Mọi thứ vẫn ổn chứ? Hôm nào rảnh làm ly cafe nhé, {T} mời.' }
    ],
    dong_nghiep: [
      { kenh: 'Nhắn', text: '{G} ơi, lâu rồi không gặp, dạo này {X} vẫn ở bên đó chứ? Nhớ hồi mình cùng làm {chuyen} ghê.' },
      { kenh: 'Nhắn', text: 'Chào {G}, {T} đang tổng hợp lại mấy kinh nghiệm cũ thì nhớ đến {X}. Dạo này công việc {X} thế nào?' }
    ],
    sep: [
      { kenh: 'Nhắn', text: 'Em chào {G}, lâu rồi em chưa có dịp thăm hỏi {X}. {X} và gia đình vẫn khỏe chứ ạ?' },
      { kenh: 'Gặp', text: 'Xin {G} 10 phút: cập nhật việc của em gần đây và xin {X} góp ý định hướng.' }
    ],
    doi_tac: [
      { kenh: 'Nhắn', text: 'Chào {G}, {T} là {toi} bên Điện lực Phú Thọ, lâu rồi mình chưa liên lạc. {X} dạo này vẫn bên cũ chứ?' },
      { kenh: 'Nhắn', text: 'Chào {G}, thấy tin {X} … chúc mừng {X} nhé! Lâu rồi chưa gặp, hôm nào tiện mình cafe.' }
    ]
  },
  sinh_nhat: {
    gia_dinh: [
      { kenh: 'Gọi', text: 'Chúc mừng sinh nhật {X}! {T} chúc {X} luôn mạnh khỏe, vui vẻ, sống thật lâu với con cháu.' },
      { kenh: 'Quà', text: 'Gọi chúc sớm buổi sáng, tối về/qua nhà tặng quà nhỏ {X} thích.' }
    ],
    ban: [
      { kenh: 'Nhắn', text: 'Sinh nhật vui vẻ nhé {X}! Chúc tuổi mới khỏe, vui, nhiều tiền, làm gì cũng thuận. Hôm nào {T} mời {X} ly cafe mừng tuổi.' },
      { kenh: 'Gọi', text: 'Gọi chúc mừng 2 phút, nhắc một kỷ niệm chung ({chuyen}).' }
    ],
    dong_nghiep: [
      { kenh: 'Nhắn', text: 'Chúc mừng sinh nhật {G}! Chúc {X} tuổi mới nhiều sức khỏe, công việc thuận lợi, gia đình hạnh phúc.' },
      { kenh: 'Nhắn', text: 'Happy birthday {G}! Cảm ơn {X} thời gian qua phối hợp với {T} rất ăn ý. Chúc {X} tuổi mới thật nhiều niềm vui.' }
    ],
    sep: [
      { kenh: 'Nhắn', text: 'Em chúc mừng sinh nhật {G} ạ. Kính chúc {X} tuổi mới thật nhiều sức khỏe, bình an, luôn vững vàng dẫn dắt anh em ạ.' },
      { kenh: 'Gặp', text: 'Chúc trực tiếp khi gặp đầu giờ; nếu phòng có tổ chức thì góp mặt, không cần quà riêng đắt tiền.' }
    ],
    doi_tac: [
      { kenh: 'Nhắn', text: 'Chúc mừng sinh nhật {G}! Chúc {X} tuổi mới sức khỏe, thành công và nhiều niềm vui.' }
    ]
  },
  tet: {
    gia_dinh: [
      { kenh: 'Gặp', text: 'Đến chúc Tết {X}: chúc {X} năm mới mạnh khỏe, vui vầy con cháu. Mừng tuổi/biếu quà.' },
      { kenh: 'Gọi', text: '{X} ơi, {T} chúc Tết {X}! Năm mới {X} luôn khỏe, vui, mọi việc như ý.' }
    ],
    ban: [
      { kenh: 'Nhắn', text: 'Chúc mừng năm mới {X} và cả nhà! Năm mới khỏe, vui, an, nhiều lộc. Ra Tết hẹn {X} ly cafe đầu năm nhé.' }
    ],
    dong_nghiep: [
      { kenh: 'Nhắn', text: 'Chúc mừng năm mới {G}! Chúc {X} và gia đình năm mới an khang, mọi việc hanh thông. Năm nay mình tiếp tục phối hợp ăn ý nhé.' }
    ],
    sep: [
      { kenh: 'Gặp', text: 'Đến chúc Tết {G} (đi cùng anh em trong phòng nếu tiện). Nếu không đến được thì gọi điện chúc.' },
      { kenh: 'Nhắn', text: 'Em kính chúc {G} và gia đình năm mới an khang thịnh vượng, vạn sự như ý. Cảm ơn {X} đã chỉ bảo em trong năm qua ạ.' }
    ],
    doi_tac: [
      { kenh: 'Nhắn', text: 'Chúc mừng năm mới {G}! Kính chúc {X} và gia đình năm mới sức khỏe, thành công, vạn sự như ý.' }
    ]
  },
  le: {
    _: [
      { kenh: 'Nhắn', text: 'Nhân {dip}, {T} chúc {G} luôn vui, khỏe và gặp nhiều may mắn!' }
    ],
    phu_nu: [{ kenh: 'Nhắn', text: 'Chúc mừng 8/3 {G}! Chúc {X} luôn xinh, khỏe, vui và được yêu thương thật nhiều.' }],
    phu_nu_vn: [{ kenh: 'Nhắn', text: 'Chúc mừng ngày Phụ nữ Việt Nam 20/10, {G}! Chúc {X} luôn rạng rỡ, hạnh phúc, công việc thuận lợi.' }],
    nha_giao: [{ kenh: 'Nhắn', text: 'Nhân ngày Nhà giáo 20/11, {T} kính chúc {G} sức khỏe, hạnh phúc. Cảm ơn {X} vì những điều {X} đã dạy {T}.' }],
    nganh_dien: [{ kenh: 'Nhắn', text: 'Chúc mừng ngày truyền thống ngành Điện 21/12, {G}! Chúc {X} sức khỏe, an toàn, công việc thuận lợi. Nhớ hồi mình cùng {chuyen} ghê.' }],
    gia_dinh: [{ kenh: 'Gọi', text: 'Ngày Gia đình Việt Nam, {T} gọi hỏi thăm {X}: cả nhà mình vẫn khỏe chứ {X}?' }],
    nam_moi: [{ kenh: 'Nhắn', text: 'Chúc mừng năm mới {G}! Chúc {X} năm mới khỏe, vui và đạt mọi dự định.' }]
  }
};

/** Kịch bản cho một tình huống và nhóm: danh sách câu (đã điền) để anh chọn. */
export function kichBan(n, { tinhHuong = 'dinh_ky', dip = null, toi = null, chuyen = '', quan = '' } = {}) {
  const nh = nhomOf(n);
  let list;
  if (tinhHuong === 'le') list = KB.le[dip?.k] || KB.le._;
  else list = (KB[tinhHuong] || KB.dinh_ky)[nh] || KB.dinh_ky[nh];
  const xh = xungHo(n, toi);
  const fill = (s) => {
    let t = s.replace(/\{G\}/g, xh.goi).replace(/\{X\}/g, xh.x).replace(/\{T\}/g, xh.t).replace(/\{ten\}/g, tenNgan(n))
      .replace(/\{dip\}/g, dip ? dip.ten : 'dịp này').replace(/\{toi\}/g, toi ? tenNgan(toi) : xh.t)
      .replace(/\{quan\}/g, quan || 'quán quen');
    t = chuyen ? t.replace(/\{chuyen\}/g, chuyen) : t.replace(/[^.?!]*\{chuyen\}[^.?!]*[.?!]?\s*/g, '').trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  return list.map((k) => ({ kenh: k.kenh, text: fill(k.text) })).filter((k) => k.text.length > 8);
}

/** Tình huống của một người hôm nay: dịp (ưu tiên) hoặc đến hạn / lâu chưa liên lạc. null nếu chưa cần. */
export function tinhHuongOf(n, db, ngay) {
  const tt = trangThai(n, db, ngay);
  if (!tt) return null;
  const daHomNay = tt.lan_cuoi === ngay;
  const dips = dipSapToi(n, ngay);
  const sn = dips.find((d) => d.k === 'sinh_nhat'), tet = dips.find((d) => d.k === 'tet'), le = dips.find((d) => d.k !== 'sinh_nhat' && d.k !== 'tet' && d.con === 0);
  const daChucSn = sn && (db.tuong_tac || []).some((t) => t.nguoi_id === n.id && t.dip === 'Sinh nhật' && String(t.ngay) >= addDays(sn.ngay, -2));
  if (sn && !daChucSn && !daHomNay) return { tinhHuong: 'sinh_nhat', dip: sn, diem: 100 - sn.con * 10, tt };
  if (daHomNay) return null;
  if (tet && (!tt.lan_cuoi || diffDays(tt.lan_cuoi, ngay) > 10) && vongOf(n).n <= 3) return { tinhHuong: 'tet', dip: tet, diem: 70 - vongOf(n).n * 5, tt };
  if (le && (!tt.lan_cuoi || diffDays(tt.lan_cuoi, ngay) > 3)) return { tinhHuong: 'le', dip: le, diem: 50 - vongOf(n).n * 3, tt };
  if (tt.muc === 'lau') return { tinhHuong: 'lau', dip: null, diem: 20 + Math.min(tt.ti, 6) * 4 - vongOf(n).n, tt };
  if (tt.muc === 'do') return { tinhHuong: 'dinh_ky', dip: null, diem: 10 + tt.ti * 5 - vongOf(n).n, tt };
  return null;
}

/** Gợi ý hôm nay: tối đa `max` người, ưu tiên dịp rồi người nguội nhất; bỏ người anh bấm "để sau". */
export function goiYHomNay(people, db, ngay, { max = 3, hoan = {} } = {}) {
  return people
    .filter((n) => !(hoan[n.id] && hoan[n.id] > ngay))
    .map((n) => ({ n, th: tinhHuongOf(n, db, ngay) }))
    .filter((x) => x.th)
    .sort((a, b) => b.th.diem - a.th.diem)
    .slice(0, max);
}

/** Mục tiêu tuần 5–3–1: 5 lần chạm nhẹ, 3 cuộc gọi, 1 lần gặp. Tuần tính từ thứ Hai. */
export function tuanNay(tuongTac, ngay) {
  const wd = (new Date(ngay + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const dau = addDays(ngay, -wd);
  const c = { nhe: 0, goi: 0, gap: 0 };
  for (const t of tuongTac) {
    if (!t.ngay || t.ngay < dau || t.ngay > ngay) continue;
    const k = (KIEU.find((x) => x.k === t.kieu) || {}).nhom || 'nhe';
    c[k]++;
  }
  return { ...c, dau };
}
