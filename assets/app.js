/* =============================================================================
   THE DEFENSE METER — APP
============================================================================= */
(function () {
  "use strict";

  /* ---------- formatting helpers ---------- */
  const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const int0 = new Intl.NumberFormat("en-US");

  function compactUSD(n) {
    if (n < 1)     return "$" + n.toFixed(2);
    if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
    if (n >= 1e9)  return "$" + (n / 1e9).toFixed(n / 1e9 >= 100 ? 1 : 2) + "B";
    if (n >= 1e6)  return "$" + (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3)  return "$" + (n / 1e3).toFixed(1) + "K";
    return usd0.format(n);
  }
  // "1 every 71 sec"  /  "59,102 every second"
  function cadenceLabel(secs) {
    if (secs >= 1) return "1 every " + niceTime(secs);
    return int0.format(Math.round(1 / secs)) + " every second";
  }
  function niceTime(s) {
    if (s < 90)      return Math.round(s) + " sec";
    if (s < 5400)    return (s / 60).toFixed(s / 60 < 10 ? 1 : 0) + " min";
    if (s < 172800)  return (s / 3600).toFixed(1) + " hr";
    return (s / 86400).toFixed(1) + " days";
  }
  function dwellLabel(s) {
    if (s < 60)    return Math.floor(s) + "s";
    if (s < 3600)  return Math.floor(s / 60) + "m " + Math.floor(s % 60) + "s";
    return Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
  }

  /* ---------- state ---------- */
  const start = performance.now();
  let view = VIEWS.dod;
  let rate = view.annual / SECONDS_PER_YEAR;     // $/sec
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- static one-time renders ---------- */
  function buildLedger() {
    const el = document.getElementById("ledger");
    el.innerHTML = CATEGORIES.map((c, i) => `
      <div class="lrow" data-key="${c.key}">
        <div class="lrow__bar" data-bar="${c.key}"></div>
        <div class="lrow__name">${c.name}<span class="lrow__pct" data-pct="${c.key}"></span></div>
        <div class="lrow__blurb">${c.blurb}</div>
        <div class="lrow__fig">
          <b class="tab-num" data-cat="${c.key}">$0</b>
          <span>since you arrived</span>
        </div>
      </div>`).join("");
  }

  function buildBuys() {
    const el = document.getElementById("buys");
    // most expensive first — the cadence story reads top-down
    const items = ITEMS.slice().sort((a, b) => b.cost - a.cost);
    el.innerHTML = items.map(it => `
      <div class="buy" data-cost="${it.cost}">
        <div class="buy__name">${it.name}</div>
        <div class="buy__cost">${compactUSD(it.cost)} each</div>
        <div class="buy__cad" data-cad>${"\u00a0"}</div>
        <div class="buy__count">
          <b class="tab-num" data-count>0</b>
          <i>since you arrived</i>
        </div>
        <div class="buy__track"><div class="buy__fill" data-fill></div></div>
      </div>`).join("");
  }

  function buildMap() {
    const svg = document.getElementById("tilemap");
    const CELL = 38, GAP = 4, R = 5, PAD = 6;
    const vals = STATES.filter(s => s.spend != null).map(s => s.spend);
    const max = Math.max(...vals), min = Math.min(...vals);

    // sequential amber ramp for ranked states; muted slate for the rest
    function color(s) {
      if (s.spend == null) return "#222932";
      const t = (s.spend - min) / (max - min);          // 0..1
      const l = 26 + t * 30;                            // lightness 26%→56%
      const sat = 55 + t * 25;
      return `hsl(40 ${sat}% ${l}%)`;
    }

    let html = "";
    STATES.forEach(s => {
      const x = PAD + s.col * (CELL + GAP);
      const y = PAD + s.row * (CELL + GAP);
      const hot = s.spend != null;
      html += `<g class="tile ${hot ? "hot" : ""}" data-abbr="${s.abbr}" data-name="${s.name}" data-spend="${s.spend ?? ""}">
        <rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="${R}"
              fill="${color(s)}" stroke="rgba(0,0,0,.35)" stroke-width="1"></rect>
        <text class="tile-abbr ${hot ? "on" : "dim"}" x="${x + CELL / 2}" y="${y + CELL / 2}">${s.abbr}</text>
      </g>`;
    });
    svg.innerHTML = html;

    // legend swatches
    const sw = document.getElementById("legendSwatches");
    sw.innerHTML = [0, .25, .5, .75, 1].map(t =>
      `<i style="background:hsl(40 ${55 + t * 25}% ${26 + t * 30}%)"></i>`).join("");

    // tooltip
    const tip = document.getElementById("tip"), wrap = svg.parentElement;
    svg.querySelectorAll(".tile").forEach(g => {
      g.addEventListener("mousemove", e => {
        const r = wrap.getBoundingClientRect();
        const spend = g.dataset.spend;
        tip.innerHTML = `${g.dataset.name}` +
          (spend ? ` — <b>$${spend}B</b>` : ` — <span style="color:var(--ink-faint)">outside top 10</span>`);
        tip.style.left = (e.clientX - r.left) + "px";
        tip.style.top = (e.clientY - r.top) + "px";
        tip.classList.add("show");
      });
      g.addEventListener("mouseleave", () => tip.classList.remove("show"));
    });
  }

  function buildContractors() {
    const el = document.getElementById("contractors");
    el.innerHTML = CONTRACTORS.map(c => `
      <div class="crow">
        <div class="crow__l">
          <b>${c.name}</b>
          <span class="${c.beltway ? "pin" : ""}">${c.beltway ? "\u25C9 " : ""}${c.hq}</span>
        </div>
        <div class="crow__v">${compactUSD(c.obligations)}</div>
      </div>`).join("");
  }

  function buildGlobal() {
    document.getElementById("gstats").innerHTML = [
      ["\u2248" + GLOBAL.bases, "overseas bases"],
      ["\u2248" + GLOBAL.countries, "countries & territories"],
      ["\u2248" + Math.round(GLOBAL.troopsAbroad / 1000) + "K", "troops stationed abroad"]
    ].map(s => `<div class="gstat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join("");

    const tmax = Math.max(...TROOPS_ABROAD.map(t => t.troops));
    document.getElementById("troops").innerHTML = TROOPS_ABROAD.map(t => `
      <div class="gbar">
        <div class="gbar__top">
          <span class="gbar__name">${t.country}</span>
          <span class="gbar__val">${int0.format(t.troops)}</span>
        </div>
        <div class="gbar__track"><div class="gbar__fill troop" style="width:${(t.troops / tmax * 100).toFixed(1)}%"></div></div>
      </div>`).join("");

    const amax = Math.max(...SECURITY_AID.map(a => a.amount));
    const atot = SECURITY_AID.reduce((s, a) => s + a.amount, 0);
    document.getElementById("aid").innerHTML = SECURITY_AID.map(a => `
      <div class="gbar">
        <div class="gbar__top">
          <span class="gbar__name">${a.country}<small>${a.note}</small></span>
          <span class="gbar__val">${compactUSD(a.amount)}/yr</span>
        </div>
        <div class="gbar__track"><div class="gbar__fill money" style="width:${(a.amount / amax * 100).toFixed(1)}%"></div></div>
      </div>`).join("");
    document.getElementById("aidPerSec").textContent = usd0.format(Math.round(atot / SECONDS_PER_YEAR));
  }

  function buildSources() {
    const el = document.getElementById("sources");
    el.innerHTML = SOURCES.map((s, i) =>
      `<li><span class="num">${String(i + 1).padStart(2, "0")}</span><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`).join("");
  }

  /* ---------- view toggle ---------- */
  function setView(v) {
    view = v;
    rate = view.annual / SECONDS_PER_YEAR;
    document.getElementById("btnDod").setAttribute("aria-pressed", v.id === "dod");
    document.getElementById("btnNational").setAttribute("aria-pressed", v.id === "national");
    document.getElementById("thesisRate").textContent = usd0.format(Math.round(rate));
    document.getElementById("viewNote").textContent = view.note;
    // static rate chips
    document.getElementById("rMin").textContent  = usd0.format(Math.round(rate * 60));
    document.getElementById("rHour").textContent = usd0.format(Math.round(rate * 3600));
    document.getElementById("rDay").textContent  = usd0.format(Math.round(rate * 86400));
    document.getElementById("rYear").textContent = compactUSD(view.annual);
    // ledger static parts (pct + bar width relative to largest category)
    const maxCat = Math.max(...CATEGORIES.map(c => c.annual));
    CATEGORIES.forEach(c => {
      const share = (c.annual / CATEGORIES.reduce((a, b) => a + b.annual, 0) * 100);
      document.querySelector(`[data-pct="${c.key}"]`).textContent = " · " + share.toFixed(0) + "%";
      document.querySelector(`[data-bar="${c.key}"]`).style.width = (c.annual / maxCat * 100) + "%";
    });
    // buys cadence labels (rate-dependent)
    document.querySelectorAll(".buy").forEach(card => {
      const cost = +card.dataset.cost;
      card.querySelector("[data-cad]").textContent = cadenceLabel(cost / rate);
    });
    updateShare();
  }

  /* ---------- per-frame update ---------- */
  const flashed = new WeakSet();
  function tick() {
    const elapsed = (performance.now() - start) / 1000;       // seconds
    const spent = rate * elapsed;

    // hero + dwell + receipt anchor
    document.getElementById("sinceTotal").innerHTML =
      '<span class="cur">$</span>' + int0.format(Math.floor(spent));
    document.getElementById("dwellTime").textContent = dwellLabel(elapsed);
    document.getElementById("receiptSpent").textContent = usd0.format(Math.floor(spent));

    // ledger category counters
    const totalAnnual = CATEGORIES.reduce((a, b) => a + b.annual, 0);
    CATEGORIES.forEach(c => {
      const catRate = (c.annual / totalAnnual) * rate;
      document.querySelector(`[data-cat="${c.key}"]`).textContent =
        usd0.format(Math.floor(catRate * elapsed));
    });

    // buys: counts + progress + flash
    document.querySelectorAll(".buy").forEach(card => {
      const cost = +card.dataset.cost;
      const secs = cost / rate;
      const n = Math.floor(elapsed / secs);
      const countEl = card.querySelector("[data-count]");
      const prev = +countEl.dataset.n || 0;
      countEl.textContent = int0.format(n);
      countEl.dataset.n = n;
      const fill = secs >= 1 ? ((elapsed % secs) / secs) * 100 : 100;
      card.querySelector("[data-fill]").style.width = fill.toFixed(1) + "%";
      if (!reduce && n > prev && secs >= 4) {              // flash on each new "purchase"
        card.classList.add("flash");
        setTimeout(() => card.classList.remove("flash"), 420);
      }
    });

    // receipt: independent "could buy any one of" equivalences (no sum)
    renderReceipt(spent);

    if (reduce) return;                                   // reduced motion: caller uses interval
    requestAnimationFrame(tick);
  }

  function renderReceipt(spent) {
    const rows = ITEMS
      .filter(it => it.receipt)
      .map(it => ({ name: it.name, n: Math.floor(spent / it.cost), cost: it.cost }))
      .filter(r => r.n >= 1)
      .sort((a, b) => b.cost - a.cost);                   // most expensive achievable on top
    document.getElementById("receiptRows").innerHTML = rows.map(r =>
      `<div class="receipt__row"><span class="q">${r.name}</span><span class="p">× ${int0.format(r.n)}</span></div>`
    ).join("") || `<div class="receipt__row"><span class="q">tallying…</span><span class="p"></span></div>`;
  }

  /* ---------- share ---------- */
  function updateShare() {
    const txt = `The U.S. spends about ${usd0.format(Math.round(rate))} every second on defense — roughly ${compactUSD(rate * 86400)} a day. See what that buys:`;
    const url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(txt);
    document.getElementById("shareBtn").href = url;
  }

  /* ---------- boot ---------- */
  buildLedger();
  buildBuys();
  buildMap();
  buildContractors();
  buildGlobal();
  buildSources();
  setView(VIEWS.dod);

  document.getElementById("btnDod").addEventListener("click", () => setView(VIEWS.dod));
  document.getElementById("btnNational").addEventListener("click", () => setView(VIEWS.national));

  if (reduce) {
    tick();
    setInterval(tick, 1000);
  } else {
    requestAnimationFrame(tick);
  }
})();
