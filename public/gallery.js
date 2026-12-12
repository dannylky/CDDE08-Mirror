/* CDDE08 mirror v2 — photo gallery tab (📸 相片集).
 * 35 real photos from Wikimedia Commons: 8 itinerary + 7 destination
 * + 13 food + 7 hotel. Food photos are illustrative of the dish type;
 * hotel photos are representative of the grade, not the tour's hotels.
 */
"use strict";

function renderGallery() {
  const sec = document.getElementById("tab-gallery");
  const photos = window.CDDE08_PHOTOS || [];
  sec.innerHTML = "";
  const cats = [
    { key: "all", label: "全部" },
    { key: "destination", label: "景點" },
    { key: "food", label: "美食" },
    { key: "hotel", label: "酒店" },
    { key: "itinerary", label: "行程" },
  ];
  const counts = {};
  cats.forEach((c) => { counts[c.key] = c.key === "all" ? photos.length : photos.filter((p) => p.cat === c.key).length; });

  sec.appendChild(el(`<div class="card"><h2 style="margin-top:0">📸 相片集</h2>
    <p>共 ${photos.length} 張相：行程 ${counts.itinerary} 張、景點 ${counts.destination} 張、美食 ${counts.food} 張、酒店 ${counts.hotel} 張。全部相片嚟自 Wikimedia Commons 公開授權嘅真實相片。</p>
    <div class="note">誠實小註：景點同行程相係當地實景相片；<b>美食相係菜式示意圖</b>（同類菜式，並非旅行社指定餐廳出品）；<b>酒店相係同級酒店代表圖</b>（並非行程指定酒店實景，指定酒店名單見「美食・酒店」分頁）。個別相片拍攝季節同行程時節可能不同，相片說明會註明。</div>
    <div class="gal-filters" id="gal-filters"></div>
    <div class="gal-grid" id="gal-grid"></div>
    <p class="muted" id="gal-count"></p></div>`));

  const fWrap = sec.querySelector("#gal-filters");
  const grid = sec.querySelector("#gal-grid");
  const countEl = sec.querySelector("#gal-count");
  let active = "all";
  function draw() {
    fWrap.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.cat === active));
    const shown = active === "all" ? photos : photos.filter((p) => p.cat === active);
    grid.innerHTML = "";
    shown.forEach((p) => {
      grid.appendChild(el(`<figure>
        <img src="${esc(p.url)}" alt="${esc(p.caption)}" loading="lazy">
        <figcaption>${esc(p.caption)}<span class="src">來源：<a href="${esc(p.source)}" target="_blank" rel="noopener">Wikimedia Commons</a></span></figcaption>
      </figure>`));
    });
    countEl.textContent = `顯示 ${shown.length} / ${photos.length} 張`;
  }
  cats.forEach((c) => {
    const b = el(`<button data-cat="${c.key}">${esc(c.label)}（${counts[c.key]}）</button>`);
    b.addEventListener("click", () => { active = c.key; draw(); });
    fWrap.appendChild(b);
  });
  draw();
}

renderGallery();
