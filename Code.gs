/**
 * 現場互動（試算表版）：貼到試算表的「擴充功能 → Apps Script」
 * @OnlyCurrentDoc
 */
const SHEET = '作答';
const HEAD = ['隱藏暱稱', '暱稱', '完成時間', '最佳得分', '正確率', '平均反應（毫秒）', '最快反應（毫秒）', '最高連擊', '局數', '敲錯的岩石', '加入時間', '代碼',
  '任教階段', '任教科目', '用過哪些 AI', '做過互動教材', '用過 AI agent', '最想用 AI 做什麼'];   // 「代碼」右邊的欄位是問題，標題可以在試算表直接改
const ID_COL = 12, Q_COL = 13, MAX_Q = 10, MAX_PEOPLE = 2000, SEP = '；';

const PAGE = 'https://xun73.github.io/rock-sheet/results.html';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('現場互動').addItem('開始新場次（保留舊資料）', 'newSession').addItem('顯示我的專用連結', 'showLink').addToUi();
}

/** 專用連結：在自己的電腦或手機打開一次，結果頁就會出現「開始新場次」按鈕。請不要分享。 */
function showLink() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('host')) props.setProperty('host', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  const link = PAGE + '#host=' + props.getProperty('host');
  const html = '<p style="font:16px sans-serif">請不要分享這個連結。在自己的電腦或手機各打開一次即可。</p><textarea readonly rows="4" style="width:100%;font-size:15px" onclick="this.select()">' + link +
    '</textarea><p style="font:16px sans-serif"><a href="' + link + '" target="_blank">在這台電腦打開</a></p>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(240), '我的專用連結');
}

function newSession() { start_(null); }

/** 舊資料改名留存，再開一張空白的「作答」。手機上的進度會重新開始。titles 是題目標題。 */
function start_(titles) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const props = PropertiesService.getScriptProperties();
    if (titles) props.setProperty('titles', JSON.stringify(titles));
    const book = SpreadsheetApp.getActiveSpreadsheet(), old = book.getSheetByName(SHEET);
    if (old && old.getLastRow() > 1) old.setName(SHEET + ' ' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HHmmss'));
    props.setProperty('session', Date.now().toString(36));
    CacheService.getScriptCache().remove('results');
    head_(sheet_());
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.a === 'session') return json_({ ok: true, session: session_() });
    const cache = CacheService.getScriptCache();
    let text = cache.get('results');              // 5 秒內重複查詢就用同一份，減少負擔
    if (!text) { text = JSON.stringify(results_()); if (text.length < 30000) cache.put('results', text, 5); }
    return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
  } catch (err) { return json_({ ok: false, error: 'server' }); }
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'format' }); }
  if (b && b.action === 'new') {                  // 結果頁的「開始新場次」按鈕
    const key = PropertiesService.getScriptProperties().getProperty('host');
    if (!key || b.key !== key) return json_({ ok: false, error: 'key' });
    try { start_(Array.isArray(b.titles) ? b.titles.slice(0, MAX_Q).map(t => text_(t, 40)) : null); return json_({ ok: true }); }
    catch (err) { return json_({ ok: false, error: 'server' }); }
  }
  const id = String(b && b.id || ''), name = text_(b && b.name, 10);
  if (!/^[0-9a-f]{32}$/.test(id) || !name) return json_({ ok: false, error: 'format' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });    // 手機會自動重送
  try {
    const session = session_();
    if (b.session && b.session !== session) return json_({ ok: false, reset: true, session: session });
    const sh = sheet_(), last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, ID_COL, last - 1, 1).getValues().map(r => String(r[0])) : [];
    const at = ids.indexOf(id), row = at < 0 ? last + 1 : at + 2;
    if (at < 0 && ids.length >= MAX_PEOPLE) return json_({ ok: false, error: 'full' });
    const before = at < 0 ? null : sh.getRange(row, 1, 1, ID_COL).getValues()[0];
    const g = b.game || {}, played = num_(g.plays, 1, 30) !== '';
    const n = (v, lo, hi) => played ? num_(v, lo, hi) : '';
    const wrong = played && Array.isArray(g.wrong) ? g.wrong.slice(0, 200).map(w => text_(w, 10)).filter(String).join('、') : '';
    sh.getRange(row, 2, 1, ID_COL - 1).setValues([[name, before && before[2] || (b.done === true ? new Date() : ''),
      n(g.score, -9999, 9999), n(g.accuracy, 0, 1), n(g.reaction, 0, 60000), n(g.fastest, 0, 60000), n(g.combo, 0, 999), n(g.plays, 1, 30), wrong,
      before && before[10] || new Date(), id]]);
    if (!before) sh.getRange(row, 1).insertCheckboxes();      // 勾選後，暱稱不會出現在結果頁
    const a = Array.isArray(b.answers) ? b.answers.slice(0, MAX_Q) : [];
    if (a.length) sh.getRange(row, Q_COL, 1, a.length).setValues([a.map(p => Array.isArray(p) ? p.slice(0, 12).map(o => text_(o, 40)).filter(String).join(SEP) : '')]);
    SpreadsheetApp.flush();
    return json_({ ok: true, session: session });
  } catch (err) { return json_({ ok: false, error: 'server' }); }
  finally { lock.releaseLock(); }
}

/** 只回傳統計和暱稱，不含代碼與個別答案 */
function results_() {
  const sh = sheet_(), last = sh.getLastRow(), rows = last > 1 ? sh.getRange(2, 1, last - 1, Q_COL + MAX_Q - 1).getValues() : [];
  const people = rows.filter(r => r[ID_COL - 1]);
  const shown = people.filter(r => r[0] !== true && r[8] !== '').map(r => ({ name: String(r[1]), score: Number(r[3]), accuracy: r[4] === '' ? null : Number(r[4]),
    reaction: r[5] === '' ? null : Number(r[5]), fastest: r[6] === '' ? null : Number(r[6]), combo: Number(r[7]), plays: Number(r[8]), wrong: String(r[9]) }));
  shown.sort((a, b) => b.score - a.score || (b.accuracy || 0) - (a.accuracy || 0) || (a.reaction === null ? 1e9 : a.reaction) - (b.reaction === null ? 1e9 : b.reaction));
  const mean = l => l.length ? l.reduce((x, y) => x + y, 0) / l.length : null;
  const fast = shown.filter(p => p.fastest !== null).sort((a, b) => a.fastest - b.fastest)[0], combo = shown.slice().sort((a, b) => b.combo - a.combo)[0];
  const wrong = {}; shown.forEach(p => p.wrong.split('、').filter(String).forEach(w => wrong[w] = (wrong[w] || 0) + 1));
  const polls = [];
  for (let i = 0; i < MAX_Q; i++) {
    const counts = {}; let n = 0;
    people.forEach(r => { const v = String(r[Q_COL - 1 + i]); if (v) { n++; new Set(v.split(SEP)).forEach(o => counts[o] = (counts[o] || 0) + 1); } });
    polls.push({ n: n, counts: counts });
  }
  return { ok: true, session: session_(), joined: people.length, done: people.filter(r => r[2] !== '').length, players: shown.length,
    rank: shown.map(p => ({ name: p.name, score: p.score, accuracy: p.accuracy, reaction: p.reaction })),
    score: mean(shown.map(p => p.score)), accuracy: mean(shown.filter(p => p.accuracy !== null).map(p => p.accuracy)),
    plays: shown.reduce((x, p) => x + p.plays, 0), fast: fast ? { name: fast.name, v: fast.fastest } : null, combo: combo ? { name: combo.name, v: combo.combo } : null,
    wrong: Object.keys(wrong).map(k => [k, wrong[k]]).sort((a, b) => b[1] - a[1]).slice(0, 5), polls: polls };
}

function sheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet(); let sh = book.getSheetByName(SHEET);
  if (sh) return sh;
  sh = book.insertSheet(SHEET, 0);
  sh.setFrozenRows(1);
  // 文字欄固定為純文字，暱稱才不會被當成日期或公式
  [[2, 1], [10, 1], [ID_COL, 1], [Q_COL, MAX_Q]].forEach(c => {
    if (sh.getMaxColumns() < c[0] + c[1] - 1) sh.insertColumnsAfter(sh.getMaxColumns(), c[0] + c[1] - 1 - sh.getMaxColumns());
    sh.getRange(2, c[0], sh.getMaxRows() - 1, c[1]).setNumberFormat('@');
  });
  head_(sh);
  return sh;
}
/** 第一列標題；題目標題由結果頁帶過來，沒有時用上面的預設 */
function head_(sh) {
  const titles = JSON.parse(PropertiesService.getScriptProperties().getProperty('titles') || 'null') || HEAD.slice(Q_COL - 1);
  const row = HEAD.slice(0, Q_COL - 1).concat(titles); while (row.length < Q_COL - 1 + MAX_Q) row.push('');
  sh.getRange(1, 1, 1, row.length).setValues([row]).setFontWeight('bold');
}
function session_() { return PropertiesService.getScriptProperties().getProperty('session') || 'first'; }
function text_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f；]/g, ' ').trim().replace(/^[=+\-@']+/, '').trim().slice(0, max); }
function num_(v, lo, hi) { return typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
