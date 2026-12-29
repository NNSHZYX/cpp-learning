/* 熟練度（#mastery）。題目多存三個欄位：rev 隔天以後重寫成功的次數、last 上次成功時間、rv 正在複習；
   測驗多存 miss：第一次就答對為 0。分數只由這些紀錄算出，沒有另外存。 */
const GAP = [3, 7, 14, 30], LEVELS = [[90, '精通', 4], [70, '熟練', 3], [40, '學會', 2], [1, '起步', 1], [0, '未開始', 0]];
const levelOf = n => LEVELS.find(l => n >= l[0]);
const quizKeys = l => { const q = [].concat(l.quiz); return q.map((_, n) => 'quiz-' + l.id + (q.length > 1 ? '-' + n : '')); };
const taskScore = r => r.done ? Math.min(100, (r.seen ? 40 : 60) + 20 * (r.rev || 0)) : 0;
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const lessonScore = (l, it) => Math.round(.8 * avg(l.tasks.map(t => taskScore(it(t.id)))) + .2 * avg(quizKeys(l).map(k => it(k).done ? (it(k).miss ? 60 : 100) : 0)));
const lastOf = r => r.last || r.at || r.t || 0;
const dueAt = r => { const d = new Date(lastOf(r)); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + GAP[Math.min(r.rev || 0, 3)]); };
const isDue = r => !!r.done && dueAt(r) <= Date.now();
const meter = n => `<span class="mt" aria-hidden="true">${[1, 2, 3, 4].map(k => `<b${k <= levelOf(n)[2] ? ' class="y"' : ''}></b>`).join('')}</span>`;

function masteryView(M, { it, esc, review }) {
  const all = LESSONS.flatMap(l => l.tasks.map(t => ({ ...t, l, r: it(t.id) }))), due = all.filter(t => isDue(t.r)).sort((a, b) => dueAt(a.r) - dueAt(b.r)), next = all.filter(t => t.r.done && !isDue(t.r)).sort((a, b) => dueAt(a.r) - dueAt(b.r)).slice(0, 5);
  const S = LESSONS.map(l => ({ l, n: lessonScore(l, it) })), tot = Math.round(avg(S.map(x => x.n))), cnt = LEVELS.slice(0, 4).map(v => [v[1], S.filter(x => levelOf(x.n)[1] === v[1]).length]);
  const tip = l => {
    const T = l.tasks.map(t => ({ ...t, r: it(t.id) })), a = T.find(t => !t.r.done), q = quizKeys(l).filter(k => !it(k).done).length, d = T.find(t => isDue(t.r));
    return d ? `該複習「${d.title}」了` : a ? `完成練習「${a.title}」` : q ? `還有 ${q} 題小測驗` : lessonScore(l, it) >= 90 ? '保持得很好' : `${md(dueAt(T.sort((x, y) => dueAt(x.r) - dueAt(y.r))[0].r))} 起可以複習加分`;
  };
  const row = t => `<li><div><b>${esc(t.title)}</b><span class="dim">　${esc(t.l.title)}</span><br><span class="dim">上次寫對：${md(new Date(lastOf(t.r)))}，已複習 ${t.r.rev || 0} 次</span></div><button class="go" data-r="${t.id}">重寫複習</button></li>`;
  M.innerHTML = `<section class="band"><div class="stat"><p><b>${tot}</b>整體熟練度，滿分 100</p>${cnt.map(c => `<p><b>${c[1]}</b>${c[0]}的課</p>`).join('')}</div></section>
  <section class="band"><h3>今天該複習</h3>${due.length ? `<ul class="rvl">${due.map(row).join('')}</ul>` : `<p style="margin-top:8px">${all.some(t => t.r.done) ? '今天沒有到期的題目。' : '通過練習題之後，過 3 天會出現在這裡提醒你重寫。'}</p>`}${next.length ? `<p class="note dim">接下來：${next.map(t => `${esc(t.title)}（${md(dueAt(t.r))}）`).join('、')}</p>` : ''}</section>
  <section class="band"><h3>每課熟練度</h3><div class="msg">${LINES.map((L, i) => `<div><h4>${L.name}</h4>${S.filter(x => x.l.line === i).map(({ l, n }) => `<a href="#${l.id}"><span class="a">${esc(l.title)}</span><span class="z">${levelOf(n)[1]} ${n}</span><i><u style="width:${n}%;background:var(--${L.c})"></u></i><span class="dim">${esc(tip(l))}</span></a>`).join('')}</div>`).join('')}</div></section>
  <section class="band"><h3>分數怎麼算</h3><table><thead><tr><th>項目</th><th>得分</th></tr></thead><tbody>
    <tr><td>練習題（佔 80%）</td><td>自己寫出來 60 分，通過前看過解答 40 分</td></tr>
    <tr><td>隔天以後重寫成功</td><td>每次加 20 分，最多到 100 分；中途看解答就不算</td></tr>
    <tr><td>小測驗（佔 20%）</td><td>第一次就答對 100 分，答錯後才答對 60 分</td></tr>
    <tr><td>等級</td><td>40 分學會，70 分熟練，90 分精通</td></tr></tbody></table>
    <p class="note">複習的間隔是 3、7、14、30 天，每成功一次就拉長。這是平台自己的估算，不等於 APCS 級分。</p></section>`;
  M.querySelectorAll('[data-r]').forEach(b => b.onclick = () => review(b.dataset.r));
}
