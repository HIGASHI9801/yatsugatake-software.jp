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
  const SCENES = ["station", "roadside", "office", "summit", "ranch", "shrine", "crossing"];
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

  // トップページでは、ヘッダーを空の上に重ねる（高さを測って、その分だけ空の中身を下げる）
  const header = document.querySelector(".site-header.on-sky");
  const root = document.documentElement;
  function fitHeader() {
    if (!header) return;
    root.style.setProperty("--hh", `${header.offsetHeight}px`);
    root.classList.add("sky-head");
  }
  fitHeader();
  addEventListener("resize", fitHeader);

  function setSky(sky) {
    hero.dataset.phase = PHASES.includes(sky?.phase) ? sky.phase : fallbackPhase();
    // 明け方・夕方・夜は空が暗いので、ヘッダーの文字を白に
    root.dataset.skyDark = ["dawn", "dusk", "night"].includes(hero.dataset.phase) ? "1" : "0";
    hero.dataset.weather = WEATHERS.includes(sky?.weather) ? sky.weather : "partly";
    // 月は空に出ているときだけ
    moon.setAttribute("d", sky && sky.moonUp === false ? "" : moonPath(sky?.moon ?? 0.5));
    if (sky?.source && sky?.station) { credit.textContent = `空：気象庁アメダス（${sky.station}）`; credit.hidden = false; }
    else credit.hidden = true;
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

  async function load() {
    try {
      const res = await fetch(`${ORIGIN}/api/status`, { cache: "no-store" });
      const s = await res.json();
      if (!s.text) throw new Error("no text");
      hero.dataset.mood = MOODS.includes(s.mood) ? s.mood : "waiting";
      text.textContent = s.text;
      setSky(s.sky);
      setScene(s);
    } catch {
      setScene(null);
      hero.dataset.mood = "waiting";
      text.textContent = "やつぼしは、どこかで待っています";
      setSky(null);
    }
    caption.hidden = false;
  }

  // ページのところどころにいるやつぼし：丘のやつぼしの絵を写す
  const art = hero.querySelector(".hero-bird .hb");
  if (art) for (const el of document.querySelectorAll("[data-yb]")) el.append(art.cloneNode(true));

  hero.dataset.season = seasonOf();
  setSky(null);
  load();
  setInterval(load, 5 * 60 * 1000);
})();
