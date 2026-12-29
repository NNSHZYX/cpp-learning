/* 課程資料。每題的正確輸出由 sol（參考解答）實際執行得出，所以 tests 只放輸入。
   id 會當成進度的鍵，改版時不要更動。 */
const W = body => `#include <iostream>
using namespace std;

int main() {
${body}
    return 0;
}
`;
const START = W('    // 在這裡寫你的程式\n');
const LINES = [
  { name: '基礎', c: 'blue' }, { name: '資料處理', c: 'red' }, { name: '進階', c: 'green' }
];
const LESSONS = [
{ id: 'hello', line: 0, title: '第一支程式',
  text: [
    'Python 的檔案從第一行開始跑，C++ 則是從 <code>int main()</code> 的大括號裡開始跑。前兩行是固定開頭：載入輸入輸出工具，並讓你不用每次都寫 <code>std::</code>。',
    '<code>cout</code> 用 <code>&lt;&lt;</code> 把東西一個接一個送到螢幕。它不會像 <code>print</code> 自動加空格或換行，要自己送出 <code>" "</code> 和 <code>endl</code>。每個敘述的結尾都要有分號。'],
  py: 'print("Hello")\nprint("I am", 17)',
  code: W('    cout << "Hello" << endl;\n    cout << "I am " << 17 << endl;'),
  quiz: { q: '這行會印出什麼？  cout << "A" << "B" << 3;', o: ['A B 3', 'AB3', '編譯錯誤'], a: 1, why: 'cout 不會自動加空格，三個東西會緊接在一起。' },
  tasks: [
    { id: 'hello-1', title: '打招呼', d: '印出兩行：第一行 <code>Hello, C++!</code>，第二行 <code>Bye, Python?</code>', tests: [''], hint: '每行結尾送出 endl 就會換行。', sol: W('    cout << "Hello, C++!" << endl;\n    cout << "Bye, Python?" << endl;') },
    { id: 'hello-2', title: '小三角形', d: '用 <code>*</code> 印出三行：第一行 1 個、第二行 2 個、第三行 3 個。', tests: [''], hint: '先用三個 cout 就好，學到迴圈後可以回來改寫。', sol: W('    cout << "*" << endl;\n    cout << "**" << endl;\n    cout << "***" << endl;') }] },
{ id: 'vars', line: 0, title: '變數與輸入',
  text: [
    'C++ 的變數要先說明型別，之後型別不能改。常用的有 <code>int</code>（整數）、<code>double</code>（小數）、<code>char</code>（一個字元，用單引號）、<code>string</code>（字串，用雙引號）、<code>bool</code>（真假）。',
    '<code>cin &gt;&gt; a &gt;&gt; b</code> 會自動用空白或換行切開輸入，不用 <code>split()</code>，也不用 <code>int()</code> 轉型。'],
  py: 'name = input()\na, b = map(int, input().split())\nprint(name, a + b)',
  code: W('    string name;\n    int a, b;\n    cin >> name;\n    cin >> a >> b;\n    cout << name << " " << a + b << endl;'), input: 'Amy\n3 5',
  quiz: { q: '哪一個宣告是正確的？', o: ["char c = \"A\";", "char c = 'A';", 'c = \'A\';'], a: 1, why: '單一字元用單引號，而且變數第一次出現要寫型別。' },
  tasks: [
    { id: 'vars-1', title: '兩數相加', d: '輸入兩個整數，印出它們的和。', tests: ['3 5', '-7 2', '1000 2345'], hint: '宣告兩個 int，用 cin 讀進來。', sol: W('    int a, b;\n    cin >> a >> b;\n    cout << a + b << endl;') },
    { id: 'vars-2', title: '自我介紹', d: '輸入名字（沒有空白）和年齡，印出 <code>Amy is 17 years old.</code> 這種格式的句子。', tests: ['Amy 17', 'Ken 8'], hint: '注意 is 的前後各有一個空格。', sol: W('    string name;\n    int age;\n    cin >> name >> age;\n    cout << name << " is " << age << " years old." << endl;') }] },
{ id: 'calc', line: 0, title: '運算與溢位',
  text: [
    '兩個整數相除，結果還是整數，小數部分直接捨去：<code>7 / 2</code> 是 <code>3</code>，等於 Python 的 <code>7 // 2</code>。想得到 3.5，其中一邊要是小數，例如 <code>7 / 2.0</code> 或 <code>(double)a / b</code>。',
    '<code>int</code> 最大約 21 億，超過會溢位變成奇怪的數字。數字可能很大時改用 <code>long long</code>。C++ 沒有 <code>**</code>，平方直接寫 <code>a * a</code>。'],
  py: 'print(7 // 2)\nprint(7 / 2)\nprint(7 % 2)\nprint(100000 * 100000)',
  code: W('    int a = 7, b = 2;\n    cout << a / b << endl;\n    cout << (double)a / b << endl;\n    cout << a % b << endl;\n\n    int x = 100000;\n    cout << x * x << endl;              // 溢位了\n    cout << (long long)x * x << endl;   // 正確'),
  quiz: { q: 'double r = 5 / 2; 之後，r 是多少？', o: ['2.5', '2', '3'], a: 1, why: '5 / 2 先用整數算完得到 2，才存進 double。' },
  tasks: [
    { id: 'calc-1', title: '時間換算', d: '輸入總秒數，印出「時 分 秒」三個數字，用空格隔開。', tests: ['3661', '59', '86399'], hint: '小時是 s / 3600，剩下的秒數是 s % 3600。', sol: W('    int s;\n    cin >> s;\n    cout << s / 3600 << " " << s % 3600 / 60 << " " << s % 60 << endl;') },
    { id: 'calc-2', title: '大數相乘', d: '輸入兩個整數（各在 ±10 億以內），印出乘積。', tests: ['3 4', '1000000000 1000000000', '-999999999 123456789'], hint: '用 int 會溢位，變數改宣告成 long long。', sol: W('    long long a, b;\n    cin >> a >> b;\n    cout << a * b << endl;') }] },
{ id: 'if', line: 0, title: '條件判斷',
  text: [
    '條件要放在小括號裡，範圍用大括號表示，縮排只是給人看的。<code>elif</code> 要寫成 <code>else if</code>，<code>and / or / not</code> 寫成 <code>&amp;&amp; / || / !</code>。',
    '兩個常見陷阱：<code>=</code> 是存值、<code>==</code> 才是比較；Python 的 <code>0 &lt; x &lt; 10</code> 要拆成 <code>0 &lt; x &amp;&amp; x &lt; 10</code>。'],
  py: 's = int(input())\nif s >= 90:\n    print("A")\nelif s >= 60:\n    print("B")\nelse:\n    print("C")',
  code: W('    int s;\n    cin >> s;\n    if (s >= 90) {\n        cout << "A" << endl;\n    } else if (s >= 60) {\n        cout << "B" << endl;\n    } else {\n        cout << "C" << endl;\n    }'), input: '75',
  quiz: { q: 'x 是 3，執行 if (x = 5) 會怎樣？', o: ['條件不成立', 'x 變成 5，而且條件成立', '一定編譯失敗'], a: 1, why: '一個等號是存值。存進去的 5 不是 0，所以當成 true。' },
  tasks: [
    { id: 'if-1', title: '奇數還是偶數', d: '輸入一個整數，偶數印 <code>even</code>，奇數印 <code>odd</code>。負數也要對。', tests: ['4', '7', '-3', '0'], hint: '用 n % 2 == 0 判斷。C++ 的 -3 % 2 是 -1，所以不要寫 == 1。', sol: W('    int n;\n    cin >> n;\n    if (n % 2 == 0) {\n        cout << "even" << endl;\n    } else {\n        cout << "odd" << endl;\n    }') },
    { id: 'if-2', title: '閏年', d: '輸入西元年，閏年印 <code>yes</code>，否則印 <code>no</code>。能被 4 整除但不能被 100 整除，或能被 400 整除，就是閏年。', tests: ['2024', '1900', '2000', '2026'], hint: '把兩種情況用 || 連起來，第一種情況裡面用 &&。', sol: W('    int y;\n    cin >> y;\n    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0) {\n        cout << "yes" << endl;\n    } else {\n        cout << "no" << endl;\n    }') }] },
{ id: 'loop', line: 0, title: '迴圈',
  text: [
    '<code>for</code> 的小括號裡有三段，用分號隔開：起點、繼續的條件、每圈結束後做的事。<code>for (int i = 0; i &lt; n; i++)</code> 就是 <code>for i in range(n)</code>。',
    '<code>i++</code> 表示 i 加 1。<code>while</code>、<code>break</code>、<code>continue</code> 和 Python 的用法相同。'],
  py: 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)',
  code: W('    int n;\n    cin >> n;\n    int total = 0;\n    for (int i = 1; i <= n; i++) {\n        total += i;\n    }\n    cout << total << endl;'), input: '10',
  quiz: { q: 'for (int i = 2; i < 10; i += 3) 會跑幾圈？', o: ['2 圈', '3 圈', '4 圈'], a: 1, why: 'i 依序是 2、5、8，下一個 11 不小於 10，所以停止。' },
  tasks: [
    { id: 'loop-1', title: '找最大值', d: '第一行輸入 n，第二行輸入 n 個整數，印出最大的那個。數字可能全是負數。', tests: ['5\n3 9 2 7 1', '3\n-5 -2 -8', '1\n42'], hint: '先讀第一個數當成目前最大值，再跑剩下的 n - 1 個。', sol: W('    int n, best;\n    cin >> n >> best;\n    for (int i = 1; i < n; i++) {\n        int x;\n        cin >> x;\n        if (x > best) {\n            best = x;\n        }\n    }\n    cout << best << endl;') },
    { id: 'loop-2', title: '直角三角形', d: '輸入 n，印出 n 行星號，第 i 行有 i 個 <code>*</code>。', tests: ['3', '1', '6'], hint: '外層迴圈控制第幾行，內層迴圈負責印星號。', sol: W('    int n;\n    cin >> n;\n    for (int i = 1; i <= n; i++) {\n        for (int j = 0; j < i; j++) {\n            cout << "*";\n        }\n        cout << endl;\n    }') }] },
{ id: 'func', line: 0, title: '函式',
  text: [
    '<code>def add(a, b):</code> 在 C++ 要寫清楚每個參數和回傳值的型別：<code>int add(int a, int b)</code>。不回傳東西的函式用 <code>void</code>。',
    '函式要寫在呼叫它的地方之前，所以通常放在 <code>main</code> 上面。'],
  py: 'def is_big(x):\n    return x > 100\n\ndef add(a, b):\n    return a + b\n\nprint(add(3, 4))',
  code: `#include <iostream>
using namespace std;

int add(int a, int b) {
    return a + b;
}

void hello(string name) {
    cout << "Hi, " << name << endl;
}

int main() {
    hello("Amy");
    cout << add(3, 4) << endl;
    return 0;
}
`,
  quiz: { q: '一個只負責印東西、不回傳值的函式，前面要寫什麼？', o: ['int', 'void', 'def'], a: 1, why: 'void 表示沒有回傳值。' },
  tasks: [
    { id: 'func-1', title: '質數判斷', d: '寫函式 <code>bool isPrime(int n)</code>，輸入 n，質數印 <code>prime</code>，否則印 <code>not prime</code>。', tests: ['7', '1', '91', '2', '999983'], hint: '從 2 試到 i * i <= n，只要能整除就 return false。別忘了 1 不是質數。',
      start: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    // 在這裡判斷

    return true;
}

int main() {
    int n;
    cin >> n;
    if (isPrime(n)) {
        cout << "prime" << endl;
    } else {
        cout << "not prime" << endl;
    }
    return 0;
}
`, sol: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n < 2) {
        return false;
    }
    for (int i = 2; i * i <= n; i++) {
        if (n % i == 0) {
            return false;
        }
    }
    return true;
}

int main() {
    int n;
    cin >> n;
    if (isPrime(n)) {
        cout << "prime" << endl;
    } else {
        cout << "not prime" << endl;
    }
    return 0;
}
` },
    { id: 'func-2', title: '最大公因數', d: '寫一個函式計算兩個正整數的最大公因數，輸入兩個數並印出結果。', tests: ['12 18', '17 5', '1000000 750000'], hint: '輾轉相除法：當 b 不是 0，就把 (a, b) 換成 (b, a % b)。', sol: `#include <iostream>
using namespace std;

int gcd(int a, int b) {
    while (b != 0) {
        int r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int main() {
    int a, b;
    cin >> a >> b;
    cout << gcd(a, b) << endl;
    return 0;
}
` }] },
{ id: 'array', line: 1, title: '陣列',
  text: [
    '陣列是一排固定大小、同一種型別的格子：<code>int a[5]</code> 有 <code>a[0]</code> 到 <code>a[4]</code>。大小決定後不能改，也沒有 <code>len()</code>、<code>append()</code>。',
    '真正的 C++ 超出範圍時通常不會報錯，只會讀到亂七八糟的值，也沒有 <code>a[-1]</code>。這裡會幫你抓出來，但要養成自己檢查的習慣。'],
  py: 'a = [3, 1, 4, 1, 5]\nfor x in reversed(a):\n    print(x, end=" ")',
  code: W('    int a[5] = {3, 1, 4, 1, 5};\n    for (int i = 4; i >= 0; i--) {\n        cout << a[i] << " ";\n    }\n    cout << endl;'),
  quiz: { q: 'int a[10]; 的最後一格是？', o: ['a[10]', 'a[9]', 'a[-1]'], a: 1, why: '索引從 0 開始，10 格就是 0 到 9。' },
  tasks: [
    { id: 'array-1', title: '倒著印', d: '輸入 n（最多 100）和 n 個整數，倒過來印出，用空格隔開。', tests: ['5\n1 2 3 4 5', '1\n9', '4\n7 0 -2 7'], hint: '先開 int a[100] 存起來，再從 n - 1 走到 0。', sol: W('    int n;\n    int a[100];\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        cin >> a[i];\n    }\n    for (int i = n - 1; i >= 0; i--) {\n        cout << a[i] << " ";\n    }\n    cout << endl;') },
    { id: 'array-2', title: '骰子統計', d: '輸入 n 和 n 個 1 到 6 的點數，印出 1 到 6 各出現幾次，用空格隔開。', tests: ['6\n1 2 2 6 6 6', '3\n4 4 4'], hint: '開一個 int cnt[7] = {0}，讀到 x 就 cnt[x]++。', sol: W('    int n;\n    int cnt[7] = {0};\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int x;\n        cin >> x;\n        cnt[x]++;\n    }\n    for (int i = 1; i <= 6; i++) {\n        cout << cnt[i] << " ";\n    }\n    cout << endl;') }] },
{ id: 'string', line: 1, title: '字串',
  text: [
    '<code>string</code> 可以用 <code>+</code> 相接、用 <code>s.size()</code> 取長度、用 <code>s[i]</code> 取一個字元。和 Python 不同的是，C++ 的字串可以直接改：<code>s[0] = \'H\'</code>。',
    '<code>s[i]</code> 是 <code>char</code>，本質上是數字編碼，所以 <code>c - \'0\'</code> 能把數字字元變成整數。<code>cin</code> 遇到空白就停，要讀整行請用 <code>getline(cin, s)</code>。'],
  py: 's = input()\ns = "H" + s[1:]\nprint(s, len(s))\nprint(s[1:4])',
  code: W('    string s;\n    cin >> s;\n    s[0] = \'H\';\n    cout << s << " " << s.size() << endl;\n    cout << s.substr(1, 3) << endl;   // 從 1 開始取 3 個\n\n    char c = \'7\';\n    cout << c - \'0\' + 1 << endl;'), input: 'hello',
  quiz: { q: 's 是 "abcdef"，s.substr(2, 3) 是？', o: ['"c"', '"cde"', '"bcd"'], a: 1, why: '第二個參數是「取幾個」，不是 Python 切片的結束位置。' },
  tasks: [
    { id: 'string-1', title: '回文', d: '輸入一個單字，正著讀和倒著讀一樣就印 <code>yes</code>，否則印 <code>no</code>。', tests: ['level', 'hello', 'a', 'abba'], hint: '比較 s[i] 和 s[n - 1 - i]，有一組不同就不是回文。', sol: W('    string s;\n    cin >> s;\n    int n = s.size();\n    bool ok = true;\n    for (int i = 0; i < n; i++) {\n        if (s[i] != s[n - 1 - i]) {\n            ok = false;\n        }\n    }\n    if (ok) {\n        cout << "yes" << endl;\n    } else {\n        cout << "no" << endl;\n    }') },
    { id: 'string-2', title: '數字和', d: '輸入一個很長的正整數（可能有幾十位），印出每一位數字的總和。', tests: ['12345', '99999999999999999999999999', '7'], hint: '位數太多，int 和 long long 都放不下，請當成 string 讀。', sol: W('    string s;\n    cin >> s;\n    int total = 0;\n    for (char c : s) {\n        total += c - \'0\';\n    }\n    cout << total << endl;') }] },
{ id: 'vector', line: 1, title: 'vector 與排序',
  text: [
    '<code>vector</code> 是可以變長的陣列，最像 Python 的 list。<code>append</code> 對應 <code>push_back</code>，<code>len(v)</code> 對應 <code>v.size()</code>，但裡面只能放同一種型別。',
    '排序寫 <code>sort(v.begin(), v.end())</code>，要 <code>#include &lt;algorithm&gt;</code>。走訪可以寫 <code>for (int x : v)</code>，就是 <code>for x in v</code>。'],
  py: 'v = [3, 1, 2]\nv.append(5)\nv.sort()\nfor x in v:\n    print(x, end=" ")\nprint(len(v))',
  code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v = {3, 1, 2};
    v.push_back(5);
    sort(v.begin(), v.end());
    for (int x : v) {
        cout << x << " ";
    }
    cout << v.size() << endl;
    return 0;
}
`,
  quiz: { q: '要建立 n 個 0 的 vector，怎麼寫？', o: ['vector<int> v[n];', 'vector<int> v(n);', 'vector<int> v = {n};'], a: 1, why: '小括號是指定大小，內容預設為 0。中括號會變成「n 個 vector」，大括號則是「裡面有一個值 n」。' },
  tasks: [
    { id: 'vector-1', title: '由大到小', d: '輸入 n 和 n 個整數，由大到小印出，用空格隔開。', tests: ['5\n3 1 4 1 5', '3\n-1 -9 0'], hint: '先用 sort 由小到大排好，再倒著印；或查一下 reverse。', start: '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> v(n);\n    // 讀入、排序、印出\n\n    return 0;\n}\n', sol: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> v(n);
    for (int i = 0; i < n; i++) {
        cin >> v[i];
    }
    sort(v.begin(), v.end());
    reverse(v.begin(), v.end());
    for (int x : v) {
        cout << x << " ";
    }
    cout << endl;
    return 0;
}
` },
    { id: 'vector-2', title: '中位數', d: '輸入 n（奇數）和 n 個整數，印出排序後正中間的數。', tests: ['5\n9 1 5 3 7', '1\n8', '3\n2 2 1'], hint: '排序後，正中間的索引是 n / 2。', sol: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> v(n);
    for (int i = 0; i < n; i++) {
        cin >> v[i];
    }
    sort(v.begin(), v.end());
    cout << v[n / 2] << endl;
    return 0;
}
` }] },
{ id: 'map', line: 1, title: 'map 與計數',
  text: [
    '<code>map&lt;string, int&gt;</code> 就是鍵為字串、值為整數的 dict。<code>m["apple"]++</code> 可以直接寫，沒出現過的鍵會自動從 0 開始，不會有 KeyError。',
    '走訪 map 時，順序一定是鍵由小到大。每一項有 <code>first</code>（鍵）和 <code>second</code>（值）。檢查鍵在不在，用 <code>m.count(key)</code>。'],
  py: 'd = {}\nfor w in ["b", "a", "b"]:\n    d[w] = d.get(w, 0) + 1\nfor k in sorted(d):\n    print(k, d[k])',
  code: `#include <iostream>
#include <vector>
#include <map>
using namespace std;

int main() {
    vector<string> words = {"b", "a", "b"};
    map<string, int> cnt;
    for (string w : words) {
        cnt[w]++;
    }
    for (auto p : cnt) {
        cout << p.first << " " << p.second << endl;
    }
    return 0;
}
`,
  quiz: { q: 'm 是空的 map，執行 if (m["x"] == 0) 之後，m 有幾個元素？', o: ['0 個', '1 個', '程式出錯'], a: 1, why: '用 [ ] 讀取也會建立那個鍵。只想檢查在不在，請用 m.count("x")。' },
  tasks: [
    { id: 'map-1', title: '單字計數', d: '輸入 n 和 n 個單字，依字母順序印出每個單字和次數，一行一個。', tests: ['5\nred blue red green blue', '1\nhi'], hint: 'map 走訪時本來就照鍵的順序。', sol: `#include <iostream>
#include <map>
using namespace std;

int main() {
    int n;
    cin >> n;
    map<string, int> cnt;
    for (int i = 0; i < n; i++) {
        string w;
        cin >> w;
        cnt[w]++;
    }
    for (auto p : cnt) {
        cout << p.first << " " << p.second << endl;
    }
    return 0;
}
` },
    { id: 'map-2', title: '查分數', d: '輸入 n，接著 n 行「名字 分數」，再輸入一個名字。找得到就印分數，找不到印 <code>not found</code>。', tests: ['2\nAmy 90\nKen 75\nKen', '1\nAmy 0\nBob', '1\nAmy 0\nAmy'], hint: '分數可能是 0，所以要用 count 判斷，不能看值是不是 0。', sol: `#include <iostream>
#include <map>
using namespace std;

int main() {
    int n;
    cin >> n;
    map<string, int> score;
    for (int i = 0; i < n; i++) {
        string name;
        int s;
        cin >> name >> s;
        score[name] = s;
    }
    string q;
    cin >> q;
    if (score.count(q)) {
        cout << score[q] << endl;
    } else {
        cout << "not found" << endl;
    }
    return 0;
}
` }] },
{ id: 'ref', line: 2, title: '參考與指標',
  text: [
    'C++ 把變數傳進函式時會<strong>複製</strong>一份，函式裡怎麼改都不影響外面，連 vector 也一樣。參數加上 <code>&amp;</code> 就變成參考，等於外面那個變數的別名，改了就是真的改。',
    '指標存的是「變數住在哪裡」：<code>&amp;x</code> 取得位址，<code>*p</code> 走到那個位址拿值。初學先把參考用熟，指標看得懂就好。'],
  py: '# Python 函式改不到外面的整數\ndef add_one(x):\n    x += 1\n\nn = 5\nadd_one(n)\nprint(n)  # 還是 5',
  code: `#include <iostream>
using namespace std;

void copyAdd(int x) {
    x++;
}

void refAdd(int &x) {
    x++;
}

int main() {
    int n = 5;
    copyAdd(n);
    cout << n << endl;    // 5，改到的是副本
    refAdd(n);
    cout << n << endl;    // 6

    int *p = &n;          // p 記住 n 的位址
    *p = 100;
    cout << n << endl;    // 100
    return 0;
}
`,
  quiz: { q: 'void f(vector<int> v) { v.push_back(1); } 呼叫 f(a) 之後，a 會變長嗎？', o: ['會', '不會', '編譯錯誤'], a: 1, why: '沒有 &，v 是 a 的副本。想改到 a 要寫 vector<int> &v。' },
  tasks: [
    { id: 'ref-1', title: '自己寫交換', d: '完成 <code>mySwap</code>，讓兩個變數的值真的互換。', tests: ['3 8', '-1 0'], hint: '參數要加 &，並用一個暫存變數。', start: `#include <iostream>
using namespace std;

void mySwap(int a, int b) {
    // 參數也需要修改

}

int main() {
    int x, y;
    cin >> x >> y;
    mySwap(x, y);
    cout << x << " " << y << endl;
    return 0;
}
`, sol: `#include <iostream>
using namespace std;

void mySwap(int &a, int &b) {
    int t = a;
    a = b;
    b = t;
}

int main() {
    int x, y;
    cin >> x >> y;
    mySwap(x, y);
    cout << x << " " << y << endl;
    return 0;
}
` },
    { id: 'ref-2', title: '全部加倍', d: '輸入 n 和 n 個整數，寫一個函式把 vector 裡每個數都變成兩倍，再由 main 印出，用空格隔開。', tests: ['3\n1 2 3', '2\n-5 0'], hint: '函式參數和 for (int &x : v) 兩個地方都需要 &。', sol: `#include <iostream>
#include <vector>
using namespace std;

void doubleAll(vector<int> &v) {
    for (int &x : v) {
        x *= 2;
    }
}

int main() {
    int n;
    cin >> n;
    vector<int> v(n);
    for (int &x : v) {
        cin >> x;
    }
    doubleAll(v);
    for (int x : v) {
        cout << x << " ";
    }
    cout << endl;
    return 0;
}
` }] },
{ id: 'struct', line: 2, title: 'struct 與自訂排序',
  text: [
    '<code>struct</code> 把幾個變數綁成一個新型別，像簡化版的 class。取成員用 <code>s.name</code>。注意結尾的大括號後面要加分號。',
    '要對 struct 排序，得告訴 <code>sort</code> 誰排前面：寫一個回傳 <code>bool</code> 的函式，「a 應該在 b 前面」時回傳 true。這相當於 Python 的 <code>key=</code>。'],
  py: 'a = [("Amy", 90), ("Ken", 95)]\na.sort(key=lambda s: -s[1])\nfor name, score in a:\n    print(name, score)',
  code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int score;
};

bool cmp(const Student &a, const Student &b) {
    return a.score > b.score;   // 分數高的排前面
}

int main() {
    vector<Student> v = {{"Amy", 90}, {"Ken", 95}, {"Bob", 80}};
    sort(v.begin(), v.end(), cmp);
    for (Student s : v) {
        cout << s.name << " " << s.score << endl;
    }
    return 0;
}
`,
  quiz: { q: '想讓年齡小的排前面，比較函式要回傳？', o: ['a.age > b.age', 'a.age < b.age', 'a.age - b.age'], a: 1, why: '回傳 true 代表 a 要排在 b 前面，所以 a 的年齡較小時要成立。' },
  tasks: [
    { id: 'struct-1', title: '排行榜', d: '輸入 n，接著 n 行「名字 分數」。依分數由高到低印出，同分時名字字母小的在前。', tests: ['3\nAmy 80\nKen 95\nBob 80', '1\nZoe 1'], hint: '分數不同就比分數，相同再比名字：if (a.score != b.score) ...', sol: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int score;
};

bool cmp(const Student &a, const Student &b) {
    if (a.score != b.score) {
        return a.score > b.score;
    }
    return a.name < b.name;
}

int main() {
    int n;
    cin >> n;
    vector<Student> v(n);
    for (int i = 0; i < n; i++) {
        cin >> v[i].name >> v[i].score;
    }
    sort(v.begin(), v.end(), cmp);
    for (const Student &s : v) {
        cout << s.name << " " << s.score << endl;
    }
    return 0;
}
` },
    { id: 'struct-2', title: '離原點最近', d: '輸入 n 和 n 個整數座標 x y，印出離原點最近的點（格式 <code>x y</code>）。保證只有一個答案。', tests: ['3\n3 4\n1 -1\n0 9', '1\n5 5'], hint: '不用開根號，比較 x * x + y * y 就好。', sol: `#include <iostream>
using namespace std;

struct Point {
    int x;
    int y;
};

int dist(const Point &p) {
    return p.x * p.x + p.y * p.y;
}

int main() {
    int n;
    cin >> n;
    Point best;
    cin >> best.x >> best.y;
    for (int i = 1; i < n; i++) {
        Point p;
        cin >> p.x >> p.y;
        if (dist(p) < dist(best)) {
            best = p;
        }
    }
    cout << best.x << " " << best.y << endl;
    return 0;
}
` }] },
{ id: 'recur', line: 2, title: '遞迴',
  text: [
    '遞迴是函式呼叫自己，觀念和 Python 完全一樣：先寫停下來的條件，再把問題縮小一點交給自己。',
    '直接遞迴算費氏數列會重複算很多次。把算過的答案存進陣列（記憶化），速度會差非常多，這也是動態規劃的起點。'],
  py: 'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(20))',
  code: `#include <iostream>
using namespace std;

long long fact(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * fact(n - 1);
}

int main() {
    cout << fact(5) << endl;
    cout << fact(20) << endl;
    return 0;
}
`,
  quiz: { q: '遞迴函式忘了寫停止條件，會怎樣？', o: ['自動回傳 0', '一直呼叫自己，直到記憶體用完而當掉', '只執行一次'], a: 1, why: '每次呼叫都會佔用一塊堆疊空間，用完就是 stack overflow。' },
  tasks: [
    { id: 'recur-1', title: '費氏數列', d: 'f(1) = f(2) = 1，之後每項是前兩項的和。輸入 n（最大 80），印出 f(n)。', tests: ['1', '10', '80'], hint: '開全域陣列 long long memo[100]，算過就直接回傳，否則 80 會跑不完。', sol: `#include <iostream>
using namespace std;

long long memo[100];

long long fib(int n) {
    if (n <= 2) {
        return 1;
    }
    if (memo[n] != 0) {
        return memo[n];
    }
    memo[n] = fib(n - 1) + fib(n - 2);
    return memo[n];
}

int main() {
    int n;
    cin >> n;
    cout << fib(n) << endl;
    return 0;
}
` },
    { id: 'recur-2', title: '河內塔', d: '輸入盤子數 n，把盤子從 A 搬到 C（可借用 B），每次移動印一行，例如 <code>A -> C</code>。', tests: ['1', '2', '3'], hint: '先把 n - 1 個從 A 搬到 B，再搬最大的，最後把 n - 1 個從 B 搬到 C。', sol: `#include <iostream>
using namespace std;

void hanoi(int n, char from, char mid, char to) {
    if (n == 0) {
        return;
    }
    hanoi(n - 1, from, to, mid);
    cout << from << " -> " << to << endl;
    hanoi(n - 1, mid, from, to);
}

int main() {
    int n;
    cin >> n;
    hanoi(n, 'A', 'B', 'C');
    return 0;
}
` }] },
{ id: 'search', line: 2, title: '效率與二分搜',
  text: [
    '同一題可以有快慢差很多的寫法。粗略估計：C++ 一秒大約能做一億次簡單運算，所以 n 是十萬時，兩層迴圈（一百億次）通常會超時。',
    '資料排序後，二分搜每次砍掉一半，十萬筆只要比約 17 次。<code>lower_bound</code> 會找到第一個「大於等於 x」的位置，減去 <code>v.begin()</code> 就是索引。'],
  py: 'from bisect import bisect_left\nv = [1, 3, 5, 7, 9]\nprint(bisect_left(v, 6))',
  code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v = {1, 3, 5, 7, 9};
    int x = 7;
    int left = 0, right = v.size() - 1;
    while (left <= right) {
        int mid = (left + right) / 2;
        cout << "看 v[" << mid << "] = " << v[mid] << endl;
        if (v[mid] == x) {
            cout << "找到了" << endl;
            break;
        } else if (v[mid] < x) {
            left = mid + 1;
        } else {
            right = mid - 1;
        }
    }
    cout << lower_bound(v.begin(), v.end(), 6) - v.begin() << endl;
    return 0;
}
`,
  quiz: { q: '使用二分搜之前，資料一定要先？', o: ['去掉重複', '排好順序', '放進 map'], a: 1, why: '有順序才能判斷答案在左半邊還是右半邊。' },
  tasks: [
    { id: 'search-1', title: '查詢位置', d: '輸入 n、q，接著 n 個由小到大且不重複的整數，再來 q 個查詢。每個查詢印出它的索引（從 0 開始），不存在印 <code>-1</code>，一行一個。', tests: ['5 3\n1 3 5 7 9\n7 4 1', '1 1\n10\n11'], hint: '找完之後要先確認位置沒有超出範圍，再比較值是否相等。', sol: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> v(n);
    for (int i = 0; i < n; i++) {
        cin >> v[i];
    }
    while (q--) {
        int x;
        cin >> x;
        int i = lower_bound(v.begin(), v.end(), x) - v.begin();
        if (i < n && v[i] == x) {
            cout << i << endl;
        } else {
            cout << -1 << endl;
        }
    }
    return 0;
}
` },
    { id: 'search-2', title: '區間總和', d: '輸入 n、q，接著 n 個整數，再來 q 行 l r（從 1 開始數）。每行印出第 l 到第 r 個數的總和。', tests: ['5 3\n1 2 3 4 5\n1 5\n2 3\n4 4', '2 1\n1000000000 2000000000\n1 2'], hint: '前綴和：s[i] 是前 i 個的總和，答案就是 s[r] - s[l - 1]。總和可能超過 int。', sol: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> s(n + 1);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        s[i] = s[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << s[r] - s[l - 1] << endl;
    }
    return 0;
}
` }] }
];
if (typeof module !== 'undefined') module.exports = { LESSONS, LINES, START };
