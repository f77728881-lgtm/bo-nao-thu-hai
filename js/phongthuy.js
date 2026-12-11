// Phong thủy theo năm sinh (can chi, mệnh nạp âm, cung mệnh), thần số học và màu tính cách.
// Tính toàn bộ trên máy, không dùng AI: cùng ngày sinh luôn ra cùng kết quả. Chỉ để tham khảo (chọn quà, chọn màu).
import { toLunar, CAN, CHI } from './lunar.js';
import { fold, today } from './util.js';

// 30 cặp nạp âm theo vòng 60 Hoa Giáp, bắt đầu từ Giáp Tý.
const NAP_AM = [
  ['Hải Trung Kim', 'Kim', 'vàng trong biển'], ['Lư Trung Hỏa', 'Hỏa', 'lửa trong lò'], ['Đại Lâm Mộc', 'Mộc', 'gỗ rừng già'],
  ['Lộ Bàng Thổ', 'Thổ', 'đất ven đường'], ['Kiếm Phong Kim', 'Kim', 'vàng mũi kiếm'], ['Sơn Đầu Hỏa', 'Hỏa', 'lửa trên núi'],
  ['Giản Hạ Thủy', 'Thủy', 'nước khe suối'], ['Thành Đầu Thổ', 'Thổ', 'đất trên thành'], ['Bạch Lạp Kim', 'Kim', 'vàng chân đèn'],
  ['Dương Liễu Mộc', 'Mộc', 'gỗ cây dương liễu'], ['Tuyền Trung Thủy', 'Thủy', 'nước giữa dòng suối'], ['Ốc Thượng Thổ', 'Thổ', 'đất mái nhà'],
  ['Tích Lịch Hỏa', 'Hỏa', 'lửa sấm sét'], ['Tùng Bách Mộc', 'Mộc', 'gỗ tùng bách'], ['Trường Lưu Thủy', 'Thủy', 'nước chảy dài'],
  ['Sa Trung Kim', 'Kim', 'vàng trong cát'], ['Sơn Hạ Hỏa', 'Hỏa', 'lửa dưới núi'], ['Bình Địa Mộc', 'Mộc', 'gỗ đồng bằng'],
  ['Bích Thượng Thổ', 'Thổ', 'đất trên vách'], ['Kim Bạch Kim', 'Kim', 'vàng pha bạc'], ['Phú Đăng Hỏa', 'Hỏa', 'lửa đèn dầu'],
  ['Thiên Hà Thủy', 'Thủy', 'nước trên trời'], ['Đại Trạch Thổ', 'Thổ', 'đất nền nhà lớn'], ['Thoa Xuyến Kim', 'Kim', 'vàng trang sức'],
  ['Tang Đố Mộc', 'Mộc', 'gỗ cây dâu'], ['Đại Khê Thủy', 'Thủy', 'nước khe lớn'], ['Sa Trung Thổ', 'Thổ', 'đất pha cát'],
  ['Thiên Thượng Hỏa', 'Hỏa', 'lửa trên trời'], ['Thạch Lựu Mộc', 'Mộc', 'gỗ cây lựu đá'], ['Đại Hải Thủy', 'Thủy', 'nước biển lớn']
];

// Ngũ hành: màu bản mệnh, màu tương sinh (hành sinh ra mình), màu kỵ (hành khắc mình), nghề, cây, đá, số, hướng.
export const HANH = {
  Kim: { sinhBoi: 'Thổ', khacBoi: 'Hỏa', mau: ['trắng', 'xám', 'ghi bạc'], swatch: ['#f4f4f2', '#a7a9ac', '#c9ccd1'],
    nghe: 'tài chính, ngân hàng, kế toán, cơ khí, kỹ thuật, pháp chế, quản lý điều hành',
    cay: 'lan ý, kim ngân, bạch mã hoàng tử, cúc trắng, ngọc ngân', da: 'thạch anh trắng, mã não trắng, đá mặt trăng', so: '6, 7', huong: 'Tây, Tây Bắc' },
  Mộc: { sinhBoi: 'Thủy', khacBoi: 'Kim', mau: ['xanh lá'], swatch: ['#3f8f4f', '#8bc34a'],
    nghe: 'giáo dục, đào tạo, nhân sự, văn hóa, y dược, nông lâm, thiết kế',
    cay: 'kim tiền, trầu bà, phát tài, cau tiểu trâm, tùng la hán', da: 'ngọc bích, thạch anh xanh lá, lục bảo', so: '3, 4', huong: 'Đông, Đông Nam' },
  Thủy: { sinhBoi: 'Kim', khacBoi: 'Thổ', mau: ['đen', 'xanh dương', 'xanh nước biển'], swatch: ['#1d1f24', '#1f5fa8', '#2a7fb8'],
    nghe: 'thương mại, vận tải, logistics, truyền thông, du lịch, ngoại giao',
    cay: 'ngọc ngân, phát lộc thủy sinh, lan ý, kim ngân, cỏ lan chi', da: 'thạch anh đen, obsidian, aquamarine', so: '1', huong: 'Bắc' },
  Hỏa: { sinhBoi: 'Mộc', khacBoi: 'Thủy', mau: ['đỏ', 'hồng', 'cam', 'tím'], swatch: ['#c62828', '#e57399', '#ef7d22', '#7b3fa0'],
    nghe: 'điện, năng lượng, công nghệ, quảng cáo, truyền thông, ẩm thực',
    cay: 'vạn lộc, phú quý, hồng môn, trạng nguyên, đuôi công tím', da: 'thạch anh hồng, ruby, mã não đỏ', so: '9', huong: 'Nam' },
  Thổ: { sinhBoi: 'Hỏa', khacBoi: 'Mộc', mau: ['vàng', 'nâu đất', 'cam đất'], swatch: ['#e0b43a', '#8d6e4a', '#c98a4b'],
    nghe: 'xây dựng, bất động sản, hành chính, kho vận, nông nghiệp, bảo hiểm',
    cay: 'lưỡi hổ, sen đá, ngọc bích, vạn niên thanh, cây lộc vừng', da: 'thạch anh vàng, citrine, hổ phách, mắt hổ', so: '2, 5, 8', huong: 'Tây Nam, Đông Bắc' }
};

const CUNG = ['', 'Khảm', 'Khôn', 'Chấn', 'Tốn', '', 'Càn', 'Đoài', 'Cấn', 'Ly'];
const CUNG_HANH = { Khảm: 'Thủy', Ly: 'Hỏa', Chấn: 'Mộc', Tốn: 'Mộc', Càn: 'Kim', Đoài: 'Kim', Khôn: 'Thổ', Cấn: 'Thổ' };
// Bốn hướng tốt theo Bát trạch: Sinh khí, Thiên y, Diên niên, Phục vị.
const HUONG_TOT = {
  Khảm: ['Đông Nam', 'Đông', 'Nam', 'Bắc'], Ly: ['Đông', 'Đông Nam', 'Bắc', 'Nam'], Chấn: ['Nam', 'Bắc', 'Đông Nam', 'Đông'], Tốn: ['Bắc', 'Nam', 'Đông', 'Đông Nam'],
  Càn: ['Tây', 'Đông Bắc', 'Tây Nam', 'Tây Bắc'], Khôn: ['Đông Bắc', 'Tây', 'Tây Bắc', 'Tây Nam'], Cấn: ['Tây Nam', 'Tây Bắc', 'Tây', 'Đông Bắc'], Đoài: ['Tây Bắc', 'Tây Nam', 'Đông Bắc', 'Tây']
};
const TAM_HOP = [['Thân', 'Tý', 'Thìn'], ['Dần', 'Ngọ', 'Tuất'], ['Tỵ', 'Dậu', 'Sửu'], ['Hợi', 'Mão', 'Mùi']];
const TU_XUNG = [['Tý', 'Ngọ', 'Mão', 'Dậu'], ['Dần', 'Thân', 'Tỵ', 'Hợi'], ['Thìn', 'Tuất', 'Sửu', 'Mùi']];
const LUC_HOP = { Tý: 'Sửu', Sửu: 'Tý', Dần: 'Hợi', Hợi: 'Dần', Mão: 'Tuất', Tuất: 'Mão', Thìn: 'Dậu', Dậu: 'Thìn', Tỵ: 'Thân', Thân: 'Tỵ', Ngọ: 'Mùi', Mùi: 'Ngọ' };

/**
 * Đọc ngày sinh: "YYYY-MM-DD", "--MM-DD" (không năm) hoặc chỉ năm. Trả về { y, m, d } (thiếu thì null).
 */
export function parseBirth(ngaySinh, namSinh) {
  const s = String(ngaySinh || '').trim();
  let y = null, m = null, d = null, x;
  if ((x = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) { y = +x[1]; m = +x[2]; d = +x[3]; }
  else if ((x = s.match(/^--(\d{2})-(\d{2})/))) { m = +x[1]; d = +x[2]; }
  else if ((x = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +x[1]; m = +x[2]; y = +x[3]; }
  else if ((x = s.match(/^(\d{4})$/))) y = +x[1];
  if (!y && Number(namSinh) > 1900) y = Number(namSinh);
  return { y, m, d };
}

/** Năm âm lịch: có ngày tháng thì đổi chính xác (người sinh trước Tết thuộc năm âm trước), chỉ có năm thì lấy năm đó. */
export function lunarYear(b) {
  if (!b.y) return { year: null, exact: false };
  if (b.m && b.d) return { year: toLunar(b.d, b.m, b.y).year, exact: true };
  return { year: b.y, exact: false };
}

export const canChi = (y) => `${CAN[(y + 6) % 10]} ${CHI[(y + 8) % 12]}`;
const chiOf = (y) => CHI[(y + 8) % 12];

export function napAm(y) {
  const i = Math.floor((((y - 4) % 60) + 60) % 60 / 2);
  const [ten, hanh, nghia] = NAP_AM[i];
  return { ten, hanh, nghia };
}

/** Cung mệnh Bát trạch theo năm âm lịch và giới tính ('Nam' | 'Nữ'). */
export function cungMenh(y, gioi) {
  if (!y || (gioi !== 'Nam' && gioi !== 'Nữ')) return null;
  const yy = y % 100;
  let n = y < 2000 ? (gioi === 'Nam' ? (100 - yy) % 9 : (yy - 4) % 9) : (gioi === 'Nam' ? (99 - yy) % 9 : (yy + 6) % 9);
  n = ((n % 9) + 9) % 9;
  if (n === 0) n = 9;
  const ten = n === 5 ? (gioi === 'Nam' ? 'Khôn' : 'Cấn') : CUNG[n];
  const dong = ['Khảm', 'Ly', 'Chấn', 'Tốn'].includes(ten);
  const h = HUONG_TOT[ten];
  return { ten, hanh: CUNG_HANH[ten], nhom: dong ? 'Đông tứ mệnh' : 'Tây tứ mệnh', huong: { sinhKhi: h[0], thienY: h[1], dienNien: h[2], phucVi: h[3] } };
}

export function tuoi(b) {
  if (!b.y) return null;
  const t = today();
  const ty = +t.slice(0, 4), tm = +t.slice(5, 7), td = +t.slice(8, 10);
  let a = ty - b.y;
  if (b.m && (tm < b.m || (tm === b.m && td < b.d))) a -= 1;
  return { duong: a, mu: ty - b.y + 1 };
}

/** Tóm tắt phong thủy đầy đủ. null nếu không biết năm sinh. */
export function phongThuy({ ngay_sinh, nam_sinh, gioi_tinh } = {}) {
  const b = parseBirth(ngay_sinh, nam_sinh);
  const ly = lunarYear(b);
  if (!ly.year) return null;
  const y = ly.year;
  const na = napAm(y);
  const H = HANH[na.hanh];
  const chi = chiOf(y);
  const tamHop = TAM_HOP.find((g) => g.includes(chi)).filter((c) => c !== chi);
  const xung = TU_XUNG.find((g) => g.includes(chi)).filter((c) => c !== chi);
  return {
    birth: b, namAm: y, exact: ly.exact, canChi: canChi(y), chi, tuoi: tuoi(b),
    menh: na, hanh: na.hanh,
    mauHop: H.mau, swatchHop: H.swatch,
    mauSinh: HANH[H.sinhBoi].mau, swatchSinh: HANH[H.sinhBoi].swatch, hanhSinh: H.sinhBoi,
    mauKy: HANH[H.khacBoi].mau, swatchKy: HANH[H.khacBoi].swatch, hanhKy: H.khacBoi,
    nghe: H.nghe, cay: H.cay, da: H.da, so: H.so, huongHanh: H.huong,
    tamHop, lucHop: LUC_HOP[chi], xung,
    cung: cungMenh(y, gioi_tinh)
  };
}

// ---------------- Thần số học (Pythagoras) ----------------
const reduce = (n) => { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = String(n).split('').reduce((s, c) => s + +c, 0); return n; };
const letterVal = (c) => { const k = c.charCodeAt(0) - 97; return k >= 0 && k < 26 ? (k % 9) + 1 : 0; };

export const SO_Y_NGHIA = {
  1: 'Người tiên phong: độc lập, quyết đoán, thích tự làm chủ. Nên trao quyền và nói thẳng vào mục tiêu.',
  2: 'Người hòa giải: tinh tế, trọng cảm xúc, giỏi phối hợp. Nên góp ý nhẹ nhàng, ghi nhận sự hỗ trợ.',
  3: 'Người truyền cảm hứng: vui vẻ, giỏi giao tiếp, nhiều ý tưởng. Hợp trò chuyện cởi mở, khen ngợi đúng lúc.',
  4: 'Người xây nền: kỷ luật, thực tế, chắc chắn. Thích kế hoạch rõ, số liệu và đúng hạn.',
  5: 'Người tự do: năng động, thích đổi mới, ngại gò bó. Hợp cách trình bày ngắn, có lựa chọn.',
  6: 'Người chăm lo: trách nhiệm, trọng gia đình và tập thể. Quan tâm chuyện gia đình là cách gần gũi.',
  7: 'Người suy ngẫm: sâu sắc, thích tìm hiểu, cần không gian riêng. Hợp tài liệu kỹ, câu hỏi có chiều sâu.',
  8: 'Người điều hành: tham vọng, giỏi quản lý tài chính và quyền lực. Trình bày theo hiệu quả, kết quả.',
  9: 'Người nhân ái: bao dung, lý tưởng, hướng về cộng đồng. Hợp các việc có ý nghĩa xã hội.',
  11: 'Số bậc thầy 11: trực giác mạnh, giàu cảm hứng, nhạy cảm. Cần sự tin cậy và tôn trọng ý tưởng.',
  22: 'Số bậc thầy 22: người kiến tạo lớn, biến tầm nhìn thành việc cụ thể. Trọng kế hoạch dài hạn.',
  33: 'Số bậc thầy 33: người thầy, giàu lòng trắc ẩn, sẵn lòng nâng đỡ người khác.'
};

export function thanSoHoc(ngaySinh, ten) {
  const b = parseBirth(ngaySinh);
  const out = {};
  if (b.y && b.m && b.d) out.chuDao = reduce(`${b.y}${b.m}${b.d}`.split('').reduce((t, c) => t + +c, 0));
  const letters = fold(ten || '').replace(/[^a-z]/g, '');
  if (letters) {
    const vowels = letters.split('').filter((c) => 'aeiouy'.includes(c));
    out.suMenh = reduce(letters.split('').reduce((s, c) => s + letterVal(c), 0));
    if (vowels.length) out.linhHon = reduce(vowels.reduce((s, c) => s + letterVal(c), 0));
  }
  return out;
}

// ---------------- Tính cách theo con giáp (dân gian, tham khảo) ----------------
export const TINH_CACH_CHI = {
  Tý: 'Nhanh nhạy, khéo xoay xở, tiết kiệm; giỏi nắm cơ hội.',
  Sửu: 'Chăm chỉ, kiên nhẫn, đáng tin; làm chắc tay, ít nói.',
  Dần: 'Mạnh mẽ, quyết đoán, dám nghĩ dám làm; thích dẫn dắt.',
  Mão: 'Hòa nhã, tinh tế, cẩn trọng; giỏi giữ quan hệ.',
  Thìn: 'Tự tin, nhiều hoài bão, năng nổ; có tố chất lãnh đạo.',
  Tỵ: 'Sâu sắc, điềm tĩnh, khôn ngoan; suy tính kỹ trước khi làm.',
  Ngọ: 'Nhiệt tình, phóng khoáng, thẳng thắn; thích tự do, làm nhanh.',
  Mùi: 'Hiền hòa, chu đáo, giàu cảm xúc; trọng tình nghĩa.',
  Thân: 'Thông minh, linh hoạt, hoạt bát; nhiều sáng kiến.',
  Dậu: 'Ngăn nắp, chính xác, thẳng thắn; cầu toàn trong công việc.',
  Tuất: 'Trung thực, trọng nghĩa, có trách nhiệm; bảo vệ người thân.',
  Hợi: 'Thật thà, rộng lượng, lạc quan; dễ gần, chân thành.'
};
/** Năm sinh ghi ở đuôi tên danh bạ: "Nguyễn Văn A - 1978", "Nguyen Van A-1978". */
export const namTuTen = (ten) => { const m = String(ten || '').match(/(?:^|[\s-])(19[2-9]\d|20[0-2]\d)\s*$/); return m ? +m[1] : null; };

// ---------------- Màu tính cách (DISC) ----------------
export const MAU_TINH_CACH = {
  'Đỏ': { hex: '#d84a3a', net: 'Quyết đoán, nhanh, hướng kết quả, thích kiểm soát.', cach: 'Vào thẳng vấn đề, đưa phương án và kết quả; tránh dài dòng.' },
  'Vàng': { hex: '#e8b623', net: 'Hướng ngoại, nhiệt tình, nhiều ý tưởng, thích được ghi nhận.', cach: 'Trao đổi cởi mở, khen ý tưởng, gắn việc với hình ảnh và con người.' },
  'Xanh lá': { hex: '#3f9a55', net: 'Ôn hòa, kiên nhẫn, trọng quan hệ và sự ổn định.', cach: 'Báo trước thay đổi, hỏi ý kiến, giữ không khí hòa nhã.' },
  'Xanh dương': { hex: '#2e6fb5', net: 'Cẩn thận, chính xác, trọng quy trình và số liệu.', cach: 'Gửi tài liệu trước, có số liệu, căn cứ; tránh nói chung chung.' }
};
