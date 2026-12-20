// Gia đình: xưng hô theo kiểu miền Bắc, suy ra từ các mối nối (quan_he: "A là <la> của B").
// Mỗi chữ quan hệ được tách thành các bước cơ bản đi từ B tới A:
//   U = lên bố/mẹ, D = xuống con, W = vợ/chồng, S = anh chị em (o: 'e' người tới lớn hơn, 'y' nhỏ hơn).
// Tìm đường ngắn nhất từ một người tới người kia rồi đọc ra cách gọi: bác, chú, cô, thím, cậu, mợ, dì,
// chị dâu, em rể, anh họ (con bác), em họ (con chú)… Hàm thuần, không đụng kho dữ liệu.

export const BEN = ['Nhà mình', 'Nội', 'Ngoại', 'Bên vợ', 'Bên chồng'];
export const DOI = ['Đời cụ', 'Đời ông bà', 'Đời bố mẹ', 'Đời anh chị em', 'Đời con', 'Đời cháu', 'Đời chắt'];
const DOI_SO = { 'Đời cụ': 3, 'Đời ông bà': 2, 'Đời bố mẹ': 1, 'Đời anh chị em': 0, 'Đời con': -1, 'Đời cháu': -2, 'Đời chắt': -3 };
export const doiTen = (g) => DOI.find((d) => DOI_SO[d] === g) || (g > 3 ? 'Đời cụ' : 'Đời chắt');

// ---------------- Từ điển quan hệ: chữ → các bước từ B tới A ([loại, giới của người tới, lớn/nhỏ]) ----------------
const U = (g = '') => ['U', g], D = (g = '') => ['D', g], W = (g = '') => ['W', g], S = (g = '', o = '') => ['S', g, o];
const TU = {
  'bố': [U('M')], 'cha': [U('M')], 'ba': [U('M')], 'bố đẻ': [U('M')], 'bố nuôi': [U('M')], 'cha nuôi': [U('M')], 'bố dượng': [U('M')],
  'mẹ': [U('F')], 'má': [U('F')], 'mẹ đẻ': [U('F')], 'mẹ nuôi': [U('F')], 'mẹ kế': [U('F')],
  'bố vợ': [W('F'), U('M')], 'mẹ vợ': [W('F'), U('F')], 'bố chồng': [W('M'), U('M')], 'mẹ chồng': [W('M'), U('F')],
  'con': [D()], 'con nuôi': [D()], 'con trai': [D('M')], 'con gái': [D('F')], 'con dâu': [D('M'), W('F')], 'con rể': [D('F'), W('M')],
  'vợ': [W('F')], 'chồng': [W('M')],
  'anh': [S('M', 'e')], 'anh trai': [S('M', 'e')], 'anh ruột': [S('M', 'e')], 'chị': [S('F', 'e')], 'chị gái': [S('F', 'e')], 'chị ruột': [S('F', 'e')],
  'em': [S('', 'y')], 'em ruột': [S('', 'y')], 'em trai': [S('M', 'y')], 'em gái': [S('F', 'y')], 'anh em': [S()], 'chị em': [S()],
  'chị dâu': [S('M', 'e'), W('F')], 'anh rể': [S('F', 'e'), W('M')], 'em dâu': [S('M', 'y'), W('F')], 'em rể': [S('F', 'y'), W('M')],
  'anh vợ': [W('F'), S('M', 'e')], 'chị vợ': [W('F'), S('F', 'e')], 'em vợ': [W('F'), S('', 'y')],
  'anh chồng': [W('M'), S('M', 'e')], 'chị chồng': [W('M'), S('F', 'e')], 'em chồng': [W('M'), S('', 'y')],
  'ông': [U(), U('M')], 'bà': [U(), U('F')], 'ông nội': [U('M'), U('M')], 'bà nội': [U('M'), U('F')], 'ông ngoại': [U('F'), U('M')], 'bà ngoại': [U('F'), U('F')],
  'cụ': [U(), U(), U()], 'cụ ông': [U(), U(), U('M')], 'cụ bà': [U(), U(), U('F')], 'cụ nội': [U('M'), U(), U()], 'cụ ngoại': [U('F'), U(), U()],
  'bác': [U(), S('', 'e')], 'bác trai': [U(), S('M', 'e')], 'bác gái': [U(), S('M', 'e'), W('F')], 'bá': [U(), S('M', 'e'), W('F')],
  'chú': [U('M'), S('M', 'y')], 'thím': [U('M'), S('M', 'y'), W('F')], 'cô': [U('M'), S('F', 'y')], 'dượng': [U(), S('F', 'y'), W('M')], 'chú dượng': [U(), S('F', 'y'), W('M')],
  'cậu': [U('F'), S('M', 'y')], 'mợ': [U('F'), S('M', 'y'), W('F')], 'dì': [U('F'), S('F', 'y')],
  'anh họ': [U(), S('', 'e'), D('M')], 'chị họ': [U(), S('', 'e'), D('F')], 'em họ': [U(), S('', 'y'), D()],
  'con bác': [U(), S('', 'e'), D()], 'anh con bác': [U(), S('', 'e'), D('M')], 'chị con bác': [U(), S('', 'e'), D('F')],
  'con chú': [U('M'), S('M', 'y'), D()], 'em con chú': [U('M'), S('M', 'y'), D()], 'con cô': [U('M'), S('F', 'y'), D()], 'em con cô': [U('M'), S('F', 'y'), D()],
  'con cậu': [U('F'), S('M', 'y'), D()], 'em con cậu': [U('F'), S('M', 'y'), D()], 'con dì': [U('F'), S('F', 'y'), D()], 'em con dì': [U('F'), S('F', 'y'), D()],
  'cháu nội': [D('M'), D()], 'cháu ngoại': [D('F'), D()], 'chắt': [D(), D(), D()]
};
/** Gợi ý khi gõ quan hệ. */
export const TU_GOI_Y = Object.keys(TU);
/** Chữ quan hệ → các bước (null = không rõ, vd "cháu" trơn, "bạn"). Bỏ dần chữ đuôi: "bác cả", "chú út", "anh thứ hai". */
export function tuQuanHe(la) {
  let k = String(la || '').normalize('NFC').toLowerCase().replace(/[.,;:()]/g, ' ').replace(/\s+/g, ' ').trim();
  while (k) {
    if (TU[k]) return TU[k];
    const i = k.lastIndexOf(' '); if (i < 0) return null;
    k = k.slice(0, i);
  }
  return null;
}
// Giữ cho chỗ cũ: chữ → số đời A hơn B; bên khi nối thẳng với anh.
export function doLech(la) { const st = tuQuanHe(la); return st ? st.filter((s) => s[0] === 'U').length - st.filter((s) => s[0] === 'D').length : null; }
export function benTu(la) { const st = tuQuanHe(la); return st ? benCua(st.map(([t, g]) => ({ t, g })), 'M') : ''; }

// ---------------- Đồ thị họ hàng ----------------
const INV = { U: 'D', D: 'U', W: 'W', S: 'S' }, INV_O = { e: 'y', y: 'e', '': '' };
const gioiCua = (p) => (p?.gioi_tinh === 'Nam' ? 'M' : p?.gioi_tinh === 'Nữ' ? 'F' : '');
const namCua = (p) => +(p?.nam_sinh || String(p?.ngay_sinh || '').slice(0, 4)) || 0;

/** Dựng đồ thị một lần; trả về hàm tìm đường và đọc xưng hô giữa hai người bất kỳ. */
export function hoHang(people, rels) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const goiY = new Map(); // giới suy ra từ chữ quan hệ khi hồ sơ chưa ghi
  const edges = new Map();
  const add = (a, e) => { if (!edges.has(a)) edges.set(a, []); edges.get(a).push(e); };
  const ok = rels.filter((r) => !r.archived && byId.has(r.nguoi_id) && byId.has(r.voi_id) && r.nguoi_id !== r.voi_id)
    .map((r) => ({ r, st: tuQuanHe(r.la) })).filter((x) => x.st);
  ok.forEach(({ r, st }) => { const g = st[st.length - 1][1]; if (g && !goiY.has(r.nguoi_id)) goiY.set(r.nguoi_id, g); });
  const G = (id) => gioiCua(byId.get(id)) || goiY.get(id) || '';
  ok.forEach(({ r, st }) => {
    const A = r.nguoi_id, B = r.voi_id, n = st.length;
    // B → A
    add(B, { to: A, steps: st.map(([t, g, o], i) => ({ t, g: i === n - 1 ? G(A) || g : g, o: o || '', id: i === n - 1 ? A : null })) });
    // A → B: đảo ngược; giới của điểm tới là giới của điểm đứng trước nó ở chiều thuận
    const gs = [G(B), ...st.map(([, g]) => g)];
    const back = [];
    for (let i = n - 1; i >= 0; i--) back.push({ t: INV[st[i][0]], g: gs[i], o: INV_O[st[i][2] || ''], id: i === 0 ? B : null });
    add(A, { to: B, steps: back });
  });
  const cache = new Map();
  /** Đường ngắn nhất (theo số bước cơ bản) từ một người tới mọi người: Map id → bước (đã rút gọn). */
  const tu = (egoId) => {
    if (cache.has(egoId)) return cache.get(egoId);
    const dist = new Map([[egoId, 0]]), path = new Map([[egoId, []]]), q = [egoId];
    while (q.length) {
      q.sort((a, b) => dist.get(a) - dist.get(b));
      const cur = q.shift();
      for (const e of edges.get(cur) || []) {
        const d = dist.get(cur) + e.steps.length;
        if (dist.has(e.to) && dist.get(e.to) <= d) continue;
        dist.set(e.to, d); path.set(e.to, [...path.get(cur), ...e.steps]);
        if (!q.includes(e.to)) q.push(e.to);
      }
    }
    const out = new Map();
    path.forEach((st, id) => { if (id !== egoId) out.set(id, rutGon(st, egoId, byId)); });
    cache.set(egoId, out);
    return out;
  };
  return {
    G,
    tu,
    /** Đường từ a tới b (b là gì của a), null nếu chưa nối tới. */
    duong: (a, b) => tu(a).get(b) || null,
    /** a gọi b là gì. */
    goi: (a, b) => { const st = tu(a).get(b); return st ? xungHo(st, G(a) || 'M') : null; }
  };
}

/** Rút gọn: lên rồi xuống = anh chị em; xuống rồi lên = vợ/chồng; anh của anh = anh; quay về chính mình thì bỏ. Điền lớn/nhỏ theo năm sinh. */
function rutGon(st, egoId, byId) {
  const s = st.map((x) => ({ ...x }));
  const idAt = (i) => (i < 0 ? egoId : s[i].id);
  const nam = (id) => namCua(byId.get(id));
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], b = s[i + 1], k = a.t + b.t;
      if (!['UD', 'SS', 'DU', 'WW'].includes(k)) continue;
      const from = idAt(i - 1), to = b.id;
      if (from && to && from === to) { s.splice(i, 2); changed = true; break; }
      if (k === 'WW') continue;
      const t = k === 'DU' ? 'W' : 'S';
      let o = '';
      if (k === 'SS' && a.o && a.o === b.o) o = a.o;
      if (t === 'S' && !o && nam(from) && nam(to) && nam(from) !== nam(to)) o = nam(to) < nam(from) ? 'e' : 'y';
      s.splice(i, 2, { t, g: b.g, o, id: to }); changed = true; break;
    }
  }
  s.forEach((x, i) => {
    if (x.t !== 'S' || x.o) return;
    const ya = nam(idAt(i - 1)), yb = nam(x.id);
    if (ya && yb && ya !== yb) x.o = yb < ya ? 'e' : 'y';
  });
  return s;
}

/** Bên của một đường (nhìn từ anh). */
function benCua(st, egoG) {
  if (!st.length) return '';
  const a = st[0];
  if (a.t === 'U') return a.g === 'M' ? 'Nội' : a.g === 'F' ? 'Ngoại' : '';
  if (a.t === 'W') return egoG === 'F' ? 'Bên chồng' : 'Bên vợ';
  return 'Nhà mình';
}

/** Đọc cách gọi (miền Bắc) từ các bước. egoG: giới người gọi. Trả { ten, ro } — ro=false khi chỉ tả theo chuỗi. */
export function xungHo(st, egoG = 'M') {
  const k = st.map((s) => s.t).join('');
  const gT = st.length ? st[st.length - 1].g : egoG;
  const MF = (m, f, u) => (gT === 'M' ? m : gT === 'F' ? f : u);
  const noi = st[0]?.t === 'U' ? (st[0].g === 'M' ? 'nội' : st[0].g === 'F' ? 'ngoại' : '') : '';
  const benVo = egoG === 'F' ? 'chồng' : 'vợ';
  const re = (t) => ({ ten: t, ro: true });
  const sib = st[1], ol = sib?.o;
  const paternal = st[0]?.g !== 'F';
  switch (k) {
    case '': return re('bản thân');
    case 'U': return re(MF('bố', 'mẹ', 'bố/mẹ'));
    case 'UU': return re(MF('ông', 'bà', 'ông/bà') + (noi ? ' ' + noi : ''));
    case 'UUU': return re('cụ' + MF(' ông', ' bà', '') + (noi ? ' ' + noi : ''));
    case 'UUS': case 'UUSW': return re(MF('ông', 'bà', 'ông/bà') + (noi ? ' (bên ' + noi + ')' : ''));
    case 'US':
      if (ol === 'e') return re(MF('bác', 'bác (gái)', 'bác'));
      if (ol === 'y') return re(paternal ? MF('chú', 'cô', 'chú/cô') : MF('cậu', 'dì', 'cậu/dì'));
      return re(paternal ? MF('chú/bác', 'cô/bác', 'chú/bác') : MF('cậu/bác', 'dì/bác', 'cậu/dì'));
    case 'USW':
      if (ol === 'e') return re(MF('bác (trai)', 'bác gái (bá)', 'bác'));
      if (sib.g === 'M') return re(paternal ? 'thím' : 'mợ');
      if (sib.g === 'F') return re('chú (dượng)');
      return re(MF('chú (dượng)', paternal ? 'thím' : 'mợ', 'chú/thím'));
    case 'USD': case 'USDW': case 'USDD': {
      const nhanh = ol === 'e' ? 'con bác'
        : ol === 'y' ? (paternal ? (sib.g === 'F' ? 'con cô' : sib.g === 'M' ? 'con chú' : 'con chú/cô') : (sib.g === 'F' ? 'con dì' : sib.g === 'M' ? 'con cậu' : 'con cậu/dì'))
          : 'anh em họ';
      if (k === 'USDD') return re('cháu họ');
      if (k === 'USDW') return re((ol === 'e' ? MF('anh rể họ', 'chị dâu họ', 'anh/chị họ') : MF('em rể họ', 'em dâu họ', 'em họ')) + ` (${nhanh})`);
      return re((ol === 'e' ? MF('anh họ', 'chị họ', 'anh/chị họ') : ol === 'y' ? 'em họ' : 'anh/chị/em họ') + ` (${nhanh})`);
    }
    case 'S': return re(st[0].o === 'e' ? MF('anh trai', 'chị gái', 'anh/chị') : st[0].o === 'y' ? MF('em trai', 'em gái', 'em') : MF('anh/em trai', 'chị/em gái', 'anh chị em'));
    case 'SW': {
      const o = st[0].o;
      if (st[0].g === 'M' || gT === 'F') return re(o === 'e' ? 'chị dâu' : o === 'y' ? 'em dâu' : 'chị/em dâu');
      return re(o === 'e' ? 'anh rể' : o === 'y' ? 'em rể' : 'anh/em rể');
    }
    case 'SD': return re(MF('cháu (trai)', 'cháu (gái)', 'cháu') + ` (con ${st[0].o === 'e' ? (st[0].g === 'F' ? 'chị' : 'anh') : 'em'})`);
    case 'SDD': case 'SWD': return re('cháu');
    case 'W': return re(MF('chồng', 'vợ', 'vợ/chồng'));
    case 'WU': return re(MF('bố ' + benVo, 'mẹ ' + benVo, 'bố/mẹ ' + benVo));
    case 'WUU': return re(MF('ông', 'bà', 'ông/bà') + ' bên ' + benVo);
    case 'WS': return re((st[1].o === 'e' ? MF('anh', 'chị', 'anh/chị') : st[1].o === 'y' ? 'em' : 'anh/chị/em') + ' ' + benVo);
    case 'WSW':
      if (egoG !== 'F' && gT === 'M') return re((st[1].o === 'e' ? 'anh' : st[1].o === 'y' ? 'em' : 'anh/em') + ' cọc chèo');
      if (egoG === 'F' && gT === 'F') return re((st[1].o === 'e' ? 'chị' : st[1].o === 'y' ? 'em' : 'chị/em') + ' dâu (chị em bạn dâu)');
      break;
    case 'WSD': return re('cháu (bên ' + benVo + ')');
    case 'D': return re(MF('con trai', 'con gái', 'con'));
    case 'DW': return re(MF('con rể', 'con dâu', 'con dâu/rể'));
    case 'DD': return re('cháu' + (st[0].g === 'M' ? ' nội' : st[0].g === 'F' ? ' ngoại' : ''));
    case 'DDD': return re('chắt');
    case 'UW': return re(MF('bố dượng', 'mẹ kế', 'bố/mẹ'));
  }
  // Không có tên gọi sẵn: tả theo chuỗi, vd "vợ của em của bố"
  const tu = (s) => (s.t === 'U' ? (s.g === 'F' ? 'mẹ' : s.g === 'M' ? 'bố' : 'bố/mẹ') : s.t === 'D' ? 'con' : s.t === 'W' ? (s.g === 'M' ? 'chồng' : s.g === 'F' ? 'vợ' : 'vợ/chồng') : s.o === 'e' ? (s.g === 'F' ? 'chị' : 'anh') : 'em');
  return { ten: st.map(tu).reverse().join(' của '), ro: false };
}

/**
 * Xếp người thân theo bên và đời, nhìn từ anh. people: hồ sơ nguoi; rels: quan_he; toiId: id hồ sơ Bản thân.
 * Trả Map id → { ben, doi, tu: 'ghi' | 'suy' | '', xung (anh gọi là gì) }.
 */
export function xepGiaDinh(people, rels, toiId, hh = hoHang(people, rels)) {
  const out = new Map();
  const tuToi = toiId ? hh.tu(toiId) : new Map();
  const egoG = (toiId && hh.G(toiId)) || 'M';
  people.forEach((p) => {
    if (p.id === toiId) return;
    const st = tuToi.get(p.id);
    if (!(p.quan_he === 'Gia đình' || p.quan_he === 'Họ hàng' || p.ben || p.doi || st)) return;
    const ghiDoi = p.doi && DOI_SO[p.doi] !== undefined ? DOI_SO[p.doi] : null;
    const doi = ghiDoi !== null ? ghiDoi : st ? st.filter((s) => s.t === 'U').length - st.filter((s) => s.t === 'D').length : null;
    const ben = p.ben || (st ? benCua(st, egoG) : '');
    out.set(p.id, { ben, doi, tu: p.ben || p.doi ? 'ghi' : st ? 'suy' : '', xung: p.xung_ho || (st ? xungHo(st, egoG).ten : '') });
  });
  return out;
}

/**
 * X là gì của những người thân khác (gần, tối đa maxBuoc bước): [{ ten: 'chị dâu', ids: [...] }].
 * Ví dụ: vợ bác cả → chị dâu của bố, bác hai, bác ba.
 */
export function laGiCua(people, rels, xId, { maxBuoc = 2, hh = hoHang(people, rels) } = {}) {
  const nhom = new Map();
  people.forEach((y) => {
    if (y.id === xId) return;
    const st = hh.duong(y.id, xId);
    if (!st || !st.length || st.length > maxBuoc) return;
    const x = xungHo(st, hh.G(y.id) || 'M');
    if (!x.ro) return;
    if (!nhom.has(x.ten)) nhom.set(x.ten, []);
    nhom.get(x.ten).push(y.id);
  });
  return [...nhom.entries()].map(([ten, ids]) => ({ ten, ids })).sort((a, b) => b.ids.length - a.ids.length);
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
