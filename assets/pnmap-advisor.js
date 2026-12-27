// PNmap Imaging Advisor. Dimensions in mm, pixels in µm, angles in arcsec.
function mountPNAdvisor(api) {
  const scopes = [
    ["Sky-Watcher HAC125DX", 125, 250],
    ["Vixen R200SS", 200, 800],
    ["Sky-Watcher MAK127", 127, 1500],
    ["Askar 65PHQ", 65, 416],
    ["Takahashi FSQ-106ED", 106, 530],
    ["ZWO FF80", 80, 600],
    ["Sharpstar 15028HNT", 150, 420],
    ["Celestron RASA 8", 203, 400],
    ["Sky-Watcher Quattro 250", 250, 1000],
    ["Celestron C8", 203, 2032],
    ["Celestron C11", 279.4, 2800],
  ];
  const cameras = [
    ["ASI715MC", 1.45, 3864, 2192],
    ["ASI2600MM/MC", 3.76, 6248, 4176],
    ["ASI6200MM/MC", 3.76, 9576, 6388],
    ["ASI533MM/MC", 3.76, 3008, 3008],
    ["ASI585MC", 2.9, 3840, 2160],
    ["ASI294MC", 4.63, 4144, 2822],
    ["EOS RP", 5.76, 6240, 4160],
    ["EOS 6D", 6.54, 5472, 3648],
  ];
  const modes = {
    // framing, resolution, speed, sampling
    Balanced: [0.32, 0.22, 0.28, 0.18],
    Deep: [0.18, 0.1, 0.6, 0.12],
    Detail: [0.15, 0.55, 0.1, 0.2],
    Halo: [0.44, 0.04, 0.45, 0.07],
    "Wide Field": [0.65, 0.05, 0.15, 0.15],
    Efficiency: [0.1, 0.04, 0.8, 0.06],
  };
  const key = "pnmap.imaging.v1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const esc = (v) =>
    String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const fmt = (v, d = 1) =>
    Number.isFinite(v) ? Number(v.toFixed(d)).toString() : "—";
  const time = (h) =>
    !(h > 0)
      ? "—"
      : h < 1 / 60
        ? Math.ceil(h * 3600) + " s"
        : h < 1
          ? Math.ceil(h * 60) + " min"
          : fmt(h, 2) + " h";
  const root = document.createElement("dialog");
  root.id = "pnAdvisor";
  root.setAttribute("aria-label", "Explore");
  document.body.append(root);
  const launch = document.createElement("button");
  launch.id = "pnAdvisorOpen";
  launch.type = "button";
  launch.textContent = "Compare equipment";
  launch.style.cssText =
    "background:#133f49;color:#abf6ea;border:1px solid #418e91;border-radius:7px;padding:8px 12px;cursor:pointer";
  document.getElementById("pnSelectedAltitude").after(launch);
  const el = (id) => root.querySelector("#ia-" + id);
  const state = () =>
    Object.fromEntries(
      [...root.querySelectorAll("[name]")].map((n) => [
        n.name,
        n.type === "checkbox"
          ? n.checked
          : n.type === "number"
            ? n.value === ""
              ? null
              : +n.value
            : n.value,
      ]),
    );
  let tab = 0,
    target,
    setups,
    objects,
    night,
    samples,
    cache,
    page,
    items,
    t;
  const dim = (p) => {
    const a = p?.major > 0 ? p.major : p?.theta > 0 ? 2 * p.theta : 0,
      b = p?.minor > 0 ? p.minor : a;
    return [Math.max(a, b), Math.min(a, b)];
  };
  const field = (k, label, v, min, max, optional = false) =>
    `<label>${label}<input name="${k}" type="number" step="${["width", "height"].includes(k) ? 1 : "any"}" min="${min}" max="${max}" ${optional ? "" : "required"} value="${esc(saved[k] ?? v)}"></label>`;
  const choice = (k, label, list, v) =>
    `<label>${label}<select name="${k}">${list.map(([id, n]) => `<option value="${esc(id)}" ${String(saved[k] ?? v) === String(id) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
  const check = (k, label) =>
    `<label class="check"><input type="checkbox" name="${k}" ${saved[k] ? "checked" : ""}>${label}</label>`;
  function conditions(c) {
    const wave = +c.line,
      seeing = Math.hypot(c.seeing, c.guide);
    const halo = c.mode === "Halo",
      wide = c.mode === "Wide Field";
    const region = halo ? c.halo : wide ? 2 : 1;
    const scale =
      seeing /
      (c.mode === "Detail"
        ? 3
        : ["Deep", "Halo", "Efficiency"].includes(c.mode)
          ? 2
          : 2.5);
    return {
      ...c,
      wave,
      seeing,
      region,
      scale,
      fill: c.fill / 100,
      weights: modes[c.mode],
    };
  }
  // Same angular footprint for exposure comparisons. Sky is incident band-integrated photon radiance.
  function evaluate(p, e, c) {
    const [a, b] = dim(p),
      { D, f, pix, w, h } = e;
    const s = (206.265 * pix) / f,
      x = s * Math.max(w, h),
      y = s * Math.min(w, h);
    const psf = Math.hypot(c.seeing, (0.212 * c.wave) / D);
    const bin = Math.max(1, c.scale / s);
    const occupancy = Math.max((a * c.region) / x, (b * c.region) / y);
    const area = (Math.PI * (D / 20) ** 2 * c.eff) / 100;
    const cell = Math.max(c.scale, s);
    const noise =
      c.sky * area * cell ** 2 + bin ** 2 * (c.dark + c.rn ** 2 / c.sub);
    const sb = api.sb(p),
      ratio = c.wave === 486.1 ? 1 : c.ratios[p.id]?.[c.line];
    const valid =
      Number.isFinite(sb) &&
      ratio > 0 &&
      a >= cell &&
      b >= cell &&
      c.mode !== "Halo";
    const rate = valid
      ? (10 ** sb * ratio * area * cell ** 2 * c.wave) / 1.98644586e-9
      : 0;
    const hours =
      rate > 0
        ? (Math.ceil((c.snr ** 2 * (rate + noise)) / rate ** 2 / c.sub) *
            c.sub) /
          3600
        : null;
    // Limit coarser systems to their native resolution. Never reward undersampling as extra signal.
    const speed =
      area /
      Math.sqrt(
        Math.max(
          1e-12,
          c.sky * area * c.scale ** 2 + bin ** 2 * (c.dark + c.rn ** 2 / c.sub),
        ),
      );
    const sampling = Math.min(1, c.scale / s),
      frame = Math.exp(-Math.abs(Math.log(occupancy / c.fill)) * 0.65);
    const resolution =
      (c.seeing / Math.max(psf, 2 * s)) *
      Math.min(1, a / Math.max(psf, 2 * s) / 8);
    const terms = [frame, resolution, speed / (speed + c.ref), sampling];
    const score =
      a > 0
        ? 100 *
          terms.reduce((v, z, i) => v + z * c.weights[i], 0) *
          sampling ** 0.5 *
          (occupancy > 1 ? 0.15 : occupancy > c.fill * 1.001 ? 0.85 : 1)
        : 0;
    return {
      p,
      e,
      s,
      x,
      y,
      psf,
      bin,
      occupancy,
      hours,
      score,
      rate,
      noise,
      relative: (c.ref / speed) ** 2,
    };
  }
  function ideal(p, c) {
    // Search feasible synthetic systems independently of the commercial presets.
    let best;
    const [a, b] = dim(p);
    for (const D of new Set([
      c.cap,
      ...[
        40, 60, 80, 100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000,
      ].filter((d) => d < c.cap),
    ])) {
      const limit =
        ((206.265 * 1000 * c.fill) / c.region) * Math.min(c.sw / a, c.sh / b);
      for (const f of [
        D * c.fast,
        Math.max(D * c.fast, Math.min(15 * D, limit * 0.999)),
        D * 15,
      ]) {
        const pix = Math.max(1, Math.min(9, (c.scale * f) / 206.265));
        const e = {
          D,
          f,
          pix,
          w: Math.floor((c.sw * 1000) / pix),
          h: Math.floor((c.sh * 1000) / pix),
        };
        const r = evaluate(p, e, c);
        if (!best || r.score > best.score) best = r;
      }
    }
    return best;
  }
  function builds(c) {
    const own = api.gear().map((g, i) => ({
      name: g.name,
      D: c["D" + i],
      f: g.focal,
      pix: g.pixel,
      w: g.width,
      h: g.height,
      own: true,
      id: "o" + i,
    }));
    const optics = [...scopes, ["Custom", c.dia, c.focal]],
      sensors = [...cameras, ["Custom", c.pixel, c.width, c.height]];
    const rigs = [];
    optics.forEach(([name, D, f], i) =>
      sensors.forEach(([cam, pix, w, h], j) => {
        if (
          (c.scope === "*" || +c.scope === i) &&
          (c.camera === "*" || +c.camera === j)
        ) {
          rigs.push({
            name: name + " + " + cam + (c.factor === 1 ? "" : " ×" + c.factor),
            D,
            f: f * c.factor,
            pix,
            w,
            h,
            id: "p" + i + "-" + j,
          });
        }
      }),
    );
    return [...own, ...rigs].filter((e) =>
      [e.D, e.f, e.pix, e.w, e.h].every((x) => x > 0),
    );
  }
  function metric(p, c) {
    const k = p.id + "|" + c.alt + "|" + c.moon;
    if (!cache.has(k)) cache.set(k, api.metric(p, samples, c.alt, c.moon));
    return cache.get(k);
  }
  const chart = document.getElementById("chartpanel"),
    bar = chart.querySelector(".projection-toggle");
  const explore = document.createElement("button");
  explore.id = "modeExplore";
  explore.type = "button";
  explore.setAttribute("aria-pressed", "false");
  bar.append(explore);
  const style = document.createElement("style");
  style.textContent = `
    body[data-pn-layout="mobile"] #chartpanel .projection-toggle button[id]{padding-inline:clamp(3px,1.6vw,12px)!important}
    @container (max-width:720px){#chartpanel .projection-toggle button[id]{padding-inline:5px;font-size:11px}}
    #chartpanel.exploring > :not(.projection-toggle):not(#pnAdvisor){visibility:hidden!important;pointer-events:none!important}
    #chartpanel.exploring > .projection-toggle{z-index:21}
    #chartpanel.exploring #pnAdvisor{position:absolute;inset:68px 0 0;width:100%;height:calc(100% - 68px);max-width:none;max-height:none;border:0;border-radius:0;z-index:20}
    body[data-pn-layout="mobile"] #chartpanel.exploring > :not(.projection-toggle):not(#pnAdvisor){display:none!important}
    body[data-pn-layout="mobile"] #chartpanel.exploring #pnAdvisor{position:relative;inset:auto;height:auto;max-height:78dvh}
  `;
  document.head.append(style);
  let exploring = false,
    previous,
    full = false,
    compareTab = 0,
    targetPage = 0,
    targetSearch = "";
  function localize() {
    const ja = api.ja(),
      small = document.body.dataset.pnLayout === "mobile";
    explore.textContent = ja ? (small ? "探索" : "探索モード") : "Explore";
    explore.setAttribute("aria-label", ja ? "探索モード" : "Explore");
    launch.textContent = ja ? "撮影機材を比較" : "Compare equipment";
    launch.setAttribute("aria-label", ja ? "探索モードで撮影機材を比較" : "Compare equipment in Explore");
    root.setAttribute("aria-label", ja ? "探索モード" : "Explore");
  }
  localize();
  new MutationObserver(() => {
    localize();
    if (root.open && currentJa !== api.ja()) open(tab);
  }).observe(document.getElementById("modeSky"), { childList: true });
  function markMode() {
    if (!exploring) return;
    for (const b of bar.querySelectorAll("button")) {
      b.classList.toggle("active", b === explore);
      b.setAttribute("aria-pressed", String(b === explore));
    }
  }
  new MutationObserver(() => {
    if (exploring && bar.querySelector("button.active:not(#modeExplore)"))
      markMode();
  }).observe(bar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  for (const id of [
    "pnObsNightPrev",
    "pnObsNightNext",
    "pnObsNightToday",
    "pnObsNightDate",
    "pnAltDate",
    "pnAltElevation",
    "pnAltMoonAvoid",
    "obsLat",
    "obsLon",
    "obsUTC",
  ]) {
    const n = document.getElementById(id);
    n?.addEventListener(n.tagName === "BUTTON" ? "click" : "change", () => {
      if (!exploring) return;
      if (id === "pnAltElevation")
        root.querySelector("[name=alt]").value = api.alt();
      if (id === "pnAltMoonAvoid")
        root.querySelector("[name=moon]").value = api.moon();
      night = api.night();
      samples = api.samples(night, 10);
      cache.clear();
      page = 0;
      render();
    });
  }
  function leave() {
    if (!exploring) return;
    rememberTargets();
    root.close();
    exploring = false;
    chart.classList.remove("exploring");
    explore.classList.remove("active");
    explore.setAttribute("aria-pressed", "false");
    if (previous) {
      previous.classList.add("active");
      previous.setAttribute("aria-pressed", "true");
    }
    document.body.append(root);
  }
  bar.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("button");
      if (button && button !== explore) leave();
    },
    true,
  );
  explore.onclick = () => {
    if (!exploring) open(3);
    else switchTab(3);
  };
  let currentJa;
  function rememberTargets() {
    if (tab === 3 && root.open) {
      targetPage = page;
      targetSearch = el("search").value;
    }
  }
  function open(start = 3) {
    const sameLanguage = currentJa === api.ja();
    if (exploring && root.open && sameLanguage) {
      if (api.current()) target = api.current();
      switchTab(start);
      return;
    }
    rememberTargets();
    currentJa = api.ja();
    if (root.open) root.close();
    if (!exploring) {
      if (document.getElementById("modeDSO").classList.contains("active"))
        document.getElementById("modeSky").click();
      previous = bar.querySelector(".active");
      previous?.classList.remove("active");
      previous?.setAttribute("aria-pressed", "false");
      exploring = true;
      chart.classList.add("exploring");
      chart.append(root);
      explore.classList.add("active");
      explore.setAttribute("aria-pressed", "true");
    }
    t = (ja, en) => (api.ja() ? ja : en);
    night = api.night();
    samples = api.samples(night, 10);
    cache = new Map();
    page = 0;
    objects = api.objects;
    target = api.current() || null;
    tab = null;
    const labels = [
      t("おすすめ", "Recommendation"),
      t("登録機材", "My equipment"),
      t("機材を探す", "Find equipment"),
    ];
    const options = (list) => [
      ["*", t("すべて", "All")],
      ...[...list, [t("任意入力", "Custom")]].map(([n], i) => [i, n]),
    ];
    const diameters = api
      .gear()
      .map((g, i) => {
        const match = [...scopes, ["R150S", 150], ["Sigma 600mm F8", 75]].find(
          ([n]) =>
            g.name.toLowerCase().includes(n.toLowerCase()) ||
            (["HAC125DX", "R200SS", "MAK127"].includes(n.split(" ").at(-1)) &&
              g.name.toLowerCase().includes(n.split(" ").at(-1).toLowerCase())),
        );
        const id = "aperture:" + g.name + "|" + g.focal;
        saved["D" + i] = saved[id] ?? match?.[1] ?? "";
        return field(
          "D" + i,
          esc(g.name) + " · mm",
          saved["D" + i],
          1,
          5000,
          true,
        );
      })
      .join("");
    root.innerHTML = `<style>
  #pnAdvisor{color-scheme:dark;background:#0b1829;color:#e0edf9;border:1px solid #406078;width:min(780px,96vw);max-width:96vw;max-height:93dvh;padding:0;border-radius:14px;font:14px/1.5 system-ui;text-align:left;overflow:auto;margin:auto}
  #pnAdvisor::backdrop{background:#020811bd}
  #pnAdvisor *{box-sizing:border-box}
  #pnAdvisor header,#pnAdvisor nav,#pnAdvisor .bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  #pnAdvisor header{position:sticky;top:0;z-index:2;background:#12273c;padding:12px 16px;justify-content:space-between}
  #pnAdvisor main{display:block;padding:16px;height:auto;overflow:visible;background:none}
  #pnAdvisor .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(146px,100%),1fr));gap:10px;margin:10px 0}
  #pnAdvisor label{display:block;font-size:12px;color:#bed2e4;min-width:0;overflow-wrap:anywhere}
  #pnAdvisor :is(button,input,select){font:inherit;color:#e3effa;background:#142b42;border:1px solid #3d5970;border-radius:6px;padding:7px;max-width:100%;height:auto;margin:0}
  #pnAdvisor input:not([type=checkbox]),#pnAdvisor select{display:block;width:100%;margin-top:4px}
  #pnAdvisor button,#pnAdvisor summary{cursor:pointer}
  #pnAdvisor button:hover,#pnAdvisor button.active{background:#23575d;border-color:#70dace;color:white}
  #pnAdvisor button:disabled{opacity:.45}
  #pnAdvisor details{margin:10px 0;border-top:1px solid #29435b;padding:9px 0 0}
  #pnAdvisor summary,#pnAdvisor strong{color:#82e1d2}
  #pnAdvisor p{margin:8px 0;color:#b7ccdf;font-size:13px}
  #pnAdvisor .card{background:#132940;border-radius:8px;padding:12px;overflow-wrap:anywhere}
  #pnAdvisor b{font-size:18px;display:block;color:#fafcff;font-weight:600}
  #pnAdvisor .scroll{overflow:auto;max-height:51vh}
  #pnAdvisor table{border-collapse:separate;border-spacing:0;width:100%;font:13px/1.45 system-ui;color:inherit;font-variant-numeric:tabular-nums}
  #pnAdvisor td,#pnAdvisor th{background:#0f2032;padding:9px;border:0;border-bottom:1px solid #29435b;text-align:right;white-space:nowrap}
  #pnAdvisor th{position:sticky;top:0;background:#1b344d}
  #pnAdvisor :is(td,th):first-child{text-align:left;white-space:normal;min-width:150px}
  #pnAdvisor .warn{color:#ffca87}
  #pnAdvisor [hidden]{display:none!important}
  @media(max-width:600px){#pnAdvisor main{padding:10px}#pnAdvisor nav button{flex:1 0 44%}#pnAdvisor header{font-size:12px}#pnAdvisor .grid{grid-template-columns:1fr 1fr}#pnAdvisor input,#pnAdvisor select{font-size:16px}}
  #pnAdvisor nav{gap:0;border-bottom:1px solid #304861;margin-bottom:12px}
  #pnAdvisor nav.subnav{margin:0 0 12px;border-bottom:0;gap:5px}
  #pnAdvisor nav.subnav button{font-size:12px;border:1px solid #3d5970;border-radius:6px;padding:7px 4px;flex:1 1 0}
  #pnAdvisor nav.subnav button.active{background:#23575d;border-color:#70dace;color:white}
  #pnAdvisor nav.mode-tabs button{flex:1 1 0;min-width:0;white-space:normal}
  #pnAdvisor nav button{flex:1;background:none;border:none;border-radius:0;padding:10px 4px;color:#abc1d5}
  #pnAdvisor nav button.active{background:transparent;color:#86ebdc;border-bottom:2px solid #63dec8;font-weight:650}
  #pnAdvisor main{max-width:960px;margin:auto}
  #pnAdvisor .tools{display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:10px 0 16px}
  #pnAdvisor .tools label{flex:1;min-width:120px}
  #pnAdvisor .tools button{font-size:13px;min-height:36px}
  #pnAdvisor .lead{padding:18px 16px;background:#122c3d;border-left:3px solid #55cfbe;border-radius:6px;margin:14px 0}
  #pnAdvisor .lead b{margin:5px 0;font-size:clamp(17px,2vw,23px);overflow-wrap:anywhere}
  #pnAdvisor .row{display:flex;align-items:center;gap:12px;border-bottom:1px solid #25394d;padding:13px 3px}
  #pnAdvisor .row button{flex:1;min-width:0;text-align:left;overflow-wrap:anywhere;background:none;border:0;padding:0;font-weight:550}
  #pnAdvisor .row button:hover{color:#8aefdf;text-decoration:underline}
  #pnAdvisor .row span{font-size:13px;color:#b2c9df;text-align:right}
  #pnAdvisor .row strong{min-width:38px;text-align:right}
  #pnAdvisor .bar{justify-content:space-between;margin:16px 0 6px}
  #pnAdvisor .bar button{font-size:13px}
  #pnAdvisor #ia-settings{background:#101f31;border-radius:8px;padding:12px}
  #pnAdvisor #ia-reverse{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}
  #pnAdvisor #ia-reverse input{font-size:13px}
  #pnAdvisor #ia-reverse label{font-size:13px}
  #pnAdvisor #ia-title{max-width:52%;overflow-wrap:anywhere}
  #pnAdvisor header{flex-wrap:nowrap}
  #pnAdvisor .grid{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
  @media(max-width:560px){#pnAdvisor #ia-reverse{grid-template-columns:1fr}#pnAdvisor .row{gap:7px}#pnAdvisor .row button{font-size:13px}#pnAdvisor .lead{padding:12px}#pnAdvisor header{padding:8px}}
  </style>
  <main><nav class="mode-tabs" aria-label="${t("探索機能", "Explore tools")}"><button data-section="targets">${t("天体を探す", "Find targets")}</button><button data-section="compare">${t("撮影機材を比較", "Compare equipment")}</button></nav>
  <nav class="subnav" id="ia-compare-tabs" aria-label="${t("機材比較方法", "Comparison type")}" hidden>${labels.map((label, i) => `<button data-tab="${i}">${label}</button>`).join("")}</nav>
  <div class="tools">
  ${choice(
    "mode",
    t("撮影目的", "Goal"),
    Object.keys(modes).map((m, i) => [
      m,
      t(["総合", "淡い構造", "微細構造", "ハロー", "広域", "撮影効率"][i], m),
    ]),
    "Balanced",
  )}
  <button id="ia-config" aria-expanded="false" aria-controls="ia-settings">${t("条件を変更", "Settings")}</button></div>
  <div id="ia-settings" hidden><div class="grid">
  ${field("seeing", t("シーイング ″", "Seeing ″"), 2.5, 0.1, 30)}
  ${field("guide", t("追尾誤差 FWHM ″", "Guiding FWHM ″"), 0.5, 0, 30)}
  ${field("fill", t("目標占有率 %", "Desired fill %"), 70, 5, 100)}
  ${field("alt", t("最低高度 °", "Min altitude °"), api.alt(), 0, 90)}
  ${field("moon", t("月との離角 °", "Moon limit °"), api.moon(), 0, 180)}
  </div>
  <details id="ia-design"><summary>${t("理想機材の設計条件", "Design constraints")}</summary><div class="grid">
  ${field("cap", t("口径上限 mm", "Max aperture mm"), 300, 20, 2000)}
  ${field("fast", t("最小 F値", "Minimum f-number"), 2, 1, 15)}
  ${field("sw", t("センサー長辺 mm", "Sensor long mm"), 23.5, 1, 100)}
  ${field("sh", t("センサー短辺 mm", "Sensor short mm"), 15.7, 1, 100)}</div></details>
  <details id="ia-own"><summary>${t("登録機材の有効口径を入力・確認", "Check aperture of saved setups")}</summary>
  <p>${t("口径・センサー寸法が未入力の機材は除外します．画素数は機材登録画面で設定します．", "Incomplete rigs are omitted. Set sensor dimensions in Equipment.")}</p><div class="grid">${diameters}</div></details>
  <details id="ia-presets"><summary>${t("機種の絞り込み・任意の光学系とカメラ", "Filter models or enter custom specifications")}</summary><div class="grid">
  ${choice("scope", t("鏡筒", "Scope"), options(scopes), "*")}${choice("camera", t("カメラ", "Camera"), options(cameras), "*")}
  ${field("factor", t("レデューサー／バロー倍率", "Reducer / Barlow ×"), 1, 0.1, 10)}
  </div><div class="grid">${field("dia", "Custom D mm", 200, 1, 5000)}${field("focal", "Custom f mm", 1000, 5, 50000)}
  ${field("pixel", "Custom µm", 3.76, 0.1, 50)}${field("width", "Custom W px", 4000, 1, 100000)}${field("height", "Custom H px", 3000, 1, 100000)}</div>
  <p>${t("倍率は探索用の全鏡筒に適用します．寸法上の比較です．接続，補正範囲，周辺減光，合焦，可搬重量は別途確認してください．", "Multiplier applies to all explorer optics. Check adapters, image circle, vignetting, focus and mount capacity separately.")}</p></details>
  <details><summary>${t("フィルター・露光計算・ハローの仮定", "Passband, exposure and halo assumptions")}</summary>
  <div class="grid">${choice(
    "line",
    t("撮影輝線", "Emission line"),
    [
      ["486.1", "Hβ"],
      ["656.3", "Hα"],
      ["500.7", "[O III]"],
      ["658.3", "[N II]"],
    ],
    "486.1",
  )}
  ${field("snr", "S/N", 5, 1, 1000)}${field("sub", t("1枚の秒数", "Sub s"), 60, 0.001, 7200)}
  ${field("sky", t("帯域内の空", "Band sky") + " ph/cm²/s/arcsec²", 0.001, 0, 1000)}
  ${field("eff", t("総合効率 %", "Net efficiency %"), 35, 0.1, 100)}
  ${field("rn", t("読出し e⁻ rms", "Read noise e⁻ rms"), 1.5, 0, 100)}
  ${field("dark", t("暗電流 e⁻/px/s", "Dark e⁻/px/s"), 0.01, 0, 100)}
  ${field("halo", t("ハロー径の倍率", "Halo diameter ×"), 2, 1, 20)}</div>
  <div id="ia-lines" class="grid"></div>
  <p>${t("輝線比はこの天体の観測値のみ入力．空はフィルター帯域内の光子数です．効率は遮蔽・透過率・量子効率・ベイヤー配列を含みます．初期値は全機材共通の例です．", "Enter observed ratios for this object only. Efficiency includes obstruction, transmission, QE and Bayer sampling. Defaults are illustrative and shared by all rigs.")}</p></details>
  <div id="ia-filters" class="grid">
  ${field("budget", t("撮影枠 h", "Budget h"), 3, 0.01, 1000)}
  ${check("tonight", t("観測可能な天体のみ", "Visible that night"))}
  ${check("within", t("撮影枠と観測可能時間内に完了", "Fits budget and night"))}
  ${check("fits", t("単写画角内のみ", "Fits one frame"))}
  </div></div>
  <div id="ia-reverse"><label>${t("機材", "Equipment")}<select id="ia-rig"></select></label><label>${t("天体名・番号", "Search")}<input id="ia-search" aria-label="Search PN" placeholder="PN G / HASH ID / name"></label></div>
  <div id="ia-result"></div>
  <details><summary>${t("計算方法と制限", "Methods and limitations")}</summary><p>${t(
    "長径を画面長辺に合わせ，短径不明時は円と仮定．Wide Field は径の2倍，Halo は指定倍率の領域を評価します．理想機材は口径上限とセンサー寸法の範囲で F値上限15，画素1–9 µm を探索した一案です．",
    "Major axis aligned with long side. Missing minor axis assumes a circle. Wide Field doubles the diameter. Halo uses your multiplier. Ideal is a candidate within the selected constraints, f/15 maximum and 1–9 µm pixels.",
  )}</p>
  <p>${t("適合度は構図・解像度・感度・サンプリングの加重評価で，検出確率ではありません．逆検索では観測時間も加味します．", "Fit weights framing, resolution, sensitivity and sampling. It is not a detection probability. Reverse search also weights observing time.")} <span id="ia-weights"></span></p>
  <p>FWHM ≈ √(seeing² + guiding² + (0.212 λ[nm]/D[mm])²) · S/N = S√t / √(S + B + n(d + RN²/sub))</p>
  <p>${t("S，B は出力画素の天体と空の電子数/秒，n は合算画素数．平均 Hβ は既存の logF − log₁₀(πθ²)（θ は半径，単位は秒角）．露光は均一面の目安で，消光，恒星飽和，較正誤差，撮影間隔を含みません．ハロー，測光不足，出力画素未満の天体は算出対象外です．", "S and B are object and sky electrons/s per output pixel, n is native pixels combined. Mean Hβ uses logF − log₁₀(πθ²), radius in arcsec. Uniform surface only. Excludes extinction, saturation, calibration errors and overheads. No time for halos, missing photometry or subpixel targets.")}</p></details></main>`;
    el("config").onclick = () => {
      const a = el("settings");
      a.hidden = !a.hidden;
      el("config").setAttribute("aria-expanded", String(!a.hidden));
      el("config").textContent = a.hidden
        ? t("条件を変更", "Settings")
        : t("条件を閉じる", "Hide settings");
    };
    el("search").value = targetSearch;
    el("search").oninput = () => {
      page = targetPage = 0;
      targetSearch = el("search").value;
      render();
    };
    root.oninput = (evt) => {
      if (evt.target.type === "number" && evt.target.validity.valid) render();
    };
    root.onchange = (evt) => {
      if (
        evt.target === el("search") ||
        (evt.target.type === "number" && evt.target.validity.valid)
      )
        return;
      page = 0;
      render();
    };
    root.onclick = click;
    root.onkeydown = (e) => e.stopPropagation();
    root.show();
    root.scrollTop = 0;
    switchTab(start);
  }
  function switchTab(i) {
    rememberTargets();
    if (!el("settings").hidden) el("config").click();
    full = false;
    tab = i;
    if (i !== 3) compareTab = i;
    root.scrollTop = 0;
    el("filters").hidden = i !== 3;
    el("compare-tabs").hidden = i === 3;
    page = i === 3 ? targetPage : 0;
    root.querySelectorAll("[data-section], [data-tab]").forEach((b) => {
      const selected = b.dataset.section
        ? b.dataset.section === (i === 3 ? "targets" : "compare")
        : i === +b.dataset.tab;
      b.classList.toggle("active", selected);
      b.setAttribute("aria-pressed", String(selected));
    });
    for (const [j, k] of ["design", "own", "presets", "reverse"].entries()) {
      el(k).hidden = j !== i && !(i === 3 && j > 0);
      if (j < 3) el(k).open = j === i;
    }
    render();
  }
  function click(evt) {
    const b = evt.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.section) switchTab(d.section === "targets" ? 3 : compareTab);
    if (d.tab != null) {
      switchTab(+d.tab);
      root.scrollTop = 0;
    }
    if (d.full != null) {
      full = !full;
      page = 0;
      render();
    }
    if (d.page != null) {
      page += +d.page;
      render();
    }
    if (d.rig) {
      el("rig").value = d.rig;
      targetPage = 0;
      switchTab(3);
    }
    if (d.pick != null) {
      target = items[+d.pick].p;
      api.select(target);
      switchTab(0);
      root.scrollTop = 0;
    }
    if (d.show != null && target) {
      leave();
      api.select(target);
      document.getElementById("modeSky").click();
    }
  }
  function render() {
    const out = el("result");
    if ([...root.querySelectorAll("input")].some((n) => !n.validity.valid)) {
      out.textContent = t(
        "入力範囲を確認してください．",
        "Check the numeric inputs.",
      );
      return;
    }
    const raw = state();
    saved = { ...saved, ...raw, ratios: saved.ratios || {} };
    api
      .gear()
      .forEach(
        (g, i) =>
          (saved["aperture:" + g.name + "|" + g.focal] = raw["D" + i] ?? ""),
      );
    const lines = el("lines");
    const bands = [
      ["656.3", "Hα"],
      ["500.7", "[O III]"],
      ["658.3", "[N II]"],
    ];
    if (target && lines.dataset.id === target.id) {
      saved.ratios[target.id] = Object.fromEntries(
        bands.map(([v]) => [v, raw["ratio" + v]]),
      );
    } else if (target) {
      lines.dataset.id = target.id;
      lines.innerHTML = bands
        .map(([v, n]) => {
          const k = "ratio" + v;
          saved[k] = saved.ratios[target.id]?.[v] ?? "";
          return field(
            k,
            esc(api.name(target)) + " · " + n + "/Hβ",
            saved[k],
            0.00001,
            10000,
            true,
          );
        })
        .join("");
    }
    lines.hidden = !target || tab === 3;
    const c = conditions(saved);
    if (tab === 0 && c.sw < c.sh) {
      out.textContent = t(
        "センサー長辺と短辺を確認してください．",
        "Long side must exceed short side.",
      );
      return;
    }
    const A = (Math.PI * 100 * c.eff) / 100;
    c.ref =
      A /
      Math.sqrt(
        Math.max(1e-12, c.sky * A * c.scale ** 2 + c.dark + c.rn ** 2 / c.sub),
      );
    setups = builds(c);
    const rig = el("rig"),
      old = rig.value || saved.rig;
    rig.replaceChildren(
      ...setups.map((e) => new Option((e.own ? "★ " : "") + e.name, e.id)),
    );
    if (setups.some((e) => e.id === old)) rig.value = old;
    saved.rig = rig.value;
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {}
    el("weights").textContent = c.weights
      .map((n) => Math.round(n * 100) + "%")
      .join(" / ");
    const name = (p) => esc(api.name(p)) + " · PN G" + esc(p.id);

    const nightInfo = `<p>${esc(night?.date || "—")} · ${esc(api.location())} · ≥ ${c.alt}° · ☾ ≥ ${c.moon}° · ${t("目標", "Goal")} ${fmt(c.scale, 3)}″/px</p>`;
    if (tab !== 3 && !target) {
      out.innerHTML = `<p>${t("天体を選ぶと，その天体に合う機材を比較できます．", "Choose a target to compare equipment.")}</p><button data-tab="3">${t("天体を選択", "Select a PN")}</button>`;
      return;
    }
    let intro = "",
      context = nightInfo;
    const reason = (r) =>
      r.occupancy > 1
        ? t("画角に収まりません", "Exceeds field")
        : t("画面占有率 ", "Frame fill ") + fmt(100 * r.occupancy) + "%";

    const exposure = (r) =>
      r.hours
        ? t("総露光の目安 ", "Estimated exposure ") + time(r.hours)
        : t("露光時間は推定不可", "Exposure unavailable");
    if (tab !== 3) {
      const [a, b] = dim(target),
        m = metric(target, c),
        sb = api.sb(target);
      const ratios = c.ratios[target.id] || {};
      const strongest = [["486.1", "Hβ"], ...bands]
        .filter(([v]) => v === "486.1" || ratios[v] > 0)
        .sort(([u], [v]) => (ratios[v] || 1) * v - (ratios[u] || 1) * u);
      const filter =
        strongest.length > 1
          ? strongest[0][1] +
            t(
              "（入力済み輝線の光子数比較）",
              " by photon count among supplied lines",
            )
          : t("未判定．Hα と [O III] を試写", "Unknown. Test Hα and [O III]");
      intro = `<div class="bar"><strong>${esc(api.name(target))}</strong><button data-show>${t("天球で表示", "Show on sky")}</button></div>`;
      context += `<p>${name(target)} · ${fmt(a)}″ × ${fmt(b)}″ · ${t("撮影可能", "Available")} ${fmt(m.available, 2)} h</p>
   <p>log Hβ / arcsec² ${fmt(sb, 2)} · ${t("フィルター候補", "Filter")} ${filter} · ${t("露光試算", "Estimate")} ${c.line} nm · S/N ${c.snr}</p>`;
      if (!a) {
        out.innerHTML =
          intro +
          t("視直径不明のため評価できません．", "No angular size available.");
        return;
      }
      if (tab === 0) {
        const r = ideal(target, c),
          { D, f, pix } = r.e;
        const card = (k, v) => `<div class="card">${k}<b>${v}</b></div>`;
        out.innerHTML =
          intro +
          `<div class="lead"><strong>${t("推奨する光学系", "Suggested optics")}</strong>
          <b>${t("口径 ", "Aperture ")}${fmt(D)} mm　F${fmt(f / D, 1)}</b>
          ${t("焦点距離 ", "Focal length ")}${fmt(f, 0)} mm · ${t("画素 ", "Pixel ")}${fmt(pix, 2)} µm
          <p class="${r.occupancy > 1 ? "warn" : ""}">${reason(r)} · ${exposure(r)}</p></div>
          <button data-tab="2">${t("この天体に合う機材を探す", "Find equipment for this PN")} →</button>
          <details><summary>${t("計算結果の詳細", "Calculation details")}</summary>${context}
          <div class="grid">${[
            card(t("口径", "Aperture"), fmt(D) + " mm"),
            card(t("焦点距離", "Focal length"), fmt(f) + " mm"),
            card("F", fmt(f / D, 2)),
            card(t("画素", "Pixel"), fmt(pix, 2) + " µm"),
            card(t("撮像面", "Sensor"), c.sw + " × " + c.sh + " mm"),
            card(t("画素スケール", "Sampling"), fmt(r.s, 3) + "″/px"),
            card(
              t("画角", "Field"),
              fmt(r.x / 60) + "′ × " + fmt(r.y / 60) + "′",
            ),
            card("FWHM", fmt(r.psf, 2) + "″"),
            card(t("総露光の目安", "Estimated time"), time(r.hours)),
          ].join("")}</div>
    <p class="${r.occupancy > 1 ? "warn" : ""}">${t("必要画角", "Desired field")} ${fmt((a * c.region) / 60 / c.fill, 2)}′ × ${fmt((b * c.region) / 60 / c.fill, 2)}′ · ${fmt(r.occupancy * 100)}% · ${r.occupancy > 1 ? t("モザイクまたはセンサー拡大が必要", "Mosaic or larger sensor needed") : r.occupancy > c.fill * 1.001 ? t("目標余白不足", "Reduced margin") : t("画角内", "Fits")} · ${t("推奨出力倍率", "Output scale")} ${fmt(100 / r.bin)}%</p>
    </details>`;
        return;
      }
      items = setups
        .filter((e) => !!e.own === (tab === 1))
        .map((e) => evaluate(target, e, c));
    } else {
      const e = setups.find((e) => e.id === rig.value),
        q = el("search").value.toLowerCase().replace(/\s/g, "");
      items = [];
      for (const p of objects) {
        if (
          q &&
          ![
            api.name(p),
            "PNG" + p.id,
            p.hashId,
            p.name,
            ...(p.aliases || []),
          ].some((x) => String(x).toLowerCase().replace(/\s/g, "").includes(q))
        )
          continue;
        const r = evaluate(p, e, c),
          m = metric(p, c);
        if (c.fits && (!dim(p)[0] || r.occupancy > 1)) continue;
        if (c.tonight && m.available <= 0) continue;
        if (c.within && (!r.hours || r.hours > Math.min(c.budget, m.available)))
          continue;
        r.m = m;
        r.score *= 0.65 + 0.35 * Math.min(1, m.weightedHours / c.budget);
        items.push(r);
      }
      context += `<p>${t("★ 登録機材．視直径不明は評価なし．時間内フィルターは露光推定不能の天体を除外します．", "★ Saved rig. Unknown sizes are unranked. Time filter excludes unknown exposures.")} · ${esc(e.name)} · ${fmt(e.D)} / ${fmt(e.f)} mm</p>`;
    }
    items.sort((a, b) => b.score - a.score);
    const per = full ? 30 : 6,
      last = Math.max(0, Math.ceil(items.length / per) - 1);
    page = Math.min(page, last);
    const rows = items
      .slice(page * per, (page + 1) * per)
      .map((r, j) => {
        const { p, e, s, x, y, bin, occupancy, hours, score, psf } = r;
        const [a, b] = dim(p);
        return `<tr><td>${
          tab === 3
            ? `<button data-pick="${page * per + j}">${name(p)}</button><br>${fmt(a)}″ × ${fmt(b)}″ · ${esc(p.hashStatus)}`
            : `<button data-rig="${e.id}">${esc(e.name)}</button><br>Ø${fmt(e.D)} · ${fmt(e.f)} mm · F${fmt(e.f / e.D, 2)}`
        }</td>
   <td>${a ? fmt(score) : "—"}</td>
   ${tab === 3 ? `<td>${fmt(r.m.available, 2)} h<br>${r.m.peak > -90 ? fmt(r.m.peak) + "°" : "—"}</td>` : ""}
   <td class="${occupancy > c.fill * 1.001 ? "warn" : ""}">${a ? fmt(100 * occupancy) + "%" : "—"}${occupancy > 1 ? " · " + t("はみ出し", "Crop") : ""}<br>${fmt(x / 60)}′ × ${fmt(y / 60)}′</td>
   <td>${fmt(s, 3)}″ → ${fmt(s * bin, 3)}″<br>${fmt(100 / bin)}% ${s > c.scale * 1.1 ? " · " + t("粗い", "Coarse") : ""}</td>
   <td>${fmt(psf, 2)}″</td><td>${time(hours)}</td><td>${s <= c.scale * 1.001 && c.sky + c.rn + c.dark > 0 ? fmt(r.relative, 3) + "×" : "—"}</td></tr>`;
      })
      .join("");
    const top = items[0];
    if (tab === 3 && !full)
      intro += `<p>${esc(night?.date || "")} · ${t("高度", "Altitude")} ≥ ${c.alt}° · ${t("月との離角", "Moon separation")} ≥ ${c.moon}°</p>`;
    if (top && tab !== 3 && !page && !full)
      intro += `<div class="lead"><strong>${top.occupancy > 1 ? t("画角不足", "Insufficient field") : t("おすすめ", "Best fit")}</strong><b>${esc(top.e.name)}</b>${reason(top)} · ${exposure(top)}</div>`;
    const list = items
      .slice(page * per, (page + 1) * per)
      .map((r, j) => {
        const reverse = tab === 3;
        return `<div class="row"><button ${reverse ? 'data-pick="' + (page * per + j) + '"' : 'data-rig="' + r.e.id + '"'}>${esc(reverse ? api.name(r.p) : r.e.name)}</button>
      <span>${reverse ? fmt(r.m.available, 1) + " h" : r.occupancy > 1 ? t("画角不足", "Crop") : fmt(100 * r.occupancy) + "%"}</span><strong>${dim(r.p)[0] ? fmt(r.score, 0) : "—"}</strong></div>`;
      })
      .join("");
    const pager = last
      ? `<div class="bar"><button data-page="-1" ${page ? "" : "disabled"}>←</button>${page + 1} / ${last + 1}<button data-page="1" ${page < last ? "" : "disabled"}>→</button></div>`
      : "";
    out.innerHTML =
      intro +
      `<div class="bar"><span>${tab === 3 ? t("撮影可能時間・適合度", "Hours · Fit") : t("占有率・適合度", "Fill · Fit")}　${items.length}${t("件", " results")}</span><button data-full>${full ? t("簡易表示", "Compact") : t("詳細比較", "Compare details")}</button></div>`;
    if (!items.length) {
      out.innerHTML +=
        "<p>" +
        t(
          "該当なし．条件を変更してください．",
          "No results. Adjust settings.",
        ) +
        "</p>";
      return;
    }
    if (!full) {
      out.innerHTML += list + pager;
      return;
    }
    out.innerHTML +=
      context +
      `
  <p>${t("露光は出力画素あたりの例．— は推定不可．相対時間は目標画素スケールでの微弱信号について，口径200 mm・縮小なしを1倍とした値です．粗い行は対象外です．", "Exposure per output pixel. — unavailable. Relative time for faint emission vs a 200 mm aperture at target sampling without resizing. Excludes coarse rows.")}</p>
  <div class="scroll"><table><thead><tr><th>${tab === 3 ? "PN" : t("機材", "Setup")}</th><th>${t("適合度", "Fit")}</th>${tab === 3 ? "<th>" + t("時間 / 高度", "Time / peak") + "</th>" : ""}<th>${t("占有率 / 画角", "Fill / FoV")}</th><th>″/px · ${t("出力倍率", "Resize")}</th><th>FWHM</th><th>${t("総露光", "Time")}</th><th>${t("相対時間", "Relative time")}</th></tr></thead><tbody>${rows}</tbody></table></div>${pager}`;
  }
  launch.onclick = () => open(api.current() ? 0 : 3);
  root.addEventListener("keydown", (e) => {
    if (exploring && e.key === "Escape") {
      e.preventDefault();
      leave();
    }
  });
  new MutationObserver(() => {
    if (exploring && root.open && api.current() !== target && api.current()) {
      target = api.current();
      if (tab !== 3) page = 0;
      render();
    }
  }).observe(document.getElementById("photoTitle"), { childList: true });
}
