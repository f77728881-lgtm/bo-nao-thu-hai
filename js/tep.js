// Tệp xuất/nhập: gói zip và ghi chú Markdown. Thuần tính toán, không đụng màn hình (thử được bằng tests/tep_test.mjs).

// ---------------- Zip (không nén: ảnh vốn đã nén, chữ thì nhỏ) ----------------
let bang = null;
export function crc32(u8) {
  if (!bang) { bang = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; bang[i] = c >>> 0; } }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = bang[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const so = (n, bytes) => { const a = []; for (let i = 0; i < bytes; i++) a.push(Math.floor(n / 2 ** (8 * i)) & 255); return a; };

/** ds: [{ ten, du_lieu: Uint8Array }] → các mảnh Uint8Array nối lại thành tệp .zip. */
export function taoZip(ds, luc = new Date()) {
  const gio = (luc.getHours() << 11) | (luc.getMinutes() << 5) | (luc.getSeconds() >> 1), ngay = ((luc.getFullYear() - 1980) << 9) | ((luc.getMonth() + 1) << 5) | luc.getDate();
  const ra = [], muc = []; let vt = 0;
  for (const { ten, du_lieu } of ds) {
    const t = new TextEncoder().encode(ten), crc = crc32(du_lieu);
    const chung = [...so(20, 2), ...so(0x0800, 2), 0, 0, ...so(gio, 2), ...so(ngay, 2), ...so(crc, 4), ...so(du_lieu.length, 4), ...so(du_lieu.length, 4), ...so(t.length, 2), 0, 0];
    const dau = Uint8Array.from([0x50, 0x4B, 3, 4, ...chung, ...t]);
    muc.push(Uint8Array.from([0x50, 0x4B, 1, 2, ...so(20, 2), ...chung, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...so(vt, 4), ...t]));
    ra.push(dau, du_lieu); vt += dau.length + du_lieu.length;
  }
  const dai = muc.reduce((s, m) => s + m.length, 0);
  return [...ra, ...muc, Uint8Array.from([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...so(ds.length, 2), ...so(ds.length, 2), ...so(dai, 4), ...so(vt, 4), 0, 0])];
}

/** Đọc danh sách tệp trong .zip. giaiNen(u8) dùng cho tệp nén kiểu deflate (zip do máy khác tạo). */
export async function docZip(u8, giaiNen) {
  const n = (p, b) => { let v = 0; for (let i = 0; i < b; i++) v += u8[p + i] * 2 ** (8 * i); return v; };
  let cuoi = u8.length - 22;
  while (cuoi >= 0 && n(cuoi, 4) !== 0x06054B50) cuoi--;
  if (cuoi < 0) throw new Error('Tệp zip hỏng hoặc chưa tải đủ.');
  const ra = []; let p = n(cuoi + 16, 4);
  for (let i = n(cuoi + 10, 2); i > 0; i--) {
    if (n(p, 4) !== 0x02014B50) throw new Error('Tệp zip hỏng.');
    const kieu = n(p + 10, 2), dai = n(p + 20, 4), lt = n(p + 28, 2), ten = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + lt)), o = n(p + 42, 4);
    p += 46 + lt + n(p + 30, 2) + n(p + 32, 2);
    if (ten.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(ten)) continue;
    const dau = o + 30 + n(o + 26, 2) + n(o + 28, 2), khoi = u8.subarray(dau, dau + dai);
    if (kieu !== 0 && kieu !== 8) throw new Error('Kiểu nén của tệp zip này chưa đọc được.');
    ra.push({ ten, lay: async () => (kieu === 0 ? khoi : giaiNen(khoi)) });
  }
  return ra;
}

// ---------------- Ghi chú ↔ Markdown ----------------
const BO = new Set(['noi_dung', '_pending', 'cal_event_id', 'cal_lich', 'cal_pending']);
const rong = (v) => v === '' || v === null || v === undefined || v === false || (Array.isArray(v) && !v.length);

/** Ghi chú → tệp .md: phần đầu giữa hai dòng --- là các trường (YAML), dưới là nguyên văn nội dung. them: tên dự án, lĩnh vực để đọc cho dễ. */
export function raMd(n, them = {}) {
  const dong = Object.entries({ ...n, ...them }).filter(([k, v]) => !BO.has(k) && !rong(v)).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  return `---\n${dong.join('\n')}\n---\n\n${n.noi_dung || ''}`;
}

/** Mã cố định suy từ nội dung: nhập lại đúng tệp cũ thì không tạo thêm bản nữa. */
export function maTu(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 'md' + (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0');
}

const giaTri = (s) => {
  s = s.trim();
  try { return JSON.parse(s); } catch { /* không phải JSON: YAML viết tay */ }
  if (/^\[.*\]$/.test(s)) return s.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  return s.replace(/^["']|["']$/g, '');
};

/** Tệp .md (của app, Obsidian, Notion…) → bản ghi ghi_chu. */
export function tuMd(duong, text) {
  const m = String(text).match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n(?:\r?\n)?|$)([\s\S]*)$/);
  const dau = {};
  if (m) {
    let khoa = '';
    m[1].split(/\r?\n/).forEach((l) => {
      const li = l.match(/^\s*-\s+(.*)$/), kv = l.match(/^([\p{L}\p{N}_ -]+?):(?:\s+(.*))?$/u);
      if (li && khoa) { if (!Array.isArray(dau[khoa])) dau[khoa] = []; dau[khoa].push(String(giaTri(li[1]))); }
      else if (kv) { khoa = kv[1].trim(); dau[khoa] = kv[2] === undefined ? '' : giaTri(kv[2]); }
    });
  }
  const noi_dung = (m ? m[2] : String(text).replace(/^\uFEFF/, ''));
  if (/^GC-/.test(String(dau.id || ''))) { const { du_an, linh_vuc, ...rec } = dau; return { ...rec, noi_dung }; }
  const ten = duong.split('/').pop().replace(/\.(md|markdown|txt)$/i, '');
  const the = [].concat(dau.tags || dau.tag || dau.nhan || []).flatMap((x) => String(x).split(',')).map((x) => x.trim().replace(/^#/, '')).filter(Boolean);
  const rec = { id: maTu(duong + '\n' + text), tieu_de: String(dau.title || dau.tieu_de || ten).slice(0, 300), noi_dung, nhan: ['#0_Inbox', ...the] };
  const ngay = new Date(dau.created || dau.date || dau.created_at || NaN);
  if (!isNaN(ngay)) rec.created_at = ngay.toISOString();
  if (/^https?:\/\//.test(String(dau.url || dau.source || ''))) rec.url = String(dau.url || dau.source);
  return rec;
}

/** Tên tệp an toàn trên Windows, Mac, Android; trùng thì thêm số. daCo: Set tên đã dùng. */
export function tenTep(thuMuc, ten, duoi, daCo) {
  const sach = (s) => String(s || '').replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '');
  const goc = [...thuMuc.map(sach).filter(Boolean), sach([...String(ten || '')].slice(0, 80).join('')) || 'Không tiêu đề'].join('/');
  let t = goc + duoi, i = 2;
  while (daCo.has(t.toLowerCase())) t = `${goc} (${i++})${duoi}`;
  daCo.add(t.toLowerCase());
  return t;
}

/** Nội dung JSON (bản xuất của app, hoặc bản sao lưu thô kiểu { tables }) → [{ bang, rec }]. */
export function tuJson(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('Tệp không phải JSON hoặc bị cắt dở.'); }
  j = j && j.data && !j.bang ? j.data : j;
  const bang = j && (j.bang || j.tables);
  if (!bang || typeof bang !== 'object') throw new Error('Tệp này không phải bản xuất của Bộ não thứ hai.');
  return Object.entries(bang).flatMap(([t, ds]) => (Array.isArray(ds) ? ds.filter((r) => r && r.id).map((rec) => ({ bang: t, rec })) : []));
}

/** Chia lượt gửi: tối đa n bản ghi và ~1 triệu ký tự mỗi lượt. */
export function chiaLuot(rows, n = 200, toiDa = 1e6) {
  const ra = []; let cur = [], dai = 0;
  rows.forEach((r) => {
    const d = JSON.stringify(r).length;
    if (cur.length && (cur.length >= n || dai + d > toiDa)) { ra.push(cur); cur = []; dai = 0; }
    cur.push(r); dai += d;
  });
  if (cur.length) ra.push(cur);
  return ra;
}
