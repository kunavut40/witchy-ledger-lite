// รายรับ รายจ่าย Lite — สมุดบัญชีสไตล์ Free Books + ฐานข้อมูล WitchyLedger v1
const STORAGE_KEY = "witchy_ledger_lite_v2";
const APP_VERSION = "1.7.0";
const GITHUB_REPO = "kunavut40/witchy-ledger-lite";
const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_REPO}/releases`;
const GITHUB_LATEST_URL = `https://github.com/${GITHUB_REPO}/releases/latest`;
const GITHUB_LATEST_API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInstalledVersionLabel() {
  if (window.WitchyNative && typeof window.WitchyNative.getAppVersion === "function") {
    try {
      const v = String(window.WitchyNative.getAppVersion() || "").trim();
      if (v) return v.startsWith("v") ? v : `v${v}`;
    } catch (_) {}
  }
  return `v${APP_VERSION}-lite`;
}

function parseSemver(v) {
  const m = String(v || "").match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function isNewerVersion(latestTag, currentVer) {
  const a = parseSemver(latestTag);
  const b = parseSemver(currentVer);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

const ACCOUNT_KINDS = [
  { kind: "cash", label: "เงินสด", sub: "กระเป๋าเงินสด", icon: "💵", magic: "cash" },
  { kind: "bank", label: "บัญชีธนาคาร", sub: "ออมทรัพย์ / กระแส", icon: "🏦", magic: "bank" },
  { kind: "wallet", label: "วอลเล็ต", sub: "TrueMoney / PromptPay", icon: "📱", magic: "wallet" },
  { kind: "saving", label: "บัญชีเงินออม", sub: "สำหรับเป้าหมายออม", icon: "🐷", magic: "saving" },
  { kind: "credit", label: "บัตรเครดิต", sub: "ยอดหนี้บัตรเครดิต", icon: "💳", magic: "debt" },
  { kind: "debt", label: "หนี้สิน / สินเชื่อ", sub: "ผ่อนสินค้า / กู้ยืม", icon: "🧾", magic: "debt" },
];

const EMOJI_CHOICES = [
  "🍚", "🍲", "🥐", "☕", "🥤", "🍰",
  "🍼", "🧷", "🎓", "🧸", "👨‍👩‍👧", "🐾",
  "⚡", "💧", "🌐", "📱", "🏠", "⛽",
  "🏥", "🛍", "🎮", "✈", "💰", "🎁",
];

// 5x5 Witchbrook Magic Fantasy Transparent Sprite Coordinates [col, row]
const WITCHBROOK_ICONS = {
  overview: [0, 0], calendar: [1, 0], add: [2, 0], transactions: [3, 0], bills: [4, 0],
  cash: [0, 1], bank: [1, 1], wallet: [2, 1], saving: [3, 1], debt: [4, 1],
  income: [0, 2], bonus: [1, 2], electric: [2, 2], water: [3, 2], internet: [4, 2],
  rice: [0, 3], shabu: [1, 3], bread: [2, 3], coffee: [3, 3], drink: [4, 3],
  baby: [0, 4], education: [1, 4], travel: [2, 4], health: [3, 4], shopping: [4, 4],
};

const WITCHBROOK_KEYS = Object.keys(WITCHBROOK_ICONS);

const CLASSIC_NAV_SVGS = {
  overview: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  calendar: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  add: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  transactions: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>`,
  cash: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>`,
};

const SIDEBAR_CLASSIC_ICONS = {
  overview: "◔", calendar: "📅", transactions: "☰", bills: "⚡", saving: "🎯", bank: "🏛", debt: "💾", settings: "⚙",
};

function isMagicIcons() {
  return ["magic", "greek", "poke", "gundam"].includes(getSetting("iconTheme", "classic"));
}

function renderWbIcon(key, size = 22) {
  const pos = WITCHBROOK_ICONS[key] || WITCHBROOK_ICONS.overview;
  return `<span class="wb-icon" style="--ix:${pos[0]};--iy:${pos[1]};width:${size}px;height:${size}px"></span>`;
}

function renderIconHtml(magicKey, classicEmoji, size = 22) {
  if (isMagicIcons()) return renderWbIcon(magicKey || "shopping", size);
  return `<span style="font-size:${Math.round(size * 0.8)}px;line-height:1;display:inline-flex;align-items:center">${classicEmoji || "•"}</span>`;
}

function renderCatIcon(cat, size = 22) {
  if (!cat) return renderIconHtml("shopping", "•", size);
  return renderIconHtml(cat.magicIcon || "shopping", cat.icon || "•", size);
}

function renderAccIcon(acc, size = 22) {
  const meta = ACCOUNT_KINDS.find((k) => k.kind === (acc?.kind || "bank"));
  return renderIconHtml(meta?.magic || "bank", meta?.icon || "💼", size);
}

function renderChromeIcons() {
  const magic = isMagicIcons();
  document.querySelectorAll("[data-nav-icon]").forEach((el) => {
    const k = el.getAttribute("data-nav-icon");
    if (k === "settings") {
      el.innerHTML = "⚙";
      return;
    }
    el.innerHTML = magic ? renderWbIcon(k, 18) : (SIDEBAR_CLASSIC_ICONS[k] || "•");
  });
  document.querySelectorAll("[data-bnav-icon]").forEach((el) => {
    const k = el.getAttribute("data-bnav-icon");
    el.innerHTML = magic ? renderWbIcon(k, 23) : (CLASSIC_NAV_SVGS[k] || "");
  });
  const fab = document.getElementById("bottomFabIcon");
  if (fab) {
    fab.innerHTML = magic ? renderWbIcon("add", 30) : CLASSIC_NAV_SVGS.add;
  }
}

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const addDaysISO = (iso, delta) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
};

const toSatang = (val) => {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

const fmtTHB = (satangVal, showSign = false) => {
  const neg = satangVal < 0;
  const abs = Math.abs(satangVal) / 100;
  const text = abs.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (neg) return `-฿${text}`;
  return showSign && satangVal > 0 ? `+฿${text}` : `฿${text}`;
};

const fmtCompactTHB = (satangVal) => {
  const neg = satangVal < 0;
  const baht = Math.abs(satangVal) / 100;
  const text =
    baht >= 10000
      ? `฿${(baht / 1000).toFixed(1)}K`
      : `฿${baht.toLocaleString("th-TH", { maximumFractionDigits: 0 })}`;
  return neg ? `-${text}` : text;
};

const fmtCalNum = (satangVal) => {
  const baht = Math.round(Math.abs(satangVal) / 100);
  return baht.toLocaleString("th-TH");
};

const thaiDate = (iso, short = true) => {
  if (!iso) return "";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso + "T00:00:00Z"));
};

const isLiability = (a) => ["credit", "debt"].includes(a.kind);

function calcBalance(a, txs, endDate = "9999-12-31") {
  let n = a.opening || 0;
  for (const t of txs) {
    if (t.date > endDate) continue;
    if (t.accountId === a.id) {
      if (t.kind === "income") n += isLiability(a) ? -t.amount : t.amount;
      else if (t.kind === "expense") n += isLiability(a) ? t.amount : -t.amount;
      else if (t.kind === "transfer") n -= t.amount;
      else if (t.kind === "adjustment") n += t.amount;
    }
    if (t.kind === "transfer" && t.toAccountId === a.id) {
      n += isLiability(a) ? -t.amount : t.amount;
    }
  }
  return n;
}

function generate12MonthPeriods(year, salaryDay = 1) {
  const periods = [];
  for (let m = 0; m < 12; m++) {
    let start, end, labelMonth;
    if (salaryDay === 1) {
      start = `${year}-${String(m + 1).padStart(2, "0")}-01`;
      end = new Date(Date.UTC(year, m + 1, 0)).toISOString().slice(0, 10);
      labelMonth = new Date(Date.UTC(year, m, 1));
    } else {
      const prevY = m === 0 ? year - 1 : year;
      const prevM = m === 0 ? 11 : m - 1;
      const maxPrev = new Date(Date.UTC(prevY, prevM + 1, 0)).getUTCDate();
      const sDay = Math.min(salaryDay, maxPrev);
      start = `${prevY}-${String(prevM + 1).padStart(2, "0")}-${String(sDay).padStart(2, "0")}`;

      const maxCur = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
      const eDay = Math.min(salaryDay - 1, maxCur);
      end = `${year}-${String(m + 1).padStart(2, "0")}-${String(eDay).padStart(2, "0")}`;
      labelMonth = new Date(Date.UTC(year, m, 1));
    }
    const name = new Intl.DateTimeFormat("th-TH", { month: "short", year: "2-digit" }).format(labelMonth);
    periods.push({
      id: uid(),
      name: `รอบ ${name}`,
      start,
      end,
      kind: salaryDay === 1 ? "calendar" : "salary",
    });
  }
  return periods;
}

function buildDefaultCategories() {
  const groups = [
    ["income", "รายรับ", "💰", "income", "#10b981", [
      ["เงินเดือน", "💰", "income"], ["OT / ล่วงเวลา", "⏱", "income"], ["โบนัส / เบี้ยเลี้ยง", "🎁", "bonus"],
      ["รายได้เสริม / ฟรีแลนซ์", "💼", "cash"], ["ดอกเบี้ย / ปันผล", "📈", "saving"], ["รายรับอื่น", "✨", "bonus"],
    ]],
    ["food", "อาหารและเครื่องดื่ม", "🍚", "rice", "#ec4899", [
      ["ข้าว / อาหาร", "🍚", "rice"], ["ชาบู / ปิ้งย่าง", "🍲", "shabu"], ["ขนมปัง / เบเกอรี่", "🥐", "bread"],
      ["กาแฟ / เครื่องดื่ม", "☕", "coffee"], ["น้ำดื่ม", "🥤", "drink"], ["ขนม / ของว่าง", "🍰", "bread"], ["ของสด / ซุปเปอร์", "🛒", "shopping"],
    ]],
    ["family", "การดูแลบุตรและครอบครัว", "👨‍👩‍👧", "baby", "#f472b6", [
      ["นม / อาหารเด็ก", "🍼", "baby"], ["ผ้าอ้อม / ของใช้ลูก", "🧷", "baby"],
      ["ค่าเทอม / การศึกษา", "🎓", "education"], ["ของเล่น / กิจกรรมลูก", "🧸", "bonus"], ["ดูแลครอบครัว / พ่อแม่", "🏡", "overview"],
    ]],
    ["home", "บ้านและสาธารณูปโภค", "🏠", "overview", "#6366f1", [
      ["ค่าไฟ", "⚡", "electric"], ["ค่าน้ำ", "💧", "water"], ["อินเทอร์เน็ต / ค่าเน็ต", "🌐", "internet"],
      ["ค่าโทรศัพท์", "📱", "internet"], ["ค่าเช่า / ผ่อนบ้าน", "🏠", "overview"], ["ของใช้ในบ้าน", "🧹", "shopping"],
    ]],
    ["travel", "เดินทางและรถ", "⛽", "travel", "#f59e0b", [
      ["น้ำมัน / ชาร์จไฟ", "⛽", "travel"], ["ค่ารถ / ทางด่วน", "🚆", "travel"], ["ซ่อมบำรุง / ประกันรถ", "🔧", "travel"],
    ]],
    ["life", "ไลฟ์สไตล์และสุขภาพ", "🛍", "shopping", "#3b82f6", [
      ["ช้อปปิ้ง", "🛍", "shopping"], ["ค่ารักษา / ยา", "🏥", "health"], ["เกม / ซับสคริปชัน", "🎮", "internet"],
      ["บันเทิง / ดูหนัง", "🎬", "shopping"], ["ท่องเที่ยว", "✈", "travel"], ["สัตว์เลี้ยง", "🐾", "health"], ["ทำบุญ / ของขวัญ", "🎁", "bonus"],
    ]],
    ["finance", "การเงินและหนี้สิน", "💳", "debt", "#8b5cf6", [
      ["จ่ายบัตรเครดิต", "💳", "debt"], ["ผ่อนสินค้า / สินเชื่อ", "🧾", "debt"], ["ประกัน / ภาษี", "🛡", "bills"], ["ค่าใช้จ่ายอื่น", "📦", "shopping"],
    ]],
  ];

  const categories = [];
  groups.forEach(([id, name, icon, magicIcon, color, children], i) => {
    const kind = id === "income" ? "income" : "expense";
    categories.push({ id, name, kind, parentId: "", icon, magicIcon, color, archived: false, order: i });
    children.forEach(([cName, cIcon, cMagic], j) => {
      categories.push({ id: `${id}-${j}`, name: cName, kind, parentId: id, icon: cIcon, magicIcon: cMagic, color, archived: false, order: j });
    });
  });
  return categories;
}

// Non-destructive migration: preserves ALL existing user data while adding new categories & magicIcon keys
function ensureCategoriesAndSchema() {
  const defaults = buildDefaultCategories();
  const byId = new Map(DB.categories.map((c) => [c.id, c]));

  // Map old food ids cleanly and add missing new categories (shabu, bread, drink, family/childcare, pets, gift)
  const extras = [
    { id: "food-shabu", name: "ชาบู / ปิ้งย่าง", kind: "expense", parentId: "food", icon: "🍲", magicIcon: "shabu", color: "#ec4899" },
    { id: "food-bread", name: "ขนมปัง / เบเกอรี่", kind: "expense", parentId: "food", icon: "🥐", magicIcon: "bread", color: "#ec4899" },
    { id: "food-water", name: "น้ำดื่ม", kind: "expense", parentId: "food", icon: "🥤", magicIcon: "drink", color: "#ec4899" },
  ];

  for (const d of defaults) {
    const existing = byId.get(d.id);
    if (existing) {
      if (!existing.magicIcon) existing.magicIcon = d.magicIcon;
    } else if (d.parentId === "family" || d.id === "family" || d.id.startsWith("life-5") || d.id.startsWith("life-6")) {
      DB.categories.push(d);
      byId.set(d.id, d);
    }
  }

  for (const ex of extras) {
    const alreadyByName = DB.categories.some((c) => c.parentId === "food" && c.name === ex.name);
    if (!byId.has(ex.id) && !alreadyByName) {
      const siblings = DB.categories.filter((c) => c.parentId === "food");
      DB.categories.push({ ...ex, archived: false, order: siblings.length });
    }
  }

  // Backfill magicIcon on any custom/imported categories
  DB.categories.forEach((c) => {
    if (!c.magicIcon) {
      c.magicIcon = c.kind === "income" ? "income" : c.parentId === "food" ? "rice" : c.parentId === "family" ? "baby" : c.parentId === "travel" ? "travel" : "shopping";
    }
  });

  if (!Array.isArray(DB.bills)) DB.bills = createInitialState().bills;
  const billMagicMap = { b1: "electric", b2: "water", b3: "internet", b4: "internet", b5: "overview", b6: "income" };
  DB.bills.forEach((b) => {
    if (!b.magicIcon) b.magicIcon = billMagicMap[b.id] || (b.kind === "income" ? "income" : "bills");
  });

  if (!Array.isArray(DB.tasks)) {
    const t0 = todayISO();
    const t1 = addDaysISO(t0, 1);
    const t2 = addDaysISO(t0, 4);
    DB.tasks = [
      { id: "tk-1", title: "จ่ายบิล / เช็กยอดเงิน", date: t0, time: "18:00", quadrant: "ui", remindBefore: 15, done: false, alarmedAt: "" },
      { id: "tk-2", title: "วางแผนรายจ่ายสัปดาห์", date: t2, time: "09:00", quadrant: "i", remindBefore: 15, done: false, alarmedAt: "" },
      { id: "tk-3", title: "ไปรับพัสดุ", date: t0, time: "16:00", quadrant: "u", remindBefore: 10, done: false, alarmedAt: "" },
      { id: "tk-4", title: "จัดระเบียบหมวดหมู่บัญชี", date: t1, time: "20:00", quadrant: "s", remindBefore: 0, done: false, alarmedAt: "" },
    ];
  }
}

function createInitialState() {
  const today = todayISO();
  const year = Number(today.slice(0, 4));
  const periods = generate12MonthPeriods(year, 1);
  return {
    accounts: [
      { id: "cash", name: "กระเป๋าเงินสด", kind: "cash", opening: 0, color: "#d4b47e", icon: "💵", active: true, currency: "THB" },
      { id: "bank", name: "บัญชีธนาคาร", kind: "bank", opening: 0, color: "#6366f1", icon: "🏦", active: true, currency: "THB" },
    ],
    categories: buildDefaultCategories(),
    periods,
    transactions: [],
    budgets: [],
    goals: [],
    bills: [
      { id: "b1", title: "ค่าไฟฟ้าประจำเดือน", kind: "expense", amount: 95000, categoryId: "home-0", accountId: "bank", icon: "⚡" },
      { id: "b2", title: "ค่าน้ำประปา", kind: "expense", amount: 18000, categoryId: "home-1", accountId: "bank", icon: "💧" },
      { id: "b3", title: "ค่าอินเทอร์เน็ตบ้าน", kind: "expense", amount: 64000, categoryId: "home-2", accountId: "bank", icon: "🌐" },
      { id: "b4", title: "ค่าโทรศัพท์รายเดือน", kind: "expense", amount: 49900, categoryId: "home-3", accountId: "bank", icon: "📱" },
      { id: "b5", title: "ค่าเช่า / ผ่อนที่พัก", kind: "expense", amount: 650000, categoryId: "home-4", accountId: "bank", icon: "🏠" },
      { id: "b6", title: "เงินเดือนเข้า", kind: "income", amount: 2500000, categoryId: "income-0", accountId: "bank", icon: "💰" },
    ],
    settings: [
      { id: "initialized", value: "true" },
      { id: "salaryDay", value: "1" },
      { id: "updateMode", value: "auto" },
    ],
  };
}

let DB = createInitialState();
let UI = {
  view: "overview",
  periodId: "",
  calendarMonth: todayISO().slice(0, 7),
  selectedDate: todayISO(),
  searchQuery: "",
  kindFilter: "all",
  txDraft: { kind: "expense", date: todayISO(), accountId: "cash", toAccountId: "bank", categoryId: "food-0" },
  accDraftKind: "bank",
  budgetDraftCat: "food",
  goalDraftAcc: "",
  catDraftKind: "expense",
  catDraftParent: "food",
  catDraftEmoji: "🍲",
  catDraftMagic: "shabu",
  reorderCats: false,
  calendarTab: "schedule",
  taskDraft: { date: todayISO(), quadrant: "ui", remindBefore: 15 },
  updateState: {
    checking: false,
    downloading: false,
    progress: 0,
    statusMsg: "",
    errorMsg: "",
    latestTag: "",
    latestName: "",
    latestBody: "",
    apkUrl: "",
    apkName: "",
    apkSize: 0,
    htmlUrl: GITHUB_LATEST_URL,
    hasUpdate: false,
    checkedAt: "",
    autoTriggeredTag: "",
    bannerDismissedTag: "",
  },
};

function getSetting(id, fallback = "") {
  return DB.settings?.find((s) => s.id === id)?.value ?? fallback;
}
function setSetting(id, value) {
  if (!DB.settings) DB.settings = [];
  const row = DB.settings.find((s) => s.id === id);
  if (row) row.value = String(value);
  else DB.settings.push({ id, value: String(value) });
}

function saveDB() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(DB)); } catch (_) {}
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.periods) && parsed.periods.length) {
        DB = parsed;
      }
    }
  } catch (_) {}
  ensureCategoriesAndSchema();
  const today = todayISO();
  const matchPeriod = DB.periods.find((p) => today >= p.start && today <= p.end);
  UI.periodId = matchPeriod ? matchPeriod.id : DB.periods[0].id;
}

function getCurrentPeriod() {
  return DB.periods.find((p) => p.id === UI.periodId) || DB.periods[0];
}

function descendantIds(id) {
  const kids = DB.categories.filter((c) => c.parentId === id);
  return [id, ...kids.flatMap((k) => descendantIds(k.id))];
}

function getPeriodSummary(period) {
  const txs = DB.transactions.filter((t) => t.date >= period.start && t.date <= period.end);
  const income = txs.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const actual = DB.accounts.filter((a) => !isLiability(a)).reduce((s, a) => s + calcBalance(a, DB.transactions, period.end), 0);
  const debt = DB.accounts.filter(isLiability).reduce((s, a) => s + calcBalance(a, DB.transactions, period.end), 0);
  return { txs, income, expense, flow: income - expense, actual, debt };
}

function showToast(msg) {
  const c = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function renderTopAndSidebar() {
  const period = getCurrentPeriod();
  document.getElementById("periodSubtitle").textContent = `${period.name} (${thaiDate(period.start)} – ${thaiDate(period.end)})`;
  document.getElementById("topPeriodText").textContent = period.name;
  document.getElementById("txCountBadge").textContent = DB.transactions.length;

  const pulse = document.getElementById("accountsPulseList");
  pulse.innerHTML = DB.accounts
    .filter((a) => a.active !== false)
    .map((a) => {
      const bal = calcBalance(a, DB.transactions);
      const liab = isLiability(a);
      const val = liab ? -bal : bal;
      return `
        <div class="pulse-item" data-jump="accounts">
          <div class="pulse-left">
            <span class="dot ${liab ? "liability" : "asset"}"></span>
            <span class="pulse-name">${a.name}</span>
          </div>
          <span class="pulse-val ${val < 0 ? "neg" : ""}">${fmtCompactTHB(val)}</span>
        </div>
      `;
    })
    .join("");

  pulse.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", () => {
      switchView(el.getAttribute("data-jump"));
      closeDrawer();
    });
  });
}

function buildDailyTrendSVG(period, txs) {
  const start = new Date(period.start + "T12:00:00Z");
  const end = new Date(period.end + "T12:00:00Z");
  const days = [];
  for (let d = new Date(start); d <= end && days.length < 35; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const dayTxs = txs.filter((t) => t.date === iso);
    const inc = dayTxs.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0) / 100;
    const exp = dayTxs.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0) / 100;
    days.push({ iso, label: String(d.getUTCDate()), inc, exp });
  }
  const maxVal = Math.max(1000, ...days.map((d) => Math.max(d.inc, d.exp)));
  const W = 400, H = 215, padL = 48, padR = 10, padT = 16, padB = 26;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const slotW = plotW / Math.max(1, days.length);

  let grid = "";
  for (let i = 0; i <= 4; i++) {
    const v = (maxVal / 4) * i;
    const y = padT + plotH - (v / maxVal) * plotH;
    const lbl = v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : `${v.toFixed(0)}`;
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--grid-line)" stroke-dasharray="3 3" />`;
    grid += `<text x="${padL - 7}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11" font-weight="600">฿${lbl}</text>`;
  }

  const bw = Math.max(4, Math.min(9, slotW * 0.38));
  let bars = "";
  days.forEach((d, idx) => {
    const cx = padL + idx * slotW + slotW / 2;
    const ih = d.inc > 0 ? Math.max(5, (d.inc / maxVal) * plotH) : 0;
    const eh = d.exp > 0 ? Math.max(5, (d.exp / maxVal) * plotH) : 0;
    if (ih > 0) bars += `<rect x="${cx - bw - 0.8}" y="${padT + plotH - ih}" width="${bw}" height="${ih}" rx="2.5" fill="var(--green)" />`;
    if (eh > 0) bars += `<rect x="${cx + 0.8}" y="${padT + plotH - eh}" width="${bw}" height="${eh}" rx="2.5" fill="var(--red)" />`;
    if (idx % Math.ceil(days.length / 7) === 0 || idx === days.length - 1) {
      bars += `<text x="${cx}" y="${H - 6}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${d.label}</text>`;
    }
    bars += `<rect class="chart-hit" data-day="${d.iso}" data-inc="${d.inc}" data-exp="${d.exp}" x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH}" fill="transparent" style="cursor:pointer" />`;
  });

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${grid}${bars}</svg>`;
}

function buildDonutSVGFromItems(items) {
  const r = 40, cx = 54, cy = 54, circ = 2 * Math.PI * r;
  let offset = 0;
  const segs = items
    .map((c) => {
      const dash = (c.pct / 100) * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c.color}" stroke-width="12" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += dash;
      return seg;
    })
    .join("");
  return `<svg width="108" height="108" viewBox="0 0 108 108"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--ring-track)" stroke-width="12" />${segs}</svg>`;
}

function buildIncomeDonut(txs) {
  const incTxs = txs.filter((t) => t.kind === "income");
  const totalInc = incTxs.reduce((s, t) => s + t.amount, 0);
  const palette = ["#10b981", "#06b6d4", "#3b82f6", "#8b5cf6", "#f59e0b", "#22c55e"];
  const byCat = new Map();
  for (const t of incTxs) {
    const cat = DB.categories.find((c) => c.id === t.categoryId);
    const name = cat ? cat.name : "รายรับอื่น";
    byCat.set(name, (byCat.get(name) || 0) + t.amount);
  }
  const items = [...byCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amt], idx) => ({
      name,
      color: palette[idx % palette.length],
      amt,
      pct: totalInc > 0 ? Math.round((amt / totalInc) * 100) : 0,
    }));
  return { totalInc, items, svg: buildDonutSVGFromItems(items) };
}

function buildExpenseDonut(txs) {
  const parents = DB.categories.filter((c) => c.kind === "expense" && !c.parentId);
  const totalExp = txs.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const items = parents
    .map((p) => {
      const ids = descendantIds(p.id);
      const amt = txs.filter((t) => t.kind === "expense" && ids.includes(t.categoryId)).reduce((s, t) => s + t.amount, 0);
      return { name: p.name, color: p.color || "#6366f1", amt, pct: totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0 };
    })
    .filter((x) => x.amt > 0)
    .sort((a, b) => b.amt - a.amt);

  return { totalExp, items, svg: buildDonutSVGFromItems(items) };
}

function renderOverview() {
  const period = getCurrentPeriod();
  const s = getPeriodSummary(period);
  const saveRate = s.income > 0 ? Math.round((s.flow / s.income) * 100) : 0;
  const incDonut = buildIncomeDonut(s.txs);
  const expDonut = buildExpenseDonut(s.txs);
  const recentTxs = [...s.txs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  const curTheme = getSetting("theme", "dark");
  const hudImg = curTheme === "gundam-white" ? "assets/gundam-face-light.jpg" : "assets/gundam-face-dark.jpg";
  const pwrPct = Math.max(0, Math.min(100, saveRate));

  const u = UI.updateState;
  const showBanner = (u.hasUpdate && u.bannerDismissedTag !== u.latestTag) || u.downloading;

  return `
    ${
      showBanner
        ? `
      <div class="panel update-banner">
        <div class="toolbar-row">
          <div style="min-width:0;flex:1">
            <div class="panel-title">🚀 ${u.downloading ? `กำลังดาวน์โหลดอัปเดต ${escHtml(u.latestTag)} (${u.progress}%)` : `พบเวอร์ชันใหม่ ${escHtml(u.latestTag)}`}</div>
            <div class="panel-sub">${escHtml(u.statusMsg || `เวอร์ชันปัจจุบัน ${getInstalledVersionLabel()} • กดอัปเดตได้ทันทีโดยไม่ลบข้อมูล`)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${
              u.downloading
                ? `<button class="btn-secondary" data-jump="settings" type="button">ดูความคืบหน้า</button>`
                : `
                  <button class="btn-primary" id="bannerInstallBtn" type="button">⬇ อัปเดตทันที</button>
                  <button class="btn-secondary" data-jump="settings" type="button">⚙ ตั้งค่า</button>
                  <button class="btn-secondary" id="dismissUpdateBannerBtn" type="button">ภายหลัง</button>
                `
            }
          </div>
        </div>
        ${
          u.downloading
            ? `<div class="update-progress-track" style="margin-top:8px"><div class="update-progress-fill" style="width:${u.progress}%"></div></div>`
            : ""
        }
      </div>
    `
        : ""
    }

    <div class="gundam-hud-banner">
      <div class="gundam-portrait-box">
        <img class="hud-pilot-thumb" src="${hudImg}" alt="RX-00 Mobile Suit" />
        <div class="gundam-eye-flare"></div>
      </div>
      <div class="gundam-banner-body">
        <div class="gundam-banner-top">
          <div class="hud-telemetry-code"><span class="hud-led"></span>RX-00 // MOBILE SUIT</div>
          <div class="hud-telemetry-code" style="color:var(--hud-red)"><span class="hud-led red"></span>ONLINE</div>
        </div>
        <div class="gundam-banner-title">${period.name} &bull; ${fmtTHB(s.flow, true)}</div>
        <div class="gundam-pwr-row">
          <div class="gundam-pwr-meta">
            <span>ENERGY RESERVE</span>
            <span style="color:var(--hud-gold)">${saveRate >= 0 ? `PWR ${pwrPct}%` : "LOW PWR"}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pwrPct}%"></div></div>
        </div>
      </div>
    </div>

    ${
      DB.transactions.length === 0
        ? `
      <div class="panel" style="border-color:var(--accent-indigo);background:var(--bg-surface)">
        <div class="toolbar-row">
          <div>
            <div class="panel-title">เริ่มต้นใช้งาน รายรับ รายจ่าย Lite</div>
            <div class="panel-sub">จดรายการแรก, ใช้บิลประจำ (ค่าน้ำ/ค่าไฟ/เงินเดือน) หรือนำเข้า JSON เดิมได้เลย</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn-primary" id="emptyAddBtn" type="button">+ จดรายการแรก</button>
            <button class="btn-secondary" id="loadDemoQuickBtn" type="button">✨ โหลดข้อมูลตัวอย่าง</button>
            <button class="btn-secondary" data-jump="bills" type="button">⚡ บิลประจำ</button>
          </div>
        </div>
      </div>
    `
        : ""
    }

    <div class="kpi-grid">
      <button type="button" class="kpi-card clickable" data-kpi-sum="income">
        <div class="kpi-top">
          <div class="kpi-label"><span class="kpi-icon green">↙</span> รายรับ</div>
          <span class="pill green">เงินเข้า</span>
        </div>
        <div class="kpi-value">${fmtTHB(s.income)}</div>
        <div class="kpi-foot">${s.txs.filter((t) => t.kind === "income").length} รายการ &bull; แตะดูสรุป</div>
      </button>

      <button type="button" class="kpi-card clickable" data-kpi-sum="expense">
        <div class="kpi-top">
          <div class="kpi-label"><span class="kpi-icon red">↗</span> รายจ่าย</div>
          <span class="pill red">เงินออก</span>
        </div>
        <div class="kpi-value">${fmtTHB(s.expense)}</div>
        <div class="kpi-foot">${s.txs.filter((t) => t.kind === "expense").length} รายการ &bull; แตะดูสรุป</div>
      </button>

      <button type="button" class="kpi-card clickable" data-kpi-sum="flow">
        <div class="kpi-top">
          <div class="kpi-label"><span class="kpi-icon violet">◈</span> คงเหลือสุทธิ</div>
          <span class="pill ${s.flow >= 0 ? "green" : "red"}">${s.income > 0 ? `ออม ${saveRate}%` : "รอบนี้"}</span>
        </div>
        <div class="kpi-value" style="color:${s.flow >= 0 ? "var(--text-primary)" : "var(--red)"}">${fmtTHB(s.flow, true)}</div>
        <div class="kpi-foot">รายรับหักรายจ่าย &bull; แตะดูสรุป</div>
      </button>

      <button type="button" class="kpi-card clickable" data-kpi-sum="accounts">
        <div class="kpi-top">
          <div class="kpi-label"><span class="kpi-icon blue">🏛</span> เงินใช้ได้จริง</div>
          <span class="pill ${s.debt > 0 ? "amber" : "blue"}">${s.debt > 0 ? `หนี้ ${fmtCompactTHB(s.debt)}` : "ปลอดหนี้"}</span>
        </div>
        <div class="kpi-value">${fmtTHB(s.actual)}</div>
        <div class="kpi-foot">เงินสด+ธนาคาร &bull; แตะดูสรุป</div>
      </button>
    </div>

    <div class="charts-grid">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">รายรับ-รายจ่ายรายวัน</div>
            <div class="panel-sub">${period.name} (${thaiDate(period.start)} – ${thaiDate(period.end)})</div>
          </div>
          <div class="legend-row">
            <span class="legend-item"><span class="legend-dot" style="background:#10b981"></span>รับ</span>
            <span class="legend-item"><span class="legend-dot" style="background:#f43f5e"></span>จ่าย</span>
          </div>
        </div>
        <div class="chart-wrap" id="dailyChartWrap">
          ${buildDailyTrendSVG(period, s.txs)}
          <div class="chart-tooltip" id="chartTooltip"></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">สัดส่วนรายรับ &amp; รายจ่าย</div>
            <div class="panel-sub">เปรียบเทียบแหล่งรายได้และหมวดค่าใช้จ่าย</div>
          </div>
          <button class="btn-secondary" data-jump="budgets" type="button">ตั้งงบ</button>
        </div>

        <div class="donut-pair-grid">
          <div class="donut-card-col">
            <div class="donut-col-head">สัดส่วนรายรับ</div>
            <div class="donut-svg-wrap">
              ${incDonut.svg}
              <div class="donut-center">
                <small>รับรวม</small>
                <strong>${fmtCompactTHB(incDonut.totalInc)}</strong>
              </div>
            </div>
            <div class="cat-list">
              ${
                incDonut.items.length
                  ? incDonut.items
                      .slice(0, 4)
                      .map(
                        (c) => `
                    <div class="cat-item">
                      <div class="cat-left"><span class="dot" style="background:${c.color}"></span><span class="cat-name">${c.name}</span></div>
                      <span class="cat-pct">${c.pct}%</span>
                    </div>
                  `
                      )
                      .join("")
                  : `<div class="panel-sub" style="text-align:center">ยังไม่มีรายรับ</div>`
              }
            </div>
          </div>

          <div class="donut-card-col">
            <div class="donut-col-head">สัดส่วนรายจ่าย</div>
            <div class="donut-svg-wrap">
              ${expDonut.svg}
              <div class="donut-center">
                <small>จ่ายรวม</small>
                <strong>${fmtCompactTHB(expDonut.totalExp)}</strong>
              </div>
            </div>
            <div class="cat-list">
              ${
                expDonut.items.length
                  ? expDonut.items
                      .slice(0, 4)
                      .map(
                        (c) => `
                    <div class="cat-item">
                      <div class="cat-left"><span class="dot" style="background:${c.color}"></span><span class="cat-name">${c.name}</span></div>
                      <span class="cat-pct">${c.pct}%</span>
                    </div>
                  `
                      )
                      .join("")
                  : `<div class="panel-sub" style="text-align:center">ยังไม่มีรายจ่าย</div>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bottom-grid">
      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">บิลประจำด่วน (กดบันทึกทันที)</div>
            <div class="panel-sub">ค่าน้ำ ค่าไฟ ค่าเน็ต เงินเดือน</div>
          </div>
          <button class="btn-secondary" data-jump="bills" type="button">จัดการ</button>
        </div>
        <div class="preset-grid-2">
          ${DB.bills
            .slice(0, 4)
            .map(
              (b) => `
            <button type="button" class="preset-card" data-run-bill="${b.id}">
              <span class="p-icon">${renderIconHtml(b.magicIcon || "bills", b.icon || "⚡", 22)}</span>
              <span class="p-title">${b.title}</span>
              <span class="p-sub" style="color:${b.kind === "income" ? "var(--green)" : "var(--red)"}">${b.kind === "income" ? "+" : "-"}${fmtTHB(b.amount)}</span>
            </button>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">รายการล่าสุดในรอบนี้</div>
            <div class="panel-sub">แตะรายการเพื่อแก้ไขหรือลบ</div>
          </div>
          <button class="btn-secondary" data-jump="transactions" type="button">ดูทั้งหมด</button>
        </div>
        <div class="ledger-list">
          ${
            recentTxs.length
              ? recentTxs.map((t) => renderTxRow(t)).join("")
              : `<div class="panel-sub" style="padding:18px 0;text-align:center">ยังไม่มีรายการในรอบนี้</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderTxRow(t) {
  const acc = DB.accounts.find((a) => a.id === t.accountId);
  const toAcc = t.toAccountId ? DB.accounts.find((a) => a.id === t.toAccountId) : null;
  const cat = DB.categories.find((c) => c.id === t.categoryId);
  const dirClass = t.kind === "income" ? "in" : t.kind === "transfer" ? "tr" : "out";
  const dirIcon =
    t.kind === "transfer"
      ? renderIconHtml("debt", "⇄", 18)
      : cat
      ? renderCatIcon(cat, 20)
      : renderIconHtml(t.kind === "income" ? "income" : "shopping", t.kind === "income" ? "↙" : "↗", 18);
  const label = t.title || (t.kind === "transfer" ? `โอนไป ${toAcc ? toAcc.name : ""}` : cat ? cat.name : "รายการ");
  const sub =
    t.kind === "transfer"
      ? `${thaiDate(t.date)} • ${acc ? acc.name : ""} → ${toAcc ? toAcc.name : ""}`
      : `${thaiDate(t.date)} • ${acc ? acc.name : ""}${cat ? " • " + cat.name : ""}`;
  const amtText = t.kind === "income" ? fmtTHB(t.amount, true) : t.kind === "transfer" ? fmtTHB(t.amount) : `-${fmtTHB(t.amount)}`;

  return `
    <div class="ledger-row clickable" data-edit-tx="${t.id}">
      <div class="ledger-left">
        <div class="tx-dir ${dirClass}">${dirIcon}</div>
        <div style="min-width:0">
          <div class="tx-merchant">${label}</div>
          <div class="tx-meta">${sub}</div>
        </div>
      </div>
      <div class="ledger-right">
        <div class="tx-amount ${dirClass}">${amtText}</div>
      </div>
    </div>
  `;
}

function buildMonthDays(year, monthIndex) {
  const first = new Date(year, monthIndex, 1, 12);
  const startDow = first.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12).getDate();
  const ym = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  const byDate = new Map();
  for (const tx of DB.transactions) {
    if (tx.date.startsWith(ym)) {
      if (!byDate.has(tx.date)) byDate.set(tx.date, []);
      byDate.get(tx.date).push(tx);
    }
  }
  const liquid = DB.accounts.filter((a) => !isLiability(a));
  const cells = Array.from({ length: startDow }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${ym}-${String(day).padStart(2, "0")}`;
    const txs = byDate.get(date) || [];
    const income = txs.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
    const available = liquid.reduce((s, a) => s + calcBalance(a, DB.transactions, date), 0);
    cells.push({ date, day, income, expense, available, txs });
  }
  return cells;
}

const TASK_QUADRANTS = [
  { id: "ui", label: "สำคัญและเร่งด่วน", icon: "🔥", color: "#e11d48", pillClass: "q-ui" },
  { id: "i", label: "สำคัญ", icon: "📅", color: "#2563eb", pillClass: "q-i" },
  { id: "u", label: "เร่งด่วน", icon: "⚡", color: "#d97706", pillClass: "q-u" },
  { id: "s", label: "สักวันหนึ่ง", icon: "☰", color: "#64748b", pillClass: "q-s" },
];

function getYearStats() {
  const now = new Date();
  const y = now.getFullYear();
  const start = new Date(y, 0, 1);
  const end = new Date(y + 1, 0, 1);
  const totalDays = Math.round((end - start) / 86400000);
  const passedDays = Math.max(1, Math.floor((now - start) / 86400000) + 1);
  const pct = Math.min(100, Math.round((passedDays / totalDays) * 100));
  const leftDays = Math.max(0, totalDays - passedDays);
  const dateLabel = new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "short" }).format(now);
  const timeLabel = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} น.`;
  return { y, pct, leftDays, dateLabel, timeLabel };
}

function renderTaskItemRow(t) {
  const q = TASK_QUADRANTS.find((x) => x.id === t.quadrant) || TASK_QUADRANTS[0];
  return `
    <div class="matrix-task-item" data-edit-task="${t.id}">
      <button type="button" class="task-check ${t.done ? "checked" : ""}" data-toggle-task="${t.id}" aria-label="ทำเครื่องหมายเสร็จ">
        ${t.done ? "✓" : ""}
      </button>
      <div style="min-width:0;flex:1">
        <div style="font-weight:600;${t.done ? "text-decoration:line-through;opacity:0.5" : ""}">${t.title}</div>
        <div class="task-meta-time">${thaiDate(t.date)} &bull; ${t.time || "09:00"} น. ${t.remindBefore > 0 ? `• ⏰ ก่อน ${t.remindBefore} นาที` : "• ⏰ ตรงเวลา"}</div>
      </div>
      <span class="pill" style="background:${q.color}22;color:${q.color}">${q.icon}</span>
    </div>
  `;
}

function renderCalendarView() {
  const ys = getYearStats();
  const y = Number(UI.calendarMonth.slice(0, 4));
  const m = Number(UI.calendarMonth.slice(5, 7)) - 1;
  const monthLabel = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" }).format(new Date(y, m, 1, 12));
  const cells = buildMonthDays(y, m);
  const todayStr = todayISO();
  const selected = cells.find((c) => c && c.date === UI.selectedDate);
  const dayTasks = (DB.tasks || []).filter((t) => t.date === UI.selectedDate).sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  let bodyHtml = "";
  if (UI.calendarTab === "matrix") {
    const base = new Date(UI.selectedDate + "T12:00:00Z");
    const dow = base.getUTCDay();
    const weekStart = addDaysISO(UI.selectedDate, -dow);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(weekStart, i);
      const tasks = (DB.tasks || []).filter((t) => t.date === iso);
      return { iso, dayNum: Number(iso.slice(8)), label: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"][i], tasks };
    });

    bodyHtml = `
      <div class="panel">
        <div class="toolbar-row">
          <div>
            <div class="panel-title">สัปดาห์นี้ (${thaiDate(weekDays[0].iso)} – ${thaiDate(weekDays[6].iso)})</div>
            <div class="panel-sub">แตะวันเพื่อดูหรือเพิ่มงานด่วน</div>
          </div>
          <button type="button" class="btn-primary" id="addTaskQuickBtn">+ เพิ่มงาน</button>
        </div>
        <div class="week-strip">
          ${weekDays
            .map(
              (w) => `
            <button type="button" class="week-day-box ${w.iso === todayStr ? "today" : ""} ${w.iso === UI.selectedDate ? "selected" : ""}" data-cal-date="${w.iso}">
              <span style="font-size:10px;color:var(--text-muted)">${w.label}</span>
              <span class="cal-day-badge" style="width:22px;height:22px;font-size:11.5px;${w.iso === todayStr ? "background:var(--accent-indigo);color:#fff" : ""}">${w.dayNum}</span>
              <div class="task-pills-col">
                ${w.tasks
                  .slice(0, 2)
                  .map((t) => {
                    const q = TASK_QUADRANTS.find((x) => x.id === t.quadrant) || TASK_QUADRANTS[0];
                    return `<div class="task-cal-pill ${q.pillClass} ${t.done ? "done" : ""}">${t.title}</div>`;
                  })
                  .join("")}
                ${w.tasks.length > 2 ? `<div class="cal-count">+${w.tasks.length - 2}</div>` : ""}
              </div>
            </button>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="matrix-grid">
        ${TASK_QUADRANTS.map((q) => {
          const items = (DB.tasks || []).filter((t) => t.quadrant === q.id).sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
          return `
            <div class="matrix-card">
              <div class="matrix-head">
                <div class="matrix-title" style="color:${q.color}">${q.icon} ${q.label}</div>
                <span class="matrix-badge" style="background:${q.color}">${items.filter((x) => !x.done).length}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${
                  items.length
                    ? items
                        .slice(0, 4)
                        .map(
                          (t) => `
                      <div class="matrix-task-item" data-edit-task="${t.id}">
                        <button type="button" class="task-check ${t.done ? "checked" : ""}" data-toggle-task="${t.id}">${t.done ? "✓" : ""}</button>
                        <div style="min-width:0;flex:1">
                          <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${t.done ? "text-decoration:line-through;opacity:0.5" : ""}">${t.title}</div>
                          <div class="task-meta-time">${t.time || ""} น. &bull; ${thaiDate(t.date)}</div>
                        </div>
                      </div>
                    `
                        )
                        .join("")
                    : `<div class="panel-sub" style="padding:12px 0;text-align:center">ว่าง</div>`
                }
                ${items.length > 4 ? `<div class="panel-sub" style="text-align:center">+${items.length - 4} รายการ</div>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else {
    const isSchedule = UI.calendarTab === "schedule";
    bodyHtml = `
      <div class="panel">
        <div class="cal-header-top">
          <div>
            <div class="panel-title">${isSchedule ? "ปฏิทินตารางงาน" : "ปฏิทินการใช้เงิน"}</div>
            <div class="panel-sub">${isSchedule ? "แตะวันเพื่อดูนัดหมายและตั้งปลุกแจ้งเตือน" : "ยอดตามรายการที่บันทึกจริง • ไม่ใช่การพยากรณ์"}</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="btn-secondary" id="calTodayBtn" type="button">วันนี้</button>
            ${isSchedule ? `<button class="btn-primary" id="addTaskQuickBtn" type="button">+ เพิ่มงาน</button>` : ""}
          </div>
        </div>

        <div class="cal-month-bar">
          <button class="cal-circle-btn" id="calPrevBtn" type="button">◀</button>
          <strong style="font-size:15px">${monthLabel}</strong>
          <button class="cal-circle-btn" id="calNextBtn" type="button">▶</button>
        </div>

        <div class="cal-weekdays">
          <div>อา.</div><div>จ.</div><div>อ.</div><div>พ.</div><div>พฤ.</div><div>ศ.</div><div>ส.</div>
        </div>
        <div class="cal-grid">
          ${cells
            .map((c) => {
              if (!c) return `<div class="cal-cell empty"></div>`;
              const isSel = c.date === UI.selectedDate;
              const isToday = c.date === todayStr;
              if (isSchedule) {
                const tasks = (DB.tasks || []).filter((t) => t.date === c.date);
                return `
                  <button type="button" class="cal-cell ${isSel ? "selected" : ""} ${isToday ? "today" : ""}" data-cal-date="${c.date}">
                    <div class="cal-day-badge">${c.day}</div>
                    ${
                      tasks.length
                        ? `<div class="task-pills-col">
                            ${tasks
                              .slice(0, 2)
                              .map((t) => {
                                const q = TASK_QUADRANTS.find((x) => x.id === t.quadrant) || TASK_QUADRANTS[0];
                                return `<div class="task-cal-pill ${q.pillClass} ${t.done ? "done" : ""}">${t.title}</div>`;
                              })
                              .join("")}
                            ${tasks.length > 2 ? `<div class="cal-count">+${tasks.length - 2}</div>` : ""}
                          </div>`
                        : `<div class="cal-empty-dash">-</div>`
                    }
                  </button>
                `;
              }
              const isDef = c.expense > c.income && c.expense > 0;
              const hasTx = c.txs.length > 0;
              return `
                <button type="button" class="cal-cell ${isSel ? "selected" : ""} ${isToday ? "today" : ""} ${isDef ? "deficit" : ""}" data-cal-date="${c.date}">
                  <div class="cal-day-badge">${c.day}</div>
                  ${
                    hasTx
                      ? `<div class="cal-figures">
                          ${c.expense > 0 ? `<div class="cal-out">-${fmtCalNum(c.expense)}</div>` : ""}
                          ${c.income > 0 ? `<div class="cal-in">+${fmtCalNum(c.income)}</div>` : ""}
                          <div class="cal-count">${c.txs.length} รายการ</div>
                        </div>`
                      : `<div class="cal-empty-dash">-</div>`
                  }
                </button>
              `;
            })
            .join("")}
        </div>
      </div>

      ${
        isSchedule
          ? `
        <div class="panel">
          <div class="toolbar-row">
            <div>
              <div class="panel-title">ตารางงานวันที่ ${UI.selectedDate ? thaiDate(UI.selectedDate, false) : "-"}</div>
              <div class="panel-sub">${dayTasks.length} นัดหมาย &bull; มีเสียงปลุกแจ้งเตือนก่อนถึงเวลา</div>
            </div>
            <button class="btn-primary" id="addTaskOnDateBtn" type="button">+ เพิ่มงานวันนี้</button>
          </div>
          <div class="ledger-list">
            ${dayTasks.length ? dayTasks.map(renderTaskItemRow).join("") : `<div class="panel-sub" style="padding:14px 0;text-align:center">ไม่มีตารางงานในวันนี้</div>`}
          </div>
        </div>
      `
          : `
        <div class="panel">
          <div class="toolbar-row">
            <div>
              <div class="panel-title">วันที่ ${UI.selectedDate ? thaiDate(UI.selectedDate, false) : "-"}</div>
              <div class="panel-sub">${selected ? `เงินคงเหลือสะสม ณ วันนี้ ${fmtTHB(selected.available)}` : "เลือกวันบนปฏิทิน"}</div>
            </div>
            <button class="btn-primary" id="addOnSelectedDateBtn" type="button">+ เพิ่มรายการวันนี้</button>
          </div>
          <div class="ledger-list">
            ${selected && selected.txs.length ? selected.txs.map((t) => renderTxRow(t)).join("") : `<div class="panel-sub" style="padding:14px 0;text-align:center">ไม่มีรายการในวันนี้</div>`}
          </div>
        </div>
      `
      }
    `;
  }

  return `
    <div class="planner-hero">
      <div class="planner-date-lbl">${ys.dateLabel}</div>
      <div class="planner-clock" id="liveClockText">${ys.timeLabel}</div>
      <div class="year-progress-card">
        <div class="yp-row"><span>${ys.y}</span><span>${ys.pct}%</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${ys.pct}%;background:var(--accent-indigo)"></div></div>
        <div class="yp-sub"><span>ผ่านไปแล้ว ${ys.pct}% ของปี</span><span>เหลืออีก ${ys.leftDays} วัน</span></div>
      </div>
    </div>

    <div class="seg-3">
      <button type="button" class="seg-btn ${UI.calendarTab === "money" ? "active" : ""}" data-caltab="money">💰 ปฏิทินการเงิน</button>
      <button type="button" class="seg-btn ${UI.calendarTab === "schedule" ? "active" : ""}" data-caltab="schedule">📅 ตารางงาน</button>
      <button type="button" class="seg-btn ${UI.calendarTab === "matrix" ? "active" : ""}" data-caltab="matrix">⊞ เมทริกซ์</button>
    </div>

    ${bodyHtml}
  `;
}

function renderTransactionsView() {
  const q = UI.searchQuery.toLowerCase();
  const rows = [...DB.transactions]
    .filter((t) => {
      if (UI.kindFilter !== "all" && t.kind !== UI.kindFilter) return false;
      if (!q) return true;
      const acc = DB.accounts.find((a) => a.id === t.accountId)?.name || "";
      const cat = DB.categories.find((c) => c.id === t.categoryId)?.name || "";
      return (t.title || "").toLowerCase().includes(q) || (t.note || "").toLowerCase().includes(q) || acc.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return `
    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">รายการทั้งหมด (${rows.length})</div>
          <div class="panel-sub">แตะรายการเพื่อแก้ไขหรือลบ</div>
        </div>
      </div>
      <div class="seg-3" style="grid-template-columns:repeat(4,1fr)">
        <button type="button" class="seg-btn ${UI.kindFilter === "all" ? "active" : ""}" data-kfilter="all">ทั้งหมด</button>
        <button type="button" class="seg-btn ${UI.kindFilter === "expense" ? "active" : ""}" data-kfilter="expense">รายจ่าย</button>
        <button type="button" class="seg-btn ${UI.kindFilter === "income" ? "active" : ""}" data-kfilter="income">รายรับ</button>
        <button type="button" class="seg-btn ${UI.kindFilter === "transfer" ? "active" : ""}" data-kfilter="transfer">โอนเงิน</button>
      </div>
      <input class="search-input" id="txSearchInput" type="search" placeholder="ค้นหาชื่อรายการ, หมวดหมู่, บัญชี..." value="${UI.searchQuery}" />
      <div class="ledger-list">
        ${rows.length ? rows.map((t) => renderTxRow(t)).join("") : `<div class="panel-sub" style="padding:20px;text-align:center">ไม่พบรายการ</div>`}
      </div>
    </div>
  `;
}

function renderBillsView() {
  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">บิลประจำ &amp; รายการด่วน (ค่าน้ำ ค่าไฟ ค่าเน็ต)</div>
          <div class="panel-sub">แตะที่การ์ดเพื่อบันทึกรายการลงสมุดบัญชีวันนี้ทันที 1 คลิก</div>
        </div>
      </div>
      <div class="preset-grid-2">
        ${DB.bills
          .map((b) => {
            const acc = DB.accounts.find((a) => a.id === b.accountId);
            return `
              <div class="preset-card" style="gap:6px">
                <div style="display:flex;justify-content:space-between;width:100%;align-items:center">
                  <span class="p-icon">${renderIconHtml(b.magicIcon || "bills", b.icon || "⚡", 24)}</span>
                  <button type="button" class="btn-secondary" data-del-bill="${b.id}" style="padding:2px 7px;font-size:11px">ลบ</button>
                </div>
                <div class="p-title">${b.title}</div>
                <div class="p-sub">${acc ? acc.name : ""} &bull; ${b.kind === "income" ? "+" : "-"}${fmtTHB(b.amount)}</div>
                <button type="button" class="btn-primary" data-run-bill="${b.id}" style="width:100%;margin-top:4px">บันทึกวันนี้ทันที</button>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">สร้างบิลประจำใหม่</div>
          <div class="panel-sub">เพิ่มค่าใช้จ่ายหรือรายรับที่เกิดขึ้นซ้ำทุกเดือน</div>
        </div>
      </div>
      <form id="billForm" class="modal-form">
        <div class="form-row">
          <label>
            <span>ชื่อบิล / รายการ</span>
            <input type="text" id="billTitle" placeholder="เช่น ค่าส่วนกลาง, Netflix" required />
          </label>
          <label>
            <span>จำนวนเงิน (บาท)</span>
            <input type="number" id="billAmount" step="0.01" min="0.01" inputmode="decimal" required />
          </label>
        </div>
        <div class="modal-actions">
          <button type="submit" class="btn-primary">+ เพิ่มบิลประจำ</button>
        </div>
      </form>
    </div>
  `;
}

function renderBudgetsView() {
  const period = getCurrentPeriod();
  const s = getPeriodSummary(period);
  const draftCat = DB.categories.find((c) => c.id === UI.budgetDraftCat) || DB.categories.find((c) => c.kind === "expense");
  const savingAccounts = DB.accounts.filter((a) => a.kind === "saving");
  if (!UI.goalDraftAcc && savingAccounts.length) UI.goalDraftAcc = savingAccounts[0].id;
  const draftGoalAcc = savingAccounts.find((a) => a.id === UI.goalDraftAcc) || savingAccounts[0];

  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">งบประมาณรายหมวด (${period.name})</div>
          <div class="panel-sub">ควบคุมค่าใช้จ่ายแต่ละหมวดหมู่ไม่ให้บานปลาย</div>
        </div>
      </div>
      <form id="budgetForm" class="modal-form">
        <div class="form-row">
          <button type="button" class="picker-trigger full" id="budgetCatPickBtn">
            <span>${draftCat ? `${draftCat.icon} ${draftCat.name}` : "เลือกหมวด"}</span>
            <span class="caret">▾</span>
          </button>
          <input type="number" id="budgetAmtInput" min="1" step="1" inputmode="decimal" placeholder="งบ (บาท) เช่น 4000" required />
        </div>
        <div class="modal-actions">
          <button type="submit" class="btn-primary">บันทึกงบประมาณ</button>
        </div>
      </form>

      <div class="account-card-list">
        ${
          DB.budgets
            .filter((b) => b.periodId === period.id)
            .map((b) => {
              const cat = DB.categories.find((c) => c.id === b.categoryId);
              const ids = descendantIds(b.categoryId);
              const spent = s.txs.filter((t) => t.kind === "expense" && ids.includes(t.categoryId)).reduce((sum, t) => sum + t.amount, 0);
              const pct = Math.min(100, Math.round((spent / b.amount) * 100));
              const color = pct >= 100 ? "#f43f5e" : pct >= 80 ? "#f59e0b" : "#10b981";
              return `
                <div class="account-row" style="flex-direction:column;align-items:stretch;gap:8px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>${cat ? `${cat.icon} ${cat.name}` : b.categoryId}</strong>
                    <div style="display:flex;align-items:center;gap:8px">
                      <span style="font-size:12px">${fmtTHB(spent)} / ${fmtTHB(b.amount)} (${pct}%)</span>
                      <button type="button" class="btn-secondary" data-del-budget="${b.id}" style="padding:4px 8px">ลบ</button>
                    </div>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${color}"></div></div>
                </div>
              `;
            })
            .join("") || `<div class="panel-sub">ยังไม่ได้ตั้งงบประมาณในรอบนี้</div>`
        }
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">เป้าหมายเงินออม</div>
          <div class="panel-sub">ผูกกับบัญชีประเภท "บัญชีเงินออม"</div>
        </div>
      </div>
      ${
        savingAccounts.length
          ? `
        <form id="goalForm" class="modal-form">
          <div class="form-row">
            <input type="text" id="goalNameInput" placeholder="ชื่อเป้าหมาย เช่น เงินสำรอง" required />
            <input type="number" id="goalTargetInput" min="1" inputmode="decimal" placeholder="เป้าหมาย (บาท)" required />
          </div>
          <div class="modal-actions" style="justify-content:space-between">
            <span style="font-size:12px;color:var(--text-secondary)">บัญชี: ${draftGoalAcc ? draftGoalAcc.name : ""}</span>
            <button type="submit" class="btn-primary">+ เพิ่มเป้าหมาย</button>
          </div>
        </form>
      `
          : `<div class="panel-sub">ยังไม่มีบัญชีเงินออม — สร้างได้ที่เมนู "บัญชีและหนี้สิน"</div>`
      }
      <div class="account-card-list">
        ${DB.goals
          .map((g) => {
            const acc = DB.accounts.find((a) => a.id === g.accountId);
            const cur = acc ? Math.max(0, calcBalance(acc, DB.transactions)) : 0;
            const pct = Math.min(100, Math.round((cur / g.target) * 100));
            return `
              <div class="account-row" style="flex-direction:column;align-items:stretch;gap:8px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>🐷 ${g.name}</strong>
                  <div style="display:flex;gap:8px;align-items:center">
                    <span style="font-size:12px">${fmtTHB(cur)} / ${fmtTHB(g.target)} (${pct}%)</span>
                    <button type="button" class="btn-secondary" data-del-goal="${g.id}" style="padding:4px 8px">ลบ</button>
                  </div>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:#6366f1"></div></div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderAccountsView() {
  const assets = DB.accounts.filter((a) => !isLiability(a));
  const debts = DB.accounts.filter((a) => isLiability(a));
  const totalAssets = assets.reduce((s, a) => s + calcBalance(a, DB.transactions), 0);
  const totalDebts = debts.reduce((s, a) => s + calcBalance(a, DB.transactions), 0);

  const renderRow = (a) => {
    const bal = calcBalance(a, DB.transactions);
    const liab = isLiability(a);
    const meta = ACCOUNT_KINDS.find((k) => k.kind === a.kind);
    return `
      <div class="account-row clickable" data-edit-acc="${a.id}">
        <div class="acc-left">
          <div class="acc-badge-icon">${renderAccIcon(a, 24)}</div>
          <div style="min-width:0">
            <div class="acc-title">${a.name}</div>
            <div class="acc-sub">${meta?.label || a.kind} &bull; ยกมา ${fmtTHB(a.opening)}</div>
          </div>
        </div>
        <div class="acc-right">
          <div class="acc-bal ${liab && bal > 0 ? "neg" : ""}">${liab ? `หนี้ ${fmtTHB(bal)}` : fmtTHB(bal)}</div>
          ${liab ? `<button type="button" class="btn-secondary" data-pay-debt="${a.id}" style="padding:5px 9px;font-size:11px">จ่ายหนี้</button>` : ""}
        </div>
      </div>
    `;
  };

  return `
    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">บัญชีที่มีเงิน (สินทรัพย์ ${assets.length})</div>
          <div class="panel-sub">ใช้สำหรับรับ-จ่ายประจำวัน &bull; รวม ${fmtTHB(totalAssets)}</div>
        </div>
        <button class="btn-primary" id="openAddAccBtn" type="button">+ เพิ่มบัญชี</button>
      </div>
      <div class="account-card-list">
        ${assets.length ? assets.map(renderRow).join("") : `<div class="panel-sub">ยังไม่มีบัญชีสินทรัพย์</div>`}
      </div>
    </div>

    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">บัญชีหนี้สินและบัตรเครดิต (${debts.length})</div>
          <div class="panel-sub">แยกจากบัญชีรับ-จ่ายปกติ &bull; หนี้รวม ${fmtTHB(totalDebts)}</div>
        </div>
        <button class="btn-secondary" id="openAddDebtBtn" type="button">+ เพิ่มหนี้สิน</button>
      </div>
      <div class="account-card-list">
        ${debts.length ? debts.map(renderRow).join("") : `<div class="panel-sub">ไม่มีบัญชีหนี้สินในขณะนี้</div>`}
      </div>
    </div>
  `;
}

function renderPeriodsView() {
  const parents = DB.categories.filter((c) => !c.parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
  return `
    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">รอบบัญชี (${DB.periods.length} รอบ)</div>
          <div class="panel-sub">ตั้งพรีเซต 12 เดือนตามวันเงินเดือนออก หรือแก้ไขวันคร่อมเดือน</div>
        </div>
        <button class="btn-primary" id="managePeriodsBtn" type="button">🗓 จัดการพรีเซต 12 เดือน</button>
      </div>
      <div class="preset-grid-2">
        ${DB.periods
          .map((p) => {
            const active = p.id === UI.periodId;
            return `
              <div class="preset-card ${active ? "active" : ""}" style="gap:5px">
                <div class="p-title">${p.name}</div>
                <div class="p-sub">${thaiDate(p.start)} – ${thaiDate(p.end)}</div>
                <div style="display:flex;gap:6px;margin-top:4px;width:100%">
                  <button type="button" class="btn-secondary" data-use-period="${p.id}" style="flex:1;padding:5px">${active ? "✓ ใช้อยู่" : "เลือก"}</button>
                  <button type="button" class="btn-secondary" data-edit-period="${p.id}" style="padding:5px 9px">✎</button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>

    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">หมวดหมู่รายรับ-รายจ่าย</div>
          <div class="panel-sub">${UI.reorderCats ? "โหมดจัดเรียง: กด ◀ ▶ เพื่อย้ายตำแหน่ง แล้วกดเสร็จสิ้น" : "แตะหมวดหมู่เพื่อแก้ไขชื่อ/ไอคอน • กดค้างเพื่อจัดเรียงลำดับ"}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="${UI.reorderCats ? "btn-primary" : "btn-secondary"}" id="toggleReorderCatBtn" type="button">${UI.reorderCats ? "✓ เสร็จสิ้น" : "⇅ จัดเรียง"}</button>
          <button class="btn-primary" id="openAddCatBtn" type="button">+ เพิ่มหมวดหมู่</button>
        </div>
      </div>
      ${parents
        .map((p) => {
          const kids = DB.categories.filter((c) => c.parentId === p.id).sort((a, b) => (a.order || 0) - (b.order || 0));
          const list = kids.length ? kids : [p];
          return `
            <div>
              <div class="cat-group-title" style="display:flex;align-items:center;gap:6px">${renderCatIcon(p, 16)} <span>${p.name} (${p.kind === "income" ? "รายรับ" : "รายจ่าย"})</span></div>
              <div class="preset-grid-3">
                ${list
                  .map(
                    (c, idx) => `
                  <div class="preset-card cat-card-wrap ${UI.reorderCats ? "reordering" : ""}" data-cat-card="${c.id}" style="padding:9px 8px">
                    <span class="p-icon">${renderCatIcon(c, 24)}</span>
                    <span class="p-title">${c.name}</span>
                    ${
                      UI.reorderCats
                        ? `<div class="reorder-controls">
                            <button type="button" class="reorder-btn" data-move-cat="${c.id}" data-dir="-1" ${idx === 0 ? "disabled" : ""}>◀</button>
                            <button type="button" class="reorder-btn" data-move-cat="${c.id}" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>▶</button>
                          </div>`
                        : `<span class="p-sub">แตะแก้ไข</span>`
                    }
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderBackupView() {
  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">สำรองและกู้คืนข้อมูล</div>
          <div class="panel-sub">รองรับไฟล์สำรอง JSON จาก WitchyLedger 0.6.16 และส่งออก CSV เปิดใน Excel</div>
        </div>
      </div>
      <div class="preset-grid-2">
        <button class="preset-card" id="exportJsonBtn" type="button">
          <span class="p-icon">⬇</span>
          <span class="p-title">สำรองข้อมูล JSON</span>
          <span class="p-sub">เก็บข้อมูลทั้งหมดไว้ย้ายเครื่อง</span>
        </button>
        <button class="preset-card" id="importJsonBtn" type="button">
          <span class="p-icon">⬆</span>
          <span class="p-title">กู้คืน / นำเข้า JSON</span>
          <span class="p-sub">รองรับ WitchyLedger v1</span>
        </button>
        <button class="preset-card" id="exportCsvBtn" type="button">
          <span class="p-icon">📄</span>
          <span class="p-title">ส่งออก Excel (CSV)</span>
          <span class="p-sub">เปิดอ่านภาษาไทยได้ทันที</span>
        </button>
        <button class="preset-card" id="demoBtn" type="button">
          <span class="p-icon">✨</span>
          <span class="p-title">โหลดข้อมูลตัวอย่าง</span>
          <span class="p-sub">ทดลองดูกราฟและปฏิทิน</span>
        </button>
      </div>
    </div>

    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">ตั้งค่าและอัปเดตแอปอัตโนมัติ / แมนวล</div>
          <div class="panel-sub">ตรวจหาเวอร์ชันใหม่จาก GitHub และคัดลอกลิงก์แชร์ให้เพื่อน</div>
        </div>
        <button class="btn-secondary" data-jump="settings" type="button">⚙ ไปหน้าตั้งค่า</button>
      </div>
    </div>

    <div class="panel">
      <div class="toolbar-row">
        <div>
          <div class="panel-title">ล้างข้อมูลสมุดบัญชี</div>
          <div class="panel-sub">ลบรายการทั้งหมดเพื่อเริ่มต้นใหม่</div>
        </div>
        <button class="btn-danger" id="wipeBtn" type="button" style="margin-right:0">🗑 ล้างข้อมูลทั้งหมด</button>
      </div>
    </div>
  `;
}

function renderSettingsView() {
  const mode = getSetting("updateMode", "auto");
  const isAuto = mode !== "manual";
  const curVer = getInstalledVersionLabel();
  const u = UI.updateState;
  const curThemeLabel = THEMES.find((t) => t.id === getSetting("theme", "dark"))?.label || "ดำ (Obsidian)";
  const curIconLabel = ICON_THEMES.find((t) => t.id === getSetting("iconTheme", "classic"))?.label || "คลาสสิค";
  const salaryDay = Number(getSetting("salaryDay", "1")) || 1;
  const sizeMb = u.apkSize > 0 ? ` (${(u.apkSize / (1024 * 1024)).toFixed(2)} MB)` : "";

  let statusTone = "var(--text-secondary)";
  let statusHeadline = "ยังไม่ได้ตรวจสอบอัปเดตในรอบนี้";
  if (u.checking) {
    statusTone = "var(--accent-indigo)";
    statusHeadline = "กำลังตรวจสอบเวอร์ชันล่าสุดจาก GitHub...";
  } else if (u.downloading) {
    statusTone = "var(--accent-indigo)";
    statusHeadline = u.statusMsg || `กำลังดาวน์โหลดอัปเดต ${u.progress}%`;
  } else if (u.errorMsg) {
    statusTone = "var(--red)";
    statusHeadline = `ตรวจสอบไม่สำเร็จ: ${u.errorMsg}`;
  } else if (u.hasUpdate && u.latestTag) {
    statusTone = "var(--green)";
    statusHeadline = `พบเวอร์ชันใหม่ ${u.latestTag} (ปัจจุบัน ${curVer})`;
  } else if (u.latestTag) {
    statusTone = "var(--green)";
    statusHeadline = `คุณใช้เวอร์ชันล่าสุดแล้ว (${curVer})`;
  }

  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">การอัปเดตแอป (GitHub Releases)</div>
          <div class="panel-sub">เวอร์ชันที่ติดตั้ง: <strong>${escHtml(curVer)}</strong> &bull; แหล่งอัปเดต: ${escHtml(GITHUB_REPO)}</div>
        </div>
        <span class="pill ${u.hasUpdate ? "green" : isAuto ? "blue" : "amber"}">${u.hasUpdate ? `มีอัปเดต ${escHtml(u.latestTag)}` : isAuto ? "โหมดอัตโนมัติ" : "โหมดแมนวล"}</span>
      </div>

      <div class="setting-check-grid">
        <button type="button" class="setting-check-card ${isAuto ? "active" : ""}" data-update-mode="auto">
          <span class="setting-tick-box">${isAuto ? "✓" : ""}</span>
          <div>
            <div style="font-weight:700;font-size:13.5px;margin-bottom:2px">อัพเดตอัตโนมัติ</div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.45">ตรวจเช็คและดาวน์โหลดเวอร์ชันใหม่จาก GitHub ให้อัตโนมัติเมื่อเปิดแอป</div>
          </div>
        </button>

        <button type="button" class="setting-check-card ${!isAuto ? "active" : ""}" data-update-mode="manual">
          <span class="setting-tick-box">${!isAuto ? "✓" : ""}</span>
          <div>
            <div style="font-weight:700;font-size:13.5px;margin-bottom:2px">อัพเดทแบบแมนวล</div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.45">ติ๊กเลือกเพื่อตรวจหาและกดดาวน์โหลดติดตั้งอัปเดตเองเมื่อต้องการ</div>
          </div>
        </button>
      </div>

      <div class="update-status-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <strong style="font-size:13px;color:${statusTone}">${escHtml(statusHeadline)}</strong>
          ${u.checkedAt ? `<span style="font-size:11.5px;color:var(--text-muted)">ตรวจล่าสุด: ${escHtml(u.checkedAt)}</span>` : ""}
        </div>

        ${
          u.downloading
            ? `<div class="update-progress-track"><div class="update-progress-fill" style="width:${u.progress}%"></div></div>`
            : ""
        }

        ${
          u.latestBody
            ? `<div class="update-release-notes">${escHtml(u.latestBody)}</div>`
            : ""
        }

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">
          <button type="button" class="btn-secondary" id="checkUpdateNowBtn" ${u.checking || u.downloading ? "disabled" : ""}>
            ${u.checking ? "⏳ กำลังตรวจสอบ..." : "🔍 ตรวจหาอัปเดตตอนนี้"}
          </button>
          ${
            u.hasUpdate
              ? `<button type="button" class="btn-primary" id="installUpdateNowBtn" ${u.downloading ? "disabled" : ""}>⬇ ดาวน์โหลดและติดตั้ง ${escHtml(u.latestTag)}${escHtml(sizeMb)}</button>`
              : ""
          }
          <button type="button" class="btn-secondary" id="openGithubReleasesBtn">🌐 หน้า GitHub Releases</button>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <div class="panel-title">การปรับแต่งและการแจ้งเตือน</div>
          <div class="panel-sub">ตั้งค่าธีม ชุดไอคอน รอบเงินเดือน และทดสอบเสียงนาฬิกาปลุก</div>
        </div>
      </div>
      <div class="preset-grid-2">
        <button class="preset-card" id="settingsThemeBtn" type="button">
          <span class="p-icon">🎨</span>
          <span class="p-title">ธีม &amp; ชุดไอคอน</span>
          <span class="p-sub">${escHtml(curThemeLabel)} &bull; ${escHtml(curIconLabel)}</span>
        </button>
        <button class="preset-card" id="settingsPeriodBtn" type="button">
          <span class="p-icon">🗓</span>
          <span class="p-title">รอบบัญชี &amp; วันเงินเดือน</span>
          <span class="p-sub">ออกทุกวันที่ ${salaryDay} ของเดือน</span>
        </button>
        <button class="preset-card" id="settingsAlarmTestBtn" type="button">
          <span class="p-icon">⏰</span>
          <span class="p-title">ทดสอบเสียงแจ้งเตือน</span>
          <span class="p-sub">ขอสิทธิ์แจ้งเตือน &amp; ทดสอบเสียงปลุก</span>
        </button>
        <button class="preset-card" data-jump="backup" type="button">
          <span class="p-icon">💾</span>
          <span class="p-title">สำรอง / กู้คืนข้อมูล</span>
          <span class="p-sub">ส่งออก JSON / CSV หรือล้างเครื่อง</span>
        </button>
      </div>
    </div>

    <div class="panel">
      <div class="toolbar-row">
        <div style="min-width:0;flex:1">
          <div class="panel-title">แชร์โปรแกรมคลีนให้เพื่อน</div>
          <div class="panel-sub">ข้อมูลรายรับ-รายจ่ายเก็บในเครื่องผู้ใช้เท่านั้น ไม่มีข้อมูลส่วนตัวติดไปในโค้ดหรือ APK • ${escHtml(GITHUB_LATEST_URL)}</div>
        </div>
        <button class="btn-primary" id="copyShareLinkBtn" type="button">📋 คัดลอกลิงก์โหลดให้เพื่อน</button>
      </div>
    </div>
  `;
}

function exportTextFile(filename, content, mime) {
  if (window.WitchyNative && typeof window.WitchyNative.exportFile === "function") {
    window.WitchyNative.exportFile(filename, content, mime);
    return;
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function runBill(billId) {
  const b = DB.bills.find((x) => x.id === billId);
  if (!b) return;
  const acc = DB.accounts.find((a) => a.id === b.accountId) || DB.accounts[0];
  DB.transactions.push({
    id: uid(),
    kind: b.kind,
    amount: b.amount,
    date: todayISO(),
    time: "",
    accountId: acc.id,
    toAccountId: "",
    categoryId: b.categoryId,
    title: b.title,
    note: "บันทึกด่วนจากบิลประจำ",
    tags: "",
    recurring: true,
    createdAt: new Date().toISOString(),
  });
  saveDB();
  renderTopAndSidebar();
  renderView();
  showToast(`บันทึก "${b.title}" ${fmtTHB(b.amount)} แล้ว`);
}

function loadDemoData() {
  if (DB.transactions.length > 0) {
    showToast("โหลดข้อมูลตัวอย่างได้เฉพาะตอนที่ยังไม่มีรายการเท่านั้น");
    return;
  }
  const p = getCurrentPeriod();
  const now = new Date().toISOString();
  const cash = DB.accounts.find((a) => a.id === "cash");
  const bank = DB.accounts.find((a) => a.id === "bank");
  if (cash) cash.opening = 200000;
  if (bank) bank.opening = 1000000;

  const rows = [
    ["income", 24560, "income-0", "bank", "เงินเดือนประจำรอบ"],
    ["expense", 65, "food-1", "cash", "กาแฟยามเช้า"],
    ["expense", 60, "food-0", "cash", "ข้าวมื้อกลางวัน"],
    ["expense", 800, "travel-0", "bank", "เติมน้ำมัน"],
    ["expense", 920, "home-0", "bank", "ค่าไฟบ้าน"],
    ["expense", 180, "home-1", "bank", "ค่าน้ำประปา"],
    ["expense", 640, "home-2", "bank", "ค่าเน็ตบ้าน"],
  ];

  rows.forEach(([kind, amount, categoryId, accountId, title], i) => {
    const date = addDaysISO(p.start, Math.min(i * 2, 20));
    DB.transactions.push({
      id: uid(),
      kind,
      amount: amount * 100,
      categoryId,
      accountId,
      toAccountId: "",
      title,
      date,
      time: "",
      note: "ข้อมูลตัวอย่าง",
      tags: "",
      recurring: false,
      createdAt: now,
    });
  });

  DB.budgets.push(
    { id: uid(), periodId: p.id, categoryId: "food", amount: 400000 },
    { id: uid(), periodId: p.id, categoryId: "home", amount: 300000 }
  );
  saveDB();
  renderTopAndSidebar();
  renderView();
  showToast("โหลดข้อมูลตัวอย่างเรียบร้อยแล้ว");
}

function attachViewListeners() {
  document.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", () => switchView(el.getAttribute("data-jump")));
  });
  document.querySelectorAll("[data-kpi-sum]").forEach((el) => {
    el.addEventListener("click", () => openKpiSummary(el.getAttribute("data-kpi-sum")));
  });
  document.querySelectorAll("[data-edit-tx]").forEach((el) => {
    el.addEventListener("click", () => openTxModal(el.getAttribute("data-edit-tx")));
  });
  document.querySelectorAll("[data-run-bill]").forEach((el) => {
    el.addEventListener("click", () => runBill(el.getAttribute("data-run-bill")));
  });
  document.querySelectorAll("[data-del-bill]").forEach((el) => {
    el.addEventListener("click", () => {
      DB.bills = DB.bills.filter((b) => b.id !== el.getAttribute("data-del-bill"));
      saveDB();
      renderView();
    });
  });

  const emptyAddBtn = document.getElementById("emptyAddBtn");
  if (emptyAddBtn) emptyAddBtn.addEventListener("click", () => openTxModal());

  const loadDemoQuickBtn = document.getElementById("loadDemoQuickBtn");
  if (loadDemoQuickBtn) loadDemoQuickBtn.addEventListener("click", loadDemoData);

  // Calendar
  const calPrev = document.getElementById("calPrevBtn");
  const calNext = document.getElementById("calNextBtn");
  const calToday = document.getElementById("calTodayBtn");
  if (calPrev) {
    calPrev.addEventListener("click", () => {
      const d = new Date(+UI.calendarMonth.slice(0, 4), +UI.calendarMonth.slice(5, 7) - 2, 1, 12);
      UI.calendarMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      renderView();
    });
  }
  if (calNext) {
    calNext.addEventListener("click", () => {
      const d = new Date(+UI.calendarMonth.slice(0, 4), +UI.calendarMonth.slice(5, 7), 1, 12);
      UI.calendarMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      renderView();
    });
  }
  if (calToday) {
    calToday.addEventListener("click", () => {
      UI.calendarMonth = todayISO().slice(0, 7);
      UI.selectedDate = todayISO();
      renderView();
    });
  }
  document.querySelectorAll("[data-cal-date]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.selectedDate = btn.getAttribute("data-cal-date");
      renderView();
    });
  });
  document.querySelectorAll("[data-caltab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.calendarTab = btn.getAttribute("data-caltab");
      renderView(true);
    });
  });
  const addTaskQuickBtn = document.getElementById("addTaskQuickBtn");
  if (addTaskQuickBtn) addTaskQuickBtn.addEventListener("click", () => openTaskModal(null, UI.selectedDate));
  const addTaskOnDateBtn = document.getElementById("addTaskOnDateBtn");
  if (addTaskOnDateBtn) addTaskOnDateBtn.addEventListener("click", () => openTaskModal(null, UI.selectedDate));

  document.querySelectorAll("[data-toggle-task]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const t = (DB.tasks || []).find((x) => x.id === btn.getAttribute("data-toggle-task"));
      if (!t) return;
      t.done = !t.done;
      if (t.done) cancelTaskAlarmNative(t.id);
      else scheduleTaskAlarmNative(t);
      saveDB();
      renderView();
    });
  });
  document.querySelectorAll("[data-edit-task]").forEach((el) => {
    el.addEventListener("click", () => openTaskModal(el.getAttribute("data-edit-task")));
  });

  const addOnDate = document.getElementById("addOnSelectedDateBtn");
  if (addOnDate) addOnDate.addEventListener("click", () => openTxModal(null, UI.selectedDate));

  // Transactions filter
  document.querySelectorAll("[data-kfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.kindFilter = btn.getAttribute("data-kfilter");
      renderView();
    });
  });
  const searchEl = document.getElementById("txSearchInput");
  if (searchEl) {
    searchEl.addEventListener("input", (e) => {
      UI.searchQuery = e.target.value;
      renderView();
      const el = document.getElementById("txSearchInput");
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  // Bills form
  const billForm = document.getElementById("billForm");
  if (billForm) {
    billForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("billTitle").value.trim();
      const amount = toSatang(document.getElementById("billAmount").value);
      if (!title || amount <= 0) return;
      DB.bills.push({ id: uid(), title, kind: "expense", amount, categoryId: "home-0", accountId: DB.accounts[0]?.id || "bank", icon: "🧾" });
      saveDB();
      renderView();
      showToast(`เพิ่มบิล "${title}" แล้ว`);
    });
  }

  // Budgets
  const budgetCatPickBtn = document.getElementById("budgetCatPickBtn");
  if (budgetCatPickBtn) {
    budgetCatPickBtn.addEventListener("click", () => {
      const expenseParents = DB.categories.filter((c) => c.kind === "expense" && !c.parentId);
      openPresetPicker("เลือกหมวดหมู่ตั้งงบ", "หมวดหมู่รายจ่ายหลัก", expenseParents.map((c) => ({ id: c.id, title: c.name, icon: c.icon || "📁", sub: "หมวดหลัก" })), UI.budgetDraftCat, (id) => {
        UI.budgetDraftCat = id;
        renderView();
      });
    });
  }
  const budgetForm = document.getElementById("budgetForm");
  if (budgetForm) {
    budgetForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const period = getCurrentPeriod();
      const amt = toSatang(document.getElementById("budgetAmtInput").value);
      if (amt <= 0) return;
      const existing = DB.budgets.find((b) => b.periodId === period.id && b.categoryId === UI.budgetDraftCat);
      if (existing) existing.amount = amt;
      else DB.budgets.push({ id: uid(), periodId: period.id, categoryId: UI.budgetDraftCat, amount: amt });
      saveDB();
      renderView();
      showToast("บันทึกงบประมาณแล้ว");
    });
  }
  document.querySelectorAll("[data-del-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      DB.budgets = DB.budgets.filter((b) => b.id !== btn.getAttribute("data-del-budget"));
      saveDB();
      renderView();
    });
  });

  const goalForm = document.getElementById("goalForm");
  if (goalForm) {
    goalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("goalNameInput").value.trim();
      const target = toSatang(document.getElementById("goalTargetInput").value);
      if (!name || target <= 0 || !UI.goalDraftAcc) return;
      DB.goals.push({ id: uid(), name, accountId: UI.goalDraftAcc, target });
      saveDB();
      renderView();
      showToast("เพิ่มเป้าหมายออมแล้ว");
    });
  }
  document.querySelectorAll("[data-del-goal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      DB.goals = DB.goals.filter((g) => g.id !== btn.getAttribute("data-del-goal"));
      saveDB();
      renderView();
    });
  });

  // Accounts
  const openAddAccBtn = document.getElementById("openAddAccBtn");
  if (openAddAccBtn) openAddAccBtn.addEventListener("click", () => openAccModal(null, "bank"));
  const openAddDebtBtn = document.getElementById("openAddDebtBtn");
  if (openAddDebtBtn) openAddDebtBtn.addEventListener("click", () => openAccModal(null, "debt"));
  document.querySelectorAll("[data-pay-debt]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const debtId = btn.getAttribute("data-pay-debt");
      openTxModal();
      UI.txDraft.kind = "transfer";
      UI.txDraft.toAccountId = debtId;
      syncTxDraftUI();
    });
  });
  document.querySelectorAll("[data-edit-acc]").forEach((el) => {
    el.addEventListener("click", () => openAccModal(el.getAttribute("data-edit-acc")));
  });

  // Periods & Categories (Tap to edit, Long-press 450ms or Button to reorder!)
  const managePeriodsBtn = document.getElementById("managePeriodsBtn");
  if (managePeriodsBtn) managePeriodsBtn.addEventListener("click", openPeriodPicker);
  document.querySelectorAll("[data-use-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.periodId = btn.getAttribute("data-use-period");
      renderTopAndSidebar();
      renderView();
    });
  });
  document.querySelectorAll("[data-edit-period]").forEach((btn) => {
    btn.addEventListener("click", () => openEditPeriodModal(btn.getAttribute("data-edit-period")));
  });
  const openAddCatBtn = document.getElementById("openAddCatBtn");
  if (openAddCatBtn) openAddCatBtn.addEventListener("click", () => openCatModal(null));
  const toggleReorderCatBtn = document.getElementById("toggleReorderCatBtn");
  if (toggleReorderCatBtn) {
    toggleReorderCatBtn.addEventListener("click", () => {
      UI.reorderCats = !UI.reorderCats;
      renderView();
    });
  }

  document.querySelectorAll("[data-move-cat]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-move-cat");
      const dir = Number(btn.getAttribute("data-dir"));
      const cat = DB.categories.find((c) => c.id === id);
      if (!cat) return;
      const siblings = DB.categories
        .filter((c) => c.parentId === cat.parentId)
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      siblings.forEach((s, i) => (s.order = i));
      const idx = siblings.findIndex((s) => s.id === id);
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= siblings.length) return;
      const tmp = siblings[idx].order;
      siblings[idx].order = siblings[targetIdx].order;
      siblings[targetIdx].order = tmp;
      saveDB();
      renderView();
    });
  });

  document.querySelectorAll("[data-cat-card]").forEach((card) => {
    let pressTimer = null;
    let didLongPress = false;
    const catId = card.getAttribute("data-cat-card");
    const startPress = () => {
      if (UI.reorderCats) return;
      didLongPress = false;
      pressTimer = setTimeout(() => {
        didLongPress = true;
        UI.reorderCats = true;
        renderView();
        showToast("เข้าสู่โหมดจัดเรียงลำดับ — กด ◀ ▶ เพื่อย้ายตำแหน่ง");
      }, 450);
    };
    const cancelPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };
    card.addEventListener("pointerdown", startPress);
    card.addEventListener("pointerup", cancelPress);
    card.addEventListener("pointerleave", cancelPress);
    card.addEventListener("pointercancel", cancelPress);
    card.addEventListener("click", () => {
      if (didLongPress || UI.reorderCats) return;
      openCatModal(catId);
    });
  });

  // Backup / Restore
  const expJson = document.getElementById("exportJsonBtn");
  if (expJson) {
    expJson.addEventListener("click", () => {
      const payload = JSON.stringify({ app: "witchy-ledger", version: 1, createdAt: new Date().toISOString(), data: DB }, null, 2);
      exportTextFile(`witchy-ledger-backup-${todayISO()}.json`, payload, "application/json");
      showToast("ส่งออกไฟล์สำรอง JSON แล้ว");
    });
  }
  const impJson = document.getElementById("importJsonBtn");
  if (impJson) impJson.addEventListener("click", () => document.getElementById("restoreFileInput").click());
  const expCsv = document.getElementById("exportCsvBtn");
  if (expCsv) {
    expCsv.addEventListener("click", () => {
      const lines = ["วันที่,ประเภท,รายการ,หมวดหมู่,บัญชี,จำนวนเงิน(บาท),หมายเหตุ"];
      for (const t of DB.transactions) {
        const acc = DB.accounts.find((a) => a.id === t.accountId)?.name || "";
        const cat = DB.categories.find((c) => c.id === t.categoryId)?.name || "";
        const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
        lines.push([t.date, t.kind, esc(t.title), esc(cat), esc(acc), (t.amount / 100).toFixed(2), esc(t.note)].join(","));
      }
      exportTextFile(`witchy-ledger-${todayISO()}.csv`, "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8");
      showToast("ส่งออกไฟล์ CSV แล้ว");
    });
  }
  const demoBtn = document.getElementById("demoBtn");
  if (demoBtn) demoBtn.addEventListener("click", loadDemoData);
  const wipeBtn = document.getElementById("wipeBtn");
  if (wipeBtn) {
    wipeBtn.addEventListener("click", () => {
      if (!confirm("ต้องการล้างข้อมูลทั้งหมดและเริ่มสมุดบัญชีใหม่หรือไม่?")) return;
      DB = createInitialState();
      UI.periodId = DB.periods[0].id;
      saveDB();
      renderTopAndSidebar();
      renderView();
      showToast("ล้างข้อมูลเรียบร้อยแล้ว");
    });
  }

  // Settings & App Update
  document.querySelectorAll("[data-update-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-update-mode") === "manual" ? "manual" : "auto";
      setSetting("updateMode", mode);
      saveDB();
      renderView();
      showToast(mode === "auto" ? "เปิดใช้งานอัพเดตอัตโนมัติแล้ว" : "ติ๊กเลือกอัพเดทแบบแมนวลแล้ว");
    });
  });
  const checkUpdateNowBtn = document.getElementById("checkUpdateNowBtn");
  if (checkUpdateNowBtn) checkUpdateNowBtn.addEventListener("click", () => checkForAppUpdate(false));
  const installUpdateNowBtn = document.getElementById("installUpdateNowBtn");
  if (installUpdateNowBtn) installUpdateNowBtn.addEventListener("click", startApkDownload);
  const bannerInstallBtn = document.getElementById("bannerInstallBtn");
  if (bannerInstallBtn) bannerInstallBtn.addEventListener("click", startApkDownload);
  const dismissUpdateBannerBtn = document.getElementById("dismissUpdateBannerBtn");
  if (dismissUpdateBannerBtn) {
    dismissUpdateBannerBtn.addEventListener("click", () => {
      UI.updateState.bannerDismissedTag = UI.updateState.latestTag || "dismissed";
      renderView();
    });
  }
  const openGithubReleasesBtn = document.getElementById("openGithubReleasesBtn");
  if (openGithubReleasesBtn) {
    openGithubReleasesBtn.addEventListener("click", () => openExternalUrlSafe(UI.updateState.htmlUrl || GITHUB_RELEASES_URL));
  }
  const settingsThemeBtn = document.getElementById("settingsThemeBtn");
  if (settingsThemeBtn) settingsThemeBtn.addEventListener("click", openThemePicker);
  const settingsPeriodBtn = document.getElementById("settingsPeriodBtn");
  if (settingsPeriodBtn) settingsPeriodBtn.addEventListener("click", () => document.getElementById("openPeriodPickerBtn")?.click());
  const settingsAlarmTestBtn = document.getElementById("settingsAlarmTestBtn");
  if (settingsAlarmTestBtn) {
    settingsAlarmTestBtn.addEventListener("click", () => {
      if (window.WitchyNative?.requestNotifyPermission) window.WitchyNative.requestNotifyPermission();
      startInAppAlarm({ id: "test", title: "ทดสอบเสียงนาฬิกาปลุก", date: todayISO(), time: "09:00" }, "การตั้งค่าเสียงแจ้งเตือนทำงานปกติ");
    });
  }
  const copyShareLinkBtn = document.getElementById("copyShareLinkBtn");
  if (copyShareLinkBtn) {
    copyShareLinkBtn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(GITHUB_LATEST_URL);
        else {
          const ta = document.createElement("textarea");
          ta.value = GITHUB_LATEST_URL;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        showToast("คัดลอกลิงก์ดาวน์โหลดให้เพื่อนแล้ว!");
      } catch (_) {
        showToast(GITHUB_LATEST_URL);
      }
    });
  }

  // Daily chart tooltip
  const wrap = document.getElementById("dailyChartWrap");
  const tooltip = document.getElementById("chartTooltip");
  if (wrap && tooltip) {
    wrap.querySelectorAll(".chart-hit").forEach((rect) => {
      rect.addEventListener("mouseenter", () => {
        const day = rect.getAttribute("data-day");
        const inc = Number(rect.getAttribute("data-inc"));
        const exp = Number(rect.getAttribute("data-exp"));
        tooltip.innerHTML = `
          <div style="font-weight:700;margin-bottom:3px">${thaiDate(day)}</div>
          <div style="color:#10b981">รายรับ: ฿${inc.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</div>
          <div style="color:#f43f5e">รายจ่าย: ฿${exp.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</div>
        `;
        tooltip.style.display = "block";
      });
      rect.addEventListener("mousemove", (e) => {
        const box = wrap.getBoundingClientRect();
        tooltip.style.left = `${Math.min(e.clientX - box.left + 10, box.width - 150)}px`;
        tooltip.style.top = `${Math.max(e.clientY - box.top - 48, 8)}px`;
      });
      rect.addEventListener("mouseleave", () => (tooltip.style.display = "none"));
    });
  }
}

function renderView(animate = false) {
  const main = document.getElementById("mainContent");
  const map = {
    overview: renderOverview,
    calendar: renderCalendarView,
    transactions: renderTransactionsView,
    bills: renderBillsView,
    budgets: renderBudgetsView,
    accounts: renderAccountsView,
    periods: renderPeriodsView,
    backup: renderBackupView,
    settings: renderSettingsView,
  };
  if (animate) {
    main.classList.remove("view-animate");
    void main.offsetWidth;
    main.classList.add("view-animate");
  }
  main.innerHTML = (map[UI.view] || renderOverview)();
  attachViewListeners();
}

function switchView(view) {
  const changed = UI.view !== view;
  UI.view = view;
  document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => btn.classList.toggle("active", btn.getAttribute("data-view") === view));
  renderView(changed);
}

// Generic Preset Picker Modal
const presetPickerModal = document.getElementById("presetPickerModal");
function openPresetPicker(title, sub, items, activeId, onSelect) {
  document.getElementById("presetPickerTitle").textContent = title;
  document.getElementById("presetPickerSub").textContent = sub;
  const body = document.getElementById("presetPickerBody");
  body.innerHTML = `<div class="preset-grid-2">${items
    .map(
      (it) => `
    <button type="button" class="preset-card ${it.id === activeId ? "active" : ""}" data-pick-id="${it.id}">
      <span class="p-icon">${it.icon || "•"}</span>
      <span class="p-title">${it.title}</span>
      ${it.sub ? `<span class="p-sub">${it.sub}</span>` : ""}
    </button>
  `
    )
    .join("")}</div>`;
  body.querySelectorAll("[data-pick-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      presetPickerModal.classList.add("hidden");
      onSelect(btn.getAttribute("data-pick-id"));
    });
  });
  presetPickerModal.classList.remove("hidden");
}
document.getElementById("closePresetPickerBtn").addEventListener("click", () => presetPickerModal.classList.add("hidden"));

function openGroupedPresetPicker(title, sub, sections, activeId, onSelect) {
  document.getElementById("presetPickerTitle").textContent = title;
  document.getElementById("presetPickerSub").textContent = sub;
  const body = document.getElementById("presetPickerBody");
  body.innerHTML = sections
    .filter((sec) => sec.items.length > 0)
    .map(
      (sec) => `
      <div class="cat-group-title">${sec.label}</div>
      <div class="preset-grid-2">
        ${sec.items
          .map(
            (it) => `
          <button type="button" class="preset-card ${it.id === activeId ? "active" : ""}" data-pick-id="${it.id}">
            <span class="p-icon">${it.icon || "•"}</span>
            <span class="p-title">${it.title}</span>
            ${it.sub ? `<span class="p-sub">${it.sub}</span>` : ""}
          </button>
        `
          )
          .join("")}
      </div>
    `
    )
    .join("");
  body.querySelectorAll("[data-pick-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModalSmooth(presetPickerModal);
      onSelect(btn.getAttribute("data-pick-id"));
    });
  });
  presetPickerModal.classList.remove("hidden");
}

function openCategoryPresetPicker(kind, activeId, onSelect) {
  document.getElementById("presetPickerTitle").textContent = kind === "income" ? "เลือกหมวดหมู่รายรับ" : "เลือกหมวดหมู่รายจ่าย";
  document.getElementById("presetPickerSub").textContent = "จัดกลุ่มเป็นคอลัมน์ กดเลือกได้ทันที";
  const parents = DB.categories.filter((c) => c.kind === kind && !c.parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
  const body = document.getElementById("presetPickerBody");
  body.innerHTML = parents
    .map((p) => {
      const kids = DB.categories.filter((c) => c.parentId === p.id).sort((a, b) => (a.order || 0) - (b.order || 0));
      const list = kids.length ? kids : [p];
      return `
        <div class="cat-group-title" style="display:flex;align-items:center;gap:6px">${renderCatIcon(p, 16)} <span>${p.name}</span></div>
        <div class="preset-grid-3">
          ${list
            .map(
              (c) => `
            <button type="button" class="preset-card ${c.id === activeId ? "active" : ""}" data-pick-cat="${c.id}">
              <span class="p-icon">${renderCatIcon(c, 22)}</span>
              <span class="p-title">${c.name}</span>
            </button>
          `
            )
            .join("")}
        </div>
      `;
    })
    .join("");
  body.querySelectorAll("[data-pick-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModalSmooth(presetPickerModal);
      onSelect(btn.getAttribute("data-pick-cat"));
    });
  });
  presetPickerModal.classList.remove("hidden");
}

// Custom Dark Date Picker
const datePickerModal = document.getElementById("datePickerModal");
let dpMonth = todayISO().slice(0, 7);
let dpSelected = todayISO();
let dpCallback = null;

function renderDatePicker() {
  const y = Number(dpMonth.slice(0, 4));
  const m = Number(dpMonth.slice(5, 7)) - 1;
  document.getElementById("dpMonthLabel").textContent = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric" }).format(new Date(y, m, 1, 12));
  document.getElementById("dpSelectedPreview").textContent = thaiDate(dpSelected, false);

  const firstDow = new Date(y, m, 1, 12).getDay();
  const daysInMonth = new Date(y, m + 1, 0, 12).getDate();
  const todayStr = todayISO();
  let html = Array.from({ length: firstDow }, () => `<div></div>`).join("");
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${dpMonth}-${String(d).padStart(2, "0")}`;
    html += `<button type="button" class="dp-day ${iso === dpSelected ? "active" : ""} ${iso === todayStr ? "today" : ""}" data-dp-day="${iso}">${d}</button>`;
  }
  const grid = document.getElementById("dpGrid");
  grid.innerHTML = html;
  grid.querySelectorAll("[data-dp-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      dpSelected = btn.getAttribute("data-dp-day");
      datePickerModal.classList.add("hidden");
      if (dpCallback) dpCallback(dpSelected);
    });
  });
}

function openDatePicker(initialIso, cb) {
  dpSelected = initialIso || todayISO();
  dpMonth = dpSelected.slice(0, 7);
  dpCallback = cb;
  renderDatePicker();
  datePickerModal.classList.remove("hidden");
}

document.getElementById("closeDatePickerBtn").addEventListener("click", () => datePickerModal.classList.add("hidden"));
document.getElementById("dpPrevMonth").addEventListener("click", () => {
  const d = new Date(+dpMonth.slice(0, 4), +dpMonth.slice(5, 7) - 2, 1, 12);
  dpMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  renderDatePicker();
});
document.getElementById("dpNextMonth").addEventListener("click", () => {
  const d = new Date(+dpMonth.slice(0, 4), +dpMonth.slice(5, 7), 1, 12);
  dpMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  renderDatePicker();
});
document.querySelectorAll("[data-dp-quick]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const type = btn.getAttribute("data-dp-quick");
    const iso = type === "today" ? todayISO() : type === "yesterday" ? addDaysISO(todayISO(), -1) : todayISO().slice(0, 8) + "01";
    datePickerModal.classList.add("hidden");
    if (dpCallback) dpCallback(iso);
  });
});

// 12-Month Period Preset Picker
const periodPickerModal = document.getElementById("periodPickerModal");
function renderPeriodPicker() {
  const salaryDay = Number(getSetting("salaryDay", "1"));
  const days = [1, 15, 25, 26, 27, 28];
  document.getElementById("salaryDayPills").innerHTML = days
    .map((d) => `<button type="button" class="cycle-pill ${salaryDay === d ? "active" : ""}" data-sday="${d}">${d === 1 ? "วันที่ 1 (สิ้นเดือน)" : `วันที่ ${d}`}</button>`)
    .join("");
  document.querySelectorAll("[data-sday]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setSetting("salaryDay", btn.getAttribute("data-sday"));
      saveDB();
      renderPeriodPicker();
    });
  });

  document.getElementById("periodPresetGrid").innerHTML = DB.periods
    .map(
      (p) => `
    <button type="button" class="preset-card ${p.id === UI.periodId ? "active" : ""}" data-pick-period="${p.id}">
      <span class="p-title">${p.name}</span>
      <span class="p-sub">${thaiDate(p.start)} – ${thaiDate(p.end)}</span>
    </button>
  `
    )
    .join("");

  document.querySelectorAll("[data-pick-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.periodId = btn.getAttribute("data-pick-period");
      periodPickerModal.classList.add("hidden");
      renderTopAndSidebar();
      renderView();
    });
  });
}

function openPeriodPicker() {
  renderPeriodPicker();
  periodPickerModal.classList.remove("hidden");
}
document.getElementById("openPeriodPickerBtn").addEventListener("click", openPeriodPicker);
document.getElementById("closePeriodPickerBtn").addEventListener("click", () => periodPickerModal.classList.add("hidden"));
document.getElementById("donePeriodPickerBtn").addEventListener("click", () => periodPickerModal.classList.add("hidden"));
document.getElementById("gen12MonthsBtn").addEventListener("click", () => {
  const sDay = Number(getSetting("salaryDay", "1"));
  const year = Number(todayISO().slice(0, 4));
  DB.periods = generate12MonthPeriods(year, sDay);
  const today = todayISO();
  const match = DB.periods.find((p) => today >= p.start && today <= p.end);
  UI.periodId = match ? match.id : DB.periods[0].id;
  saveDB();
  renderPeriodPicker();
  renderTopAndSidebar();
  renderView();
  showToast(`สร้างพรีเซต 12 เดือน (เริ่มวันที่ ${sDay}) แล้ว`);
});

// Edit Period Modal
const editPeriodModal = document.getElementById("editPeriodModal");
let editPStart = "";
let editPEnd = "";
function openEditPeriodModal(periodId) {
  const p = DB.periods.find((x) => x.id === periodId) || getCurrentPeriod();
  document.getElementById("editPeriodId").value = p.id;
  document.getElementById("editPeriodName").value = p.name;
  editPStart = p.start;
  editPEnd = p.end;
  document.getElementById("editPeriodStartText").textContent = thaiDate(editPStart);
  document.getElementById("editPeriodEndText").textContent = thaiDate(editPEnd);
  editPeriodModal.classList.remove("hidden");
}
document.getElementById("editCurrentPeriodBtn").addEventListener("click", () => {
  periodPickerModal.classList.add("hidden");
  openEditPeriodModal(UI.periodId);
});
document.getElementById("closeEditPeriodBtn").addEventListener("click", () => editPeriodModal.classList.add("hidden"));
document.getElementById("cancelEditPeriodBtn").addEventListener("click", () => editPeriodModal.classList.add("hidden"));
document.getElementById("editPeriodStartBtn").addEventListener("click", () => {
  openDatePicker(editPStart, (iso) => {
    editPStart = iso;
    document.getElementById("editPeriodStartText").textContent = thaiDate(iso);
  });
});
document.getElementById("editPeriodEndBtn").addEventListener("click", () => {
  openDatePicker(editPEnd, (iso) => {
    editPEnd = iso;
    document.getElementById("editPeriodEndText").textContent = thaiDate(iso);
  });
});
document.getElementById("editPeriodForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("editPeriodId").value;
  const name = document.getElementById("editPeriodName").value.trim();
  if (!name || editPStart > editPEnd) {
    showToast("วันเริ่มต้นต้องไม่มากกว่าวันสิ้นสุด");
    return;
  }
  const p = DB.periods.find((x) => x.id === id);
  if (p) {
    p.name = name;
    p.start = editPStart;
    p.end = editPEnd;
    p.kind = "custom";
  }
  saveDB();
  editPeriodModal.classList.add("hidden");
  renderTopAndSidebar();
  renderView();
  showToast("อัปเดตรอบบัญชีแล้ว");
});

// Transaction Modal
const txModal = document.getElementById("txModal");
function syncTxDraftUI() {
  const d = UI.txDraft;
  document.querySelectorAll("#txKindSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-kind") === d.kind));
  const isTransfer = d.kind === "transfer";
  document.getElementById("txCatCol").classList.toggle("hidden", isTransfer);
  document.getElementById("txToAccCol").classList.toggle("hidden", !isTransfer);
  document.getElementById("txAccountLabel").textContent = isTransfer ? "โอนจากบัญชี (มีเงิน)" : "บัญชี (สินทรัพย์)";

  document.getElementById("txDateDisplay").textContent = thaiDate(d.date);
  const assetAccounts = DB.accounts.filter((a) => !isLiability(a));
  const accPool = assetAccounts.length ? assetAccounts : DB.accounts;
  const acc = accPool.find((a) => a.id === d.accountId) || accPool[0];
  if (acc) d.accountId = acc.id;
  document.getElementById("txAccountDisplay").innerHTML = acc ? `<span style="display:inline-flex;align-items:center;gap:6px">${renderAccIcon(acc, 18)}<span>${acc.name}</span></span>` : "เลือกบัญชี";

  const toAcc = DB.accounts.find((a) => a.id === d.toAccountId) || DB.accounts.find((a) => a.id !== d.accountId) || DB.accounts[0];
  if (toAcc) d.toAccountId = toAcc.id;
  document.getElementById("txToAccountDisplay").innerHTML = toAcc ? `<span style="display:inline-flex;align-items:center;gap:6px">${renderAccIcon(toAcc, 18)}<span>${toAcc.name}</span></span>` : "เลือกปลายทาง";

  const validCats = DB.categories.filter((c) => c.kind === (d.kind === "income" ? "income" : "expense"));
  let cat = validCats.find((c) => c.id === d.categoryId) || validCats.find((c) => c.parentId) || validCats[0];
  if (cat) d.categoryId = cat.id;
  document.getElementById("txCategoryDisplay").innerHTML = cat ? `<span style="display:inline-flex;align-items:center;gap:6px">${renderCatIcon(cat, 18)}<span>${cat.name}</span></span>` : "เลือกหมวด";
}

function openTxModal(editId = null, defaultDate = null) {
  closeDrawer();
  const tx = editId ? DB.transactions.find((t) => t.id === editId) : null;
  document.getElementById("txEditId").value = tx ? tx.id : "";
  document.getElementById("txModalTitle").textContent = tx ? "แก้ไขรายการ" : "บันทึกรายการใหม่";
  document.getElementById("deleteTxBtn").classList.toggle("hidden", !tx);

  UI.txDraft = {
    kind: tx ? (tx.kind === "adjustment" ? "expense" : tx.kind) : "expense",
    date: tx ? tx.date : defaultDate || todayISO(),
    accountId: tx ? tx.accountId : DB.accounts[0]?.id || "cash",
    toAccountId: tx && tx.toAccountId ? tx.toAccountId : DB.accounts[1]?.id || DB.accounts[0]?.id || "bank",
    categoryId: tx && tx.categoryId ? tx.categoryId : "food-0",
  };

  document.getElementById("txAmount").value = tx ? (tx.amount / 100).toFixed(2) : "";
  document.getElementById("txTitle").value = tx ? tx.title || "" : "";
  document.getElementById("txNote").value = tx ? tx.note || "" : "";

  syncTxDraftUI();
  txModal.classList.remove("hidden");
  document.getElementById("txAmount").focus();
}

function closeTxModal() {
  closeModalSmooth(txModal);
}

document.querySelectorAll("#txKindSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    UI.txDraft.kind = btn.getAttribute("data-kind");
    syncTxDraftUI();
  });
});

document.getElementById("txDatePickerBtn").addEventListener("click", () => {
  openDatePicker(UI.txDraft.date, (iso) => {
    UI.txDraft.date = iso;
    syncTxDraftUI();
  });
});

document.getElementById("txAccountPickerBtn").addEventListener("click", () => {
  // Show ONLY Asset accounts (cash/bank/wallet/saving) — Debt accounts are separated!
  const assetAccounts = DB.accounts.filter((a) => !isLiability(a));
  const items = (assetAccounts.length ? assetAccounts : DB.accounts).map((a) => ({
    id: a.id,
    title: a.name,
    icon: renderAccIcon(a, 22),
    sub: fmtTHB(calcBalance(a, DB.transactions)),
  }));
  openPresetPicker("เลือกบัญชีที่มีเงิน", "แยกบัญชีหนี้สินออกแล้ว (ใช้สำหรับรับ-จ่าย)", items, UI.txDraft.accountId, (id) => {
    UI.txDraft.accountId = id;
    syncTxDraftUI();
  });
});

document.getElementById("txToAccountPickerBtn").addEventListener("click", () => {
  const assetItems = DB.accounts
    .filter((a) => !isLiability(a))
    .map((a) => ({ id: a.id, title: a.name, icon: renderAccIcon(a, 22), sub: fmtTHB(calcBalance(a, DB.transactions)) }));
  const debtItems = DB.accounts
    .filter((a) => isLiability(a))
    .map((a) => ({ id: a.id, title: a.name, icon: renderAccIcon(a, 22), sub: `หนี้คงเหลือ ${fmtTHB(calcBalance(a, DB.transactions))}` }));

  openGroupedPresetPicker(
    "เลือกบัญชีปลายทาง",
    "เลือกโอนเข้าบัญชีตัวเอง หรือจ่ายชำระหนี้",
    [
      { label: "บัญชีที่มีเงิน (โอนเข้าบัญชีตัวเอง)", items: assetItems },
      { label: "บัญชีหนี้สิน / บัตรเครดิต (จ่ายชำระหนี้)", items: debtItems },
    ],
    UI.txDraft.toAccountId,
    (id) => {
      UI.txDraft.toAccountId = id;
      syncTxDraftUI();
    }
  );
});

document.getElementById("txCategoryPickerBtn").addEventListener("click", () => {
  openCategoryPresetPicker(UI.txDraft.kind === "income" ? "income" : "expense", UI.txDraft.categoryId, (id) => {
    UI.txDraft.categoryId = id;
    syncTxDraftUI();
  });
});

document.getElementById("txForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("txEditId").value;
  const d = UI.txDraft;
  const amount = toSatang(document.getElementById("txAmount").value);
  const title = document.getElementById("txTitle").value.trim();
  const note = document.getElementById("txNote").value.trim();

  if (amount <= 0) return;
  if (d.kind === "transfer" && d.accountId === d.toAccountId) {
    showToast("บัญชีต้นทางและปลายทางต้องไม่ซ้ำกัน");
    return;
  }

  if (editId) {
    const idx = DB.transactions.findIndex((t) => t.id === editId);
    if (idx !== -1) {
      DB.transactions[idx] = {
        ...DB.transactions[idx],
        kind: d.kind,
        amount,
        date: d.date,
        accountId: d.accountId,
        toAccountId: d.kind === "transfer" ? d.toAccountId : "",
        categoryId: d.kind === "transfer" ? "" : d.categoryId,
        title,
        note,
      };
    }
    showToast("แก้ไขรายการแล้ว");
  } else {
    DB.transactions.push({
      id: uid(),
      kind: d.kind,
      amount,
      date: d.date,
      time: "",
      accountId: d.accountId,
      toAccountId: d.kind === "transfer" ? d.toAccountId : "",
      categoryId: d.kind === "transfer" ? "" : d.categoryId,
      title,
      note,
      tags: "",
      recurring: false,
      createdAt: new Date().toISOString(),
    });
    showToast(`บันทึก ${fmtTHB(amount)} แล้ว`);
  }

  saveDB();
  closeTxModal();
  renderTopAndSidebar();
  renderView();
});

document.getElementById("deleteTxBtn").addEventListener("click", () => {
  const editId = document.getElementById("txEditId").value;
  if (!editId) return;
  DB.transactions = DB.transactions.filter((t) => t.id !== editId);
  saveDB();
  closeTxModal();
  renderTopAndSidebar();
  renderView();
  showToast("ลบรายการแล้ว");
});

// Account Modal (with Column Preset Grid)
const accModal = document.getElementById("accModal");
function renderAccKindPresets() {
  document.getElementById("accKindPresetGrid").innerHTML = ACCOUNT_KINDS.map(
    (k) => `
    <button type="button" class="preset-card ${UI.accDraftKind === k.kind ? "active" : ""}" data-akind="${k.kind}">
      <span class="p-icon">${renderIconHtml(k.magic, k.icon, 24)}</span>
      <span class="p-title">${k.label}</span>
      <span class="p-sub">${k.sub}</span>
    </button>
  `
  ).join("");
  document.querySelectorAll("[data-akind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.accDraftKind = btn.getAttribute("data-akind");
      renderAccKindPresets();
    });
  });
}

function openAccModal(editId = null, defaultKind = "bank") {
  const acc = editId ? DB.accounts.find((a) => a.id === editId) : null;
  document.getElementById("accEditId").value = acc ? acc.id : "";
  document.getElementById("accModalTitle").textContent = acc ? "แก้ไขบัญชี" : "เพิ่มบัญชี / บัตร / หนี้สิน";
  document.getElementById("deleteAccBtn").classList.toggle("hidden", !acc || DB.accounts.length <= 1);
  document.getElementById("accName").value = acc ? acc.name : "";
  document.getElementById("accOpening").value = acc ? (acc.opening / 100).toFixed(2) : "0";
  UI.accDraftKind = acc ? acc.kind : defaultKind;
  renderAccKindPresets();
  accModal.classList.remove("hidden");
}

document.getElementById("closeAccModalBtn").addEventListener("click", () => accModal.classList.add("hidden"));
document.getElementById("cancelAccModalBtn").addEventListener("click", () => accModal.classList.add("hidden"));
document.getElementById("accForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("accEditId").value;
  const name = document.getElementById("accName").value.trim();
  const opening = toSatang(document.getElementById("accOpening").value);
  if (!name) return;

  if (editId) {
    const acc = DB.accounts.find((a) => a.id === editId);
    if (acc) {
      acc.name = name;
      acc.kind = UI.accDraftKind;
      acc.opening = opening;
    }
    showToast(`อัปเดตบัญชี "${name}" แล้ว`);
  } else {
    DB.accounts.push({ id: uid(), name, kind: UI.accDraftKind, opening, color: "#6366f1", icon: "🏦", active: true, currency: "THB" });
    showToast(`เพิ่มบัญชี "${name}" แล้ว`);
  }
  saveDB();
  accModal.classList.add("hidden");
  renderTopAndSidebar();
  renderView();
});

document.getElementById("deleteAccBtn").addEventListener("click", () => {
  const editId = document.getElementById("accEditId").value;
  if (!editId || DB.accounts.length <= 1) return;
  DB.accounts = DB.accounts.filter((a) => a.id !== editId);
  saveDB();
  accModal.classList.add("hidden");
  renderTopAndSidebar();
  renderView();
  showToast("ลบบัญชีแล้ว");
});

// Add / Edit Category Modal (Supports Name, Group, Classic & Witchbrook Icons)
const catModal = document.getElementById("catModal");
function renderCatParentGrid() {
  const parents = DB.categories.filter((c) => !c.parentId && c.kind === UI.catDraftKind);
  if (!parents.some((p) => p.id === UI.catDraftParent) && parents.length) {
    UI.catDraftParent = parents[0].id;
  }
  document.getElementById("catParentGrid").innerHTML = parents
    .map(
      (p) => `
    <button type="button" class="preset-card ${UI.catDraftParent === p.id ? "active" : ""}" data-cparent="${p.id}" style="padding:7px 9px">
      <span class="p-title" style="display:flex;align-items:center;gap:6px">${renderCatIcon(p, 18)}<span>${p.name}</span></span>
    </button>
  `
    )
    .join("");
  document.querySelectorAll("[data-cparent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.catDraftParent = btn.getAttribute("data-cparent");
      renderCatParentGrid();
    });
  });
}

function renderCatEmojiGrid() {
  const magic = isMagicIcons();
  document.getElementById("catIconPickLabel").textContent = magic ? "เลือกไอคอน (ชุดเวทมนตร์ Witchbrook)" : "เลือกไอคอน (ชุดคลาสสิค)";
  if (magic) {
    document.getElementById("catEmojiGrid").innerHTML = WITCHBROOK_KEYS.map(
      (k) => `<button type="button" class="emoji-btn ${UI.catDraftMagic === k ? "active" : ""}" data-magic="${k}">${renderWbIcon(k, 24)}</button>`
    ).join("");
    document.querySelectorAll("[data-magic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        UI.catDraftMagic = btn.getAttribute("data-magic");
        renderCatEmojiGrid();
      });
    });
  } else {
    document.getElementById("catEmojiGrid").innerHTML = EMOJI_CHOICES.map(
      (em) => `<button type="button" class="emoji-btn ${UI.catDraftEmoji === em ? "active" : ""}" data-emoji="${em}">${em}</button>`
    ).join("");
    document.querySelectorAll("[data-emoji]").forEach((btn) => {
      btn.addEventListener("click", () => {
        UI.catDraftEmoji = btn.getAttribute("data-emoji");
        renderCatEmojiGrid();
      });
    });
  }
}

function openCatModal(editId = null) {
  const cat = editId ? DB.categories.find((c) => c.id === editId) : null;
  document.getElementById("catEditId").value = cat ? cat.id : "";
  document.getElementById("catModalTitle").textContent = cat ? `แก้ไขหมวดหมู่ "${cat.name}"` : "เพิ่มหมวดหมู่ใหม่";
  document.getElementById("catModalSub").textContent = cat ? "เปลี่ยนชื่อ ย้ายกลุ่ม หรือเปลี่ยนไอคอนตามธีมได้ทันที" : "สร้างหมวดหมู่และไอคอนให้ตรงกับค่าใช้จ่ายของคุณ";
  document.getElementById("deleteCatBtn").classList.toggle("hidden", !cat || !cat.parentId);
  document.getElementById("catKindWrap").classList.toggle("hidden", !!cat);
  document.getElementById("catGroupWrap").classList.toggle("hidden", !!cat && !cat.parentId);

  UI.catDraftKind = cat ? cat.kind : "expense";
  UI.catDraftParent = cat && cat.parentId ? cat.parentId : UI.catDraftKind === "income" ? "income" : "food";
  UI.catDraftEmoji = cat ? cat.icon || "🍲" : "🍲";
  UI.catDraftMagic = cat ? cat.magicIcon || "shabu" : "shabu";
  document.getElementById("catNewName").value = cat ? cat.name : "";

  document.querySelectorAll("#catKindSeg .seg-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-ckind") === UI.catDraftKind));
  renderCatParentGrid();
  renderCatEmojiGrid();
  catModal.classList.remove("hidden");
}

document.querySelectorAll("#catKindSeg .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    UI.catDraftKind = btn.getAttribute("data-ckind");
    document.querySelectorAll("#catKindSeg .seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
    renderCatParentGrid();
  });
});
document.getElementById("closeCatModalBtn").addEventListener("click", () => closeModalSmooth(catModal));
document.getElementById("cancelCatModalBtn").addEventListener("click", () => closeModalSmooth(catModal));
document.getElementById("deleteCatBtn").addEventListener("click", () => {
  const editId = document.getElementById("catEditId").value;
  if (!editId) return;
  DB.categories = DB.categories.filter((c) => c.id !== editId);
  saveDB();
  closeModalSmooth(catModal);
  renderView();
  showToast("ลบหมวดหมู่แล้ว");
});
document.getElementById("catForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("catEditId").value;
  const name = document.getElementById("catNewName").value.trim();
  if (!name) return;

  if (editId) {
    const cat = DB.categories.find((c) => c.id === editId);
    if (cat) {
      cat.name = name;
      if (cat.parentId) cat.parentId = UI.catDraftParent;
      if (isMagicIcons()) cat.magicIcon = UI.catDraftMagic;
      else cat.icon = UI.catDraftEmoji;
    }
    showToast(`อัปเดตหมวดหมู่ "${name}" แล้ว`);
  } else {
    const parentId = UI.catDraftKind === "income" ? "income" : UI.catDraftParent || "food";
    const siblings = DB.categories.filter((c) => c.parentId === parentId);
    DB.categories.push({
      id: uid(),
      name,
      kind: UI.catDraftKind,
      parentId,
      icon: UI.catDraftEmoji,
      magicIcon: UI.catDraftMagic,
      color: "#6366f1",
      archived: false,
      order: siblings.length,
    });
    showToast(`เพิ่มหมวดหมู่ "${name}" แล้ว`);
  }
  saveDB();
  closeModalSmooth(catModal);
  renderView();
});

// JSON Restore
document.getElementById("restoreFileInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      if (parsed.app !== "witchy-ledger" || parsed.version !== 1 || !parsed.data) {
        throw new Error("ไม่ใช่ไฟล์สำรอง Witchy Ledger v1");
      }
      const d = parsed.data;
      if (!Array.isArray(d.accounts) || !Array.isArray(d.categories) || !Array.isArray(d.periods) || !Array.isArray(d.transactions)) {
        throw new Error("ข้อมูลไม่ครบถ้วน");
      }
      DB = {
        ...DB,
        accounts: d.accounts,
        categories: d.categories,
        periods: d.periods,
        transactions: d.transactions,
        budgets: Array.isArray(d.budgets) ? d.budgets : [],
        goals: Array.isArray(d.goals) ? d.goals : [],
      };
      ensureCategoriesAndSchema();
      UI.periodId = DB.periods[0]?.id || "";
      saveDB();
      renderTopAndSidebar();
      renderView();
      showToast(`นำเข้าข้อมูลสำเร็จ (${DB.transactions.length} รายการ)`);
    } catch (err) {
      showToast(`นำเข้าไม่สำเร็จ: ${err.message}`);
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// Drawer & Global Events
const sidebarEl = document.getElementById("sidebar");
const backdropEl = document.getElementById("sidebarBackdrop");
function openDrawer() {
  sidebarEl.classList.add("open");
  backdropEl.classList.remove("hidden");
}
function closeDrawer() {
  sidebarEl.classList.remove("open");
  backdropEl.classList.add("hidden");
}

document.getElementById("mobileMenuBtn").addEventListener("click", openDrawer);
backdropEl.addEventListener("click", closeDrawer);
document.getElementById("openNewEntryBtn").addEventListener("click", () => openTxModal());
document.getElementById("newTxTopBtn").addEventListener("click", () => openTxModal());
document.getElementById("closeTxModalBtn").addEventListener("click", closeTxModal);
document.getElementById("cancelTxModalBtn").addEventListener("click", closeTxModal);
document.getElementById("quickCalendarBtn").addEventListener("click", () => switchView("calendar"));

document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    switchView(btn.getAttribute("data-view"));
    closeDrawer();
  });
});

const bottomFabAddBtn = document.getElementById("bottomFabAddBtn");
if (bottomFabAddBtn) bottomFabAddBtn.addEventListener("click", () => openTxModal());

// Minimal KPI Summary Modal & Theme Switcher
const kpiSummaryModal = document.getElementById("kpiSummaryModal");
document.getElementById("closeKpiSumBtn").addEventListener("click", () => closeModalSmooth(kpiSummaryModal));

// Smooth dismiss when tapping outside any modal card
document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModalSmooth(backdrop);
  });
});

function openKpiSummary(topic) {
  const period = getCurrentPeriod();
  const s = getPeriodSummary(period);
  const titleEl = document.getElementById("kpiSumTitle");
  const subEl = document.getElementById("kpiSumSub");
  const bodyEl = document.getElementById("kpiSumBody");
  subEl.textContent = `${period.name} (${thaiDate(period.start)} – ${thaiDate(period.end)})`;

  if (topic === "income" || topic === "expense") {
    const isInc = topic === "income";
    const list = s.txs.filter((t) => t.kind === topic).sort((a, b) => b.amount - a.amount);
    const total = isInc ? s.income : s.expense;
    titleEl.textContent = isInc ? "สรุปยอดรายรับ" : "สรุปยอดรายจ่าย";

    // Group by category
    const byCat = new Map();
    for (const t of list) {
      const cat = DB.categories.find((c) => c.id === t.categoryId);
      const key = cat ? `${cat.icon || "•"} ${cat.name}` : "อื่นๆ";
      byCat.set(key, (byCat.get(key) || 0) + t.amount);
    }
    const groups = [...byCat.entries()].sort((a, b) => b[1] - a[1]);

    bodyEl.innerHTML = `
      <div class="summary-hero">
        <div>
          <div class="panel-sub">${isInc ? "รายรับรวมในรอบ" : "รายจ่ายรวมในรอบ"} (${list.length} รายการ)</div>
          <div class="summary-hero-val" style="color:${isInc ? "var(--green)" : "var(--red)"}">${fmtTHB(total)}</div>
        </div>
        <button type="button" class="btn-primary" id="kpiQuickAddBtn">+ เพิ่ม${isInc ? "รายรับ" : "รายจ่าย"}</button>
      </div>
      <div class="summary-list">
        ${
          groups.length
            ? groups
                .map(([name, amt]) => {
                  const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
                  return `
                    <div class="summary-row">
                      <div class="summary-row-top">
                        <strong>${name}</strong>
                        <span>${fmtTHB(amt)} (${pct}%)</span>
                      </div>
                      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${isInc ? "var(--green)" : "var(--red)"}"></div></div>
                    </div>
                  `;
                })
                .join("")
            : `<div class="panel-sub" style="text-align:center;padding:16px 0">ยังไม่มีรายการในหมวดนี้</div>`
        }
      </div>
    `;
    document.getElementById("kpiQuickAddBtn").addEventListener("click", () => {
      kpiSummaryModal.classList.add("hidden");
      openTxModal();
      UI.txDraft.kind = topic;
      syncTxDraftUI();
    });
  } else if (topic === "flow") {
    titleEl.textContent = "สรุปคงเหลือสุทธิ";
    const saveRate = s.income > 0 ? Math.round((s.flow / s.income) * 100) : 0;
    const daysCount = Math.max(1, Math.round((new Date(period.end + "T12:00:00Z") - new Date(period.start + "T12:00:00Z")) / 86400000) + 1);
    const avgExp = Math.round(s.expense / daysCount);

    bodyEl.innerHTML = `
      <div class="summary-hero">
        <div>
          <div class="panel-sub">กระแสเงินสดสุทธิ (รายรับ – รายจ่าย)</div>
          <div class="summary-hero-val" style="color:${s.flow >= 0 ? "var(--green)" : "var(--red)"}">${fmtTHB(s.flow, true)}</div>
        </div>
        <span class="pill ${s.flow >= 0 ? "green" : "red"}">${s.income > 0 ? `ออม ${saveRate}%` : "รอบนี้"}</span>
      </div>
      <div class="summary-list">
        <div class="summary-row"><div class="summary-row-top"><span>↙ รายรับทั้งหมด</span><strong style="color:var(--green)">+${fmtTHB(s.income)}</strong></div></div>
        <div class="summary-row"><div class="summary-row-top"><span>↗ รายจ่ายทั้งหมด</span><strong style="color:var(--red)">-${fmtTHB(s.expense)}</strong></div></div>
        <div class="summary-row"><div class="summary-row-top"><span>📅 ค่าใช้จ่ายเฉลี่ยต่อวัน (${daysCount} วัน)</span><strong>${fmtTHB(avgExp)}/วัน</strong></div></div>
      </div>
    `;
  } else {
    titleEl.textContent = "สรุปเงินใช้ได้จริงและหนี้สิน";
    const netWorth = s.actual - s.debt;
    bodyEl.innerHTML = `
      <div class="summary-hero">
        <div>
          <div class="panel-sub">ความมั่งคั่งสุทธิ (สินทรัพย์ – หนี้สิน)</div>
          <div class="summary-hero-val" style="color:${netWorth >= 0 ? "var(--text-primary)" : "var(--red)"}">${fmtTHB(netWorth)}</div>
        </div>
        <button type="button" class="btn-secondary" id="kpiGoAccBtn">จัดการบัญชี</button>
      </div>
      <div class="summary-list">
        ${DB.accounts
          .map((a) => {
            const bal = calcBalance(a, DB.transactions, period.end);
            const liab = isLiability(a);
            const icon = ACCOUNT_KINDS.find((k) => k.kind === a.kind)?.icon || "💼";
            return `
              <div class="summary-row">
                <div class="summary-row-top">
                  <span>${icon} ${a.name}</span>
                  <strong style="color:${liab && bal > 0 ? "var(--red)" : "var(--text-primary)"}">${liab ? `หนี้ ${fmtTHB(bal)}` : fmtTHB(bal)}</strong>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
    document.getElementById("kpiGoAccBtn").addEventListener("click", () => {
      kpiSummaryModal.classList.add("hidden");
      switchView("accounts");
    });
  }

  kpiSummaryModal.classList.remove("hidden");
}

const THEMES = [
  { id: "dark", label: "ดำ (Obsidian)", sub: "โทนมืดคมชัด หรูหรา", barColor: "#090b10", isLight: false, swatches: ["#090b10", "#131722", "#6366f1"] },
  { id: "dark-grey", label: "เทาเข้ม (Dark Grey)", sub: "โทนเทาสบายตา ไม่ตัดจ้า", barColor: "#181a20", isLight: false, swatches: ["#181a20", "#242832", "#818cf8"] },
  { id: "light", label: "ขาว มินิมอล", sub: "สะอาดตา อ่านง่ายกลางวัน", barColor: "#f6f7fb", isLight: true, swatches: ["#f6f7fb", "#ffffff", "#5b5ce6"] },
  { id: "gold-light", label: "ทองอ่อน สว่าง", sub: "อบอุ่นพรีเมียม โทนแชมเปญ", barColor: "#faf6ee", isLight: true, swatches: ["#faf6ee", "#ffffff", "#b8862d"] },
  { id: "mint-pastel", label: "เขียวพาสเทล มินิมอล", sub: "ผ่อนคลาย สดชื่นสบายตา", barColor: "#f1f8f4", isLight: true, swatches: ["#f1f8f4", "#ffffff", "#24946c"] },
  { id: "gundam-hud", label: "กันดั้ม นีออน (RX Dark)", sub: "เกราะมืด แสงไซออน-แดง-ทอง", barColor: "#050811", isLight: false, swatches: ["#050811", "#00e5ff", "#ff2a54"] },
  { id: "gundam-white", label: "กันดั้ม เกราะขาว (RX Light)", sub: "เกราะไทเทเนียม กรอบแสงสี", barColor: "#edf2f9", isLight: true, swatches: ["#edf2f9", "#00b8e6", "#e11d48"] },
];

const themePickerModal = document.getElementById("themePickerModal");

function closeModalSmooth(el) {
  if (!el || el.classList.contains("hidden")) return;
  el.classList.add("closing");
  setTimeout(() => {
    el.classList.add("hidden");
    el.classList.remove("closing");
  }, 150);
}

function applyTheme(themeId, notify = false) {
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  if (theme.id === "dark") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme.id);

  const sideLbl = document.getElementById("sidebarThemeText");
  if (sideLbl) sideLbl.textContent = `🎨 ${theme.label}`;

  // Sync Android top status bar & bottom navigation bar colors!
  if (window.WitchyNative && typeof window.WitchyNative.setSystemBars === "function") {
    window.WitchyNative.setSystemBars(theme.barColor, theme.isLight);
  }

  setSetting("theme", theme.id);
  saveDB();

  // Auto-activate matching Gundam Mecha icon pack when user selects a Gundam HUD theme (still freely changeable!)
  if (notify && (theme.id === "gundam-hud" || theme.id === "gundam-white")) {
    applyIconTheme("gundam", false);
  }

  if (notify) {
    showToast(`เปลี่ยนเป็นธีม "${theme.label}" แล้ว`);
  }
}

function renderPackPreviewIcon(packUrl, key, size = 18) {
  const pos = WITCHBROOK_ICONS[key] || WITCHBROOK_ICONS.overview;
  return `<span class="wb-icon" style="background-image:url('${packUrl}');--ix:${pos[0]};--iy:${pos[1]};width:${size}px;height:${size}px;image-rendering:${packUrl.includes("witchbrook") ? "pixelated" : "auto"}"></span>`;
}

const ICON_THEMES = [
  {
    id: "classic",
    label: "คลาสสิค (Classic)",
    sub: "ไอคอนมินิมอลเรียบง่ายประจำหมวด",
    preview: `<span>💵</span><span>🍚</span><span>🍲</span><span>🍼</span>`,
  },
  {
    id: "magic",
    label: "เวทมนตร์ (Witchbrook)",
    sub: "แฟนตาซีเวทมนตร์โบราณสไตล์พิกเซล",
    preview: ["overview", "shabu", "baby", "travel"].map((k) => renderPackPreviewIcon("assets/witchbrook-magic-5x5.png", k, 19)).join(""),
  },
  {
    id: "greek",
    label: "เทพเจ้ากรีก (Olympus)",
    sub: "วิหารโอลิมปัส สายฟ้าซุส ตรีศูลโพไซดอน",
    preview: ["overview", "electric", "water", "travel"].map((k) => renderPackPreviewIcon("assets/greek-gods-5x5.png", k, 19)).join(""),
  },
  {
    id: "poke",
    label: "โปเกมอน (Poké Vector)",
    sub: "โปเกบอล โพชั่นสี ไข่ฟัก คมชัดไร้พิกเซล",
    preview: ["overview", "electric", "health", "shopping"].map((k) => renderPackPreviewIcon("assets/pokemon-pixel-5x5.png", k, 19)).join(""),
  },
  {
    id: "gundam",
    label: "กันดั้ม (Gundam Mecha)",
    sub: "หัวกันดั้ม บีมเซเบอร์ ฮาโร่ โล่ RX-78",
    preview: ["overview", "electric", "debt", "baby"].map((k) => renderPackPreviewIcon("assets/gundam-mecha-5x5.png", k, 19)).join(""),
  },
];

function applyIconTheme(iconThemeId, notify = false) {
  const valid = ICON_THEMES.some((t) => t.id === iconThemeId) ? iconThemeId : "classic";
  document.documentElement.setAttribute("data-icon-pack", valid);
  setSetting("iconTheme", valid);
  saveDB();
  renderChromeIcons();
  renderTopAndSidebar();
  renderView();
  if (notify) {
    const label = ICON_THEMES.find((t) => t.id === valid)?.label || valid;
    showToast(`เปลี่ยนชุดไอคอนเป็น "${label}" แล้ว`);
  }
}

// Task Planner & Alarm Clock Engine
const taskModal = document.getElementById("taskModal");
const alarmRingModal = document.getElementById("alarmRingModal");
const REMIND_OPTIONS = [0, 5, 10, 15, 30, 60];
let alarmAudioCtx = null;
let alarmLoopTimer = null;
let activeRingingTask = null;

function playAlarmBeepBurst() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!alarmAudioCtx) alarmAudioCtx = new Ctx();
    if (alarmAudioCtx.state === "suspended") alarmAudioCtx.resume();

    const now = alarmAudioCtx.currentTime;
    [0, 0.18, 0.36, 0.54].forEach((offset, i) => {
      const osc = alarmAudioCtx.createOscillator();
      const gain = alarmAudioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 1046.5, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.28, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(alarmAudioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  } catch (_) {}
}

function startInAppAlarm(task, customBody) {
  stopInAppAlarm(false);
  activeRingingTask = task;
  document.getElementById("alarmRingTitle").textContent = task.title;
  document.getElementById("alarmRingBody").textContent = customBody || `ถึงเวลานัดหมาย ${task.time} น. (${thaiDate(task.date)})`;
  alarmRingModal.classList.remove("hidden");
  playAlarmBeepBurst();
  alarmLoopTimer = setInterval(playAlarmBeepBurst, 1300);
}

function stopInAppAlarm(hideModal = true) {
  if (alarmLoopTimer) {
    clearInterval(alarmLoopTimer);
    alarmLoopTimer = null;
  }
  if (window.WitchyNative && typeof window.WitchyNative.stopAlarmSound === "function") {
    window.WitchyNative.stopAlarmSound();
  }
  if (hideModal) {
    closeModalSmooth(alarmRingModal);
    activeRingingTask = null;
  }
}

function getTaskTriggerMs(t) {
  if (!t || !t.date || !t.time) return 0;
  const due = new Date(`${t.date}T${t.time}:00`).getTime();
  if (!Number.isFinite(due)) return 0;
  return due - (Number(t.remindBefore) || 0) * 60000;
}

function scheduleTaskAlarmNative(t) {
  if (!window.WitchyNative || typeof window.WitchyNative.scheduleTaskAlarm !== "function") return;
  if (t.done) return;
  const triggerAt = getTaskTriggerMs(t);
  if (triggerAt > Date.now()) {
    const msg = t.remindBefore > 0 ? `อีก ${t.remindBefore} นาที (${t.time} น.)` : `ถึงเวลา ${t.time} น. แล้ว`;
    window.WitchyNative.scheduleTaskAlarm(t.id, t.title, msg, triggerAt);
  }
}

function cancelTaskAlarmNative(taskId) {
  if (window.WitchyNative && typeof window.WitchyNative.cancelTaskAlarm === "function") {
    window.WitchyNative.cancelTaskAlarm(taskId);
  }
}

function checkDueTaskAlarms() {
  const nowMs = Date.now();
  for (const t of DB.tasks || []) {
    if (t.done) continue;
    const triggerAt = getTaskTriggerMs(t);
    if (!triggerAt) continue;
    const key = `${t.date} ${t.time} ${t.remindBefore}`;
    if (nowMs >= triggerAt && nowMs <= triggerAt + 120000 && t.alarmedAt !== key) {
      t.alarmedAt = key;
      saveDB();
      const body = t.remindBefore > 0 ? `เตือนล่วงหน้า ${t.remindBefore} นาที (นัดเวลา ${t.time} น.)` : `ถึงเวลานัดหมาย ${t.time} น.`;
      startInAppAlarm(t, body);
      break;
    }
  }
}

function renderTaskModalOptions() {
  document.getElementById("taskDateDisplay").textContent = thaiDate(UI.taskDraft.date);
  document.getElementById("taskQuadGrid").innerHTML = TASK_QUADRANTS.map(
    (q) => `
    <button type="button" class="preset-card ${UI.taskDraft.quadrant === q.id ? "active" : ""}" data-tquad="${q.id}" style="padding:8px 10px">
      <span class="p-title" style="color:${q.color}">${q.icon} ${q.label}</span>
    </button>
  `
  ).join("");
  document.querySelectorAll("[data-tquad]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.taskDraft.quadrant = btn.getAttribute("data-tquad");
      renderTaskModalOptions();
    });
  });

  document.getElementById("taskRemindPills").innerHTML = REMIND_OPTIONS.map(
    (m) => `
    <button type="button" class="cycle-pill ${UI.taskDraft.remindBefore === m ? "active" : ""}" data-trem="${m}">
      ${m === 0 ? "ตรงเวลา" : `ก่อน ${m} น.`}
    </button>
  `
  ).join("");
  document.querySelectorAll("[data-trem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      UI.taskDraft.remindBefore = Number(btn.getAttribute("data-trem"));
      renderTaskModalOptions();
    });
  });
}

function openTaskModal(editId = null, defaultDate = null) {
  const t = editId ? (DB.tasks || []).find((x) => x.id === editId) : null;
  document.getElementById("taskEditId").value = t ? t.id : "";
  document.getElementById("taskModalTitle").textContent = t ? "แก้ไขตารางงาน" : "เพิ่มตารางงาน / แจ้งเตือน";
  document.getElementById("deleteTaskBtn").classList.toggle("hidden", !t);
  document.getElementById("taskTitle").value = t ? t.title : "";
  document.getElementById("taskTime").value = t ? t.time || "09:00" : "09:00";

  UI.taskDraft = {
    date: t ? t.date : defaultDate || UI.selectedDate || todayISO(),
    quadrant: t ? t.quadrant : "ui",
    remindBefore: t ? Number(t.remindBefore || 0) : 15,
  };
  renderTaskModalOptions();
  taskModal.classList.remove("hidden");
  document.getElementById("taskTitle").focus();
}

document.getElementById("closeTaskModalBtn").addEventListener("click", () => closeModalSmooth(taskModal));
document.getElementById("cancelTaskModalBtn").addEventListener("click", () => closeModalSmooth(taskModal));
document.getElementById("taskDatePickerBtn").addEventListener("click", () => {
  openDatePicker(UI.taskDraft.date, (iso) => {
    UI.taskDraft.date = iso;
    renderTaskModalOptions();
  });
});
document.getElementById("testAlarmBtn").addEventListener("click", () => {
  const title = document.getElementById("taskTitle").value.trim() || "ทดสอบเสียงนาฬิกาปลุก";
  startInAppAlarm({ id: "test", title, date: UI.taskDraft.date, time: document.getElementById("taskTime").value || "09:00" }, "ตัวอย่างเสียงแจ้งเตือนก่อนถึงเวลา");
});
document.getElementById("stopAlarmBtn").addEventListener("click", () => stopInAppAlarm(true));
document.getElementById("snoozeAlarmBtn").addEventListener("click", () => {
  if (activeRingingTask && activeRingingTask.id !== "test") {
    const snoozeMs = Date.now() + 5 * 60000;
    if (window.WitchyNative && typeof window.WitchyNative.scheduleTaskAlarm === "function") {
      window.WitchyNative.scheduleTaskAlarm(activeRingingTask.id, activeRingingTask.title, "เลื่อนปลุก 5 นาที", snoozeMs);
    }
    showToast("เลื่อนแจ้งเตือนอีก 5 นาทีแล้ว");
  }
  stopInAppAlarm(true);
});

document.getElementById("deleteTaskBtn").addEventListener("click", () => {
  const id = document.getElementById("taskEditId").value;
  if (!id) return;
  cancelTaskAlarmNative(id);
  DB.tasks = (DB.tasks || []).filter((x) => x.id !== id);
  saveDB();
  closeModalSmooth(taskModal);
  renderView();
  showToast("ลบตารางงานแล้ว");
});

document.getElementById("taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("taskEditId").value;
  const title = document.getElementById("taskTitle").value.trim();
  const time = document.getElementById("taskTime").value || "09:00";
  if (!title) return;
  if (!Array.isArray(DB.tasks)) DB.tasks = [];

  if (window.WitchyNative && typeof window.WitchyNative.requestNotifyPermission === "function") {
    window.WitchyNative.requestNotifyPermission();
  }

  let savedTask;
  if (editId) {
    savedTask = DB.tasks.find((x) => x.id === editId);
    if (savedTask) {
      savedTask.title = title;
      savedTask.date = UI.taskDraft.date;
      savedTask.time = time;
      savedTask.quadrant = UI.taskDraft.quadrant;
      savedTask.remindBefore = UI.taskDraft.remindBefore;
      savedTask.alarmedAt = "";
    }
    showToast("อัปเดตตารางงานและตั้งปลุกแล้ว");
  } else {
    savedTask = {
      id: uid(),
      title,
      date: UI.taskDraft.date,
      time,
      quadrant: UI.taskDraft.quadrant,
      remindBefore: UI.taskDraft.remindBefore,
      done: false,
      alarmedAt: "",
    };
    DB.tasks.push(savedTask);
    showToast(`เพิ่ม "${title}" และตั้งปลุกแล้ว`);
  }

  if (savedTask) scheduleTaskAlarmNative(savedTask);
  saveDB();
  closeModalSmooth(taskModal);
  renderView();
});

setInterval(() => {
  const clk = document.getElementById("liveClockText");
  if (clk) {
    const now = new Date();
    clk.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} น.`;
  }
  checkDueTaskAlarms();
}, 5000);

function openThemePicker() {
  closeDrawer();
  const curColor = getSetting("theme", "dark");
  const curIcon = getSetting("iconTheme", "classic");

  const iconGrid = document.getElementById("iconThemePresetGrid");
  iconGrid.innerHTML = ICON_THEMES.map(
    (it) => `
    <button type="button" class="preset-card ${it.id === curIcon ? "active" : ""}" data-pick-icon-theme="${it.id}">
      <div class="icon-preview-strip">${it.preview}</div>
      <span class="p-title">${it.label}</span>
      <span class="p-sub">${it.sub}</span>
    </button>
  `
  ).join("");
  iconGrid.querySelectorAll("[data-pick-icon-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyIconTheme(btn.getAttribute("data-pick-icon-theme"), true);
      openThemePicker();
    });
  });

  const grid = document.getElementById("themePresetGrid");
  grid.innerHTML = THEMES.map(
    (t) => `
    <button type="button" class="preset-card ${t.id === curColor ? "active" : ""}" data-pick-theme="${t.id}">
      <div class="theme-swatch-row">
        ${t.swatches.map((hex) => `<span class="theme-swatch" style="background:${hex}"></span>`).join("")}
      </div>
      <span class="p-title">${t.label}</span>
      <span class="p-sub">${t.sub}</span>
    </button>
  `
  ).join("");
  grid.querySelectorAll("[data-pick-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.getAttribute("data-pick-theme"), true);
      openThemePicker();
    });
  });
  themePickerModal.classList.remove("hidden");
}

document.getElementById("cycleThemeBtn").addEventListener("click", openThemePicker);
const openThemeSidebarBtn = document.getElementById("openThemeSidebarBtn");
if (openThemeSidebarBtn) openThemeSidebarBtn.addEventListener("click", openThemePicker);
document.getElementById("closeThemePickerBtn").addEventListener("click", () => closeModalSmooth(themePickerModal));

window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openTxModal();
  }
  if (e.key === "Escape") {
    [txModal, accModal, periodPickerModal, editPeriodModal, presetPickerModal, datePickerModal, catModal, kpiSummaryModal, themePickerModal, taskModal].forEach((m) => closeModalSmooth(m));
    closeDrawer();
  }
});

window.WitchyBack = function () {
  if (!alarmRingModal.classList.contains("hidden")) {
    stopInAppAlarm(true);
    return true;
  }
  const modals = [taskModal, themePickerModal, kpiSummaryModal, presetPickerModal, datePickerModal, editPeriodModal, periodPickerModal, catModal, accModal, txModal];
  for (const m of modals) {
    if (!m.classList.contains("hidden")) {
      closeModalSmooth(m);
      return true;
    }
  }
  if (sidebarEl.classList.contains("open")) {
    closeDrawer();
    return true;
  }
  if (UI.view !== "overview") {
    switchView("overview");
    return true;
  }
  return false;
};

// GitHub App Update Engine (Auto + Manual)
function openExternalUrlSafe(url) {
  if (!url) return;
  if (window.WitchyNative && typeof window.WitchyNative.openExternalUrl === "function") {
    window.WitchyNative.openExternalUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener");
}

function updateNavUpdateBadge() {
  const dot = document.getElementById("updateBadgeDot");
  if (dot) dot.classList.toggle("hidden", !UI.updateState.hasUpdate);
}

function handleUpdateCheckResult(res) {
  const u = UI.updateState;
  u.checking = false;
  const now = new Date();
  u.checkedAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} น.`;
  const silent = Boolean(res?.silent);

  if (!res || !res.ok) {
    u.errorMsg = res?.error || "เชื่อมต่อ GitHub ไม่สำเร็จ";
    updateNavUpdateBadge();
    if (UI.view === "settings") renderView();
    if (!silent) showToast(`ตรวจอัปเดตไม่สำเร็จ: ${u.errorMsg}`);
    return;
  }

  u.errorMsg = "";
  u.latestTag = res.tag || "";
  u.latestName = res.name || res.tag || "";
  u.latestBody = res.body || "";
  u.htmlUrl = res.htmlUrl || GITHUB_LATEST_URL;
  u.apkUrl = res.apkUrl || "";
  u.apkName = res.apkName || "";
  u.apkSize = Number(res.apkSize || 0);
  u.hasUpdate = isNewerVersion(u.latestTag, getInstalledVersionLabel());
  updateNavUpdateBadge();

  if (u.hasUpdate) {
    const mode = getSetting("updateMode", "auto");
    if (silent && mode !== "manual" && u.autoTriggeredTag !== u.latestTag) {
      u.autoTriggeredTag = u.latestTag;
      if (window.WitchyNative && typeof window.WitchyNative.downloadAndInstallUpdate === "function" && u.apkUrl) {
        showToast(`พบเวอร์ชันใหม่ ${u.latestTag} — กำลังดาวน์โหลดอัตโนมัติ...`);
        startApkDownload();
      } else {
        showToast(`พบเวอร์ชันใหม่ ${u.latestTag} — เปิดตั้งค่าเพื่อดาวน์โหลด`);
      }
    } else if (!silent) {
      showToast(`พบเวอร์ชันใหม่ ${u.latestTag} พร้อมอัปเดต!`);
    }
  } else if (!silent) {
    showToast(`คุณใช้เวอร์ชันล่าสุดแล้ว (${getInstalledVersionLabel()})`);
  }

  if (UI.view === "settings" || UI.view === "overview") renderView();
}

function handleUpdateProgress(p) {
  const u = UI.updateState;
  if (!p) return;
  if (p.status === "downloading") {
    u.downloading = true;
    u.progress = Number(p.percent || 0);
    u.statusMsg = p.message || `กำลังดาวน์โหลด ${u.progress}%`;
    u.errorMsg = "";
  } else if (p.status === "downloaded" || p.status === "ready") {
    u.downloading = false;
    u.progress = 100;
    u.statusMsg = p.message || "เปิดหน้าติดตั้งแอปแล้ว";
  } else if (p.status === "need_permission") {
    u.downloading = false;
    u.statusMsg = p.message || "กรุณาอนุญาตติดตั้งแอปที่ไม่รู้จักแล้วกดย้อนกลับ";
    showToast(u.statusMsg);
  } else if (p.status === "error") {
    u.downloading = false;
    u.errorMsg = p.message || "ดาวน์โหลดไม่สำเร็จ";
    u.statusMsg = "";
    showToast(`อัปเดตไม่สำเร็จ: ${u.errorMsg}`);
  }
  if (UI.view === "settings" || UI.view === "overview") renderView();
}

window.__onNativeUpdateCheck = handleUpdateCheckResult;
window.__onNativeUpdateProgress = handleUpdateProgress;

async function checkForAppUpdate(silent = false) {
  const u = UI.updateState;
  if (u.checking || u.downloading) return;
  u.checking = true;
  u.errorMsg = "";
  if (UI.view === "settings") renderView();

  if (window.WitchyNative && typeof window.WitchyNative.checkAppUpdate === "function") {
    window.WitchyNative.checkAppUpdate(Boolean(silent));
    return;
  }

  // Fallback for web browser preview
  try {
    const resp = await fetch(GITHUB_LATEST_API, { headers: { Accept: "application/vnd.github+json" } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const rel = await resp.json();
    const asset = (rel.assets || []).find((a) => String(a.name || "").toLowerCase().endsWith(".apk"));
    handleUpdateCheckResult({
      ok: true,
      silent,
      tag: rel.tag_name || "",
      name: rel.name || rel.tag_name || "",
      body: rel.body || "",
      htmlUrl: rel.html_url || GITHUB_LATEST_URL,
      apkUrl: asset?.browser_download_url || "",
      apkName: asset?.name || "",
      apkSize: asset?.size || 0,
    });
  } catch (err) {
    handleUpdateCheckResult({ ok: false, silent, error: err?.message || "network error" });
  }
}

function startApkDownload() {
  const u = UI.updateState;
  if (!u.apkUrl) {
    openExternalUrlSafe(u.htmlUrl || GITHUB_LATEST_URL);
    return;
  }
  if (window.WitchyNative && typeof window.WitchyNative.downloadAndInstallUpdate === "function") {
    u.downloading = true;
    u.progress = 0;
    u.errorMsg = "";
    u.statusMsg = "กำลังเริ่มดาวน์โหลดไฟล์ APK...";
    if (UI.view === "settings" || UI.view === "overview") renderView();
    window.WitchyNative.downloadAndInstallUpdate(u.apkUrl);
  } else {
    openExternalUrlSafe(u.apkUrl || u.htmlUrl || GITHUB_LATEST_URL);
  }
}

// Init
loadDB();
applyTheme(getSetting("theme", "dark"), false);
applyIconTheme(getSetting("iconTheme", "classic"), false);
renderTopAndSidebar();
renderView(true);
(DB.tasks || []).forEach(scheduleTaskAlarmNative);
if (getSetting("updateMode", "auto") !== "manual") {
  setTimeout(() => checkForAppUpdate(true), 1500);
}
