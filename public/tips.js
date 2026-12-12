/* CDDE08 mirror — tips tab + changelog tab. All tools are general advice. */
"use strict";

function renderTips() {
  const sec = document.getElementById("tab-tips");
  const data = window.CDDE08_DATA;
  sec.innerHTML = "";
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">🔔 溫馨提示</h2>
    <p>以下全部屬一般保暖／安全／準備建議，<b>非旅行社資料</b>，實際以當日天氣同領隊提示為準。內容唔係醫療建議；如有不適，請停止活動並諮詢專業人士。</p></div>`));

  // Layering advisor
  const layer = el(`<div class="card"><h3>保暖穿衣層數建議器</h3>
    <p class="muted">一般保暖背景知識，非旅行社資料。</p>
    <div class="tool-row">
      <div><label>預計氣溫</label><select id="ly-temp">
        <option value="0">0°C 至 -5°C</option><option value="-10">-5°C 至 -15°C</option>
        <option value="-20" selected>-15°C 至 -25°C</option><option value="-30">-25°C 至 -30°C</option></select></div>
      <div><label>風勢</label><select id="ly-wind"><option>無風</option><option selected>微風</option><option>大風</option></select></div>
      <div><label>戶外逗留時間</label><select id="ly-time"><option>短（1 小時內）</option><option selected>中（1–3 小時）</option><option>長（3 小時以上）</option></select></div>
    </div>
    <div class="temp-bar" aria-hidden="true"><div class="t-marker" id="ly-marker" style="left:16%"></div></div>
    <div class="temp-scale"><span>-24°C</span><span>氣溫刻度</span><span>0°C</span></div>
    <div class="result-box" id="ly-result"></div></div>`);
  sec.appendChild(layer);
  function calcLayer() {
    const t = parseInt(layer.querySelector("#ly-temp").value, 10);
    const wind = layer.querySelector("#ly-wind").value;
    const time = layer.querySelector("#ly-time").value;
    let layers = "3 層";
    if (t <= -20) layers = "4 層";
    if (t <= -10) layers = "3–4 層";
    if (t > -10) layers = "3 層";
    const extra = wind === "大風" || time.startsWith("長") ? "；加防風外層、暖包同埋預留回暖時間" : "";
    layer.querySelector("#ly-result").innerHTML =
      `<b>建議：${layers}</b> — 底層排汗、中層保暖（抓絨／羽絨）、外層防風防水；頭、頸、手、腳配件齊全（冷帽、頸巾、手套、厚襪、防滑鞋）${extra}。`;
    const mid = t === 0 ? -2 : t === -10 ? -10 : t === -20 ? -20 : -27;
    const pos = Math.max(0, Math.min(100, ((Math.max(-24, mid) + 24) / 24) * 100));
    layer.querySelector("#ly-marker").style.left = pos + "%";
  }
  layer.querySelectorAll("select").forEach((s) => s.addEventListener("change", calcLayer));
  calcLayer();

  // Warm-up rhythm tool
  const warm = el(`<div class="card" id="sec-outdoor-warmup-rhythm"><h3>戶外冷天停留與回暖節奏小工具</h3>
    <p class="muted">一般建議，非旅行社資料，唔係醫療建議。</p>
    <div class="tool-row">
      <div><label>氣溫範圍</label><select id="wu-temp">
        <option value="-5">-5°C 左右</option><option value="-15" selected>-10°C 至 -20°C</option>
        <option value="-25">-20°C 至 -30°C</option></select></div>
      <div><label>活動類型</label><select id="wu-act">
        <option>觀光步行</option><option>戶外拍照</option><option>滑雪或雪地活動</option><option>等候集合</option></select></div>
    </div>
    <div class="result-box" id="wu-result"></div></div>`);
  sec.appendChild(warm);
  function calcWarm() {
    const t = parseInt(warm.querySelector("#wu-temp").value, 10);
    const act = warm.querySelector("#wu-act").value;
    let stay = "約 60–90 分鐘", rest = "回室內回暖約 15–20 分鐘";
    if (t <= -15) { stay = "約 30–60 分鐘"; rest = "回室內回暖約 20–30 分鐘"; }
    if (t <= -25) { stay = "約 20–40 分鐘"; rest = "回室內回暖約 30 分鐘"; }
    if (act === "等候集合") stay += "（盡量揀有遮擋嘅地方等，唔好企定定吹風）";
    if (act === "滑雪或雪地活動") stay += "（活動量大，留意出汗後保暖）";
    warm.querySelector("#wu-result").innerHTML =
      `<b>建議戶外連續停留：${stay}</b><br>回暖節奏：${rest}，飲暖水、郁動手腳、檢查面部同手指有冇凍傷跡象。`;
  }
  warm.querySelectorAll("select").forEach((s) => s.addEventListener("change", calcWarm));
  calcWarm();

  // Snow-slip safety guide
  const slip = loadLS("slip-check", {});
  const slipCard = el(`<div class="card"><h3>雪地防滑行走與安全指南</h3>
    <p>一般安全提示，唔係醫療建議。冰面慢行、小步行走；揀防滑鞋底；落樓梯扶扶手；避免雙手插袋；跌倒時盡量保護頭部同手腕。</p>
    <div id="slip-list"></div></div>`);
  sec.appendChild(slipCard);
  ["行走時小步慢行，留意冰面", "著防滑鞋底，必要時加冰爪", "落樓梯扶扶手", "雙手唔好插袋，保持平衡", "跌倒時屈膝、護頭，唔好用手撐地"].forEach((it, i) => {
    slipCard.querySelector("#slip-list").appendChild(checkRow("slip-" + i, it, slip[i] === true, (v) => {
      slip[i] = v; saveLS("slip-check", slip);
    }));
  });

  // Cold phone/camera tips
  sec.appendChild(el(`<div class="card" id="sec-cold-device-tips"><h3>極寒天氣手機／相機保暖小貼士</h3>
    <ul><li>鋰電池喺低溫下化學反應變慢，電量會短暫下跌、甚至提早關機，回暖後一般會恢復。</li>
    <li>手機放貼身內袋、用體溫保暖，唔好放外套外袋。</li>
    <li>凍咗嘅手機唔好即刻充電，等佢回暖到室溫先充。</li>
    <li>戶外唔需要上網時開飛行模式慳電。</li>
    <li>充電寶一樣要保暖，唔好放凍冰冰嘅袋。</li></ul>
    <p class="muted">一般貼士，非旅行社資料。</p></div>`));

  // Carry-on checklist
  const carry = loadLS("carry-on", {});
  const carryItems = data.carryOn || ["回鄉證正本", "常用藥物", "充電線／充電寶", "保暖外套", "潤唇膏", "紙巾", "少量現金", "手機及證件備份相片", "暖包", "小食"];
  const cc = el(`<div class="card" id="sec-carry-on"><h3>手提隨身包互動清單</h3>
    <p class="muted">一般旅行建議，非美麗華單張要求；只存喺呢部機。</p>
    <div class="progress"><div id="carry-bar" style="width:0%"></div></div>
    <p id="carry-progress" class="muted"></p><div id="carry-list"></div>
    <p><button class="btn secondary" id="carry-clear">一鍵清除重設（只清本卡）</button></p></div>`);
  sec.appendChild(cc);
  function refreshCarry() {
    const done = carryItems.filter((_, i) => carry[i] === true).length;
    const pct = Math.round((done / carryItems.length) * 100);
    cc.querySelector("#carry-bar").style.width = pct + "%";
    cc.querySelector("#carry-progress").textContent = `已完成 ${done} / ${carryItems.length} 項（${pct}%）`;
  }
  carryItems.forEach((it, i) => {
    cc.querySelector("#carry-list").appendChild(checkRow("carry-" + i, it, carry[i] === true, (v) => {
      carry[i] = v; saveLS("carry-on", carry); refreshCarry();
    }));
  });
  cc.querySelector("#carry-clear").addEventListener("click", () => {
    carryItems.forEach((_, i) => { carry[i] = false; });
    saveLS("carry-on", carry);
    cc.querySelectorAll("#carry-list label").forEach((lab) => {
      lab.classList.remove("done"); lab.querySelector("input").checked = false;
    });
    refreshCarry();
  });
  refreshCarry();

  // 7-day fitness prep
  const fit = loadLS("fitness-7day", {});
  const fitCard = el(`<div class="card"><h3>出發前輕量體能準備 7 日小計劃</h3>
    <p class="muted">一般健康提示，唔係醫療建議；如有不適請停止並諮詢專業人士。本計劃唔聲稱能預防受傷。</p>
    <div id="fit-list"></div></div>`);
  sec.appendChild(fitCard);
  (data.fitness7day || ["平衡練習（單腳企 30 秒）", "腿部伸展", "短距離步行適應", "雪地步行姿勢提醒：小步、屈膝", "上落樓梯練習", "核心肌群輕量練習", "行前一日輕鬆散步、早睡"]).forEach((it, i) => {
    fitCard.querySelector("#fit-list").appendChild(checkRow("fit-" + i, `第 ${i + 1} 日：${it}`, fit[i] === true, (v) => {
      fit[i] = v; saveLS("fitness-7day", fit);
    }));
  });

  // Comms / internet prep
  sec.appendChild(el(`<div class="card"><h3>通訊與上網準備</h3>
    <ul><li>出發前確認手機漫遊／當地 SIM／Wi-Fi 蛋安排（按個人需要）。</li>
    <li>下載離線地圖同翻譯 App，以備無網絡時使用。</li>
    <li>影低重要文件（回鄉證、保險單）做備份，存喺手機。</li>
    <li>記低領隊聯絡方式；集合通知以 12月21日 SMS 為準。</li></ul>
    <p class="muted">一般準備建議，非旅行社資料。</p></div>`));

  // Children & elderly care
  sec.appendChild(el(`<div class="card"><h3>兒童與長者雪地照顧指南</h3>
    <ul><li>小童同長者更容易失溫：着多一層，注意頭、手、腳保暖。</li>
    <li>戶外停留時間要比成年人短，勤啲返室內回暖。</li>
    <li>帶備常用藥物，留意小童有冇話凍或者攰。</li>
    <li>雪地行走要拖實小童，長者用行山杖輔助會穩陣啲。</li>
    <li>小童同行請帶備出世紙正本（見執喼清單）。</li></ul>
    <p class="muted">一般照顧建議，唔係醫療建議。</p></div>`));

  // ID expiry checker
  const idc = el(`<div class="card"><h3>證件到期檢查</h3>
    <p class="muted">輸入證件到期日，檢查證件係咪覆蓋成個旅程（2026年12月25日至 2027年1月1日）。一般建議，請再自行核對。</p>
    <div class="tool-row"><div><label>證件到期日</label><input type="date" id="id-expiry"></div></div>
    <div class="result-box" id="id-result">請輸入到期日。</div></div>`);
  sec.appendChild(idc);
  idc.querySelector("#id-expiry").addEventListener("change", (ev) => {
    const v = ev.target.value;
    const box = idc.querySelector("#id-result");
    if (!v) { box.textContent = "請輸入到期日。"; return; }
    const exp = new Date(v + "T00:00:00+08:00");
    if (exp < DEPARTURE) box.innerHTML = "<b>⚠️ 證件喺出發前已經到期，請盡快續期。</b>";
    else if (exp < RETURN) box.innerHTML = "<b>⚠️ 證件喺旅程期間到期（回程前），請盡快續期。</b>";
    else if (exp < new Date("2027-07-01T00:00:00+08:00")) box.innerHTML = "證件覆蓋成個旅程，但回程後半年內到期，出行前請再確認旅行社／航空公司要求。";
    else box.innerHTML = "✅ 證件覆蓋成個旅程。";
  });

  // Expectation ranking (8 sights)
  const sights = data.sights || ["雪鄉", "哈爾濱冰雪大世界", "亞布力滑雪場", "吉林霧凇", "瀋陽故宮", "中央大街", "長白山", "哈爾濱聖索菲亞教堂"];
  const rank = loadLS("expect-rank", {});
  const rk = el(`<div class="card"><h3>景點期待度排名</h3>
    <p class="muted">每人對 8 個景點評 1–5 分（5 分最期待），分數只存喺呢部機。頭三位會特別標示。</p>
    <div id="rank-list"></div></div>`);
  sec.appendChild(rk);
  function renderRank() {
    const list = rk.querySelector("#rank-list");
    const scored = sights.map((s) => ({ s, v: rank[s] || 0 })).sort((a, b) => b.v - a.v);
    const top3 = new Set(scored.filter((x) => x.v > 0).slice(0, 3).map((x) => x.s));
    list.innerHTML = "";
    sights.forEach((s) => {
      const row = el(`<div class="tool-row"><div><label>${esc(s)}${top3.has(s) ? ' <span class="pill">頭三位</span>' : ""}</label>
        <select data-sight="${esc(s)}">${[0, 1, 2, 3, 4, 5].map((n) =>
          `<option value="${n}" ${rank[s] === n ? "selected" : ""}>${n === 0 ? "未評分" : n + " 分"}</option>`).join("")}</select></div></div>`);
      row.querySelector("select").addEventListener("change", (ev) => {
        rank[s] = parseInt(ev.target.value, 10); saveLS("expect-rank", rank); renderRank();
      });
      list.appendChild(row);
    });
  }
  renderRank();

  // Photo check-in list (8 places)
  const photos = loadLS("photo-checkin", {});
  const pc = el(`<div class="card"><h3>影相打卡清單</h3>
    <p class="muted">8 個地點，勾選進度只存喺呢部機。</p>
    <div class="progress"><div id="photo-bar" style="width:0%"></div></div>
    <p id="photo-progress" class="muted"></p><div id="photo-list"></div></div>`);
  sec.appendChild(pc);
  function refreshPhoto() {
    const done = sights.filter((s) => photos[s] === true).length;
    const pct = Math.round((done / sights.length) * 100);
    pc.querySelector("#photo-bar").style.width = pct + "%";
    pc.querySelector("#photo-progress").textContent = `已打卡 ${done} / ${sights.length} 個地點（${pct}%）`;
  }
  sights.forEach((s) => {
    pc.querySelector("#photo-list").appendChild(checkRow("photo-" + s, s, photos[s] === true, (v) => {
      photos[s] = v; saveLS("photo-checkin", photos); refreshPhoto();
    }));
  });
  refreshPhoto();
}

/* ---------------- changelog ---------------- */
function renderChangelog() {
  const sec = document.getElementById("tab-changelog");
  sec.innerHTML = "";
  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">📜 更新日誌</h2>
    <p class="muted">鏡像站現行版本 v2。鏡像站唔會自動跟隨 Muse 空間嘅每日改進；如要更新，需手動重新部署。</p></div>`));
  sec.appendChild(el(`<div class="card"><h3>v2 — 2026年12月12日（香港時間）</h3>
    <ul>
      <li>樣式與排版對齊空間版 v29：冰藍主題色票、襯線標題字體、24px 圓角卡片、深海軍藍膠囊分頁列。</li>
      <li>新增 📸 相片集分頁：35 張 Wikimedia Commons 真實相片（行程 8、景點 7、美食 13、酒店 7），附分類篩選；美食相註明為菜式示意圖、酒店相註明為同級代表圖。</li>
      <li>總覽新增雪鄉夜景主視覺（落雪動畫＋毛玻璃即時倒數 日／時／分／秒＋路線帶）。</li>
      <li>頁首新增版本列、閱讀模式（標準／大字／大字＋高對比）同全站搜尋；分頁增至 9 個。</li>
      <li>新增美食人氣投票（每人一票、可改可取消，只存本機）同列印版行程一頁總覽。</li>
      <li>內容與事實不變：服務費 HK$1,360、D5–D7 晚餐出入提示、執喼清單 29 項伺服器同步等全部保留。</li>
    </ul>
    <p class="muted">前往內容：<a href="#gallery" onclick="openTab('gallery');return false">📸 相片集</a> · <a href="#overview" onclick="openTab('overview');return false">🏠 總覽（新主視覺）</a> · <a href="#food" onclick="openTab('food');return false">🍽️ 美食・酒店（投票）</a></p></div>`));
  sec.appendChild(el(`<div class="card"><h3>v1 — 2026年12月1日（香港時間）</h3>
    <ul>
      <li>鏡像站首次建立：8 個分頁（總覽、逐日行程、目的地、美食・酒店、費用・條款、溫馨提示、執喼清單、更新日誌）。</li>
      <li>行程內容只來自美麗華 CDDE08 單張、條款文件及 Tourist_Info；路線 A 為主，路線 B 為備選概覽。</li>
      <li>執喼清單 29 項，經伺服器（Postgres）同步。</li>
      <li>互動工具：出發倒數、每日準備任務、里程碑時間線、行程搜尋、裝備速配、保暖建議器、回暖節奏工具、證件到期檢查、預算工作紙（自填匯率）、每日筆記等。</li>
      <li>參考文件：Chubb 旅遊保險條款 PDF（鏡像站提供下載）；旅行團收據唔喺鏡像站提供，請喺 Muse 空間查閱。</li>
    </ul>
    <p class="muted">前往內容：<a href="#overview" onclick="openTab('overview');return false">總覽</a> · <a href="#itinerary" onclick="openTab('itinerary');return false">逐日行程</a> · <a href="#packing" onclick="openTab('packing');return false">執喼清單</a></p></div>`));
}

renderTips();
renderChangelog();
