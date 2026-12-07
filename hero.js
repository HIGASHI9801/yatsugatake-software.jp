// トップの空とやつぼし。やつぼしリレーの /api/status を読み、
// 時間帯（data-phase）・天気（data-weather）・様子（data-mood）と吹き出しを更新する
(() => {
  const ORIGIN = "https://yatsuboshi.yatsugatake-software.jp";
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const caption = hero.querySelector(".hero-caption");
  const text = hero.querySelector(".hc-text");
  const credit = hero.querySelector(".hc-credit");
  const moon = hero.querySelector(".sky-moonpath");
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

  function setSky(sky) {
    hero.dataset.phase = PHASES.includes(sky?.phase) ? sky.phase : fallbackPhase();
    hero.dataset.weather = WEATHERS.includes(sky?.weather) ? sky.weather : "partly";
    // 月は空に出ているときだけ
    moon.setAttribute("d", sky && sky.moonUp === false ? "" : moonPath(sky?.moon ?? 0.5));
    if (sky?.source && sky?.station) { credit.textContent = `空：気象庁アメダス（${sky.station}）`; credit.hidden = false; }
    else credit.hidden = true;
  }

  async function load() {
    try {
      const res = await fetch(`${ORIGIN}/api/status`, { cache: "no-store" });
      const s = await res.json();
      if (!s.text) throw new Error("no text");
      hero.dataset.mood = MOODS.includes(s.mood) ? s.mood : "waiting";
      text.textContent = s.text;
      setSky(s.sky);
    } catch {
      hero.dataset.mood = "waiting";
      text.textContent = "やつぼしは、どこかで待っています";
      setSky(null);
    }
    caption.hidden = false;
  }

  setSky(null);
  load();
  setInterval(load, 5 * 60 * 1000);
})();
