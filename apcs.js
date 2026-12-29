/* APCS。格式同 lessons.js；quiz 可以是陣列，src 是要讀的 C 程式。 */
const V = body => `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

${body}`;
const main_ = b => `int main() {\n${b}\n    return 0;\n}\n`;
LINES.push({ name: 'APCS', c: 'orange' });
LESSONS.push(
{ id: 'apcs-read', line: 3, title: '考試說明與識讀',
  text: [
    'APCS 分兩科。<strong>程式識讀</strong>是 30 題單選、90 分鐘，考你能不能看懂程式。<strong>程式實作</strong>是 3 題、120 分鐘，要自己寫程式，報名時先選題本等級，而題本決定你最高能拿幾級分。',
    '識讀選 C 題本時，程式會用 C 的寫法。最大的差別是輸出：<code>printf("%d\\n", x);</code> 就是 <code>cout &lt;&lt; x &lt;&lt; endl;</code>，<code>%d</code> 的位置會換成後面的整數。其他語法和你學的幾乎一樣。',
    '讀程式的訣竅是「列表追蹤」：在紙上替每個變數開一欄，跑一圈寫一列，不要用心算。'],
  extra: `<h3>題本與級分</h3><table><thead><tr><th>實作題本</th><th>主要範圍</th><th>可拿級分（滿分 300）</th></tr></thead><tbody>
<tr><td>初級</td><td>輸入輸出、運算、條件、迴圈</td><td>150 分以上：2 級</td></tr>
<tr><td>中級</td><td>陣列、字元與字串</td><td>100 分：2 級；150 分以上：3 級</td></tr>
<tr><td>中高級</td><td>函式與遞迴、堆疊與佇列、簡單的樹與圖、二分搜、DFS</td><td>100 分：3 級；150 分以上：4 級</td></tr>
<tr><td>高級</td><td>樹與圖、動態規劃、分治、貪心、複雜度</td><td>100 分：4 級；150 分以上：5 級</td></tr></tbody></table>
<p class="note">識讀的級分：90 分以上 5 級、70 分以上 4 級、50 分以上 3 級、30 分以上 2 級。</p>
<p class="note">範圍與級分是 2026 年 12 月 22 日從民間整理的資料查到的，報名前請以 <a href="https://apcs.csie.ntnu.edu.tw/">APCS 官網</a>為準。這裡的題目都是自編的練習題，不是歷屆試題。</p>`,
  py: 'x = 5\nprint(x)\nprint("a =", x)\n\n# C 的寫法：\n# printf("%d\\n", x);\n# printf("a = %d\\n", x);',
  code: W('    // 追蹤練習：先在紙上寫出每一圈的 i 和 s，再按執行對答案\n    int s = 0;\n    for (int i = 1; i < 20; i = i * 2) {\n        s = s + i;\n        cout << "i=" << i << " s=" << s << endl;\n    }'),
  quiz: [
    { q: '執行後會印出什麼？', src: 'int s = 0;\nfor (int i = 1; i <= 10; i = i + 3)\n    s = s + i;\nprintf("%d", s);', o: ['12', '22', '35', '55'], a: 1, why: 'i 依序是 1、4、7、10，總和 22。' },
    { q: '執行後會印出什麼？', src: 'int a = 3, b = 7;\na = a + b;\nb = a - b;\na = a - b;\nprintf("%d %d", a, b);', o: ['3 7', '10 3', '7 3', '7 10'], a: 2, why: '這三行把 a 和 b 互換：a=10、b=3、a=7。' },
    { q: '執行後會印出什麼？', src: 'int c = 0;\nfor (int i = 0; i < 5; i++)\n    for (int j = i; j < 5; j++)\n        c++;\nprintf("%d", c);', o: ['15', '10', '20', '25'], a: 0, why: '內層依序跑 5、4、3、2、1 圈，共 15。' },
    { q: 'f(6) 的回傳值是多少？', src: 'int f(int n) {\n    if (n <= 1) return 1;\n    return f(n - 1) + f(n - 3);\n}\nprintf("%d", f(6));', o: ['6', '13', '8', '9'], a: 3, why: '由小往大算：f(1)=1、f(2)=1+1=2、f(3)=2+1=3、f(4)=3+1=4、f(5)=4+2=6、f(6)=6+3=9。' },
    { q: '執行後會印出什麼？', src: 'int a[5] = {4, 2, 5, 1, 3};\nfor (int i = 0; i < 4; i++)\n    if (a[i] > a[i + 1]) {\n        int t = a[i];\n        a[i] = a[i + 1];\n        a[i + 1] = t;\n    }\nfor (int i = 0; i < 5; i++)\n    printf("%d ", a[i]);', o: ['1 2 3 4 5', '2 4 1 3 5', '2 4 5 1 3', '4 2 1 3 5'], a: 1, why: '這是氣泡排序的「一輪」，只保證最大的 5 走到最後面。' },
    { q: '執行後會印出什麼？', src: 'int x = 13, n = 0;\nwhile (x > 0) {\n    if (x % 2 == 1) n++;\n    x = x / 2;\n}\nprintf("%d", n);', o: ['4', '2', '6', '3'], a: 3, why: 'x 依序是 13、6、3、1，其中 13、3、1 是奇數。這段程式在數二進位有幾個 1。' },
    { q: '執行後會印出什麼？', src: 'int x = 5;\nif (x > 3)\n    x = x + 1;\nif (x > 5)\n    x = x * 2;\nelse\n    x = 0;\nprintf("%d", x);', o: ['6', '0', '12', '10'], a: 2, why: '第二個 if 是獨立的，前面已經把 x 改成 6，所以 6 > 5 成立，得到 12。' },
    { q: 'n 個元素的陣列中，這段程式的比較次數大約和什麼成正比？', src: 'for (int i = 0; i < n; i++)\n    for (int j = i + 1; j < n; j++)\n        if (a[i] == a[j]) c++;', o: ['n', 'n²', 'n log n', '2 的 n 次方'], a: 1, why: '比較次數是 n(n-1)/2，n 變兩倍時大約變四倍。' }],
  tasks: [
    { id: 'apcs-read-1', title: '抓蟲：平均分數', d: '這支程式要輸入 n 和 n 個分數，印出平均，有小數就要印出小數。裡面有<strong>兩個錯誤</strong>，請找出來改好。', tests: ['2\n3 4', '4\n10 20 30 40', '3\n1 1 2'], hint: '迴圈裡的 s 有沒有累加？兩個整數相除會怎樣？',
      start: W('    int n, s = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int x = 0;\n        cin >> x;\n        s = x;\n    }\n    cout << s / n << endl;'), sol: W('    int n, s = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int x = 0;\n        cin >> x;\n        s += x;\n    }\n    cout << (double)s / n << endl;') },
    { id: 'apcs-read-2', title: '抓蟲：第二大', d: '這支程式要印出 n 個<strong>互不相同</strong>的整數中第二大的數（n 至少是 2），但某些輸入會答錯。請改好它。', tests: ['4\n1 5 3 4', '3\n9 7 8', '2\n-5 -9'], hint: '輸入 9 7 8 時追蹤一次：x 沒有超過最大值，但可能超過第二大。初值也要想想全是負數的情況。',
      start: W('    int n, first = 0, second = 0;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int x;\n        cin >> x;\n        if (x > first) {\n            second = first;\n            first = x;\n        }\n    }\n    cout << second << endl;'),
      sol: W('    int n, first = -2000000000, second = -2000000000;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int x;\n        cin >> x;\n        if (x > first) {\n            second = first;\n            first = x;\n        } else if (x > second) {\n            second = x;\n        }\n    }\n    cout << second << endl;') }] },
{ id: 'apcs-grid', line: 3, title: '中級：二維陣列',
  text: [
    '二維陣列就是表格：<code>int a[3][4]</code> 有 3 列 4 欄，<code>a[r][c]</code> 是第 r 列第 c 欄。這是中級題本的主力題型，常考旋轉、翻轉、找鄰居和照規則模擬。',
    '走訪上下左右時，把方向寫成兩個小陣列，再用迴圈跑四次，比寫四個 if 不容易錯。每次都要先檢查有沒有超出邊界。'],
  py: 'dr = [-1, 1, 0, 0]\ndc = [0, 0, -1, 1]\nfor k in range(4):\n    nr, nc = r + dr[k], c + dc[k]\n    if 0 <= nr < n and 0 <= nc < m:\n        total += a[nr][nc]',
  code: W('    int a[3][3] = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};\n    int dr[4] = {-1, 1, 0, 0};\n    int dc[4] = {0, 0, -1, 1};\n    int r = 0, c = 1, total = 0;   // 看 a[0][1] 的鄰居\n    for (int k = 0; k < 4; k++) {\n        int nr = r + dr[k], nc = c + dc[k];\n        if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {\n            cout << a[nr][nc] << " ";\n            total += a[nr][nc];\n        }\n    }\n    cout << endl << total << endl;'),
  quiz: { q: 'n 列 m 欄的表格順時針轉 90 度後，原本的 a[r][c] 會跑到哪裡？', o: ['b[c][r]', 'b[m-1-c][r]', 'b[c][n-1-r]'], a: 2, why: '第一列（r=0）會變成最右邊那一欄，也就是第 n-1 欄。' },
  tasks: [
    { id: 'apcs-grid-1', title: '順時針旋轉', d: '輸入 n、m（各最多 50）和 n 列 m 欄的表格，印出順時針轉 90 度後的結果，同一列的數字用空格隔開。', tests: ['2 3\n1 2 3\n4 5 6', '1 1\n7', '3 2\n1 2\n3 4\n5 6'], hint: '結果有 m 列 n 欄。外層跑原本的欄 c，內層的列 r 從 n-1 倒著走。', sol: W('    int n, m;\n    int a[50][50];\n    cin >> n >> m;\n    for (int r = 0; r < n; r++) {\n        for (int c = 0; c < m; c++) {\n            cin >> a[r][c];\n        }\n    }\n    for (int c = 0; c < m; c++) {\n        for (int r = n - 1; r >= 0; r--) {\n            cout << a[r][c] << " ";\n        }\n        cout << endl;\n    }') },
    { id: 'apcs-grid-2', title: '山頂', d: '輸入 n、m（各最多 50）和高度表格。如果一格比上下左右每個鄰居都<strong>嚴格大</strong>，它就是山頂。印出山頂的數量。', tests: ['3 3\n1 2 1\n2 9 2\n1 2 5', '2 2\n3 3\n3 3', '1 4\n5 1 1 6'], hint: '先假設是山頂，看四個鄰居，只要有一個大於等於自己就不是。', sol: W('    int n, m;\n    int a[50][50];\n    cin >> n >> m;\n    for (int r = 0; r < n; r++) {\n        for (int c = 0; c < m; c++) {\n            cin >> a[r][c];\n        }\n    }\n    int dr[4] = {-1, 1, 0, 0};\n    int dc[4] = {0, 0, -1, 1};\n    int cnt = 0;\n    for (int r = 0; r < n; r++) {\n        for (int c = 0; c < m; c++) {\n            bool top = true;\n            for (int k = 0; k < 4; k++) {\n                int nr = r + dr[k], nc = c + dc[k];\n                if (nr >= 0 && nr < n && nc >= 0 && nc < m && a[nr][nc] >= a[r][c]) {\n                    top = false;\n                }\n            }\n            if (top) {\n                cnt++;\n            }\n        }\n    }\n    cout << cnt << endl;') }] },
{ id: 'apcs-str', line: 3, title: '中級：字串模擬',
  text: [
    '中級另一個主力是字串處理：照題目規則一個字元一個字元走。字元可以直接比大小，<code>c &gt;= \'a\' &amp;&amp; c &lt;= \'z\'</code> 就是「c 是小寫字母」，<code>c - \'a\'</code> 會得到 0 到 25。',
    '考試是照測試資料給部分分數，所以先寫出能處理簡單情況的版本，再補邊界：空的、只有一個字、全部相同、最後一組忘了輸出。'],
  py: 's = "hello"\ncnt = [0] * 26\nfor c in s:\n    cnt[ord(c) - ord("a")] += 1\nprint(cnt[ord("l") - ord("a")])',
  code: W('    string s = "hello";\n    int cnt[26] = {0};\n    for (char c : s) {\n        cnt[c - \'a\']++;\n    }\n    for (int i = 0; i < 26; i++) {\n        if (cnt[i] > 0) {\n            cout << (char)(\'a\' + i) << " " << cnt[i] << endl;\n        }\n    }'),
  quiz: { q: "cout << 'a' + 1; 會印出什麼？", o: ['98', 'b', 'a1'], a: 0, why: 'char 加 int 會變成 int，印出編碼 98。想印 b 要寫 (char)(\'a\' + 1)。' },
  tasks: [
    { id: 'apcs-str-1', title: '壓縮字串', d: '輸入一個小寫單字，把連續相同的字母寫成「字母＋次數」。例如 <code>aaabcc</code> 變成 <code>a3b1c2</code>。', tests: ['aaabcc', 'z', 'abab', 'dddddddddddd'], hint: '記住目前這一段的次數，當下一個字母不同或已經到結尾時就輸出。', sol: W('    string s;\n    cin >> s;\n    int n = s.size(), cnt = 1;\n    for (int i = 0; i < n; i++) {\n        if (i + 1 < n && s[i] == s[i + 1]) {\n            cnt++;\n        } else {\n            cout << s[i] << cnt;\n            cnt = 1;\n        }\n    }\n    cout << endl;') },
    { id: 'apcs-str-2', title: '凱薩密碼', d: '第一行輸入 k（0 到 25），第二行輸入一整行文字。把每個英文字母往後移 k 位（z 的下一個回到 a），大小寫不變，其他字元照原樣輸出。', tests: ['3\nHello, xyz!', '0\nabc', '25\nBob Z 9'], hint: '讀完 k 之後要先用一次 getline 把剩下的換行吃掉。位移用 (c - \'a\' + k) % 26。', sol: W('    int k;\n    string s;\n    cin >> k;\n    getline(cin, s);   // 吃掉 k 後面的換行\n    getline(cin, s);\n    for (char c : s) {\n        if (c >= \'a\' && c <= \'z\') {\n            c = (c - \'a\' + k) % 26 + \'a\';\n        } else if (c >= \'A\' && c <= \'Z\') {\n            c = (c - \'A\' + k) % 26 + \'A\';\n        }\n        cout << c;\n    }\n    cout << endl;') }] },
{ id: 'apcs-stack', line: 3, title: '中高級：堆疊佇列',
  text: [
    '<code>stack</code> 像一疊盤子，後放的先拿：<code>push</code>、<code>top</code>、<code>pop</code>。<code>queue</code> 像排隊，先到先走：<code>push</code>、<code>front</code>、<code>pop</code>。<code>pop()</code> 只負責丟掉、不會回傳，要先用 <code>top()</code> 或 <code>front()</code> 拿值。',
    '題目裡出現「配對」「最近的、還沒處理的」「撤銷」，通常就是堆疊。拿之前一定要先檢查 <code>empty()</code>。'],
  py: 'st = []\nst.append(1)\nst.append(2)\nprint(st[-1])\nst.pop()\n\nfrom collections import deque\nq = deque([1, 2])\nprint(q.popleft())',
  code: `#include <iostream>
#include <stack>
#include <queue>
using namespace std;

int main() {
    stack<int> st;
    queue<int> q;
    for (int i = 1; i <= 3; i++) {
        st.push(i);
        q.push(i);
    }
    while (!st.empty()) {
        cout << st.top() << " ";
        st.pop();
    }
    cout << endl;
    while (!q.empty()) {
        cout << q.front() << " ";
        q.pop();
    }
    cout << endl;
    return 0;
}
`,
  quiz: { q: '依序 push 1、2、3 進堆疊，途中可以隨時 pop。哪個輸出順序不可能？', o: ['3 1 2', '2 1 3', '1 2 3'], a: 0, why: '先拿出 3 代表 1、2 都還在裡面，而且 2 在 1 上面，所以下一個只能是 2。' },
  tasks: [
    { id: 'apcs-stack-1', title: '括號配對', d: '輸入一串由 <code>()[]{}</code> 組成的括號，完全正確配對印 <code>yes</code>，否則印 <code>no</code>。', tests: ['([]{})', '([)]', '((', ')', '{[()()]}'], hint: '左括號就放進堆疊；右括號就檢查最上面是不是對應的左括號。最後堆疊要是空的。', sol: `#include <iostream>
#include <stack>
using namespace std;

int main() {
    string s;
    cin >> s;
    stack<char> st;
    bool ok = true;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);
        } else {
            char need = '(';
            if (c == ']') {
                need = '[';
            } else if (c == '}') {
                need = '{';
            }
            if (st.empty() || st.top() != need) {
                ok = false;
                break;
            }
            st.pop();
        }
    }
    if (!st.empty()) {
        ok = false;
    }
    if (ok) {
        cout << "yes" << endl;
    } else {
        cout << "no" << endl;
    }
    return 0;
}
` },
    { id: 'apcs-stack-2', title: '左邊第一個更高的', d: '輸入 n（最多 100000）和 n 棟樓的高度。對每一棟，印出左邊離它最近、而且比它高的樓是第幾棟（從 1 數），沒有就印 0，用空格隔開。', tests: ['6\n5 3 4 1 2 6', '3\n2 2 2', '1\n9'], hint: '堆疊放「還可能擋住別人」的樓的編號。新樓來時，先把不比它高的都 pop 掉。', sol: `#include <iostream>
#include <vector>
#include <stack>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> h(n + 1);
    stack<int> st;
    for (int i = 1; i <= n; i++) {
        cin >> h[i];
        while (!st.empty() && h[st.top()] <= h[i]) {
            st.pop();
        }
        if (st.empty()) {
            cout << 0 << " ";
        } else {
            cout << st.top() << " ";
        }
        st.push(i);
    }
    cout << endl;
    return 0;
}
` }] },
{ id: 'apcs-graph', line: 3, title: '中高級：DFS 與 BFS',
  text: [
    '圖是點和邊。用 <code>vector&lt;int&gt; adj[105]</code> 存：<code>adj[u]</code> 是 u 的所有鄰居。<strong>DFS</strong> 用遞迴一路走到底再回頭，適合數有幾塊、有沒有連通。<strong>BFS</strong> 用佇列一圈一圈往外擴，適合求最少步數。',
    '兩種都要記錄「走過沒有」，而且要在<strong>放進去的時候</strong>就標記，不然同一個點會重複放很多次。'],
  py: 'from collections import deque\ndist = {1: 0}\nq = deque([1])\nwhile q:\n    u = q.popleft()\n    for w in adj[u]:\n        if w not in dist:\n            dist[w] = dist[u] + 1\n            q.append(w)',
  code: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

vector<int> adj[105];
bool vis[105];

void dfs(int u) {
    vis[u] = true;
    cout << u << " ";
    for (int w : adj[u]) {
        if (!vis[w]) {
            dfs(w);
        }
    }
}

int main() {
    int n, m;
    cin >> n >> m;
    for (int i = 0; i < m; i++) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    dfs(1);
    cout << endl;
    return 0;
}
`, input: '5 4\n1 2\n2 3\n1 4\n4 5',
  quiz: { q: '要找迷宮從起點到終點最少走幾步，該用哪個？', o: ['DFS', 'BFS', '兩個都可以，第一次走到就是答案'], a: 1, why: 'BFS 會先走完距離 1 的點，再走距離 2 的點，所以第一次走到終點就是最少步數。DFS 不保證。' },
  tasks: [
    { id: 'apcs-graph-1', title: '數島嶼', d: '輸入 n、m（各最多 50）和 n 行字串，<code>#</code> 是陸地、<code>.</code> 是海。上下左右相連的陸地算同一座島，印出有幾座島。', tests: ['3 5\n##..#\n#..##\n..#..', '2 2\n..\n..', '3 3\n#.#\n.#.\n#.#'], hint: '遇到沒走過的 # 就把答案加 1，並用 DFS 把整座島標記起來。', sol: `#include <iostream>
#include <vector>
using namespace std;

int n, m;
vector<string> g;

void dfs(int r, int c) {
    if (r < 0 || r >= n || c < 0 || c >= m || g[r][c] != '#') {
        return;
    }
    g[r][c] = '.';
    dfs(r - 1, c);
    dfs(r + 1, c);
    dfs(r, c - 1);
    dfs(r, c + 1);
}

int main() {
    cin >> n >> m;
    g.resize(n);
    for (int i = 0; i < n; i++) {
        cin >> g[i];
    }
    int cnt = 0;
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < m; c++) {
            if (g[r][c] == '#') {
                cnt++;
                dfs(r, c);
            }
        }
    }
    cout << cnt << endl;
    return 0;
}
` },
    { id: 'apcs-graph-2', title: '迷宮最短路', d: '輸入 n、m（各最多 50）和 n 行迷宮，<code>#</code> 是牆、<code>.</code> 可以走。從左上角走到右下角（兩格保證可以走），每步上下左右，印出最少步數，走不到印 <code>-1</code>。', tests: ['3 3\n..#\n.#.\n...', '2 2\n.#\n#.', '1 1\n.', '4 4\n....\n.##.\n.#..\n....'], hint: '開 dist 表格，全部先填 -1 表示沒走過，再用佇列 BFS。佇列裡放 pair<int, int>。', sol: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<string> g(n);
    for (int i = 0; i < n; i++) {
        cin >> g[i];
    }
    vector<vector<int>> dist(n, vector<int>(m, -1));
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};
    queue<pair<int, int>> q;
    q.push({0, 0});
    dist[0][0] = 0;
    while (!q.empty()) {
        pair<int, int> p = q.front();
        q.pop();
        for (int k = 0; k < 4; k++) {
            int r = p.first + dr[k], c = p.second + dc[k];
            if (r >= 0 && r < n && c >= 0 && c < m && g[r][c] == '.' && dist[r][c] == -1) {
                dist[r][c] = dist[p.first][p.second] + 1;
                q.push({r, c});
            }
        }
    }
    cout << dist[n - 1][m - 1] << endl;
    return 0;
}
` }] },
{ id: 'apcs-dp', line: 3, title: '高級：DP 與貪心',
  text: [
    '<strong>動態規劃</strong>（DP）把大問題拆成小問題，並把小問題的答案存起來。關鍵是用一句話說清楚 <code>dp[i]</code> 代表什麼，再想它能從哪些更小的答案推過來。',
    '<strong>貪心</strong>是每一步都選當下最好的，通常要先排序。它寫起來短，但不一定對，要先想清楚為什麼不會吃虧；想不出理由就改用 DP。'],
  py: '# 湊出 6 元最少幾個硬幣，面額 1、3、4\ndp = [0] + [99] * 6\nfor i in range(1, 7):\n    for c in [1, 3, 4]:\n        if i >= c:\n            dp[i] = min(dp[i], dp[i - c] + 1)\nprint(dp[6])',
  code: V(main_(`    vector<int> coin = {1, 3, 4};
    int target = 6;
    vector<int> dp(target + 1, 1000000);   // dp[i]：湊出 i 元最少幾個
    dp[0] = 0;
    for (int i = 1; i <= target; i++) {
        for (int c : coin) {
            if (i >= c) {
                dp[i] = min(dp[i], dp[i - c] + 1);
            }
        }
        cout << i << " 元：" << dp[i] << " 個" << endl;
    }`)),
  quiz: { q: '面額 1、3、4，要湊 6 元。每次都先拿最大面額的貪心法會用幾個硬幣？最少其實是幾個？', o: ['3 個，最少 2 個', '2 個，最少 2 個', '3 個，最少 3 個'], a: 0, why: '貪心拿 4、1、1 共 3 個，但 3、3 只要 2 個。這題貪心會錯，要用 DP。' },
  tasks: [
    { id: 'apcs-dp-1', title: '不相鄰取最大', d: '輸入 n（最多 100000）和 n 個非負整數。選出一些數，但不能選相鄰的兩個，印出最大總和。', tests: ['5\n2 7 9 3 1', '1\n4', '4\n5 1 1 5', '3\n1000000000 1 1500000000'], hint: 'dp[i] 是只看前 i 個的最大總和：不選第 i 個就是 dp[i-1]，選就是 dp[i-2] + a[i]。注意 long long。', sol: V(main_(`    int n;
    cin >> n;
    vector<long long> a(n + 1), dp(n + 1);
    for (int i = 1; i <= n; i++) {
        cin >> a[i];
    }
    dp[1] = a[1];
    for (int i = 2; i <= n; i++) {
        dp[i] = max(dp[i - 1], dp[i - 2] + a[i]);
    }
    cout << dp[n] << endl;`)) },
    { id: 'apcs-dp-2', title: '最多幾場活動', d: '輸入 n（最多 100000），接著 n 行活動的開始和結束時間。一次只能參加一場，前一場結束的時刻可以剛好接下一場。印出最多能參加幾場。', tests: ['4\n1 3\n2 5\n3 6\n6 8', '3\n1 10\n2 3\n4 5', '2\n0 5\n0 5'], hint: '依「結束時間」由早到晚排序，能參加就參加：早結束的一定不吃虧。', sol: V(`struct Event {
    int s;
    int e;
};

bool cmp(const Event &a, const Event &b) {
    return a.e < b.e;
}

` + main_(`    int n;
    cin >> n;
    vector<Event> v(n);
    for (int i = 0; i < n; i++) {
        cin >> v[i].s >> v[i].e;
    }
    sort(v.begin(), v.end(), cmp);
    int cnt = 0, last = -1000000000;
    for (int i = 0; i < n; i++) {
        if (v[i].s >= last) {
            cnt++;
            last = v[i].e;
        }
    }
    cout << cnt << endl;`)) }] }
);
