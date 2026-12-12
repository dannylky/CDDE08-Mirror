/* CDDE08 mirror — core: tabs, reading modes, global search, hero countdown,
 * overview, packing (server API).
 * All localStorage keys are prefixed cdde08-mirror- so they never clash
 * with the Muse space's keys. Only the packing checklist uses the server.
 */
"use strict";

const LS = "cdde08-mirror-";
const DEPARTURE = new Date("2026-12-25T00:00:00+08:00");
const RETURN = new Date("2027-01-01T00:00:00+08:00");

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function todayHKT() {
  const now = new Date();
  const hkt = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  return new Date(hkt.getFullYear(), hkt.getMonth(), hkt.getDate());
}
function daysToDeparture() {
  return Math.round((DEPARTURE - todayHKT()) / 86400000);
}
function loadLS(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(LS + key));
    return v === null || v === undefined ? fallback : v;
  } catch (e) { return fallback; }
}
function saveLS(key, value) {
  try { localStorage.setItem(LS + key, JSON.stringify(value)); } catch (e) { /* storage full/blocked */ }
}
function checkRow(id, label, checked, onToggle) {
  const lab = el(`<label class="check${checked ? " done" : ""}"><input type="checkbox" ${checked ? "checked" : ""}><span class="txt">${esc(label)}</span></label>`);
  lab.querySelector("input").addEventListener("change", (ev) => {
    lab.classList.toggle("done", ev.target.checked);
    onToggle(ev.target.checked);
  });
  return lab;
}

/* ---------------- reading modes ---------------- */
(function initReadingMode() {
  const mode = loadLS("reading-mode", "standard");
  document.documentElement.dataset.reading = mode;
  document.querySelectorAll(".read-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
    b.addEventListener("click", () => {
      document.documentElement.dataset.reading = b.dataset.mode;
      saveLS("reading-mode", b.dataset.mode);
      document.querySelectorAll(".read-pill").forEach((x) => x.classList.toggle("active", x === b));
    });
  });
})();

/* ---------------- tabs ---------------- */
document.querySelectorAll("#tab-bar button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#tab-bar button").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll("section.tab").forEach((s) => s.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    history.replaceState(null, "", "#" + btn.dataset.tab);
  });
});
function openTab(name) {
  const btn = document.querySelector(`#tab-bar button[data-tab="${name}"]`);
  if (btn) btn.click();
}
(function initTabFromHash() {
  const h = (location.hash || "").replace("#", "");
  if (document.getElementById("tab-" + h)) openTab(h);
})();

/* ---------------- global search ---------------- */
(function initGlobalSearch() {
  const input = document.getElementById("global-q");
  const box = document.getElementById("global-results");
  const clearBtn = document.getElementById("global-clear");
  if (!input || !box) return;
  const data = window.CDDE08_DATA || {};
  const index = [];
  (data.itinerary || []).forEach((d) => index.push({
    tab: "itinerary", tabLabel: "🗓️ 逐日行程", target: "day-" + d.n,
    label: `Day ${d.n}・${d.city || ""}`,
    text: [d.summary, (d.places || []).join(" "), d.hotel, d.transport, d.food,
      d.meals?.breakfast, d.meals?.lunch, d.meals?.dinner].join(" "),
  }));
  (data.destinationIndex || []).forEach((d) => index.push({
    tab: "destinations", tabLabel: "🏔️ 目的地介紹", target: "sec-destination-day-index",
    label: d.place, text: d.place + " Day " + (d.days || []).join(" "),
  }));
  (data.vocabulary || []).forEach((v) => index.push({
    tab: "destinations", tabLabel: "🏔️ 目的地介紹", target: "",
    label: "雪國詞彙：" + v.term, text: v.term + " " + v.text,
  }));
  (data.terms || []).forEach((t) => index.push({
    tab: "costs", tabLabel: "💰 費用・條款", target: "",
    label: "條款：" + t.title, text: t.title + " " + t.text,
  }));
  (data.foodHighlights || []).forEach((f) => index.push({
    tab: "food", tabLabel: "🍽️ 美食・酒店", target: "",
    label: "美食：" + f, text: f,
  }));
  (data.sights || []).forEach((s) => index.push({
    tab: "tips", tabLabel: "🔔 溫馨提示", target: "",
    label: "景點：" + s, text: s,
  }));
  function run() {
    const q = (input.value || "").trim();
    if (!q) { box.innerHTML = `<p class="muted">輸入關鍵字，即時搜尋全部內容。</p>`; return; }
    const hits = index.filter((e) => (e.label + " " + e.text).includes(q)).slice(0, 12);
    if (!hits.length) { box.innerHTML = `<p class="muted">搵唔到「${esc(q)}」相關內容。</p>`; return; }
    box.innerHTML = "";
    hits.forEach((h) => {
      const snippet = h.text.length > 90 ? h.text.slice(0, 90) + "…" : h.text;
      const b = el(`<button class="g-hit"><span class="g-tab">${esc(h.tabLabel)}</span><br><b>${esc(h.label)}</b><br><span class="muted">${esc(snippet)}</span></button>`);
      b.addEventListener("click", () => {
        openTab(h.tab);
        if (h.target) setTimeout(() => {
          const t = document.getElementById(h.target);
          if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
      });
      box.appendChild(b);
    });
  }
  input.addEventListener("input", run);
  clearBtn.addEventListener("click", () => { input.value = ""; run(); input.focus(); });
})();

/* ---------------- countdown (hero, live ticking) ---------------- */
function pad2(n) { return String(n).padStart(2, "0"); }
function tickCountdown() {
  const d = daysToDeparture();
  const diff = Math.max(0, DEPARTURE - new Date());
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const min = Math.floor((diff % 3600000) / 60000);
  const sec = Math.floor((diff % 60000) / 1000);
  const hdr = document.getElementById("hdr-countdown");
  if (hdr) hdr.textContent = diff <= 0
    ? (d === 0 ? "今日出發！" : "旅程進行中／已完成")
    : `距離出發 ${days} 日 ${pad2(hrs)}:${pad2(min)}:${pad2(sec)}`;
  const set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
  set("cd-d", days); set("cd-h", pad2(hrs)); set("cd-m", pad2(min)); set("cd-s", pad2(sec));
}

/* ---------------- overview ---------------- */
function renderOverview() {
  const d = daysToDeparture();
  const sec = document.getElementById("tab-overview");
  const data = window.CDDE08_DATA;
  const hero = window.CDDE08_HERO || {};
  sec.innerHTML = "";

  // Hero: Xuexiang night photo, snowfall, badges, live countdown, route strip
  const heroEl = el(`<div class="hero" style="background-image:url('${esc(hero.url || "")}')">
    <div class="snow" aria-hidden="true"></div>
    <div class="hero-inner">
      <div class="hero-badges">
        <span class="badge-gold">❄️ 雪鄉・冰雪之旅</span>
        <span class="badge-glass">2026年12月25日出發</span>
        <span class="badge-glass">8 日行程</span>
        <span class="badge-glass">6 個城市／地區</span>
      </div>
      <h1>東北三省雪鄉冰雪之旅 CDDE08</h1>
      <p class="hero-sub">美麗華旅遊 · 雪鄉 · 牡丹江 · 亞布力 · 哈爾濱 · 吉林 · 瀋陽 · 直航純玩 8 天團</p>
      <div class="cd-cells" role="timer" aria-label="出發倒數">
        <div class="cd-cell"><div class="n" id="cd-d">–</div><div class="l">日</div></div>
        <div class="cd-cell"><div class="n" id="cd-h">–</div><div class="l">時</div></div>
        <div class="cd-cell"><div class="n" id="cd-m">–</div><div class="l">分</div></div>
        <div class="cd-cell"><div class="n" id="cd-s">–</div><div class="l">秒</div></div>
      </div>
      <div class="route-strip" aria-label="路線">
        ${["香港", "瀋陽", "吉林", "牡丹江・雪鄉", "亞布力", "哈爾濱", "瀋陽", "香港"].map((c, i, a) =>
          `<span class="r-chip">${esc(c)}</span>${i < a.length - 1 ? '<span class="r-arrow">→</span>' : ""}`).join("")}
      </div>
      <p class="muted" style="color:#cfe2ef;margin-top:10px">相片：中國雪鄉雪蘑菇木屋夜景（Wikimedia Commons 實景相片）。路線以路線 A（瀋陽先行）為主，路線 B（哈爾濱先行）為備選；最終次序以旅行社出發前通知為準。</p>
    </div>
  </div>`);
  const snow = heroEl.querySelector(".snow");
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("span");
    const size = 3 + Math.random() * 5;
    s.style.left = (Math.random() * 100).toFixed(1) + "%";
    s.style.width = s.style.height = size.toFixed(0) + "px";
    s.style.opacity = (0.45 + Math.random() * 0.5).toFixed(2);
    s.style.animationDuration = (5 + Math.random() * 6).toFixed(1) + "s";
    s.style.animationDelay = (-Math.random() * 10).toFixed(1) + "s";
    snow.appendChild(s);
  }
  sec.appendChild(heroEl);

  const info = el(`<div class="card"><h2 style="margin-top:0">📋 旅程概覽</h2>
    <p>出發 <b>2026年12月25日（星期五）</b>，回程 <b>2027年1月1日（星期五）</b>。</p>
    <p class="muted">集合時間／地點：單張未列。請以 12月21日 SMS 及領隊 12月24日 14:00 後聯絡為準。</p></div>`);
  sec.appendChild(info);

  // Daily prep tasks T-24..T-1
  const prep = loadLS("daily-prep", {});
  const prepCard = el(`<div class="card" id="sec-daily-prep-tasks"><h3>✅ 出發前每日一項準備任務</h3>
    <p class="muted">由 T-24 到 T-1，每日一項。勾選狀態只存喺呢部機（localStorage）。</p>
    <div class="progress"><div id="prep-bar" style="width:0%"></div></div>
    <p id="prep-progress" class="muted"></p><div id="prep-list"></div>
    <p class="muted">一般準備建議，非美麗華行程資料。</p></div>`);
  sec.appendChild(prepCard);
  const prepList = prepCard.querySelector("#prep-list");
  const tasks = data.dailyPrepTasks || [];
  function refreshPrep() {
    const done = tasks.filter((t) => prep[t.t] === true).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    prepCard.querySelector("#prep-bar").style.width = pct + "%";
    prepCard.querySelector("#prep-progress").textContent = `已完成 ${done} / ${tasks.length} 項（${pct}%）`;
  }
  tasks.forEach((t) => {
    const row = checkRow("prep-" + t.t, `T-${t.t}：${t.task}`, prep[t.t] === true, (v) => {
      prep[t.t] = v; saveLS("daily-prep", prep); refreshPrep();
    });
    if (d === t.t) row.classList.add("highlight");
    prepList.appendChild(row);
  });
  refreshPrep();

  // Milestones T-30 / T-14 / T-7 / T-3 / T-1
  const miles = loadLS("milestones", {});
  const msCard = el(`<div class="card"><h3>🗓️ T-30 出發準備里程碑時間線</h3>
    <p class="muted">五個階段，每階段可逐項勾選；只存喺呢部機。一般準備提示，非旅行社資料。</p>
    <div id="ms-list"></div></div>`);
  sec.appendChild(msCard);
  const msList = msCard.querySelector("#ms-list");
  (data.milestones || []).forEach((m) => {
    const block = el(`<div><h3 style="margin-bottom:2px">${esc(m.stage)}${d === m.t ? ' <span class="pill" style="background:var(--gold);color:#fff">今日</span>' : ""}</h3></div>`);
    msList.appendChild(block);
    m.items.forEach((it, i) => {
      const k = m.t + "-" + i;
      msList.appendChild(checkRow(k, it, miles[k] === true, (v) => {
        miles[k] = v; saveLS("milestones", miles);
      }));
    });
  });

  // Weekly focus
  const wf = el(`<div class="card" id="sec-weekly-focus"><h3>🎯 本週準備焦點</h3><div id="wf-body"></div>
    <p><button class="btn secondary" id="wf-prev">上一週</button>
    <button class="btn secondary" id="wf-next">下一週</button></p></div>`);
  sec.appendChild(wf);
  const weeks = data.weeks || [];
  let wi = 0;
  if (d >= 22) wi = 0; else if (d >= 15) wi = 1; else if (d >= 8) wi = 2; else if (d >= 1) wi = 3; else wi = 4;
  wi = Math.max(0, Math.min(weeks.length - 1, wi));
  function showWeek() {
    const w = weeks[wi];
    wf.querySelector("#wf-body").innerHTML = w
      ? `<p><b>${esc(w.label)}</b></p><ul>${w.focus.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`
      : `<p class="muted">未有資料。</p>`;
  }
  wf.querySelector("#wf-prev").addEventListener("click", () => { wi = Math.max(0, wi - 1); showWeek(); });
  wf.querySelector("#wf-next").addEventListener("click", () => { wi = Math.min(weeks.length - 1, wi + 1); showWeek(); });
  showWeek();

  // Countdown fact cards
  const facts = data.countdownFacts || [];
  const fc = el(`<div class="card fact-card" id="sec-countdown-fact-cards"><h3 style="text-align:left">❄️ 倒數每日一卡・雪國小知識</h3>
    <p class="muted" style="text-align:left">按距離出發嘅日數顯示，可前後翻閱。一般背景小知識，非旅行社行程資料。</p>
    <div class="fact" id="fact-text"></div><div class="fact-sub" id="fact-sub"></div>
    <p><button class="btn secondary" id="fact-prev">◀ 上一日</button>
    <button class="btn secondary" id="fact-today">今日</button>
    <button class="btn secondary" id="fact-next">下一日 ▶</button></p></div>`);
  sec.appendChild(fc);
  let fi = 0;
  function factIndexForDays(days) {
    if (!facts.length) return 0;
    return Math.max(0, Math.min(facts.length - 1, facts.length - 1 - Math.max(0, days)));
  }
  function showFact() {
    const f = facts[fi];
    fc.querySelector("#fact-text").textContent = f ? f.title : "—";
    fc.querySelector("#fact-sub").textContent = f ? f.text : "";
  }
  fi = factIndexForDays(d);
  fc.querySelector("#fact-prev").addEventListener("click", () => { fi = Math.max(0, fi - 1); showFact(); });
  fc.querySelector("#fact-next").addEventListener("click", () => { fi = Math.min(facts.length - 1, fi + 1); showFact(); });
  fc.querySelector("#fact-today").addEventListener("click", () => { fi = factIndexForDays(d); showFact(); });
  showFact();

  // Group roles
  const roles = loadLS("roles", []);
  const rc = el(`<div class="card"><h3>👨‍👩‍👧 同行分工小卡</h3>
    <p class="muted">記錄邊個負責邊樣，只存喺呢部機。</p>
    <div id="roles-list"></div>
    <div class="tool-row"><div><label>範疇／事項</label><input type="text" id="role-what" placeholder="例如：證件保管"></div>
    <div><label>負責人</label><input type="text" id="role-who" placeholder="例如：爸爸"></div></div>
    <p><button class="btn" id="role-add">新增分工</button></p></div>`);
  sec.appendChild(rc);
  function renderRoles() {
    const list = rc.querySelector("#roles-list");
    list.innerHTML = "";
    if (!roles.length) list.innerHTML = `<p class="muted">未有分工記錄。</p>`;
    roles.forEach((r, i) => {
      list.appendChild(checkRow("role-" + i, `${r.what} — ${r.who}`, r.done === true, (v) => {
        roles[i].done = v; saveLS("roles", roles);
      }));
      const del = el(`<button class="btn secondary" style="margin:2px 0 8px">刪除</button>`);
      del.addEventListener("click", () => { roles.splice(i, 1); saveLS("roles", roles); renderRoles(); });
      list.appendChild(del);
    });
  }
  rc.querySelector("#role-add").addEventListener("click", () => {
    const what = rc.querySelector("#role-what").value.trim();
    const who = rc.querySelector("#role-who").value.trim();
    if (!what) return;
    roles.push({ what, who: who || "未定", done: false });
    saveLS("roles", roles);
    rc.querySelector("#role-what").value = "";
    rc.querySelector("#role-who").value = "";
    renderRoles();
  });
  renderRoles();
}

/* ---------------- packing (server API) ---------------- */
async function fetchPacking() {
  const res = await fetch("/api/packing");
  if (!res.ok) throw new Error("packing API HTTP " + res.status);
  return res.json();
}
async function setPacking(key, checked) {
  const res = await fetch("/api/packing/" + encodeURIComponent(key), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ checked }),
  });
  if (!res.ok) throw new Error("packing API HTTP " + res.status);
  return res.json();
}
async function renderPacking() {
  const sec = document.getElementById("tab-packing");
  sec.innerHTML = `<div class="card"><h2 style="margin-top:0">🧳 執喼清單</h2>
    <p>29 項執喼清單，勾選狀態經伺服器同步（Postgres），唔係只存喺呢部機。</p>
    <div id="pack-status"><p class="muted">載入中…</p></div></div>`;
  const status = sec.querySelector("#pack-status");
  try {
    const state = await fetchPacking();
    renderPackingState(sec, status, state);
  } catch (e) {
    status.innerHTML = `<p class="error">未能載入執喼清單（${esc(e.message)}）。請稍後再試。</p>`;
  }
}
function renderPackingState(sec, status, state) {
  const pct = state.totalCount ? Math.round((state.checkedCount / state.totalCount) * 100) : 0;
  status.innerHTML = `<p><span class="big-num">${state.checkedCount} / ${state.totalCount}</span> <span class="muted">已執好（${pct}%）</span></p>
    <div class="progress"><div style="width:${pct}%"></div></div><div id="pack-groups"></div>`;
  const groups = status.querySelector("#pack-groups");
  const cats = [];
  state.items.forEach((it) => { if (!cats.includes(it.category)) cats.push(it.category); });
  cats.forEach((cat) => {
    const block = el(`<div><h3>${esc(cat)}</h3></div>`);
    groups.appendChild(block);
    state.items.filter((i) => i.category === cat).forEach((it) => {
      const row = checkRow("pack-" + it.key, it.label, it.checked, async (v) => {
        try {
          const next = await setPacking(it.key, v);
          renderPackingState(sec, status, next);
        } catch (e) {
          alert("儲存失敗，請再試一次（" + e.message + "）");
          renderPacking();
        }
      });
      groups.appendChild(row);
    });
  });
}

renderOverview();
tickCountdown();
setInterval(tickCountdown, 1000);
renderPacking();
