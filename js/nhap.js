// Bản nháp: chữ đang gõ được cất ngay vào máy (localStorage, ghi đồng bộ nên không mất khi điện thoại tắt app).
// Nháp chỉ mất khi đã lưu thật, hoặc khi người dùng đồng ý bỏ. Không gửi lên máy chủ.
import { isDemo } from './api.js';
const TRUOC = isDemo() ? 'bnth.nhapdemo.' : 'bnth.nhap.'; // bản demo không lẫn với nháp thật

export function luuNhap(khoa, data) {
  try { localStorage.setItem(TRUOC + khoa, JSON.stringify({ at: Date.now(), data })); return true; } catch { return false; }
}
export function docNhap(khoa) {
  try { return JSON.parse(localStorage.getItem(TRUOC + khoa) || 'null'); } catch { return null; }
}
export function xoaNhap(khoa) { try { localStorage.removeItem(TRUOC + khoa); } catch { /* bỏ qua */ } }

/** Mọi nháp còn lại, mới nhất trước: [{ khoa, at, data }]. */
export function dsNhap() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(TRUOC)) { const n = docNhap(k.slice(TRUOC.length)); if (n) out.push({ khoa: k.slice(TRUOC.length), ...n }); }
    }
  } catch { /* bỏ qua */ }
  return out.sort((a, b) => b.at - a.at);
}

/** Bản ghi tạm vừa có mã thật: nháp đang mở của nó đi theo mã mới. */
export function doiMaNhap(maTam, maThat) {
  dsNhap().filter((n) => n.khoa.endsWith(':' + maTam)).forEach((n) => {
    if (luuNhap(n.khoa.slice(0, -maTam.length) + maThat, n.data)) xoaNhap(n.khoa);
  });
}

/**
 * Tự cất nháp cho một khung đang gõ.
 * lay(): trả { khoa, data } (data = null nghĩa là chưa có gì đáng giữ). Trả về { cat, dung }.
 */
export function theoDoiNhap(el, lay, ms = 400) {
  let t = null, xong = false;
  const cat = () => {
    clearTimeout(t); t = null;
    if (xong) return;
    let n; try { n = lay(); } catch { return; }
    if (!n) return;
    if (n.data) luuNhap(n.khoa, n.data); else xoaNhap(n.khoa);
  };
  const hen = () => { if (!xong) { clearTimeout(t); t = setTimeout(cat, ms); } };
  const an = () => { if (document.visibilityState === 'hidden') cat(); };
  el.addEventListener('input', hen); el.addEventListener('change', hen);
  window.addEventListener('pagehide', cat); document.addEventListener('visibilitychange', an);
  return {
    cat, hen,
    dung() { xong = true; clearTimeout(t); window.removeEventListener('pagehide', cat); document.removeEventListener('visibilitychange', an); }
  };
}
