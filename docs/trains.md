# 駅の場面の列車（trains.js）の作り直し方

やつぼしが駅にいるとき、トップの列車はその駅の本物の時刻どおりに走る。時刻は `trains.js` に入っている。
JRのダイヤ改正（例年3月）のあとに作り直す。

## 元にするもの

JR東日本の路線別時刻表（月ごとにURLの頭の `YYMM` が変わる）

- 中央本線 下り `https://timetables.jreast.co.jp/YYMM/timetable-v/223d1.html`（223d2, 223d3… と続く）
- 中央本線 上り `…/223u1.html`
- 小海線 下り `…/228d1.html`、上り `…/228u1.html`

## 手順

1. ブラウザで上のどれかのページを開き、開発者ツールのコンソールに下のスクリプトを貼って実行する
2. 出てきた文字列を `trains.js` の `stations` に貼り替え、`version`・`validUntil`（次のダイヤ改正の前日）・`holidays`（祝日と年末年始）を直す
   - 中央本線の駅（穴山・日野春・長坂）の普通は種類を `l` から `m`（電車）に変える。小淵沢は小海線の列車だけ `l` のまま、ほかの普通は `m`
3. `index.html` の `trains.js?v=` を上げる

```js
const YYMM = location.pathname.split("/")[1];
const WANT = new Set(["韮崎","新府","穴山","日野春","長坂","小淵沢","甲斐小泉","甲斐大泉","清里","野辺山","信濃川上","富士見","信濃境"]);
const all = [], seen = new Set();
for (const base of ["223d","223u","228d","228u"]) {
  for (let n = 1; ; n++) {
    const r = await fetch(`/${YYMM}/timetable-v/${base}${n}.html`); if (!r.ok) break;
    const d = new DOMParser().parseFromString(await r.text(), "text/html");
    const rows = [...d.querySelectorAll("table tr")].map(tr => [...tr.children].map(c => c.textContent.trim().replace(/\s+/g, " ")));
    const get = k => rows.find(r => r[0] === k) || [];
    const nos = get("列車番号"), names = get("列車名"), days = get("運転日");
    for (let j = 2; j < nos.length; j++) {
      if (!nos[j] || seen.has(base + nos[j] + days[j])) continue;
      seen.add(base + nos[j] + days[j]);
      const st = {};
      for (const r of rows) if (WANT.has(r[0]) && (r[1] === "着" || r[1] === "発") && r[j]) (st[r[0]] ??= {})[r[1] === "着" ? "a" : "d"] = r[j];
      all.push({ line: base, name: names[j], days: days[j], st });
    }
  }
}
const ORD = { "223d": ["韮崎","新府","穴山","日野春","長坂","小淵沢","信濃境","富士見"], "228d": ["小淵沢","甲斐小泉","甲斐大泉","清里","野辺山","信濃川上"] };
ORD["223u"] = [...ORD["223d"]].reverse(); ORD["228u"] = [...ORD["228d"]].reverse();
const TARGET = { "223": ["穴山","日野春","長坂","小淵沢"], "228": ["小淵沢","甲斐小泉","甲斐大泉","清里","野辺山"] };
const DIR = { "223d": "L", "223u": "R", "228d": "R", "228u": "L" };
const m = v => /^\d{4}$/.test(v) ? +v.slice(0, 2) * 60 + +v.slice(2) : null;
const reg = all.filter(t => ["全日","平日","土休日"].includes(t.days)); // ◆（臨時）と時変は入れない
// 特急の通過時刻は、前後の停車駅の時刻を普通列車の駅間の所要時間の比で割り振って出す
const W = {};
for (const line in ORD) {
  const o = ORD[line], s = Array(o.length - 1).fill(0), c = Array(o.length - 1).fill(0);
  for (const t of reg.filter(t => t.line === line && /普通/.test(t.name))) for (let i = 0; i < o.length - 1; i++) {
    const a = t.st[o[i]], b = t.st[o[i + 1]], ta = a && m(a.d || a.a), tb = b && m(b.a || b.d);
    if (ta != null && tb != null && tb > ta && tb - ta < 30) { s[i] += tb - ta; c[i]++; }
  }
  W[line] = s.map((x, i) => c[i] ? x / c[i] : 2);
}
const out = {};
for (const t of reg) {
  const o = ORD[t.line], k = /特急/.test(t.name) ? "e" : "l", dy = t.days === "全日" ? "a" : t.days === "平日" ? "w" : "h";
  for (const st of TARGET[t.line.slice(0, 3)]) {
    const c = t.st[st]; if (!c) continue; const v = c.d || c.a; if (!/^\d{4}$|^レ$/.test(v)) continue;
    let tok;
    if (v === "レ") {
      const i = o.indexOf(st); let p = i - 1, q = i + 1;
      while (p >= 0 && !(t.st[o[p]] && m(t.st[o[p]].d || t.st[o[p]].a) != null)) p--;
      while (q < o.length && !(t.st[o[q]] && m(t.st[o[q]].a || t.st[o[q]].d) != null)) q++;
      if (p < 0 || q >= o.length) continue;
      const tp = m(t.st[o[p]].d || t.st[o[p]].a); let tq = m(t.st[o[q]].a || t.st[o[q]].d); if (tq < tp) tq += 1440;
      let wp = 0, wt = 0; for (let x = p; x < q; x++) { if (x < i) wp += W[t.line][x]; wt += W[t.line][x]; }
      tok = [(tp + (tq - tp) * wp / wt) % 1440, DIR[t.line] + k + dy + "p" + ((tp + (tq - tp) * wp / wt) % 1440).toFixed(1).replace(/\.0$/, "")];
    } else {
      const a = m(c.a), d = m(c.d);
      tok = [a ?? d, DIR[t.line] + k + dy + (a ?? "") + "-" + (d ?? "")];
    }
    (out[st] ??= []).push(tok);
  }
}
// 平日と土休日で同じ列車は「毎日（a）」にまとめる
const res = {};
for (const st in out) {
  const toks = out[st].sort((x, y) => x[0] - y[0]).map(x => x[1]), set = new Set(toks), done = new Set(), r = [];
  for (const t of toks) {
    if (done.has(t)) continue;
    const w = t.slice(0, 2) + "w" + t.slice(3), h = t.slice(0, 2) + "h" + t.slice(3);
    if (t[2] !== "a" && set.has(w) && set.has(h)) { r.push(t.slice(0, 2) + "a" + t.slice(3)); done.add(w); done.add(h); }
    else { r.push(t); done.add(t); }
  }
  res[st] = r.join(" ");
}
copy(JSON.stringify(res, null, 2)); // クリップボードに入る
```

## 決めごと

- 向き：`L` は画面の右から左（小海線の小淵沢行き、中央本線の松本方面）、`R` は左から右
- 普通は駅舎の前で停まって発車する。小さな駅は発の30秒前に着く
- 小淵沢・野辺山の始発は発車の2分前から停まっていて、終点は着いて2分で消える
- 特急（あずさ）の通過は停まらずに走り抜ける。時刻は見込み
- 時刻表にない駅（中央本線・小海線の8駅のほか）では列車は走らない
- `validUntil` を過ぎると列車は出ない（古い時刻で走らせないため）
- 線路は2本。左から右（R）は手前、右から左（L）は奥を走る。中央本線は複線、小海線は駅の前だけすれ違い用に2本
- 寝ている時間は、列車は巣の奥を通る
