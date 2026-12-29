/* 學習包（#pack）與學習紀錄（#record）。資料都存在 S 裡：
   plan = {start, goal}；log-<時間> = {date, min, got, stuck, del}；
   題目 = {done, at 首次通過時間, tries 通過前批改次數, seen 通過前看過解答} */
const GOALS = {
  jun: { name: '6 月：識讀＋中級實作', exam: '2027-06-13', ids: ['hello', 'vars', 'calc', 'if', 'loop', 'func', 'array', 'string', 'vector', 'map', 'ref', 'apcs-read', 'apcs-grid', 'apcs-str'] },
  mar: { name: '3 月（已報名才選）：識讀＋初級實作', exam: '2027-03-14', ids: ['hello', 'vars', 'calc', 'if', 'loop', 'func', 'array', 'apcs-read'] }
};
const CHEAT = [
  ['印出並換行', 'print(a, b)', 'cout << a << " " << b << endl;'],
  ['讀兩個整數', 'a, b = map(int, input().split())', 'int a, b;\ncin >> a >> b;'],
  ['讀一整行', 's = input()', 'string s;\ngetline(cin, s);'],
  ['重複 n 次', 'for i in range(n):', 'for (int i = 0; i < n; i++) {'],
  ['條件', 'if a > 0 and b > 0:\nelif a == 0:', 'if (a > 0 && b > 0) {\n} else if (a == 0) {'],
  ['整數除法', 'a // b', 'a / b'],
  ['小數除法', 'a / b', '(double)a / b'],
  ['list', 'v = [0] * n\nv.append(x)\nlen(v)', 'vector<int> v(n);\nv.push_back(x);\nv.size()'],
  ['排序', 'v.sort()\nv.sort(reverse=True)', 'sort(v.begin(), v.end());\nsort(v.begin(), v.end(), greater<int>());'],
  ['走訪', 'for x in v:', 'for (int x : v) {'],
  ['切片', 's[2:5]', 's.substr(2, 3)   // 從 2 取 3 個'],
  ['dict', 'd[k] = d.get(k, 0) + 1\nif k in d:', 'map<string, int> d;\nd[k]++;\nif (d.count(k)) {'],
  ['字串轉數字', 'int(s)', 'stoi(s)'],
  ['數字轉字串', 'str(n)', 'to_string(n)'],
  ['函式', 'def add(a, b):\n    return a + b', 'int add(int a, int b) {\n    return a + b;\n}']
];
const TRAPS = ['結果可能超過 21 億嗎？改用 long long。', '兩個整數相除，需要小數嗎？', '迴圈是 < n 還是 <= n？第一圈和最後一圈各代入一次。', '索引有沒有可能變成 -1 或 n？', 'n = 1、全部相同、全是負數時對不對？', '比較用的是 ==，不是 =？', '要改到外面的變數，參數有沒有加 &？', '輸出的空格和換行跟題目一樣嗎？'];
const ymd = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const day0 = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const md = d => `${d.getMonth() + 1}/${d.getDate()}`;

function studyView(kind, M, { S, it, put, esc, map }) {
  const $ = (s, e = M) => e.querySelector(s), all = LESSONS.flatMap(l => l.tasks.map(t => ({ ...t, l }))), full = l => l.tasks.every(t => it(t.id).done);
  const copy = (b, text) => { const o = b.textContent; navigator.clipboard.writeText(text).then(() => b.textContent = '已複製', () => b.textContent = '複製失敗，請手動選取').then(() => setTimeout(() => b.textContent = o, 1800)); };

  if (kind === 'pack') {
    const plan = it('plan'), start = plan.start || '2026-12-29', gk = GOALS[plan.goal] ? plan.goal : 'jun', G = GOALS[gk], s = day0(start), ex = day0(G.exam);
    const rows = G.ids.map(id => LESSONS.find(l => l.id === id)).map(l => ({ l, h: `<a href="#${l.id}">${esc(l.title)}</a>`, d: '看課文、改範例、答小測驗，完成 ' + l.tasks.length + ' 題練習', ok: full(l) }));
    rows.push({ h: '總複習', d: '沒通過或看過解答的題目，不看解答重寫一次' }, { h: '模擬一', d: '到 ZeroJudge 找歷屆實作題，計時 120 分鐘寫 3 題' }, { h: '模擬二', d: '到官網下載識讀範例題，計時 90 分鐘，錯題逐行追蹤' });
    const wk = i => new Date(s.getFullYear(), s.getMonth(), s.getDate() + i * 7), end = wk(rows.length), late = end > ex, spare = Math.floor((ex - end) / 6048e5), now = Date.now();
    M.innerHTML = `<section class="band"><h3>每週計畫</h3>
      <div class="form"><label>目標<select id="p-goal">${Object.keys(GOALS).map(k => `<option value="${k}"${k === gk ? ' selected' : ''}>${GOALS[k].name}</option>`).join('')}</select></label><label>開始日期<input type="date" id="p-start" value="${esc(start)}"></label></div>
      <p class="note">${late ? `<b class="warn">照一週一課的速度，會超過 ${md(ex)} 的考試日。</b>前面的課比較短，一週可以做兩課。` : `照這個速度，考前還剩 ${spare} 週，段考週可以放心停下來。`}考試日期以 <a href="https://apcs.csie.ntnu.edu.tw/">APCS 官網</a>為準。</p>
      <ol class="wk">${rows.map((r, i) => `<li class="${r.ok ? 'fin' : wk(i) <= now && now < wk(i + 1) ? 'cur' : ''}"><span>${md(wk(i))}</span><div><b>${r.h}</b>${r.ok ? '<span class="done">已完成</span>' : ''}<br>${r.d}</div></li>`).join('')}</ol></section>
    <section class="band"><h3>Python 轉 C++ 速查表</h3><table class="cheat"><thead><tr><th>要做的事</th><th>Python</th><th>C++</th></tr></thead><tbody>${CHEAT.map(r => `<tr><td>${r[0]}</td><td><pre>${esc(r[1])}</pre></td><td><pre>${esc(r[2])}</pre></td></tr>`).join('')}</tbody></table>
      <div class="bar"><button id="p-copy">複製速查表</button></div></section>
    <section class="band"><h3>交出程式前檢查</h3><ul class="chk">${TRAPS.map(t => `<li>${t}</li>`).join('')}</ul></section>`;
    const save = () => { const v = $('#p-start').value; if (!v) return; put('plan', { goal: $('#p-goal').value, start: v }); studyView(kind, M, arguments[2]); };
    $('#p-goal').onchange = save; $('#p-start').onchange = save;
    $('#p-copy').onclick = e => copy(e.target, CHEAT.map(r => `【${r[0]}】\nPython:\n${r[1]}\nC++:\n${r[2]}`).join('\n\n') + '\n\n【交出程式前檢查】\n' + TRAPS.map(t => '- ' + t).join('\n'));
    return;
  }

  /* 學習紀錄 */
  let edit = null, undo = null;
  const logs = () => Object.keys(S).filter(k => k.startsWith('log-') && !S[k].del).map(k => ({ k, ...S[k] })).sort((a, b) => b.date.localeCompare(a.date) || b.k.localeCompare(a.k));
  const passed = () => all.filter(t => it(t.id).done).map(t => ({ ...t, r: it(t.id), at: it(t.id).at || it(t.id).t || 0 })).sort((a, b) => b.at - a.at);
  M.innerHTML = `<section class="band"><div class="stat" id="r-stat"></div><div id="r-line"></div></section>
  <section class="band two"><div><h3 id="r-ft">寫今天的紀錄</h3><form id="r-form">
    <div class="form"><label>日期<input type="date" id="r-date" required></label><label>花了幾分鐘<input type="number" id="r-min" min="1" max="1440" inputmode="numeric" placeholder="40"></label></div>
    <label>今天學到什麼<textarea class="in" id="r-got" rows="3" required></textarea></label>
    <label>卡在哪裡、怎麼解決<textarea class="in" id="r-stuck" rows="3"></textarea></label>
    <div class="bar"><button class="go">儲存紀錄</button><button type="button" id="r-cancel" hidden>取消修改</button></div></form></div>
    <div><h3>我的紀錄</h3><p id="r-undo" class="note" hidden>已刪除一筆。<button type="button">復原</button></p><div id="r-logs"></div></div></section>
  <section class="band"><h3>通過的題目</h3><div id="r-pass"></div></section>
  <section class="band"><h3>整理成學習歷程草稿</h3><p style="margin-top:8px">把上面的真實紀錄排成一份草稿，可以貼到 Word 再改。反思的部分要自己寫，那才是別人想看的。</p><div class="bar"><button class="go" id="r-copy">複製草稿</button></div><pre class="py" id="r-draft" style="white-space:pre-wrap"></pre></section>`;
  const draft = () => {
    const P = passed().reverse(), L = logs().reverse(), min = L.reduce((a, l) => a + (l.min || 0), 0), best = [...P].sort((a, b) => (b.r.tries || 0) - (a.r.tries || 0)).filter(t => t.r.tries > 1).slice(0, 3);
    return `C++ 自主學習紀錄

一、學習動機
（自己寫：為什麼想學 C++？和想讀的科系有什麼關係？）

二、學習過程
${P.length || L.length ? `學習期間：${[...P.map(t => ymd(t.at)), ...L.map(l => l.date)].sort().filter((_, i, a) => !i || i === a.length - 1).join(' 至 ')}\n通過練習：${P.length} / ${all.length} 題${min ? `\n記錄的學習時間：${min} 分鐘` : ''}` : '（還沒有紀錄）'}
${LESSONS.filter(l => l.tasks.some(t => it(t.id).done)).map(l => `- ${l.title}：${l.tasks.filter(t => it(t.id).done).map(t => t.title).join('、')}`).join('\n')}

三、學習日誌
${L.map(l => `${l.date}${l.min ? `（${l.min} 分鐘）` : ''}\n學到：${l.got}${l.stuck ? `\n困難與解法：${l.stuck}` : ''}`).join('\n\n') || '（還沒有紀錄）'}

四、最花力氣的題目
${best.map(t => `- ${t.title}：批改 ${t.r.tries} 次才通過。（自己寫：錯在哪裡？怎麼發現的？）`).join('\n') || '（自己寫：挑一題說明你的解題過程）'}

五、反思與下一步
（自己寫：和一開始比，你現在會什麼？接下來想做什麼作品？）`;
  };
  const draw = () => {
    const P = passed(), L = logs(), days = new Set([...P.map(t => ymd(t.at)), ...L.map(l => l.date)]), min = L.reduce((a, l) => a + (l.min || 0), 0);
    $('#r-stat').innerHTML = [[P.length, `題通過，共 ${all.length} 題`], [days.size, '天有學習'], [min, '分鐘（自己記錄的）']].map(x => `<p><b>${x[0]}</b> ${x[1]}</p>`).join('');
    $('#r-line').innerHTML = LINES.map((n, i) => { const T = all.filter(t => t.l.line === i), d = T.filter(t => it(t.id).done).length; return `<div class="ln"><span>${n.name}</span><i><u style="width:${d / T.length * 100}%;background:var(--${n.c})"></u></i><span>${d} / ${T.length}</span></div>`; }).join('');
    $('#r-logs').innerHTML = L.map(l => `<article><p><b>${esc(l.date)}</b>${l.min ? `，${+l.min} 分鐘` : ''}</p><p>${esc(l.got)}</p>${l.stuck ? `<p class="dim">困難與解法：${esc(l.stuck)}</p>` : ''}<div class="bar"><button data-e="${esc(l.k)}">修改</button><button data-x="${esc(l.k)}">刪除</button></div></article>`).join('') || '<p style="margin-top:8px">還沒有紀錄。第一筆寫一句話就好，例如「搞懂 cin 會自動跳過空白」。</p>';
    $('#r-pass').innerHTML = P.length ? `<table><thead><tr><th>日期</th><th>題目</th><th>通過前</th></tr></thead><tbody>${P.map(t => `<tr><td>${md(new Date(t.at))}</td><td><a href="#${t.l.id}">${esc(t.title)}</a></td><td>${t.r.tries ? `批改 ${+t.r.tries} 次` : '未記錄次數'}${t.r.seen ? '，看過解答' : ''}</td></tr>`).join('')}</tbody></table>` : '<p style="margin-top:8px">通過練習題後會自動記在這裡。</p>';
    $('#r-draft').textContent = draft();
  };
  const blank = () => { edit = null; $('#r-form').reset(); $('#r-date').value = ymd(Date.now()); $('#r-ft').textContent = '寫今天的紀錄'; $('#r-cancel').hidden = true; };
  // 打到一半的內容先留在瀏覽器，重新整理也不會不見
  const F = ['date', 'min', 'got', 'stuck'], DK = 'cpp-line-draft';
  blank(); try { const d = JSON.parse(localStorage.getItem(DK)); if (d && (d.got || d.stuck)) F.forEach(f => $('#r-' + f).value = d[f]); } catch (_) { }
  $('#r-form').oninput = () => { if (!edit) try { localStorage.setItem(DK, JSON.stringify(Object.fromEntries(F.map(f => [f, $('#r-' + f).value])))); } catch (_) { } };
  $('#r-form').onsubmit = e => {
    e.preventDefault(); const got = $('#r-got').value.trim(); if (!got) return;
    put(edit || 'log-' + Date.now(), { date: $('#r-date').value, min: +$('#r-min').value || 0, got, stuck: $('#r-stuck').value.trim(), del: false });
    if (!edit) try { localStorage.removeItem(DK); } catch (_) { } blank(); draw();
  };
  $('#r-cancel').onclick = blank;
  $('#r-logs').onclick = e => {
    const a = e.target.dataset; if (a.e) { edit = a.e; const l = it(edit); F.forEach(f => $('#r-' + f).value = l[f] || ''); $('#r-ft').textContent = '修改紀錄'; $('#r-cancel').hidden = false; $('#r-got').focus(); }
    if (a.x) { put(a.x, { del: true }); undo = a.x; if (edit === a.x) blank(); $('#r-undo').hidden = false; draw(); }
  };
  $('#r-undo button').onclick = () => { put(undo, { del: false }); $('#r-undo').hidden = true; draw(); };
  $('#r-copy').onclick = e => copy(e.target, draft());
  draw();
}
