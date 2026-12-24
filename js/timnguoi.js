// Tìm người từ một manh mối: tên người thân, con vật, chỗ từng gặp, câu chuyện lần trước… kèm lý do khớp.
import { fold } from './util.js';

/**
 * q: chữ đang gõ; d = { nguoi, quan_he, ghi_nho, check_in, dia_diem }.
 * Mọi từ phải có ở đâu đó trong những gì đã ghi về người ấy. Trả [{ n, vi }] theo độ sát;
 * vi = '' khi khớp ngay ở tên, còn lại là câu giải thích ("Bông là con chó của Minh").
 */
export function timNguoi(q, d) {
  const tu = fold(q).trim().split(/\s+/).filter(Boolean); if (!tu.length) return [];
  const theo = new Map(d.nguoi.map((n) => [n.id, n])), goi = (n) => n.ten_goi || n.ten, them = new Map();
  const cho = (id, x) => { if (theo.has(id)) { if (!them.has(id)) them.set(id, []); them.get(id).push(x); } };
  d.quan_he.forEach((r) => {
    const a = theo.get(r.nguoi_id), b = theo.get(r.voi_id); if (!a || !b) return;
    const cau = `${goi(a)} là ${r.la} của ${goi(b)}`;
    cho(a.id, { chu: `${r.la} ${b.ten} ${b.ten_goi || ''}`, vi: cau, diem: 3 });
    cho(b.id, { chu: `${r.la} ${a.ten} ${a.ten_goi || ''}`, vi: cau, diem: 3 });
  });
  d.ghi_nho.forEach((g) => (g.nguoi_ids || []).forEach((id) => cho(id, { chu: `${g.tieu_de || ''} ${g.noi_dung || ''}`, vi: doan([g.tieu_de, g.noi_dung].filter(Boolean).join(': '), tu), diem: 5 })));
  const cho2 = new Map(d.dia_diem.map((x) => [x.id, x])), daGap = new Set();
  d.check_in.forEach((c) => { const p = cho2.get(c.dia_diem_id); if (p) (c.nguoi_ids || []).forEach((id) => { const k = id + p.id; if (!daGap.has(k)) { daGap.add(k); cho(id, { chu: `${p.ten} ${p.dia_danh || ''}`, vi: 'Từng gặp ở ' + p.ten, diem: 4 }); } }); });
  const ra = [];
  d.nguoi.forEach((n) => {
    const nguon = [
      { chu: `${n.ten} ${n.ten_goi || ''}`, vi: '', diem: 0 }, { chu: n.dau_hieu, vi: n.dau_hieu, diem: 1 },
      { chu: [n.quan_he, n.chuc_vu, n.don_vi].join(' '), vi: [n.chuc_vu, n.don_vi].filter(Boolean).join(' · ') || n.quan_he, diem: 2 },
      { chu: n.noi_o, vi: 'Sống ở ' + n.noi_o, diem: 2 }, { chu: (n.nhom_gap || []).join(' '), vi: 'Nhóm ' + (n.nhom_gap || []).join(', '), diem: 2 },
      { chu: [...(n.so_thich || []), ...(n.tinh_cach || [])].join(' '), vi: [...(n.so_thich || []), ...(n.tinh_cach || [])].join(', '), diem: 2 },
      { chu: n.nguoi_than, vi: doan(n.nguoi_than, tu), diem: 3 }, { chu: n.gap_lan_dau, vi: 'Quen nhau: ' + n.gap_lan_dau, diem: 3 },
      { chu: n.dien_thoai, vi: 'Số ' + n.dien_thoai, diem: 3 }, { chu: n.ghi_chu, vi: doan(n.ghi_chu, tu), diem: 4 }, ...(them.get(n.id) || [])]
      .filter((x) => x.chu).map((x) => ({ ...x, f: fold(x.chu) }));
    const dau = (f, t) => (f.startsWith(t) || f.includes(' ' + t) ? 0 : 0.5); // đầu từ thì sát hơn giữa từ
    let diem = 0; const vi = [];
    // Ưu tiên một nguồn chứa đủ mọi từ; không có thì ghép từ nhiều nguồn.
    const du = nguon.filter((x) => tu.every((t) => x.f.includes(t))).map((x) => ({ ...x, d: x.diem + Math.max(...tu.map((t) => dau(x.f, t))) })).sort((a, b) => a.d - b.d)[0];
    if (du) { diem = du.d; vi.push(du.vi); } else {
      for (const t of tu) {
        const x = nguon.filter((y) => y.f.includes(t)).sort((a, b) => a.diem - b.diem)[0]; if (!x) return;
        diem = Math.max(diem, x.diem + dau(x.f, t)); if (!vi.includes(x.vi)) vi.push(x.vi);
      }
      diem += 6;
    }
    ra.push({ n, vi: vi.filter(Boolean).join(' · '), diem });
  });
  return ra.sort((a, b) => a.diem - b.diem || String(a.n.ten).localeCompare(b.n.ten, 'vi')).map(({ n, vi }) => ({ n, vi }));
}
/** Đoạn ngắn quanh chỗ khớp đầu tiên. */
function doan(s, tu) {
  s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= 90) return s;
  const f = fold(s), i = f.length === s.length ? Math.max(0, Math.min(...tu.map((t) => f.indexOf(t)).filter((x) => x >= 0), s.length)) : 0;
  const a = i > 30 ? s.indexOf(' ', i - 30) + 1 : 0;
  return (a ? '…' : '') + s.slice(a, a + 88).trim() + (a + 88 < s.length ? '…' : '');
}
