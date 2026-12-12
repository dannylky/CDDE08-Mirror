/* CDDE08 mirror — itinerary, destinations, food & hotels, costs & terms. */
"use strict";

function dayCard(day) {
  const card = el(`<div class="card" id="day-${day.n}">
    <div class="day-head"><span class="d">Day ${day.n}</span><span class="city">${esc(day.city || "單張未列")}</span></div>
    <p class="muted">${esc(day.dateLabel || "")}</p>
    <p>${esc(day.summary || "單張未列")}</p>
    ${day.places && day.places.length ? `<p>${day.places.map((p) => `<span class="tag">${esc(p)}</span>`).join("")}</p>` : ""}
    <p class="muted">早餐：${esc(day.meals?.breakfast || "單張未列")}　午餐：${esc(day.meals?.lunch || "單張未列")}　晚餐：${esc(day.meals?.dinner || "單張未列")}</p>
    <p class="muted">住宿：${esc(day.hotel || "單張未列")}</p>
    <p class="muted">交通：${esc(day.transport || "單張未列")}</p>
  </div>`);
  return card;
}

function renderItinerary() {
  const sec = document.getElementById("tab-itinerary");
  const data = window.CDDE08_DATA;
  sec.innerHTML = "";
  // One-page itinerary overview — the only block shown when printing.
  sec.appendChild(el(`<div class="card" id="print-overview"><h2 style="margin-top:0">🗓️ 行程一頁總覽</h2>
    <p class="muted">列印本頁時只會印出呢個總覽。路線 A（瀋陽先行）；集合時間／地點單張未列，以 12月21日 SMS 及領隊 12月24日 14:00 後聯絡為準。服務費全程每位 HK$1,360。</p>
    <table><thead><tr><th>日子</th><th>日期</th><th>城市</th><th>晚餐</th><th>住宿</th></tr></thead>
    <tbody>${(data.itinerary || []).map((d) =>
      `<tr><td>Day ${d.n}</td><td>${esc(d.dateLabel || "")}</td><td>${esc(d.city || "")}</td><td>${esc(d.meals?.dinner || "—")}</td><td>${esc(d.hotel || "—")}</td></tr>`).join("")}</tbody></table>
    <p class="muted">D5–D7 晚餐單張內部有出入（餐食表與逐日文字次序不同），本站跟逐日文字，詳情請向美麗華分行查詢（熱線 8200–2299）。</p></div>`));
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">逐日行程 — 路線 A（瀋陽先行）</h2>
    <p>詳細行程按路線 A 編排。路線 B（哈爾濱先行）只作備選概覽；單張並無說明 12月25日出發團用邊條路線，最終次序以旅行社出發前通知為準。</p>
    <p><span class="tag">路線 A：瀋陽先行（主路線）</span><span class="tag route-b">路線 B：哈爾濱先行（備選）</span></p>
    <p><b>路線 B（哈爾濱先行）備選概覽：</b>哈爾濱 → 瀋陽 → 吉林 → 牡丹江 → 亞布力 → 哈爾濱 →（第 7 日地區單張未列）→ 回程。單張只有路線 B 嘅酒店／餐食對照表，冇逐日詳細行程；第 7 日住宿欄與第 6 日共用哈爾濱 5 星標準酒店組（匯智美爵／索菲特／香坊永泰喜來登／富力萬達嘉華／會展中心希爾頓或同級）。單張並無說明 12月25日出發團用邊條路線。</p>
    <p class="muted"><b>注意：單張內部有出入。</b>第 2 頁餐食表將 D5–D7 晚餐寫成 D5 郭姥爺・東北燒烤、D6 慶赫隆帝王蟹、D7 東北鐵鍋燉；但逐日行程文字寫成 D5 鐵鍋燉、D6 郭姥爺、D7 帝王蟹。本站逐日行程跟逐日文字，詳情請向分行查詢。</p></div>`));

  // Search + filters
  const tools = el(`<div class="card"><h3>行程搜尋</h3>
    <div class="search-row"><input type="text" id="iti-q" placeholder="搜尋景點、城市、餐食、住宿、交通…">
    <button class="btn" id="iti-clear">清除</button></div>
    <div id="iti-filters"></div>
    <p class="muted" id="iti-count"></p></div>`);
  sec.appendChild(tools);
  const places = ["瀋陽", "吉林", "牡丹江", "雪鄉", "亞布力", "哈爾濱"];
  const fWrap = tools.querySelector("#iti-filters");
  let activePlace = "";
  places.forEach((p) => {
    const b = el(`<button class="btn secondary" style="margin:2px">${esc(p)}</button>`);
    b.addEventListener("click", () => {
      activePlace = activePlace === p ? "" : p;
      fWrap.querySelectorAll("button").forEach((x) => x.style.fontWeight = "normal");
      if (activePlace) b.style.fontWeight = "700";
      applyFilter();
    });
    fWrap.appendChild(b);
  });
  const list = el(`<div id="iti-list"></div>`);
  sec.appendChild(list);
  function applyFilter() {
    const q = (tools.querySelector("#iti-q").value || "").trim();
    const days = data.itinerary || [];
    const shown = days.filter((d) => {
      const hay = [d.city, d.summary, d.hotel, d.transport,
        (d.places || []).join(" "), d.meals?.breakfast, d.meals?.lunch, d.meals?.dinner].join(" ");
      if (q && !hay.includes(q)) return false;
      if (activePlace && !hay.includes(activePlace)) return false;
      return true;
    });
    list.innerHTML = "";
    shown.forEach((d) => list.appendChild(dayCard(d)));
    tools.querySelector("#iti-count").textContent = q || activePlace
      ? `搵到 ${shown.length} 日（共 ${days.length} 日）` : `共 ${days.length} 日`;
  }
  tools.querySelector("#iti-q").addEventListener("input", applyFilter);
  tools.querySelector("#iti-clear").addEventListener("click", () => {
    tools.querySelector("#iti-q").value = ""; activePlace = ""; applyFilter();
  });
  applyFilter();

  // Day gear-match cards
  const gear = el(`<div class="card" id="sec-day-gear-match"><h3>每日裝備速配卡</h3>
    <p class="muted">每日一卡，只重組已有行程目的地同氣溫資料，配一般裝備建議。裝備建議屬一般建議，與單張行程事實分開。</p>
    <div class="tool-row"><div><label>揀日子</label><select id="gear-day"></select></div></div>
    <div id="gear-body"></div></div>`);
  sec.appendChild(gear);
  const sel = gear.querySelector("#gear-day");
  (data.itinerary || []).forEach((d) => {
    const o = document.createElement("option");
    o.value = d.n; o.textContent = `Day ${d.n} — ${d.city || ""}`;
    sel.appendChild(o);
  });
  function showGear() {
    const d = (data.itinerary || []).find((x) => String(x.n) === sel.value);
    const g = d ? (data.gearByDay || {})[d.n] : null;
    gear.querySelector("#gear-body").innerHTML = d
      ? `<p><b>Day ${d.n} · ${esc(d.city || "")}</b></p>
         <p>${esc(d.summary || "單張未列")}</p>
         <p>建議裝備（一般建議）：${esc(g || "保暖層、手套、暖包、防滑鞋、相機電池")}</p>`
      : `<p class="muted">未有資料。</p>`;
  }
  sel.addEventListener("change", showGear);
  showGear();

  // Transport segments
  const tr = el(`<div class="card"><h3>交通段速覽</h3>
    <p class="muted">只列單張有寫明嘅交通描述同約數車程；無寫明嘅標示「單張未列」，唔作估算。</p>
    <table><thead><tr><th>路段</th><th>交通方式</th><th>約數車程</th></tr></thead>
    <tbody>${(data.transportSegments || []).map((t) =>
      `<tr><td>${esc(t.from)} → ${esc(t.to)}</td><td>${esc(t.mode || "單張未列")}</td><td>${esc(t.duration || "單張未列")}</td></tr>`).join("")}</tbody></table></div>`);
  sec.appendChild(tr);

  // Day notes
  const notes = loadLS("day-notes", {});
  const nc = el(`<div class="card" id="sec-day-notes"><h3>每日旅程筆記小卡</h3>
    <p class="muted">每卡寫一句短筆記（例如最期待的事、要影的相、要買的手信），只存喺呢部機。</p>
    <div id="notes-list"></div>
    <p><button class="btn" id="notes-copy">一鍵複製全部筆記</button> <span class="muted" id="notes-copied"></span></p></div>`);
  sec.appendChild(nc);
  const nl = nc.querySelector("#notes-list");
  (data.itinerary || []).forEach((d) => {
    const row = el(`<div class="tool-row"><div><label>Day ${d.n} · ${esc(d.city || "")}</label>
      <input type="text" data-day="${d.n}" value="${esc(notes[d.n] || "")}" placeholder="寫一句筆記…"></div></div>`);
    row.querySelector("input").addEventListener("input", (ev) => {
      notes[d.n] = ev.target.value; saveLS("day-notes", notes);
    });
    nl.appendChild(row);
  });
  nc.querySelector("#notes-copy").addEventListener("click", async () => {
    const text = (data.itinerary || []).map((d) =>
      `Day ${d.n} ${d.city || ""}：${notes[d.n] || ""}`).join("\n");
    try { await navigator.clipboard.writeText(text); nc.querySelector("#notes-copied").textContent = "已複製"; }
    catch (e) { nc.querySelector("#notes-copied").textContent = "複製唔到，請手動選取"; }
  });
}

/* ---------------- destinations ---------------- */
function renderDestinations() {
  const sec = document.getElementById("tab-destinations");
  const data = window.CDDE08_DATA;
  sec.innerHTML = "";
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">🏔️ 目的地介紹</h2>
    <p>瀋陽、吉林、牡丹江・雪鄉、亞布力、哈爾濱 — 六個目的地，全部來自美麗華單張。實景相片見「📸 相片集」分頁。</p></div>`));

  // Destination x day index
  const idx = el(`<div class="card" id="sec-destination-day-index"><h3>目的地 × 行程日對照</h3><div id="dest-index"></div></div>`);
  sec.appendChild(idx);
  const di = idx.querySelector("#dest-index");
  (data.destinationIndex || []).forEach((d) => {
    const row = el(`<p><b>${esc(d.place)}</b>：${d.days.map((n) =>
      `<button class="btn secondary" data-day="${n}" style="margin:2px;padding:4px 10px">Day ${n}</button>`).join(" ")}</p>`);
    row.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      openTab("itinerary");
      const card = document.getElementById("day-" + b.dataset.day);
      if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    di.appendChild(row);
  });

  // Snow vocabulary dictionary
  const vocab = el(`<div class="card"><h3>雪國詞彙小字典</h3>
    <p class="muted">一般背景知識，與單張行程事實分開。</p>
    <div class="search-row"><input type="text" id="vocab-q" placeholder="搜尋詞彙…"></div>
    <div id="vocab-list"></div></div>`);
  sec.appendChild(vocab);
  function renderVocab(q) {
    const list = vocab.querySelector("#vocab-list");
    list.innerHTML = "";
    (data.vocabulary || []).filter((v) => !q || v.term.includes(q) || v.text.includes(q))
      .forEach((v) => list.appendChild(el(`<p><b>${esc(v.term)}</b> — ${esc(v.text)}</p>`)));
  }
  vocab.querySelector("#vocab-q").addEventListener("input", (ev) => renderVocab(ev.target.value.trim()));
  renderVocab("");

  // Harbin ice festival facts
  const ice = data.iceFestival || {};
  sec.appendChild(el(`<div class="card" id="sec-ice-festival-facts"><h3>哈爾濱冰雪節小知識</h3>
    <p>${esc(ice.text || "第 28 屆哈爾濱冰雪大世界，面積約 125 萬平方米，冰雪取自松花江，每年由零重建。")}</p>
    <ul>${(ice.points || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
    <p class="muted">一般背景資料、與行程單張分開；日期為預計，以官方公布為準。今次行程 12月25日至 1月1日，正值預計開幕後嘅時段。</p></div>`));
}

/* ---------------- food & hotels ---------------- */
function renderFood() {
  const sec = document.getElementById("tab-food");
  const data = window.CDDE08_DATA;
  sec.innerHTML = "";
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">美食・酒店</h2>
    <p>逐日美食與住宿對照，只用單張已有資料；單張未列嘅明確標示「單張未列」，唔作估算。</p></div>`));
  const table = el(`<div class="card"><table><thead><tr><th>日子</th><th>美食亮點</th><th>住宿</th></tr></thead>
    <tbody>${(data.itinerary || []).map((d) =>
      `<tr><td>Day ${d.n}<br><span class="muted">${esc(d.city || "")}</span></td>
       <td>${esc(d.food || ((d.meals?.lunch || "") + (d.meals?.dinner ? "／" + d.meals.dinner : "") || "單張未列"))}</td>
       <td>${esc(d.hotel || "單張未列")}</td></tr>`).join("")}</tbody></table></div>`);
  sec.appendChild(table);
  sec.appendChild(el(`<div class="card" id="sec-hotel-quick-view"><h3>每日住宿速覽卡</h3>
    ${(data.itinerary || []).filter((d) => d.n <= 7).map((d) =>
      `<p><b>Day ${d.n} 晚 · ${esc(d.city || "")}</b>：${esc(d.hotel || "單張未列")}</p>`).join("")}
    <p class="muted">只重組已有逐日住宿資料；未列者明標「單張未列」，唔虛構酒店名稱、星級或設施。</p></div>`));
  if ((data.foodHighlights || []).length) {
    sec.appendChild(el(`<div class="card"><h3>美食亮點</h3><ul>${data.foodHighlights.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>`));
  }

  // Food popularity vote (one vote, changeable / cancellable, this device only)
  const dishes = data.foodHighlights || [];
  let myVote = loadLS("food-vote", "");
  const vc = el(`<div class="card" id="sec-food-vote"><h3>🗳️ 美食人氣投票</h3>
    <p class="muted">${dishes.length} 樣行程美食，每人投一票，可以改票或者取消；投票只存喺呢部機（localStorage），唔係官方統計。</p>
    <div id="vote-list"></div>
    <p class="muted" id="vote-status"></p></div>`);
  sec.appendChild(vc);
  function drawVote() {
    const list = vc.querySelector("#vote-list");
    list.innerHTML = "";
    dishes.forEach((dish) => {
      const on = myVote === dish;
      const row = el(`<div class="vote-row${on ? " voted" : ""}"><span class="v-name">${esc(dish)}</span>
        <button class="vote-btn${on ? " on" : ""}">${on ? "✓ 我嘅一票（撳掣取消）" : "投票"}</button></div>`);
      row.querySelector("button").addEventListener("click", () => {
        myVote = on ? "" : dish;
        saveLS("food-vote", myVote);
        drawVote();
      });
      list.appendChild(row);
    });
    vc.querySelector("#vote-status").textContent = myVote
      ? `你而家投咗：${myVote}` : "你未投票，撳任何一味餸嘅「投票」掣即可。";
  }
  drawVote();
}

/* ---------------- costs & terms ---------------- */
function renderCosts() {
  const sec = document.getElementById("tab-costs");
  const data = window.CDDE08_DATA;
  sec.innerHTML = "";
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">💰 費用・條款</h2>
    <div class="warn"><b>團費總價：單張冇印。</b>本頁唔會列出團費總價。以下費用以單張及條款文件為準。</div>
    <p><b>服務費：全程每位合共 HK$1,360</b>（大小同價；服務費，唔係團費）。單張（2026年11月3日版）列明 HK$1,360；舊版單張曾列 HK$1,260，以最新單張為準。</p>
    <p><b>航班：</b>乘搭中國南方航空（CZ）瀋陽或哈爾濱往返；航班編號／時間單張未列。行李：每人寄艙行李 1 件及手提行李 1 件，重量及體積以交通供應商規定為準（單張無列明公斤數）。</p>
    <p><b>聖誕旺季條款：</b>旺季訂位一經確認，不得更改或取消。</p></div>`));

  const terms = el(`<div class="card"><h3>費用與條款快速查找</h3>
    <div class="search-row"><input type="text" id="terms-q" placeholder="搜尋服務費、訂金、取消、保險、證件…"></div>
    <div id="terms-list"></div></div>`);
  sec.appendChild(terms);
  function renderTerms(q) {
    const list = terms.querySelector("#terms-list");
    list.innerHTML = "";
    (data.terms || []).filter((t) => !q || t.title.includes(q) || t.text.includes(q))
      .forEach((t) => list.appendChild(el(`<p><b>${esc(t.title)}</b> — ${esc(t.text)}</p>`)));
    if (!list.children.length) list.innerHTML = `<p class="muted">搵唔到相關條款。</p>`;
  }
  terms.querySelector("#terms-q").addEventListener("input", (ev) => renderTerms(ev.target.value.trim()));
  renderTerms("");

  // Budget worksheet
  const budget = loadLS("budget", { rate: "", items: {} });
  const bc = el(`<div class="card"><h3>個人開支預算工作紙</h3>
    <p class="muted">自填匯率換算：自行輸入 1 HKD 對 RMB 匯率（預設留空，明標非即時匯率、不引用任何外部報價，屬一般工具、非旅行社資料）。</p>
    <div class="tool-row"><div><label>自填匯率（1 HKD = ? RMB，留空即唔換算）</label>
    <input type="number" id="budget-rate" step="0.0001" min="0" value="${esc(budget.rate || "")}" placeholder="例如 0.92"></div></div>
    <div id="budget-items"></div>
    <p><b>預算總額：HK$ <span id="budget-total-hkd">0</span></b>　<span id="budget-total-rmb"></span></p></div>`);
  sec.appendChild(bc);
  const itemsWrap = bc.querySelector("#budget-items");
  const budgetItems = data.budgetItems || ["餐飲", "手信", "自費活動", "交通", "其他"];
  function refreshBudget() {
    let total = 0;
    budgetItems.forEach((name) => { total += parseFloat(budget.items[name] || 0) || 0; });
    bc.querySelector("#budget-total-hkd").textContent = total.toFixed(2);
    const rate = parseFloat(budget.rate);
    bc.querySelector("#budget-total-rmb").textContent = rate > 0
      ? `≈ RMB ${(total * rate).toFixed(2)}（按自填匯率 ${rate} 換算）` : "（未填匯率，唔換算）";
  }
  budgetItems.forEach((name) => {
    const row = el(`<div class="tool-row"><div><label>${esc(name)}（HK$）</label>
      <input type="number" min="0" step="0.01" value="${esc(budget.items[name] || "")}" placeholder="0"></div></div>`);
    row.querySelector("input").addEventListener("input", (ev) => {
      budget.items[name] = ev.target.value; saveLS("budget", budget); refreshBudget();
    });
    itemsWrap.appendChild(row);
  });
  bc.querySelector("#budget-rate").addEventListener("input", (ev) => {
    budget.rate = ev.target.value; saveLS("budget", budget); refreshBudget();
  });
  refreshBudget();

  sec.appendChild(el(`<div class="card"><h3>參考文件</h3>
    <p>美麗華旅遊報名熱線：8200–2299（單張列出）。</p>
    <p><a href="/docs/Insurance_detail.pdf" download>Chubb 旅遊保險條款（PDF，40 頁中英對照）</a> — 24 小時緊急支援熱線 (852) 3723 3030；索償經 www.chubbclaims.com.hk / Chubb Claim Centre。</p>
    <p>旅行團收據：唔喺鏡像站提供，請喺 Muse 空間「東北三省雪鄉冰雪之旅 CDDE08」查閱。</p></div>`));
}

renderItinerary();
renderDestinations();
renderFood();
renderCosts();
