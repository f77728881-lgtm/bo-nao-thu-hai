// Vẽ phần thay đổi: so mã HTML mới với mã HTML đã vẽ, khối nào y nguyên thì giữ nguyên trên màn hình
// (không nháy, không mất chỗ đang cuộn, ảnh không tải lại), chỉ thay khối khác.
// So bằng mã nguồn lúc vẽ (__src) chứ không bằng màn hình, vì biểu tượng và mục đang mở có thể đã đổi sau khi vẽ.
const KHUNG = '.today,.today-main,.today-rail,.tw,.xl,.xl-than,.nx,.nx-main,.nx-results,.nx-list';

function danhDau(goc) {
  for (const el of goc.children) { el.__src = el.outerHTML; if (el.matches(KHUNG)) danhDau(el); }
}
function tach(src) { const t = document.createElement('template'); t.innerHTML = src; danhDau(t.content); return t.content; }

/** Vẽ cả màn (lần đầu, đổi màn). */
export function veMoi(root, src) { root.replaceChildren(tach(src)); }

/** Vẽ phần khác. noi(hộp): gắn sự kiện cho khối vừa thay, gọi trước khi đưa lên màn hình. Trả số khối đã thay. */
export function vePhanKhac(root, src, noi) { return khop(root, tach(src), noi); }

function khop(cu, moi, noi) {
  let thay = 0;
  const con = [...cu.children], dung = new Set(), theoMa = new Map();
  con.forEach((el) => { if (!theoMa.has(el.__src)) theoMa.set(el.__src, []); theoMa.get(el.__src).push(el); });
  const ra = [...moi.children].map((m) => { const l = theoMa.get(m.__src)?.shift(); if (l) dung.add(l); return l || m; });
  ra.forEach((m, i) => {
    if (dung.has(m)) return;
    if (m.matches(KHUNG)) {
      const l = con.find((x) => !dung.has(x) && x.tagName === m.tagName && x.classList[0] === m.classList[0] && x.matches(KHUNG));
      if (l) { dung.add(l); if (l.className !== m.className) l.className = m.className; if (l.style.cssText !== m.style.cssText) l.style.cssText = m.style.cssText; const s = m.__src; thay += khop(l, m, noi); l.__src = s; ra[i] = l; return; }
    }
    thay++;
    if (noi) { const h = document.createElement('div'); h.append(m); noi(h); }
  });
  con.forEach((x) => { if (!dung.has(x)) x.remove(); });
  let sau = null;
  for (let i = ra.length - 1; i >= 0; i--) { const el = ra[i]; if (el.parentNode !== cu || el.nextElementSibling !== sau) cu.insertBefore(el, sau); sau = el; }
  return thay;
}
