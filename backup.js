/* 備份（#backup）。雲端備份存成使用者自己 GitHub 帳號裡的一個 secret gist。
   權杖只放在這個瀏覽器，只會送到 api.github.com。Claude 版改由 Claude 帳號同步，這裡只提供備份碼。 */
const CLOUD_KEY = 'cpp-line-cloud', CLOUD_FILE = 'cpp-learning-progress.json', API = 'https://api.github.com/gists';
const inClaude = !!(window.claude && window.claude.use);

// 外來資料只收認得的欄位和型別，其他一律丟掉
const FIELDS = { done: 'boolean', seen: 'boolean', rv: 'boolean', del: 'boolean', at: 'number', last: 'number', t: 'number', tries: 'number', rev: 'number', miss: 'number', min: 'number', code: 'string', input: 'string', old: 'string', got: 'string', stuck: 'string', date: 'string', start: 'string', goal: 'string' };
function cleanItems(o) {
  const ids = new Set(['plan', 'lab', ...LESSONS.flatMap(l => l.tasks.map(t => t.id))]), out = {};
  for (const k of Object.keys(o || {})) {
    if (!(ids.has(k) || /^quiz-[a-z-]+(-\d+)?$/.test(k) || /^log-\d+$/.test(k)) || !o[k] || typeof o[k] !== 'object') continue;
    const r = {}; for (const f of Object.keys(FIELDS)) { const v = o[k][f]; if (typeof v === FIELDS[f] && (typeof v !== 'number' || Number.isFinite(v)) && (typeof v !== 'string' || v.length < 60000)) r[f] = v; }
    if (['date', 'start'].some(f => f in r && !/^\d{4}-\d\d-\d\d$/.test(r[f])) || (k.startsWith('log-') && !('date' in r && 'got' in r))) continue;
    out[k] = r;
  }
  return out;
}

const Cloud = (() => {
  let cfg = {}, S = null, merge = null, timer = 0, busy = null, dirty = false, state = '', bad = false; const subs = new Set();
  try { cfg = JSON.parse(localStorage.getItem(CLOUD_KEY)) || {}; } catch (_) { }
  const keep = () => { try { cfg.token ? localStorage.setItem(CLOUD_KEY, JSON.stringify(cfg)) : localStorage.removeItem(CLOUD_KEY); } catch (_) { } };
  const say = (m, b) => { state = m; bad = !!b; subs.forEach(f => f()); };
  const call = async (url, method = 'GET', body, extra) => {
    let r; try { r = await fetch(url, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token }, body: body && JSON.stringify(body), ...extra }); } catch (_) { throw new Error('連不上 GitHub，檢查網路後會再試'); }
    if (r.ok) return r.json();
    const e = new Error(r.status === 401 ? '權杖不正確或已經過期，請重新建立一個' : r.status === 404 ? 'none' : r.status === 403 ? 'GitHub 拒絕了，權杖可能沒有 gist 權限，或使用太頻繁' : `GitHub 回應錯誤（${r.status}）`); e.status = r.status; throw e;
  };
  const pack = () => JSON.stringify({ app: 'cpp-learning', v: 1, saved: new Date().toISOString(), items: S }, null, 1);
  const body = () => ({ files: { [CLOUD_FILE]: { content: pack() } } });
  const sorted = o => JSON.stringify(Object.keys(o).sort().map(k => [k, Object.keys(o[k]).sort().map(f => [f, o[k][f]])]));
  async function run() {
    if (!cfg.gist) {
      const list = await call(API + '?per_page=100'), g = list.find(x => x.files && x.files[CLOUD_FILE]);
      if (g) cfg.gist = g.id; else { const n = await call(API, 'POST', { description: 'C++ 學習路線的進度備份', public: false, ...body() }).catch(e => { throw e.status === 404 ? new Error('權杖沒有 gist 權限，建立時要勾選 gist') : e; }); cfg.gist = n.id; cfg.last = Date.now(); keep(); return; }
    }
    let g; try { g = await call(`${API}/${encodeURIComponent(cfg.gist)}`); } catch (e) { if (e.status === 404) { delete cfg.gist; keep(); return run(); } throw e; }
    const f = g.files[CLOUD_FILE]; let there = {};
    if (f) {
      if (f.truncated) throw new Error('雲端的備份太大，沒辦法完整讀取');
      try { there = cleanItems(JSON.parse(f.content).items); } catch (_) { throw new Error('雲端的備份檔壞了，為了安全沒有覆蓋它'); }
    }
    merge(there);
    if (sorted(cleanItems(S)) !== sorted(there)) await call(`${API}/${encodeURIComponent(cfg.gist)}`, 'PATCH', body());
    cfg.last = Date.now(); keep();
  }
  async function sync() {
    if (!cfg.token || busy) return busy;
    clearTimeout(timer); dirty = false; say('備份中');
    busy = run().then(() => say(''), e => { dirty = true; say(e.message, true); }).finally(() => { busy = null; if (dirty && !bad) touch(); });
    return busy;
  }
  function touch() { if (!cfg.token) return; dirty = true; clearTimeout(timer); timer = setTimeout(sync, 8000); }
  return {
    init(s, m) { S = s; merge = m; if (cfg.token && !inClaude) sync(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' ? dirty : cfg.token && !inClaude && Date.now() - (cfg.last || 0) > 6e4) sync(); }); },
    async connect(t) { cfg = { token: t }; await sync(); if (bad) { const m = state; cfg = {}; keep(); say(m, true); } },
    off() { cfg = {}; clearTimeout(timer); dirty = false; keep(); say(''); },
    sync, touch, pack, subs, get on() { return !!cfg.token; }, get gist() { return cfg.gist; },
    get text() { const d = cfg.last && new Date(cfg.last); return state || (d ? `上次備份：${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''); }, get bad() { return bad; }
  };
})();

function backupView(M, { S, merge, copy }) {
  const $ = s => M.querySelector(s);
  const cloud = inClaude ? `<p style="margin-top:8px">你正在使用 Claude 裡的版本，進度會自動存到你的 Claude 帳號，不用另外設定。目前狀態顯示在頁面最下方。</p>`
    : `<div id="c-off"><p style="margin-top:8px">連結一次之後，進度、程式和學習日誌會自動備份到<b>你自己的 GitHub 帳號</b>。換電腦時用同樣方式連結，就會接回來。</p>
      <ol class="stp"><li><a href="https://github.com/settings/tokens/new?scopes=gist&description=cpp-learning" target="_blank" rel="noopener">到 GitHub 建立權杖</a>。Expiration 選有效期限，權限只留 <code>gist</code> 打勾，按最下面的「Generate token」。</li><li>複製那串 <code>ghp_</code> 開頭的文字，貼到這裡：</li></ol>
      <form id="c-form"><label>GitHub 權杖<input type="password" id="gh-token" autocomplete="off" spellcheck="false" required></label><div class="bar"><button class="go">連結並備份</button></div></form>
      <p class="note dim">權杖等於鑰匙，不要傳給別人，也不要在公用電腦上連結。它只存在這個瀏覽器，只會送到 GitHub。</p></div>
      <div id="c-on"><p style="margin-top:8px">已連結你的 GitHub 帳號。有變動時會在幾秒後自動備份，打開網站時會自動取回。</p><div class="bar"><button class="go" id="c-now">立刻備份</button><a class="btn" id="c-see" target="_blank" rel="noopener">查看備份</a><button id="c-stop">中斷連結</button></div>
      <p class="note dim">備份是「不公開列出」的 gist，不會出現在搜尋裡，但拿到連結的人看得到，所以不要把連結給別人，日誌裡也不要寫密碼或地址。</p></div>
      <p class="note" id="c-msg" role="status"></p>`;
  M.innerHTML = `<section class="band"><h3>雲端自動備份</h3>${cloud}</section>
  <section class="band"><h3>手動備份</h3><p style="margin-top:8px">${inClaude ? '複製備份碼存起來，也可以貼到另一個版本，把進度帶過去。' : '下載備份檔，可以放到 Google 雲端硬碟；也可以複製備份碼，貼到另一台裝置。'}</p><div class="bar">${inClaude ? '' : '<button id="b-down">下載備份檔</button>'}<button id="b-copy">複製備份碼</button></div></section>
  <section class="band"><h3>還原</h3><p style="margin-top:8px">會和現在的進度合併：同一題保留比較新的，已通過的題目不會消失。</p><div class="form"><label>選擇備份檔<input type="file" id="b-file" accept=".json,application/json"></label></div><label style="display:block;margin-top:14px">或貼上備份碼<textarea class="in" id="b-text" rows="3" spellcheck="false"></textarea></label><div class="bar"><button id="b-in">還原</button></div><p class="note" id="b-msg" role="status"></p></section>`;
  $('#b-copy').onclick = e => copy(e.currentTarget, Cloud.pack());
  const load = txt => { const m = $('#b-msg'); let it; try { const o = JSON.parse(txt); if (o.app !== 'cpp-learning') throw 0; it = cleanItems(o.items); } catch (_) { m.className = 'note warn'; m.textContent = '這不是有效的備份，請確認有完整複製。'; return; } merge(it, true); m.className = 'note'; m.textContent = `還原完成，備份裡有 ${LESSONS.flatMap(l => l.tasks).filter(t => it[t.id] && it[t.id].done).length} 題通過、${Object.keys(it).filter(k => k.startsWith('log-') && !it[k].del).length} 筆日誌。`; $('#b-text').value = ''; };
  $('#b-in').onclick = () => load($('#b-text').value);
  $('#b-file').onchange = async e => { const f = e.target.files[0]; if (f) load(await f.text()); e.target.value = ''; };
  if (inClaude) return;
  $('#b-down').onclick = () => { const a = document.createElement('a'), n = new Date(); a.href = URL.createObjectURL(new Blob([Cloud.pack()], { type: 'application/json' })); a.download = `cpp-learning-${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const paint = () => { if (!$('#c-msg')) { Cloud.subs.delete(paint); return; } $('#c-off').hidden = Cloud.on && !!Cloud.gist; $('#c-on').hidden = !$('#c-off').hidden; $('#c-msg').textContent = Cloud.text; $('#c-msg').className = Cloud.bad ? 'note warn' : 'note'; if (Cloud.gist) $('#c-see').href = 'https://gist.github.com/' + encodeURIComponent(Cloud.gist); };
  Cloud.subs.add(paint); paint();
  $('#c-form').onsubmit = async e => { e.preventDefault(); const i = $('#gh-token'), t = i.value.trim(); if (!t) return; i.value = ''; await Cloud.connect(t); };
  $('#c-now').onclick = () => Cloud.sync(); $('#c-stop').onclick = () => Cloud.off();
}
