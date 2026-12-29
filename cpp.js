/* 教學用 C++ 子集直譯器：原始碼 -> token -> 帶型別的 closure。
   runCpp(src, input) -> {out, error, line, warnings, starved}
   記憶體模型：每個可寫入的位置都是 (容器 o, 索引 k)，指標與參考就是 {o,k}。
   陣列/vector/string/struct/pair/map/set 都是 JS 陣列；char 是 0-255 數字；long long 是 BigInt。 */
(function (root) {
  class CppError extends Error { constructor(m, line) { super(m); this.line = line; } }
  const fail = (m, line) => { throw new CppError(m, line); };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bytes = s => Array.from(enc.encode(s));

  /* ---------- 斷詞 ---------- */
  const OPS = ['<<=', '>>=', '...', '::', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^='];
  const ESC = { n: 10, t: 9, r: 13, 0: 0, '\\': 92, "'": 39, '"': 34 };
  function lex(src) {
    const T = [], inc = new Set(); let i = 0, line = 1;
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (src.startsWith('/*', i)) {
        const e = src.indexOf('*/', i + 2); if (e < 0) fail('註解 /* 沒有用 */ 結束', line);
        line += src.slice(i, e).split('\n').length - 1; i = e + 2; continue;
      }
      if (c === '#') {
        let e = src.indexOf('\n', i); if (e < 0) e = src.length;
        const d = src.slice(i, e), m = d.match(/^#\s*include\s*[<"]([^>"]+)[>"]/);
        if (m) inc.add(m[1]); else fail('這裡只支援 #include，不支援其他 # 開頭的指令', line);
        i = e; continue;
      }
      if (/[A-Za-z_]/.test(c)) { const m = /^\w+/.exec(src.slice(i, i + 80))[0]; T.push({ t: 'id', v: m, line }); i += m.length; continue; }
      if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) {
        const m = /^(0[xX][\da-fA-F]+|[\d']*\.?\d*(?:[eE][+-]?\d+)?)([a-zA-Z]*)/.exec(src.slice(i, i + 80));
        const n = m[1].replace(/'/g, ''), suf = m[2].toLowerCase();
        if (suf && !/^(u|l|ll|ull|f)$/.test(suf)) fail(`看不懂 ${m[0]}：名稱不能用數字開頭`, line);
        const isF = !/^0x/i.test(n) && /[.eE]/.test(n);
        T.push({ t: isF ? 'dbl' : 'int', v: isF ? Number(n) : BigInt(/^0\d/.test(n) ? '0o' + n.slice(1) : n), ll: /l/.test(suf), line });
        i += m[0].length; continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1, b = [];
        for (; ;) {
          if (j >= src.length || src[j] === '\n') fail(c === '"' ? '字串少了結尾的雙引號 "' : "字元少了結尾的單引號 '", line);
          if (src[j] === c) break;
          if (src[j] === '\\') { const e = src[j + 1]; if (!(e in ESC)) fail(`不支援的跳脫字元 \\${e}`, line); b.push(ESC[e]); j += 2; continue; }
          const cp = String.fromCodePoint(src.codePointAt(j)); b.push(...bytes(cp)); j += cp.length;
        }
        if (c === "'" && b.length !== 1) fail("單引號裡只能放一個字元；字串請用雙引號 \"\"", line);
        T.push(c === '"' ? { t: 'str', v: b, line } : { t: 'chr', v: b[0], line }); i = j + 1; continue;
      }
      const op = OPS.find(o => src.startsWith(o, i)) || c;
      if (!OPS.includes(op) && !'+-*/%=<>!&|^~?:;,.(){}[]'.includes(op)) fail(`看不懂的符號「${op}」` + (/[，。；：（）「」“”‘’！]/.test(op) ? '，這是全形標點，請切換成英文輸入法' : ''), line);
      T.push({ t: 'op', v: op, line }); i += op.length;
    }
    T.push({ t: 'eof', v: '檔案結尾', line });
    return { T, inc };
  }

  /* ---------- 型別 ---------- */
  const ty = k => ({ k }), INT = ty('int'), LL = ty('ll'), U = ty('u'), DBL = ty('double'), CHR = ty('char'), BOOL = ty('bool'), STR = ty('string'), CSTR = ty('cstr'), VOID = ty('void'), AUTO = ty('auto'), COUT = ty('ostream'), CIN = ty('istream'), NUL = ty('null');
  const RANK = { bool: 0, char: 1, int: 2, u: 4, ll: 3, double: 5 };
  const isNum = t => t.k in RANK, isStr = t => t.k === 'string' || t.k === 'cstr', isSeq = t => ['vec', 'arr', 'string', 'cstr', 'map', 'set', 'deque'].includes(t.k);
  const elem = t => isStr(t) ? CHR : t.e;
  const show = t => ({ int: 'int', ll: 'long long', u: 'size_t', double: 'double', char: 'char', bool: 'bool', string: 'string', cstr: '字串常數', void: 'void', null: 'nullptr', fn: '函式', ostream: 'cout', istream: 'cin', vec: () => `vector<${show(t.e)}>`, deque: () => `deque<${show(t.e)}>`, arr: () => `${show(t.e)} 陣列`, ptr: () => show(t.e) + '*', map: () => `map<${show(t.e.a)}, ${show(t.e.b)}>`, set: () => `set<${show(t.e)}>`, pair: () => `pair<${show(t.a)}, ${show(t.b)}>`, struct: () => t.name, stack: () => 'stack', queue: () => 'queue', pq: () => 'priority_queue' }[t.k]);
  const name = t => { const s = show(t); return typeof s === 'function' ? s() : s || t.k; };
  const same = (a, b) => name(a) === name(b);

  function zero(t) {
    switch (t.k) {
      case 'int': case 'char': case 'double': case 'u': return 0;
      case 'll': return 0n; case 'bool': return false; case 'ptr': return null;
      case 'arr': return Array.from({ length: t.n }, () => zero(t.e));
      case 'pair': return [zero(t.a), zero(t.b)];
      case 'struct': return t.fields.map(f => zero(f.t));
      default: return [];
    }
  }
  // 區域變數沒給初值時，基本型別留 undefined，讀取時可以提醒
  function blank(t) {
    if (isNum(t) || t.k === 'ptr') return undefined;
    if (t.k === 'arr') return Array.from({ length: t.n }, () => blank(t.e));
    if (t.k === 'struct') return t.fields.map(f => blank(f.t));
    return zero(t);
  }
  function copier(t) {
    if (isNum(t) || t.k === 'ptr' || t.k === 'fn' || t.k === 'null') return v => v;
    if (isStr(t)) return v => v.slice();
    if (t.k === 'pair') { const a = copier(t.a), b = copier(t.b); return v => [a(v[0]), b(v[1])]; }
    if (t.k === 'struct') return v => { const c = t.fields.map(f => copier(f.t)); return (copier.s = v).map((x, i) => c[i](x)); };
    if (t.e) { const e = copier(t.e); return v => v.map(e); }
    return v => v;
  }
  function cmper(t, line) {
    if (isNum(t)) return (a, b) => a < b ? -1 : a > b ? 1 : 0;
    if (t.k === 'ptr') return (a, b) => (a && a.k) - (b && b.k);
    if (t.k === 'pair') { const a = cmper(t.a, line), b = cmper(t.b, line); return (x, y) => a(x[0], y[0]) || b(x[1], y[1]); }
    if (isStr(t) || t.k === 'vec') {
      const e = cmper(elem(t), line);
      return (x, y) => { const n = Math.min(x.length, y.length); for (let i = 0; i < n; i++) { const c = e(x[i], y[i]); if (c) return c; } return x.length - y.length; };
    }
    fail(`${name(t)} 沒辦法直接比大小` + (t.k === 'struct' ? '，排序時請自己寫比較函式' : ''), line);
  }
  function fmtG(x, p) {
    if (!isFinite(x)) return isNaN(x) ? 'nan' : x < 0 ? '-inf' : 'inf';
    if (x === 0) return '0'; p = p || 1;
    const [m, e] = x.toExponential(p - 1).split('e'), E = +e;
    const trim = s => s.includes('.') ? s.replace(/\.?0+$/, '') : s;
    if (E < -4 || E >= p) return trim(m) + 'e' + (E < 0 ? '-' : '+') + String(Math.abs(E)).padStart(2, '0');
    return trim(x.toFixed(Math.max(0, p - 1 - E)));
  }

  const HEAD = { cout: ['iostream'], cin: ['iostream'], endl: ['iostream'], vector: ['vector'], map: ['map'], unordered_map: ['unordered_map'], set: ['set'], unordered_set: ['unordered_set'], stack: ['stack'], queue: ['queue'], priority_queue: ['queue'], deque: ['deque', 'queue', 'stack'], sort: ['algorithm'], reverse: ['algorithm'], setprecision: ['iomanip'], setw: ['iomanip'], sqrt: ['cmath', 'math.h'], pow: ['cmath', 'math.h'], accumulate: ['numeric'], max_element: ['algorithm'], min_element: ['algorithm'], count: ['algorithm'], find: ['algorithm'], lower_bound: ['algorithm'], upper_bound: ['algorithm'], binary_search: ['algorithm'] };
  const STD = new Set([...Object.keys(HEAD), 'string', 'pair', 'fixed', 'max', 'min', 'swap', 'getline', 'make_pair', 'to_string', 'stoi', 'stoll', 'stod', 'greater', 'ios', 'ios_base', 'abs', 'ceil', 'floor', 'round']);
  const TYPES = new Set(['int', 'long', 'double', 'float', 'char', 'bool', 'void', 'auto', 'const', 'unsigned', 'short', 'signed', 'size_t', 'static', 'constexpr', 'string', 'vector', 'map', 'unordered_map', 'set', 'unordered_set', 'pair', 'stack', 'queue', 'priority_queue', 'deque']);
  const PLAIN = new Set(['int', 'long', 'double', 'float', 'char', 'bool', 'void', 'auto', 'const', 'unsigned', 'short', 'signed', 'size_t', 'static', 'constexpr']);
  const NOPE = { printf: '這裡不支援 printf，請用 cout', scanf: '這裡不支援 scanf，請用 cin', class: '這裡還不支援 class，可以先用 struct', template: '這裡不支援 template', new: '這裡不支援 new，請用 vector', delete: '這裡不支援 delete', try: '這裡不支援 try/catch', goto: '這裡不支援 goto', print: 'C++ 沒有 print，請用 cout << ... << endl;', elif: 'C++ 沒有 elif，請寫 else if', and: '請用 &&', or: '請用 ||', not: '請用 !', True: 'C++ 的真假值是小寫：true', False: 'C++ 的真假值是小寫：false', None: 'C++ 沒有 None', len: 'C++ 沒有 len()，請用 .size()', input: 'C++ 沒有 input()，請用 cin >> 變數;', def: 'C++ 定義函式要寫回傳型別，例如 int add(int a, int b)' };
  // 控制流程代碼
  const BRK = 1, CONT = 2, RET = 3;

  function runCpp(src, input = '', opt = {}) {
    const maxMs = opt.ms || 3000;
    let out = [], outLen = 0, cur = 0, warnings = [], starved = false, prec = 6, fixed = false, width = 0;
    const text = () => dec.decode(Uint8Array.from(out));
    try {
      const main = compile();
      main();
      return { out: text(), warnings, starved };
    } catch (e) {
      if (e instanceof CppError) return { out: text(), error: e.message, line: e.line || cur, warnings, starved };
      if (e instanceof RangeError && /call stack|recursion/i.test(e.message)) return { out: text(), error: '函式呼叫太多層了，檢查遞迴有沒有停下來的條件', line: cur, warnings, starved };
      if (e instanceof RangeError) return { out: text(), error: '數字或大小超出範圍：' + e.message, line: cur, warnings, starved };
      return { out: text(), error: '這段寫法超出這個練習環境支援的範圍（' + e.message + '）', line: cur, warnings, starved };
    }

    function compile() {
      const { T, inc } = lex(src); let p = 0, using = false;
      const G = [], structs = {}, funcs = {}, globals = new Map(); let scope = null, fn = null, loops = 0;
      const all = inc.has('bits/stdc++.h');
      const at = (v, n = 0) => T[p + n].v === v && (T[p + n].t === 'op' || T[p + n].t === 'id');
      const line = () => T[p].line;
      const eat = v => at(v) && ++p;
      const label = t => t.t === 'str' ? '字串' : t.t === 'chr' ? '字元' : String(t.v);
      function need(v) {
        if (eat(v)) return;
        const prev = T[p - 1] || T[0];
        if (v === ';') fail('這一行結尾少了分號 ;' + (T[p].t !== 'eof' ? `（讀到「${label(T[p])}」才發現）` : ''), prev.line);
        if (v === '}' && T[p].t === 'eof') fail('大括號沒有關好，少了 }', T[p].line);
        fail(`這裡應該要有「${v}」，卻看到「${label(T[p])}」`, T[p].t === 'eof' ? prev.line : line());
      }
      function ident() {
        if (T[p].t !== 'id') fail(`這裡應該是一個名稱，卻看到「${label(T[p])}」`, line());
        if (TYPES.has(T[p].v) && PLAIN.has(T[p].v)) fail(`「${T[p].v}」是保留字，不能當名稱`, line());
        return T[p++].v;
      }
      // std 名稱檢查：要有 #include，也要有 std:: 或 using
      function stdUse(n, qualified, ln) {
        if (HEAD[n] && !all && !HEAD[n].some(h => inc.has(h))) fail(`要用 ${n}，開頭要加上 #include <${HEAD[n][0]}>`, ln);
        if (!qualified && !using && !['sqrt', 'pow', 'abs', 'ceil', 'floor', 'round'].includes(n)) fail(`找不到 ${n}：請加上 using namespace std;，或寫成 std::${n}`, ln);
      }
      const isType = () => { if (T[p].t !== 'id') return false; let v = T[p].v; if (v === 'std' && T[p + 1].v === '::') return TYPES.has(T[p + 2].v); if (lookup(v)) return false; return TYPES.has(v) || v in structs; };
      function closeAngle() { if (T[p].v === '>>') { T[p] = { ...T[p], v: '>' }; return; } need('>'); }
      function parseType() {
        let c = false, ln = line();
        while (at('const') || at('static') || at('constexpr')) { if (at('static')) fail('這裡不支援 static', line()); c = true; p++; }
        const q = at('std') && !!(p += 2), n = T[p].v; let t;
        if (T[p].t !== 'id') fail(`這裡應該是型別，卻看到「${label(T[p])}」`, line());
        p++;
        if (TYPES.has(n) && !PLAIN.has(n)) stdUse(n, q, ln);
        if (n === 'unsigned' || n === 'signed') { if (n === 'unsigned') fail('這裡不支援 unsigned，請用 int 或 long long', ln); t = at('int') ? (p++, INT) : INT; }
        else if (n === 'long') { eat('long'); eat('int'); t = LL; }
        else if (n === 'short') { eat('int'); t = INT; }
        else if (n === 'int') t = INT; else if (n === 'double' || n === 'float') t = DBL; else if (n === 'char') t = CHR; else if (n === 'bool') t = BOOL;
        else if (n === 'void') t = VOID; else if (n === 'auto') t = AUTO; else if (n === 'size_t') t = U; else if (n === 'string') t = STR;
        else if (n in structs) t = structs[n];
        else if (TYPES.has(n)) {
          if (!at('<')) fail(`${n} 後面要用 < > 寫裡面放什麼型別，例如 ${/map|pair/.test(n) ? n + '<string, int>' : n + '<int>'}`, ln);
          p++; const a = [parseType()];
          let great = false;
          while (eat(',')) { if (at('greater') || (at('std') && T[p + 2].v === 'greater')) { if (at('std')) p += 2; p++; need('<'); if (!at('>') && !at('>>')) parseType(); closeAngle(); great = true; } else a.push(parseType()); }
          closeAngle();
          const two = /map|pair/.test(n); if (two && a.length < 2) fail(`${n} 需要兩個型別，例如 ${n}<string, int>`, ln);
          t = n === 'vector' ? { k: 'vec', e: a[0] } : n === 'deque' ? { k: 'deque', e: a[0] } : n === 'pair' ? { k: 'pair', a: a[0], b: a[1] } : /map/.test(n) ? { k: 'map', e: { k: 'pair', a: a[0], b: a[1] } } : /set/.test(n) ? { k: 'set', e: a[0] } : { k: n === 'priority_queue' ? 'pq' : n, e: a[0], great };
        } else fail(`不認識的型別「${n}」`, ln);
        while (at('const')) { c = true; p++; }
        while (at('*')) { p++; t = { k: 'ptr', e: t }; while (eat('const')); }
        return c ? { ...t, c: true } : t;
      }
      const uncon = t => t.c ? { ...t, c: false } : t;

      /* 範圍 */
      function lookup(n) { for (let s = scope; s; s = s.up) if (s.m.has(n)) return s.m.get(n); return globals.get(n); }
      function declare(n, t, ref, ln) {
        const m = scope ? scope.m : globals; if (m.has(n)) fail(`「${n}」已經宣告過了，不能再宣告一次`, ln);
        const v = { t, ref, g: !scope, s: scope ? fn.n++ : G.length }; if (!scope) G.push(undefined);
        m.set(n, v); return v;
      }
      const block = f => { scope = { m: new Map(), up: scope }; try { return f(); } finally { scope = scope.up; } };

      /* 轉型 */
      function conv(e, to, ln, what = '這裡') {
        const f = e.t, v = e.v;
        if (to.k === 'auto') return v;
        if (isNum(to) && isNum(f)) {
          if (to.k === f.k) return v;
          if (e.lit !== undefined && to.k === 'll') { const c = BigInt(Math.trunc(Number(e.lit))); return () => c; }
          switch (to.k) {
            case 'double': return x => Number(v(x));
            case 'bool': return x => !!v(x);
            case 'll': return f.k === 'double' ? x => { const y = v(x); return isFinite(y) ? BigInt.asIntN(64, BigInt(Math.trunc(y))) : 0n; } : x => BigInt(v(x));
            case 'u': return x => Number(v(x));
            case 'int': return f.k === 'll' ? x => Number(BigInt.asIntN(32, v(x))) : x => v(x) | 0;
            case 'char': return f.k === 'll' ? x => Number(v(x) & 255n) : x => v(x) & 255;
          }
        }
        if (to.k === 'string' && isStr(f)) return e.lo || f.k === 'cstr' ? x => v(x).slice() : v;
        if (to.k === 'ptr') {
          if (f.k === 'null' || e.lit === 0n) return () => null;
          if (f.k === 'arr' && same(f.e, to.e)) return x => ({ o: v(x), k: 0 });
          if (f.k === 'ptr' && same(f, to)) return v;
        }
        if (to.k === 'pair' && f.k === 'pair') { const a = conv({ t: f.a, v: o => o[0] }, to.a, ln), b = conv({ t: f.b, v: o => o[1] }, to.b, ln); return x => { const o = v(x); return [a(o), b(o)]; }; }
        if (to.k === 'bool' && f.k === 'ptr') return x => !!v(x);
        if (to.k === 'bool' && f.k === 'istream') return v;
        if (same(to, f) && f.k !== 'void') { if (!e.lo) return v; const c = copier(f); return x => c(v(x)); }
        if (f.k === 'void') fail('這個函式沒有回傳值（void），不能拿來用', ln);
        if (to.k === 'string' && f.k === 'char') fail("char 不能直接當成 string，字串請用雙引號 \"\"", ln);
        fail(`${what}需要 ${name(to)}，但拿到的是 ${name(f)}` + (isStr(f) && isNum(to) ? '（字串轉整數可以用 stoi）' : isNum(f) && to.k === 'string' ? '（數字轉字串可以用 to_string）' : ''), ln);
      }
      const cond = (e, ln) => conv(e, BOOL, ln, '條件');
      function init(t, ln) { // 讀取初值：{...} 或一般運算式
        if (!at('{')) return conv(assign(), t, ln, '初始值');
        p++; const el = [];
        const sub = i => t.k === 'pair' ? (i ? t.b : t.a) : t.k === 'struct' ? (t.fields[i] || fail(`${t.name} 只有 ${t.fields.length} 個成員，給太多了`, ln)).t : t.e || t;
        while (!at('}')) { el.push(init(sub(el.length), ln)); if (!eat(',')) break; }
        need('}');
        if (isNum(t) || t.k === 'ptr') { if (el.length > 1) fail('一個變數只能放一個值', ln); const z = zero(t); return el[0] || (() => z); }
        if (t.k === 'arr') { if (el.length > t.n) fail(`陣列大小是 ${t.n}，卻給了 ${el.length} 個初始值`, ln); return x => { const r = zero(t); el.forEach((f, i) => r[i] = f(x)); return r; }; }
        if (t.k === 'pair' || t.k === 'struct') return x => { const r = zero(t); el.forEach((f, i) => r[i] = f(x)); return r; };
        if (t.k === 'map' || t.k === 'set') { const ins = inserter(t, ln); return x => { const r = []; el.forEach(f => ins(r, f(x))); return r; }; }
        return x => el.map(f => f(x));
      }
      function bound(t, ln) { const key = t.k === 'map' ? t.e.a : t.e, c = cmper(key, ln), g = t.k === 'map' ? e => e[0] : e => e; return (r, k) => { let a = 0, b = r.length; while (a < b) { const m = (a + b) >> 1; if (c(g(r[m]), k) < 0) a = m + 1; else b = m; } return { i: a, hit: a < r.length && c(g(r[a]), k) === 0 }; }; }
      function inserter(t, ln) { const f = bound(t, ln); return (r, v) => { const h = f(r, t.k === 'map' ? v[0] : v); if (!h.hit) r.splice(h.i, 0, v); return h; }; }

      /* ---------- 運算式 ---------- */
      const val = (t, v, x) => ({ t, v, ...x });
      function lv(t, lo, lk, ln, nm) {
        const basic = isNum(t) || t.k === 'ptr';
        return { t, lo, lk, v: basic ? x => { const v = lo(x)[lk(x)]; if (v === undefined) fail(nm ? `變數 ${nm} 還沒有給值就被拿來用了` : '這個位置還沒有給值就被拿來用了', ln); return v; } : x => lo(x)[lk(x)] };
      }
      const refOf = (e, ln, m) => { if (!e.lo) fail(m || '這裡需要一個變數，不能放算出來的值', ln); return x => { const o = e.lo(x); return { o, k: e.lk(x) }; }; };
      const wr = (e, ln) => { if (!e.lo) fail('等號左邊必須是可以存值的變數', ln); if (e.t.c) fail('這是 const，不能修改', ln); return e; };

      function expr() { let e = assign(); while (at(',')) { p++; const a = e, b = assign(); e = val(b.t, x => { a.v(x); return b.v(x); }); } return e; }
      function assign() {
        const l = ternary(), ln = line();
        if (at('=')) {
          p++; wr(l, ln); const r = at('{') ? init(uncon(l.t), ln) : conv(assign(), uncon(l.t), ln, '等號左邊');
          return { t: l.t, lo: l.lo, lk: l.lk, asg: true, v: x => { const r0 = r(x), o = l.lo(x), k = l.lk(x); return o[k] = r0; } };
        }
        const op = T[p].v;
        if (T[p].t === 'op' && /^(\+|-|\*|\/|%|&|\||\^|<<|>>)=$/.test(op)) {
          p++; wr(l, ln); const r = assign(), o1 = op.slice(0, -1);
          if (l.t.k === 'string') {
            if (o1 !== '+') fail(`string 不能用 ${op}`, ln);
            if (r.t.k === 'char') return val(l.t, x => { const c = r.v(x), s = l.v(x); s.push(c); return s; }, { lo: l.lo, lk: l.lk });
            if (!isStr(r.t)) fail(`string 不能直接加上 ${name(r.t)}，數字請先用 to_string 轉成字串`, ln);
            return val(l.t, x => { const c = r.v(x).slice(), s = l.v(x); for (const y of c) s.push(y); return s; }, { lo: l.lo, lk: l.lk });
          }
          let O, K; const tmp = lv(l.t, () => O, () => K, ln);
          const f = conv(arith(o1, tmp, { ...r, v: () => tmpR }, ln), uncon(l.t), ln); let tmpR;
          return { t: l.t, lo: l.lo, lk: l.lk, v: x => { const rv = r.v(x), o = l.lo(x), k = l.lk(x); O = o; K = k; tmpR = rv; return o[k] = f(x); } };
        }
        return l;
      }
      function ternary() {
        const c = binary(0); if (!at('?')) return c;
        const ln = line(); p++; const f = cond(c, ln), a = assign(); need(':'); const b = assign();
        const t = isNum(a.t) && isNum(b.t) ? (a.t.k === b.t.k ? a.t : usual(a.t, b.t)) : isStr(a.t) && isStr(b.t) ? (a.t.k === b.t.k ? a.t : STR) : a.t, A = conv(a, t, ln), B = conv(b, t, ln);
        return val(uncon(t), x => f(x) ? A(x) : B(x));
      }
      const LV = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
      function binary(i) {
        if (i === LV.length) return unary();
        let a = binary(i + 1);
        while (T[p].t === 'op' && LV[i].includes(T[p].v)) {
          const op = T[p].v, ln = line(); p++;
          if (i === 7 && a.t.k === 'ostream') { a = output(a, ln); continue; }
          const b = binary(i + 1);
          if (i === 7 && a.t.k === 'istream') { if (op === '<<') fail('cin 的箭頭方向是 >>', ln); a = readTo(a, b, ln); continue; }
          if (i < 2) { const A = cond(a, ln), B = cond(b, ln); a = val(BOOL, i ? x => A(x) && B(x) : x => A(x) || B(x)); }
          else {
            if (i === 6 && a.cmp) warnings.push({ line: ln, m: '連續比較像 a < b < c 在 C++ 不會照數學意思算，請寫成 a < b && b < c' });
            a = i === 5 || i === 6 ? compare(op, a, b, ln) : arith(op, a, b, ln);
          }
        }
        return a;
      }
      const usual = (a, b) => { const t = RANK[a.k] >= RANK[b.k] ? a : b; return RANK[t.k] < 2 ? INT : uncon(t); };
      function compare(op, a, b, ln) {
        let c;
        if (isNum(a.t) && isNum(b.t)) {
          const t = usual(a.t, b.t); let A = conv(a, t, ln), B = conv(b, t, ln);
          if (t.k === 'u') { const a0 = A, b0 = B, w = v => v < 0 ? v + 18446744073709551616 : v; A = x => w(a0(x)); B = x => w(b0(x)); }
          return val(BOOL, { '==': x => A(x) === B(x), '!=': x => A(x) !== B(x), '<': x => A(x) < B(x), '>': x => A(x) > B(x), '<=': x => A(x) <= B(x), '>=': x => A(x) >= B(x) }[op], { cmp: true });
        }
        if ([a.t.k, b.t.k].every(k => k === 'ptr' || k === 'null' || k === 'arr')) { const g = e => x => { const v = e.v(x); return e.t.k === 'arr' ? { o: v, k: 0 } : v; }, A = g(a), B = g(b); if (/[<>]/.test(op)) c = (u, v) => u.k - v.k; else c = (u, v) => u === v || (u && v && u.o === v.o && u.k === v.k) ? 0 : 1; const h = pick(op); return val(BOOL, x => h(c(A(x), B(x)))); }
        if ((isStr(a.t) && isStr(b.t)) || same(a.t, b.t)) { if (a.t.k === 'struct') fail('struct 不能直接用 ' + op + ' 比較，請比較裡面的成員', ln); c = cmper(a.t, ln); const h = pick(op), A = a.v, B = b.v; return val(BOOL, x => h(c(A(x), B(x)))); }
        fail(`${name(a.t)} 和 ${name(b.t)} 不能互相比較` + (a.t.k === 'char' || b.t.k === 'char' ? "：char 要跟單引號的字元比，例如 'a'" : ''), ln);
      }
      const pick = op => ({ '==': c => c === 0, '!=': c => c !== 0, '<': c => c < 0, '>': c => c > 0, '<=': c => c <= 0, '>=': c => c >= 0 }[op]);
      function arith(op, a, b, ln) {
        if (op === '+' && (a.t.k === 'string' || b.t.k === 'string')) {
          const g = e => isStr(e.t) ? e.v : e.t.k === 'char' ? x => [e.v(x)] : fail(`string 不能直接加上 ${name(e.t)}，數字請先用 to_string 轉成字串`, ln), A = g(a), B = g(b);
          return val(STR, x => A(x).concat(B(x)));
        }
        if (isStr(a.t) || isStr(b.t)) fail(isStr(a.t) && isStr(b.t) && op === '+' ? '兩個雙引號字串不能直接相加，至少一邊要是 string 變數' : `字串不能用 ${op} 運算` + (op === '*' ? '（C++ 沒有 Python 的字串重複）' : ''), ln);
        const P = e => e.t.k === 'arr' ? val({ k: 'ptr', e: e.t.e }, x => ({ o: e.v(x), k: 0 })) : e;
        if (['ptr', 'arr'].includes(a.t.k) && '+-'.includes(op)) {
          a = P(a); b = P(b); const A = a.v, s = op === '+' ? 1 : -1;
          if (b.t.k === 'ptr' && s < 0) return val(INT, x => A(x).k - b.v(x).k);
          const B = conv(b, INT, ln); return val(a.t, x => { const q = A(x); return { o: q.o, k: q.k + s * B(x) }; });
        }
        if (!isNum(a.t) || !isNum(b.t)) { const bad = isNum(a.t) ? b.t : a.t; if (bad.k === 'void') fail('這個函式沒有回傳值（void），不能拿來計算', ln); fail(`${name(a.t)} 和 ${name(b.t)} 不能用 ${op} 運算`, ln); }
        const t = op === '<<' || op === '>>' ? usual(a.t, INT) : usual(a.t, b.t), A = conv(a, t, ln), B = conv(b, op === '<<' || op === '>>' ? INT : t, ln), z = () => fail('除以 0 了', ln);
        if (t.k === 'double') { const f = { '+': x => A(x) + B(x), '-': x => A(x) - B(x), '*': x => A(x) * B(x), '/': x => A(x) / B(x) }[op]; return f ? val(DBL, f) : fail(`小數不能用 ${op}` + (op === '%' ? '，取餘數只能用在整數' : ''), ln); }
        if (t.k === 'll') {
          const w = v => BigInt.asIntN(64, v);
          return val(LL, { '+': x => w(A(x) + B(x)), '-': x => w(A(x) - B(x)), '*': x => w(A(x) * B(x)), '/': x => { const n = A(x), d = B(x); return d ? w(n / d) : z(); }, '%': x => { const n = A(x), d = B(x); return d ? n % d : z(); }, '&': x => A(x) & B(x), '|': x => A(x) | B(x), '^': x => A(x) ^ B(x), '<<': x => w(A(x) << BigInt(B(x))), '>>': x => A(x) >> BigInt(B(x)) }[op]);
        }
        if (t.k === 'u') return val(U, { '+': x => A(x) + B(x), '-': x => A(x) - B(x), '*': x => A(x) * B(x), '/': x => { const n = A(x), d = B(x); return d ? Math.trunc(n / d) : z(); }, '%': x => { const n = A(x), d = B(x); return d ? n % d : z(); } }[op] || fail(`size_t 不支援 ${op}`, ln));
        const of = f => x => { const r = f(x); if (r !== (r | 0) && !of.done) { of.done = 1; warnings.push({ line: ln, m: 'int 溢位了：結果超過約 21 億，請改用 long long' }); } return r; };
        return val(INT, { '+': (g => x => g(x) | 0)(of(x => A(x) + B(x))), '-': (g => x => g(x) | 0)(of(x => A(x) - B(x))), '*': x => { const n = A(x), d = B(x), r = n * d; if (r > 2147483647 || r < -2147483648) of(() => r)(); return Math.imul(n, d); }, '/': x => { const n = A(x), d = B(x); return d ? (n / d) | 0 : z(); }, '%': x => { const n = A(x), d = B(x); return d ? (n % d) | 0 : z(); }, '&': x => A(x) & B(x), '|': x => A(x) | B(x), '^': x => A(x) ^ B(x), '<<': x => A(x) << B(x), '>>': x => A(x) >> B(x) }[op]);
      }
      function unary() {
        const ln = line();
        if (T[p].t === 'op') {
          if (eat('!')) { const f = cond(unary(), ln); return val(BOOL, x => !f(x)); }
          if (eat('-')) { const e = unary(); if (!isNum(e.t)) fail(`${name(e.t)} 前面不能加負號`, ln); if (e.lit !== undefined) { const n = -e.lit; return val(e.t, e.t.k === 'll' ? () => n : () => Number(n), { lit: n }); } const t = usual(e.t, INT), f = conv(e, t, ln); return val(t, t.k === 'int' ? x => -f(x) | 0 : x => -f(x)); }
          if (eat('+')) { const e = unary(), t = usual(e.t, INT); return val(t, conv(e, t, ln)); }
          if (eat('~')) { const e = unary(), t = usual(e.t, INT), f = conv(e, t, ln); return val(t, x => ~f(x)); }
          if (at('++') || at('--')) { const op = T[p++].v[0], e = wr(unary(), ln), s = step(e, op, ln); return { t: e.t, lo: x => (s(x), e.lo(x)), lk: e.lk, v: s }; }
          if (eat('&')) { const e = unary(); return val({ k: 'ptr', e: e.t }, refOf(e, ln, '& 後面要接變數才能取位址')); }
          if (eat('*')) {
            const e = unary(); if (e.t.k !== 'ptr') fail(`${name(e.t)} 不是指標，前面不能加 *`, ln);
            let q; return lv(e.t.e, x => { q = e.v(x); return deref(q, ln); }, () => q.k, ln);
          }
        }
        if (at('sizeof')) fail('這裡不支援 sizeof，請用 .size()', ln);
        return postfix(primary());
      }
      function deref(q, ln) { if (!q) fail('這個指標是 nullptr，沒有指向任何東西', ln); if (q.k < 0 || q.k >= q.o.length && Array.isArray(q.o)) fail('指標（或迭代器）指到範圍外面了', ln); return q.o; }
      function step(e, op, ln) { // 回傳新值
        const d = op === '+' ? 1 : -1;
        if (e.t.k === 'ptr') return x => { const o = e.lo(x), k = e.lk(x), q = o[k]; return o[k] = { o: q.o, k: q.k + d }; };
        if (!isNum(e.t)) fail(`${name(e.t)} 不能用 ${op}${op}`, ln);
        const chk = v => v === undefined ? fail('變數還沒有給值就被拿來用了', ln) : v;
        if (e.t.k === 'll') return x => { const o = e.lo(x), k = e.lk(x); return o[k] = BigInt.asIntN(64, chk(o[k]) + BigInt(d)); };
        if (e.t.k === 'int') return x => { const o = e.lo(x), k = e.lk(x); return o[k] = (chk(o[k]) + d) | 0; };
        if (e.t.k === 'char') return x => { const o = e.lo(x), k = e.lk(x); return o[k] = (chk(o[k]) + d) & 255; };
        return x => { const o = e.lo(x), k = e.lk(x); return o[k] = chk(o[k]) + d; };
      }
      function args(tyAt) { const a = []; need('('); while (!at(')')) { const it = at('{') && tyAt && tyAt(a.length); a.push(it ? { t: uncon(it), v: init(uncon(it), line()) } : assign()); if (!eat(',')) break; } need(')'); return a; }
      function primary() {
        const t = T[p], ln = t.line;
        if (t.t === 'int') { p++; const big = t.ll || t.v > 2147483647n; if (big) { const v = t.v; return val(LL, () => v, { lit: v }); } const v = Number(t.v); return val(INT, () => v, { lit: t.v }); }
        if (t.t === 'dbl') { p++; const v = t.v; return val(DBL, () => v); }
        if (t.t === 'chr') { p++; const v = t.v; return val(CHR, () => v); }
        if (t.t === 'str') { p++; let v = t.v; while (T[p].t === 'str') v = v.concat(T[p++].v); return val(CSTR, () => v); }
        if (at('(')) {
          p++;
          if (isType()) { const to = parseType(); need(')'); return val(to, conv(unary(), to, ln, '轉型')); }
          const e = expr(); need(')'); return { ...e, asg: false, cmp: false };
        }
        if (at('[')) return lambda();
        if (at('{')) fail('這裡不能直接放 { }', ln);
        if (t.t !== 'id') fail(`這裡應該是一個值，卻看到「${label(t)}」`, t.t === 'eof' ? T[p - 1].line : ln);
        if (at('true') || at('false')) { const v = t.v === 'true'; p++; return val(BOOL, () => v); }
        if (at('nullptr') || at('NULL')) { p++; return val(NUL, () => null); }
        if (at('static_cast')) { p++; need('<'); const to = parseType(); closeAngle(); need('('); const e = expr(); need(')'); return val(to, conv(e, to, ln)); }
        let n = t.v, q = false;
        if (n === 'std' && T[p + 1].v === '::') { p += 2; q = true; n = T[p].v; }
        const v = !q && lookup(n);
        if (v) {
          p++; const s = v.s;
          if (v.bind) return lv(v.t, x => v.bind(x), () => v.i, ln, n);
          if (v.ref) return v.g ? lv(v.t, () => G[s].o, () => G[s].k, ln, n) : lv(v.t, x => x[s].o, x => x[s].k, ln, n);
          return v.g ? lv(v.t, () => G, () => s, ln, n) : lv(v.t, x => x, () => s, ln, n);
        }
        if (!q && funcs[n]) { p++; return at('(') ? call(n, ln) : fnVal(n, ln); }
        if (isType() || (q && (p -= 2, isType() || (p += 2, false)))) { // 建構：string(3,'x')、vector<int>(5)、int(x)
          const ty0 = parseType(); if (at('{')) return val(ty0, init(ty0, ln));
          if (!at('(')) fail(`型別 ${name(ty0)} 不能放在這裡`, ln);
          if (isNum(ty0)) { p++; const e = expr(); need(')'); return val(ty0, conv(e, ty0, ln)); }
          return val(ty0, construct(ty0, ln));
        }
        if (STD.has(n)) { p++; stdUse(n, q, ln); return builtin(n, ln); }
        if (NOPE[n]) fail(NOPE[n], ln);
        if (n === 'Cout' || n === 'COUT' || n === 'Cin' || n === 'Endl') fail(`C++ 區分大小寫，請寫 ${n.toLowerCase()}`, ln);
        fail(`「${n}」還沒有宣告` + (T[p + 1].v === '(' ? '，找不到這個函式' : '，變數要先寫型別才能用，例如 int ' + n + ';'), ln);
      }
      function fnVal(n, ln) { const f = funcs[n][0]; return val({ k: 'fn', f }, () => f); }
      function bindArgs(f, a, ln) {
        if (a.length !== f.ps.length) fail(`函式 ${f.name} 需要 ${f.ps.length} 個參數，但給了 ${a.length} 個`, ln);
        return f.ps.map((q, i) => {
          if (!q.ref) return conv(a[i], uncon(q.t), ln, `第 ${i + 1} 個參數`);
          if (a[i].lo && same(a[i].t, q.t)) { if (a[i].t.c && !q.t.c) fail('const 變數不能傳給可以修改它的參考', ln); return refOf(a[i], ln); }
          if (!q.t.c) fail(`第 ${i + 1} 個參數是參考（&），要傳一個 ${name(q.t)} 變數進去`, ln);
          const c = conv(a[i], uncon(q.t), ln, `第 ${i + 1} 個參數`); return x => ({ o: [c(x)], k: 0 });
        });
      }
      function call(n, ln) {
        const a = args(i => funcs[n][0].ps[i] && funcs[n][0].ps[i].t), f = funcs[n].find(g => g.ps.length === a.length && g.ps.every((q, i) => same(q.t, a[i].t))) || funcs[n].find(g => g.ps.length === a.length) || funcs[n][0], A = bindArgs(f, a, ln);
        return val(f.r, x => { const fr = new Array(f.n || A.length); for (let i = 0; i < A.length; i++) fr[i] = A[i](x); if (!f.body) fail(`函式 ${n} 只有宣告，沒有寫內容`, ln); const r = invoke(f, fr); cur = ln; return r; });
      }
      function invoke(f, fr) { f.ret = undefined; const c = f.body(fr); if (c !== RET && f.r.k !== 'void' && f.name !== 'main') fail(`函式 ${f.name} 應該要 return 一個 ${name(f.r)}，但有一條路沒有 return`, f.line); return f.ret; }
      function lambda() {
        const ln = line(); p++; if (at('&') || at('=')) p++; else if (!at(']')) fail('這裡的 lambda 不支援指定擷取變數', ln); need(']');
        const f = { name: 'lambda', line: ln, n: 0, r: AUTO }, sf = fn, ss = scope, sl = loops; let outer = []; for (let s = scope; s; s = s.up) outer.push(...s.m.keys());
        fn = f; scope = { m: new Map(), up: null }; loops = 0; params(f); if (eat('->')) f.r = parseType();
        try { f.body = body(); } catch (e) { if (e instanceof CppError && outer.some(o => e.message.startsWith(`「${o}」還沒有宣告`))) fail('這裡的 lambda 不能使用外面的區域變數', e.line); throw e; }
        if (f.r.k === 'auto') f.r = VOID;
        fn = sf; scope = ss; loops = sl; return val({ k: 'fn', f }, () => f);
      }
      function params(f) {
        need('('); f.ps = [];
        if (at('void') && T[p + 1].v === ')') p++;
        while (!at(')')) {
          const ln = line(); if (!isType()) fail(`參數要寫型別，例如 int ${label(T[p])}`, ln);
          let t = parseType(); const ref = !!eat('&'); let n = T[p].t === 'id' ? ident() : '_' + f.ps.length;
          if (at('[')) { const d = []; while (eat('[')) { d.push(at(']') ? 0 : constInt()); need(']'); } for (let i = d.length - 1; i > 0; i--) t = { k: 'arr', e: t, n: d[i] }; t = { k: 'ptr', e: t }; }
          if (t.k === 'auto') fail('參數的型別不能寫 auto，請寫清楚型別', ln); if (at('=')) fail('這裡不支援參數預設值', ln);
          f.ps.push({ t, ref }); declare(n, t, ref, ln); if (!eat(',')) break;
        }
        need(')');
      }
      function constInt() { const ln = line(), e = assign(); let n; try { n = Number(e.v([])); } catch (_) { } if (!Number.isInteger(n) || (e.lit === undefined && e.lo && !e.t.c)) fail('陣列大小要是固定的數字；大小不固定時請用 vector', ln); if (n < 0 || n > 5e6) fail('陣列大小不合理', ln); return n; }

      /* 函式值當比較器 */
      function cmpFn(e, t, ln) {
        if (!e) return cmper(t, ln);
        if (e.great) { const c = cmper(t, ln); return (a, b) => c(b, a); }
        if (e.t.k !== 'fn' || e.t.f.ps.length !== 2) fail('比較函式要接收兩個參數並回傳 bool', ln);
        const f = e.t.f, q = f.ps.map(z => z.ref ? v => ({ o: [v], k: 0 }) : v => v);
        if (!f.ps.every(z => same(z.t, t))) fail(`比較函式的參數型別應該是 ${name(t)}`, ln);
        const lt = (a, b) => { const fr = new Array(f.n); fr[0] = q[0](a); fr[1] = q[1](b); return !!invoke(f, fr); };
        return (a, b) => lt(a, b) ? -1 : lt(b, a) ? 1 : 0;
      }
      function range(a, b, ln) { if (!a || !b || a.t.k !== 'ptr' && a.t.k !== 'arr' || b.t.k !== 'ptr') fail('這裡要給開頭和結尾，例如 v.begin(), v.end() 或 a, a + n', ln); const A = conv(a, { k: 'ptr', e: a.t.e }, ln); return [a.t.e, x => { const s = A(x), e = b.v(x); if (s.k < 0 || e.k > s.o.length) fail('範圍超出陣列了', ln); return [s.o, s.k, e.k]; }]; }
      function builtin(n, ln) {
        if (n === 'cout') return val(COUT, () => 0);
        if (n === 'cin') return val(CIN, () => true);
        if (n === 'endl') return val({ k: 'man' }, () => out.push(10));
        if (n === 'fixed') return val({ k: 'man' }, () => { fixed = true; });
        if (n === 'ios' || n === 'ios_base') { need('::'); if (ident() !== 'sync_with_stdio') fail('這裡只支援 ios::sync_with_stdio', ln); args(); return val(VOID, () => { }); }
        if (n === 'greater') { need('<'); if (!at('>')) parseType(); closeAngle(); args(); return { t: { k: 'fn' }, great: true, v: () => 0 }; }
        if (!at('(')) fail(`${n} 後面要加括號 ( )`, ln);
        const a = args(), cnt = (lo, hi = lo) => { if (a.length < lo || a.length > hi) fail(`${n} 的參數數量不對`, ln); }, num = (i, t) => conv(a[i], t, ln, n);
        if (n === 'setprecision') { cnt(1); const f = num(0, INT); return val({ k: 'man' }, x => { prec = f(x); }); }
        if (n === 'setw') { cnt(1); const f = num(0, INT); return val({ k: 'man' }, x => { width = f(x); }); }
        if (n === 'max' || n === 'min') {
          cnt(2); if (!isNum(a[0].t) || a[0].t.k !== a[1].t.k) if (!same(a[0].t, a[1].t)) fail(`${n} 的兩個值型別要一樣，現在是 ${name(a[0].t)} 和 ${name(a[1].t)}`, ln);
          const c = cmper(a[0].t, ln), s = n === 'max' ? 1 : -1; return val(uncon(a[0].t), x => { const u = a[0].v(x), v = a[1].v(x); return c(u, v) * s >= 0 ? u : v; });
        }
        if (n === 'swap') { cnt(2); if (!same(a[0].t, a[1].t)) fail('swap 的兩個變數型別要一樣', ln); const A = refOf(wr(a[0], ln), ln), B = refOf(wr(a[1], ln), ln); return val(VOID, x => { const u = A(x), v = B(x), t = u.o[u.k]; u.o[u.k] = v.o[v.k]; v.o[v.k] = t; }); }
        if (n === 'abs') { cnt(1); const t = usual(a[0].t, INT), f = num(0, t); return val(t, x => { const v = f(x); return v < 0 ? -v : v; }); }
        if (['sqrt', 'ceil', 'floor', 'round'].includes(n)) { cnt(1); const f = num(0, DBL), g = n === 'round' ? v => Math.sign(v) * Math.round(Math.abs(v)) : Math[n]; return val(DBL, x => g(f(x))); }
        if (n === 'pow') { cnt(2); const f = num(0, DBL), g = num(1, DBL); return val(DBL, x => f(x) ** g(x)); }
        if (n === 'to_string') { cnt(1); if (!isNum(a[0].t)) fail('to_string 只能轉數字', ln); const f = a[0].v, d = a[0].t.k === 'double'; return val(STR, x => { const v = f(x); return bytes(d ? v.toFixed(6) : String(typeof v === 'boolean' ? +v : v)); }); }
        if (/^sto/.test(n)) {
          cnt(1); const f = num(0, STR), t = n === 'stoi' ? INT : n === 'stoll' ? LL : DBL;
          return val(t, x => { const s = String.fromCharCode(...f(x)), m = (n === 'stod' ? /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i : /^\s*[+-]?\d+/).exec(s); if (!m) fail(`${n}：「${s}」不是數字`, ln); const w = m[0].trim().replace(/^\+/, ''); if (n === 'stoll') return BigInt(w); const v = Number(w); if (n === 'stoi' && v !== (v | 0)) fail('stoi：數字超過 int 的範圍', ln); return v; });
        }
        if (n === 'make_pair') { cnt(2); const t = a.map(e => e.t.k === 'cstr' ? STR : uncon(e.t)), A = num(0, t[0]), B = num(1, t[1]); return val({ k: 'pair', a: t[0], b: t[1] }, x => [A(x), B(x)]); }
        if (n === 'getline') { cnt(2); if (a[0].t.k !== 'istream' || a[1].t.k !== 'string') fail('getline 的寫法是 getline(cin, 字串變數)', ln); wr(a[1], ln); return val(CIN, x => { if (ipos >= IN.length) { starved = true; return false; } let e = IN.indexOf(10, ipos); if (e < 0) e = IN.length; a[1].lo(x)[a[1].lk(x)] = IN.slice(ipos, e); ipos = e + 1; return true; }); }
        const [et, rg] = range(a[0], a[1], ln);
        if (n === 'sort') { cnt(2, 3); const c = cmpFn(a[2], et, ln); return val(VOID, x => { const [o, s, e] = rg(x); const q = o.slice(s, e).sort(c); for (let i = 0; i < q.length; i++) o[s + i] = q[i]; }); }
        if (n === 'reverse') { cnt(2); return val(VOID, x => { const [o, s, e] = rg(x); const q = o.slice(s, e).reverse(); for (let i = 0; i < q.length; i++) o[s + i] = q[i]; }); }
        const PT = { k: 'ptr', e: et };
        if (n === 'max_element' || n === 'min_element') { const c = cmper(et, ln), g = n[1] === 'a' ? 1 : -1; return val(PT, x => { const [o, s, e] = rg(x); let b = s; for (let i = s + 1; i < e; i++) if (c(o[i], o[b]) * g > 0) b = i; return { o, k: b }; }); }
        if (n === 'accumulate') { cnt(3); const t = a[2].t, z = a[2].v; let V; const f = conv(arith('+', val(t, () => V[0]), val(et, () => V[1]), ln), t, ln); return val(t, x => { const [o, s, e] = rg(x); let r = z(x); for (let i = s; i < e; i++) { V = [r, o[i]]; r = f(x); } return r; }); }
        cnt(3); const k = conv(a[2], et, ln), c = cmper(et, ln);
        if (n === 'count') return val(INT, x => { const [o, s, e] = rg(x), v = k(x); let r = 0; for (let i = s; i < e; i++) if (!c(o[i], v)) r++; return r; });
        if (n === 'find') return val(PT, x => { const [o, s, e] = rg(x), v = k(x); let i = s; while (i < e && c(o[i], v)) i++; return { o, k: i }; });
        const lb = (x, up) => { const [o, s, e] = rg(x), v = k(x); let l = s, h = e; while (l < h) { const m = (l + h) >> 1; if (c(o[m], v) < up) l = m + 1; else h = m; } return { o, k: l, e, v }; };
        if (n === 'binary_search') return val(BOOL, x => { const r = lb(x, 0); return r.k < r.e && !c(r.o[r.k], r.v); });
        return val(PT, x => { const r = lb(x, n === 'upper_bound' ? 1 : 0); return { o: r.o, k: r.k }; });
      }

      /* 輸出入 */
      const IN = bytes(input.replace(/\r/g, '')); let ipos = 0;
      const write = b => { outLen += b.length; if (outLen > 200000) fail('輸出太多了，檢查迴圈會不會停', cur); if (width > b.length) for (let i = width - b.length; i; i--) out.push(32); width = 0; for (let i = 0; i < b.length; i++) out.push(b[i]); };
      const ascii = s => { const b = new Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
      function output(a, ln) {
        const e = binary(8), A = a.v, k = e.t.k, v = e.v; let f;
        if (e.t.k === 'man') f = v;
        else if (isStr(e.t)) f = x => write(v(x)); else if (k === 'char') f = x => write([v(x)]); else if (k === 'bool') f = x => write([v(x) ? 49 : 48]);
        else if (k === 'double') f = x => { const d = v(x); write(ascii(fixed && isFinite(d) ? d.toFixed(prec) : fmtG(d, prec))); };
        else if (k === 'u') f = x => { const d = v(x); write(ascii(d < 0 ? String(BigInt(d) + (1n << 64n)) : String(d))); };
        else if (isNum(e.t)) f = x => write(ascii(String(v(x))));
        else fail(k === 'void' ? '這個函式沒有回傳值（void），不能用 cout 印' : `cout 不能直接印 ${name(e.t)}` + (isSeq(e.t) ? '，要用迴圈一個一個印' : ''), ln);
        if (T[p].t === 'op' && T[p].v === '>>') fail('cout 的箭頭方向是 <<', ln);
        return val(COUT, x => { A(x); f(x); return 0; });
      }
      function readTo(a, b, ln) {
        if (!b.lo) fail(isStr(b.t) ? 'cin >> 後面要放變數；要印提示文字請用 cout' : 'cin >> 後面要放變數', ln); wr(b, ln);
        const k = b.t.k, A = a.v; if (!isNum(b.t) && k !== 'string') fail(`cin 不能直接讀進 ${name(b.t)}` + (isSeq(b.t) ? '，要用迴圈一個一個讀' : ''), ln);
        return val(CIN, x => {
          if (!A(x)) return false;
          while (ipos < IN.length && (IN[ipos] === 32 || IN[ipos] === 10 || IN[ipos] === 9)) ipos++;
          if (ipos >= IN.length) { starved = true; return false; }
          const o = b.lo(x), i = b.lk(x);
          if (k === 'char') { o[i] = IN[ipos++]; return true; }
          let e = ipos; while (e < IN.length && IN[e] !== 32 && IN[e] !== 10 && IN[e] !== 9) e++;
          if (k === 'string') { o[i] = IN.slice(ipos, e); ipos = e; return true; }
          const s = String.fromCharCode(...IN.slice(ipos, Math.min(e, ipos + 60))), m = (k === 'double' ? /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i : /^[+-]?\d+/).exec(s);
          if (!m) { o[i] = zero(b.t); fail(`輸入「${s}」不是數字，沒辦法讀進 ${name(b.t)} 變數`, ln); }
          ipos += m[0].length; const w = m[0].replace(/^\+/, '');
          if (k === 'll') o[i] = BigInt.asIntN(64, BigInt(w)); else { const v = Number(w); if (k === 'int' && v !== (v | 0)) fail(`輸入 ${w} 超過 int 的範圍，請改用 long long`, ln); o[i] = k === 'bool' ? !!v : v; }
          return true;
        });
      }

      /* 後綴：[] . -> () ++ -- 與容器方法 */
      function postfix(e) {
        for (; ;) {
          const ln = line();
          if (eat('[')) { const i = expr(); need(']'); e = index(e, i, ln); continue; }
          if (at('++') || at('--')) { const op = T[p++].v[0]; wr(e, ln); const s = step(e, op, ln), g = e.v; e = val(uncon(e.t), x => { const old = g(x); s(x); return old; }); continue; }
          if (at('.') || at('->')) {
            if (T[p].v === '->') { if (e.t.k !== 'ptr') fail('-> 只能用在指標，一般變數請用 .', ln); const g = e; let q; e = lv(g.t.e, x => { q = g.v(x); return deref(q, ln); }, () => q.k, ln); }
            else if (e.t.k === 'ptr') fail('指標要用 -> 取成員，不是 .', ln);
            p++; const m = T[p].t === 'id' ? T[p++].v : ident(); e = member(e, m, ln); continue;
          }
          if (at('(')) { if (e.t.k !== 'fn' || !e.t.f) fail(`${name(e.t)} 不是函式，不能呼叫`, ln); const f = e.t.f, A = bindArgs(f, args(), ln); e = val(f.r, x => { const fr = new Array(f.n); A.forEach((g, i) => fr[i] = g(x)); return invoke(f, fr); }); continue; }
          return e;
        }
      }
      function index(e, i, ln) {
        const k = e.t.k, B = e.v;
        if (k === 'map') { const K = conv(i, e.t.e.a, ln, 'map 的鍵'), f = bound(e.t, ln), vt = e.t.e.b; return lv(vt, x => { const r = B(x), key = K(x), h = f(r, key); if (!h.hit) r.splice(h.i, 0, [key, zero(vt)]); return r[h.i]; }, () => 1, ln); }
        if (!isNum(i.t) || i.t.k === 'double') fail('索引必須是整數', ln);
        const I = conv(i, INT, ln);
        if (k === 'ptr') { let q; return lv(e.t.e, x => { q = B(x); if (!q) fail('這個指標是 nullptr', ln); return q.o; }, x => { const o = q, j = o.k + I(x); return j >= 0 && j < o.o.length ? j : fail(`索引 ${j} 超出範圍（大小是 ${o.o.length}，可用 0 到 ${o.o.length - 1}）`, ln); }, ln); }
        if (!isSeq(e.t) || k === 'set') fail(`${name(e.t)} 不能用 [ ]`, ln);
        let O; const el = elem(e.t);
        return lv(e.t.c ? { ...el, c: true } : el, x => O = B(x), x => { const o = O, j = I(x), n = o.length; return j >= 0 && j < n ? j : fail(n ? `索引 ${j} 超出範圍（大小是 ${n}，可用 0 到 ${n - 1}）` : `索引 ${j} 超出範圍，裡面是空的`, ln); }, ln);
      }
      function member(e, m, ln) {
        const t = e.t, k = t.k, S = e.v;
        if (k === 'struct') { const i = t.fields.findIndex(f => f.n === m); if (i < 0) fail(`${t.name} 裡沒有叫 ${m} 的成員`, ln); const ft = t.fields[i].t; return lv(t.c ? { ...ft, c: true } : ft, S, () => i, ln, m); }
        if (k === 'pair') { const i = ['first', 'second'].indexOf(m); if (i < 0) fail('pair 只有 first 和 second', ln); const ft = i ? t.b : t.a; return lv(t.c ? { ...ft, c: true } : ft, S, () => i, ln, m); }
        if (k === 'istream') { if (m === 'tie' || m === 'ignore') { args(); return val(VOID, () => { if (m === 'ignore') ipos++; }); } fail(`這裡不支援 cin.${m}`, ln); }
        if (k === 'ostream') { args(); return val(VOID, () => { }); }
        if (!(isSeq(t) || ['stack', 'queue', 'pq'].includes(k)) || k === 'arr' || k === 'cstr') fail(k === 'arr' && /size|length/.test(m) ? '一般陣列沒有 .size()，要自己記住大小，或改用 vector' : `${name(t)} 沒有 .${m}`, ln);
        if (!at('(')) fail(`${m} 後面要加括號：.${m}()`, ln);
        const el = elem(t) || t.e, a = args(i => /^(push|push_back|push_front|insert)$/.test(m) ? el : k === 'map' || k === 'set' ? (k === 'map' ? el.a : el) : null), cnt = (lo, hi = lo) => { if (a.length < lo || a.length > hi) fail(`.${m}() 的參數數量不對`, ln); }, E = i => conv(a[i], k === 'map' ? el.a : el, ln, `.${m}()`), mut = () => { if (t.c) fail('這是 const，不能修改', ln); }, ne = o => o.length ? o : fail(`裡面是空的，不能用 .${m}()`, ln);
        const at0 = f => lv(el, x => ne(S(x)), x => f(S(x)), ln), seq = ['vec', 'string', 'deque'].includes(k), it = { k: 'ptr', e: el };
        if (m === 'size' || (m === 'length' && k === 'string')) { cnt(0); return val(U, x => S(x).length); }
        if (m === 'empty') { cnt(0); return val(BOOL, x => !S(x).length); }
        if (isSeq(t)) {
          if (m === 'begin') return val(it, x => ({ o: S(x), k: 0 })); if (m === 'end') return val(it, x => { const o = S(x); return { o, k: o.length }; });
          if (m === 'clear') { mut(); return val(VOID, x => { S(x).length = 0; }); }
        }
        if (seq) {
          if (m === 'push_back' || m === 'emplace_back') { mut(); if (m[0] === 'e' && el.k === 'pair' && a.length === 2) { const A = conv(a[0], el.a, ln), B = conv(a[1], el.b, ln); return val(VOID, x => { S(x).push([A(x), B(x)]); }); } cnt(1); const f = E(0); return val(VOID, x => { const v = f(x); S(x).push(v); }); }
          if (m === 'pop_back') { mut(); return val(VOID, x => { ne(S(x)).pop(); }); }
          if (m === 'push_front' && k === 'deque') { const f = E(0); return val(VOID, x => { S(x).unshift(f(x)); }); } if (m === 'pop_front' && k === 'deque') return val(VOID, x => { ne(S(x)).shift(); });
          if (m === 'back') return at0(o => o.length - 1); if (m === 'front') return at0(() => 0);
          if (m === 'at') { cnt(1); return index(e, a[0], ln); }
          if (m === 'resize' && k !== 'deque') { cnt(1, 2); mut(); const N = conv(a[0], INT, ln), f = a[1] ? E(1) : () => zero(el); return val(VOID, x => { const o = S(x), n = N(x); if (n < 0 || n > 5e6) fail('大小不合理', ln); while (o.length > n) o.pop(); while (o.length < n) o.push(f(x)); }); }
          if (m === 'erase' && k !== 'string') { cnt(1, 2); const A = a.map(z => z.v); return val(it, x => { const o = S(x), i = A[0](x).k, j = A[1] ? A[1](x).k : i + 1; if (i < 0 || j > o.length) fail('erase 的位置超出範圍', ln); o.splice(i, j - i); return { o, k: i }; }); }
          if (m === 'insert' && k !== 'string') { cnt(2); const f = E(1); return val(it, x => { const o = S(x), i = a[0].v(x).k; o.splice(i, 0, f(x)); return { o, k: i }; }); }
        }
        if (k === 'string') {
          if (m === 'substr') { cnt(1, 2); const A = conv(a[0], INT, ln), B = a[1] ? conv(a[1], INT, ln) : () => 1e9; return val(STR, x => { const s = S(x), i = A(x), n = B(x); if (i < 0 || i > s.length) fail(`substr 的起點 ${i} 超出字串長度 ${s.length}`, ln); return s.slice(i, n < 0 ? undefined : i + n); }); }
          if (m === 'find') { cnt(1, 2); const f = a[0].t.k === 'char' ? x => [a[0].v(x)] : conv(a[0], STR, ln), g = a[1] ? conv(a[1], INT, ln) : () => 0; return val(U, x => { const s = S(x), q = f(x); for (let i = g(x); i + q.length <= s.length; i++) { let j = 0; while (j < q.length && s[i + j] === q[j]) j++; if (j === q.length) return i; } return -1; }); }
          if (m === 'erase') { cnt(1, 2); const A = conv(a[0], INT, ln), B = a[1] ? conv(a[1], INT, ln) : () => 1e9; return val(VOID, x => { S(x).splice(A(x), B(x)); }); }
          if (m === 'insert') { cnt(2); const A = conv(a[0], INT, ln), B = conv(a[1], STR, ln); return val(VOID, x => { S(x).splice(A(x), 0, ...B(x)); }); }
        }
        if (k === 'map' || k === 'set') {
          const f = bound(t, ln);
          if (m === 'count') { cnt(1); const q = E(0); return val(U, x => +f(S(x), q(x)).hit); }
          if (m === 'find') { cnt(1); const q = E(0); return val(it, x => { const o = S(x), h = f(o, q(x)); return { o, k: h.hit ? h.i : o.length }; }); }
          if (m === 'lower_bound') { cnt(1); const q = E(0); return val(it, x => { const o = S(x); return { o, k: f(o, q(x)).i }; }); }
          if (m === 'erase') { cnt(1); mut(); if (a[0].t.k === 'ptr') return val(VOID, x => { const r = a[0].v(x); deref(r, ln); r.o.splice(r.k, 1); }); const q = E(0); return val(U, x => { const o = S(x), h = f(o, q(x)); if (h.hit) o.splice(h.i, 1); return +h.hit; }); }
          if (m === 'insert') { cnt(1); mut(); const ins = inserter(t, ln), q = conv(a[0], el, ln); return val(VOID, x => { ins(S(x), q(x)); }); }
        }
        if (k === 'stack' || k === 'queue' || k === 'pq') {
          if (m === 'push') { cnt(1); const f = E(0); if (k !== 'pq') return val(VOID, x => { S(x).push(f(x)); }); const c = cmper(el, ln), g = t.great ? -1 : 1; return val(VOID, x => { const o = S(x), v = f(x); let l = 0, h = o.length; while (l < h) { const q = (l + h) >> 1; if (c(o[q], v) * g < 0) l = q + 1; else h = q; } o.splice(l, 0, v); }); }
          if (m === 'pop') return val(VOID, k === 'queue' ? x => { ne(S(x)).shift(); } : x => { ne(S(x)).pop(); });
          if (m === 'top' && k !== 'queue') return at0(o => o.length - 1); if (m === 'front' && k === 'queue') return at0(() => 0); if (m === 'back' && k === 'queue') return at0(o => o.length - 1);
        }
        fail(`${name(t)} 沒有（或這裡不支援）.${m}()` + (m === 'append' ? '，C++ 請用 push_back' : ''), ln);
      }
      function construct(t, ln) { // Type(...) 或 Type name(...)
        const a = args(); if (!a.length) return () => zero(t);
        if (t.k === 'vec' || t.k === 'string' || t.k === 'set') {
          if (a.length === 2 && a[0].t.k === 'ptr') { const [et, r] = range(a[0], a[1], ln); if (!same(et, elem(t))) fail('兩邊裝的型別不一樣', ln); const c = copier(et), ins = t.k === 'set' && inserter(t, ln); return x => { const [o, s, e] = r(x); const q = o.slice(s, e).map(c); if (!ins) return q; const z = []; q.forEach(v => ins(z, v)); return z; }; }
          if (t.k !== 'set' && isNum(a[0].t) && (a.length === 2 || t.k === 'vec')) { const N = conv(a[0], INT, ln), f = a[1] ? conv(a[1], elem(t), ln) : () => zero(t.e); return x => { const n = N(x); if (n < 0 || n > 5e6) fail(`大小 ${n} 不合理`, ln); const r = new Array(n); for (let i = 0; i < n; i++) r[i] = f(x); if (f !== undefined && a[1] && !isNum(elem(t))) { const c = copier(elem(t)); for (let i = 0; i < n; i++) r[i] = c(r[i]); } return r; }; }
        }
        if (t.k === 'pair' && a.length === 2) { const A = conv(a[0], t.a, ln), B = conv(a[1], t.b, ln); return x => [A(x), B(x)]; }
        if (a.length === 1) return conv(a[0], t, ln, '初始值');
        fail(`不支援用這種方式建立 ${name(t)}`, ln);
      }

      /* ---------- 敘述 ---------- */
      let tick = 0, t0 = Date.now(), pausedMs = 0;
      const beat = ln => { cur = ln; if (!(++tick & 16383) && Date.now() - t0 > maxMs) fail('跑太久了，可能是無窮迴圈。檢查迴圈的條件會不會變成 false', ln); };
      function body() { need('{'); const L = []; while (!at('}')) { if (T[p].t === 'eof') need('}'); L.push(stmt()); } p++; return seqOf(L); }
      function seqOf(L) { L = L.filter(Boolean); const n = L.length; if (n === 1) return L[0]; if (n === 2) { const [a, b] = L; return x => a(x) || b(x); } return x => { for (let i = 0; i < n; i++) { const c = L[i](x); if (c) return c; } return 0; }; }
      function declStmt() { // 不含結尾分號
        const ln = line(), base = parseType(), L = [];
        if (at(';')) fail('宣告變數要寫名稱', ln);
        do {
          let t = base; const l0 = line(); while (eat('*')) t = { k: 'ptr', e: t };
          const ref = !!eat('&');
          if (at('[') && base.k === 'auto') { // auto [a, b] = pair
            p++; const a = ident(); need(','); const b = ident(); need(']'); need('='); const e = assign(); if (e.t.k !== 'pair') fail('auto [a, b] 要接一個 pair', l0);
            const h = declare('[' + a + ',' + b, e.t, false, l0), s = h.s, f = ref ? e.v : conv(e, uncon(e.t), l0); [a, b].forEach((q, i) => scope.m.set(q, { t: i ? e.t.b : e.t.a, bind: x => x[s], i })); L.push(x => { x[s] = f(x); return 0; }); continue;
          }
          const n = ident();
          if (t.k === 'void') fail('變數不能是 void', l0);
          if (at('[')) { const d = []; while (eat('[')) { if (at(']')) d.push(-1); else d.push(constInt()); need(']'); } for (let i = d.length - 1; i >= 0; i--) t = { k: 'arr', e: t, n: d[i], c: base.c }; }
          let f;
          if (ref) {
            need('='); const e = assign(); if (t.k === 'auto') t = { ...e.t, c: base.c || e.t.c }; if (!same(t, e.t)) fail(`參考的型別要一樣：${name(t)} 和 ${name(e.t)}`, l0);
            f = e.lo ? refOf(e, l0) : t.c ? x => ({ o: [e.v(x)], k: 0 }) : fail('參考要綁在一個變數上', l0);
          } else if (at('=') || at('{')) {
            const eq = eat('=');
            if (t.k === 'auto') { const e = assign(); t = e.t.k === 'cstr' ? STR : e.t.k === 'arr' ? { k: 'ptr', e: e.t.e } : { ...uncon(e.t), c: base.c }; f = conv(e, uncon(t), l0); }
            else if (t.k === 'arr' && t.n < 0) { if (T[p].t === 'str') fail('字元陣列請改用 string', l0); let d = 0, c = 1; for (let i = p + 1; T[i].t !== 'eof'; i++) { const v = T[i].t === 'op' ? T[i].v : ''; if ('{(['.includes(v) && v) d++; else if ('})]'.includes(v) && v) { if (!d--) { if (T[i - 1].v === '{') c = 0; break; } } else if (v === ',' && !d && T[i + 1].v !== '}') c++; } t = { ...t, n: c }; f = init(t, l0); }
            else { if (t.k === 'arr' && !at('{')) fail('陣列的初始值要用 { } 包起來', l0); f = init(uncon(t), l0); }
          } else if (at('(')) { f = isNum(t) ? (() => { p++; const c = conv(expr(), t, l0); need(')'); return c; })() : construct(t, l0); }
          else {
            if (t.k === 'auto') fail('auto 變數一定要給初始值', l0); if (t.c) fail('const 變數一定要給初始值', l0); if (t.k === 'arr' && (function neg(q) { return q.k === 'arr' && (q.n < 0 || neg(q.e)); })(t)) fail('陣列要寫大小', l0);
            const g = !scope, tt = t; f = g ? () => zero(tt) : () => blank(tt);
          }
          const v = declare(n, t, ref, l0), s = v.s; L.push(v.g ? x => { G[s] = f(x); return 0; } : x => { x[s] = f(x); return 0; });
          if (v.g && t.c && isNum(t)) try { G[s] = f([]); } catch (_) { }
        } while (eat(','));
        const r = seqOf(L); return x => { beat(ln); return r(x); };
      }
      function condExpr() { need('('); const ln = line(), e = expr(); need(')'); if (e.asg) warnings.push({ line: ln, m: '條件裡用了一個等號 =，這是「存值」；比較請用 ==' }); return cond(e, ln); }
      function stmt() {
        const ln = line();
        if (at('{')) return block(body);
        if (eat(';')) return null;
        if (T[p].t === 'id') {
          if (eat('if')) {
            const c = condExpr(); if (at(';')) warnings.push({ line: ln, m: 'if ( ) 後面多了分號，這樣 if 底下什麼都不會做' });
            const a = block(stmt) || (() => 0), b = eat('else') ? block(stmt) || (() => 0) : null;
            return b ? x => { beat(ln); return c(x) ? a(x) : b(x); } : x => { beat(ln); return c(x) ? a(x) : 0; };
          }
          if (at('else')) fail('這個 else 找不到對應的 if（檢查大括號，或 if 後面是不是多了分號）', ln);
          if (eat('while')) {
            const c = condExpr(); if (at(';')) warnings.push({ line: ln, m: 'while ( ) 後面多了分號，可能會變成無窮迴圈' }); loops++; const b = block(stmt) || (() => 0); loops--;
            return x => { for (; ;) { beat(ln); if (!c(x)) return 0; const r = b(x); if (r === BRK) return 0; if (r === RET) return r; } };
          }
          if (eat('do')) { loops++; const b = block(stmt) || (() => 0); loops--; if (!eat('while')) fail('do { } 後面要接 while (條件);', line()); const c = condExpr(); need(';'); return x => { do { beat(ln); const r = b(x); if (r === BRK) return 0; if (r === RET) return r; } while (c(x)); return 0; }; }
          if (eat('for')) return block(() => forStmt(ln));
          if (eat('return')) {
            const f = fn; if (at(';')) { p++; if (f.r.k !== 'void' && f.r.k !== 'auto') fail(`這個函式要回傳 ${name(f.r)}，return 後面要有值`, ln); return () => RET; }
            if (f.r.k === 'void') fail('void 函式不能 return 一個值', ln);
            let e; if (at('{')) e = init(f.r, ln); else { const g = assign(); if (f.r.k === 'auto') f.r = g.t.k === 'cstr' ? STR : uncon(g.t); e = conv(g, f.r, ln, 'return '); } need(';'); return x => { cur = ln; const v = e(x); f.ret = v; return RET; };
          }
          if (at('break') || at('continue')) { const v = T[p++].v, c = v === 'break' ? BRK : CONT; if (!loops && !(c === BRK && fn.sw)) fail(`${v} 只能寫在迴圈裡`, ln); need(';'); return () => c; }
          if (eat('switch')) return switchStmt(ln);
          if (at('struct')) { structDef(); return null; }
          if (at('using')) { useStd(); return null; }
          if (NOPE[T[p].v] && !lookup(T[p].v) && !funcs[T[p].v]) fail(NOPE[T[p].v], ln);
          if (isType() && !(['(', '{'].includes(T[p + 1].v))) { const d = declStmt(); need(';'); return d; }
          if (T[p + 1].t === 'id' && !lookup(T[p].v) && !STD.has(T[p].v) && T[p].v !== 'std') fail(`不認識的型別「${T[p].v}」`, ln);
        }
        const e = expr(); need(';'); const v = e.v;
        if (e.cmp) warnings.push({ line: ln, m: '這行只有比較、沒有存值；要存值請用一個等號 =' });
        return x => { beat(ln); v(x); return 0; };
      }
      function forStmt(ln) {
        need('('); let i0 = null;
        // range-for：往前看有沒有 「名稱 :」
        let d = 0, rf = false; for (let i = p; T[i].t !== 'eof'; i++) { const v = T[i].t === 'op' ? T[i].v : ''; if (v === '(') d++; if (v === ')' && !d--) break; if (v === ';' || v === '?') break; if (v === ':' && !d) { rf = true; break; } }
        if (rf) {
          let t = parseType(); const ref = !!eat('&'), l0 = line(); let ns; if (eat('[')) { ns = [ident()]; while (eat(',')) ns.push(ident()); need(']'); } else ns = ident(); need(':');
          const c = at('{') ? null : expr(); if (!c) fail('請先把 { } 存進 vector 再用迴圈走訪', l0); if (!isSeq(c.t)) fail(`${name(c.t)} 不能用 for ( : ) 走訪` + (isNum(c.t) ? '；要數數字請寫 for (int i = 0; i < n; i++)' : ''), l0); need(')');
          const el = elem(c.t), C = c.v; if (t.k === 'auto') t = { ...el, c: t.c || c.t.c }; else if (ref && !same(t, el)) fail(`參考的型別應該是 ${name(el)}`, l0);
          let s, set;
          if (Array.isArray(ns)) { if (el.k !== 'pair' || ns.length !== 2) fail('[a, b] 只能用在 pair 或 map', l0); s = declare('[]', el, false, l0).s; ns.forEach((q, i) => scope.m.set(q, { t: i ? el.b : el.a, bind: x => x[s], i })); const cp = copier(el); set = ref ? (x, o, i) => { x[s] = o[i]; } : (x, o, i) => { x[s] = cp(o[i]); }; }
          else { s = declare(ns, t, ref, l0).s; let O, I; const cv = ref ? null : conv(lv(el, () => O, () => I, l0), uncon(t), l0); set = ref ? (x, o, i) => { x[s] = { o, k: i }; } : (x, o, i) => { O = o; I = i; x[s] = cv(x); }; }
          loops++; const b = block(stmt) || (() => 0); loops--;
          return x => { const o = C(x); for (let i = 0; i < o.length; i++) { beat(ln); set(x, o, i); const r = b(x); if (r === BRK) return 0; if (r === RET) return r; } return 0; };
        }
        if (!at(';')) i0 = isType() ? declStmt() : (e => x => { e.v(x); return 0; })(expr());
        if (at(',')) fail('for 的三個部分要用分號 ; 隔開', ln); need(';');
        const c = at(';') ? () => true : cond(expr(), ln); need(';'); const u = at(')') ? () => 0 : expr().v; need(')');
        if (at(';')) warnings.push({ line: ln, m: 'for ( ) 後面多了分號，這樣迴圈裡什麼都不會做' });
        loops++; const b = block(stmt) || (() => 0); loops--;
        return x => { if (i0) i0(x); for (; ;) { beat(ln); if (!c(x)) return 0; const r = b(x); if (r === BRK) return 0; if (r === RET) return r; u(x); } };
      }
      function switchStmt(ln) {
        need('('); const e = expr(); need(')'); if (!isNum(e.t) || e.t.k === 'double') fail('switch 只能用在整數或字元', ln); need('{');
        const L = [], C = new Map(); let def = -1; fn.sw = (fn.sw || 0) + 1;
        block(() => { while (!at('}')) { if (T[p].t === 'eof') need('}'); if (eat('case')) { const q = ternary(); C.set(String(Number(q.v([]))), L.length); need(':'); } else if (eat('default')) { need(':'); def = L.length; } else { const s = stmt(); if (s) L.push(s); } } p++; }); fn.sw--;
        return x => { beat(ln); let i = C.get(String(Number(e.v(x)))); if (i === undefined) i = def; if (i < 0) return 0; for (; i < L.length; i++) { const r = L[i](x); if (r === BRK) return 0; if (r) return r; } return 0; };
      }
      function structDef() {
        p++; const ln = line(), n = ident(); need('{'); const t = structs[n] = { k: 'struct', name: n, fields: [] };
        while (!at('}')) {
          if (T[p].t === 'eof') need('}');
          const l0 = line(); if (at(n) && T[p + 1].v === '(') fail('這裡不支援建構子，請用 { } 給初始值', l0); const b = parseType();
          do { let q = b; const m = ident(); if (at('(')) fail('這裡的 struct 只能放資料，不支援成員函式', l0); const d = []; while (eat('[')) { d.push(constInt()); need(']'); } for (let i = d.length - 1; i >= 0; i--) q = { k: 'arr', e: q, n: d[i] }; if (at('=')) fail('這裡不支援成員預設值', l0); if (q === t) fail('struct 不能直接放自己，要用指標', l0); t.fields.push({ n: m, t: q }); } while (eat(','));
          need(';');
        }
        p++; if (!eat(';')) fail('struct 的 } 後面要加分號 ;', T[p - 1].line);
      }
      function useStd() { p++; if (eat('namespace')) { if (!eat('std')) fail('這裡應該寫 using namespace std;', line()); using = true; need(';'); } else fail('這裡只支援 using namespace std;', line()); }

      /* ---------- 頂層 ---------- */
      const ginit = [];
      while (T[p].t !== 'eof') {
        const ln = line();
        if (at('using')) { useStd(); continue; }
        if (at('struct')) { structDef(); continue; }
        if (eat(';')) continue;
        if (at('}')) fail('多了一個 }，前面的大括號已經關好了', ln);
        if (NOPE[T[p].v]) fail(NOPE[T[p].v], ln);
        if (!isType()) fail(at('main') ? 'main 前面要寫 int：int main()' : T[p].t === 'id' && !TYPES.has(T[p].v) && T[p + 1].t === 'id' ? `不認識的型別「${T[p].v}」` : `「${label(T[p])}」不能直接寫在函式外面，程式要放在 int main() { } 裡（也可能是前面多了一個 }）`, ln);
        const save = p, r = parseType();
        if (T[p].t === 'id' && T[p + 1].v === '(' && (T[p + 2].v === ')' || (p += 2, isType() ? (p -= 2, true) : (p -= 2, false)))) {
          const f = { name: ident(), r, line: ln, n: 0 }; fn = f; scope = { m: new Map(), up: null }; params(f); f.n = Math.max(f.n, f.ps.length);
          const L = funcs[f.name] = funcs[f.name] || [], old = L.find(g => g.ps.length === f.ps.length && g.ps.every((q, i) => same(q.t, f.ps[i].t))); const g = old || f; if (!old) L.push(f);
          if (eat(';')) { scope = null; continue; }
          if (old && old.body) fail(`函式 ${f.name} 定義了兩次`, ln);
          if (old) { old.n = f.n; old.line = ln; fn = old; }
          if (!at('{')) fail(`函式 ${f.name} 的內容要用 { } 包起來`, ln);
          g.body = body(); scope = null; fn = null;
        } else { p = save; const d = declStmt(); need(';'); ginit.push(d); }
      }
      if (!funcs.main) fail('找不到 int main()，程式要從 main 開始執行', 1);
      return () => { t0 = Date.now(); ginit.forEach(f => f([])); invoke(funcs.main[0], new Array(funcs.main[0].n)); };
    }
  }
  root.runCpp = runCpp;
  if (typeof module !== 'undefined') module.exports = { runCpp };
})(typeof window !== 'undefined' ? window : globalThis);
