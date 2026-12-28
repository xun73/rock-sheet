// ===== 和試算表溝通 =====
const DEMO = !API_URL;
const SEP = '；';                  // 複選答案在試算表裡的分隔符號，選項文字不要用到它
const wait = AbortSignal.timeout ? () => AbortSignal.timeout(30000) : () => undefined;
async function getData(action) {
  const r = await fetch(API_URL + '?a=' + action, { signal: wait() });
  const d = await r.json(); if (!d.ok) throw Error(d.error); return d;
}
async function sendData(body) {     // 用純文字傳送，Apps Script 才收得到
  const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(body), signal: wait() });
  const d = await r.json(); if (!d.ok && !d.reset) throw Error(d.error); return d;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
