// Đổi emoji đóng vai biểu tượng giao diện (📁 ✅ 📍 📅 ⚠️ …) thành icon SVG nét mảnh của app,
// để trên Samsung/Android, iPhone hay máy tính đều trông giống nhau.
// Giữ nguyên: nội dung anh gõ (ô nhập, nội dung ghi chú, bản tin), emoji anh tự chọn (danh mục, thói quen, tâm trạng), thời tiết.
const MAP = {
  '📁': 'folder', '📂': 'folder', '✅': 'done', '🗂': 'grid', '📍': 'place', '📖': 'book', '📚': 'book', '📕': 'book', '📓': 'book',
  '🌙': 'moon', '🗓': 'calendar', '📅': 'calendar', '📆': 'calendar', '🎉': 'spark', '✨': 'spark', '🗒': 'note', '📝': 'pen', '✍': 'pen',
  '📄': 'doc', '📃': 'doc', '💡': 'bulb', '📥': 'inbox', '✈': 'travel', '🧭': 'travel', '🗺': 'travel', '⚠': 'alert', '⛔': 'alert',
  '🔒': 'lock', '🔐': 'lock', '🎯': 'target', '🔁': 'refresh', '↻': 'refresh', '🔄': 'refresh', '💵': 'cash', '💰': 'cash', '💸': 'cash',
  '🏷': 'tag', '📋': 'paste', '🔗': 'link', '📌': 'pin', '🏠': 'home', '➕': 'plus', '📮': 'mail', '✉': 'mail', '📧': 'mail',
  '👤': 'user', '👥': 'people', '📇': 'user', '📰': 'news', '🏢': 'building', '🏦': 'building', '⏱': 'clock', '⏰': 'clock', '⏳': 'clock',
  '💳': 'card', '💼': 'briefcase', '🔔': 'bell', '🔥': 'fire', '📊': 'chart', '📈': 'chart', '🔍': 'search', '🔎': 'search', '📷': 'camera',
  '🎙': 'mic', '🗑': 'trash', '⚙': 'settings', '✏': 'pen'
};
const COLOR = { done: 'ic-ok', alert: 'ic-warn', fire: 'ic-fire', lock: 'ic-mute' };
const RE = new RegExp('(' + Object.keys(MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')️?', 'g');
const SKIP = 'input,textarea,select,option,[contenteditable],script,style,title,svg,.keep-emoji,.ic-pick,.tc-ic,.goiy-ic,.habit-emoji,.mood,.moods,.mood-dot,.mood-chart,.wx,.wx-h,.wx-hours,.tt-wx,.ne-body,.ne-view,.ne-sumcard,.ne-sum,.bt-body,.n-text,.nx-txt,.kw';
const NS = 'http://www.w3.org/2000/svg';

function svg(name) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', `ic ic-e ${COLOR[name] || ''}`);
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#i-' + name);
  s.appendChild(u);
  return s;
}

function convertNode(t) {
  const v = t.nodeValue;
  RE.lastIndex = 0;
  if (!v || !RE.test(v)) return;
  const p = t.parentElement;
  if (!p || p.closest(SKIP)) return;
  RE.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0, m;
  while ((m = RE.exec(v))) {
    if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
    frag.appendChild(svg(MAP[m[1]]));
    last = m.index + m[0].length;
  }
  if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
  t.replaceWith(frag);
}

export function convertIn(root) {
  if (!root) return;
  if (root.nodeType === 3) { convertNode(root); return; }
  if (root.nodeType !== 1 || root.closest?.(SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list = [];
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(convertNode);
}

// Theo dõi mọi phần mới vẽ (trang, bảng trượt, thông báo) và đổi ngay trong khung hình kế tiếp.
let pending = new Set(), raf = 0;
const flush = () => { raf = 0; const L = [...pending]; pending = new Set(); L.forEach((n) => n.isConnected && convertIn(n)); };
new MutationObserver((muts) => {
  for (const m of muts) {
    if (m.type === 'characterData') pending.add(m.target);
    else m.addedNodes.forEach((n) => pending.add(n));
  }
  if (!raf) raf = requestAnimationFrame(flush);
}).observe(document.body, { childList: true, subtree: true, characterData: true });
convertIn(document.body);
