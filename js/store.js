// Kho dữ liệu trên máy: bản sao toàn bộ dữ liệu (IndexedDB), đồng bộ phần thay đổi, hàng đợi ghi khi mất mạng.
import { call, isDemo, ApiError } from './api.js';
import { fold } from './util.js';
import { doiMaNhap } from './nhap.js';

const DB_NAME = isDemo() ? 'bnth-demo' : 'bnth';
const TABLES = ['linh_vuc', 'du_an', 'viec', 'van_ban', 'don_vi', 'theo_doi_dv', 'su_kien', 'ghi_chu', 'dia_diem', 'check_in', 'nguoi', 'quan_he', 'ghi_nho', 'tuong_tac', 'qua_trinh', 'inbox', 'chuyen_di', 'nhat_ky_chuyen_di', 'thoi_quen', 'diem_danh', 'lo_trinh', 'buoi_hoc', 'nhat_ky_ngay', 'the_hoc', 'on_tuan', 'sach', 'phien_doc', 'muc_tieu_doc', 'gia_thi_truong', 'tai_khoan', 'danh_muc', 'ngan_sach_thang', 'giao_dich', 'lich_con'];

const state = {
  tables: Object.fromEntries(TABLES.map((t) => [t, new Map()])),
  schema: null,
  since: '',
  failed: [],          // thay đổi bị máy chủ từ chối: giữ lại để mở ra sửa, không mất chữ đã gõ
  outbox: [],          // [{ k, at, op: 'create'|'update'|'archive'|'restore', table, id, data, tmpId, daGui }]: mọi thay đổi vào đây TRƯỚC rồi mới gửi
  lastSync: 0,
  syncing: false,
  online: navigator.onLine,
  luuLoi: false,       // máy không cất được dữ liệu (hết chỗ…): báo ngay thay vì im lặng
  error: null
};

const subs = new Set();
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
const emit = () => subs.forEach((fn) => fn(state));

// ---------------- IndexedDB ----------------
// Dùng chung một kết nối để các lần ghi giữ đúng thứ tự. Kết nối bị hệ điều hành đóng thì mở lại.
let dbP = null;
function idb() {
  if (!dbP) {
    dbP = new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { r.result.onclose = () => { dbP = null; }; resolve(r.result); };
      r.onerror = () => reject(r.error);
    });
    dbP.catch(() => { dbP = null; });
  }
  return dbP;
}
async function giaoDich(mode, fn, lai = true) {
  const db = await idb();
  let tx;
  try { tx = db.transaction('kv', mode); } catch (e) { dbP = null; if (lai) return giaoDich(mode, fn, false); throw e; }
  return new Promise((res, rej) => {
    const q = fn(tx.objectStore('kv'));
    tx.oncomplete = () => res(q && q.result);
    tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('Máy không ghi được dữ liệu.'));
  });
}
const idbGet = (key) => giaoDich('readonly', (o) => o.get(key));
/** Ghi xuống máy; lỗi thì bật cờ luuLoi để thanh trạng thái báo cho người dùng. */
function ghi(fn) {
  return giaoDich('readwrite', fn).then(() => { if (state.luuLoi) { state.luuLoi = false; emit(); } return true; },
    () => { if (!state.luuLoi) { state.luuLoi = true; emit(); } return false; });
}

let saveTimer = null;
function persistNow() {
  clearTimeout(saveTimer); saveTimer = null;
  const tables = Object.fromEntries(TABLES.map((t) => [t, [...state.tables[t].values()]]));
  return ghi((o) => o.put({ tables, schema: state.schema, schemaAt: state.schemaAt, since: state.since, outbox: [], failed: state.failed, lastSync: state.lastSync }, 'state'));
}
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(persistNow, 300); }

// Hàng chờ gửi: mỗi thay đổi một khóa riêng "ob:<mã>", ghi xong trước khi gọi mạng (hai cửa sổ không đè lên nhau).
const OB = 'ob:';
const catOp = (op) => ghi((o) => o.put(op, OB + op.k));
const boOp = (op) => ghi((o) => o.delete(OB + op.k));
let dem = 0;
function maMoi() {
  const a = new Uint32Array(3); crypto.getRandomValues(a);
  return Date.now().toString(36) + (dem++ % 1296).toString(36).padStart(2, '0') + [...a].map((x) => x.toString(36).padStart(7, '0')).join('').slice(0, 14);
}

// ---------------- Đọc ----------------
export const getState = () => state;
export const schema = () => state.schema;

export function all(table, { archived = false } = {}) {
  const out = [];
  for (const r of (state.tables[table] || []).values()) if (archived || !r.archived) out.push(r);
  return out;
}
export const get = (table, id) => state.tables[table]?.get(id) || state.tables[table]?.get(tmpMap.get(id)) || null;

export function titleOf(table, rec) {
  if (!rec) return '';
  const f = state.schema?.[table]?.title || 'ten';
  return rec[f] || '(không tiêu đề)';
}

// ---------------- Khởi động + đồng bộ ----------------
export async function init() {
  // Bản demo tạo dữ liệu mới mỗi lần mở: không dùng bản sao cũ.
  const saved = isDemo() ? null : await idbGet('state');
  if (saved) {
    TABLES.forEach((t) => ((saved.tables || {})[t] || []).forEach((r) => state.tables[t].set(r.id, r)));
    state.schema = saved.schema; state.schemaAt = saved.schemaAt || 0; state.since = saved.since || ''; state.failed = saved.failed || []; state.lastSync = saved.lastSync || 0;
  }
  if (!isDemo()) {
    await napHangCho(saved);
    navigator.storage?.persist?.().catch(() => {}); // xin trình duyệt đừng tự dọn dữ liệu của app
  }
  // App sắp bị ẩn/tắt: ghi ngay phần đang hẹn giờ lưu.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveTimer) persistNow(); });
  window.addEventListener('online', () => { state.online = true; emit(); sync(); });
  window.addEventListener('offline', () => { state.online = false; emit(); });
  emit();
}

/** Nạp hàng chờ của lần mở trước; dựng lại phần hiển thị nếu app bị tắt trước khi kịp lưu bản sao. */
async function napHangCho(saved) {
  const ops = (await giaoDich('readonly', (o) => o.getAll(IDBKeyRange.bound(OB, OB + '\uffff'))).catch(() => null)) || [];
  // Hàng chờ kiểu cũ (nằm chung trong "state"): chuyển sang khóa riêng, mã cố định để không nhân đôi.
  for (const [i, o] of ((saved && saved.outbox) || []).entries()) {
    const k = 'cu' + (o.tmpId || o.op + (o.id || '')).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24).padEnd(12, '0') + i;
    if (ops.some((x) => x.k === k)) continue;
    const op = { ...o, k, at: i }; ops.push(op); await catOp(op);
  }
  state.outbox = ops.sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : 1));
  state.outbox.forEach((o) => {
    const T = state.tables[o.table]; if (!T) return;
    if (o.op === 'create' && !T.has(o.tmpId)) T.set(o.tmpId, banTam(o.data, o.tmpId, o.luc));
  });
  state.outbox.forEach((o) => { const T = state.tables[o.table], c = T?.get(o.id); if (c) T.set(o.id, apOp(c, o)); });
  moCoi = [];
  TABLES.forEach((t) => state.tables[t].forEach((rec, id) => { if (id.startsWith('tmp-') && !state.outbox.some((o) => o.tmpId === id)) moCoi.push([t, id]); }));
  if (saved && saved.outbox && saved.outbox.length) persistNow();
}

// Bản ghi tạm mồ côi (bản cũ của app bị tắt giữa lúc gửi): sau khi đồng bộ, đã có trên máy chủ thì gỡ, chưa có thì đưa vào "chưa lưu được".
let moCoi = [];
function xuLyMoCoi() {
  const ds = moCoi; moCoi = [];
  ds.forEach(([t, id]) => {
    const { id: _i, created_at: _c, updated_at: _u, archived: _a, _pending, ...data } = state.tables[t].get(id) || {};
    if (!Object.keys(data).length) return;
    const giong = (r) => !r.id.startsWith('tmp-') && ['ten', 'tieu_de', 'noi_dung', 'so_hieu', 'ngay'].every((k) => (data[k] || '') === (r[k] || ''));
    if (![...state.tables[t].values()].some(giong)) keepFailed({ op: 'create', table: t, data }, { message: 'Lần trước app bị tắt khi đang gửi, máy chủ chưa có bản ghi này' });
    state.tables[t].delete(id);
  });
  if (ds.length) persistNow();
}

let syncStarted = 0;
export async function sync() {
  if (state.syncing && Date.now() - syncStarted < 60000) return;
  syncStarted = Date.now();
  state.syncing = true; state.error = null; emit();
  try {
    await flushOutbox();
    // Lược đồ: tải lại khi máy chủ có bảng mới (app cài từ trước) hoặc đã quá 1 ngày.
    if (!state.schema || TABLES.some((t) => !state.schema[t]) || Date.now() - (state.schemaAt || 0) > 864e5) {
      state.schema = await call('schema'); state.schemaAt = Date.now();
    }
    const res = await call('sync', { since: state.since });
    for (const t of Object.keys(res.tables)) {
      if (!state.tables[t]) continue;
      for (const r of res.tables[t]) {
        const cur = state.tables[t].get(r.id);
        if (!cur || !cur.updated_at || cur.updated_at <= r.updated_at) state.tables[t].set(r.id, phuCho(t, r));
      }
    }
    state.since = res.server_time;
    state.lastSync = Date.now();
    state.online = true; // vừa nói chuyện được với máy chủ
    if (moCoi.length) xuLyMoCoi();
    persist();
  } catch (e) {
    state.error = e;
    if (e.code === 'MAT_MANG') state.online = false;
  } finally {
    state.syncing = false;
    emit();
  }
}

// ---------------- Ghi ----------------
let tmpSeq = 0;
export const tmpMap = new Map(); // mã tạm → mã thật (trong lần mở app này)
const that = (v) => (typeof v === 'string' && tmpMap.has(v) ? tmpMap.get(v) : Array.isArray(v) ? v.map(that) : v);
const thatData = (d) => Object.fromEntries(Object.entries(d || {}).map(([k, v]) => [k, that(v)]));

const banTam = (data, tmpId, luc) => ({ ...data, id: tmpId, created_at: luc, updated_at: luc, archived: false, _pending: true });
const apOp = (rec, o) => (o.op === 'update' ? { ...rec, ...o.data, _pending: true } : o.op === 'archive' ? { ...rec, archived: true, _pending: true } : o.op === 'restore' ? { ...rec, archived: false, _pending: true } : rec);
/** Bản từ máy chủ + các thay đổi còn chờ gửi của chính bản ghi đó (để màn hình không lùi về chữ cũ). */
const phuCho = (table, rec, tru) => state.outbox.reduce((r, o) => (o !== tru && o.table === table && o.id === rec.id ? apOp(r, o) : r), rec);

function taoTam(table, data) {
  const tmpId = `tmp-${Date.now().toString(36)}-${tmpSeq++}`, luc = new Date().toISOString();
  data = thatData(data);
  state.tables[table].set(tmpId, banTam(data, tmpId, luc));
  emit();
  return { op: 'create', table, data, tmpId, luc };
}

/** Tạo bản ghi: hiện ngay trên máy, gửi lên máy chủ (hoặc xếp hàng nếu mất mạng: trả null). */
export async function create(table, data) { return send(taoTam(table, data)); }
/** Như create nhưng luôn trả bản ghi (bản tạm khi đang mất mạng): dùng khi cần id để gắn bản ghi khác ngay. */
export async function createRec(table, data) {
  const op = taoTam(table, data);
  return (await send(op)) || get(table, op.tmpId);
}

export async function update(table, id, data) {
  id = that(id); data = thatData(data);
  const cur = state.tables[table].get(id);
  if (cur) state.tables[table].set(id, { ...cur, ...data, _pending: true });
  emit();
  if (id.startsWith('tmp-')) {
    // Lệnh tạo còn nằm chờ, chưa gửi lần nào: gộp luôn. Đã gửi (hoặc đang gửi) thì xếp lệnh sửa sau nó.
    const q = state.outbox.find((o) => o.op === 'create' && o.tmpId === id);
    if (q && !q.daGui) { Object.assign(q.data, data); catOp(q); persist(); return cur; }
  }
  return send({ op: 'update', table, id, data });
}

function doiLuuTru(op, table, id) {
  id = that(id);
  const cur = state.tables[table].get(id);
  if (cur) state.tables[table].set(id, { ...cur, archived: op === 'archive' });
  emit();
  return send({ op, table, id });
}
export const archive = (table, id) => doiLuuTru('archive', table, id);
export const restore = (table, id) => doiLuuTru('restore', table, id);

/** Lệnh khác (theo dõi đơn vị…): cần mạng, không xếp hàng. Đồng bộ lại sau khi chạy. */
export async function action(name, payload) {
  const res = await call(name, payload);
  await sync();
  return res;
}

const cho = new Map(); // mã lệnh → { ok, loi } của nơi đang chờ kết quả
let atCuoi = 0;
/** Cất vào hàng chờ trước, rồi gửi lần lượt. Trả bản ghi khi máy chủ nhận, null khi còn phải chờ mạng; ném lỗi khi bị từ chối. */
function send(op) {
  op.k = maMoi(); op.at = atCuoi = Math.max(Date.now(), atCuoi + 1);
  state.outbox.push(op); catOp(op); persist(); emit();
  if (!state.online) { if (navigator.onLine !== false) flushOutbox().then(emit, emit); return Promise.resolve(null); }
  const p = new Promise((ok, loi) => cho.set(op.k, { ok, loi }));
  flushOutbox().catch(() => {});
  return p;
}
const traLoi = (op, kieu, v) => { const c = cho.get(op.k); cho.delete(op.k); c?.[kieu](v); };

async function runOp(op) {
  let res;
  if (op.op === 'create') res = await call('create', { table: op.table, data: op.data, ma_gui: op.k });
  else if (op.op === 'update') res = await call('update', { table: op.table, id: op.id, data: op.data });
  else res = await call(op.op, { table: op.table, id: op.id });
  const rec = res.item;
  if (op.tmpId) {
    state.tables[op.table].delete(op.tmpId);
    tmpMap.set(op.tmpId, rec.id);
    // Các lệnh sau trỏ tới id tạm → đổi sang id thật.
    // …kể cả trường tham chiếu (vd check-in trỏ tới địa điểm vừa tạo khi mất mạng).
    state.outbox.forEach((o) => {
      if (o === op || !JSON.stringify([o.id, o.data]).includes(op.tmpId)) return;
      o.id = that(o.id); if (o.data) o.data = thatData(o.data);
      catOp(o);
    });
    doiMaNhap(op.tmpId, rec.id);
  }
  state.tables[op.table].set(rec.id, phuCho(op.table, rec, op));
  if (res.warning) state.error = new ApiError('CANH_BAO', res.warning);
  if (rec.cal_pending === '1') scheduleCalendarFlush();
  if (res.lien_quan || res.trung) setTimeout(() => sync(), 400); // máy chủ tự tạo/sửa bản ghi liên quan (vd việc từ văn bản)
  return rec;
}

// Máy chủ trả lời ngay khi ghi, còn việc đưa lên Google Calendar được gọi ngầm ngay sau (gom nhiều lần ghi làm một).
let flushTimer = null;
function scheduleCalendarFlush() {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => { call('calendar_flush').catch(() => { /* máy chủ tự thử lại sau 15 phút */ }); }, 1500);
}

function keepFailed(op, e) {
  if (op.op !== 'create' && op.op !== 'update') return;
  state.failed.push({ op: op.op, table: op.table, id: op.id || '', data: op.data || {}, msg: String((e && e.message) || 'Máy chủ từ chối'), at: new Date().toISOString() });
  persistNow();
}
export const failedList = () => state.failed;
export function dropFailed(i) { state.failed.splice(i, 1); persist(); emit(); }

/** Máy chủ từ chối: giữ chữ vào "chưa lưu được", gỡ phần hiện tạm. Lệnh sửa xếp sau một lệnh tạo hỏng thì gộp vào nó. */
function tuChoi(op, e) {
  if (op.tmpId) {
    const sau = state.outbox.filter((o) => o !== op && o.id === op.tmpId);
    sau.forEach((o) => { if (o.op === 'update') op.data = { ...op.data, ...o.data }; });
    state.outbox = state.outbox.filter((o) => !sau.includes(o));
    keepFailed(op, e);
    sau.forEach((o) => { boOp(o); traLoi(o, 'ok', null); });
    state.tables[op.table].delete(op.tmpId);
  } else {
    keepFailed(op, e);
    call('get', { table: op.table, id: op.id }).then((r) => { state.tables[op.table].set(r.item.id, phuCho(op.table, r.item)); persist(); emit(); }).catch(() => {});
  }
  state.error = e;
}

let flushing = null;
async function flushOutbox() {
  if (flushing) return flushing;
  flushing = (async () => {
    while (state.outbox.length) {
      const op = state.outbox[0];
      let rec = null, loi = null;
      try {
        // Chờ máy ghi xong rồi mới gọi mạng (tối đa 0,3 giây, phòng khi bộ nhớ của trình duyệt bị treo).
        if (!op.daGui) { op.daGui = true; await Promise.race([catOp(op), new Promise((r) => setTimeout(r, 300))]); }
        rec = await runOp(op);
        state.online = true;
      } catch (e) {
        // Lỗi tạm (mạng, hết phiên, máy chủ bận/hỏng): giữ nguyên hàng chờ, lần sau gửi lại.
        const tam = e.code === 'MAT_MANG' || e.code === 'CHUA_XAC_THUC' || e.code === 'BAN' || (e.code === 'LOI_MAY_CHU' && (op.hong = (op.hong || 0) + 1) < 5);
        if (tam) {
          if (e.code === 'MAT_MANG') state.online = false;
          persist();
          state.outbox.forEach((o) => traLoi(o, 'ok', null));
          throw e;
        }
        loi = e; tuChoi(op, e);
      }
      state.outbox = state.outbox.filter((o) => o !== op);
      boOp(op); persist(); emit();
      if (loi) traLoi(op, 'loi', loi); else traLoi(op, 'ok', rec);
    }
  })();
  try { await flushing; } finally { flushing = null; }
}

// ---------------- Tìm kiếm trên máy ----------------
// Bản tin (ban_tin) không còn dùng nên không vào tìm kiếm.
const SEARCH_TABLES = ['viec', 'van_ban', 'su_kien', 'ghi_chu', 'dia_diem', 'nguoi', 'ghi_nho', 'du_an', 'inbox', 'don_vi', 'chuyen_di', 'nhat_ky_chuyen_di', 'thoi_quen', 'lo_trinh', 'buoi_hoc', 'the_hoc', 'sach', 'lich_con'];
// Trường "tóm tắt" được cộng điểm cao hơn phần thân (ghi chú: tom_tat, nhãn; người: chức vụ, đơn vị…).
const KEY_FIELDS = ['tom_tat', 'nhan', 'chuc_vu', 'don_vi', 'so_hieu', 'trich_yeu', 'con', 'dia_chi'];
// Bộ nhớ chữ đã bỏ dấu của từng bản ghi: chỉ tính lại khi bản ghi đổi (gõ tìm không phải bỏ dấu lại cả nghìn bản ghi).
// Khóa là chính bản ghi (mỗi lần sửa tạo bản ghi mới) nên sửa khi mất mạng cũng tìm ra ngay, bản cũ tự được dọn.
const foldCache = new WeakMap();
function folded(table, def, r) {
  const c = foldCache.get(r);
  if (c) return c;
  const fields = Object.keys(def.fields).filter((f) => ['text', 'longtext', 'list', 'enum'].includes(def.fields[f].type));
  const val = (f) => (Array.isArray(r[f]) ? r[f].join(' ') : r[f] ?? '');
  const rawAll = fields.map(val).join(' • ');
  const v = { text: fold(rawAll), raw: rawAll.toLowerCase(), title: fold(r[def.title]), rawTitle: String(r[def.title] || '').toLowerCase(),
    key: fold(KEY_FIELDS.filter((f) => def.fields[f]).map(val).join(' • ')) };
  foldCache.set(r, v);
  return v;
}

export function search(q, { limit = 60, tables = SEARCH_TABLES } = {}) {
  const query = fold(q);
  if (!query) return [];
  const tokens = query.split(' ').filter(Boolean);
  const lower = String(q).trim().toLowerCase();
  const hasMarks = lower !== query; // gõ có dấu: ưu tiên khớp đúng dấu ("lâm thao" ≠ "làm thao")
  const recent = new Date(Date.now() - 30 * 864e5).toISOString();
  let hits = [];
  for (const table of tables) {
    const def = state.schema?.[table];
    if (!def || !state.tables[table]) continue;
    for (const r of state.tables[table].values()) {
      if (r.archived) continue;
      const f = folded(table, def, r);
      if (!tokens.every((t) => f.text.includes(t))) continue;
      const title = f.title;
      let score = title === query ? 50 : title.includes(query) ? 20 + (10 * query.length) / Math.max(title.length, 1) : 0;
      tokens.forEach((t) => { if (title.includes(t)) score += 3; else if (f.key.includes(t)) score += 1.5; });
      if (f.key.includes(query)) score += 6;
      if (hasMarks) { if (f.rawTitle.includes(lower)) score += 12; else if (f.raw.includes(lower)) score += 6; }
      if (r.ghim) score += 2;
      if ((r.updated_at || '') > recent) score += 2;
      const phrase = f.text.includes(query);
      if (phrase) score += 10;
      hits.push({ table, rec: r, score, text: f.text, phrase });
    }
  }
  // Có kết quả khớp nguyên cụm từ thì bỏ các kết quả chỉ khớp rời rạc từng chữ ("dự thảo… đang làm" ≠ "lâm thao").
  if (tokens.length > 1 && hits.some((h) => h.phrase)) hits = hits.filter((h) => h.phrase);
  hits.sort((a, b) => b.score - a.score || (a.rec.updated_at < b.rec.updated_at ? 1 : -1));
  return hits.slice(0, limit);
}
