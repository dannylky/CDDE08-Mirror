/* CDDE08 mirror — standalone app server.
 * Serves the static portal, the two reference PDFs under /docs/,
 * and the packing-checklist API backed by Postgres.
 *
 * Storage:
 *  - If DATABASE_URL is set (production on KVM 4), state lives in Postgres.
 *  - Otherwise (local dev only) state lives in ./data/packing.json.
 *    The JSON fallback is a dev convenience only; the Docker deploy
 *    always uses Postgres.
 *
 * API (mirrors the Muse space's getPackingState / setPackingItem):
 *  GET  /api/packing            -> { items, checkedCount, totalCount }
 *  POST /api/packing/:key       { checked: true|false } -> full state
 *  GET  /api/health             -> { ok: true, storage: "postgres"|"json" }
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = parseInt(process.env.PORT || "3000", 10);
const DATABASE_URL = process.env.DATABASE_URL || "";
const PUBLIC_DIR = path.join(__dirname, "public");
const DOCS_DIR = path.join(__dirname, "docs");
const DATA_FILE = path.join(__dirname, "data", "packing.json");

/* ------------------------------------------------------------------ */
/* Packing checklist: the 29 items, exactly as specified.              */
/* ------------------------------------------------------------------ */
const PACKING_ITEMS = [
  // 證件
  { key: "doc-hui-xiang-zheng", category: "證件", label: "回鄉證（正本＋副本）" },
  { key: "doc-birth-cert", category: "證件", label: "小童出世紙正本（如有小童同行）" },
  { key: "doc-insurance", category: "證件", label: "旅遊保險證明" },
  { key: "doc-emergency", category: "證件", label: "緊急聯絡人姓名及電話" },
  // 衣著保暖
  { key: "cloth-down-jacket", category: "衣著保暖", label: "羽絨外套" },
  { key: "cloth-thermal", category: "衣著保暖", label: "天鵝絨／保暖內衣褲" },
  { key: "cloth-wool-sweater", category: "衣著保暖", label: "羊毛衫" },
  { key: "cloth-hat", category: "衣著保暖", label: "冷帽" },
  { key: "cloth-gloves", category: "衣著保暖", label: "手套" },
  { key: "cloth-scarf", category: "衣著保暖", label: "頸巾" },
  { key: "cloth-wool-socks", category: "衣著保暖", label: "羊毛襪" },
  { key: "cloth-snow-boots", category: "衣著保暖", label: "雪靴／厚底防滑鞋" },
  // 日用品
  { key: "daily-moisturizer", category: "日用品", label: "潤膚油" },
  { key: "daily-lip-balm", category: "日用品", label: "潤唇膏" },
  { key: "daily-skincare", category: "日用品", label: "護膚品" },
  { key: "daily-hand-warmer", category: "日用品", label: "暖手包" },
  { key: "daily-flask", category: "日用品", label: "小熱水壺" },
  { key: "daily-toothbrush", category: "日用品", label: "牙膏牙刷" },
  { key: "daily-towel", category: "日用品", label: "小毛巾" },
  { key: "daily-toiletries", category: "日用品", label: "沐浴用品" },
  // 藥物
  { key: "med-cold", category: "藥物", label: "感冒藥" },
  { key: "med-stomach", category: "藥物", label: "腸胃藥" },
  { key: "med-oil", category: "藥物", label: "驅風油" },
  { key: "med-motion", category: "藥物", label: "暈浪丸" },
  { key: "med-personal", category: "藥物", label: "個人長期藥物" },
  // 裝備
  { key: "gear-powerbank", category: "裝備", label: "充電寶（<20000mAh、3C 認證）" },
  { key: "gear-cable", category: "裝備", label: "充電線／兩腳插頭" },
  { key: "gear-camera", category: "裝備", label: "相機＋後備電池（注意保暖）" },
  { key: "gear-snacks", category: "裝備", label: "小食（朱古力、餅乾、潤喉糖）" },
];

const KNOWN_KEYS = new Set(PACKING_ITEMS.map((i) => i.key));

/* ------------------------------------------------------------------ */
/* Storage backends                                                    */
/* ------------------------------------------------------------------ */
let pool = null;
let usePostgres = false;

async function initPostgres() {
  const { Pool } = require("pg");
  pool = new Pool({ connectionString: DATABASE_URL });
  await pool.query(
    `CREATE TABLE IF NOT EXISTS packing (
       key TEXT PRIMARY KEY,
       category TEXT NOT NULL,
       label TEXT NOT NULL,
       checked BOOLEAN NOT NULL DEFAULT FALSE
     )`
  );
  for (const item of PACKING_ITEMS) {
    await pool.query(
      "INSERT INTO packing (key, category, label, checked) VALUES ($1, $2, $3, FALSE) " +
        "ON CONFLICT (key) DO NOTHING",
      [item.key, item.category, item.label]
    );
  }
  usePostgres = true;
  console.log("[cdde08] Postgres packing table ready (29 items seeded)");
}

function loadJsonState() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (raw && typeof raw === "object") return raw;
  } catch (e) { /* missing or corrupt: start fresh */ }
  return {};
}

function saveJsonState(state) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

async function getPackingState() {
  if (usePostgres) {
    const res = await pool.query("SELECT key, category, label, checked FROM packing ORDER BY key");
    const byKey = {};
    for (const row of res.rows) byKey[row.key] = row.checked === true;
    const items = PACKING_ITEMS.map((i) => ({ ...i, checked: !!byKey[i.key] }));
    return shapeState(items);
  }
  const saved = loadJsonState();
  const items = PACKING_ITEMS.map((i) => ({ ...i, checked: saved[i.key] === true }));
  return shapeState(items);
}

async function setPackingItem(key, checked) {
  if (!KNOWN_KEYS.has(key)) throw new Error("unknown packing key");
  const value = checked === true;
  if (usePostgres) {
    await pool.query("UPDATE packing SET checked = $1 WHERE key = $2", [value, key]);
  } else {
    const saved = loadJsonState();
    saved[key] = value;
    saveJsonState(saved);
  }
  return getPackingState();
}

function shapeState(items) {
  return {
    items,
    checkedCount: items.filter((i) => i.checked).length,
    totalCount: items.length,
  };
}

/* ------------------------------------------------------------------ */
/* HTTP server                                                         */
/* ------------------------------------------------------------------ */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 65536) req.destroy();
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === "/api/health" && req.method === "GET") {
      sendJson(res, 200, { ok: true, storage: usePostgres ? "postgres" : "json" });
      return;
    }

    if (pathname === "/api/packing" && req.method === "GET") {
      sendJson(res, 200, await getPackingState());
      return;
    }

    const m = pathname.match(/^\/api\/packing\/([A-Za-z0-9-]+)$/);
    if (m && req.method === "POST") {
      const key = m[1];
      if (!KNOWN_KEYS.has(key)) {
        sendJson(res, 400, { error: "unknown packing key" });
        return;
      }
      let parsed = {};
      try { parsed = JSON.parse(await readBody(req)); } catch (e) { /* treat as bad request below */ }
      if (typeof parsed.checked !== "boolean") {
        sendJson(res, 400, { error: "body must be { checked: boolean }" });
        return;
      }
      sendJson(res, 200, await setPackingItem(key, parsed.checked));
      return;
    }

    if (pathname.startsWith("/docs/")) {
      const name = path.basename(pathname);
      if (name === "Insurance_detail.pdf") {
        sendFile(res, path.join(DOCS_DIR, name));
        return;
      }
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    // Static frontend
    let filePath = pathname === "/" ? path.join(PUBLIC_DIR, "index.html")
      : path.join(PUBLIC_DIR, pathname);
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(path.resolve(PUBLIC_DIR))) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      sendFile(res, resolved);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  } catch (err) {
    console.error("[cdde08] request error:", err);
    if (!res.headersSent) sendJson(res, 500, { error: "internal error" });
  }
});

(async () => {
  if (DATABASE_URL) {
    // Production: Postgres is required. Retry while the db service starts
    // (depends_on does not wait for readiness); crash out after ~60 s so
    // Docker restarts us, instead of silently falling back to file storage.
    let lastErr = null;
    for (let attempt = 1; attempt <= 30; attempt++) {
      try {
        await initPostgres();
        break;
      } catch (err) {
        lastErr = err;
        console.error(`[cdde08] Postgres init attempt ${attempt}/30 failed: ${err.message}`);
        if (attempt < 30) await new Promise((r) => setTimeout(r, 2000));
      }
    }
    if (!usePostgres) {
      console.error("[cdde08] FATAL: Postgres unreachable after 30 attempts, exiting:", lastErr && lastErr.message);
      process.exit(1);
    }
  } else {
    console.log("[cdde08] No DATABASE_URL — using JSON file storage (local dev only)");
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[cdde08] listening on :${PORT} (storage: ${usePostgres ? "postgres" : "json"})`);
  });
})();
