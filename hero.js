// トップの空とやつぼし。やつぼしはこびの /api/status を読み、
// 時間帯（data-phase）・天気（data-weather）・様子（data-mood）と吹き出しを更新する
(() => {
  const ORIGIN = "https://yatsuboshi.yatsugatake-software.jp";
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const caption = hero.querySelector(".hero-caption");
  const text = hero.querySelector(".hc-text");
  const credit = hero.querySelector(".hc-credit");
  const moon = hero.querySelector(".sky-moonpath");
  const names = hero.querySelectorAll(".sc-name");
  const SCENES = ["station", "roadside", "office", "summit", "ranch", "shrine", "crossing", "silkroad", "distillery", "sanbuichi", "kiyoharu", "moegi", "kinsei"];
  const MOODS = ["waiting", "arrived", "bored", "sleeping", "moving", "nest"];
  const PHASES = ["day", "dawn", "dusk", "night"];
  const WEATHERS = ["clear", "partly", "cloudy", "rain", "snow"];

  // 月の形（phase：0＝新月、0.5＝満月）。光っている側を、半円と楕円の弧で描く
  function moonPath(phase, cx = 20, cy = 20, r = 16) {
    if (phase < 0.03 || phase > 0.97) return ""; // 新月のころは見えない
    const k = Math.cos(2 * Math.PI * phase); // 1＝新月、-1＝満月
    const waxing = phase < 0.5;
    const rx = Math.abs(k) * r;
    const outer = waxing ? 1 : 0; // 満ちていくときは右側が光る
    const inner = (k > 0) === waxing ? 0 : 1;
    return `M${cx} ${cy - r} A${r} ${r} 0 0 ${outer} ${cx} ${cy + r} A${rx} ${r} 0 0 ${inner} ${cx} ${cy - r} Z`;
  }

  // 天気が取れないときの時間帯（日本時間の時刻だけで決める）
  function fallbackPhase() {
    const h = (new Date().getUTCHours() + 9) % 24;
    return h >= 19 || h < 5 ? "night" : h < 7 ? "dawn" : h >= 16 ? "dusk" : "day";
  }

  // ヘッダーとフッターの色を空に合わせるため、時間帯と天気をページ全体（html）にも付ける
  const root = document.documentElement;
  const footBird = document.querySelector(".foot-bird");

  function setSky(sky) {
    hero.dataset.phase = PHASES.includes(sky?.phase) ? sky.phase : fallbackPhase();
    // 明け方・夕方・夜は空が暗いので、ヘッダーの文字を白に
    root.dataset.phase = hero.dataset.phase;
    hero.dataset.weather = WEATHERS.includes(sky?.weather) ? sky.weather : "partly";
    root.dataset.weather = hero.dataset.weather;
    hero.dataset.heavy = sky?.heavy ? "1" : "0"; // 本降りなら雨宿り
    hero.dataset.cold = sky?.cold ? "1" : "0"; // 寒い日は羽をふくらませる
    // 雪が降り続くほど、やつぼしに雪が積もる（0〜3）
    hero.dataset.pile = hero.dataset.weather === "snow" ? String(Math.max(0, Math.min(3, Number(sky?.snowPile) || 0))) : "0";
    // 月の形（満ち欠け）。空のどこに出るかは drawSky が本物の位置で決める
    moon.setAttribute("d", moonPath(sky?.moon ?? 0.5));
    drawSky();
    if (sky?.source && sky?.station) { credit.textContent = `空：気象庁アメダス（${sky.station}）`; credit.hidden = false; }
    else credit.hidden = true;
  }

  // この景色が本物のデータで動いていることを、1行で伝える。天気が取れたときだけ出す（取れないときは本物の空ではないため）
  const live = hero.querySelector(".hero-live");
  function setLive(sky, trainsRun) {
    live.textContent = sky?.source && sky?.station
      ? `この空は、いまの八ヶ岳です。天気・月・星${trainsRun ? "・列車" : ""}は、実際のデータで動いています。` : "";
  }

  // 季節（日本時間の月）。4月は桜、7〜8月はひまわり、10〜11月はカラマツの黄金色、12〜3月は葉が落ちる
  function seasonOf() {
    const q = new URLSearchParams(location.search).get("season");
    if (["winter", "green", "sakura", "summer", "autumn"].includes(q)) return q;
    const m = new Date(Date.now() + 9 * 3600000).getUTCMonth() + 1;
    if (m === 4) return "sakura";
    if (m === 7 || m === 8) return "summer";
    if (m === 10 || m === 11) return "autumn";
    if (m === 12 || m <= 3) return "winter";
    return "green";
  }

  // 看板に書く名前（駅名標は「駅」を取る、交差点の看板は「交差点」を取る）
  function signName(place, scene) {
    if (scene === "station") return place.replace(/駅$/, "");
    if (scene === "crossing") return place.replace(/(交差点|信号)$/, "");
    return place;
  }

  function setScene(s) {
    const scene = SCENES.includes(s?.scene) ? s.scene : "";
    hero.dataset.scene = scene;
    // 駅：中央本線の駅は駅舎を立派に。列車はその駅の時刻表どおりに走る
    const stName = scene === "station" ? String(s?.place || "").replace(/駅$/, "") : "";
    hero.dataset.line = (window.YB_TRAINS?.chuo || []).includes(stName) ? "chuo" : "koumi";
    hero.dataset.station = stName; // 駅舎の形を駅ごとに描き分けるとき（いまは清里）
    setTimetable(stName);
    if (scene === "station") requestAnimationFrame(() => layTrack());
    hero.dataset.nobeyama = s?.nobeyama ? "1" : "0";
    const label = scene ? signName(s.place || "", scene) : "";
    for (const t of names) {
      t.textContent = label;
      // 看板からはみ出さないように（長い名前は詰める）
      const max = Number(t.dataset.max || (scene === "summit" ? 70 : scene === "crossing" ? 58 : 50));
      if (label.length * Number(t.getAttribute("font-size") || 12) > max) {
        t.setAttribute("textLength", max);
        t.setAttribute("lengthAdjust", "spacingAndGlyphs");
      } else {
        t.removeAttribute("textLength");
      }
    }
  }

  // ===== 本物の星空と月：北杜市の小荒間から、赤岳の方（北北東）を見た空 =====
  // 見ている向きを画面の真ん中に、地平線を山のふもと（空の下から70px）に置く。
  // 横も縦も同じ縮尺（1度あたりの px）。横は100度、縦は地平線から65度のうち、狭いほうに合わせる
  const OBS = { lat: 35.899, lon: 138.351 }; // 小荒間
  const VIEW_AZ = 12; // 小荒間から赤岳の方角（北から東へ12度）
  const RAD = Math.PI / 180;
  const skyBox = hero.querySelector(".hero-sky");
  const starsSvg = hero.querySelector(".sky-stars");
  const moonSvg = hero.querySelector(".sky-moon");
  const SVGNS = "http://www.w3.org/2000/svg";
  // 北斗七星と輔星（アルコル）、北極星の位置（赤経・赤緯、度）
  const KEY_STARS = {
    dubhe: [165.93, 61.75], merak: [165.46, 56.38], phecda: [178.46, 53.69], megrez: [183.86, 57.03],
    alioth: [193.51, 55.96], mizar: [200.98, 54.93], alcor: [201.31, 54.99], alkaid: [206.89, 49.31],
    polaris: [37.95, 89.26],
  };
  const DIPPER_LINES = [["alkaid", "mizar"], ["mizar", "alioth"], ["alioth", "megrez"], ["megrez", "dubhe"], ["dubhe", "merak"], ["merak", "phecda"], ["phecda", "megrez"]];
  const daysJ2000 = (t) => (t - Date.UTC(2000, 0, 1, 12)) / 86400000;
  function altAz(raDeg, decDeg, t) {
    const lst = (280.46061837 + 360.98564736629 * daysJ2000(t) + OBS.lon) % 360; // 地方恒星時
    const H = (lst - raDeg) * RAD, phi = OBS.lat * RAD, dec = decDeg * RAD;
    const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H) * Math.cos(dec), Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(H));
    return { alt: alt / RAD, az: ((az / RAD) % 360 + 360) % 360 };
  }
  // 月の位置（赤経・赤緯）。誤差は0.5度くらい（画面では数px）
  function moonRaDec(t) {
    const d = daysJ2000(t);
    const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
    const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F), e = RAD * 23.4397;
    const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
    const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
    return { ra: ra / RAD, dec: dec / RAD };
  }
  function drawSky() {
    const W = skyBox.clientWidth, H = skyBox.clientHeight;
    if (!W || !H) return;
    const horizon = H - 70;
    const scale = Math.min(W / 100, horizon / 65);
    const place = ({ alt, az }) => {
      const dAz = ((az - VIEW_AZ + 540) % 360) - 180;
      return { x: W / 2 + dAz * scale, y: horizon - alt * scale, alt };
    };
    const t = Date.now();
    // 星
    starsSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const frag = document.createDocumentFragment();
    // 北斗七星（やつぼしの胸の星）と北極星は、黄金色でひと回り大きく。北斗七星はひしゃくの形を細い線で結ぶ（地平線より上の区間だけ）
    const pos = {};
    for (const [k, [ra, dec]] of Object.entries(KEY_STARS)) pos[k] = place(altAz(ra, dec, t));
    for (const [a, b] of DIPPER_LINES) {
      const p = pos[a], q = pos[b];
      if (p.alt < 0 || q.alt < 0) continue;
      const l = document.createElementNS(SVGNS, "line");
      l.setAttribute("x1", p.x.toFixed(1)); l.setAttribute("y1", p.y.toFixed(1));
      l.setAttribute("x2", q.x.toFixed(1)); l.setAttribute("y2", q.y.toFixed(1));
      l.setAttribute("class", "dipper-line");
      frag.append(l);
    }
    for (const [ra, dec, mag] of window.YB_STARS || []) {
      const p = place(altAz(ra, dec, t));
      if (p.alt < 0 || p.x < -4 || p.x > W + 4 || p.y < -4) continue;
      const key = Object.values(KEY_STARS).some(([r, d]) => Math.abs(r - ra) < 0.3 && Math.abs(d - dec) < 0.3);
      const c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", p.y.toFixed(1));
      c.setAttribute("r", (Math.max(0.7, 2.9 - 0.5 * mag) * (key ? 1.35 : 1)).toFixed(2));
      if (key) c.classList.add("key-star");
      if (mag < 1.8) { // 明るい星は、ときどき瞬く
        c.classList.add("tw");
        c.style.animationDuration = `${(4 + ((ra * 7) % 5)).toFixed(1)}s`;
        c.style.animationDelay = `-${((dec * 13) % 9 + 9) % 9}s`;
      }
      frag.append(c);
    }
    starsSvg.replaceChildren(frag);
    // 月：見ている範囲の空に出ているときだけ
    const { ra, dec } = moonRaDec(t);
    const m = place(altAz(ra, dec, t));
    const size = moonSvg.getBoundingClientRect().width || 60;
    const inView = m.alt > 0 && m.x > -size / 2 && m.x < W + size / 2 && m.y > -size / 2;
    moonSvg.style.setProperty("visibility", inView ? "visible" : "hidden", "important");
    if (inView) {
      moonSvg.style.setProperty("left", `${m.x - size / 2}px`, "important");
      moonSvg.style.setProperty("top", `${m.y - size / 2}px`, "important");
      moonSvg.style.setProperty("right", "auto", "important");
    }
  }
  addEventListener("resize", () => drawSky());

  // 線路：駅舎の前から、やつぼしの手前で左へカーブして下り、画面の下を通る。列車はこの線の上を、やつぼしの前を走る
  // 丘（.hg-art）の中の座標で引く。スマホでは .hg-art ごと縮むので、画面の大きさを縮尺で割る
  const rail = hero.querySelector(".hg-rail");
  const track = hero.querySelector(".rail-track");
  const hgArt = hero.querySelector(".hg-art");
  // 列車の絵（1本の SVG）を車両ごとに切り分ける。車両は1両ずつ、前後の台車をそれぞれ線路の上に置くので、
  // カーブや坂では前の車両から順に向きを変える
  // 車両の間隔は 94（車体 90＋連結器 4）。i 両目は x = 94*i から幅 94 の範囲に描いてある。台車は車両の真ん中から ±27
  const PITCH = 94, BOGIE = 27;
  function splitCars(svg) {
    if (!svg) return null;
    const box = document.createElement("div");
    box.className = svg.getAttribute("class");
    const cars = svg.querySelectorAll(":scope > g.car").length;
    const W = svg.viewBox.baseVal.width;
    for (let i = 0; i < cars; i++) {
      const c = svg.cloneNode(true);
      c.removeAttribute("class");
      c.classList.add("tcar");
      c.setAttribute("viewBox", `${PITCH * i} -4 ${PITCH} 38`);
      c.setAttribute("overflow", "hidden");
      if (i > 0) c.querySelector("defs")?.remove(); // 光のぼかしは1か所で足りる
      c.querySelectorAll(":scope > g.car").forEach((g, j) => { if (j !== i) g.remove(); });
      // 車両の外の飾り（連結器・パンタグラフ）は、置いてある x で持ち主の車両を決める
      [...c.children].forEach((el) => {
        if (el.matches("g.car, defs")) return;
        const xs = (el.getAttribute("x") ?? el.querySelector("path")?.getAttribute("d")?.match(/[ML]\s*([\d.]+)/)?.[1]);
        const xv = Number(xs);
        if (Number.isFinite(xv) && (xv < PITCH * i || xv >= PITCH * (i + 1))) el.remove();
      });
      c.dataset.dx = String(PITCH * i + PITCH / 2 - W / 2); // 列車の真ん中から、この車両の真ん中まで
      box.append(c);
    }
    svg.replaceWith(box);
    return box;
  }
  const tmpl = {
    l: splitCars(hero.querySelector(".hg-rail .train.local")),
    m: splitCars(hero.querySelector(".hg-rail .train.emu")),
    e: splitCars(hero.querySelector(".hg-rail .train.ltd")),
  };
  const pool = { l: [tmpl.l], m: [tmpl.m], e: [tmpl.e] };
  // 線路は1本（単線）。上りも下りも同じ線を走り、駅ですれ違う
  let railPath = "", railLen = 0, railEl = null;
  const STOP = 325; // 線の始まりから駅舎の前（列車が停まるところ）まで
  function layTrack() {
    if (!rail || !track || !hgArt) return;
    const k = hgArt.getBoundingClientRect().width / 560 || 1;
    const W = hero.clientWidth / k, H = hero.clientHeight / k;
    const ys = H - 64; // 駅舎の前
    const yb = H - 26; // 画面の下（下のすそに少し隠れるぶん上げる）
    const r = (n) => Math.round(n * 10) / 10;
    const d = `M${r(W + 220)} ${r(ys)} L${r(W - 110)} ${r(ys)} C${r(W - 200)} ${r(ys)} ${r(W - 210)} ${r(yb)} ${r(W - 310)} ${r(yb)} L-260 ${r(yb)}`;
    rail.style.width = `${r(W)}px`;
    rail.style.height = `${r(H)}px`;
    track.setAttribute("viewBox", `0 0 ${r(W)} ${r(H)}`);
    // 丘のない左側は、線路の下に土手を敷く（浮いて見えないように。色は丘と同じく季節・時間で変わる）
    // 丘のない左側は、線路の後ろになだらかな野山を続ける（丘と同じ色。季節・時間・天気で変わる）
    // 右の端は丘（.knoll）の斜面に沿って下りて、丘に溶け込む
    const xe = W - 470; // ここで丘の斜面とつながる
    const n = Math.max(3, Math.round((xe + 260) / 260));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = -260 + ((xe + 260) * i) / n;
      const y = i === n ? H - 26 : H - 30 - ((i * 37) % 3) * 6 - (i % 2 ? 0 : 6);
      pts.push([x, y]);
    }
    let top = `M${r(pts[0][0])} ${r(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [xa, ya] = pts[i - 1], [xb, yb2] = pts[i], mx = (xa + xb) / 2;
      top += ` C${r(mx)} ${r(ya)} ${r(mx)} ${r(yb2)} ${r(xb)} ${r(yb2)}`;
    }
    const bank =
      `<path class="k-back" d="${top} C${r(xe + 40)} ${r(H - 26)} ${r(xe + 60)} ${r(H - 12)} ${r(xe + 90)} ${r(H + 10)} L-260 ${r(H + 10)} Z"/>` +
      `<path class="k-front" d="M-260 ${r(yb + 4)} C${r(xe * 0.3)} ${r(yb + 1)} ${r(xe * 0.6)} ${r(yb + 6)} ${r(xe)} ${r(yb + 3)} C${r(xe + 30)} ${r(yb + 2)} ${r(xe + 50)} ${r(H)} ${r(xe + 70)} ${r(H + 10)} L-260 ${r(H + 10)} Z"/>`;
    track.innerHTML = bank +
      `<path d="${d}" fill="none" stroke="#c4bdb1" stroke-width="13" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="#8a7a68" stroke-width="10" stroke-dasharray="3 5"/>` +
      `<path d="${d}" fill="none" stroke="#6f747b" stroke-width="1.6" transform="translate(0 -2.4)"/>` +
      `<path d="${d}" fill="none" stroke="#6f747b" stroke-width="1.6" transform="translate(0 2.4)"/>`;
    railPath = d;
    railEl = track.querySelector('path[stroke-width="13"]');
    railLen = railEl.getTotalLength();
  }
  layTrack();
  addEventListener("resize", layTrack);

  // ---- 時刻表どおりの列車（trains.js） ----
  // 普通は駅舎の前で停まって発車する。特急の通過はそのまま走り抜ける
  const TT = window.YB_TRAINS;
  const CAN_RUN = !!(window.SVGPathElement && SVGPathElement.prototype.getPointAtLength);
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches; // 動きを減らす設定：停車中の列車だけ見せる
  let ttRuns = [];
  let ttTerminal = false;
  function setTimetable(name) {
    const str = TT?.stations?.[name] || "";
    ttTerminal = (TT?.terminals || []).includes(name);
    ttRuns = str.split(" ").filter(Boolean).map((tok) => {
      const m = tok.match(/^([LR])([lme])([awh])(p?)([\d.]*)(-?)([\d.]*)$/);
      if (!m) return null;
      const num = (v) => (v === "" ? null : Number(v) * 60);
      return { dir: m[1], kind: m[2], days: m[3], pass: m[4] === "p", a: num(m[5]), d: num(m[7]) };
    }).filter(Boolean);
  }
  // いまの時刻（日本時間）。?clock=HH:MM で時計をずらして確かめられる
  const clockQ = new URLSearchParams(location.search).get("clock");
  let clockShift = 0;
  function jstNow() { return new Date(Date.now() + 9 * 3600000 + clockShift); }
  if (clockQ && /^\d{1,2}:\d{2}$/.test(clockQ)) {
    const [h, mi] = clockQ.split(":").map(Number), n = jstNow();
    clockShift = ((h * 3600 + mi * 60) - (n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds())) * 1000;
  }
  function holidayToday(n) {
    const ymd = n.toISOString().slice(0, 10);
    return n.getUTCDay() === 0 || n.getUTCDay() === 6 || (TT?.holidays || []).includes(ymd);
  }
  const V = 70, TB = 4, VP = 170; // 普通の速さ（px/秒）、加速・減速の秒数、特急の通過の速さ
  const run = (tau) => (tau <= TB ? (V * tau * tau) / (2 * TB) : (V * TB) / 2 + V * (tau - TB));
  // 1本の列車が、いま線のどこにいるか（見えないなら null）。stop は駅に停まっているか
  function where(t, now) {
    const sgn = t.dir === "L" ? 1 : -1; // L は線の始まり（右）から終わり（左）へ
    if (t.pass) return { at: STOP + sgn * VP * (now - t.a), op: 1 };
    const origin = t.a == null && ttTerminal, terminus = t.d == null;
    if (origin) { // 始発：発車の2分前から駅に停まっている
      if (now < t.d - 120) return null;
      if (now <= t.d) return { at: STOP, op: Math.min(1, (now - (t.d - 120)) / 3), stop: true };
      return { at: STOP + sgn * run(now - t.d), op: 1 };
    }
    if (terminus) { // 終点：着いて2分したら引き上げる
      if (now < t.a) return { at: STOP - sgn * run(t.a - now), op: 1 };
      if (now <= t.a + 120) return { at: STOP, op: Math.min(1, (t.a + 120 - now) / 3), stop: true };
      return null;
    }
    const ta = t.a != null ? t.a : t.d - 30, td = t.d;
    if (now < ta) return { at: STOP - sgn * run(ta - now), op: 1 };
    if (now <= td) return { at: STOP, op: 1, stop: true };
    return { at: STOP + sgn * run(now - td), op: 1 };
  }
  // 画面に見えていないときと、列車が近くにいないときは、ゆっくり見回るだけにする
  let heroSeen = true;
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { heroSeen = es[0].isIntersecting; }).observe(hero);
  function tickTrains() {
    const used = { l: 0, m: 0, e: 0 };
    let near = false; // 1分以内に列車が出てくるか、いま見えている
    const n = jstNow();
    const live = CAN_RUN && heroSeen && !document.hidden && hero.dataset.scene === "station" && ttRuns.length &&
      railLen && n.toISOString().slice(0, 10) <= (TT?.validUntil || "0000");
    if (live) {
      const now = n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds() + n.getUTCMilliseconds() / 1000;
      const hol = holidayToday(n);
      for (const t of ttRuns) {
        if ((t.days === "w" && hol) || (t.days === "h" && !hol)) continue;
        const ref = t.pass ? t.a : (t.d ?? t.a);
        if (Math.abs(now - ref) > 900) continue; // 前後15分の列車だけ
        const p = where(t, now);
        if (!p || p.at < -40 || p.at > railLen + 40) {
          if (Math.abs(now - ref) < 120) near = true;
          continue;
        }
        if (STILL && !p.stop) continue;
        near = true;
        let el = pool[t.kind][used[t.kind]];
        if (!el) {
          el = tmpl[t.kind].cloneNode(true);
          tmpl[t.kind].after(el);
          pool[t.kind].push(el);
        }
        used[t.kind]++;
        el.classList.add("run");
        // L（左へ進む）は先頭が左＝線の先のほう。R は絵を左右反転して、先頭が右＝線の手前のほう
        const sgn = t.dir === "L" ? -1 : 1;
        el.querySelectorAll(".tcar").forEach((c) => {
          const at = p.at + sgn * Number(c.dataset.dx);
          if (at < BOGIE || at > railLen - BOGIE) { c.style.visibility = "hidden"; return; }
          c.style.visibility = "";
          // 前後の台車の位置（線の始まり＝右寄りが a、終わり＝左寄りが b）。車体は b から a への向きに傾ける
          const a = railEl.getPointAtLength(at - BOGIE), b = railEl.getPointAtLength(at + BOGIE);
          const ang = Math.atan2(a.y - b.y, a.x - b.x);
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          c.style.transform = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${ang.toFixed(4)}rad)` +
            `${t.dir === "R" ? " scaleX(-1)" : ""} translate(-47px,-38px)`;
        });
        el.style.opacity = String(p.op);
      }
    }
    for (const k of ["l", "m", "e"]) pool[k].slice(used[k]).forEach((el) => el.classList.remove("run"));
    if (live && near && !STILL) requestAnimationFrame(tickTrains);
    else setTimeout(tickTrains, 2000);
  }
  if (tmpl.l && tmpl.m && tmpl.e) tickTrains();

  async function load() {
    try {
      const res = await fetch(`${ORIGIN}/api/status`, { cache: "no-store" });
      const s = await res.json();
      if (!s.text) throw new Error("no text");
      hero.dataset.mood = MOODS.includes(s.mood) ? s.mood : "waiting";
      // フッターのやつぼしも、寝ている時間だけ巣で寝る（ほかの時間は起きている）
      footBird?.classList.toggle("sleep", s.mood === "sleeping");
      footBird?.classList.toggle("nest", s.mood === "sleeping");
      text.textContent = s.text;
      setSky(s.sky);
      setScene(s);
      // 列車が走るのは、時刻表のある駅にいて、時刻表の期限の内だけ
      setLive(s.sky, ttRuns.length > 0 && jstNow().toISOString().slice(0, 10) <= (TT?.validUntil || "0000"));
    } catch {
      setScene(null);
      hero.dataset.mood = "waiting";
      text.textContent = "やつぼしは、どこかで待っています";
      setSky(null);
      setLive(null);
    }
    caption.hidden = false;
  }

  // ページのところどころにいるやつぼし：丘のやつぼしの絵を写す
  const art = hero.querySelector(".hero-bird .hb");
  if (art) for (const el of document.querySelectorAll("[data-yb]")) el.append(art.cloneNode(true));

  // 鼻ちょうちん：寝ているやつぼしが、5〜10分に一度ぷくぷくさせる。
  // 破裂はひと晩に2〜3回くらい：寝ている時間（20時〜6時）は10時間で、ぷくぷくは平均7.5分に一度＝ひと晩に約80回。
  // その3%（約2.4回）で破裂して、びっくりして寝ぼけ、また寝る
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const quick = new URLSearchParams(location.search).has("bubble"); // 確かめる用：すぐ・必ず破裂
  function sleepers() {
    const list = [];
    if (hero.dataset.mood === "sleeping") list.push(hero.querySelector(".hero-bird"));
    if (footBird?.classList.contains("sleep")) list.push(footBird);
    return list.filter(Boolean);
  }
  async function bubbleLoop() {
    for (;;) {
      await wait(quick ? 1500 : 300000 + Math.random() * 300000);
      if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) continue;
      const birds = sleepers();
      if (!birds.length) continue;
      const bird = quick ? birds[0] : birds[Math.floor(Math.random() * birds.length)];
      bird.classList.add("bubbling");
      await wait(quick ? 4000 : 5000 + Math.random() * 5000);
      bird.classList.remove("bubbling");
      if (quick || Math.random() < 0.03) {
        // 破裂 → びっくり（目がまん丸） → 寝ぼけ（まぶた半分） → また寝る
        bird.classList.add("popping", "startled");
        await wait(450);
        bird.classList.remove("popping");
        await wait(500);
        bird.classList.replace("startled", "drowsy");
        await wait(1900);
        bird.classList.remove("drowsy");
      }
    }
  }
  bubbleLoop();

  hero.dataset.season = seasonOf();
  setSky(null);
  load();
  setInterval(load, 5 * 60 * 1000);
})();
