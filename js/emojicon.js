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
  '🎙': 'mic', '🗑': 'trash', '⚙': 'settings', '✏': 'pen',
  '➡': 'arrow', '☀': 'sun', '🌞': 'sun', '🌤': 'cloudsun', '⛅': 'cloudsun', '🌥': 'cloudsun', '🌦': 'rain', '☁': 'cloud', '🌧': 'rain', '⛈': 'storm', '🌩': 'storm', '🌫': 'fog', '☔': 'umbrella', '🌂': 'umbrella', '🍜': 'bowl', '🍽': 'bowl', '🍲': 'bowl', '🍚': 'bowl', '🛒': 'cart', '🛍': 'bag', '🧴': 'bag', '⛽': 'fuel', '⚡': 'bolt', '👕': 'shirt', '💊': 'pill', '🎁': 'gift', '🎬': 'film', '📱': 'phone', '📞': 'phone', '☎': 'phone', '🚗': 'car', '☕': 'coffee', '🍺': 'beer', '🐶': 'paw', '🐕': 'paw', '🐷': 'piggy', '🏆': 'trophy', '🥇': 'trophy', '🏅': 'trophy', '❤': 'heart', '💙': 'heart', '⭐': 'star', '🌟': 'star', '🎓': 'grad', '🧲': 'magnet', '🙋': 'hand', '🙏': 'hand', '👏': 'hand', '🤝': 'hand', '👋': 'hand', '🧹': 'broom', '🎒': 'backpack', '🏨': 'bed', '🛏': 'bed', '🎟': 'ticket', '🎫': 'ticket', '🔌': 'plug', '🪪': 'idcard', '🧳': 'suitcase', '🧱': 'brick', '💧': 'drop', '🔊': 'sound', '⏸': 'pause', '⏹': 'stop', '⏺': 'mic', '🎤': 'mic', '❓': 'help', '❔': 'help', '🔧': 'tool', '🛠': 'tool', '🌱': 'leaf', '🌿': 'leaf', '🌐': 'globe', '⚖': 'scale', '📐': 'ruler', '💻': 'laptop', '🧠': 'brain', '🚫': 'ban', '📵': 'ban', '🏞': 'mountain', '⛰': 'mountain', '⚪': 'dot', '🔵': 'dot', '😞': 'face1', '😕': 'face2', '😐': 'face3', '🙂': 'face4', '😄': 'face5', '😊': 'face5', '✔': 'done', '✖': 'close', '❌': 'close', '⏭': 'clock', '🗳': 'chart', '🔭': 'search', '🧘': 'heart', '🚶': 'travel', '💤': 'moon', '💭': 'note', '🕒': 'clock', '🕓': 'clock', '👛': 'cash', '📘': 'book', '🧾': 'doc', '👷': 'user', '👔': 'briefcase', '🔷': 'spark', '🪄': 'spark', '🪜': 'list', '👶': 'user', '🏃': 'travel', '💪': 'fire', '🏋': 'fire', '🎵': 'sound', '🎸': 'sound', '📺': 'film', '🧪': 'spark', '🇨🇳': 'globe'
};
const COLOR = { done: 'ic-ok', alert: 'ic-warn', fire: 'ic-fire', lock: 'ic-mute', sun: 'ic-sun', cloudsun: 'ic-sun', rain: 'ic-rain', storm: 'ic-rain', umbrella: 'ic-rain', drop: 'ic-rain', heart: 'ic-heart', star: 'ic-star', trophy: 'ic-star', face1: 'ic-m1', face2: 'ic-m2', face3: 'ic-m3', face4: 'ic-m4', face5: 'ic-m5' };
const RE = new RegExp('(' + Object.keys(MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')️?', 'g');
const SKIP = 'input,textarea,select,option,[contenteditable],script,style,title,svg,.keep-emoji,.ne-body,.ne-rich,.ne-view,.ne-sumcard,.ne-sum,.bt-body,.n-text,.nx-txt,.kw';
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
