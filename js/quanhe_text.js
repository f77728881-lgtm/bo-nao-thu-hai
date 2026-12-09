/** Đọc câu quan hệ gõ tự do: "con ông Nguyễn Văn Yên" → { la: 'con', ten: 'Nguyễn Văn Yên' }. Không phụ thuộc gì để chạy thử được. */
const QH_WORDS = 'con trai|con gái|con dâu|con rể|con|bố đẻ|bố vợ|bố chồng|bố|mẹ đẻ|mẹ vợ|mẹ chồng|mẹ|cha|vợ|chồng|anh trai|anh rể|anh|chị gái|chị dâu|chị|em trai|em gái|em rể|em dâu|em|cháu|ông|bà|chú|bác|cô|dì|cậu|thông gia|bạn';
const QH_RE = new RegExp('(?:^|[,;.\\n(]|\\s)(là\\s+)?(' + QH_WORDS + ')(\\s+là)?(\\s+của)?\\s+(ông\\s+|bà\\s+|anh\\s+|chị\\s+|cô\\s+|chú\\s+|bác\\s+|em\\s+)?((?:[A-ZĐÂĂÊÔƠƯÁÀẢÃẠẤẦẨẪẬẮẰẲẴẶÉÈẺẼẸẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌỐỒỔỖỘỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ][\\p{L}]*\\s*){2,5})', 'gu');

/**
 * Trong hồ sơ của A: "con ông Nguyễn Văn Yên" → A là con của Yên (flip: false);
 * "vợ là Trần Thị Hoa", "con trai Nguyễn Minh Khôi" → người có tên là vợ/con của A (flip: true).
 * Có "là … của" hoặc kính ngữ (ông, bà…) trước tên thì A là quan hệ đó của người có tên. Chỉ lấy tên viết hoa từ 2 chữ.
 */
export function relHints(text) {
  const out = [];
  for (const m of String(text || '').matchAll(QH_RE)) {
    const ten = m[6].trim().replace(/\s+/g, ' ');
    const flip = !(m[1] || m[4] || m[5]);
    if (ten.split(' ').length >= 2 && !out.some((o) => o.ten === ten)) out.push({ la: m[2].toLowerCase(), ten, flip });
  }
  return out;
}
