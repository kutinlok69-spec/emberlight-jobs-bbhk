"use strict";
const app = document.getElementById("app");
const nav = document.getElementById("nav");
if (!window.DATA) {
  app.textContent = "找不到同資料夾的 data.js。";
  throw new Error("no data");
}
const DATA = window.DATA;
const JOB = Object.create(null);
const SKILL = Object.create(null);
const BYJOB = Object.create(null);
for (const j of DATA.jobs) JOB[j.id] = j;
for (const s of DATA.skills) {
  SKILL[s.id] = s;
  (BYJOB[s.job] || (BYJOB[s.job] = [])).push(s);
}
for (const id in BYJOB) BYJOB[id].sort((a, b) => a.slot - b.slot);
const LINES = ["sword", "scout", "mage", "priest", "merchant", "tamer", "performer", "martial"];
const TIER = ["初始", "一轉", "二轉", "三轉"];
const COLS = ["物理攻擊", "魔法攻擊", "自身強化", "輔助"];
const STATN = { str: "力量", agi: "敏捷", vit: "體魄", int: "智力", dex: "靈巧", luk: "幸運" };
const STAT = {
  atk: ["物攻", ""], matk: ["魔攻", ""], atkPct: ["物攻", "%"], matkPct: ["魔攻", "%"],
  hit: ["命中", ""], flee: ["迴避", ""], fleePct: ["迴避", "%"], def: ["物防", ""], defPct: ["物防", "%"], mdef: ["魔防", ""],
  hp: ["生命", ""], hpPct: ["最大生命", "%"], spPct: ["最大魔力", "%"], spRegen: ["魔力回復", ""],
  hpRegen: ["生命回復", ""], crit: ["暴擊率", "%"], critDmg: ["暴擊傷害", "%"], aspdPct: ["攻速", "%"],
  range: ["射程", ""], healPct: ["治療量", "%"], lifesteal: ["吸血", "%"], expPct: ["經驗", "%"],
  dropPct: ["掉寶率", "%"], luk: ["幸運", ""]
};
const KIND = { phys: "物理", magic: "魔法", buff: "增益", heal: "治療", shield: "護盾", summon: "召喚" };
const TARGET = { single: "單體", around: "身邊", aoe: "範圍", line: "直線", chain: "連鎖", self: "自身" };
const KEY = "emberlight-job-sim-v1";

const S = {
  tab: "patch", line: "", job: "paladin", skillJob: "paladin", skill: "",
  q: "", show: 10, over: 10, lv: 80, a: "paladin", b: "darkknight",
  allocA: {}, allocB: {}, wjob: "all", wslot: "all", wid: "", ref: 0,
  capAspd: 3.2, capLv: 80, capHit: 0, capKind: "melee", capCrit: 40, capRank: "boss", capCritJob: false,
  balAtk: 2000, balAtkPct: 0, balCrit: 90, balSkill: 0, balCd: 180, balRank: "boss", balCritJob: false,
  balAtkKind: "flat", balAtkAdd: 42, balCdAdd: 12.6, balN: 8, balTier: 9,
  balPkSoft: false, balPkFrom: 300, balPkMul: 0.5,
  stLv: 80, stJob: "paladin",
  pts: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 },
  rfFrom: 6, rfTo: 10, rfTier: 9, rfKind: "weapon", rfBless: false, rfDust: false, rfCharm: "none",
  afTier: 9, afSlot: "weapon", afLocks: 0, afDeep: false, afRarity: 3,
  flMap: 13, flRarity: 4,
  setTier: 9, setRarity: 4, setCount: 8, setRef: 9,
  set2Tier: 9, set2Rarity: 4, set2Count: 4,
  set3Tier: 10, set3Rarity: 4, set3Count: 4,
  exFrom: 70, exTo: 80, exTier: 3, exPot: 0, exScroll: false, exPass: false, exLamp: false, exPk: false,
  exGap: 1, exChase: 0, exGear: 0, exExtra: 1, exDay: 8
};
S.skill = (BYJOB.paladin && BYJOB.paladin[0].id) || DATA.skills[0].id;

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function r1(v) { return Math.round(Number(v) * 10) / 10; }
function r2(v) { return Math.round(Number(v) * 100) / 100; }
function statText(k, v) {
  if (k === "hpRegen") return "每秒回血 等級×" + r1(v * 0.25);
  const m = STAT[k] || [k, ""];
  return m[0] + " +" + r1(v) + m[1];
}
function kindName(sk) { return sk.type === "passive" ? "被動" : (KIND[sk.kind] || "主動"); }
function colName(sk) { return sk.slot === 8 ? "大招" : (COLS[sk.col] || ""); }
function pathOf(jobId) {
  const out = [];
  let j = JOB[jobId];
  while (j) { out.unshift(j); j = j.parent ? JOB[j.parent] : null; }
  return out;
}
function skillsOf(jobId) {
  const order = pathOf(jobId).map((j) => j.id);
  const list = [];
  for (const id of order) if (BYJOB[id]) list.push(...BYJOB[id]);
  return list;
}
function legalJob(jobId, lv) {
  let j = JOB[jobId];
  while (j && j.tier && lv < DATA.jobLv[j.tier]) j = JOB[j.parent];
  return j;
}
function stayMul(job, lv) {
  const next = DATA.jobLv[job.tier + 1];
  return next && lv >= next ? DATA.stay : 1;
}
function pointsOf(lv, tier) { return Math.max(0, lv - 1) + tier * 3; }
function stepAt(toLv) { return DATA.step[Math.max(0, Math.min(9, toLv - 1))]; }
function sumStep(toLv) {
  let n = 0;
  for (let i = 1; i <= toLv && i <= 10; i++) n += DATA.step[i - 1];
  return n;
}
function costTo(job, charLv, sk, toLv) {
  const mul = stayMul(job, charLv);
  if (job.id === "adventurer") {
    if (mul === 1) return 1;
    return sk.attack ? 1 : DATA.advSupport;
  }
  return stepAt(toLv) * mul;
}
function capOf(job, sk) {
  if (sk.job === "adventurer" && job.id !== "adventurer") return Math.min(sk.maxLv, 10);
  return sk.maxLv > 100 ? 200 : sk.maxLv;
}
function freeIds(jobId) {
  const set = new Set(["adventurer_0"]);
  for (const j of pathOf(jobId)) if (j.tier) set.add(j.first);
  return set;
}
function ensure(alloc, jobId) {
  for (const id of freeIds(jobId)) if ((alloc[id] || 0) < 1) alloc[id] = 1;
}
function spent(job, charLv, alloc) {
  const free = freeIds(job.id);
  let n = 0;
  for (const sk of skillsOf(job.id)) {
    const lv = alloc[sk.id] || 0;
    const start = free.has(sk.id) ? 2 : 1;
    for (let L = start; L <= lv; L++) n += costTo(job, charLv, sk, L);
  }
  return n;
}
function leftPts(job, charLv, alloc) { return pointsOf(charLv, job.tier) - spent(job, charLv, alloc); }
function raiseBlock(job, charLv, alloc, sk) {
  const lv = alloc[sk.id] || 0;
  if (lv + 1 > capOf(job, sk)) return "已經滿級";
  if (charLv < sk.unlock) return "需要角色 Lv." + sk.unlock;
  if (sk.prereq && (alloc[sk.prereq] || 0) < DATA.prereq) return "先把「" + SKILL[sk.prereq].name + "」點到 " + DATA.prereq + " 級";
  const c = costTo(job, charLv, sk, lv + 1);
  const left = leftPts(job, charLv, alloc);
  if (left < c) return "這一級要 " + c + " 點，還差 " + (c - left) + " 點";
  return "";
}
function dropBlock(job, alloc, sk) {
  const lv = alloc[sk.id] || 0;
  const min = freeIds(job.id).has(sk.id) ? 1 : 0;
  if (lv <= min) return min ? "轉職送的 1 級不能退" : "已經是 0";
  if (lv - 1 < DATA.prereq && skillsOf(job.id).some((s) => s.prereq === sk.id && (alloc[s.id] || 0) > 0)) {
    return "下一招已經點了，這招不能低於 " + DATA.prereq + " 級";
  }
  return "";
}
function rowAt(sk, lv) {
  if (lv >= 1 && lv <= 10) return sk.levels[lv - 1];
  const c = sk.curve;
  const sv = (p) => (p ? p[0] + p[1] * (lv - 1) : null);
  const row = { mul: c.mul ? Math.round(sv(c.mul)) : null, sp: c.sp ? Math.round(sv(c.sp)) : null };
  if (c.passive) {
    row.passive = {};
    for (const k in c.passive) row.passive[k] = c.passive[k] * lv;
  }
  if (c.buff) {
    row.buff = { dur: c.buff.dur, stats: {} };
    for (const k in c.buff.stats) row.buff.stats[k] = sv(c.buff.stats[k]);
  }
  if (c.shield) row.shield = sv(c.shield);
  if (c.heal) row.heal = [Math.round(sv(c.heal.base)), sv(c.heal.matk)];
  if (c.pull) row.pull = [c.pull[0] + c.pull[1] * lv, c.pull[2] + c.pull[3] * lv];
  if (c.aura) row.aura = c.aura + 10 * lv;
  if (c.dot) row.dot = Math.round(sv(c.dot));
  return row;
}
function castRoute(jobId, sk) {
  const owner = sk.route || 1;
  if (!jobId || sk.pull || !(sk.kind === "phys" || sk.kind === "magic" || sk.kind === "summon")) return owner;
  const line = [];
  for (let j = JOB[jobId]; j; j = j.parent ? JOB[j.parent] : null) line.unshift(j);
  let support = (JOB[jobId] && JOB[jobId].supportMul) || 1;
  for (const a of line) {
    if (a.id === jobId || !(a.supportMul > 1)) continue;
    let anc = JOB[a.id];
    let hit = false;
    while (anc) {
      if (anc.id === sk.job) hit = true;
      anc = anc.parent ? JOB[anc.parent] : null;
    }
    if (hit) support = Math.max(support, a.supportMul);
  }
  return Math.round(owner * support * 1000) / 1000;
}
function bits(sk, row, jobId) {
  const out = [];
  const route = castRoute(jobId || sk.job, sk);
  if (row.mul != null) {
    const label = sk.kind === "summon" ? "召喚物攻擊 " + row.mul + "%" : "傷害 " + row.mul + "%";
    out.push(route !== 1 ? label + "（打出去 ×" + route + "）" : label);
  }
  if (row.sp != null) out.push("耗魔 " + row.sp);
  if (sk.spPct) out.push("耗魔 最大魔力 " + sk.spPct + "%");
  if (row.passive) out.push(Object.entries(row.passive).map(([k, v]) => statText(k, v)).join("、"));
  if (row.buff) {
    const parts = Object.entries(row.buff.stats).map(([k, v]) => statText(k, v));
    out.push(row.buff.dur + " 秒 " + parts.join("、"));
  }
  if (row.shield != null) out.push("護盾 " + r1(row.shield) + "% 生命，" + sk.shieldDur + " 秒");
  if (row.heal) out.push("治療 " + row.heal[0] + " ＋ 魔攻×" + r2(row.heal[1]));
  if (row.pull) out.push("範圍 " + row.pull[0] + "，最多 " + row.pull[1] + " 隻");
  if (row.aura) out.push("掛機引怪 " + row.aura);
  if (row.dot) out.push("持續傷害 " + row.dot + "%");
  return out;
}
function descAt(sk, lv) {
  if (Array.isArray(sk.desc)) return sk.desc[Math.max(0, Math.min(9, lv - 1))];
  return sk.desc;
}
function ratioText(r) {
  return Object.entries(STATN).map(([k, name]) => name + " " + (r[k] || 0)).join("、");
}
function passiveSum(job, alloc) {
  const sum = {};
  for (const sk of skillsOf(job.id)) {
    if (sk.type !== "passive") continue;
    const lv = alloc[sk.id] || 0;
    if (!lv) continue;
    const row = rowAt(sk, lv);
    if (!row.passive) continue;
    for (const k in row.passive) sum[k] = (sum[k] || 0) + row.passive[k];
  }
  return sum;
}
function side(which) {
  const jobId = which === "a" ? S.a : S.b;
  const alloc = which === "a" ? S.allocA : S.allocB;
  const legal = legalJob(jobId, S.lv);
  ensure(alloc, legal.id);
  return { which, jobId, alloc, legal, wanted: JOB[jobId] };
}
function packAlloc(which) {
  const s = side(which);
  const free = freeIds(s.legal.id);
  const parts = [];
  for (const sk of skillsOf(s.legal.id)) {
    const lv = s.alloc[sk.id] || 0;
    const base = free.has(sk.id) ? 1 : 0;
    if (lv > base) parts.push(sk.id + "." + lv);
  }
  return parts.join(",");
}
function simHash() {
  return "sim/" + S.lv + "/" + S.a + "/" + S.b + "/" + packAlloc("a") + "/" + packAlloc("b");
}
let lock = false;
function setHash(hash, replace) {
  const next = "#" + hash;
  if (location.hash === next) return;
  lock = true;
  if (replace) history.replaceState(null, "", next);
  else history.pushState(null, "", next);
  lock = false;
}
function saveSim() {
  localStorage.setItem(KEY, JSON.stringify({ lv: S.lv, a: S.a, b: S.b, allocA: S.allocA, allocB: S.allocB }));
  if (S.tab === "sim") setHash(simHash(), true);
}
function applyPack(alloc, text) {
  if (!text) return;
  for (const part of text.split(",")) {
    if (!part) continue;
    const dot = part.lastIndexOf(".");
    const id = part.slice(0, dot);
    const lv = parseInt(part.slice(dot + 1), 10);
    if (SKILL[id] && lv > 0) alloc[id] = Math.min(200, lv);
  }
}
function readHash() {
  const h = location.hash.replace(/^#/, "");
  if (h.startsWith("job/") && JOB[h.slice(4)]) {
    S.tab = "jobs";
    S.job = h.slice(4);
    S.line = JOB[S.job].line || "";
  } else if (h.startsWith("skill/") && SKILL[h.slice(6)]) {
    S.tab = "skills";
    S.skill = h.slice(6);
    S.skillJob = SKILL[S.skill].job;
    S.q = "";
  } else if (h.startsWith("sim/")) {
    const p = h.split("/");
    const lv = parseInt(p[1], 10);
    if (lv >= 1 && lv <= 150) S.lv = lv;
    if (JOB[p[2]]) S.a = p[2];
    if (JOB[p[3]]) S.b = p[3];
    S.allocA = {};
    S.allocB = {};
    applyPack(S.allocA, p[4] || "");
    applyPack(S.allocB, p[5] || "");
    S.tab = "sim";
  } else if (h === "gear" || h.startsWith("gear/")) {
    S.tab = "gear";
    const id = h.slice(5);
    if (id && window.WEAPONS && WEAPONS.weapons.some((w) => w.id === id)) S.wid = id;
  } else if (h === "skills" || h === "jobs" || h === "sim" || h === "gear" || h === "caps" || h === "stats" || h === "refine" || h === "drops" || h === "patch" || h === "affix" || h === "craft" || h === "awaken" || h === "qiyao" || h === "raid" || h === "surv" || h === "exp" || h === "flip" || h === "set" || h === "rift" || h === "bal") S.tab = h;
}
function loadStore() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!o) return;
    if (JOB[o.a]) S.a = o.a;
    if (JOB[o.b]) S.b = o.b;
    if (o.lv >= 1 && o.lv <= 150) S.lv = o.lv;
    if (o.allocA) S.allocA = o.allocA;
    if (o.allocB) S.allocB = o.allocB;
  } catch (e) { /* 壞掉的存檔就略過 */ }
}

function jobOptions(sel) {
  let html = "";
  html += "<option value=\"adventurer\"" + (sel === "adventurer" ? " selected" : "") + ">冒險者</option>";
  for (const line of LINES) {
    const jobs = DATA.jobs.filter((j) => j.line === line);
    html += "<optgroup label=\"" + esc(jobs[0].lineName) + "\">";
    for (const j of jobs) html += "<option value=\"" + j.id + "\"" + (j.id === sel ? " selected" : "") + ">" + esc(TIER[j.tier] + " " + j.name) + "</option>";
    html += "</optgroup>";
  }
  return html;
}
function playTag(j) {
  if (!j.play) return "";
  return "<span class=\"tag " + esc(j.play) + "\">" + esc(j.playName) + "</span>";
}
function navHTML() {
  const tabs = [["patch", "更新"], ["jobs", "職業"], ["skills", "技能"], ["sim", "轉職模擬"], ["gear", "首領裝備"], ["caps", "封頂"], ["stats", "配點"], ["bal", "平衡"], ["refine", "強化機率"], ["drops", "掉落"], ["rift", "萬象"], ["exp", "經驗"], ["affix", "洗鍊"], ["flip", "轉性"], ["craft", "合成"], ["awaken", "神話覺醒"], ["qiyao", "七曜"], ["raid", "團練"], ["surv", "燼夜求生"], ["set", "套裝"]];
  return tabs.map(([id, name]) => "<button type=\"button\" data-tab=\"" + id + "\" class=\"" + (S.tab === id ? "on" : "") + "\">" + name + "</button>").join("");
}

function viewJobs() {
  const lines = S.line ? [S.line] : LINES;
  const chips = ["<button type=\"button\" data-line=\"\" class=\"" + (S.line ? "" : "on") + "\">全部</button>"];
  for (const id of LINES) {
    const name = DATA.jobs.find((j) => j.line === id).lineName;
    chips.push("<button type=\"button\" data-line=\"" + id + "\" class=\"" + (S.line === id ? "on" : "") + "\">" + esc(name) + "</button>");
  }
  let cards = "";
  const showAdv = !S.line;
  if (showAdv) {
    const a = JOB.adventurer;
    cards += "<button type=\"button\" class=\"card" + (S.job === "adventurer" ? " on" : "") + "\" data-job=\"adventurer\" style=\"border-top-color:" + a.color + "\"><b>" + esc(a.name) + "</b><span>" + esc(a.role) + "</span></button>";
  }
  for (const line of lines) {
    for (const j of DATA.jobs.filter((x) => x.line === line)) {
      cards += "<button type=\"button\" class=\"card" + (S.job === j.id ? " on" : "") + "\" data-job=\"" + j.id + "\" style=\"border-top-color:" + j.color + "\"><b>" + esc(j.name) + "</b><span>" + esc(TIER[j.tier] + " · " + j.role) + "</span>" + playTag(j) + "</button>";
    }
  }
  return "<div class=\"chips\">" + chips.join("") + "</div><div class=\"grid\">" + cards + "</div>" + jobDetail(JOB[S.job]);
}
function jobChangeHTML(j) {
  const mul = {
    knight: ["練功 ×1.3，打首領 ×1.2。競技場不算。"],
    paladin: ["練功 ×1.3，打首領 ×1.35。競技場不算。"],
    darkknight: ["練功 ×1.3，打首領 ×1.2。競技場不算。", "物理欄的攻擊招另 ×1.5。技能頁的「打出去」已經乘過。引怪和持續傷害不乘。"],
    swordsaint: ["打首領 ×1.15。競技場不算。"],
    spellblade: ["打首領 ×1.25。競技場不算。"],
    sharpshooter: ["打首領 ×1.7，練功 ×1.4。競技場不算。"],
    warmonk: ["打首領 ×1.3。競技場不算。"],
    fatecaster: ["打首領 ×1.35。競技場不算。"],
    assassin: ["打首領 ×1.05。競技場不算。"],
    druid: ["打首領 ×1.05。競技場不算。"],
    summoner: ["只打世界首領 ×1.1。野外首領、副本首領、練功、PK 不變。"],
    gunner: ["練功 ×1.6。競技場不算。"],
    battledancer: ["練功 ×1.2。競技場不算。"],
    tycoon: ["練功 ×1.2，打首領 ×1.2。競技場不算。"],
    ranger: ["練功 ×1.4，打首領 ×1.45。競技場不算。"],
    qimaster: ["PK ×1.15。競技場不算。"],
    chronomancer: ["PK ×1.1。競技場不算。"],
    alchemist: ["自己放的物攻、魔攻、召喚招再 ×1.2。引怪、治療、增益、持續傷害不乘。", "PK 被打 ×0.75。"],
    bard: ["練功 ×1.2。競技場不算。", "PK 被打 ×0.85。", "自己放的物攻、魔攻、召喚招再 ×1.18。前階樂舞師的攻擊招也吃這條。"],
    troubadour: ["自己放的物攻、魔攻、召喚招再 ×1.15。引怪、治療、增益、持續傷害不乘。"],
    bishop: ["自己放的物攻、魔攻、召喚招再 ×1.18。前面祭司、神官的攻擊招也吃這條。", "PK 被打 ×0.9。"],
    warder: ["自己放的物攻、魔攻、召喚招再 ×1.15。引怪、治療、增益、持續傷害不乘。"],
    exorcist: ["自己放的物攻、魔攻、召喚招再 ×1.05。引怪、治療、增益、持續傷害不乘。"],
    berserker: ["PK 被打 ×0.8。"],
    spearmaster: ["PK 被打 ×0.8。"],
    warden: ["PK 被打 ×0.95。"],
    ninja: ["自己的攻擊招 ×1.4。技能頁的「打出去」已經乘過。引怪和持續傷害不乘。"]
  };
  const skill = {
    swordsman: ["盾牆衝擊 10 級約 291%。"],
    knight: ["堅韌體魄把最大生命轉成物攻或魔攻，較高的一邊。1 到 10 級是滿級的 3、6、10、14、19、27、37、50、72、100%。每級生命係數 1.5%。沒有上限。PK、競技場只吃 30%。傭兵借招沒有這條。", "旋風劍 10 級約 343%。"],
    darkknight: ["恐懼咆哮 1 級範圍 180，每級 +10，10 級 270。最多隻數仍是 1 級 6 隻，每級 +1，10 級 15 隻。"],
    spellblade: ["符文連擊 10 級每下 429%。重劍爆破 10 級 1082%。", "魔力迴路每級魔攻、物攻各 +2.5%。", "火焰附魔、冰雷雙刃放完 8 秒，普攻附加對應屬性傷害。1 級 5.5%，每級 +0.5%，10 級 10%。後放的蓋掉先放的。"],
    bountyhunter: ["逃亡路線改成迴避百分比。1 級 6%，每級再加 2%。", "短銃連射 10 級每下 357%。獵頭直覺暴擊率每級 +1.2%，命中仍是 +3。"],
    beastking: ["合擊 10 級每下 357%。王者鞭撻 10 級 810%。"],
    wildwalker: ["獸爪撕裂另有流血：4 秒，1 級每秒物攻 40%，每級再加 4%，10 級每秒 76%。"],
    druid: ["狼形撕咬 10 級每下 382%。熊掌重擊 10 級 650%。獸形切換攻速每級 +1.5%，物攻、物防仍是每級 +1%。"],
    exorcist: ["符印引爆 10 級 929%。驅邪聖火 10 級 372%。"],
    berserker: ["裂地巨斧 10 級 716%。狂暴連砍 10 級每下 308%。戮神狂魔 10 級每下 538%。"],
    spearmaster: ["連環突刺另有流血：4 秒，1 級每秒物攻 40%，每級再加 4%，10 級每秒 76%。"],
    qimaster: ["氣勁踢 10 級 429%。雙生氣龍 10 級每下 384%。"],
    duelist: ["見切改成迴避百分比。1 級 4.5%，每級再加 1.5%。"],
    scout: ["敏捷步伐改成迴避，每級 1%。", "屏息改成迴避百分比。1 級 4.5%，每級再加 1.5%。"],
    ranger: ["穿刺箭 10 級 470%。", "迅捷改成迴避，每級 1%。"],
    gunner: ["速射 10 級每下 255%。", "榴彈 10 級 902%。", "電磁炮 10 級 556%。"],
    rogue: ["背刺 10 級 343%。", "殘影步改成迴避，每級 2%。"],
    assassin: ["暗影突襲 10 級 240%。", "幻影連斬 10 級每下約 66%。", "潛行改成迴避百分比。1 級 4.5%，每級再加 1.5%。"],
    ninja: ["替身術改成迴避百分比。1 級 7.5%，每級再加 2.5%。", "忍者心得改成迴避，每級 1%。"],
    sorcerer: ["連鎖雷擊、烈焰風暴、減速力場的傷害係數 ×1.15。"],
    elementalist: ["暴風雪、天災降臨、隕石風暴的傷害係數 ×1.15。隕石風暴 10 級每下 391%。"],
    chronomancer: ["時間炸彈、時間凍結、世界暫停的傷害係數 ×1.15。", "加速另有冷卻縮短：1 級 +3%，每級 +1%，10 級 +12%。不進冷卻縮短詞條的 15% 上限。"],
    merchant: ["討價還價加上同量魔攻，每級物攻、魔攻各 0.5%。"],
    trader: ["投資回報加上同量魔攻，每級物攻、魔攻各 1%。"],
    artisan: ["工具精通加上同量魔攻，每級 1.5%。", "裝備微調的全隊加成加上同量魔攻。1 級物攻、魔攻、物防各 4.5%。"],
    mechanist: ["裝甲強化把最大生命轉成物攻或魔攻，較高的一邊。曲線和騎士相同。每級生命係數 0.72%。沒有上限。PK、競技場只吃 30%。", "電磁砲先把光束兩側 80 以內的怪吸到身前，最多 5 加技能等級隻，0.4 秒後打穿。", "過熱期間：飛旋鋸盤改打身邊一圈，半徑 53；電磁砲寬度 56；飛彈齊射半徑 80。結束時身邊半徑 92，1 級 300%，每級再加 30%，10 級 570%，並嘲諷。"],
    battledancer: ["舞姿改成迴避，每級 1.5%。"],
    trickster: ["障眼法改成迴避百分比。1 級 7.5%，每級再加 2.5%。"],
    warmonk: ["反擊之勢改成迴避，每級 1%。", "寸勁、破天拳改成指定範圍，半徑 40、射程 28。六臂金剛拳改打身邊一圈，半徑 92。金剛怒目半徑 67，羅漢印半徑 74。"],
    warden: ["生命根系把最大生命轉成物攻或魔攻，較高的一邊。曲線和騎士相同。每級生命係數 0.39%。沒有上限。PK、競技場只吃 30%。"],
    dragonrider: ["龍炎吐息 10 級 899%。", "貫龍刺 10 級 716%。", "迴旋槍 10 級 479%。", "召喚幼龍 10 級 228%。", "長槍精通攻擊力 +15/級，暴擊傷害仍是 +2%/級。"],
    martialist: ["崩山掌 10 級 291%。"]
  };
  const items = (mul[j.id] || []).slice();
  for (const step of pathOf(j.id)) {
    const list = skill[step.id];
    if (!list) continue;
    for (const line of list) items.push(step.id === j.id ? line : step.name + "：" + line);
  }
  if (!items.length) return "";
  return "<h3 class=\"sec\">這次改了什麼</h3><ul>" + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}
function jobDetail(j) {
  if (!j) return "";
  const kids = j.children.map((id) => "<button type=\"button\" class=\"btn tiny\" data-job=\"" + id + "\">" + esc(JOB[id].name) + "</button>").join("");
  const parent = j.parent ? "<button type=\"button\" class=\"btn tiny\" data-job=\"" + j.parent + "\">" + esc(JOB[j.parent].name) + "</button>" : "";
  const skills = (BYJOB[j.id] || []).map((sk) => "<button type=\"button\" class=\"btn tiny\" data-openskill=\"" + sk.id + "\">" + esc(sk.name) + "</button>").join("");
  const trial = j.tier ? "" : "";
  const req = j.tier ? "Lv." + DATA.jobLv[j.tier] + "，先打 " + trialLine(j.tier) + "，再打一場試煉。失敗不罰。" : "不轉職可以繼續當冒險者。10 級之後經驗和技能點需求變 3 倍。";
  const rows = [
    ["定位", j.role],
    ["武器", j.weapons.join("、") || "全部"],
    ["防具", j.armor || "全部"],
    ["距離", j.reachName],
    ["血量", "×" + j.hp],
    ["魔力", "×" + j.sp],
    ["基礎攻速", "×" + j.aspd],
    ["仇恨", "×" + j.threat],
    ["轉職加成", "物攻 +" + j.bonus.atk + "%、生命 +" + j.bonus.hp + "%"],
    ["戰力係數", String(j.powerK)],
    ["建議配點", ratioText(j.ratio)],
    ["主攻擊", j.magic ? "魔法，吃智力" : "物理"]
  ];
  return "<article class=\"panel\" id=\"detail\"><h2 style=\"color:" + j.color + "\">" + esc(j.name) + " <span class=\"muted\">" + esc(j.en) + " · " + esc(TIER[j.tier]) + (j.lineName ? " · " + esc(j.lineName) : "") + "</span></h2>"
    + "<p>" + esc(j.gimmick) + "</p>"
    + jobChangeHTML(j)
    + (j.playName ? "<p>" + playTag(j) + " " + esc(j.playDesc) + (j.playTip ? "<br>" + esc(j.playTip) : "") + "</p>" : "")
    + "<p class=\"muted\">" + esc(j.reachTip) + "</p>"
    + "<div class=\"kv\">" + rows.map(([k, v]) => "<div><b>" + esc(k) + "</b><br>" + esc(v) + "</div>").join("") + "</div>"
    + (j.armorDesc ? "<p class=\"muted\">" + esc(j.armorDesc) + "</p>" : "")
    + "<p><b>轉職條件。</b>" + esc(req) + "</p>"
    + "<p class=\"muted\">過了下一階的等級還沒轉，經驗和技能升級點數都變成 3 倍。正式轉職會保留已學的技能，技能點 +3，並學會新職業的第一招。</p>"
    + "<div class=\"rowbtns\"><button type=\"button\" class=\"btn tiny\" data-gearjob=\"" + j.id + "\">這個職業的首領裝備</button></div>"
    + "<h3 class=\"sec\">這一階的技能</h3><div class=\"rowbtns\">" + skills + "</div>"
    + "<p class=\"muted\">角色會連同前面每一階的技能一起帶著。點技能看 1 到 10 級的數字。</p>"
    + (parent || kids ? "<h3 class=\"sec\">路線</h3><div class=\"rowbtns\">" + parent + kids + "</div>" : "")
    + "</article>";
}
function trialLine(tier) {
  const t = DATA.trials[tier];
  const bits = [t[0] + " 隻怪"];
  if (t[1]) bits.push(t[1] + " 隻菁英");
  if (t[2]) bits.push(t[2] + " 隻首領");
  return bits.join("、");
}

function viewSkills() {
  const q = S.q.trim();
  const jobs = jobOptions(S.skillJob);
  let body;
  if (q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = DATA.skills.filter((sk) => {
      const blob = (sk.name + " " + JOB[sk.job].name + " " + kindName(sk) + " " + (Array.isArray(sk.desc) ? sk.desc[0] : sk.desc)).toLowerCase();
      return words.every((w) => blob.includes(w));
    });
    const shown = hits.slice(0, 80).map((sk) => "<button type=\"button\" class=\"hit\" data-openskill=\"" + sk.id + "\"><b>" + esc(sk.name) + "</b><span class=\"muted\">" + esc(JOB[sk.job].name) + " · " + esc(TIER[JOB[sk.job].tier]) + " · " + esc(colName(sk)) + " · " + esc(kindName(sk)) + "</span></button>").join("");
    body = "<p class=\"muted\">找到 " + hits.length + " 招" + (hits.length > 80 ? "，先列 80 招" : "") + "</p><div class=\"hits\">" + (shown || "<p>沒有符合的技能。</p>") + "</div>";
  } else body = skillTree(S.skillJob);
  const sk = !q && SKILL[S.skill] && SKILL[S.skill].job === S.skillJob ? SKILL[S.skill] : null;
  return "<div class=\"tools\"><input id=\"q\" type=\"search\" placeholder=\"搜技能、職業、說明\" value=\"" + esc(S.q) + "\" autocomplete=\"off\"><select id=\"skillJob\" aria-label=\"職業\">" + jobs + "</select></div>" + body + (sk ? skillDetail(sk) : "");
}
function skillTree(jobId) {
  const path = pathOf(jobId);
  const tabs = path.map((j) => "<button type=\"button\" class=\"btn tiny" + (j.id === jobId ? " on" : "") + "\" data-skilljob=\"" + j.id + "\">" + esc(TIER[j.tier] + " " + j.name) + "</button>").join("");
  const list = BYJOB[jobId] || [];
  const head = COLS.map((c) => "<div class=\"muted\">" + c + "</div>").join("");
  let cells = "";
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const sk = list[col * 2 + row];
      cells += sk ? nodeBtn(sk) : "<div></div>";
    }
  }
  const ult = list[8] ? "<div class=\"ult\">" + nodeBtn(list[8]) + "</div>" : "";
  return "<div class=\"rowbtns\" style=\"margin-bottom:8px\">" + tabs + "</div><div class=\"tree-wrap\"><div class=\"tree\">" + head + cells + "</div></div>" + ult
    + "<p class=\"muted\">每欄下面那招，要先把上面那招學到 " + DATA.prereq + " 級。大招不占技能列的 6 格。</p>";
}
function nodeBtn(sk) {
  const on = sk.id === S.skill ? " on" : "";
  return "<button type=\"button\" class=\"node" + on + "\" data-openskill=\"" + sk.id + "\"><b>" + esc(sk.name) + "</b><small>" + esc(kindName(sk)) + " · Lv." + sk.unlock + "</small></button>";
}
function skillDetail(sk) {
  const job = JOB[sk.job];
  const lv = sk.job === "adventurer" ? Math.max(1, Math.min(100, S.over || S.show)) : Math.max(1, Math.min(10, S.show));
  const row = rowAt(sk, lv);
  const meta = [];
  meta.push(colName(sk), kindName(sk));
  if (sk.elemName) meta.push(sk.elemName + "屬性");
  if (sk.pull) meta.push("引怪");
  else if (TARGET[sk.target]) meta.push(TARGET[sk.target]);
  if (sk.hits > 1) meta.push(sk.hits + " 段");
  if (sk.cd != null) meta.push("冷卻 " + sk.cd + " 秒");
  if (sk.range != null) meta.push("射程 " + sk.range);
  if (sk.radius != null && !sk.pull) meta.push("半徑 " + sk.radius);
  if (sk.gold) meta.push("金幣 等級×" + sk.gold);
  if (sk.crit) meta.push("暴擊率 +" + sk.crit + "%");
  if (sk.leech) meta.push("吸取傷害 " + sk.leech + "%");
  if (sk.stun) meta.push("暈眩 " + sk.stun + " 秒");
  if (sk.slow) meta.push("緩速 " + sk.slow + "%");
  if (sk.taunt) meta.push("嘲諷");
  if (sk.charm) meta.push("走到身邊後定住 " + sk.charm + " 秒");
  if (sk.party) meta.push("影響附近隊友");
  if (sk.partyJobs && sk.partyJobs.length) meta.push("全隊效果只限 " + sk.partyJobs.map((id) => JOB[id].name).join("、"));
  if (sk.revive) meta.push(sk.revivePct ? "復活，回 " + Math.round(sk.revivePct * 100) + "% 生命" : "可復活隊友");
  if (sk.petHeal) meta.push("也治療自己的召喚物");
  if (sk.follow) meta.push("傷害類型跟著配點，物攻較高打物理，魔攻較高打魔法");
  meta.push("角色 Lv." + sk.unlock + " 解鎖");
  if (sk.prereq) meta.push("前置：" + SKILL[sk.prereq].name + " " + DATA.prereq + " 級");
  const rows = [];
  const maxRow = sk.job === "adventurer" ? Math.max(10, lv) : 10;
  for (let i = 1; i <= Math.min(10, maxRow); i++) rows.push(levelTr(sk, i, lv));
  if (lv > 10) rows.push(levelTr(sk, lv, lv));
  const advNote = sk.job === "adventurer"
    ? "<p class=\"muted\">轉職之後這招最高 10 級，點數跟別的招一樣，從 0 點滿是 17 點。留在冒險者且等級已到 10：攻擊招每級 1 點，輔助和被動每級 " + DATA.advSupport + " 點，沒有上限。10 級之前每級都是 1 點。重置技能後，之後學輔助、被動會先抵重置差額，抵完才是每級 " + DATA.advSupport + " 點。</p>"
      + "<label>看到第 <input id=\"over\" type=\"number\" min=\"1\" max=\"100\" value=\"" + lv + "\"> 級（超過 10 級照公式往上加）</label>"
    : "<p class=\"muted\">點數是已經轉職的算法：1 到 5 級每級 1 點，6 到 8 級每級 2 點，9 到 10 級每級 3 點，從 0 點滿要 17 點。過了下一階還沒轉，每一級再乘 3。</p>";
  const routeNow = castRoute(sk.job, sk);
  const route = routeNow !== 1 ? "<p class=\"note\">這招實際打出去時，傷害再乘 " + routeNow + "。表上的百分比是乘之前的數字。</p>" : "";
  const passiveNote = sk.type === "passive" ? "<p class=\"muted\">表上是該等級的合計。說明裡寫「／級」的，是每一級的增量。</p>" : "";
  return "<article class=\"panel\" id=\"detail\"><h2>" + esc(sk.name) + " <span class=\"muted\">" + esc(job.name) + "</span></h2>"
    + "<p>" + esc(descAt(sk, lv)).replace(/\n/g, "<br>") + "</p>"
    + "<p class=\"muted\">" + esc(meta.filter(Boolean).join(" · ")) + "</p>"
    + route + passiveNote + advNote
    + "<div class=\"tree-wrap\"><table><thead><tr><th>等級</th><th>這級點數</th><th>累計</th>" + (sk.job === "adventurer" ? "<th>超級冒險者累計</th>" : "") + "<th>這個等級的數字</th></tr></thead><tbody>"
    + rows.join("") + "</tbody></table></div></article>";
}
function levelTr(sk, i, sel) {
  const row = rowAt(sk, i);
  const cost = i <= 10 ? DATA.step[i - 1] : (sk.attack ? 1 : DATA.advSupport);
  const sum = i <= 10 ? sumStep(i) : "";
  const sup = sk.attack ? i : i * DATA.advSupport;
  return "<tr class=\"click" + (i === sel ? " sel" : "") + "\" data-show=\"" + i + "\"><td>" + i + "</td><td>" + cost + "</td><td>" + sum + "</td>"
    + (sk.job === "adventurer" ? "<td>" + sup + "</td>" : "")
    + "<td>" + esc(bits(sk, row, sk.job).join("；") || "—") + "</td></tr>";
}

function viewSim() {
  const A = side("a");
  const B = side("b");
  const lv = S.lv;
  return "<div class=\"panel\"><div class=\"lvbox\"><label>等級 <input id=\"lv\" type=\"number\" min=\"1\" max=\"150\" value=\"" + lv + "\"></label>"
    + "<input id=\"lvRange\" type=\"range\" min=\"1\" max=\"150\" value=\"" + lv + "\" aria-label=\"等級\">"
    + "<button type=\"button\" class=\"btn\" data-swap>左右對調</button>"
    + "<button type=\"button\" class=\"btn\" id=\"copy\">複製這頁連結</button></div>"
    + "<p class=\"muted\" id=\"copyMsg\"></p>"
    + ruleBox(A, B) + "</div>"
    + "<div class=\"cmp\" style=\"margin-top:12px\">" + simCol(A, "路線 A") + simCol(B, "路線 B") + "</div>"
    + compare(A, B);
}
function ruleBox(A, B) {
  const ta = A.legal.tier;
  const tb = B.legal.tier;
  let ticket;
  if (ta < 1 || tb < 1) ticket = "一轉之後才能用轉職券。";
  else if (ta !== tb) ticket = "以現在的等級，兩邊實際是 " + TIER[ta] + " 和 " + TIER[tb] + "。轉職券只能換成同樣轉數，這組只能對照。";
  else ticket = "轉職券可以把 " + TIER[ta] + " 整條換成另一條 " + TIER[ta] + "。技能點和能力點全部退回，只留下新路線每一轉的第一招 1 級。等級、經驗、裝備和強化、寵物、外觀、稱號留著。身上的裝備會先脫到背包。換完 7 天不能再換，鑽石商城那張是 " + DATA.ticket + " 鑽。";
  return "<details class=\"note\" open><summary>正式轉職留技能。轉職券會把點數全部退回，技能重點。</summary>"
    + "<p>10／50／80 的正式轉職會留下已經學的技能，技能點 +3，並學會新職業第一招。</p>"
    + "<p>" + esc(ticket) + "</p>"
    + "<p>技能點 ＝（等級 − 1）＋ 轉數 × 3。150 級三轉是 158 點。奮力一擊和每一轉的第一招，1 級不扣點。</p>"
    + (stayMul(A.legal, S.lv) > 1 || stayMul(B.legal, S.lv) > 1 ? "<p class=\"bad\">有一邊已經過了下一階的等級還沒轉，那邊的技能升級點數是 3 倍。</p>" : "")
    + "</details>";
}
function simCol(s, title) {
  const job = s.legal;
  const want = s.wanted;
  const total = pointsOf(S.lv, job.tier);
  const used = spent(job, S.lv, s.alloc);
  const left = total - used;
  const warn = want.id !== job.id ? "<p class=\"bad\">選的是 " + esc(want.name) + "，要 Lv." + DATA.jobLv[want.tier] + "。以 Lv." + S.lv + "，這條路實際是 " + esc(job.name) + "。</p>" : "";
  const pen = stayMul(job, S.lv) > 1 ? "<p class=\"bad\">已到 Lv." + DATA.jobLv[job.tier + 1] + " 還沒轉，技能點需求 ×" + DATA.stay + "。</p>" : "";
  const groups = pathOf(job.id).map((j) => skillGroup(s, j)).join("");
  const future = want.id !== job.id ? futureList(want, job) : "";
  return "<section class=\"panel\"><h2>" + esc(title) + "</h2>"
    + "<select id=\"pick" + s.which + "\" aria-label=\"" + esc(title) + "\">" + jobOptions(want.id) + "</select>"
    + warn + pen
    + "<p class=\"remain\">剩餘 <b class=\"" + (left < 0 ? "bad" : "good") + "\">" + left + "</b> <span class=\"muted\">／ " + total + "，已用 " + used + "</span></p>"
    + "<div class=\"rowbtns\"><button type=\"button\" class=\"btn tiny\" data-clear=\"" + s.which + "\">只留免費技能</button>"
    + "<button type=\"button\" class=\"btn tiny\" data-fill=\"" + s.which + "\">先點最終職業的主攻和被動</button></div>"
    + "<p class=\"muted\">" + esc(job.name) + " · 血量 ×" + job.hp + " · 魔力 ×" + job.sp + " · 攻速 ×" + job.aspd + " · " + esc(job.weapons.join("、") || "全部武器") + "</p>"
    + groups + future + learnedList(s) + "</section>";
}
function skillGroup(s, j) {
  const rows = (BYJOB[j.id] || []).map((sk) => skillRow(s, sk)).join("");
  return "<h3 class=\"sec\">" + esc(TIER[j.tier] + " " + j.name) + "</h3>" + rows;
}
function skillRow(s, sk) {
  const lv = s.alloc[sk.id] || 0;
  const up = raiseBlock(s.legal, S.lv, s.alloc, sk);
  const down = dropBlock(s.legal, s.alloc, sk);
  const next = lv < capOf(s.legal, sk) ? costTo(s.legal, S.lv, sk, lv + 1) : 0;
  const free = freeIds(s.legal.id).has(sk.id);
  return "<div class=\"sk\"><div class=\"nm\"><b>" + esc(sk.name) + "</b><span class=\"muted\">" + esc(colName(sk)) + " · " + esc(kindName(sk))
    + (free && lv >= 1 ? " · 1 級免費" : "")
    + (up && lv === 0 ? " · " + esc(up) : "")
    + (down && lv > 0 ? "" : "")
    + "</span></div><div class=\"ops\"><button type=\"button\" class=\"btn tiny\" data-down=\"" + sk.id + "\" data-side=\"" + s.which + "\"" + (down ? " disabled title=\"" + esc(down) + "\"" : "") + ">−</button><b>" + lv + "</b>"
    + "<button type=\"button\" class=\"btn tiny\" data-up=\"" + sk.id + "\" data-side=\"" + s.which + "\"" + (up ? " disabled title=\"" + esc(up) + "\"" : "") + ">+</button>"
    + "<button type=\"button\" class=\"btn tiny\" data-max=\"" + sk.id + "\" data-side=\"" + s.which + "\"" + (up ? " disabled" : "") + ">滿</button>"
    + "<span class=\"muted\">" + (next ? "下一級 " + next + " 點" : "") + "</span></div></div>";
}
function futureList(want, legal) {
  const extra = [];
  let j = want;
  while (j && j.id !== legal.id) { extra.unshift(j); j = JOB[j.parent]; }
  if (!extra.length) return "";
  const rows = extra.map((j) => "<p><b>" + esc(TIER[j.tier] + " " + j.name) + "</b> <span class=\"muted\">Lv." + DATA.jobLv[j.tier] + " 才出現：" + esc((BYJOB[j.id] || []).map((sk) => sk.name).join("、")) + "</span></p>").join("");
  return "<h3 class=\"sec\">等級到了才會有</h3>" + rows;
}
function learnedList(s) {
  const lines = [];
  for (const sk of skillsOf(s.legal.id)) {
    const lv = s.alloc[sk.id] || 0;
    if (!lv) continue;
    const text = bits(sk, rowAt(sk, lv), s.legal.id).join("；");
    lines.push("<div><b>" + esc(sk.name) + "</b> Lv." + lv + " <span class=\"muted\">" + esc(text) + "</span></div>");
  }
  const pass = passiveSum(s.legal, s.alloc);
  const passText = Object.entries(pass).map(([k, v]) => statText(k, v)).join("、");
  return "<h3 class=\"sec\">目前這組</h3>" + (lines.join("") || "<p class=\"muted\">還沒有技能。</p>")
    + (passText ? "<p>常駐被動合計：<span class=\"good\">" + esc(passText) + "</span></p>" : "");
}
function compare(A, B) {
  const rows = [
    ["實際職業", A.legal.name, B.legal.name],
    ["血量", "×" + A.legal.hp, "×" + B.legal.hp],
    ["魔力", "×" + A.legal.sp, "×" + B.legal.sp],
    ["基礎攻速", "×" + A.legal.aspd, "×" + B.legal.aspd],
    ["仇恨", "×" + A.legal.threat, "×" + B.legal.threat],
    ["轉職加成", "物攻 +" + A.legal.bonus.atk + "%、生命 +" + A.legal.bonus.hp + "%", "物攻 +" + B.legal.bonus.atk + "%、生命 +" + B.legal.bonus.hp + "%"],
    ["戰力係數", String(A.legal.powerK), String(B.legal.powerK)],
    ["武器", A.legal.weapons.join("、") || "全部", B.legal.weapons.join("、") || "全部"],
    ["防具", A.legal.armor || "全部", B.legal.armor || "全部"],
    ["距離", A.legal.reachName, B.legal.reachName],
    ["玩法", A.legal.playName || "要看三轉", B.legal.playName || "要看三轉"],
    ["建議配點", ratioText(A.legal.ratio), ratioText(B.legal.ratio)],
    ["技能點剩餘", String(leftPts(A.legal, S.lv, A.alloc)), String(leftPts(B.legal, S.lv, B.alloc))]
  ];
  const pa = passiveSum(A.legal, A.alloc);
  const pb = passiveSum(B.legal, B.alloc);
  const keys = [...new Set([...Object.keys(pa), ...Object.keys(pb)])];
  for (const k of keys) {
    const unit = STAT[k] ? STAT[k][1] || "點" : "";
    const name = "被動" + (STAT[k] ? STAT[k][0] : k) + unit;
    rows.push([name, pa[k] ? statText(k, pa[k]) : "—", pb[k] ? statText(k, pb[k]) : "—"]);
  }
  const body = rows.map((r) => {
    const diff = r[1] !== r[2];
    return "<tr" + (diff ? " class=\"diff\"" : "") + "><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>";
  }).join("");
  return "<article class=\"panel\"><h2>對照</h2><p class=\"muted\">戰力係數只改畫面上的戰力和競技場，不改打怪傷害。這裡沒有把裝備、等級屬性算進每秒傷害。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th></th><th>" + esc(A.legal.name) + "</th><th>" + esc(B.legal.name) + "</th></tr></thead><tbody>" + body + "</tbody></table></div></article>";
}

function fillMain(which) {
  const s = side(which);
  for (const k of Object.keys(s.alloc)) delete s.alloc[k];
  ensure(s.alloc, s.legal.id);
  const list = skillsOf(s.legal.id);
  const col = s.legal.magic ? 1 : 0;
  const pri = [];
  pri.push(...list.filter((sk) => sk.job === s.legal.id && sk.col === col && sk.attack));
  pri.push(...list.filter((sk) => sk.job === s.legal.id && sk.type === "passive"));
  pri.push(...list.filter((sk) => sk.job !== s.legal.id && sk.col === col && sk.attack));
  for (const sk of pri) {
    while (!raiseBlock(s.legal, S.lv, s.alloc, sk)) s.alloc[sk.id] = (s.alloc[sk.id] || 0) + 1;
  }
}
function clearSide(which) {
  const s = side(which);
  for (const k of Object.keys(s.alloc)) delete s.alloc[k];
  ensure(s.alloc, s.legal.id);
}
function bump(which, id, dir) {
  const s = side(which);
  const sk = SKILL[id];
  if (!sk || !skillsOf(s.legal.id).some((x) => x.id === id)) return;
  if (dir > 0) {
    if (raiseBlock(s.legal, S.lv, s.alloc, sk)) return;
    s.alloc[id] = (s.alloc[id] || 0) + 1;
  } else if (dir < 0) {
    if (dropBlock(s.legal, s.alloc, sk)) return;
    s.alloc[id] = (s.alloc[id] || 0) - 1;
  } else {
    while (!raiseBlock(s.legal, S.lv, s.alloc, sk)) s.alloc[id] = (s.alloc[id] || 0) + 1;
  }
}

const SHIELD_OK = new Set(["單手劍", "火銃", "魔導書", "權杖", "戰錘", "獸鞭"]);
function isWeapon(w) { return !w.slot || w.slot === "weapon"; }
function gearFor(jobId) {
  let list = (window.WEAPONS && WEAPONS.weapons) || [];
  if (S.wslot === "weapon") list = list.filter(isWeapon);
  else if (S.wslot === "other") list = list.filter((w) => !isWeapon(w));
  if (jobId && jobId !== "all") {
  const job = JOB[jobId];
    if (job && job.id !== "adventurer") {
  const ok = new Set(job.weapons || []);
      list = list.filter((w) => {
        if (isWeapon(w)) return ok.has(w.fam);
        if (w.slot === "offhand") return [...ok].some((fam) => SHIELD_OK.has(fam));
        if (w.armor === "heavy") return job.armor === "重裝";
        if (w.armor === "cloth") return job.armor === "棉裝";
        if (w.armor === "leather") return job.armor === "皮裝";
        return true;
      });
    }
  }
  return list.slice().sort((a, b) => a.map - b.map || String(a.name).localeCompare(String(b.name), "zh-Hant"));
}
function pctText(x) {
  const n = Math.round(x * 10000) / 100;
  return String(n).replace(/\.0$/, "").replace(/(\.\d)0$/, "$1");
}
function goldText(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function gearLine(k, v) {
  if (STATN[k]) return STATN[k] + " +" + v;
  if (k === "sp") return "魔力 +" + v;
  if (k === "atk" || k === "matk") return (STAT[k] ? STAT[k][0] : k) + " " + v;
  if (STAT[k]) return STAT[k][0] + " +" + r1(v) + STAT[k][1];
  return k + " " + v;
}
function gearBits(stats) {
  const order = ["atk", "matk", "hp", "sp", "def", "mdef", "str", "agi", "vit", "int", "dex", "luk", "hit", "flee", "crit", "critDmg", "aspdPct", "expPct", "dropPct"];
  return order.filter((k) => stats[k]).map((k) => gearLine(k, stats[k]));
}
function gearLog() {
  const rows = (WEAPONS.log || []).map((x) => "<tr><td>" + esc(x.date) + "</td><td>" + esc(x.text) + "</td></tr>").join("");
  if (!rows) return "";
  return "<div class=\"tree-wrap\" style=\"margin-top:12px\"><table><thead><tr><th>日期</th><th>更新</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
}
function hiNote(w, row) {
  if (!row.hi) return "";
  return isWeapon(w) ? "；最後攻擊 +" + row.hi + "%" : "；最大生命 +" + row.hi + "%";
}
function overLabel(stat) {
  return { atk: "物攻", matk: "魔攻", def: "物防", hp: "生命", flee: "迴避", mdef: "魔防" }[stat] || stat;
}
function overName(w, o) {
  if (!o || !o.lv) return "";
  if (o.id) {
    const hit = WEAPONS.weapons.find((x) => x.id === o.id);
    return (hit && hit.name) || o.id;
  }
  return (TIER_NAMES[o.tier] || "") + (w.noun || w.fam);
}
function overLine(w, ref, title) {
  const o = w.over[ref];
  const stat = overLabel(w.overStat);
  if (!o || !o.lv) return title + "：沒有下一件" + esc(w.fam) + "的" + stat + "更高。";
  const kind = o.id ? "首領" : "普通傳說";
  return title + "：" + stat + " " + o.mine + "，到 Lv." + o.lv + " 被" + kind + "「" + esc(overName(w, o)) + "」+0 的" + stat + " " + o.theirs + " 超過。";
}
function overText(w) {
  if (!w.over) return "";
  return "<p><b>哪件會超過。</b> " + overLine(w, 0, "+0") + "<br>" + overLine(w, 9, "+9，對方仍是 +0") + "<br>" + overSame(w) + "<br>" + overQy(w) + " 前三筆沒有算七曜，也沒有算神話覺醒。</p>";
}
function overQy(w) {
  if (!isWeapon(w) || !w.qy) return "";
  const o = w.qy;
  const stat = overLabel(w.overStat);
  if (!o.lv) return "七曜：這把 +9 的" + stat + " " + o.mine + "，沒有七曜同類超過。首領專屬不能七曜化。";
  return "七曜：這把 +9 的" + stat + " " + o.mine + "，到 Lv." + o.lv + " 被「" + esc(o.name) + "」+" + o.ref + " 的" + stat + " " + o.theirs + " 超過。首領專屬不能七曜化。七曜要神話、地圖 10 以上、強化 +13 以上，基礎數值乘 2.5。";
}
function overSame(w) {
  const o = w.same9;
  const stat = overLabel(w.overStat);
  if (!o || !o.lv) return "同樣 +9：沒有下一件" + esc(w.fam) + "的" + stat + "更高。";
  const kind = o.id ? "首領" : "普通傳說";
  return "同樣 +9：" + stat + " " + o.mine + "，到 Lv." + o.lv + " 被" + kind + "「" + esc(overName(w, o)) + "」+9 的" + stat + " " + o.theirs + " 超過。";
}
function fitText(w) {
  if (isWeapon(w)) return "";
  if (w.slot === "offhand") return "單手武器才能同時拿盾。雙手武器要拿護符，這面盾用不上。任何職業都能穿。";
  if (w.armor === "heavy") return "適合重裝。其他職業也能穿，只是不是他們的防具類型。";
  if (w.armor === "cloth") return "適合棉裝。其他職業也能穿，只是不是他們的防具類型。";
  return "披風、戒指、項鍊沒有職業限制。";
}
function viewGear() {
  if (!window.WEAPONS) return "<p>找不到首領裝備資料。</p>";
  const ref = Math.max(0, Math.min(WEAPONS.max, S.ref || 0));
  const list = gearFor(S.wjob);
  const w = list.find((x) => x.id === S.wid) || list[0];
  const opts = "<option value=\"all\"" + (S.wjob === "all" ? " selected" : "") + ">全部職業</option>" + jobOptions(S.wjob === "all" ? "" : S.wjob);
  const slotOpts = [["all", "全部"], ["weapon", "武器"], ["other", "防具和飾品"]].map(([k, v]) => "<option value=\"" + k + "\"" + (S.wslot === k ? " selected" : "") + ">" + v + "</option>").join("");
  const cards = list.map((x) => {
    const on = w && x.id === w.id ? " on" : "";
    const st = x.levels[ref].stats;
    const line = isWeapon(x) ? "物攻 " + (st.atk || 0) + (st.matk ? " · 魔攻 " + st.matk : "") : gearBits(st).slice(0, 3).join(" · ");
    const same = x.same9 ? ("同+9 " + (x.same9.lv ? ("Lv." + x.same9.lv + " " + overName(x, x.same9)) : "沒有")) : "";
    const qy = x.qy ? ("七曜 " + (x.qy.lv ? ("Lv." + x.qy.lv + " " + x.qy.name) : "沒有")) : "";
    const pair = x.over ? "+0 " + (overName(x, x.over[0]) || "沒有") + " · +9對+0 " + (overName(x, x.over[9]) || "沒有") + (same ? " · " + same : "") + (qy ? " · " + qy : "") : "";
    return "<button type=\"button\" class=\"card" + on + "\" data-wid=\"" + x.id + "\"><b>" + esc(x.name) + "</b><span>" + esc(x.fam) + " · " + esc(x.mapName) + (x.added ? " · " + esc(x.added) : "") + "</span><span>" + esc(line) + "</span>" + (pair ? "<span>" + esc(pair) + "</span>" : "") + "</button>";
  }).join("");
  return "<div class=\"panel\"><div class=\"lvbox\"><label>職業 <select id=\"wjob\" aria-label=\"職業\">" + opts + "</select></label>"
    + "<label>部位 <select id=\"wslot\" aria-label=\"部位\">" + slotOpts + "</select></label>"
    + "<label>強化 <input id=\"ref\" type=\"number\" min=\"0\" max=\"" + WEAPONS.max + "\" value=\"" + ref + "\"></label>"
    + "<input id=\"refRange\" type=\"range\" min=\"0\" max=\"" + WEAPONS.max + "\" value=\"" + ref + "\" aria-label=\"強化等級\">"
    + "<b id=\"refLive\">+" + ref + "</b></div>"
    + "<p class=\"muted\">數字是" + esc(WEAPONS.rarity) + "品質，首領掉出來就是這個品質。武器每強化 1 級，物攻和魔攻 +" + Math.round(WEAPONS.per * 100) + "%。其他部位 +6%，物防另外 +1。詞條不加這一段。+6 以內一定成功。+7 起失敗會碎，除非用防爆符。+9 起武器加最後攻擊，其他部位加最大生命。每件卡片寫三筆：+0 時被哪一件 +0 超過，+9 時被哪一件 +0 超過，以及 +9 時被哪一級、同樣 +9 的同類超過。比的是需求更高的同類，普通傳說和首領都算。武器另外寫一筆：+9 時被哪一件 +13 的七曜同類超過。七曜只比普通神話武器，首領專屬不能七曜化。武器比物攻或魔攻，重裝和盾比對應的生命或物防，戒指比物攻或魔攻，披風比迴避。前三筆不算七曜、神話覺醒、魂石、隨機詞條。資料日期 " + esc(WEAPONS.updated || "") + "，客戶端 " + esc(WEAPONS.version || "") + "。</p>" + gearLog() + "</div>"
    + (cards ? "<div class=\"grid\" style=\"margin-top:12px\">" + cards + "</div>" : "<p>這個篩選沒有對上的首領裝備。</p>")
    + (w ? weaponDetail(w, ref) : "");
}
function weaponDetail(w, ref) {
  const lv = w.levels[ref];
  const users = DATA.jobs.filter((j) => j.id !== "adventurer" && (j.weapons || []).includes(w.fam)).map((j) => j.name);
  const rows = w.levels.map((row, i) => {
    const risk = i >= WEAPONS.safe ? "失敗會碎" : "一定成功";
    const step = i < WEAPONS.max ? "升到 +" + (i + 1) + "：" + pctText(row.nextRate) + "%，" + goldText(row.nextCost) + " 金幣，" + risk : "已滿";
    return "<tr class=\"" + (i === ref ? "sel" : "") + "\"><td>+" + i + "</td><td>" + esc(gearBits(row.stats).join("、")) + hiNote(w, row) + "</td><td>" + esc(step) + "</td></tr>";
  }).join("");
  const reach = isWeapon(w) ? Math.round(w.range / 10) : 0;
  const extra = isWeapon(w) ? [w.shield ? "可以同時拿盾" : "", w.dual ? "普攻再補一刀，第二刀是普攻的 " + Math.round(w.dual * 100) + "%" : ""].filter(Boolean).join("。") : "";
  const nowHi = lv.hi ? (isWeapon(w) ? "。最後攻擊 +" + lv.hi + "%。" : "。最大生命 +" + lv.hi + "%。") : "。";
  return "<article class=\"panel\" id=\"detail\"><h2>" + esc(w.name) + " <span class=\"muted\">+" + ref + " · " + esc(w.fam) + "</span></h2>"
    + "<p>" + esc(w.lore) + "</p>"
    + "<p><b>怎麼拿到。</b> 線上打倒「" + esc(w.mapName) + "」的首領「" + esc(w.boss) + "」。這張圖的怪大約 " + w.lv[0] + "～" + w.lv[1] + " 級，需求 Lv." + w.req + "。離線不掉首領的東西。" + (w.added ? "加入掉落：" + esc(w.added) + "。" : "") + "</p>"
    + "<p class=\"muted\">沒開尋寶時，這張圖掉出一件專屬的機率是 " + pctText(w.mapRate) + "%。" + w.pool + " 件專屬共用這一次，掉到才隨機抽，這件大約 " + pctText(w.mapRate / w.pool) + "%。尋寶卷 +50%、高級尋寶藥水 +100% 會乘上去。掉出來是" + esc(WEAPONS.rarity) + "。</p>"
    + "<p>現在 +" + ref + "：" + esc(gearBits(lv.stats).join("、")) + nowHi + "</p>"
    + (isWeapon(w) ? "<p class=\"muted\">攻速係數 ×" + w.aspd + "，射程 " + reach + " 格。" + esc(extra) + "</p><p class=\"muted\">能用的職業：" + esc(users.join("、")) + "。冒險者什麼武器都能拿。</p>" : "<p class=\"muted\">" + esc(fitText(w)) + "</p>") + overText(w)
    + "<div class=\"tree-wrap\"><table><thead><tr><th>強化</th><th>這一級的數字</th><th>再升一級</th></tr></thead><tbody>" + rows + "</tbody></table></div></article>";
}
function aspdReal(aspd) {
  const shown = Math.min(4, Math.max(0.2, aspd));
  const infoDur = 0.55;
  const dur = infoDur / Math.max(1, infoDur * shown * 1.1);
  let act = 0;
  for (let t = 0; t < dur; t += 0.05) act++;
  const cd = Math.ceil(1 / shown / 0.05 - 1e-9);
  const ticks = Math.max(act + 1, cd);
  return { shown, hits: 1 / (ticks * 0.05), ticks };
}
function monFlee(L, kind) {
  if (kind === "magic") return null;
  const raw = kind === "dex" ? 116 + 4.1 * L - 0.0081 * L * L : 92 + 1.33 * L;
  return Math.round(raw);
}
function hitChance(hit, flee) {
  return Math.min(1, Math.max(0.4, 0.88 + (hit - flee) / 250));
}
function viewCaps() {
  const aspd = Math.max(0.2, Math.min(4, Number(S.capAspd) || 0));
  const real = aspdReal(aspd);
  const stopped = real.hits >= aspdReal(4).hits - 1e-9;
  const L = Math.max(1, Math.min(150, S.capLv | 0));
  const extra = Math.max(0, S.capHit | 0);
  const kind = S.capKind || "melee";
  const sheetHit = 80 + L + extra;
  const flee = monFlee(L, kind);
  let hitText;
  if (L < 10 && kind !== "magic") {
    hitText = "10 級以下的怪不套這套迴避。魔法攻擊本來就必中。";
  } else if (kind === "magic") {
    hitText = "魔法攻擊必中。面板上的命中不會讓法術更準，也不會讓它打空。";
  } else {
    const chance = hitChance(sheetHit, flee);
    const full = flee + 30;
    const floor = flee - 120;
    const wall = chance >= 0.999 ? "已經打滿 100%。再堆命中，打這種怪不會更準。"
      : chance <= 0.401 ? "已經貼在 40% 的地板。要先補到離開地板，命中才開始有用。"
      : "還沒到頂。打滿 100% 要命中至少 " + full + "，也就是再補 " + Math.max(0, full - sheetHit) + "。低於 " + floor + " 就會貼在 40%。";
    hitText = (kind === "dex" ? "弓、火銃、卡牌打到的怪，迴避比較高。" : "近戰和其他物理武器打到的怪，迴避比較低。")
      + " 這隻 " + L + " 級怪的迴避是 " + flee + "。你的命中若只有等級那一段再加 " + extra + "，是 " + sheetHit + "，命中率 " + Math.round(chance * 1000) / 10 + "%。" + wall;
  }
  const raw = Math.max(0, Number(S.capCrit) || 0);
  const resist = { normal: 5, elite: 5, boss: 10, world: 15 }[S.capRank] || 10;
  const bossFight = S.capRank === "boss" || S.capRank === "world";
  const critJob = !!S.capCritJob && bossFight;
  const cap = critJob ? 90 : 80;
  const overMul = critJob ? 1.5 : 1;
  const shownCrit = Math.min(80, raw);
  const left = raw - resist;
  const fightCrit = Math.min(cap, Math.max(0, left));
  const overPts = Math.max(0, left - cap);
  const overDmg = r1(overPts * overMul);
  const critNeed = cap + resist;
  return "<article class=\"panel\"><h2>哪裡有頂</h2>"
    + "<p>有些數字會一直往上加，加到某個地方就不再讓你打得更快或更準。下面先列硬上限，再列「面板還在漲、實際已經停」的那幾項。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>項目</th><th>停在哪</th><th>停了以後</th></tr></thead><tbody>"
    + "<tr><td>能力點</td><td>每一維 200</td><td>加點鈕會停。裝備、秘藥仍可再加，那不算在這 200 裡。</td></tr>"
    + "<tr><td>秘藥</td><td>每一維 50</td><td>每點能力 +1，不用花能力點。</td></tr>"
    + "<tr><td>面板攻速</td><td>4</td><td>公式先卡在 4。真正的普攻次數更早停，見下面。</td></tr>"
    + "<tr><td>實際普攻</td><td>每秒 3.33 下</td><td>面板攻速 3.64 起就是這個次數，一直到 4 都不會再變快。</td></tr>"
    + "<tr><td>暴擊率</td><td>面板 80%；暴擊型打首領 90%</td><td>打怪先扣抗暴再套上限。無雙劍聖、暗影刺客、幻影忍皇、德魯伊、戰舞者、金剛武僧打首領（野外、副本、世界首領）上限 90%，超過的每 1% 換成 1.5% 暴擊傷害。其他情況上限 80%，超過的每 1% 換成 1% 暴擊傷害。PK、競技場仍是 80% 和 1 比 1。角色頁仍只寫到 80%。</td></tr>"
    + "<tr><td>暴擊傷害</td><td>競技場 170%</td><td>野外這份客戶端沒有寫上限。力量每點仍 +0.1%。</td></tr>"
    + "<tr><td>命中率</td><td>100%，最低 40%</td><td>命中比怪的迴避高 30 就滿。再低 120 就貼在 40%。魔法必中。</td></tr>"
    + "<tr><td>大招冷卻減免</td><td>50%</td><td>七曜的大招冷卻，加上冷卻縮短詞條（全身先卡 15%），合計最多減一半。其他招只吃冷卻縮短，不進這 50%。</td></tr>"
    + "<tr><td>冷卻縮短</td><td>全身 15%</td><td>只出在手、項鍊。引怪招也縮。</td></tr>"
    + "<tr><td>移動速度</td><td>15%</td><td>只出在腳。</td></tr>"
    + "<tr><td>首領傷害</td><td>15%</td><td>只出在武器、戒指。只打首領。</td></tr>"
    + "<tr><td>治療量</td><td>20%</td><td>只出在副手、項鍊。併進治療。</td></tr>"
    + "<tr><td>傷害減免</td><td>8%</td><td>只出在身體、副手。護盾之前扣。競技場不算。</td></tr>"
    + "<tr><td>等級差</td><td>最多 10 級</td><td>你打出的傷害最低剩 50%，挨打最高 1.6 倍。16 級才開始，25 級起才算滿 10 級。</td></tr>"
    + "<tr><td>強化</td><td>+15</td><td>武器每級物攻、魔攻 +7%。+9 起的最後攻擊另外算。</td></tr>"
    + "<tr><td>物攻、魔攻、生命、防禦</td><td>沒有硬上限</td><td>怪打你：防禦 ÷（防禦 + 80 + 怪的等級 × 3.2）。超過這段分母 2 倍的部分，每 2 點再擋 1 點，最少仍吃前一段的 25%。魔法用魔防和物防 ×0.7 裡較高的。你打怪：怪的防禦 ÷（防禦 + 120 + 你的等級 × 3）。</td></tr>"
    + "<tr><td>掉寶、經驗、吸血、治療</td><td>沒有再設上限</td><td>幸運的掉寶、卷和藥水是相加。經驗祝福和經驗藥水也是相加。</td></tr>"
    + "</tbody></table></div></article>"
    + "<article class=\"panel\"><h2>攻速</h2>"
    + "<div class=\"lvbox\"><label>面板攻速 <input id=\"capAspd\" type=\"number\" min=\"0.2\" max=\"4\" step=\"0.01\" value=\"" + aspd + "\"></label>"
    + "<input id=\"capAspdRange\" type=\"range\" min=\"0.8\" max=\"4\" step=\"0.01\" value=\"" + aspd + "\" aria-label=\"面板攻速\"></div>"
    + "<p>面板寫 <b>" + real.shown.toFixed(2) + "</b>。實際普攻約 <b>" + real.hits.toFixed(2) + "</b> 下／秒。"
    + (stopped ? " 已經頂到每秒 3.33 下。再加敏捷或攻速%，次數不會增加。自動配點這時會把原本要點敏捷的點改點主能力。" : " 還沒到頂。3.64 以前，面板每高一截，次數還會跳一格。")
    + "</p><p class=\"muted\">伺服器每 0.05 秒算一格。普攻要等冷卻湊滿整格，也要等動作播完的下一格。攻速高了以後，各種武器的動作都會被壓到同一種長度，所以劍、弓、槍都在 3.64 停在同一格：6 格、0.30 秒、每秒 3.33 下。面板上限 4 比這個實際天花板還高。</p></article>"
    + "<article class=\"panel\"><h2>命中</h2>"
    + "<div class=\"lvbox\"><label>怪的等級 <input id=\"capLv\" type=\"number\" min=\"1\" max=\"150\" value=\"" + L + "\"></label>"
    + "<label>額外命中 <input id=\"capHit\" type=\"number\" min=\"0\" max=\"2000\" value=\"" + extra + "\"></label>"
    + "<select id=\"capKind\" aria-label=\"攻擊種類\"><option value=\"melee\"" + (kind === "melee" ? " selected" : "") + ">近戰和其他物理</option><option value=\"dex\"" + (kind === "dex" ? " selected" : "") + ">弓、火銃、卡牌</option><option value=\"magic\"" + (kind === "magic" ? " selected" : "") + ">魔法</option></select></div>"
    + "<p>" + esc(hitText) + "</p>"
    + "<p class=\"muted\">命中率＝0.88 ＋（你的命中 − 怪的迴避）÷ 250，再卡在 40% 到 100%。怪的迴避不看你堆了多少迴避；近戰怪用 92 ＋ 1.33×等級，弓火銃卡牌打到的怪用 116 ＋ 4.1×等級 − 0.0081×等級²。10 級以下不套。你的命中＝80 ＋等級 ＋靈巧×1.5 ＋幸運×0.3 ＋額外命中。這裡的額外命中把靈巧和幸運也算進去，方便自己填。</p></article>"
    + "<article class=\"panel\"><h2>暴擊</h2>"
    + "<div class=\"lvbox\"><label>原始暴擊% <input id=\"capCrit\" type=\"number\" min=\"0\" max=\"300\" value=\"" + raw + "\"></label>"
    + "<select id=\"capRank\" aria-label=\"怪物種類\"><option value=\"normal\"" + (S.capRank === "normal" ? " selected" : "") + ">小怪、菁英，抗暴 5</option><option value=\"boss\"" + (S.capRank === "boss" ? " selected" : "") + ">首領，抗暴 10</option><option value=\"world\"" + (S.capRank === "world" ? " selected" : "") + ">世界首領，抗暴 15</option></select>"
    + "<select id=\"capCritJob\" aria-label=\"職業\"><option value=\"normal\"" + (S.capCritJob ? "" : " selected") + ">一般職業</option><option value=\"crit\"" + (S.capCritJob ? " selected" : "") + ">暴擊型六職</option></select></div>"
    + "<p>面板寫 <b>" + shownCrit + "%</b>。打這隻怪是 <b>" + fightCrit + "%</b>。"
    + (overPts > 0 ? " 超過上限的 " + overPts + "% 換成暴擊傷害 +" + overDmg + "%。" : (raw >= critNeed ? " 抗暴扣完正好是 " + cap + "%。" : " 要讓抗暴之後仍是 " + cap + "%，原始暴擊要到 " + critNeed + "%。"))
    + " 面板在 80% 就不再往上寫。"
    + "</p><p class=\"muted\">先用沒有套上限的原始值減抗暴，再套上限。暴擊型六職是無雙劍聖、暗影刺客、幻影忍皇、德魯伊、戰舞者、金剛武僧，只有打首領、副本首領、世界首領才是 90% 和 1 比 1.5。打小怪、菁英、玩家仍是 80% 和 1 比 1。超級冒險者不算。這裡沒有加技能自帶的暴擊。暴擊傷害在競技場封頂 170%。野外沒有寫這個上限。</p></article>";
}
const STAT_KEYS = ["str", "agi", "vit", "int", "dex", "luk"];
const WASPD = { "單手劍": 1, "雙手大劍": 0.8, "雙短刃": 1.3, "弓": 0.95, "火銃": 1.15, "法杖": 0.85, "魔導書": 0.85, "權杖": 0.9, "戰錘": 0.85, "獸鞭": 1, "樂器": 0.95, "卡牌": 1.1, "操偶架": 1, "拳套": 1.25, "長槍": 0.85, "巨斧": 0.75 };
const TIER_NAMES = ["晨露", "低語", "珊瑚", "赤砂", "腐沼", "迴音", "蒼鷹", "霜語", "永凍", "熔心", "遺忘", "亡者", "星晶", "浮空", "菌光", "沉沒", "齒輪", "深淵", "虛空", "天穹"];
const REFINE_RATES = [1, 1, 1, 1, 1, 1, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12, 0.07, 0.04];
const SCROLL_GOLD = { weapon: 70000, armor: 40000, acc: 50000 };
function pointBudget(lv) {
  let n = 20;
  for (let L = 2; L <= lv; L++) n += 5 + (L % 10 === 0 ? 1 : 0);
  return n;
}
function pointCost(v) { return 1 + Math.floor(v / 30); }
function pointsSpent() {
  let n = 0;
  for (const k of STAT_KEYS) for (let v = 5; v < (S.pts[k] || 5); v++) n += pointCost(v);
  return n;
}
function statPointTable(lv, job, ranged, mainName) {
  const hp1 = Math.round((12 + 0.35 * lv) * job.hp);
  const sp1 = Math.round((6 + 0.1 * lv) * job.sp * 10) / 10;
  const rows = [
    ["力量", ranged ? "物攻 +0.5" : "物攻 +2", "暴擊傷害 +0.1%"],
    ["敏捷", "攻速係數 +1%（乘在職業和武器的基礎攻速上）", "迴避 +1.4。面板攻速超過約 3.64 後，實際次數停在每秒 3.33 下，多出來的換成普攻傷害，最多 1.25 倍，只在打怪"],
    ["體魄", "生命 +" + hp1 + "（已乘職業血量）", "物防 +0.8，魔防 +0.3"],
    ["智力", "魔攻 +2.4", "魔力 +" + sp1 + "（已乘職業魔力），魔防 +0.5，每秒回魔 +0.08"],
    ["靈巧", ranged ? "物攻 +2" : "物攻 +0.5", "命中 +1.5，攻速係數 +0.2%"],
    ["幸運", "暴擊率 +0.3", "命中 +0.3，迴避 +0.3，掉寶 +0.1%。打怪先扣抗暴（一般 5、首領 10、世界首領 15）再套上限。一般上限 80%，超過的每 1% 換成 1% 暴擊傷害。無雙劍聖、暗影刺客、幻影忍皇、德魯伊、戰舞者、金剛武僧打首領改成上限 90%、每 1% 換成 1.5%"]
  ];
  return "<h3 class=\"sec\">每一點加什麼</h3><p class=\"muted\">這是再點 1 點、還沒乘裝備百分比時的增量。生命和魔力會跟著等級變，表上用現在的 " + lv + " 級。主攻擊現在是" + esc(mainName) + "。攻速乘在職業和武器的基礎攻速上。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>能力</th><th>主要</th><th>另外</th></tr></thead><tbody>"
    + rows.map((r) => "<tr><td>" + r[0] + "</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>").join("")
    + "</tbody></table></div>";
}
function statModel() {
  const lv = Math.max(1, Math.min(150, S.stLv | 0));
  const job = JOB[S.stJob] || JOB.paladin;
  const budget = pointBudget(lv);
  const used = pointsSpent();
  const left = budget - used;
  const fam = (job.weapons || [])[0] || "單手劍";
  const ranged = ["弓", "火銃", "卡牌"].includes(fam);
  const mainName = job.magic ? "智力" : ranged ? "靈巧" : "力量";
  const st = S.pts;
  const main = ranged ? st.dex : st.str;
  const sub = ranged ? st.str : st.dex;
  const atk = (job.magic ? st.str * 0.5 + st.dex * 0.5 : main * 2 + sub * 0.5) + lv;
  const matk = st.int * 2.4 + lv;
  const hp = (80 + 18 * lv + 12 * st.vit + 0.35 * lv * st.vit) * job.hp;
  const sp = (20 + 3.5 * lv + 6 * st.int + 0.1 * lv * st.int) * job.sp;
  const aspd = Math.min(4, job.aspd * (WASPD[fam] || 1) * (1 + st.agi * 0.01 + st.dex * 0.002));
  const hits = aspdReal(aspd).hits;
  return { lv, job, budget, used, left, fam, ranged, mainName, st, atk, matk, hp, sp, aspd, hits };
}
function critPack(luk, jobId) {
  const raw = 1 + luk * 0.3;
  const critJob = { swordsaint: 1, assassin: 1, ninja: 1, druid: 1, battledancer: 1, warmonk: 1 }[jobId];
  const one = (resist, cap, od) => {
    const left = raw - resist;
    return { rate: r1(Math.min(cap, Math.max(0, left))), over: r1(Math.max(0, left - cap) * od) };
  };
  return {
    raw: r1(raw),
    sheet: r1(Math.min(80, raw)),
    normal: one(5, 80, 1),
    boss: one(10, critJob ? 90 : 80, critJob ? 1.5 : 1),
    world: one(15, critJob ? 90 : 80, critJob ? 1.5 : 1),
    pk: one(0, 80, 1),
    critJob: !!critJob
  };
}
function statOutHTML(m) {
  const st = m.st;
  const c = critPack(st.luk, m.job.id);
  return "<h3 class=\"sec\">這些點算出來的面板，不含裝備</h3>"
    + "<div class=\"kv\">"
    + "<div><b>物攻</b><br>" + Math.round(m.atk) + "</div><div><b>魔攻</b><br>" + Math.round(m.matk) + "</div>"
    + "<div><b>生命</b><br>" + Math.round(m.hp) + "</div><div><b>魔力</b><br>" + Math.round(m.sp) + "</div>"
    + "<div><b>物防</b><br>" + Math.round(st.vit * 0.8 + m.lv * 0.3) + "</div><div><b>魔防</b><br>" + Math.round(st.int * 0.5 + st.vit * 0.3) + "</div>"
    + "<div><b>攻速</b><br>" + m.aspd.toFixed(2) + "，實際約 " + m.hits.toFixed(2) + " 下／秒</div>"
    + "<div><b>命中</b><br>" + Math.round(80 + m.lv + st.dex * 1.5 + st.luk * 0.3) + "</div>"
    + "<div><b>迴避</b><br>" + Math.round(50 + m.lv + st.agi * 1.4 + st.luk * 0.3) + "</div>"
    + "<div><b>暴擊</b><br>面板 " + c.sheet + "%</div>"
    + "<div><b>暴傷</b><br>" + (Math.round((150 + st.str * 0.1) * 10) / 10) + "%</div>"
    + "<div><b>掉寶</b><br>" + (Math.round(st.luk * 0.1 * 10) / 10) + "%</div>"
    + "</div>"
    + "<p>原始暴擊 " + c.raw + "%。扣抗暴之後，小怪和菁英 " + c.normal.rate + "%，首領 " + c.boss.rate + "%，世界首領 " + c.world.rate + "%。PK 和競技場 " + c.pk.rate + "%，不扣抗暴。"
    + (c.boss.over ? " 打首領多出來的換成暴擊傷害 +" + c.boss.over + "%。" : "")
    + (c.world.over && c.world.over !== c.boss.over ? " 打世界首領是 +" + c.world.over + "%。" : "")
    + (c.critJob ? " 這職打首領上限 90%，每 1% 換成 1.5% 暴擊傷害。" : " 打首領上限 80%，每 1% 換成 1% 暴擊傷害。")
    + "</p>"
    + "<p class=\"muted\">體魄每點物防 +0.8、魔防 +0.3，智力每點魔防 +0.5，等級再加物防 0.3。怪打你：先用 防禦 ÷（防禦 + 80 + 怪的等級 × 3.2）。防禦超過這段分母的 2 倍以後，多出來的每 2 點再擋 1 點傷害，最少仍會吃到前一段的 25%。魔法攻擊拿魔防和物防 ×0.7 裡較高的。照最大生命百分比的傷害不走這條，包括地圖首領的範圍技、世界首領的百分比傷害、元素靈、團練。你打怪時，怪的防禦仍是 防禦 ÷（防禦 + 120 + 你的等級 × 3）。</p>"
    + statPointTable(m.lv, m.job, m.ranged, m.mainName)
    + "<p class=\"muted\">主武器先看" + esc(m.fam) + "，所以主攻擊能力是" + esc(m.mainName) + "。弓、火銃、卡牌的物攻吃靈巧，其他吃力量。職業血量 ×" + m.job.hp + "、魔力 ×" + m.job.sp + "、基礎攻速 ×" + m.job.aspd + "。攻速到 3.64 以後，實際次數停在每秒 3.33 下。沒有裝備時，法系的智力門檻不影響魔攻。拿著武器時，法系智力要到等級 × 0.6 才吃滿武器魔攻，最低打七五折。</p>";
}
function paintStats() {
  const m = statModel();
  const rem = document.querySelector("#app .remain");
  if (rem) rem.innerHTML = "剩餘 <b class=\"" + (m.left < 0 ? "bad" : "good") + "\">" + m.left + "</b> <span class=\"muted\">／ " + m.budget + "，已用 " + m.used + "</span>";
  for (const k of STAT_KEYS) {
    const lab = document.querySelector("[data-ptcost=\"" + k + "\"]");
    if (!lab) continue;
    const v = S.pts[k];
    const cost = v >= 200 ? 0 : pointCost(v);
    lab.textContent = "下一點 " + (v >= 200 ? "已滿" : cost + " 點能力");
  }
  const out = document.getElementById("statOut");
  if (out) out.innerHTML = statOutHTML(m);
}
function readPt(el, clamp) {
  const k = el.id.slice(3);
  if (!STAT_KEYS.includes(k)) return;
  const n = parseInt(el.value, 10);
  if (!Number.isFinite(n)) {
    if (clamp) el.value = S.pts[k];
    return;
  }
  if (!clamp && (n < 5 || n > 200)) return;
  S.pts[k] = Math.max(5, Math.min(200, n));
  if (clamp) el.value = S.pts[k];
  paintStats();
}
function viewStats() {
  const m = statModel();
  const rows = STAT_KEYS.map((k) => {
    const v = m.st[k];
    const cost = v >= 200 ? 0 : pointCost(v);
    return "<div class=\"sk\"><div class=\"nm\"><b>" + esc(STATN[k]) + "</b><span class=\"muted\" data-ptcost=\"" + k + "\">下一點 " + (v >= 200 ? "已滿" : cost + " 點能力") + "</span></div><div class=\"ops\">"
      + "<input class=\"pt\" id=\"pt-" + k + "\" type=\"number\" min=\"5\" max=\"200\" step=\"1\" inputmode=\"numeric\" value=\"" + v + "\" aria-label=\"" + esc(STATN[k]) + "\"></div></div>";
  }).join("");
  return "<article class=\"panel\"><h2>配點</h2>"
    + "<div class=\"lvbox\"><label>等級 <input id=\"stLv\" type=\"number\" min=\"1\" max=\"150\" value=\"" + m.lv + "\"></label>"
    + "<label>職業 <select id=\"stJob\" aria-label=\"職業\">" + jobOptions(S.stJob) + "</select></label>"
    + "<button type=\"button\" class=\"btn tiny\" data-ptreset>回到各 5</button>"
    + "<button type=\"button\" class=\"btn tiny\" data-ptpour>把剩下的點灌進" + esc(m.mainName) + "</button></div>"
    + "<p class=\"remain\">剩餘 <b class=\"" + (m.left < 0 ? "bad" : "good") + "\">" + m.left + "</b> <span class=\"muted\">／ " + m.budget + "，已用 " + m.used + "</span></p>"
    + "<p class=\"muted\">一開始六維各 5，另外 20 點。2 級起每級 5 點，10 的倍數那一級再多 1 點。現在這一維是 v 時，再加 1 要花 1 ＋ floor(v ÷ 30) 點。每維最高 200。可以直接打數字，面板會跟著變。超過剩餘點數時，剩餘會變成負的。秘藥每維另加最多 50，不花這些點，這裡沒算進去。</p>"
    + rows
    + "<div id=\"statOut\">" + statOutHTML(m) + "</div></article>";
}
function refineFee(tier, lv) {
  return Math.round((80 + tier * 42) * (1 + lv * 0.5)) + (lv >= 6 ? tier * 10000 * (lv - 5) : 0);
}
function luckAdd(lv) { return lv >= 11 ? 0.03 : 0.05; }
function stepRate(lv, bless, dust) {
  let r = REFINE_RATES[lv] || 0;
  if (bless && lv >= 6) r += luckAdd(lv);
  if (dust && lv >= 6) r += luckAdd(lv);
  return Math.min(1, r);
}
function stepOutcomes(lv, bless, dust, charm) {
  const rate = stepRate(lv, bless, dust);
  const out = [];
  if (bless && lv < 6) {
    for (const add of [1, 2, 3]) out.push({ p: rate / 3, to: Math.min(15, lv + add) });
  } else out.push({ p: rate, to: Math.min(15, lv + 1) });
  const fail = 1 - rate;
  if (fail <= 1e-12) return out;
  let to = -1;
  if (charm === "charm3" || (charm === "charm2" && lv <= 10)) to = lv;
  else if (charm === "charm" || charm === "charm2") to = Math.max(0, lv - 1);
  out.push({ p: fail, to });
  return out;
}
function solveSystem(A) {
  const n = A.length;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    const tmp = A[col]; A[col] = A[piv]; A[piv] = tmp;
    const div = A[col][col] || 1e-12;
    for (let c = col; c <= n; c++) A[col][c] /= div;
    for (let r = 0; r < n; r++) if (r !== col) {
      const f = A[r][col];
      if (!f) continue;
      for (let c = col; c <= n; c++) A[r][c] -= f * A[col][c];
    }
  }
  return A.map((row) => row[n]);
}
function expectRefine(from, to, opts) {
  if (from >= to) return { p: 1, attempts: 0, gold: 0, dust: 0, charms: 0 };
  const n = to;
  function build(costFn, prob) {
    const A = Array.from({ length: n }, () => Array(n + 1).fill(0));
    for (let i = 0; i < n; i++) {
      A[i][i] = 1;
      let jump = 0;
      for (const o of stepOutcomes(i, opts.bless, opts.dust, opts.charm)) {
        if (o.to >= to) jump += o.p;
        else if (o.to >= 0) A[i][o.to] -= o.p;
      }
      A[i][n] = prob ? jump : costFn(i);
    }
    return solveSystem(A);
  }
  const scroll = opts.bless ? 0 : (SCROLL_GOLD[opts.kind] || 0);
  return {
    p: build(null, true)[from],
    attempts: build(() => 1, false)[from],
    gold: build((i) => refineFee(opts.tier, i) + scroll, false)[from],
    dust: build((i) => (opts.dust && i >= 6 ? 1 : 0), false)[from],
    charms: build(() => (opts.charm === "none" ? 0 : 1), false)[from],
  };
}
function viewRefine() {
  const from = Math.max(0, Math.min(15, S.rfFrom | 0));
  const to = Math.max(0, Math.min(15, S.rfTo | 0));
  const tier = Math.max(0, Math.min(19, S.rfTier | 0));
  const opts = { bless: !!S.rfBless, dust: !!S.rfDust, charm: S.rfCharm || "none", kind: S.rfKind || "weapon", tier };
  const exp = expectRefine(from, to, opts);
  const rateRows = [];
  for (let lv = 0; lv < 15; lv++) {
    const rate = stepRate(lv, opts.bless, opts.dust);
    const fail = lv < 6 ? "不會失敗" : opts.charm === "charm3" || (opts.charm === "charm2" && lv <= 10) ? "停在原地" : opts.charm === "none" ? "裝備碎掉" : "掉 1 級";
    const extra = opts.bless && lv < 6 ? "，成功時 +1／+2／+3 各三分之一" : "";
    rateRows.push("<tr" + (lv === from ? " class=\"sel\"" : "") + "><td>+" + lv + " → +" + (lv + 1) + "</td><td>" + pctText(rate) + "%</td><td>" + goldText(refineFee(tier, lv)) + "</td><td>" + esc(fail + extra) + "</td></tr>");
  }
  const tiers = TIER_NAMES.map((name, i) => "<option value=\"" + i + "\"" + (i === tier ? " selected" : "") + ">" + esc(name) + " · 需求 Lv." + (1 + 7 * i) + "</option>").join("");
  const reached = from >= to;
  return "<article class=\"panel\"><h2>強化機率</h2>"
    + "<div class=\"lvbox\"><label>從 +<input id=\"rfFrom\" type=\"number\" min=\"0\" max=\"15\" value=\"" + from + "\"></label>"
    + "<label>到 +<input id=\"rfTo\" type=\"number\" min=\"0\" max=\"15\" value=\"" + to + "\"></label>"
    + "<label>裝備 <select id=\"rfTier\" aria-label=\"裝備階級\">" + tiers + "</select></label>"
    + "<select id=\"rfKind\" aria-label=\"卷軸種類\"><option value=\"weapon\"" + (opts.kind === "weapon" ? " selected" : "") + ">武器卷 7 萬</option><option value=\"acc\"" + (opts.kind === "acc" ? " selected" : "") + ">飾品卷 5 萬</option><option value=\"armor\"" + (opts.kind === "armor" ? " selected" : "") + ">防具卷 4 萬</option></select></div>"
    + "<div class=\"lvbox\"><label><input id=\"rfBless\" type=\"checkbox\"" + (opts.bless ? " checked" : "") + "> 祝福卷</label>"
    + "<label><input id=\"rfDust\" type=\"checkbox\"" + (opts.dust ? " checked" : "") + "> 幸運星砂</label>"
    + "<select id=\"rfCharm\" aria-label=\"防爆符\"><option value=\"none\"" + (opts.charm === "none" ? " selected" : "") + ">不用符，失敗碎掉</option><option value=\"charm\"" + (opts.charm === "charm" ? " selected" : "") + ">守護之符，失敗掉 1 級</option><option value=\"charm2\"" + (opts.charm === "charm2" ? " selected" : "") + ">高級防爆符，+10 以下不動</option><option value=\"charm3\"" + (opts.charm === "charm3" ? " selected" : "") + ">完美防爆符，失敗不動</option></select></div>"
    + (reached ? "<p>起點已經不低於目標。</p>" : "<div class=\"kv\">"
      + "<div><b>到達機率</b><br>" + pctText(exp.p) + "%</div>"
      + "<div><b>期望次數</b><br>" + (Math.round(exp.attempts * 10) / 10) + "</div>"
      + "<div><b>期望金幣</b><br>" + goldText(Math.round(exp.gold)) + "</div>"
      + "<div><b>期望卷軸</b><br>" + (Math.round(exp.attempts * 10) / 10) + "</div>"
      + "<div><b>期望星砂</b><br>" + (Math.round(exp.dust * 10) / 10) + "</div>"
      + "<div><b>期望符</b><br>" + (Math.round(exp.charms * 10) / 10) + "</div></div>")
    + "<p class=\"muted\">期望是衝到目標，或中途碎掉為止，平均花掉的東西。不用符時，到達機率不是 100%。有符就不會碎，機率會到 100%，次數是平均要試幾次。祝福卷在 +6 以下每次成功有三分之一機率 +1、+2 或 +3，可能跳過中間。+6 以上祝福卷只加成功率，不加級數。星砂和祝福卷在衝 +7 到 +11 各 +5%，衝 +12 到 +15 各 +3%，兩個一起加。+6 以內用不到星砂。普通卷軸的價錢算進金幣，祝福卷沒有標價，只算張數。符每次強化都扣，成功也扣。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>這一級</th><th>成功率</th><th>金幣</th><th>失敗</th></tr></thead><tbody>" + rateRows.join("") + "</tbody></table></div></article>";
}
const DROP_MAPS = [
  [1, "晨露草原", "綠丘泥王・葛魯姆", 1, 10],
  [2, "低語森林", "古樹守衛・歐克蘭", 8, 18],
  [3, "珊瑚海岸", "潮汐巨螯・卡拉克", 15, 25],
  [4, "赤砂荒漠", "沙海吞噬者・薩布拉", 22, 32],
  [5, "腐沼濕地", "腐泥之母・莫菈", 29, 39],
  [6, "迴音礦坑", "地心掘進者・鐵顎", 36, 46],
  [7, "蒼鷹山脈", "天空主宰・颶羽", 43, 53],
  [8, "霜語雪原", "永冬狼帝・霜嚎", 50, 60],
  [9, "永凍冰窟", "冰窟女王・絲凜", 57, 67],
  [10, "熔心火山", "熔心巨像・伊格尼", 64, 74],
  [11, "遺忘神殿", "遺忘之王・阿蒙特", 71, 81],
  [12, "亡者墓園", "冥府守墓人・葛雷文", 78, 88],
  [13, "星晶礦脈", "晶核巨像・普麗茲", 85, 95],
  [14, "浮空群島", "蒼穹之翼・艾瑟", 92, 102],
  [15, "菌光秘林", "菌后・茉希菈", 99, 109],
  [16, "沉沒古城", "深潮之主・瑟蘭", 106, 116],
  [17, "齒輪要塞", "機械領主・齒輪泰坦", 113, 123],
  [18, "深淵裂谷", "深淵領主・卡爾薩斯", 120, 130],
  [19, "虛空迴廊", "虛空主宰・尼赫", 127, 137],
  [20, "天穹聖殿", "燼光之神・索拉瑞斯", 134, 150]
];
const TUNE = [[23, 1], [40, 1.18], [68, 1.6], [96, 2.1], [141, 3.7], [150, 3.9]];
function normalReward(lv) {
  if (lv <= TUNE[0][0]) return TUNE[0][1];
  for (let i = 1; i < TUNE.length; i++) {
    if (lv <= TUNE[i][0]) {
      const a = TUNE[i - 1];
      const b = TUNE[i];
      return a[1] + (b[1] - a[1]) * (lv - a[0]) / (b[0] - a[0]);
    }
  }
  return TUNE[TUNE.length - 1][1];
}
function uniqueChance(id) {
  const base = (id <= 10 ? 0.01 : Math.max(0.001, 0.01 - 0.001 * (id - 10))) * 0.8;
  const share = [10, 11, 12, 13, 17, 20].includes(id) ? 4 / 3 : 1;
  return Math.min(0.05, base) * share;
}
function uniqueCount(id) {
  if (id < 10) return 1;
  return [10, 11, 12, 13, 17, 20].includes(id) ? 4 : 3;
}
function viewDrops() {
  const rows = DROP_MAPS.map(([id, name, boss, lo, hi]) => {
    const low = normalReward(lo) * 0.025;
    const high = normalReward(hi) * 0.025;
    const bosses = id >= 8 ? (160 + 20 * (id - 8)) + " 隻" : "約 80 隻";
    const myth = lo >= 50 ? "減半" : "原表";
    return "<tr><td>" + id + "</td><td>" + esc(name) + "</td><td>" + lo + "–" + hi + "</td><td>" + esc(boss) + "</td><td>" + pctText(low) + "% → " + pctText(high) + "%</td><td>40%</td><td>2 件</td><td>" + pctText(uniqueChance(id)) + "%／" + uniqueCount(id) + " 件</td><td>" + bosses + "</td><td>" + myth + "</td></tr>";
  }).join("");
  return "<article class=\"panel\"><h2>掉落</h2>"
    + "<p>沒有任何一隻怪專門提高某個部位。小怪、菁英、首領掉出裝備之後，用的是同一套部位比例，只看你的職業，不看怪的名字、種類或外型。後期小怪比較會掉「件數」，是因為等級高、打得久，一隻算比較多份，部位比例不變。</p>"
    + "<h3 class=\"sec\">一件裝備掉出來之後</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>部位</th><th>占全部裝備</th><th>怎麼再分</th></tr></thead><tbody>"
    + "<tr><td>武器</td><td>35%</td><td>其中 60% 是你這個職業能用的武器，剩下 40% 在 16 種武器裡隨機。</td></tr>"
    + "<tr><td>頭、身體、手、腳</td><td>各 11.25%</td><td>四件平分 45%。職業有固定防具時，60% 是你的防具類，40% 在重裝、皮裝、棉裝裡隨機。頭、身、手、腳本身沒有誰比較高。</td></tr>"
    + "<tr><td>披風、戒指、項鍊</td><td>各 5%</td><td>飾品一共 20%。</td></tr>"
    + "<tr><td>盾、護符</td><td>各 2.5%</td><td>盾的那一份有一半改成護符。不是某隻怪比較掉盾。</td></tr>"
    + "</tbody></table></div>"
    + "<p class=\"muted\">階級：62% 是這張圖的階，20% 低一階，18% 高一階。尋寶加成只把稀有、史詩、傳說、神話的權重放大，普通和精良不乘。下面的件數是沒開尋寶的數字。</p>"
    + "<h3 class=\"sec\">品質，沒開尋寶</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th></th><th>普通</th><th>精良</th><th>稀有</th><th>史詩</th><th>傳說</th><th>神話</th></tr></thead><tbody>"
    + "<tr><td>小怪</td><td>62%</td><td>27%</td><td>8.5%</td><td>2.42%</td><td>0.064%</td><td>0.016%</td></tr>"
    + "<tr><td>菁英</td><td>15%</td><td>42%</td><td>30%</td><td>12.44%</td><td>0.4%</td><td>0.16%</td></tr>"
    + "<tr><td>首領</td><td>0</td><td>25.8%</td><td>45%</td><td>27.84%</td><td>1.2%</td><td>0.16%</td></tr>"
    + "<tr><td>地圖最低 50 級起</td><td colspan=\"6\">神話權重再減半，減掉的補進史詩。小怪神話 0.008%、史詩 2.428%。菁英神話 0.08%、史詩 12.52%。首領神話 0.08%、史詩 27.92%。</td></tr>"
    + "</tbody></table></div>"
    + "<h3 class=\"sec\">每張圖</h3>"
    + "<p class=\"muted\">小怪那一欄是這張圖等級最低到最高的期望件數，等於沒開尋寶時掉出至少一件的機率。菁英固定 40% 一件。首領固定 2 件地圖裝備，另外再擲一次專屬。專屬先乘 0.8，地圖 10、11、12、13、17、20 再乘 4/3，因為四件共用一次。掉到才在那幾件裡隨機，單次上限 5%。地圖 8 起，打這麼多隻才出一隻首領，小怪和菁英都算 1 隻。地圖 1 到 7 程式沒有寫死，註解是大約 80 隻。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>圖</th><th>名稱</th><th>等級</th><th>首領</th><th>小怪裝備</th><th>菁英</th><th>首領裝備</th><th>專屬</th><th>首領間隔</th><th>神話</th></tr></thead><tbody>"
    + rows + "</tbody></table></div>"
    + bossSpecialHTML() + "</article>";
}
const PATCHES = [
  ["12 月 30 日", [
    "客戶端 0ac3744a3797。職業數值、技能倍率和技能說明照這份客戶端重讀，和 12 月 24 日相同。",
    "降能力打首領：降物防、降魔防、降防禦改為全額。其他種類仍減半。PK、競技場仍減半，每種最多 −10%。",
    "技能頁可開「自身強化、輔助改用物攻／魔攻」，預設關。打開後，只加物攻或只加魔攻的被動和增益，改加到自己較高的一邊；一樣高給物攻。數值不變。兩邊都加的、沒加攻擊的不變。全隊增益看施放的人。輔助欄召喚物也改看主人較高的一邊。",
    "換邊時效果減半的職業：御獸使、萬獸之王、馭龍騎士、機甲師、暗黑騎士、無雙劍聖、戰舞者。其他職業換邊不減半。",
    "冒險者重置技能後，之後學輔助、被動會先抵重置差額，抵完才是每級 7 點。攻擊招和借來的招不抵。點數合計和重置前相同。"
  ]],
  ["12 月 24 日", [
    "客戶端 02f118dc5eda。職業和技能照這份客戶端重讀。職業係數沒有改。",
    "控場招新增降低敵人能力。數字不隨技能等級變。只對自己與隊友有效，同種取最高。首領減半。PK、競技場減半，每種最多 −10%。降迴避主要在 PK、競技場有效。",
    "降攻擊：聖盾猛擊 −10%、6 秒；瘟疫散播、虛弱詛咒、封印、恐嚇 −15%、8 秒；安魂曲 −15%、8 秒，另外暴擊傷害 −20%；時間凍結 −10%、6 秒。",
    "降防禦：破甲刺 −20%、6 秒，物攻高降物防、魔攻高降魔防；破甲踢降物防 −20%、6 秒；重錘碎甲降物防、魔防 −20%、6 秒；地雷陣、獅子吼降物防 −20%、8 秒；重力杖擊降魔防 −20%、6 秒；枯萎詛咒降魔防 −20%、8 秒。",
    "降命中：煙霧彈 −20%、8 秒，改丟到目標身上，射程 110；看破 −20%、8 秒，另外暴擊率 −10%。降攻擊速度：煙幕、纏繞根鬚、減速力場 −20%、8 秒；冰雷雙刃 −15%、6 秒。降迴避：偵察、捕獸網 −10%、8 秒；強酸瓶 −10%、6 秒。",
    "恐嚇、重力杖擊、煙幕拿掉緩速，改成降能力。自動戰鬥打首領時，會放帶有降能力或標記的招。",
    "技能威力提高。10 級：符文連擊每下 238% 改 429%，重劍爆破 601% 改 1082%，貫龍刺 397% 改 716%，迴旋槍 266% 改 479%，召喚幼龍 127% 改 228%，氣勁踢 286% 改 429%，雙生氣龍每下 257% 改 384%，裂地巨斧 397% 改 716%，狂暴連砍每下 171% 改 308%，戮神狂魔每下 414% 改 538%，狼形撕咬每下 238% 改 382%，熊掌重擊 406% 改 650%，合擊每下 238% 改 357%，王者鞭撻 540% 改 810%，符印引爆 715% 改 929%，驅邪聖火 310% 改 372%，短銃連射每下 238% 改 357%，速射每下 170% 改 255%，榴彈 601% 改 902%。",
    "被動提高：魔力迴路每級魔攻、物攻各 +2.5%。長槍精通攻擊力每級 +5 改 +15。獸形切換攻速每級 +0.5% 改 +1.5%。獵頭直覺暴擊率每級 +0.6% 改 +1.2%。裝甲強化生命轉攻擊的每級係數 0.36% 改 0.72%。",
    "金剛武僧：寸勁、破天拳改成指定範圍，半徑 40、射程 28。六臂金剛拳改打身邊一圈，半徑 92。金剛怒目半徑 48 改 67，羅漢印 53 改 74。",
    "恐懼咆哮範圍從 1 級 200、每級 +15、10 級 335，改成 1 級 180、每級 +10、10 級 270。最多隻數不變。",
    "連環突刺、獸爪撕裂新增流血：4 秒，1 級每秒物攻 40%，每級再加 4%，10 級每秒 76%。會暴擊。一次施放不管幾段只算一份。",
    "持續傷害在結束前同一招再命中，沒跳完的接著算，最多累積 2 份。",
    "全隊治療溢出的量，轉成每位成員自己身上 6 秒持續回血。自己多出來的先打 7 折。PK 不適用。",
    "機甲師電磁砲先把光束兩側 80 以內的怪吸到身前，最多 5 加技能等級隻，0.4 秒後打穿。過熱期間飛旋鋸盤改打身邊一圈半徑 53，電磁砲寬度 56，飛彈齊射半徑 80。結束時身邊半徑 92，1 級 300%，每級再加 30%，10 級 570%，並嘲諷。",
    "魔劍士火焰附魔、冰雷雙刃放完 8 秒，普攻附加對應屬性傷害。1 級 5.5%，每級 +0.5%，10 級 10%。後放的蓋掉先放的。",
    "召喚物說明補上：每種同時一隻，合計最多 3 隻。再召喚同一種會替換原來那隻。",
    "技能特效更新：神罰巨劍、隕石風暴、天災降臨、暴風雪、雙生氣龍、黃金隕石、百鳥朝鳳、萬獸奔騰、熊掌重擊、獵鷹俯衝、咒偶之針、倒吊者之牌、雷鳴槍、亡者哀嚎。只改畫面，不改傷害、效果與範圍。"
  ]],
  ["12 月 17 日", [
    "客戶端 791f40287ad6。聖誕活動禮物的金幣從 5,000 改成 500,000。綁鑽 30、鈴鐺 20 不變。每個帳號領一次。活動仍是 12 月 18 日 0 點開始。",
    "萬象裂隙加屬性首領元素靈。全服當天在裂隙打倒 50 隻一般首領就出現，沒到就在 21:00 到 22:00 之間保底出一隻，一天最多一隻。沒人打倒留到當天 24:00。週一火、週二水、週三風、週四地、週五聖、週六闇、週日無屬性。裂隙開著時看得到進度，剩 5 隻開始公告。出現後 80 級可以點前往。安全分流和 PK 分流每一條線各一隻，全服共用一條血。基礎血量 1 億，有打到或坦補有記到的人會加血，人多大約 15 分鐘。普攻是最大生命 5% 再加固定傷害，紅圈是 15% 再加固定傷害。血量 30% 以下傷害 ×1.3。戰鬥中紅水冷卻 2 秒。",
    "元素靈一場抽 1 到 3 顆賦魔石，三種顆數各三分之一。第 1、3 顆從前 10 名抽，第 2 顆從其他參加者抽，一人最多 1 顆。貢獻要到 0.5% 才算參加。達標再抽一次參加獎：碎片 60%、經驗藥水 20%、尋寶卷 20%。每一條線另外照傷害給地圖 13 首領的一般掉落。",
    "裂隙魔物掉賦魔石碎片，一隻只給傷害抽中的那個人。PK 分流小怪 1/3000、菁英 1/500、首領 1/250。安全分流這些再減半：小怪 1/6000、菁英 1/1000、首領 1/500。安全分流經驗仍是 1.5 倍，不掉能力秘藥，首領專武掉率也減半。",
    "洗鍊師可以武器賦魔，1 到 5 級。火剋風、風剋地、地剋水、水剋火，聖和闇互剋。打被剋的魔物傷害 +10%、20%、30%、40%、50%。升級用 1、2、3、4、5 顆，成功率 30%、25%、20%、15%、10%，金幣 1,000 萬、2,000 萬、3,000 萬、4,000 萬、5,000 萬。失敗扣石頭和金幣，等級不掉。換屬性從 1 級重做。20 片碎片加 1,000 萬合成一顆隨機屬性。賦魔跟著武器，傳承不帶走。屬性傷害不算 PK 和競技場。觸發機率 PK 減半。滿級是火 10% 再打一次、那一下 50% 傷害，水 8% 技能冷卻轉好，風 10% 攻速 +10% 和移速 +20%，地 10% 最大生命 8% 的護盾，聖 15% 治療 ×1.5，闇 20% 暴擊那下再 ×1.5。1 到 4 級機率按等級除以 5。",
    "強化傳承上限從 +9 改到 +11。+6 以下原樣搬。+7 到 +11 不用符掉 1 級，用符不掉。+12 以上不能傳。需求 85 級以上的新裝備，不用高級傳承符仍只收到 +6。",
    "背包付費擴充上限從 +200 改成 +600。基本 200 格，最多 800 格。仍是 300 鑽加 20 格。已經買到 +200 的可以繼續買。",
    "月卡可以按品質勾自動分解，收藏優先，然後分解，再來販賣。付費、綁定、鎖定、強化過、鑲了魂石的不拆。比身上好的預設留下。背包滿了、本來要賣掉的那件，勾了就改分解。",
    "隊伍開副本可以選自動參加、每次問我、不參加。預設仍是自動參加。每次問我有 30 秒，沒回覆就不進，也不扣次數。隊長可以不等、直接進入。",
    "登入頁可以找回帳號。別的裝置改了密碼，這台的登入會失效。",
    "練功回憶現在照自己野外最佳練功紀錄給 1 小時或 3 小時，自動紀錄要滿 30 分鐘，不含經驗加成，使用時也不加成。燼夜求生的角色經驗改看等級，鑽石掃蕩 50 鑽拿全額。",
    "職業打怪倍率有調，技能頁的百分比大多沒寫出來。騎士系練功 ×1.3。神射手打首領 ×1.7、練功 ×1.4。火槍手練功 ×1.6。遊俠練功 ×1.4、打首領 ×1.45。財閥領主練功和打首領 ×1.2。契約召喚師只打世界首領 ×1.1。樂舞師、吟遊詩人、主教、結界師、驅魔師、鍊金術師放的攻擊招再乘 1.05 到 1.2。細目在職業頁。"
  ]],
  ["12 月 12 日", [
    "客戶端 7d01558e5d7a。聖誕雪夜祭 12 月 18 日 0 點到 12 月 31 日掉聖誕鈴鐺，1 月 1 日到 1 月 7 日只兌換，1 月 8 日 0 點結束。期間下雪。小怪期望 0.01 顆、菁英 0.15、首領 1.25，小怪再乘這隻怪值幾份。1 鑽換 8 顆鈴鐺。活動禮物是金幣 5,000、綁鑽 30、鈴鐺 20。和開服活動可以同時開。",
    "鈴鐺商店，每樣限換一次寫在後面：30 天聖誕裝 4,000（已有聖誕裝不能換）、霓裳升階石 6,400 限 2（要升階開關）、完美防爆符 2,400 限 2、品質石 1,800 限 10、神話覺醒石 3,000 限 20、六種能力秘藥各 2,400 限 2、經驗藥水 800 限 20、高級經驗藥水 1,440 限 10、練功回憶 1,600 限 10、高級練功回憶 4,000 限 5、寵物蛋 2,400 限 3、稱號雪夜旅人 1,200 限 1。換到的道具角色綁定。",
    "聖誕裝體驗券。7 天版領信自動穿上，使用期限到 12 月 31 日，已有聖誕裝或過期不能用，可以賣店 100 萬。30 天版在鈴鐺商店換，沒有最後使用日，天數可以疊。體驗中能力照 Lv.1，算戰力、PK、競技場，不算收藏，不能升階。期間買下永久版就留下，到期換回原本的外觀。",
    "神話覺醒石只有一種。每一張圖的神話分解有 25% 得到 1 顆。覺醒時每顆成功率 +1%，可以補到 100%，失敗也扣。付費、穿過而綁定、專屬綁定的神話，分解出的石頭綁定；用到綁定石頭，主裝備跟著綁。同一種先扣綁定的。鑽石等值 375，可以上交易所。",
    "寵物重置券 1,000 鑽，綁鑽先扣，不限購，買來綁定。Lv.2 以上重置成 Lv.1，退回從 1 級升到現在用掉的寵物糧，糧是綁定的。註解寫 Lv.8 退 12 個、Lv.10 退 18 個。純外觀不能重置，遠征中的要等收成。",
    "寵物遠征程式在，後台沒存過開關就是關。每隊 1 到 4 隻，不限隊數。每張練功圖每天 2 次，同時一隊。角色要到那張圖的最低等級。體力 Lv.1 到 10 是 100、150、200、300、400、500、600、750、880、1,000，月寵再乘 1.5。每小時走 500，每 800 一階段。地圖 1 到 5 兩階段、6 到 10 三階段要每隻 Lv.3、11 到 15 四階段要 Lv.5、16 到 20 五階段要 Lv.7，最長 8 小時。帶在身上的和純外觀不能派。道具和素材角色綁定。",
    "新手禮包改成打開時自選武器和防具種類。全身 +7，是第 8 張圖的裝備，Lv.10 就能穿，專屬綁定。冒險者也能開。",
    "12 月 14 日才改的兩條，程式已經在這份客戶端：練功回憶藥水改吃自己野外最佳練功紀錄，自動紀錄至少滿 30 分鐘，不算身上的經驗加成。燼夜求生的角色經驗和金幣改看等級，不看外面掛機；鑽石掃蕩 50 鑽，獎勵照最佳紀錄全拿，仍用掉當天一場，不進排行。"
  ]],
  ["12 月 8 日", [
    "90 級起每級比上一級多 4 億經驗，每 10 級再多 2 億：90 到 99 每級多 4 億，100 到 109 多 6 億，140 到 149 多 14 億。註解寫 150 級約 590 億。89 級以下不變。副本、離線券、世界首領照幾小時給的經驗，以及懸賞、倒地扣的經驗，不跟著這層變多。",
    "無雙劍聖、暗影刺客、幻影忍皇、德魯伊、戰舞者、金剛武僧打首領時，暴擊上限 80% 改 90%，超過的每 1% 換成 1.5% 暴擊傷害。一般怪、菁英、PK、競技場仍是 80% 和 1 比 1。角色頁的暴擊率不變。",
    "額外傷害打開，只出在武器。另外五種新詞條：冷卻縮短（手、項鍊，全身 15%，引怪招也縮）、移動速度（腳，15%）、首領傷害（武器、戒指，15%）、治療量（副手、項鍊，20%）、傷害減免（身體、副手，8%）。大招的冷卻縮短和七曜大招冷卻加起來最多 50%。這五種不做魂石。",
    "洗鍊頁可以裝備轉性。物攻和魔攻對調，首領專屬的固定詞條裡，物攻和魔攻、主能力和智力也對調。費用是地圖 ×10 萬 ×（品質序＋1）金幣，加上精華結晶 地圖 ×2。地圖 13 傳說是 650 萬金幣、結晶 26。可以轉回來，再付一次。隨機詞條裡會和轉過去的固定詞條撞種類的，一起換邊。",
    "武器以外，固定詞條只偏一邊的首領專屬才能轉。現在是潮汐之戒、霜嚎之牙、熔心戰靴、遺忘王冠。潮汐之戒和遺忘王冠轉物理時，智力換成力量或靈巧由玩家選。",
    "公會首領一場 3 分鐘改成 1 分鐘，血量跟著除以 3。寶箱必得精華結晶 ×3，再抽一樣，全部角色綁定。傳說 0.1%：翅膀券、環繞券、霓裳升階石。史詩 1%：品質石、星砂、武器祝福卷、寵物蛋、技能書、完美防爆符、高級經驗結晶、高級練功回憶藥水。稀有 16.5%，普通 82.4%。",
    "副本次數券每週 7 張改 30 張，仍是 100 通用鑽。交易所展示 1 到 6 小時改成 30 分到 3 小時。客滿被換成離線的那一次，經驗照自己線上的 100%；一般離線仍是 7 成。",
    "燼夜求生商店每月可換完美防爆符 3,000 幣、霓裳升階石 10,000 幣。升階石要後台打開整套外觀升階才看得到。競技場戰績改列 10 筆，7 天內可以看重播。魂石鑲嵌可以篩種類。聊天分頁有新訊息紅點。設定可以開推播。"
  ]],
  ["12 月 4 日", [
    "腐沼濕地改回一般練功圖。沒有 PK 分流、沒有經驗 1.5 倍、沒有等級上限。分流圖剩下熔心火山、菌光秘林、天穹聖殿。萬象裂隙仍是整張 PK。玩家打玩家，比自己低 16 級以上打不到，原本是 10 級。低打高不變。對方先打你可以還手。",
    "保護令、赦罪符進鑽石商城。保護令 200 鑽，1 小時內在 PK 圖不被打，自己也不能打玩家和首領，只在 PK 圖計時。赦罪符 100 鑽，惡名減 3。綁鑽可買、不限購、買來綁定。PK 紀錄也能買，價錢一樣。",
    "掛機可以指定目標。菁英三選：優先打、一般、不打。首領兩選：優先打、不打。地圖首領本來就最先打。",
    "困難副本的怪全部主動，每人身上最多 5 隻。首領不算。自己打到、引過來、嘲諷來的，不受這 5 隻限制。",
    "收藏門檻只加不減。寵物 14 件迴避 10 改 15，21 件生命 1% 改 1.5%。環繞 18 件生命 1% 改 2%，27 件暴擊 1 改 1.5。整套外觀三段生命改成 0.3%、0.5%、0.8%。首領武器 12 把生命 2% 改 3%，16 把改成暴擊 1、爆傷 5，25 把生命 2% 改 6%，30 把攻擊 2% 改 2.5%。精良品質倍率 0.25 改 0.3。地圖收藏每 5 張圖加一輪：1 到 5 張 1 倍、6 到 10 張 1.25 倍、11 到 15 張 1.5 倍、16 到 20 張 1.75 倍。首領防具收到 7 件，生命 1% 改 2.5%。首領飾品收到 5 件，攻擊 0.5% 改 1%。",
    "強化收藏：+9 以上的裝備放進去就消耗，不能取回。四排是 +9、+11、+13、+15。件數是 +9 的 5、10、20、30、50；+11 的 3、6、10、15、25；+13 的 1、2、4、6、10；+15 的 1、2、3、4、5。較高的也算進較低那幾排。全部收齊大約戰力加 14%。",
    "外觀等級收藏和整套外觀升階程式在，後台預設關。打開以後，外觀收藏多 Lv.3、5、7、10 四排，五類收到 Lv.10 大約戰力加 20%。整套外觀 1 到 10 級，現有的當 1 級，能力先不變。霓裳升階石 800 鑽、不限量、綁鑽可買。從 1 級往上每次用 1、1、1、2、2、2、3、3、3 顆，成功率從 80% 降到 5%，失敗不掉級。每一級連續失敗 1、2、2、3、4、5、7、13、27 次後，下一次必成。升滿最多 188 顆。",
    "練功回憶藥水進鑽石商城。200 鑽、每週 20 瓶，給自己野外練功 1 小時的經驗。高級 500 鑽、每週 10 瓶，給 3 小時。綁鑽可買。",
    "等級排行和爬塔排行前 10 名直接加能力，每小時跟排名更新，不算進戰力。競技場不算，PK 算。等級第 1 名物攻、魔攻各加 3%，暴擊 2%，爆傷 5%。第 2 到 3 名是 2%、1.5%、4%。第 4 到 10 名是 1%、1%、2%。爬塔第 1 名生命、物防、魔防各加 5%，傷害減免 2%。第 2 到 3 名是 4% 和 1.5。第 4 到 10 名是 2% 和 1。傷害減免全身上限 8%。",
    "公會會長離線滿 3 天，可以發起換會長。投票 24 小時，最近 7 天有上線的成員過半贊成才過。滿 14 天沒人發起，自動交棒。",
    "通行證第 2 季起，進階 30 級如果這個角色已經有燼曜光環，改成自選：光環再加 1 件，或環繞抽獎券 1 張。",
    "七曜頁可以看還沒做的裝備，七曜化之後的數字。合成頁拆出製作分頁，配方按分類，背包可以直達。交易所新上架會進聊天公告；關掉公告時，交易所分頁還看得到。寵物和外觀升到 5 級以上發公告，10 級跑全服祝賀。小地圖下面可以隱藏其他玩家。掛機時螢幕不關。月卡那一格顯示剩幾天，不到 3 天變金色。",
    "燼夜求生斷線後補送操作，一次最多 60 秒，對齊伺服器已經收到的長度。七曜異變日會寫出今天的規則。"
  ]],
  ["11 月 30 日", [
    "腐沼濕地、熔心火山、菌光秘林、天穹聖殿每條線分成安全分流和 PK 分流。進圖是安全分流，不能打玩家，沒有經驗 1.5 倍，也沒有 PK 秘藥。PK 分流要自己確認才進。萬象裂隙整張都是 PK，80 級才能進，打怪經驗 1.5 倍，離線收益不乘。",
    "安全分流有等級上限：腐沼 36 級、熔心 71 級、菌光 106 級，到了只能進 PK 分流。人已經在安全分流裡升級不會被踢。天穹聖殿不限。一天在 PK 分流被玩家擊倒 3 次就不能再進。再戰令 500 萬金幣，被擋住時也可以付 100 鑽。",
    "紅名不能進野外和安全分流。城鎮、PK 分流、萬象裂隙、副本、試煉、世界首領、團練可以進。在線每 2 小時惡名減 1，PK 圖每打 1000 隻怪減 1，赦罪符減 3、要 100 鑽。紅名時在 PK 被玩家擊倒，惡名 1 點有 10% 掉身上 1 件，每多 1 點加 10%，最高 50%。",
    "攻速打滿實際次數以後，多出來的換成普攻傷害，最高 1.25 倍。只對打怪，PK 不套。面板攻速仍封頂 4，每秒下數不變。暴擊率仍封頂 80%，超過的每 1% 換成 1% 爆傷。技能把暴擊推過 100% 的部分也換。",
    "傳說和神話的掉落權重乘 0.8，減掉的補進史詩。首領專屬出現率也乘 0.8。地圖 1 到 10 是 0.8%，地圖 19 和 20 是 0.08%。世界首領秘藥 1%。PK 分流和萬象裂隙的小怪秘藥是 1/60000，菁英和首領是 1/2000。副本秘藥 1%。",
    "比怪高 10 級以上經驗 0.5 倍，高 20 級以上 0.2 倍。人還在這張圖的等級範圍內，這張圖的怪仍給全額。萬象裂隙不套這條。地圖首領沒抽中掉落、但有出手的人，各有 30% 拿到該首領素材 6 到 10 個。",
    "地圖 12 補拳套，四件專屬共用一抽，整張圖機率乘 4/3。魂石詞條增到 19 種，轉換時跳 3 種選 1，金幣依等級是 5 千、2 萬、10 萬、50 萬、200 萬。神話覺醒的基礎數值乘 1.35，多 1 個魂石孔，裝備格改成金紅底、金框。",
    "傳說合成每張地圖 10 萬金幣，成功率 10%。同一角色連續失敗 9 次，第 10 次必成。七曜化的災主結晶至少三分之二要自己打世界首領拿到，武器 367 顆、其他部位 120 顆，交易所買的不算。結晶前段額外 2 顆改成傷害前 20%，碎片和其他前段獎勵仍是前 30%。",
    "貿易商「討價還價」每級掉寶加 2%、物攻加 1%。死靈法師骷髏兵改跟魔攻，威力 23.3。超級冒險者：冒險者 80 級可不轉職晉升，借 8 格技能，每招最高 10 級。借來的全隊治療只補自己和召喚物。",
    "燼夜求生：萬獸奔騰、天穹一矢、百鳥朝鳳改朝打得到最多怪的方向。萬獸奔騰長 320、寬 100，沿線 4 下。天穹一矢長 340、寬 80。卡片上的總傷害不變。亡者軍勢和契約王降臨會召出大型召喚物，在場 8 秒，每 0.5 秒打一下。",
    "困難副本掃蕩改成看得到每樣掉落。商城有特選禮包，後台可改內容，三檔 150、300、990 元。團練傭兵可以全隊平分，除不盡的零頭由隊長付。團練或世界首領裡斷線會提示留在畫面，15 秒內可接回同一場。",
    "交易所的世界首領材料、三種祝福卷軸、守護之符、品質提升石、星晶礦、閃耀以上魂石，改成先展示再抽籤。一般強化卷軸、洗鍊石、精華、合成材料仍可直接買。月卡在客滿排隊時優先，排隊畫面多一行「月卡優先」。"
  ]],
  ["11 月 26 日", [
    "新副本「燼夜求生」上線。50 級才能打，每天 3 場有獎勵。一場 10 分鐘：第 2、4、6、8 分鐘各一隻小王，第 10 分鐘最終首領。沒在 3 分鐘內打倒最終首領，這場不算通關。",
    "每天的魔物波次用同一個種子，大家一樣。起手招跟自己的打法：近戰、遠程、魔法、召喚。自己路線的招是 3 倍，滿級進化成自己的三轉招。打倒第一隻小王後，寶箱裡一定有自己路線的大絕招。",
    "技能卡每場隨機。稀有一次升 2 級，史詩一次升 3 級。每場可以重抽 2 次。練習場沒有獎勵。",
    "有獎勵的場次：每活 1 分鐘 15 燼夜幣，最多算 10 分鐘；小王各再加 15，通關再加 110，一場最多 320。當天第一場另外給通行證 10 點。經驗和金幣照撿到的經驗石算，對應外面掛機的時間，經驗一場最多一級。",
    "掃蕩要先有一場有獎勵的紀錄，會用掉今天的一場，拿最佳紀錄的一半。副本次數券不能用在燼夜求生。",
    "排行看通關時間，同一秒以內先打完的排前面。每週第 1 名 500 燼夜幣，前 3 名 300，前 10 名 150。",
    "通行證第 2 季起有頭飾抽獎券。在背包使用，免費抽一次頭飾，照寶箱頁的許願算。"
  ]],
  ["11 月 23 日", ["野外星晶礦降到 0.01%。魂石礦脈困難一次 5 個，公會商店沒改。", "地圖 17 補權杖，地圖 10、11、13、20 各再補一把武器。這五張圖變成四件專屬共用一次，整張圖的機率乘 4/3，原本每件的機率不變。"]],
  ["11 月 22 日", ["召喚物傷害下修：火靈、雷靈、大地守衛、契約王乘 0.6，幼獸乘 0.85，野狼乘 0.4，奇美拉和巨獸乘 0.5，幼龍乘 0.5。", "幻影忍皇自己的攻擊招，含大招，施放時再乘 1.4。引怪和持續傷害不乘。", "技能說明改成照目前等級寫數字。武器的額外傷害詞條先關掉，程式留著。"]],
  ["11 月 20 日", ["首領專屬：地圖 1 到 10 是 1%，之後每換一張圖少 0.1%，地圖 19 和 20 是 0.1%。", "首領間隔改成地圖 8 是 160 隻，每張加 20，地圖 20 是 400 隻。", "副本每個難度多了困難。"]],
  ["11 月 19 日", ["16 種武器的首領專屬補進地圖 10 到 20，一張圖多件時共用一次機率。", "非法系兩次技能之間的間隔從 2.6 秒改成 1.3 秒。", "技能效果不因轉職而改，只看技能等級。"]],
  ["11 月 17 日", ["攻速面板最高 4，但 3.64 起實際每秒 3.33 下。自動配點碰到這裡就改點主能力。", "暴擊先扣抗暴再套 80%。小怪和菁英 5，首領 10，世界首領 15。", "命中率卡在 40% 到 100%。弓、火銃、卡牌打到的怪用較高的迴避。魔法必中。", "能力秘藥每維最多 50。暗黑騎士物理欄攻擊招再乘 1.5。"]],
  ["11 月 16 日", ["月卡經驗改成線上和離線都加 30%。", "地圖 12 起，裝備數值每張圖固定再加 12%。", "七曜化開放。後來改成要神話、加 13 以上、地圖 10 起。武器大招冷卻最多減 50%。"]],
  ["11 月 15 日", ["防爆符改成每次強化都消耗，成功也扣。", "技能書改成首領 0.1%，而且只有這隻傷害前 10% 的人抽得到。", "守護之符、高級洗鍊石、裝備寶箱、寵物蛋的首領掉率改成原本的三分之一。"]],
  ["11 月 14 日", ["強化可以傳承。加 6 以下原樣搬，加 7 到 9 不用符會掉 1 級，加 10 以上不能傳。需求 85 級以上的新裝備，不用高級傳承符就只收到加 6。", "地圖可以看會掉什麼，遊戲裡的那一頁不顯示機率。"]],
  ["11 月 13 日", ["地圖最低等級 50 起，神話權重減半，減掉的補進史詩。", "同一段地圖的首領出現速度減半。後來 11 月 20 日改成上面的固定隻數。"]],
  ["11 月 9 日", ["二轉改 50 級，三轉改 80 級。", "技能點改成 1 到 5 級每級 1 點，6 到 8 級 2 點，9 到 10 級 3 點。"]],
  ["11 月 8 日", ["引怪招加強：範圍和隻數會隨等級變大。", "卷軸、星砂、洗鍊石再降一輪。祝福卷只有首領會掉。", "武器加 9 起另加最後攻擊。其他部位加 9 起加最大生命。加 8 以下沒有這層。"]],
  ["11 月 7 日", ["等級差從 16 級開始，最多 10 級，25 級起才算滿。", "比地圖等級上限高超過 10 級之後，通用掉落每級少 8%，最低剩 20%。裝備、藥水、素材不打折。", "轉職不再改已經學的技能。"]],
  ["11 月 6 日", ["小怪等級差：你打出少 5%，挨打多 6%。菁英、野外首領、世界首領不算。", "非法系技能耗魔減半。"]],
  ["11 月 5 日", ["戒指和項鍊改用飾品卷軸。", "品質提升成功率下修：精良 60%、稀有 30%、史詩 10%、傳說 2%。", "普攻看手上的武器，不看職業。"]],
  ["11 月 4 日", ["武器卷軸 7 萬金幣，防具卷軸 4 萬。飾品卷後來定 5 萬。", "打怪掉的強化卷軸大約砍到原本的八分之一。"]],
  ["11 月 3 日", ["首領裝備的神話權重從 1 改到 0.2，空出來的補進精良。", "登入公告和跑馬燈做進遊戲。公告本文在伺服器，不在這份客戶端。"]]
];
function viewPatch() {
  const blocks = PATCHES.map(([day, items]) => "<h3 class=\"sec\">" + esc(day) + "</h3><ul>" + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>").join("");
  return "<article class=\"panel\"><h2>更新</h2><p class=\"muted\">客戶端 0ac3744a3797，2026 年 12 月 30 日對過。信箱公告在伺服器，這裡只列程式裡寫明的改動。</p>" + blocks + "</article>";
}
function bossSpecialHTML() {
  const rows = [
    ["技能書", "0.1%", "傷害前 10% 才留得住，至少 1 人。其他人擲到會被拿掉。使用後技能點 +1。"],
    ["寵物蛋", "0.5%", "每位抽到這隻首領掉落的人各自擲。孵蛋：許願的那隻 1/6，連續 30 顆沒出一定出。"],
    ["裝備寶箱", "0.5%", "開出來是目前等級能穿的最高一階。史詩 70%、傳說 27%、神話 3%。武器和防具偏向自己的職業。"],
    ["離線延長券", "0.5%", "下次離線收益上限 +12 小時。"],
    ["守護之符", "0.67%", "原本 2%，11 月 15 日改成三分之一。"],
    ["高級洗鍊石", "2%", "原本 6%，同一天改成三分之一。"],
    ["詞條鎖定符", "5%", ""],
    ["品質提升石", "3%", ""],
    ["洗鍊石", "15%", ""],
    ["經驗祝福或尋寶祝福", "15%", "兩種各一半。"],
    ["幸運星砂", "0.5%", ""],
    ["防具卷軸", "1.4%", ""],
    ["武器卷軸", "0.35%", ""],
    ["飾品卷軸", "0.75%", ""],
    ["防具祝福卷", "0.18%", "只有首領會掉祝福卷。"],
    ["武器祝福卷", "0.12%", ""],
    ["飾品祝福卷", "0.1%", ""],
    ["首領素材", "6～10 個", "另外，沒抽中掉落但有出手的人，各有 30% 再拿到 6～10 個。素材不吃高等回低等圖的打折。"],
    ["紅水、藍水", "5 瓶、3 瓶", "等級決定哪一階。"],
    ["合成材料", "3～5 個", ""]
  ];
  const wb = [
    ["參加", "經驗祝福 1、尋寶祝福 1、洗鍊石 1、碎裂魂石 1 顆。災主結晶 1、這隻的曜核碎片 1。"],
    ["傷害前 20%", "結晶再加 2。全服參加滿 5 人才有前段。"],
    ["傷害前 30%", "碎片再加 1。防具卷、武器卷、高級洗鍊石各 1。"],
    ["前 10 名", "碎片再加 1。其中隨機 3 人各一個幸運寶箱。"],
    ["其他參加者", "再隨機 3 人各一個幸運寶箱。"],
    ["最後一擊", "綁鑽 5、結晶 3、碎片 3。"],
    ["技能書", "每位參加者 0.5%。"],
    ["能力秘藥", "每位參加者 1%，六種裡隨機一種。"],
    ["隨機一項", "金幣袋 40%、強化卷軸 20%、普通魂石 15%、離線券 10%、精華結晶 3 個 8%、經驗藥水 4%、寵物糧 2%、星砂 0.9%、傳承符 0.1%。權重加總 1,000。"]
  ];
  return "<h3 class=\"sec\">首領的特別掉落</h3>"
    + "<p class=\"muted\">下面是沒有尋寶、人也沒有高出這張圖上限 10 級時，每一隻地圖首領的機率。尋寶會把這些再乘上 1＋掉寶%。高出上限 10 級以後，卷軸、符、星砂、洗鍊、寶箱、技能書、寵物蛋、魂石每級少 8%，最低剩 20%。素材、藥水、地圖裝備不乘這條。地圖裝備固定 2 件，專屬另外擲，見上表。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>道具</th><th>機率或數量</th><th>條件</th></tr></thead><tbody>"
    + rows.map((r) => "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>").join("")
    + "</tbody></table></div>"
    + "<h3 class=\"sec\">世界首領</h3>"
    + "<p class=\"muted\">打贏才有。掉落一覽還列了寵物蛋和裝備寶箱，權重表沒有這兩樣的機率，所以這裡不寫百分比。副本通關的秘藥也是 1%。PK 分流和萬象裂隙的小怪秘藥是 1/60000，菁英和首領是 1/2000。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>誰</th><th>拿到什麼</th></tr></thead><tbody>"
    + wb.map((r) => "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>").join("")
    + "</tbody></table></div>";
}
function late1Mul(L) {
  return L < 50 ? 1 : 1 + Math.min(1, (L - 49) / 6);
}
function late4Add(L) {
  const n = L - 90 + 1;
  const full = Math.floor(n / 10);
  return 4e8 * n + 2e8 * (10 * full * (full - 1) / 2 + (n % 10) * full);
}
function late2Grow(L) {
  if (L >= 90) return late2Grow(89) + late4Add(L) / needRaw(64);
  if (L >= 81) return late2Grow(80) * (1 + (L - 80) / 24);
  const l = Math.min(L, 117);
  return Math.pow(1.25, Math.min(l, 70) - 64) * Math.pow(1.5, Math.max(0, l - 70));
}
function hoursSpan(L) {
  const hoursTo = (n) => 0.019 * Math.pow(n, 2.5);
  return hoursTo(L + 1) - hoursTo(L);
}
function killsPerHour(L) {
  return 432 * Math.min(2.2, 1 + 0.035 * Math.max(0, L - 10));
}
function monExpOf(L) {
  return 5 + 3 * L + 0.012 * L * L;
}
function needRaw(L) {
  return killsPerHour(L) * monExpOf(L) * hoursSpan(L) * late1Mul(L);
}
function late2Mul(L) {
  return L < 65 ? 1 : (needRaw(64) * late2Grow(L)) / needRaw(L);
}
function designHours(L) {
  return hoursSpan(L) * late1Mul(L) * late2Mul(L);
}
function expNeedOf(L) {
  return Math.round(L < 65 ? killsPerHour(L) * monExpOf(L) * designHours(L) : needRaw(64) * late2Grow(L));
}
function stayOf(lv, tier) {
  const next = [10, 50, 80, 0][tier] || 0;
  return next && lv >= next ? 3 : 1;
}
function expHourText(n) {
  if (n >= 100) return String(Math.round(n * 10) / 10);
  return String(Math.round(n * 100) / 100);
}
function viewExp() {
  const from = Math.max(1, Math.min(149, S.exFrom | 0));
  const to = Math.max(from + 1, Math.min(150, S.exTo | 0));
  const tier = Math.max(0, Math.min(3, S.exTier | 0));
  const pot = [0, 100, 150, 300].includes(S.exPot | 0) ? S.exPot | 0 : 0;
  const chase = Math.max(0, Math.min(50, Number(S.exChase) || 0));
  const gear = Math.max(0, Math.min(200, Number(S.exGear) || 0));
  const extra = Math.max(0.1, Math.min(5, Number(S.exExtra) || 1));
  const day = Math.max(1, Math.min(24, Number(S.exDay) || 8));
  const gap = [1, 0.5, 0.2].includes(Number(S.exGap)) ? Number(S.exGap) : 1;
  const pct = (S.exScroll ? 50 : 0) + pot + (S.exPass ? 30 : 0) + (S.exLamp ? 20 : 0) + chase + gear;
  const mul = (1 + pct / 100) * gap * (S.exPk ? 1.5 : 1) * extra;
  let exp = 0;
  let bare = 0;
  let hours = 0;
  const rows = [];
  for (let L = from; L < to; L++) {
    const stay = stayOf(L, tier);
    const need = expNeedOf(L) * stay;
    const h0 = designHours(L);
    const h = h0 * stay / mul;
    exp += need;
    bare += h0 * stay;
    hours += h;
    rows.push("<tr><td>" + L + " → " + (L + 1) + "</td><td>" + (stay > 1 ? "×3" : "") + "</td><td>" + goldText(need) + "</td><td>" + expHourText(h0) + "</td><td>" + expHourText(h) + "</td></tr>");
  }
  const marks = [9, 10, 49, 50, 64, 65, 70, 71, 79, 80, 81, 89, 90, 100, 149].filter((L) => L >= 1 && L <= 149);
  const markRows = marks.map((L) => "<tr><td>" + L + " → " + (L + 1) + "</td><td>" + goldText(expNeedOf(L)) + "</td><td>" + expHourText(designHours(L)) + "</td></tr>").join("");
  const tiers = ["冒險者", "一轉", "二轉", "三轉"].map((name, i) => "<option value=\"" + i + "\"" + (i === tier ? " selected" : "") + ">" + name + "</option>").join("");
  const pots = [[0, "不喝"], [100, "經驗藥水 +100%"], [150, "高級經驗藥水 +150%"], [300, "追趕藥水 +300%"]].map(([v, name]) => "<option value=\"" + v + "\"" + (v === pot ? " selected" : "") + ">" + name + "</option>").join("");
  const gaps = [[1, "同等級，全額"], [0.5, "比怪高 11～20 級，×0.5"], [0.2, "比怪高 21 級以上，×0.2"]].map(([v, name]) => "<option value=\"" + v + "\"" + (v === gap ? " selected" : "") + ">" + name + "</option>").join("");
  return "<article class=\"panel\"><h2>經驗</h2>"
    + "<p class=\"muted\">客戶端 4ecb85859549。每級經驗和設計小時都用 state.js 的公式。設計小時假設打同等級的怪，擊殺速度用程式裡的每小時擊殺數，而且沒有藥水、祝福卷、月卡、燈、等級差。65 級起經驗需求改走另一層，81 級起每級固定加一截，90 級起改成每級多 4 億，每 10 級再多 2 億。89 級以下和 12 月 7 日相同。</p>"
    + "<h3 class=\"sec\">幾個等級</h3>"
    + "<p class=\"muted\">這一表是按時轉職、沒有加成的數字。9→10、49→50、79→80 是到達轉職等級的那一級。沒轉職的話，從 10、50、80 級再往上才乘 3。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>等級</th><th>經驗</th><th>設計小時</th></tr></thead><tbody>" + markRows + "</tbody></table></div>"
    + "<h3 class=\"sec\">這一段要多久</h3>"
    + "<div class=\"lvbox\">"
    + "<label>從 <input id=\"exFrom\" type=\"number\" min=\"1\" max=\"149\" value=\"" + from + "\"></label>"
    + "<label>到 <input id=\"exTo\" type=\"number\" min=\"2\" max=\"150\" value=\"" + to + "\"></label>"
    + "<label>職業 <select id=\"exTier\">" + tiers + "</select></label>"
    + "<label>藥水 <select id=\"exPot\">" + pots + "</select></label>"
    + "</div>"
    + "<div class=\"lvbox\">"
    + "<label><input id=\"exScroll\" type=\"checkbox\"" + (S.exScroll ? " checked" : "") + "> 經驗祝福 +50%</label>"
    + "<label><input id=\"exPass\" type=\"checkbox\"" + (S.exPass ? " checked" : "") + "> 月卡 +30%</label>"
    + "<label><input id=\"exLamp\" type=\"checkbox\"" + (S.exLamp ? " checked" : "") + "> 永燃之燈 +20%</label>"
    + "<label><input id=\"exPk\" type=\"checkbox\"" + (S.exPk ? " checked" : "") + "> PK 分流或萬象裂隙 ×1.5</label>"
    + "</div>"
    + "<div class=\"lvbox\">"
    + "<label>等級差 <select id=\"exGap\">" + gaps + "</select></label>"
    + "<label>免費追趕 % <input id=\"exChase\" type=\"number\" min=\"0\" max=\"50\" value=\"" + chase + "\"></label>"
    + "<label>裝備經驗 % <input id=\"exGear\" type=\"number\" min=\"0\" max=\"200\" value=\"" + gear + "\"></label>"
    + "<label>額外倍率 <input id=\"exExtra\" type=\"number\" min=\"0.1\" max=\"5\" step=\"0.01\" value=\"" + extra + "\"></label>"
    + "<label>每天幾小時 <input id=\"exDay\" type=\"number\" min=\"1\" max=\"24\" value=\"" + day + "\"></label>"
    + "</div>"
    + "<p>" + from + " → " + to + "，經驗 <b>" + goldText(exp) + "</b>。沒有加成要 <b>" + expHourText(bare) + "</b> 小時。套上現在這些加成是 <b>" + expHourText(hours) + "</b> 小時，每天 " + day + " 小時大約 <b>" + expHourText(hours / day) + "</b> 天。經驗倍率 " + expHourText(mul) + "。</p>"
    + "<p class=\"muted\">百分比加成先加在一起，再變成 1＋合計／100，然後乘等級差、PK、額外倍率。經驗藥水、高級經驗藥水、追趕藥水同時只算最高的，祝福卷可以再加。還沒轉到下一階時，從 10、50、80 級起經驗需求 ×3；三轉沒有下一階。免費追趕最高 50%，要比排行前 20 名的平均低 5 級才開始，每低 1 級加 5%。同行和連殺的公式在伺服器。2026-11-15 的估算裡，四人全開的同行加連殺大約再乘 1.287，要算的話填進額外倍率。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>等級</th><th>未轉職</th><th>經驗</th><th>設計小時</th><th>加成後小時</th></tr></thead><tbody>" + rows.join("") + "</tbody></table></div></article>";
}
function balClamp(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}
function balFightOf() {
  const raw = balClamp(S.balCrit, 0, 400, 0);
  const skill = balClamp(S.balSkill, 0, 100, 0);
  const rank = S.balRank || "boss";
  const resist = rank === "pk" ? 0 : rank === "world" ? 15 : rank === "boss" ? 10 : 5;
  const boss = rank === "boss" || rank === "world";
  const critJob = !!S.balCritJob && boss;
  const cap = critJob ? 90 : 80;
  const od = critJob ? 1.5 : 1;
  const left = raw - resist;
  let rate = Math.min(cap, left) + skill;
  const over = (Math.max(0, left - cap) + Math.max(0, rate - 100)) * od;
  rate = Math.max(0, Math.min(100, rate));
  return { raw: raw, skill: skill, rank: rank, resist: resist, cap: cap, od: od, rate: rate, over: over, critJob: critJob };
}
function balEffCd(panelCd, fight) {
  let cd = panelCd + fight.over;
  if (fight.rank === "pk" && S.balPkSoft && cd > S.balPkFrom) cd = S.balPkFrom + (cd - S.balPkFrom) * S.balPkMul;
  return cd;
}
function balMulOf(rate, cd) {
  return 1 + (rate / 100) * Math.max(0, cd / 100 - 1);
}
function balAtkNext(atk, pct, kind, add) {
  if (kind === "pct") return atk * (100 + pct + add) / Math.max(1, 100 + pct);
  return atk + add;
}
function balGainCd(panelCd, add, fight) {
  const m0 = balMulOf(fight.rate, balEffCd(panelCd, fight));
  const m1 = balMulOf(fight.rate, balEffCd(panelCd + add, fight));
  return m0 > 0 ? m1 / m0 - 1 : 0;
}
function balTargetCd(atkGain, cdAdd, fight) {
  if (!(fight.rate > 0) || !(cdAdd > 0) || !(atkGain > 0)) return null;
  const gainAt = (cd) => balGainCd(cd, cdAdd, fight);
  let lo = 100;
  let hi = 1200;
  if (gainAt(lo) <= atkGain) return lo;
  if (gainAt(hi) >= atkGain) return hi;
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (gainAt(mid) > atkGain) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
function balDmg(atk, panelCd, fight) {
  return atk * balMulOf(fight.rate, balEffCd(panelCd, fight));
}
function balSplit(n, atk0, pct0, cd0, kind, atkAdd, cdAdd, fight) {
  let atk = atk0;
  let pct = pct0;
  let cd = cd0;
  let toAtk = 0;
  let toCd = 0;
  const start = balDmg(atk, cd, fight);
  for (let i = 0; i < n; i++) {
    const now = balDmg(atk, cd, fight);
    const atk2 = balAtkNext(atk, pct, kind, atkAdd);
    const gA = now > 0 ? balDmg(atk2, cd, fight) / now - 1 : 0;
    const gC = balGainCd(cd, cdAdd, fight);
    if (gC > gA + 1e-12) {
      cd += cdAdd;
      toCd++;
    } else {
      atk = atk2;
      if (kind === "pct") pct += atkAdd;
      toAtk++;
    }
  }
  const allAtk = (() => {
    let a = atk0;
    let p = pct0;
    for (let i = 0; i < n; i++) {
      a = balAtkNext(a, p, kind, atkAdd);
      if (kind === "pct") p += atkAdd;
    }
    return balDmg(a, cd0, fight) / start - 1;
  })();
  const allCd = balDmg(atk0, cd0 + cdAdd * n, fight) / start - 1;
  return { toAtk: toAtk, toCd: toCd, atk: atk, pct: pct, cd: cd, gain: start > 0 ? balDmg(atk, cd, fight) / start - 1 : 0, allAtk: allAtk, allCd: allCd };
}
function balPctText(v) {
  return (Math.round(v * 10000) / 100) + "%";
}
function readBal(t) {
  if (t.id === "balAtk") S.balAtk = balClamp(t.value, 1, 10000000, 1);
  else if (t.id === "balAtkPct") S.balAtkPct = balClamp(t.value, 0, 2000, 0);
  else if (t.id === "balCrit") S.balCrit = balClamp(t.value, 0, 400, 0);
  else if (t.id === "balSkill") S.balSkill = balClamp(t.value, 0, 100, 0);
  else if (t.id === "balCd") S.balCd = balClamp(t.value, 100, 800, 150);
  else if (t.id === "balRank") S.balRank = t.value;
  else if (t.id === "balCritJob") S.balCritJob = t.value === "crit";
  else if (t.id === "balAtkKind") S.balAtkKind = t.value === "pct" ? "pct" : "flat";
  else if (t.id === "balAtkAdd") S.balAtkAdd = balClamp(t.value, 0, 1000000, 0);
  else if (t.id === "balCdAdd") S.balCdAdd = balClamp(t.value, 0, 200, 0);
  else if (t.id === "balN") S.balN = Math.max(0, Math.min(30, parseInt(t.value, 10) || 0));
  else if (t.id === "balPkSoft") S.balPkSoft = t.checked;
  else if (t.id === "balPkFrom") S.balPkFrom = Number(t.value) || 300;
  else if (t.id === "balPkMul") S.balPkMul = Number(t.value) || 0.5;
  else if (t.id === "balTier") {
    S.balTier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0));
    const et = effTierOf(S.balTier);
    S.balAtkKind = "flat";
    S.balAtkAdd = Math.max(1, Math.round(4 + 4.2 * et));
    S.balCdAdd = Math.round((5 + 0.84 * et) * 10) / 10;
  }
}
function viewBal() {
  const atk = balClamp(S.balAtk, 1, 10000000, 2000);
  const atkPct = balClamp(S.balAtkPct, 0, 2000, 0);
  const panelCd = balClamp(S.balCd, 100, 800, 150);
  const kind = S.balAtkKind === "pct" ? "pct" : "flat";
  const atkAdd = balClamp(S.balAtkAdd, 0, 1000000, 0);
  const cdAdd = balClamp(S.balCdAdd, 0, 200, 0);
  const n = Math.max(0, Math.min(30, S.balN | 0));
  const tier = Math.max(0, Math.min(19, S.balTier | 0));
  const fight = balFightOf();
  const effCd = balEffCd(panelCd, fight);
  const mul = balMulOf(fight.rate, effCd);
  const atk2 = balAtkNext(atk, atkPct, kind, atkAdd);
  const gainA = atk > 0 && atkAdd > 0 ? atk2 / atk - 1 : 0;
  const gainC = cdAdd > 0 ? balGainCd(panelCd, cdAdd, fight) : 0;
  const gainOne = fight.rate > 0 ? balGainCd(panelCd, 1, fight) : 0;
  const atkEq = atk * gainOne;
  const pctEq = (100 + atkPct) * gainOne;
  const target = balTargetCd(gainA, cdAdd, fight);
  const split = n > 0 && atkAdd > 0 && cdAdd > 0 ? balSplit(n, atk, atkPct, panelCd, kind, atkAdd, cdAdd, fight) : null;
  const rankOpts = [["normal", "小怪、菁英，抗暴 5"], ["boss", "首領，抗暴 10"], ["world", "世界首領，抗暴 15"], ["pk", "PK、打玩家，不扣抗暴"]].map(([id, name]) => "<option value=\"" + id + "\"" + (fight.rank === id ? " selected" : "") + ">" + name + "</option>").join("");
  const tierOpts = TIER_NAMES.map((name, i) => "<option value=\"" + i + "\"" + (i === tier ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  const et = effTierOf(tier);
  const atkSpan = affixSpan(4 + 4.2 * et, false);
  const cdSpan = affixSpan(5 + 0.84 * et, true);
  let nextText;
  if (!(fight.rate > 0)) nextText = "這場實際暴擊是 0%。暴擊傷害加了也不會讓期望傷害變高，下一份先加攻擊。";
  else if (!(atkAdd > 0) || !(cdAdd > 0)) nextText = "兩邊都填上這一次能加的數字，才能比較下一份。";
  else if (gainC > gainA + 1e-12) nextText = "下一份先加暴擊傷害。這份暴傷讓期望傷害 +" + balPctText(gainC) + "，這份攻擊是 +" + balPctText(gainA) + "。";
  else if (gainA > gainC + 1e-12) nextText = "下一份先加攻擊。這份攻擊讓期望傷害 +" + balPctText(gainA) + "，這份暴傷是 +" + balPctText(gainC) + "。";
  else nextText = "這兩份現在幾乎一樣，期望傷害都是 +" + balPctText(gainA) + "。";
  let targetText;
  if (target == null) targetText = "實際暴擊是 0%，或這份攻擊、這份暴傷還沒填，算不出平衡暴擊傷害。";
  else if (target <= 100.05 && gainC <= gainA) targetText = "以你填的這兩份來看，暴擊傷害即使只有 100%，再加這份暴傷也追不上再加這份攻擊。平衡點在 100% 或更低，現在先加攻擊。";
  else if (target >= 1199) targetText = "以你填的這兩份來看，暴擊傷害加到 1200% 時，這份暴傷仍不比這份攻擊差。在這之前都先加暴擊傷害。";
  else targetText = "面板暴擊傷害到 <b>" + (Math.round(target * 10) / 10) + "%</b> 時，再加你填的這份暴傷，和再加你填的這份攻擊，期望傷害幾乎一樣。現在是 " + panelCd + "%。"
    + (panelCd + 0.05 < target ? " 還低於這個數，先把暴擊傷害往上堆。" : panelCd > target + 0.05 ? " 已經高於這個數，先把攻擊往上堆。" : " 已經在這個數附近，兩邊可以輪流加。");
  const pkBox = fight.rank === "pk"
    ? "<div class=\"lvbox\"><label><input id=\"balPkSoft\" type=\"checkbox\"" + (S.balPkSoft ? " checked" : "") + "> PK 爆傷遞減</label>"
      + "<label>門檻 <select id=\"balPkFrom\">" + [250, 300, 350, 400].map((v) => "<option value=\"" + v + "\"" + (Number(S.balPkFrom) === v ? " selected" : "") + ">" + v + "%</option>").join("") + "</select></label>"
      + "<label>超過的部分 <select id=\"balPkMul\">" + [[0.5, "×0.5"], [0.25, "×0.25"], [0.1, "×0.1"]].map(([v, name]) => "<option value=\"" + v + "\"" + (Number(S.balPkMul) === v ? " selected" : "") + ">" + name + "</option>").join("") + "</select></label></div>"
      + "<p class=\"muted\">這條開關預設是關的。關著時，PK 的暴擊傷害照面板全額計算。打開以後，超過門檻的部分才乘上你選的倍率。</p>"
    : "";
  const splitHtml = split
    ? "<div class=\"kv\"><div><b>攻擊</b><br>" + split.toAtk + " 份</div><div><b>暴擊傷害</b><br>" + split.toCd + " 份</div>"
      + "<div><b>分完後攻擊</b><br>" + Math.round(split.atk) + "</div><div><b>分完後暴傷</b><br>" + (Math.round(split.cd * 10) / 10) + "%</div>"
      + "<div><b>期望傷害</b><br>+" + balPctText(split.gain) + "</div></div>"
      + "<p>同樣 " + n + " 份，全加攻擊是 +" + balPctText(split.allAtk) + "，全加暴擊傷害是 +" + balPctText(split.allCd) + "。照上面的份數輪流加，是 +" + balPctText(split.gain) + "。</p>"
    : "<p class=\"muted\">份數填 1 以上，而且兩邊的單份數字都大於 0，才會排出怎麼分。</p>";
  return "<article class=\"panel\"><h2>攻擊和暴擊傷害的平衡</h2>"
    + "<p>期望傷害＝攻擊 ×（1 ＋ 實際暴擊率 ×（暴擊傷害 − 100%））。攻擊加一截，期望傷害就按同樣比例加。暴擊傷害只加在打出暴擊的那些下，而且暴擊傷害已經越高，再加同樣一截的比例越小。所以兩邊要輪流堆，堆到下一份的增幅一樣為止。</p>"
    + "<p class=\"muted\">公式對過客戶端 1654ebc8864f。面板攻擊＝（武器和能力的攻擊 ＋ 固定攻擊）×（1 ＋ 攻擊加成%）×（1 ＋ 高強化的最後攻擊%）。暴擊傷害＝150% ＋ 裝備和技能的暴擊傷害 ＋ 力量 × 0.1%。打怪先扣抗暴，再套上限；超過的換成暴擊傷害。技能自帶的暴擊加在上限之後，最多算到 100%，再超過的也換成暴擊傷害。這裡比的是期望傷害，防禦是按比例減傷，不改變兩邊誰比較賺。持續傷害不擲暴擊，這頁不算。</p>"
    + "<h3 class=\"sec\">你現在的面板</h3>"
    + "<div class=\"lvbox\"><label>攻擊 <input id=\"balAtk\" type=\"number\" min=\"1\" max=\"10000000\" value=\"" + atk + "\"></label>"
    + "<label>已有攻擊加成% <input id=\"balAtkPct\" type=\"number\" min=\"0\" max=\"2000\" step=\"0.1\" value=\"" + atkPct + "\"></label>"
    + "<label>原始暴擊% <input id=\"balCrit\" type=\"number\" min=\"0\" max=\"400\" step=\"0.1\" value=\"" + fight.raw + "\"></label>"
    + "<label>技能暴擊% <input id=\"balSkill\" type=\"number\" min=\"0\" max=\"100\" step=\"0.1\" value=\"" + fight.skill + "\"></label>"
    + "<label>暴擊傷害% <input id=\"balCd\" type=\"number\" min=\"100\" max=\"800\" step=\"0.1\" value=\"" + panelCd + "\"></label></div>"
    + "<div class=\"lvbox\"><select id=\"balRank\" aria-label=\"打誰\">" + rankOpts + "</select>"
    + "<select id=\"balCritJob\" aria-label=\"職業\"><option value=\"normal\"" + (S.balCritJob ? "" : " selected") + ">一般職業</option><option value=\"crit\"" + (S.balCritJob ? " selected" : "") + ">暴擊型六職</option></select></div>"
    + pkBox
    + "<div class=\"kv\"><div><b>實際暴擊</b><br>" + (Math.round(fight.rate * 10) / 10) + "%</div>"
    + "<div><b>溢出換成暴傷</b><br>+" + (Math.round(fight.over * 10) / 10) + "%</div>"
    + "<div><b>這場暴擊傷害</b><br>" + (Math.round(effCd * 10) / 10) + "%</div>"
    + "<div><b>暴擊期望倍率</b><br>" + (Math.round(mul * 1000) / 1000) + "</div>"
    + "<div><b>期望傷害指數</b><br>" + Math.round(atk * mul) + "</div></div>"
    + "<p class=\"muted\">攻擊填角色頁上、你這次在打的物攻或魔攻。已有攻擊加成只在「這份攻擊」選百分比時使用，填面板已經乘過的那一段。原始暴擊填還沒扣抗暴的數字，角色頁的暴擊率最高只寫到 80%，超過的要自己加回去。暴擊傷害填角色頁的暴傷，溢出由這頁另外加。暴擊型六職是無雙劍聖、暗影刺客、幻影忍皇、德魯伊、戰舞者、金剛武僧，只有打首領和世界首領才用 90% 和 1 比 1.5。</p>"
    + "<h3 class=\"sec\">這一次在比的兩份</h3>"
    + "<div class=\"lvbox\"><label>詞條階級 <select id=\"balTier\">" + tierOpts + "</select></label>"
    + "<span class=\"muted\">這階物攻、魔攻 " + atkSpan + "，暴擊傷害 " + cdSpan + "。改階級會把下面兩份填成這階上限。</span></div>"
    + "<div class=\"lvbox\"><select id=\"balAtkKind\" aria-label=\"攻擊怎麼加\"><option value=\"flat\"" + (kind === "flat" ? " selected" : "") + ">固定攻擊</option><option value=\"pct\"" + (kind === "pct" ? " selected" : "") + ">攻擊加成%</option></select>"
    + "<label>這份攻擊 <input id=\"balAtkAdd\" type=\"number\" min=\"0\" max=\"1000000\" step=\"0.1\" value=\"" + atkAdd + "\"></label>"
    + "<label>這份暴擊傷害% <input id=\"balCdAdd\" type=\"number\" min=\"0\" max=\"200\" step=\"0.1\" value=\"" + cdAdd + "\"></label>"
    + "<label>還有幾份 <input id=\"balN\" type=\"number\" min=\"0\" max=\"30\" value=\"" + n + "\"></label></div>"
    + "<p class=\"bal-num\">" + (target == null || target <= 100.05 || target >= 1199 ? "—" : (Math.round(target * 10) / 10) + "%") + "</p>"
    + "<p>" + targetText + "</p>"
    + "<p>" + nextText + "</p>"
    + "<div class=\"kv\"><div><b>這份攻擊</b><br>+" + balPctText(gainA) + "</div>"
    + "<div><b>這份暴傷</b><br>+" + balPctText(gainC) + "</div>"
    + "<div><b>暴傷 +1%</b><br>等於攻擊 +" + (Math.round(atkEq * 10) / 10) + "</div>"
    + "<div><b>暴傷 +1%</b><br>等於攻擊加成 +" + (Math.round(pctEq * 100) / 100) + "%</div></div>"
    + "<p class=\"muted\">「暴傷 +1% 等於多少攻擊」是用你現在的面板換算的。下一件裝備若給的攻擊比這個數多，就先拿攻擊；比這個數少，就先拿暴擊傷害。攻擊已經很高時，同樣 +1% 暴傷會等於更多攻擊，因為那 1% 是乘在比較大的攻擊上。</p>"
    + "<h3 class=\"sec\">這幾份怎麼分</h3>"
    + splitHtml
    + "<p class=\"muted\">每一份都在攻擊和暴擊傷害裡選當下增幅比較大的那邊，加完再比下一份。固定攻擊每份加同樣的數字。攻擊加成每份加同樣的百分比，已經有的加成越高，再加 1% 的實際增幅越小。</p></article>";
}
function viewRift() {
  return "<article class=\"panel\"><h2>萬象裂隙</h2>"
    + "<p class=\"muted\">客戶端 791f40287ad6。80 級才能進。後台沒打開就進不去。紅名可以進。</p>"
    + "<h3 class=\"sec\">特點</h3>"
    + "<p>怪物從其他練功圖抽來，全部主動。等級固定：小怪 80 到 94，菁英比營地高 2 級、是 82 到 96，首領 96。外觀、素材、裝備照牠原本那張圖。底子的公式照地圖 13，血量、攻擊、經驗再乘下面那一層。防禦和金幣不再乘。</p>"
    + "<p>來源一開始是地圖 1 到 13。每週一看最近 7 天有上線、而且 80 級以上的人的平均等級，進場等級比平均低的圖會加進來。只會多，不會關回去。</p>"
    + "<p>每一條線分成安全分流和 PK 分流。安全分流沒有等級上限，不會像熔心火山那樣到了下一張圖就被趕去 PK。一條線到 40 人，才自動開下一條。小怪每天 0 點換一批，每條線不一樣。</p>"
    + "<p>菁英、首領從來源地圖裡抽。首領每條線一隻，也掉原本那張圖的首領專屬。</p>"
    + "<h3 class=\"sec\">經驗</h3>"
    + "<p>小怪和菁英在地圖 13 的底子上再乘：血量 ×49.5、攻擊 ×12、經驗 ×2.8。首領是血量 ×65.1、攻擊 ×8、經驗 ×3.36。防禦都是 ×1。安全分流和 PK 分流的經驗再 ×1.5，小怪和菁英合計 ×4.2，首領合計 ×5.04。金幣不乘。離線照地圖 12，沒有這 1.5，也不吃這層血量和經驗。</p>"
    + "<p>同一等級、同一種怪，跟地圖 13 比：</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>怪</th><th>地圖 13 血量</th><th>萬象血量</th><th>防禦</th><th>地圖 13 經驗</th><th>萬象經驗</th></tr></thead><tbody>"
    + "<tr><td>85 級軟泥</td><td>10,768</td><td>533,016</td><td>68</td><td>589</td><td>2,474</td></tr>"
    + "<tr><td>90 級魔像</td><td>18,880</td><td>934,560</td><td>165</td><td>656</td><td>2,756</td></tr>"
    + "<tr><td>96 級菁英</td><td>109,056</td><td>5,398,272</td><td>×1</td><td>10,655</td><td>44,751</td></tr>"
    + "<tr><td>96 級首領</td><td>497,568</td><td>32,391,677</td><td>×1</td><td>53,274</td><td>268,502</td></tr>"
    + "</tbody></table></div>"
    + "<p>要打很多下才死的時候，練等跟經驗除以血量成正比。小怪和菁英，地圖 13 大約是萬象的 11.8 倍。首領大約是 12.9 倍。</p>"
    + "<p>地圖 13 已經一下打死、萬象還要連打的時候，差距收成萬象的下數除以 4.2。攻擊 4,000 到 5,000 在血量還是 33 倍時要打 8 到 9 下；血量再乘 1.5 之後大約 12 到 14 下。那種輸出在地圖 13 是一下，練等大約快 3 倍。萬象要在 4 下以內打死，經驗才追得上一下打死地圖 13。</p>"
    + "<p>金幣每隻差不多，85 級軟泥兩邊都是 188。打得慢，每小時金幣就少。喝水和倒地沒算在上面。</p>"
    + "<p>人還在地圖 13 的 85 到 95 級，沒有高打低的經驗懲罰，上面的倍數直接用。超過 95 級之後地圖 13 會砍經驗，萬象不砍。就算砍到剩下 0.2 倍，地圖 13 每點血的經驗仍約是萬象的 2.4 倍。</p>"
    + "<h3 class=\"sec\">掉落</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>誰掉</th><th>掉什麼</th></tr></thead><tbody>"
    + "<tr><td>小怪</td><td>來源圖的素材和合成材料、萬象等級的藥水、卷軸這類通用掉落、魂石。不掉裝備。每天 0 點換一批。</td></tr>"
    + "<tr><td>菁英、首領</td><td>原本那張圖的裝備和首領專屬。藥水照萬象等級。素材照來源圖。</td></tr>"
    + "<tr><td>每一隻</td><td>賦魔石碎片。PK 分流：小怪 1/3000、菁英 1/500、首領 1/250。安全分流再減半。</td></tr>"
    + "<tr><td>PK 分流</td><td>能力秘藥。小怪 1/60000，菁英和首領 1/2000。安全分流不掉。</td></tr>"
    + "</tbody></table></div>"
    + "<p>通用掉落的等級差照萬象自己的 80 到 96，不照來源圖。安全分流的首領專武掉率是 PK 分流的一半。其他素材和裝備兩邊一樣。</p>"
    + "<h3 class=\"sec\">元素靈</h3>"
    + "<p>全服當天在裂隙打倒 50 隻一般首領就出現。沒到就在 21:00 到 22:00 之間保底出一隻。一天最多一隻。沒人打倒留到當天 24:00。剩 5 隻開始公告。80 級可以點前往。</p>"
    + "<p>週一火、週二水、週三風、週四地、週五聖、週六闇、週日無屬性。安全分流和 PK 分流每一條線各一隻，全服共用一條血。基礎血量 1 億。有打到、或坦補有記到的人才算參加並加血，人多大約 15 分鐘。掛在裂隙裡但沒打牠的人不加血。</p>"
    + "<p>普攻是最大生命 5% 再加固定傷害。紅圈是 15% 再加固定傷害。百分比那段不看防禦，固定那段看防禦。血量 30% 以下傷害 ×1.3。戰鬥中紅水冷卻 2 秒。等級 96。</p>"
    + "<p>獎勵一場抽 1 到 3 顆賦魔石，三種顆數各三分之一。第 1、3 顆從前 10 名抽，第 2 顆從其他參加者抽。一人最多 1 顆。貢獻要到 0.5% 才算參加。達標再抽一次參加獎：碎片 60%、經驗藥水 20%、尋寶卷 20%。每一條線另外照傷害給地圖 13 首領的一般掉落，素材是晶核巨像那一份。</p>"
    + "<p class=\"muted\">賦魔石拿到洗鍊師的武器賦魔用。20 片碎片加 1,000 萬金幣合成一顆隨機屬性。做法在更新頁 12 月 17 日。</p></article>";
}
function viewAwaken() {
  const rows = AW_ROWS.map((r) => "<tr><td>" + r.n + "</td><td>" + esc(r.name) + "</td><td>" + r.rate + "%</td><td>" + r.stones + "</td><td>" + goldText(r.gold) + "</td><td>" + esc(r.mats) + "</td></tr>").join("");
  return "<article class=\"panel\"><h2>神話覺醒</h2>"
    + "<p class=\"muted\">客戶端 0ac3744a3797。規則在 data/forge.js、game/forge.js、data/aw-stone.js。材料名稱照 maps.js。</p>"
    + "<h3 class=\"sec\">條件</h3>"
    + "<p>主裝備要神話，強化 +11 以上，還沒覺醒過。一件只能覺醒一次。首領專屬也可以覺醒。七曜裝備也可以覺醒。主裝備可以穿在身上。</p>"
    + "<p>另外要放 2 件祭品，祭品要先脫下來放在背包。祭品要神話，不能是七曜、不能是製作的裝備、不能已經覺醒、不能鎖定。一般裝備的祭品要同部位；武器還要同種類。祭品的地圖要同一張或更高。首領專屬的祭品要同一把專屬。一般裝備不能拿首領專屬當祭品。</p>"
    + "<p>首領專屬掉出來是傳說。要先用品質提升石升到神話，才能覺醒。傳說升神話成功率 2%，同一個角色累計失敗 99 次後，下一次必定成功。</p>"
    + "<h3 class=\"sec\">成功之後</h3>"
    + "<p>基礎數值乘 1.35。物攻、魔攻、物防、魔防、生命、魔力、迴避這些基底會乘上去。固定詞條、隨機詞條、魂石不乘這一段。成功時再多 1 條隨機詞條，魂石孔多 1 個。神話本來 3 孔，覺醒後 4 孔。原本的詞條、魂石、強化都留著。</p>"
    + "<p>名字前面加「覺醒・」。若已經七曜或轉性，順序是覺醒、轉性、七曜名或原名。例如覺醒・七曜熔心長劍。</p>"
    + "<p>覺醒和七曜的倍率相乘。神話基底先乘品質 1.5，七曜再乘 2.5，覺醒再乘 1.35。先覺醒或先七曜，結果一樣。</p>"
    + "<h3 class=\"sec\">失敗</h3>"
    + "<p>失敗時祭品、材料和金幣都扣掉。主裝備留下，強化不掉，也不會碎。覺醒石失敗也扣。</p>"
    + "<h3 class=\"sec\">成功率</h3>"
    + "<p>地圖 1 是 100%，之後每高一張地圖少 5%，地圖 20 是 5%。沒有失敗保底。神話覺醒石每顆讓成功率加 1%，最多補到 100%。一次最多送 100 顆。補到 100% 只扣需要的顆數。</p>"
    + "<p>分解一件神話有 25% 得到 1 顆神話覺醒石，每一張圖都一樣，首領專屬和已解鎖的七曜也算。付費、穿過而綁定、專屬綁定的神話，分解出的石頭綁定。覺醒時同一種先扣綁定的。用到綁定的覺醒石，主裝備跟著綁。祭品裡有綁定的，主裝備也跟著綁。覺醒石可以上交易所，鑽石等值 375。</p>"
    + "<h3 class=\"sec\">每次嘗試的花費</h3>"
    + "<p>金幣是地圖編號 × 500,000。精華結晶是地圖編號 × 2。秘銀礦是地圖編號 × 20。地圖 11 起另外要災主結晶，數量是（地圖編號減 10）× 10。魔物素材照這張圖的每一種小怪、菁英、首領分開算。同一種小怪要的數量相同，菁英另算，首領再另算。註解寫這些素材大約是單人自動打 72 小時的量。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>地圖</th><th>名稱</th><th>成功率</th><th>補到 100% 要幾顆覺醒石</th><th>金幣</th><th>材料</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
    + "<p class=\"muted\">補到 100% 的顆數是 100 減成功率。地圖 1 本來就是 100%，不必放覺醒石。</p></article>";
}
function viewQiyao() {
  const bosses = [
    ["星期日", "日曜", "煌日獅皇・阿瑪蘭", "日曜核", "頭部"],
    ["星期一", "月曜", "蝕月夜蛾・諾緹拉", "月曜核", "披風"],
    ["星期二", "火曜", "噴岳炎龜・巴爾戈", "火曜核", "身體"],
    ["星期三", "水曜", "潮淵巨章・穆瑟拉", "水曜核", "手部"],
    ["星期四", "木曜", "嵐角雷鹿・席維爾", "木曜核", "腳部"],
    ["星期五", "金曜", "鳴鐘機蠍・卡利昂", "金曜核", "戒指"],
    ["星期六", "土曜", "晶鱗蛇王・蓋歐朗", "土曜核", "項鍊"]
  ].map((r) => "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + esc(r[2]) + "</td><td>" + r[3] + "</td><td>" + r[4] + "</td></tr>").join("");
  const maps = ["熔心火山", "遺忘神殿", "亡者墓園", "星晶礦脈", "浮空群島", "菌光秘林", "沉沒古城", "齒輪要塞", "深淵裂谷", "虛空迴廊", "天穹聖殿"];
  const fixed = maps.map((name, i) => {
    const tier = 9 + i;
    const n = tier + 1;
    return "<tr><td>" + (tier + 1) + "</td><td>" + name + "</td><td>" + (1 + 7 * tier) + "</td><td>" + (36 * n) + "</td><td>" + (640 * n).toLocaleString("en-US") + "</td><td>" + (22 * n) + "</td></tr>";
  }).join("");
  return "<article class=\"panel\"><h2>七曜</h2>"
    + "<p class=\"muted\">客戶端 0ac3744a3797。規則在 data/qiyao.js、game/qiyao.js。世界首領時間在 data/guild.js。</p>"
    + "<h3 class=\"sec\">條件</h3>"
    + "<p>要神話，地圖 10 熔心火山以上，強化 +13 以上。副手不能七曜化。首領專屬不能七曜化。已經是七曜的不能再做一次。覺醒過的神話可以七曜化。</p>"
    + "<p>可以七曜化的部位：武器、頭部、身體、手部、腳部、披風、戒指、項鍊。</p>"
    + "<h3 class=\"sec\">做成之後</h3>"
    + "<p>基礎數值乘 2.5。神話品質倍率是 1.5，七曜後這一段變成 1.5 × 2.5。固定詞條、隨機詞條、魂石不乘這一段。原本的詞條、魂石、強化都留著。</p>"
    + "<p>另外多一條七曜詞條。武器：大招冷卻減 15%。頭部：暴擊傷害 +15%。披風：暴擊率 +4%。身體：最大生命 +8%。手部：吸血 +2%。腳部：攻擊速度 +6%。戒指：物攻 +5%、魔攻 +5%。項鍊：物防 +10%。大招冷卻和冷卻縮短詞條加起來最多減 50%。其他招只吃冷卻縮短。</p>"
    + "<p>戒指和身體另外加固定能力，照裝備階級算。階級從 0 起算，地圖 10 是階級 9。戒指加物攻和魔攻各 36 ×（階級＋1）。身體加生命 640 ×（階級＋1）、物防 22 ×（階級＋1）。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>地圖</th><th>名稱</th><th>需求等級</th><th>戒指物攻、魔攻各加</th><th>身體生命加</th><th>身體物防加</th></tr></thead><tbody>" + fixed + "</tbody></table></div>"
    + "<p>武器改名為「七曜」加原名，例如七曜熔心長劍。其他部位改成曜名加階名加新名詞：頭部冠、披風仍叫披風、身體依重裝鎧、皮裝甲、棉裝袍，手部護手，腳部戰靴，戒指指環，項鍊墜飾。例如日曜熔心冠。若已經覺醒或轉性，覺醒和轉性的字加在前面。</p>"
    + "<p>做完永久綁定，並自動鎖定。鎖定後不會被賣掉或分解，要分解得自己先解鎖。七曜材料不綁定，可以在交易所買賣。</p>"
    + "<h3 class=\"sec\">費用</h3>"
    + "<p>武器：七種曜核各 5 顆，災主結晶 550，金幣 1,000,000,000。其他部位：對應的那一種曜核 2 顆，災主結晶 180，金幣 300,000,000。10 個同一種曜核碎片合成 1 顆曜核，另收 10,000,000 金幣。</p>"
    + "<p>七曜化用的災主結晶，至少三分之二要自己打世界首領或週排名拿到。武器 367 顆，其他部位 120 顆。自己打到的數量是背包裡的結晶減去交易所買來的。其餘可以用買來的。後台若暫停這項檢查，就只看材料夠不夠。</p>"
    + "<h3 class=\"sec\">轉移</h3>"
    + "<p>七曜可以轉到另一件同部位的裝備。目標也要符合七曜條件：神話、地圖 10 以上、強化 +13 以上，而且還不是七曜。費用是一半結晶和一半金幣，不用曜核。武器結晶 275、金幣 500,000,000。其他部位結晶 90、金幣 150,000,000。舊的那件變回一般神話，強化、詞條、綁定都留著。新的那件做成七曜，永久綁定並自動鎖定。</p>"
    + "<h3 class=\"sec\">世界首領</h3>"
    + "<p>每天三場，台灣時間 09:30、12:30、20:30。每個帳號每天最多領 2 場獎勵，時間到沒打倒的半份也算一場。領滿就不能再進場。一場時限 30 分鐘。倒地後 10 秒可以復活。</p>"
    + "<p>打贏才給七曜材料，時間到沒打死就沒有。參加：災主結晶 1、當天碎片 1。傷害前 20% 再加結晶 2、碎片 1。前 10 名再加碎片 1。最後一擊再加結晶 3、碎片 3。前段獎勵要全服參加滿 5 人才有。其他前段獎勵仍看傷害前 30%。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>星期</th><th>曜</th><th>首領</th><th>碎片合成</th><th>這種核用在</th></tr></thead><tbody>" + bosses + "</tbody></table></div>"
    + "<p>武器七曜要七種曜核都有。其他部位只吃對應那一天的曜核。</p>"
    + "<h3 class=\"sec\">週排名的結晶</h3>"
    + "<p>每週一 00:00 結算上週傷害。第 1 名綁定結晶 30、綁鑽 300、稱號七曜之冠 7 天。第 2 到 3 名結晶 20、綁鑽 200。第 4 到 10 名結晶 10、綁鑽 100。前 30% 結晶 5、幸運寶箱 1。前 60% 結晶 3。其他有傷害的結晶 1。貢獻週榜前 10 名拿和傷害週榜前 10 名一樣的綁鑽和結晶，沒有稱號。這些結晶算自己打到的。</p>"
    + "<h3 class=\"sec\">七曜異變日</h3>"
    + "<p>每週活動若開七曜異變日，當天世界首領多一條規則：提早狂暴，或放招比較頻繁。打贏時多一份參加獎。</p></article>";
}
const AW_ROWS = [{"n":1,"name":"晨露草原","rate":100,"gold":500000,"stones":0,"mats":"露珠軟泥的凝膠 ×21,000、草原絨狐的獸牙 ×21,000、跳跳菇的菌傘 ×21,000、甜蜜花妖的花瓣 ×21,000、橡果松鼠的橡果 ×21,000、晨星軟泥的凝膠 ×4,800、牧野狼首的獸牙 ×4,800、綠丘泥王的凝膠 ×24,600、精華結晶 ×2、秘銀礦 ×20"},{"n":2,"name":"低語森林","rate":95,"gold":1000000,"stones":5,"mats":"林地甲蟲的甲殼 ×17,000、毒傘菇的菌傘 ×17,000、灰鬃狼的獸牙 ×17,000、樹梢鴞的羽毛 ×17,000、哥布林斥候的破布 ×17,000、哥布林弓手的破布 ×17,000、苔蘚魔像的核心石 ×9,700、森林蛛后的蛛絲 ×9,700、古樹守衛的核心石 ×23,850、精華結晶 ×4、秘銀礦 ×40"},{"n":3,"name":"珊瑚海岸","rate":90,"gold":1500000,"stones":10,"mats":"礁岩蟹的蟹螯 ×16,000、海鷗盜的羽毛 ×16,000、泡泡水母的凝膠 ×16,000、沙灘海蛇的鱗片 ×16,000、噴墨小章魚的墨囊 ×16,000、鐵甲寄居蟹的蟹螯 ×7,900、浪花精靈的元素結晶 ×7,900、潮汐巨螯的蟹螯 ×19,500、精華結晶 ×6、秘銀礦 ×60"},{"n":4,"name":"赤砂荒漠","rate":85,"gold":2000000,"stones":15,"mats":"沙丘聖甲蟲的甲殼 ×12,500、赤沙蛇的鱗片 ×12,500、荒漠禿鷲的羽毛 ×12,500、沙塵軟泥的凝膠 ×12,500、仙人掌怪的花瓣 ×12,500、毒針沙蠍的毒針 ×12,500、黃金聖甲蟲的甲殼 ×5,400、沙暴元素的元素結晶 ×5,400、沙海吞噬者的鱗片 ×17,550、精華結晶 ×8、秘銀礦 ×80"},{"n":5,"name":"腐沼濕地","rate":80,"gold":2500000,"stones":20,"mats":"沼澤泥怪的凝膠 ×19,500、腐臭蘑菇的菌傘 ×19,500、沼澤水蛇的鱗片 ×19,500、吸血蚊蝠的蝠翼 ×19,500、毒涎蟾蜍的蟾皮 ×19,500、瘴氣花后的花瓣 ×2,800、沼地巫魔的破布 ×2,800、腐泥之母的凝膠 ×17,050、精華結晶 ×10、秘銀礦 ×100"},{"n":6,"name":"迴音礦坑","rate":75,"gold":3000000,"stones":25,"mats":"礦坑蝙蝠的蝠翼 ×12,500、岩甲蟲的甲殼 ×12,500、礦工哥布林的破布 ×12,500、晶石軟泥的凝膠 ×12,500、洞穴蜘蛛的蛛絲 ×12,500、拋岩鼴鼠的鼴爪 ×12,500、礦脈魔像的核心石 ×6,600、哥布林工頭的破布 ×6,600、地心掘進者的核心石 ×16,200、精華結晶 ×12、秘銀礦 ×120"},{"n":7,"name":"蒼鷹山脈","rate":70,"gold":3500000,"stones":30,"mats":"疾風鷹的羽毛 ×12,500、山岳狼的獸牙 ×12,500、落石魔像的核心石 ×12,500、山妖的破布 ×12,500、山風之靈的元素結晶 ×12,500、刺尾豪豬的尖刺 ×12,500、雷翼巨鷹的羽毛 ×4,400、霜牙狼王的獸牙 ×4,400、天空主宰的羽毛 ×15,850、精華結晶 ×14、秘銀礦 ×140"},{"n":8,"name":"霜語雪原","rate":65,"gold":4000000,"stones":35,"mats":"雪球軟泥的凝膠 ×17,500、雪原狼的獸牙 ×17,500、冰晶花的花瓣 ×17,500、雪鴞的羽毛 ×17,500、雪原小妖的破布 ×17,500、擲雪小雪怪的雪絨 ×17,500、冰霜魔像的核心石 ×7,700、雪幕狼首的獸牙 ×7,700、永冬狼帝的獸牙 ×6,750、精華結晶 ×16、秘銀礦 ×160"},{"n":9,"name":"永凍冰窟","rate":60,"gold":4500000,"stones":40,"mats":"冰晶蝙蝠的蝠翼 ×20,500、冰霜元素的元素結晶 ×20,500、冰甲蟲的甲殼 ×20,500、冰窟蜘蛛的蛛絲 ×20,500、冰錐企鵝的羽毛 ×20,500、冰晶之眼的眼晶 ×6,300、霜骨戰士的骨片 ×6,300、冰窟女王的蛛絲 ×4,700、精華結晶 ×18、秘銀礦 ×180"},{"n":10,"name":"熔心火山","rate":55,"gold":5000000,"stones":45,"mats":"熔岩軟泥的凝膠 ×16,500、火焰元素的元素結晶 ×16,500、地獄犬的獸牙 ×16,500、火山蜥蛇的鱗片 ×16,500、灰燼蝙蝠的蝠翼 ×16,500、熔岩蝸牛的熔殼 ×16,500、熔岩魔像的核心石 ×6,500、炎角惡魔的破布 ×6,500、熔心巨像的核心石 ×4,500、精華結晶 ×20、秘銀礦 ×200"},{"n":11,"name":"遺忘神殿","rate":50,"gold":5500000,"stones":50,"mats":"神殿骷髏的骨片 ×20,000、守門石像的核心石 ×20,000、古代亡靈的靈魂碎片 ×20,000、神殿聖甲蟲的甲殼 ×20,000、神殿骷髏弓手的骨片 ×20,000、失落的騎士的鎧片 ×5,000、神殿之眼的眼晶 ×5,000、遺忘之王的鎧片 ×3,700、精華結晶 ×22、秘銀礦 ×220、災主結晶 ×10"},{"n":12,"name":"亡者墓園","rate":45,"gold":6000000,"stones":55,"mats":"墓園骷髏兵的骨片 ×22,500、怨靈的靈魂碎片 ×22,500、屍蝠的蝠翼 ×22,500、墓地蜘蛛的蛛絲 ×22,500、食屍菇的菌傘 ×22,500、怨火燈籠的靈魂碎片 ×22,500、墓園黑騎士的鎧片 ×5,400、哀嚎女妖的靈魂碎片 ×5,400、冥府守墓人的骨片 ×4,100、精華結晶 ×24、秘銀礦 ×240、災主結晶 ×20"},{"n":13,"name":"星晶礦脈","rate":40,"gold":6500000,"stones":60,"mats":"晶簇軟泥的凝膠 ×26,500、星晶甲蟲的甲殼 ×26,500、水晶魔像的核心石 ×26,500、晶光蝙蝠的蝠翼 ×26,500、晶砲寄居蟹的蟹螯 ×26,500、星晶之眼的眼晶 ×6,000、晶刺蜘蛛的蛛絲 ×6,000、晶核巨像的核心石 ×2,900、精華結晶 ×26、秘銀礦 ×260、災主結晶 ×30"},{"n":14,"name":"浮空群島","rate":35,"gold":7000000,"stones":65,"mats":"雲朵軟泥的凝膠 ×15,000、天空鷹的羽毛 ×15,000、風之精靈的元素結晶 ×15,000、浮空花的花瓣 ×15,000、空島哥布林的破布 ×15,000、雷針蜂的蜂針 ×15,000、雷雲元素的元素結晶 ×3,000、雲翼鷹王的羽毛 ×3,000、蒼穹之翼的羽毛 ×1,700、精華結晶 ×28、秘銀礦 ×280、災主結晶 ×40"},{"n":15,"name":"菌光秘林","rate":30,"gold":7500000,"stones":70,"mats":"螢光蘑菇的菌傘 ×13,500、孢子軟泥的凝膠 ×13,500、菌絲甲蟲的甲殼 ×13,500、迷幻花的花瓣 ×13,500、菌林蜘蛛的蛛絲 ×13,500、吹箭毒蛙的蛙皮 ×13,500、巨蕈守護者的菌傘 ×1,400、孢子之眼的眼晶 ×1,400、菌后的花瓣 ×1,200、精華結晶 ×30、秘銀礦 ×300、災主結晶 ×50"},{"n":16,"name":"沉沒古城","rate":25,"gold":8000000,"stones":75,"mats":"古城海蛇的鱗片 ×12,000、深海螃蟹的蟹螯 ×12,000、溺亡骷髏的骨片 ×12,000、深海水母的凝膠 ×12,000、投叉魚人的鱗片 ×12,000、深淵海靈的靈魂碎片 ×1,300、古城守衛的鎧片 ×1,300、深潮之主的鱗片 ×900、精華結晶 ×32、秘銀礦 ×320、災主結晶 ×60"},{"n":17,"name":"齒輪要塞","rate":20,"gold":8500000,"stones":80,"mats":"發條魔像的核心石 ×12,000、機械蜘蛛的蛛絲 ×12,000、齒輪甲蟲的甲殼 ×12,000、蒸汽小鬼的破布 ×12,000、監視之眼的眼晶 ×12,000、發條臼砲的齒輪 ×12,000、鋼鐵守衛的鎧片 ×700、動力核心的元素結晶 ×700、機械領主的核心石 ×650、精華結晶 ×34、秘銀礦 ×340、災主結晶 ×70"},{"n":18,"name":"深淵裂谷","rate":15,"gold":9000000,"stones":85,"mats":"深淵蝙蝠的蝠翼 ×12,500、裂谷魔眼的眼晶 ×12,500、深淵軟泥的凝膠 ×12,500、暗影狼的獸牙 ×12,500、酸涎深淵蟲的酸囊 ×12,500、深淵惡魔的破布 ×2,500、裂谷蛛魔的蛛絲 ×2,500、深淵領主的鎧片 ×650、精華結晶 ×36、秘銀礦 ×360、災主結晶 ×80"},{"n":19,"name":"虛空迴廊","rate":10,"gold":9500000,"stones":90,"mats":"虛空幽魂的靈魂碎片 ×14,500、虛空之眼的眼晶 ×14,500、星塵元素的元素結晶 ×14,500、虛空骷髏的骨片 ×14,500、虛空蛇的鱗片 ×14,500、星弦虛魔的星弦 ×14,500、虛空騎士的鎧片 ×1,200、混沌元素的元素結晶 ×1,200、虛空主宰的眼晶 ×500、精華結晶 ×38、秘銀礦 ×380、災主結晶 ×90"},{"n":20,"name":"天穹聖殿","rate":5,"gold":10000000,"stones":95,"mats":"聖殿守衛的鎧片 ×13,000、光之精靈的元素結晶 ×13,000、熾光之眼的眼晶 ×13,000、聖光鷹的羽毛 ×13,000、聖殿魔像的核心石 ×13,000、聖輝弩衛的鎧片 ×13,000、熾天守衛的鎧片 ×1,300、曙光元素的元素結晶 ×1,300、燼光之神的鎧片 ×600、精華結晶 ×40、秘銀礦 ×400、災主結晶 ×100"}];
function view() {
  if (S.tab === "skills") return viewSkills();
  if (S.tab === "sim") return viewSim();
  if (S.tab === "gear") return viewGear();
  if (S.tab === "caps") return viewCaps();
  if (S.tab === "stats") return viewStats();
  if (S.tab === "bal") return viewBal();
  if (S.tab === "refine") return viewRefine();
  if (S.tab === "drops") return viewDrops();
  if (S.tab === "rift") return viewRift();
  if (S.tab === "exp") return viewExp();
  if (S.tab === "patch") return viewPatch();
  if (S.tab === "affix") return viewAffix();
  if (S.tab === "flip") return viewFlip();
  if (S.tab === "craft") return viewCraft();
  if (S.tab === "awaken") return viewAwaken();
  if (S.tab === "qiyao") return viewQiyao();
  if (S.tab === "raid") return viewRaid();
  if (S.tab === "surv") return viewSurv();
  if (S.tab === "set") return viewSet();
  return viewJobs();
}
function effTierOf(t) {
  if (t <= 10) return t;
  const raw = (x) => 14 + 11.2 * x + 0.17 * x * x;
  const v = raw(10) * (1.12 ** (t - 10));
  return (-11.2 + Math.sqrt(11.2 * 11.2 - 4 * 0.17 * (14 - v))) / (2 * 0.17);
}
function affixSpan(max, pct) {
  const round = (v) => (pct ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v)));
  return round(max * 0.5) + "～" + round(max) + (pct ? "%" : "");
}
function reforgeBill(tier, deep, locks) {
  return Math.round((1000 + tier * 1000) * (deep ? 3 : 1) * (1 + locks * 0.5));
}
function qualityBill(tier, rarity) {
  return (1000 + tier * 1000) * (rarity + 1) * 2;
}
const AFFIX_ROWS = [
  ["力量、敏捷、體魄、智力、靈巧、幸運", (t) => 2 + 1.12 * t, false],
  ["物攻、魔攻", (t) => 4 + 4.2 * t, false],
  ["生命", (t) => 30 + 42 * t, false],
  ["魔力", (t) => 8 + 8.4 * t, false],
  ["物防、魔防", (t) => 3 + 2.1 * t, false],
  ["命中、迴避", (t) => 3 + 1.4 * t, false],
  ["暴擊率", (t) => 2 + 0.21 * t, true],
  ["暴擊傷害", (t) => 5 + 0.84 * t, true],
  ["攻速", (t) => 3 + 0.35 * t, true],
  ["經驗", (t) => 3 + 0.42 * t, true],
  ["掉寶率", (t) => 5 + 0.56 * t, true]
];
const RARITY_NAME = ["普通", "精良", "稀有", "史詩", "傳說", "神話"];
const QUALITY_P = [1, 0.6, 0.3, 0.1, 0.02];
function viewAffix() {
  const tier = Math.max(0, Math.min(19, S.afTier | 0));
  const et = effTierOf(tier);
  const locks = Math.max(0, Math.min(4, S.afLocks | 0));
  const deep = !!S.afDeep;
  const rarity = Math.max(0, Math.min(4, S.afRarity | 0));
  const rows = AFFIX_ROWS.map(([name, fn, pct]) => "<tr><td>" + esc(name) + "</td><td>" + affixSpan(fn(et), pct) + "</td></tr>").join("");
  const billRows = [0, 1, 2, 3, 4].map((n) => "<tr" + (n === locks ? " class=\"sel\"" : "") + "><td>" + n + "</td><td>" + goldText(reforgeBill(tier, false, n)) + "</td><td>" + goldText(reforgeBill(tier, true, n)) + "</td><td>" + (1 + n) + " 顆</td><td>" + n + " 張</td></tr>").join("");
  let stones = 0;
  let gold = 0;
  const steps = [];
  for (let r = rarity; r < 5; r++) {
    const tries = 1 / QUALITY_P[r];
    const once = qualityBill(tier, r);
    stones += tries;
    gold += once * tries;
    steps.push("<tr><td>" + esc(RARITY_NAME[r]) + " → " + esc(RARITY_NAME[r + 1]) + "</td><td>" + pctText(QUALITY_P[r]) + "%</td><td>" + goldText(once) + "</td><td>" + (Math.round(tries * 10) / 10) + "</td></tr>");
  }
  const tiers = TIER_NAMES.map((name, i) => "<option value=\"" + i + "\"" + (i === tier ? " selected" : "") + ">" + esc(name) + " · Lv." + (1 + 7 * i) + "</option>").join("");
  const rares = RARITY_NAME.slice(0, 5).map((name, i) => "<option value=\"" + i + "\"" + (i === rarity ? " selected" : "") + ">" + esc(name) + "，" + i + " 條</option>").join("");
  const slot = AFFIX_SLOTS.some((s) => s[0] === S.afSlot) ? S.afSlot : "weapon";
  const slotOpts = AFFIX_SLOTS.map(([id, name]) => "<option value=\"" + id + "\"" + (id === slot ? " selected" : "") + ">" + name + "</option>").join("");
  return "<article class=\"panel\"><h2>洗鍊</h2>"
    + "<div class=\"lvbox\"><label>裝備 <select id=\"afTier\" aria-label=\"裝備階級\">" + tiers + "</select></label>"
    + "<label>部位 <select id=\"afSlot\" aria-label=\"部位\">" + slotOpts + "</select></label>"
    + "<label>鎖定 <input id=\"afLocks\" type=\"number\" min=\"0\" max=\"4\" value=\"" + locks + "\"></label>"
    + "<label><input id=\"afDeep\" type=\"checkbox\"" + (deep ? " checked" : "") + "> 高級洗鍊，連種類一起換</label></div>"
    + "<p>這件現在洗一次：<b>" + goldText(reforgeBill(tier, deep, locks)) + "</b> 金幣，洗鍊石 <b>" + (1 + locks) + "</b> 顆" + (deep ? "（高級）" : "") + "，鎖定符 <b>" + locks + "</b> 張。不能把詞條全部鎖住。</p>"
    + "<p class=\"muted\">數值在最大值的一半到滿值之間隨機。百分比取一位小數，其他至少是 1。地圖 12 起用等效階級，所以同一條詞條會比前一張圖高約 12%。額外傷害和五種新詞條只出在指定部位，機率見下面。首領專屬的固定詞條不能洗掉，隨機詞條固定 2 條，再加品質提升多出來的。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>詞條</th><th>這階範圍</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
    + "<h3 class=\"sec\">鎖定幾條</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>鎖定</th><th>普通金幣</th><th>高級金幣</th><th>洗鍊石</th><th>鎖定符</th></tr></thead><tbody>" + billRows + "</tbody></table></div>"
    + "<h3 class=\"sec\">品質提升</h3>"
    + "<div class=\"lvbox\"><label>現在品質 <select id=\"afRarity\" aria-label=\"品質\">" + rares + "</select></label></div>"
    + "<p>從" + esc(RARITY_NAME[rarity]) + "升到神話，期望 <b>" + (Math.round(stones * 10) / 10) + "</b> 顆品質石、<b>" + goldText(Math.round(gold)) + "</b> 金幣。失敗只掉一顆石頭和這次的金幣，詞條不變。成功多一條詞條。普通 0 條、精良 1、稀有 2、史詩 3、傳說 4、神話 5。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>這一次</th><th>成功率</th><th>金幣</th><th>期望次數</th></tr></thead><tbody>" + steps.join("") + "</tbody></table></div>"
    + affixChanceHTML(tier, slot) + "</article>";
}
const AFFIX_SLOTS = [["weapon", "武器"], ["head", "頭"], ["body", "身體"], ["hands", "手"], ["boots", "腳"], ["offhand", "副手"], ["cloak", "披風"], ["ring", "戒指"], ["amulet", "項鍊"]];
const AFFIX_ONE = [
  ["力量", (t) => 2 + 1.12 * t, false, ""],
  ["敏捷", (t) => 2 + 1.12 * t, false, ""],
  ["體魄", (t) => 2 + 1.12 * t, false, ""],
  ["智力", (t) => 2 + 1.12 * t, false, ""],
  ["靈巧", (t) => 2 + 1.12 * t, false, ""],
  ["幸運", (t) => 2 + 1.12 * t, false, ""],
  ["物攻", (t) => 4 + 4.2 * t, false, ""],
  ["魔攻", (t) => 4 + 4.2 * t, false, ""],
  ["生命", (t) => 30 + 42 * t, false, ""],
  ["魔力", (t) => 8 + 8.4 * t, false, ""],
  ["物防", (t) => 3 + 2.1 * t, false, ""],
  ["魔防", (t) => 3 + 2.1 * t, false, ""],
  ["命中", (t) => 3 + 1.4 * t, false, ""],
  ["迴避", (t) => 3 + 1.4 * t, false, ""],
  ["暴擊率", (t) => 2 + 0.21 * t, true, ""],
  ["暴擊傷害", (t) => 5 + 0.84 * t, true, ""],
  ["攻速", (t) => 3 + 0.35 * t, true, ""],
  ["經驗", (t) => 3 + 0.42 * t, true, ""],
  ["掉寶率", (t) => 5 + 0.56 * t, true, ""],
  ["額外傷害", (t) => 1.5 + 0.22 * t, true, "weapon"],
  ["冷卻縮短", (t) => 0.8 + 0.09 * t, true, "hands,amulet"],
  ["移動速度", (t) => 1 + 0.12 * t, true, "boots"],
  ["首領傷害", (t) => 1 + 0.12 * t, true, "weapon,ring"],
  ["治療量", (t) => 1.2 + 0.15 * t, true, "offhand,amulet"],
  ["傷害減免", (t) => 0.5 + 0.06 * t, true, "body,offhand"]
];
function affixOnSlot(where, slot) {
  return !where || where.split(",").includes(slot);
}
function affixChanceHTML(tier, slot) {
  const et = effTierOf(tier);
  const locks = Math.max(0, Math.min(4, S.afLocks | 0));
  const deep = !!S.afDeep;
  const here = AFFIX_ONE.filter((row) => affixOnSlot(row[3], slot));
  const pool = Math.max(1, here.length - locks);
  const p1 = 1 / pool;
  const slotName = (AFFIX_SLOTS.find((s) => s[0] === slot) || AFFIX_SLOTS[0])[1];
  const rows = AFFIX_ONE.map(([name, fn, pct, where]) => {
    const ok = affixOnSlot(where, slot);
    const chance = !deep ? "種類不變" : ok ? pctText(p1) + "%" : "這個部位沒有";
    const place = where ? where.split(",").map((id) => (AFFIX_SLOTS.find((s) => s[0] === id) || ["", id])[1]).join("、") : "每個部位";
    return "<tr><td>" + esc(name) + "</td><td>" + place + "</td><td>" + affixSpan(fn(et), pct) + "</td><td>" + chance + "</td></tr>";
  }).join("");
  return "<h3 class=\"sec\">抽中哪一種</h3>"
    + "<p>" + slotName + "現在洗得出 <b>" + here.length + "</b> 種。19 種舊詞條每個部位都有。額外傷害、首領傷害、冷卻縮短、移動速度、治療量、傷害減免只出在表上的部位。普通洗鍊只重抽數值。高級洗鍊把沒鎖的每一條，從這個部位還能出、而且沒被鎖住、也不是專屬固定詞條的種類裡均勻抽，抽過的這次不會再出現。</p>"
    + "<p>表上的機率是第一條重抽、沒有專屬固定詞條、鎖定 " + locks + " 條時的數字：這個部位是 <b>1／" + pool + " ＝ " + pctText(p1) + "%</b>。專屬固定詞條每占一種，分母再減 1。第二條從剩下的種類再抽。</p>"
    + "<p class=\"muted\">數值在最大值的 50% 到 100% 之間均勻抽，再四捨五入。百分比留一位小數，其他至少是 1。抽之前的期望是最大值的 75%。額外傷害是命中後再補一下，等於那一下傷害的這個百分比，不另擲暴擊、不再扣防禦，持續傷害沒有。冷卻縮短乘在每一招的冷卻上，含引怪招；和大招的七曜冷卻加起來最多 50%。首領傷害只打首領。治療量併進治療。傷害減免在護盾之前，競技場不算。全身上限：冷卻、移速、首領傷害各 15%，治療 20%，減傷 8%。這五種新詞條和額外傷害都不做魂石。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>詞條</th><th>部位</th><th>這階範圍</th><th>高級洗鍊第一條</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
    + "<h3 class=\"sec\">洗鍊會用到的東西</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>道具</th><th>做什麼</th><th>合成</th></tr></thead><tbody>"
    + "<tr><td>洗鍊石</td><td>只重抽數值。鎖幾條就再多幾顆，最少 1 顆。</td><td>精華碎片 ×10</td></tr>"
    + "<tr><td>高級洗鍊石</td><td>種類和數值一起重抽。金幣是普通洗鍊的 3 倍。顆數一樣是 1＋鎖定條數。</td><td>精華結晶 ×2、秘銀礦 ×3</td></tr>"
    + "<tr><td>詞條鎖定符</td><td>鎖住的那一條這次不動。不能把全部詞條鎖住。</td><td>精華結晶 ×1、靈絲 ×3</td></tr>"
    + "<tr><td>品質提升石</td><td>成功多一條詞條。普通 100%、精良 60%、稀有 30%、史詩 10%、傳說 2%。失敗只掉這顆石頭和這次的金幣。</td><td>精華結晶 ×12、星晶礦 ×3、魔獸皮 ×3</td></tr>"
    + "<tr><td>精華結晶</td><td>上面三樣的材料。</td><td>精華碎片 ×30</td></tr>"
    + "</tbody></table></div>"
    + "<p class=\"muted\">洗一次的金幣是 (1,000＋階級×1,000) ×（高級為 3，否則 1）×（1＋鎖定×0.5），再四捨五入。品質那一次的金幣是 (1,000＋階級×1,000) ×（目前品質＋1）×2。材料怎麼合、魂石機率在合成頁。</p>";
}
function viewFlip() {
  const map = Math.max(1, Math.min(20, S.flMap | 0));
  const rarity = Math.max(0, Math.min(5, S.flRarity | 0));
  const gold = map * 100000 * (rarity + 1);
  const crystal = map * 2;
  const maps = TIER_NAMES.map((name, i) => "<option value=\"" + (i + 1) + "\"" + (i + 1 === map ? " selected" : "") + ">地圖 " + (i + 1) + " · " + esc(name) + "</option>").join("");
  const rares = RARITY_NAME.map((name, i) => "<option value=\"" + i + "\"" + (i === rarity ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  return "<article class=\"panel\"><h2>裝備轉性</h2>"
    + "<p class=\"muted\">客戶端 4ecb85859549。洗鍊頁的「裝備轉性」。武器都能轉。武器以外，只有固定詞條只偏物理或只偏魔法的首領專屬才能轉。</p>"
    + "<div class=\"lvbox\"><label>地圖 <select id=\"flMap\">" + maps + "</select></label>"
    + "<label>品質 <select id=\"flRarity\">" + rares + "</select></label></div>"
    + "<p>這一件轉一次：<b>" + goldText(gold) + "</b> 金幣，精華結晶 <b>" + crystal + "</b>。轉回來再付一次一樣的費用。品質序是普通 1、精良 2、稀有 3、史詩 4、傳說 5、神話 6。</p>"
    + "<h3 class=\"sec\">轉什麼</h3>"
    + "<p>基礎物攻和魔攻對調，數值不打折。首領專屬的固定詞條：物攻和魔攻對調，主能力和智力對調。生命、暴擊、攻速、魔力、防禦這些不動。隨機詞條、魂石、強化不另外重洗；隨機詞條裡會和轉過去那一面的固定詞條撞種類的，照同一張表換邊，避免和固定詞條疊成洗不出來的數字。</p>"
    + "<p>武器的主能力看種類：弓、火銃、卡牌是靈巧，其他是力量。轉完名字前面加「轉魔・」或「轉物・」，轉回來就拿掉。自動配點只看武器轉完偏哪一邊。</p>"
    + "<h3 class=\"sec\">現在能轉的防具和飾品</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>裝備</th><th>固定詞條怎麼換</th></tr></thead><tbody>"
    + "<tr><td>潮汐之戒</td><td>魔攻 40 換物攻 40，智力 10 換成力量或靈巧，由玩家選。魔力 150 不動。</td></tr>"
    + "<tr><td>霜嚎之牙</td><td>物攻 90 換魔攻 90。暴擊 6、暴擊傷害 20 不動。</td></tr>"
    + "<tr><td>熔心戰靴</td><td>力量 18 換智力 18。物防 70、攻速 8% 不動。</td></tr>"
    + "<tr><td>遺忘王冠</td><td>魔攻 160 換物攻 160，智力 20 換成力量或靈巧，由玩家選。魔防 60 不動。</td></tr>"
    + "</tbody></table></div>"
    + "<p class=\"muted\">兩邊都有、或兩邊都沒有物攻、魔攻、力量、靈巧、智力的首領專屬不能轉。已經轉成力量的想改靈巧，要先轉回再轉，付兩次。</p>"
    + "<h3 class=\"sec\">設定</h3>"
    + "<p>+9、七曜、覺醒的武器也能轉，數值不打折。武器以外仍只有上面那種只偏一邊的首領專屬。之後新增的首領專屬照同一條判斷，不另開名單。</p>"
    + "<p>潮汐之戒和遺忘王冠不選的話，手上是弓、火銃、卡牌就用靈巧，其他武器和空手用力量。武器、偏物理的轉魔、轉回都不用選。防具和飾品轉了，不改自動配點看的主能力，主能力方向只看武器。轉出來的數字照常算：飾品轉成靈巧，攻速會變；攻速超過實際上限後，自動配點照原本的規則把敏捷改點主能力。</p>"
    + "<p>有覺醒時，名字是「覺醒・轉魔・」或「覺醒・轉物・」再加原名。轉回來只拿掉轉性那一截。交易所公告用轉完的名字。魂石和強化等級不動。隨機詞條撞到的那幾種，數值和第幾條也不動，只換種類；轉回去會換回來，所以轉過去再轉回是原本那件。</p></article>";
}
function viewCraft() {
  const grades = ["碎裂", "普通", "閃耀", "完美", "傳說"];
  const fuseOut = [0, 0, 20000, 100000, 500000, 2000000];
  const flat = (fn, g) => {
    const tier = [2, 6, 10, 14, 19][g - 1];
    return Math.max(1, Math.round(fn(tier) * 0.25));
  };
  const souls = [
    ["烈焰", "物攻", (g) => flat((t) => 4 + 4.2 * t, g)],
    ["星輝", "魔攻", (g) => flat((t) => 4 + 4.2 * t, g)],
    ["磐石", "生命", (g) => flat((t) => 30 + 42 * t, g)],
    ["鐵壁", "物防", (g) => [2, 5, 8, 11, 14][g - 1]],
    ["銳鋒", "暴擊率", (g) => [1, 1.5, 2, 2.5, 3][g - 1], "%"],
    ["疾風", "攻速", (g) => [1, 1.5, 2, 2.5, 3][g - 1], "%"],
    ["蠻力", "力量", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["迅影", "敏捷", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["堅韌", "體魄", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["睿智", "智力", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["靈犀", "靈巧", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["福運", "幸運", (g) => flat((t) => 2 + 1.12 * t, g)],
    ["靈泉", "魔力", (g) => flat((t) => 8 + 8.4 * t, g)],
    ["結界", "魔防", (g) => flat((t) => 3 + 2.1 * t, g)],
    ["鷹眼", "命中", (g) => flat((t) => 3 + 1.4 * t, g)],
    ["幻步", "迴避", (g) => flat((t) => 3 + 1.4 * t, g)],
    ["裂魂", "暴擊傷害", (g) => [1.7, 2.5, 3.4, 4.2, 5.2][g - 1], "%"],
    ["悟道", "經驗", (g) => [0.5, 0.7, 0.9, 1.1, 1.4][g - 1], "%"],
    ["招財", "掉寶率", (g) => [0.8, 1, 1.3, 1.6, 2][g - 1], "%"]
  ];
  const soulRows = souls.map(([name, stat, val, unit]) => {
    const cells = [1, 2, 3, 4, 5].map((g) => "<td>+" + val(g) + (unit || "") + "</td>").join("");
    return "<tr><td>" + name + "</td><td>" + stat + "</td>" + cells + "</tr>";
  }).join("");
  const planRows = [2, 3, 4, 5].map((g) => {
    let n = Math.pow(4, g - 1);
    let gold = 0;
    for (let from = 1; from < g; from++) {
      n /= 4;
      gold += n * fuseOut[from + 1];
    }
    const need = Math.pow(4, g - 1);
    return "<tr><td>" + grades[g - 1] + "</td><td>" + need + "</td><td>" + (need * 19) + "</td><td>" + goldText(need * 19 * 50) + "</td><td>" + goldText(gold) + "</td></tr>";
  }).join("");
  return "<article class=\"panel\"><h2>合成</h2>"
    + "<p class=\"muted\">客戶端 14036ce1b442。合成頁的道具、魂石 19 種、4 顆相同升 1 級。額外傷害沒有魂石。</p>"
    + "<h3 class=\"sec\">合成石</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>做出來</th><th>材料</th><th>金幣</th><th>用途</th></tr></thead><tbody>"
    + "<tr><td>洗鍊石</td><td>精華碎片 ×10</td><td>0</td><td>只重抽詞條數值。賣店價沒有，碎片單賣 30。</td></tr>"
    + "<tr><td>精華結晶</td><td>精華碎片 ×30</td><td>0</td><td>高級洗鍊石、鎖定符、品質石、防爆符的材料。結晶單賣 300。</td></tr>"
    + "<tr><td>高級洗鍊石</td><td>精華結晶 ×2、秘銀礦 ×3</td><td>0</td><td>種類和數值一起重抽。每週商店 300,000，限 10 顆。</td></tr>"
    + "<tr><td>詞條鎖定符</td><td>精華結晶 ×1、靈絲 ×3</td><td>0</td><td>洗鍊時鎖一條。不能把全部詞條鎖住。</td></tr>"
    + "<tr><td>品質提升石</td><td>精華結晶 ×12、星晶礦 ×3、魔獸皮 ×3</td><td>另收品質金幣</td><td>普通 100%、精良 60%、稀有 30%、史詩 10%、傳說 2%。每週商店 1,500,000，限 3 顆。</td></tr>"
    + "<tr><td>高級防爆符</td><td>守護之符 ×3、秘銀礦 ×200、精華結晶 ×15</td><td>4,000,000</td><td>+10 以下失敗不掉級、不碎。+11 以上失敗掉 1 級、不碎。</td></tr>"
    + "<tr><td>完美防爆符</td><td>高級防爆符 ×2、星晶礦 ×300、精華結晶 ×40</td><td>20,000,000</td><td>任何等級失敗都不掉級、不碎。</td></tr>"
    + "<tr><td>曜核（日、月、火、水、木、金、土）</td><td>同一種曜核碎片 ×10</td><td>10,000,000</td><td>七曜化的材料。碎片來自對應的世界首領。</td></tr>"
    + "</tbody></table></div>"
    + "<p class=\"muted\">秘銀礦、靈絲、魔獸皮單賣 60，星晶礦單賣 300。守護之符商店價 100,000。品質那一次的金幣在洗鍊頁，跟上面的材料分開算。</p>"
    + "<h3 class=\"sec\">魂石</h3>"
    + "<p>掉落、副本、公會、世界首領、素材兌換，都從 19 種裡均勻抽，指定一種是 <b>1／19 ＝ " + pctText(1 / 19) + "%</b>。一般怪和菁英掉碎裂，首領和副本掉普通。素材 50 個換 1 顆碎裂，種類同樣是 1／19。</p>"
    + "<p>合成本身不失敗：4 顆完全相同的，變成 1 顆高一級。手續費照合成出來的等級：普通 20,000、閃耀 100,000、完美 500,000、傳說 2,000,000。碎裂合成不收手續費。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>目標</th><th>要幾顆指定碎裂</th><th>期望兌換次數</th><th>期望素材</th><th>手續費</th></tr></thead><tbody>" + planRows + "</tbody></table></div>"
    + "<p class=\"muted\">指定碎裂的顆數是 4 的次方：普通 4、閃耀 16、完美 64、傳說 256。每次兌換抽中那一種的期望次數是顆數 ×19。傳說從頭合起來的手續費是 64×20,000＋16×100,000＋4×500,000＋2,000,000＝6,880,000。轉換是付金幣後從 3 種裡選 1，碎裂 5,000、普通 20,000、閃耀 100,000、完美 500,000、傳說 2,000,000。取下：碎裂 2,000、普通 8,000、閃耀 20,000、完美 100,000、傳說 300,000。</p>"
    + "<p>孔數：普通 0、精良 1、稀有 1、史詩 2、傳說 2、神話 3。神話覺醒再多 1 孔。分解一件神話有 25% 得到 1 顆神話覺醒石，每一張圖都一樣。覺醒時每顆成功率 +1%，可以補到 100%，失敗也扣。付費、穿過而綁定、專屬綁定的神話，分解出的石頭綁定；用到綁定的石頭，這件裝備跟著綁。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>魂石</th><th>能力</th><th>碎裂</th><th>普通</th><th>閃耀</th><th>完美</th><th>傳說</th></tr></thead><tbody>" + soulRows + "</tbody></table></div></article>";
}
function viewRaid() {
  const keep = { 14: [120000, 67500], 15: [125000, 71900], 16: [135000, 76300], 17: [140000, 80700], 18: [150000, 85200], 19: [160000, 89600], 20: [165000, 94000] };
  const maps = [
    ["霜語雪原", 50, 60, 50000, 39000],
    ["永凍冰窟", 57, 67, 62000, 42900],
    ["熔心火山", 64, 74, 75000, 47000],
    ["遺忘神殿", 71, 81, 90000, 51000],
    ["亡者墓園", 78, 88, 105000, 59000],
    ["星晶礦脈", 85, 95, 110000, 63300],
    ["浮空群島", 92, 102, 350000, null, 14],
    ["菌光秘林", 99, 109, 380000, null, 15],
    ["沉沒古城", 106, 116, 420000, null, 16],
    ["齒輪要塞", 113, 123, 640000, null, 17],
    ["深淵裂谷", 120, 130, 640000, null, 18],
    ["虛空迴廊", 127, 137, 640000, null, 19],
    ["天穹聖殿", 134, 150, 1240000, null, 20]
  ];
  const rows = maps.map((m) => {
    const base = m[4] == null ? keep[m[5]][1] * m[3] / keep[m[5]][0] : m[4];
    const k = Math.max(1, m[3] / base);
    const hard = 7 * k;
    return "<tr><td>" + m[0] + "</td><td>" + m[2] + "</td><td>" + m[1] + "</td><td>" + goldText(m[3]) + "</td><td>×" + (Math.round(hard * 100) / 100) + "</td><td>×2</td></tr>";
  }).join("");
  return "<article class=\"panel\"><h2>團練</h2>"
    + "<p class=\"muted\">客戶端 14036ce1b442。每天 60 分鐘，進場就開始算。困難要 4 人，等級門檻是地圖上限。簡單 2 到 4 人，門檻是地圖下限，50 級起。兩種難度共用這 60 分鐘，首領掉落每天一次。</p>"
    + "<h3 class=\"sec\">經驗中位數</h3>"
    + "<p>官方模擬、標準戰力、有坦有補、扣掉倒地的時間，相對自己在野外練：</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>情況</th><th>相對野外的中位數</th></tr></thead><tbody>"
    + "<tr><td>困難，標準隊，戰力達到這張圖的建議</td><td>約 4.6 倍。後來同一套規則的合併模擬寫約 5.6 倍</td></tr>"
    + "<tr><td>簡單，標準隊或全打手，Lv.50 起</td><td>約 1.5～2.4 倍。高等級標準隊最多約 3.7 倍</td></tr>"
    + "<tr><td>簡單，2 人</td><td>約 1～1.8 倍</td></tr>"
    + "<tr><td>Lv.71 標準隊打霜語雪原</td><td>約 1.9 倍。等級比地圖開放高 10 級以上，大部分怪低 10 級，經驗先打五折</td></tr>"
    + "<tr><td>同一隊打永凍冰窟</td><td>約 4.6 倍</td></tr>"
    + "</tbody></table></div>"
    + "<p class=\"muted\">這兩組 4.6 倍是不同的模擬：上面是困難標準隊對上 ×7 時的目標，下面是 Lv.71 打永凍、沒有等級懲罰的實測。倒地會把中位數拉低。全打手在困難霜語、小怪攻擊 ×5 時約 1.55 倍。</p>"
    + "<h3 class=\"sec\">怪物身上的經驗倍率</h3>"
    + "<p>困難的小怪和首領：經驗、金幣先 ×7，再乘 max(1, 建議戰力 ÷ 模擬基準戰力)。簡單固定 ×2，不乘戰力係數。表上的困難倍率是 7×係數，是怪掉下來的經驗，比上面的中位數高，因為怪更厚、清得比較慢。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>地圖</th><th>困難等級</th><th>簡單等級</th><th>困難建議戰力</th><th>困難經驗</th><th>簡單經驗</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
    + "<h3 class=\"sec\">場地</h3>"
    + "<p>小怪 30 隻，血量困難 ×10、簡單 ×4。攻擊困難是二轉圖 ×5、三轉圖（亡者墓園起）×4.3，每下再 ×3、出手變成三分之一。簡單攻擊 ×2／×1.72，不加那一下三倍。魔法小怪占 40%。同時最多 11 隻衝過來，首領在場時最多 2 隻。首領最晚在這隊最短剩餘時間的最後 10 分鐘出現。困難首領掉落是地圖首領的 5 倍，專屬上限 25%。簡單掉落 ×2，專屬上限 10%。四人各抽一份。</p></article>";
}
function svName(id) {
  const s = SKILL[id];
  return s ? s.name : id;
}
function viewSurv() {
  const pas = { might: "鐵拳", haste: "詠唱加速", area: "增幅法陣", amount: "手法精通", speed: "敏捷步伐", magnet: "鷹眼", vigor: "堅韌體魄", armor: "鋼鐵意志", regen: "冥想", growth: "投資回報" };
  const styleName = { melee: "近戰", ranged: "遠程", magic: "魔法", summon: "召喚", "": "全部" };
  const kindName = { slash2: "近身揮砍", snipe: "點名", strike: "砸在一隻身上", nova2: "以自己為中心", beam2: "直線", chain2: "連鎖", pet2: "召喚物" };
  const wName = { L: "輕", M: "中", H: "重" };
  const base = {
    slash2: { dmg: [18, 22, 27, 33, 40], cd: [1.1, 1.05, 1, 0.95, 0.85], area: [50, 54, 58, 62, 68], n: [1, 1, 2, 2, 3] },
    snipe: { dmg: [22, 27, 33, 40, 48], cd: [1.2, 1.15, 1.1, 1, 0.9], area: [18, 20, 22, 24, 26], n: [1, 2, 2, 3, 4] },
    strike: { dmg: [24, 29, 35, 42, 50], cd: [2, 1.9, 1.8, 1.7, 1.5], area: [26, 28, 30, 33, 36], n: [1, 1, 2, 2, 3] },
    nova2: { dmg: [24, 30, 37, 45, 54], cd: [2.8, 2.6, 2.4, 2.2, 2], area: [54, 60, 66, 72, 80] },
    beam2: { dmg: [22, 27, 33, 40, 48], cd: [2, 1.9, 1.8, 1.7, 1.5], area: [14, 15, 16, 17, 19], n: [1, 1, 1, 2, 2] },
    chain2: { dmg: [19, 23, 27, 32, 38], cd: [2.2, 2, 1.9, 1.8, 1.6], n: [2, 3, 3, 4, 5] },
    pet2: { dmg: [22, 26, 31, 36, 42], cd: [0.6, 0.55, 0.55, 0.5, 0.45], n: [1, 2, 2, 3, 3] }
  };
  const wk = { L: [0.85, 0.85, 1], M: [1, 1, 1], H: [1.7, 1.6, 1.15] };
  const r2 = (v) => Math.round(v * 100) / 100;
  const fast = { wildwalker_0: 1, merchant_0: 1, brawler_0: 1, qiadept_3: 1, cl_judge: 1 };
  const show = S.svStyle || "";
  const pool = "ar_frost|magic|snipe|L|magnet|elementalist_3;artisan_1|melee|slash2|L|vigor|mechanist_1;artisan_2|melee|strike|H|area|alchemist_2;artisan_3|melee|snipe|H|magnet|mechanist_3;artisan_6|melee|snipe|H|amount|alchemist_0;beastmaster_0|summon|slash2|L|might|beastking_0;beastmaster_2|summon|nova2|M|area|beastking_2;beastmaster_3|summon|snipe|H|magnet|beastking_0;brawler_0|melee|nova2|L|area|berserker_0;brawler_1|melee|slash2|M|vigor|spearmaster_1;brawler_2|melee|beam2|H|haste|berserker_2;brawler_3|melee|nova2|H|armor|spearmaster_3;cl_holy|magic|snipe|L|amount|shaman_2;cl_judge|magic|strike|M|area|bishop_2;duelist_0|melee|slash2|L|might|spellblade_0;duelist_1|melee|slash2|M|vigor|swordsaint_1;duelist_2|melee|nova2|H|area|spellblade_2;duelist_3|melee|snipe|H|magnet|swordsaint_3;duelist_6|melee|snipe|H|amount|swordsaint_6;knight_1|melee|beam2|H|speed|paladin_1;knight_2|melee|slash2|M|might|darkknight_2;knight_3|melee|strike|H|growth|paladin_3;mage_0|magic|slash2|H|might|chronomancer_0;mage_1|magic|strike|M|growth|elementalist_1;martialist_3|melee|nova2|H|armor|warmonk_3;medium_0|magic|slash2|H|might|exorcist_0;medium_1|magic|strike|M|growth|shaman_1;medium_3|magic|snipe|L|magnet|shaman_3;merchant_0|melee|beam2|L|haste|alchemist_0;merchant_1|melee|slash2|M|vigor|bountyhunter_1;merchant_2|melee|snipe|H|amount|mechanist_2;merchant_3|melee|snipe|H|magnet|tycoon_3;mk_combo|melee|slash2|L|might|berserker_0;mk_ki|melee|snipe|H|amount|spearmaster_2;performer_0|magic|slash2|H|might|bard_0;performer_1|magic|strike|M|growth|battledancer_1;performer_2|magic|snipe|L|amount|fatecaster_2;performer_3|magic|strike|M|growth|puppeteer_3;prelate_0|magic|slash2|H|might|bishop_0;prelate_1|magic|snipe|L|magnet|bishop_1;prelate_3|magic|strike|M|growth|warder_3;priest_0|magic|slash2|H|might|bishop_0;priest_1|magic|snipe|L|magnet|exorcist_1;qiadept_0|melee|slash2|L|might|qimaster_0;qiadept_1|melee|slash2|M|vigor|warmonk_1;qiadept_3|melee|nova2|H|armor|warmonk_3;ranger_2|ranged|snipe|M|amount|af_rail;ranger_3|ranged|strike|H|growth|sharpshooter_3;ranger_6|ranged|snipe|H|amount|sharpshooter_6;rg_double|ranged|snipe|L|amount|af_rapid;rogue_2|melee|snipe|H|amount|sb_raid;rogue_3|melee|slash2|M|vigor|ninja_3;rogue_7|melee|strike|H|growth|ninja_7;sb_back|melee|slash2|L|might|sb_flurry;sb_venom|melee|slash2|M|vigor|ninja_1;scout_1|ranged|slash2|H|vigor|af_grenade;scout_2|ranged|snipe|M|amount|ninja_2;scout_3|ranged|strike|H|growth|sharpshooter_3;scout_6|ranged|snipe|H|amount|ninja_6;scout_7|ranged|nova2|H|armor|assassin_7;sg_bash|melee|slash2|M|vigor|paladin_1;sg_slash|melee|slash2|L|might|darkknight_0;sorcerer_0|magic|slash2|H|might|chronomancer_0;sorcerer_1|magic|beam2|L|speed|elementalist_1;sorcerer_3|magic|strike|M|growth|elementalist_3;sorcerer_6|magic|strike|H|area|chronomancer_6;swordsman_3|melee|nova2|H|armor|swordsaint_3;tamer_0|summon|slash2|L|might|beastking_0;tamer_2|summon|slash2|M|might|druid_2;tamer_3|summon|nova2|M|armor|warden_3;tamer_6|summon|pet2|M|might|beastking_6;trader_0|melee|slash2|L|might|bountyhunter_0;trader_1|melee|nova2|M|armor|tycoon_1;trader_3|melee|snipe|H|magnet|tycoon_3;trader_6|melee|pet2|M|might|trader_6;trickster_1|ranged|slash2|H|vigor|puppeteer_1;trickster_2|ranged|strike|H|area|fatecaster_2;trickster_3|ranged|snipe|M|magnet|puppeteer_3;trickster_6|ranged|snipe|H|amount|fatecaster_7;trickster_7|ranged|pet2|M|amount|puppeteer_0;troubadour_0|magic|slash2|H|might|bard_0;troubadour_1|magic|strike|M|growth|battledancer_1;troubadour_2|magic|snipe|L|amount|bard_2;troubadour_3|magic|snipe|L|magnet|battledancer_3;warlock_0|magic|slash2|H|might|necromancer_0;warlock_1|magic|strike|M|growth|summoner_1;warlock_2|magic|snipe|L|amount|necromancer_2;warlock_3|magic|snipe|L|magnet|necromancer_3;warlock_6|magic|snipe|H|amount|necromancer_7;warlock_7|magic|pet2|M|amount|necromancer_6;wildwalker_0|melee|beam2|L|haste|druid_0;wildwalker_1|melee|slash2|M|vigor|warden_1;wildwalker_2|melee|strike|H|area|druid_2;wildwalker_3|melee|nova2|M|armor|warden_3;wildwalker_7|melee|snipe|H|magnet|warden_0".split(";").filter(Boolean).map((row) => {
    const p = row.split("|");
    return { k: p[0], style: p[1], kind: p[2], w: p[3], pas: p[4], evo: p[5] };
  }).filter((e) => !show || e.style === show);
  const poolRows = pool.map((e) => {
    const b = base[e.kind];
    const w = wk[e.w];
    let c0 = r2(b.cd[0] * w[1]);
    let c4 = r2(b.cd[4] * w[1]);
    if (fast[e.k]) { c0 = r2(c0 * 0.6); c4 = r2(c4 * 0.6); }
    const bits = ["傷害 " + r2(b.dmg[0] * w[0]) + "→" + r2(b.dmg[4] * w[0]), "冷卻 " + c0 + "→" + c4 + " 秒"];
    if (b.area) bits.push("範圍 " + r2(b.area[0] * w[2]) + "→" + r2(b.area[4] * w[2]));
    if (b.n) bits.push("數量 " + b.n[0] + "→" + b.n[4]);
    const sk = SKILL[e.k];
    const job = sk ? JOB[sk.job] : null;
    return "<tr><td>" + esc(svName(e.k)) + "</td><td>" + (job ? esc(job.name) : "") + "</td><td>" + styleName[e.style] + "</td><td>" + kindName[e.kind] + "?" + wName[e.w] + "</td><td>" + bits.join("，") + "</td><td>" + pas[e.pas] + " → " + esc(svName(e.evo)) + "</td></tr>";
  }).join("");
  const special = [
    ["swordsman_2", "近戰", "飛出去的刀光", "17→39", "1.15→0.9", "長 120→150，寬 16→20，數量 2→3", "might", "swordsaint_2", "傷害 ×1.6，長 ×1.5，寬 ×1.5，數量 +2"],
    ["sg_cyclone", "近戰", "旋轉", "8→18", "3.4→2.5", "持續 1.2→2.1 秒，範圍 40→56", "vigor", "berserker_2", "傷害 ×1.4，範圍 ×1.3"],
    ["mk_quake", "近戰", "以自己為中心", "26→58", "2.8→2", "範圍 56→82", "area", "mk_heaven", "傷害 ×1.6，範圍 ×1.2"],
    ["qiadept_2", "近戰", "直線", "22→48", "2→1.5", "長 190→240，寬 14→19，數量 1→2", "haste", "qimaster_2", "傷害 ×1.4，寬 ×1.6，長 ×1.2"],
    ["scout_0", "遠程", "射出", "12→24", "0.85→0.65", "數量 2→4，穿透 1→3", "amount", "rg_rain", "傷害 ×1.3，數量 +2，穿透 +2，另落箭雨"],
    ["rg_pierce", "遠程", "貫穿", "28→60", "1.9→1.4", "長 230→280，寬 7→9，數量 1→3", "speed", "af_rail", "傷害 ×1.5，寬 ×2.6，長 ×1.2"],
    ["trickster_0", "遠程", "迴旋", "14→29", "1.7→1.3", "數量 2→4，範圍 120→160", "magnet", "fatecaster_2", "傷害 ×1.4，數量 +2"],
    ["trader_2", "遠程", "從天上落下", "20→42", "2.2→1.6", "數量 2→5，範圍 20→28", "growth", "tycoon_2", "傷害 ×1.6，範圍 ×1.6"],
    ["adventurer_2", "魔法", "追蹤彈", "16→33", "0.85→0.65", "數量 2→4，穿透 0→1", "regen", "qimaster_3", "傷害 ×1.25，數量 +1，穿透 +1，打中炸開"],
    ["ar_fire", "魔法", "火球", "24→50", "1.8→1.4", "數量 1→3，範圍 26→38", "area", "ar_meteor", "傷害 ×1.8，範圍 ×1.6，改成隕石"],
    ["ar_chain", "魔法", "連鎖", "19→38", "1.32→0.96", "數量 2→5。冷卻已是縮短後的數字", "haste", "shaman_2", "傷害 ×1.4，數量 +3，每個被電到的再落雷"],
    ["priest_3", "魔法", "光柱", "22→44", "2.4→1.8", "數量 1→3，範圍 22→30", "armor", "cl_judge", "傷害 ×1.3，數量 +1，腳下多一圈每下 9 傷害、半徑 60"],
    ["beastmaster_1", "召喚", "召喚物", "22→42", "0.6→0.45", "數量 2→4", "might", "beastking_3", "傷害 ×1.5，數量 +2"],
    ["rg_falcon", "召喚", "俯衝", "30→62", "1.7→1.2", "數量 1→3，範圍 26→36", "magnet", "beastking_2", "傷害 ×1.4，範圍 ×1.6，數量 +1"],
    ["medium_2", "召喚", "環繞", "18→35", "0.5→0.5", "數量 2→4，範圍 40→53", "speed", "necromancer_3", "傷害 ×1.4，範圍 ×1.2，數量 +2，每 2.5 秒炸一圈"],
    ["af_turret", "召喚", "砲塔", "15→31", "6→4.4", "數量 1→3", "amount", "mechanist_3", "傷害 ×1.4，數量 +1，改打落地爆炸的飛彈"]
  ];
  const spRows = special.map((r) => "<tr><td>" + esc(svName(r[0])) + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td><td>" + r[4] + "</td><td>" + r[5] + "</td><td>" + pas[r[6]] + " → " + esc(svName(r[7])) + "。" + r[8] + "</td></tr>").join("");
  const ultMul = (shape, sup) => (sup ? 0.6 : shape === "stop" ? 1 : shape === "single" ? 2 : 1.25);
  const shapeText = { around: "以自己為中心", aoe: "打在怪堆上", line: "一直線", single: "打最強的一隻", stop: "範圍裡的怪停住" };
  const ults = [
    ["paladin_8", "近戰", "around", "shield", "3 秒不受傷"],
    ["darkknight_8", "近戰", "around", "", "半徑 130"],
    ["swordsaint_8", "近戰", "aoe", "", "三下，半徑 120"],
    ["spellblade_8", "近戰", "around", "", "三下"],
    ["sharpshooter_8", "遠程", "line", "", "朝怪最多的方向，長 340、寬 80"],
    ["gunner_8", "遠程", "around", "", "三下"],
    ["assassin_8", "近戰", "single", "", ""],
    ["ninja_8", "近戰", "around", "", "四下"],
    ["elementalist_8", "魔法", "aoe", "", "三下，半徑 130"],
    ["chronomancer_8", "魔法", "stop", "", "半徑 135"],
    ["summoner_8", "召喚", "around", "pet", "契約王走過去打，在場 8 秒"],
    ["necromancer_8", "召喚", "around", "pet", "骨龍待在旁邊遠攻，在場 8 秒"],
    ["bishop_8", "魔法", "around", "heal", "回 25% 生命"],
    ["warder_8", "魔法", "around", "shield", "3 秒不受傷"],
    ["shaman_8", "魔法", "around", "buff", "8 秒傷害 +40%"],
    ["exorcist_8", "魔法", "aoe", "", "半徑 120"],
    ["mechanist_8", "近戰", "around", "", ""],
    ["alchemist_8", "魔法", "aoe", "", ""],
    ["tycoon_8", "魔法", "aoe", "", ""],
    ["bountyhunter_8", "遠程", "aoe", "", ""],
    ["beastking_8", "召喚", "line", "", "朝怪最多的方向連踏 4 下，長 320、寬 100"],
    ["dragonrider_8", "召喚", "aoe", "", ""],
    ["druid_8", "近戰", "around", "buff", "8 秒傷害 +40%"],
    ["warden_8", "近戰", "around", "heal", "回 25% 生命"],
    ["bard_8", "魔法", "around", "buff", "8 秒傷害 +40%"],
    ["battledancer_8", "近戰", "around", "", "三下"],
    ["puppeteer_8", "召喚", "around", "", "三下，半徑 115"],
    ["fatecaster_8", "遠程", "aoe", "", "三下"],
    ["berserker_8", "近戰", "around", "", "三下"],
    ["spearmaster_8", "近戰", "line", "", "朝怪最多的方向，四下"],
    ["warmonk_8", "近戰", "single", "", "兩下"],
    ["qimaster_8", "魔法", "around", "", ""]
  ];
  const ultRows = ults.map((u) => {
    const mul = ultMul(u[2], u[3]);
    const d1 = Math.round(150 * mul * 10) / 10;
    const d5 = Math.round(380 * mul * 10) / 10;
    return "<tr><td>" + esc(svName(u[0])) + "</td><td>" + u[1] + "</td><td>" + shapeText[u[2]] + "</td><td>" + d1 + "→" + d5 + "</td><td>14→9.5 秒</td><td>" + esc(u[4]) + "</td></tr>";
  }).join("");
  const filters = [["", "全部"], ["melee", "近戰"], ["ranged", "遠程"], ["magic", "魔法"], ["summon", "召喚"]].map(([id, name]) => "<button type=\"button\" class=\"btn" + (show === id ? " on" : "") + "\" data-sv=\"" + id + "\">" + name + "</button>").join("");
  return "<article class=\"panel\"><h2>燼夜求生</h2>"
    + "<p class=\"muted\">客戶端 14036ce1b442，技能池第 10 版。50 級，每天 3 場有獎勵，一場 10 分鐘。小王在 2、4、6、8 分，首領在 10 分。首領活到 13 分就失敗。主動技最多 6 招、被動最多 6 種，每招 5 級，滿級再進化。起手招 3 級。每場可重抽 2 次。</p>"
    + "<h3 class=\"sec\">角色經驗</h3>"
    + "<p>場內的經驗石才會換成角色經驗和金幣。投資回報已經乘進撿到的數量。上限是 1.5 倍，也就是 41,250 顆，一場最多升 1 級。首領掉的經驗石是 0。撿滿時的角色經驗看等級，不看外面掛機，也不看身上的經驗加成：70 級以下是這一級需求的 10%，71 到 76 級是 5%，77 到 89 級是 1.5%。90 級以上改比每小時經驗（這一級需求 ÷ 設計小時）：註解寫 100 級約 0.82%、120 級約 0.37%、150 級約 0.19%，每一級的絕對量仍變多。金幣是 goldPerHour(等級) × 8.5 × 30 分鐘。</p>"
    + "<p>掃蕩用掉今天的一場。一般掃蕩拿最佳紀錄的一半。可以改付 50 鑽掃蕩，獎勵照最佳紀錄全拿，不進排行，通行證點數也不給。一天最多仍是 3 場有獎勵。</p>"
    + "<p>投資回報每一級讓之後撿到的石頭 ×1.08，5 級是 ×1.4，只在撿起來的當下乘。鷹眼每一級撿取半徑 +30%，5 級是 2.5 倍。金幣：每分鐘 15，每隻小王 15，通關 110，一天第一場另加 10，上限 320。</p>"
    + "<h3 class=\"sec\">怎麼點</h3>"
    + "<p>先把投資回報點出來並升到 5，後面撿到的石頭才吃得到倍率。接著鷹眼，讓石頭不會留在走不到的地方。範圍和數量用來加快清怪，怪死了才掉石頭。自己職業路線的招權重 ×3，自己打法 ×2，其他 ×1。卡片先抽種類：新招 4、升級 4、被動 3、大絕招升級 1.5。稀有 10% 一次升 2 級，史詩 2% 一次升 3 級。</p>"
    + "<p>主動技滿 5 級，而且已經有它配對的被動，下一張才會出現進化。進化後池裡的招是傷害 ×1.6、範圍 ×1.25、數量 +1，下面 16 張手調的招用各自的進化。第一隻小王的寶箱選 1 個大絕招，之後只能升級這一個。金錢雨的進化要投資回報，所以商人、貿易商、財閥這條可以讓同一條被動同時拉高角色經驗和這張招。</p>"
    + "<p>首領沒有經驗石。最後一下打下去就結算，地上還沒撿的石頭不算。大絕招的傷害高低不進角色經驗，它只影響清得完清不完、石頭痛不痛得及撿。</p>"
    + "<h3 class=\"sec\">被動</h3>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>被動</th><th>每一級</th><th>上限</th></tr></thead><tbody>"
    + "<tr><td>鐵拳</td><td>傷害 +10%</td><td>5</td></tr>"
    + "<tr><td>詠唱加速</td><td>冷卻 ?7%</td><td>5</td></tr>"
    + "<tr><td>增幅法陣</td><td>範圍 +10%</td><td>5</td></tr>"
    + "<tr><td>手法精通</td><td>數量 +1</td><td>2</td></tr>"
    + "<tr><td>敏捷步伐</td><td>移動 +8%</td><td>5</td></tr>"
    + "<tr><td>鷹眼</td><td>撿取半徑 +30%</td><td>5</td></tr>"
    + "<tr><td>堅韌體魄</td><td>生命 +15%</td><td>5</td></tr>"
    + "<tr><td>鋼鐵意志</td><td>受到的傷害 ?6%</td><td>5</td></tr>"
    + "<tr><td>冥想</td><td>每秒回血 +0.3（原本每秒 0.5）</td><td>5</td></tr>"
    + "<tr><td>投資回報</td><td>撿到的經驗石 +8%</td><td>5</td></tr>"
    + "</tbody></table></div>"
    + "<h3 class=\"sec\">手調的 16 招</h3>"
    + "<p class=\"muted\">數字是 1 級到 5 級。祭司路線的魔法起手用聖光彈，數值和追蹤彈一樣，進化是天罰之光。連鎖閃電的冷卻是第 10 版縮短之後的秒數。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>招式</th><th>打法</th><th>怎麼打</th><th>傷害</th><th>冷卻</th><th>範圍</th><th>進化</th></tr></thead><tbody>" + spRows + "</tbody></table></div>"
    + "<h3 class=\"sec\">職業池</h3>"
    + "<p class=\"muted\">一轉、二轉的攻擊和召喚，套輕、中、重三種樣板。輕的傷害和冷卻 ×0.85，重的傷害 ×1.7、冷卻 ×1.6、範圍 ×1.15。藤鞭、重錘震地、橫掃重擊、氣旋彈、審判的冷卻再 ×0.6。進化要滿級加上表上的被動，換成自己路線的三轉招。下面預設寫的是池裡的那一招。</p>"
    + "<div class=\"lvbox\">" + filters + "</div>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>招式</th><th>職業</th><th>打法</th><th>樣板</th><th>1 級 → 5 級</th><th>進化</th></tr></thead><tbody>" + poolRows + "</tbody></table></div>"
    + "<h3 class=\"sec\">大絕招</h3>"
    + "<p>32 招共用同一組總傷害：1 到 5 級是 150、190、240、300、380，冷卻 14、13、12、11、9.5 秒。輔助再 ×0.6，時間暫停 ×1，單體 ×2，其他純傷害 ×1.25。表上的傷害是乘完的。預設範圍：以自己為中心半徑 120，打在怪堆上 125，直線長 310 寬 64，單體 70。召喚型在場 8 秒、每 0.5 秒打一下、波及半徑 60，整段總傷害對齊一般的範圍大絕招。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>大絕招</th><th>打法</th><th>形狀</th><th>傷害</th><th>冷卻</th><th>另外</th></tr></thead><tbody>" + ultRows + "</tbody></table></div></article>";
}
const FULL_REFINE = [[7, 2], [9, 4], [10, 6], [11, 8], [12, 11], [13, 14], [14, 17], [15, 20]];
const SET_Q = [1, 1.25, 1.5, 1.85, 2.2, 2.5];
function setFullPct(tier, rarity) {
  return Math.round((2 + (6 * tier) / 19) * SET_Q[rarity] * 10) / 10;
}
function setBonusPct(tier, rarity, count) {
  const full = setFullPct(tier, rarity);
  if (count >= 8) return full;
  if (count >= 4) return Math.round(full * 5) / 10;
  return 0;
}
function chooseSet(rows) {
  const series = {};
  const lowest = {};
  for (const row of rows) {
    if (row.count <= 0) continue;
    series[row.tier] = (series[row.tier] || 0) + row.count;
    lowest[row.tier] = Math.min(lowest[row.tier] ?? 9, row.rarity);
  }
  let set = null;
  for (const [t, count] of Object.entries(series)) {
    const rarity = lowest[t];
    const pct = setBonusPct(Number(t), rarity, count);
    if (pct > 0 && (!set || pct > set.pct)) set = { tier: Number(t), count, rarity, pct };
  }
  return set;
}
function clampSetRow(tier, rarity, count) {
  return {
    tier: Math.max(0, Math.min(19, tier | 0)),
    rarity: Math.max(0, Math.min(5, rarity | 0)),
    count: Math.max(0, Math.min(8, count | 0))
  };
}
function setRowOptions(row) {
  const tiers = TIER_NAMES.map((name, i) => "<option value=\"" + i + "\"" + (i === row.tier ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  const rares = RARITY_NAME.map((name, i) => "<option value=\"" + i + "\"" + (i === row.rarity ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  return { tiers, rares };
}
function twoSetHTML() {
  const a = clampSetRow(S.set2Tier, S.set2Rarity, S.set2Count);
  const b = clampSetRow(S.set3Tier, S.set3Rarity, S.set3Count);
  const ao = setRowOptions(a);
  const bo = setRowOptions(b);
  const pa = setBonusPct(a.tier, a.rarity, a.count);
  const pb = setBonusPct(b.tier, b.rarity, b.count);
  const over = a.count + b.count > 8 ? "這兩列加起來超過 8 格，實際穿不下。下面照填入的件數算。" : "";
  let result;
  if (a.tier === b.tier) {
    const count = a.count + b.count;
    const rarity = Math.min(a.rarity, b.rarity);
    const pct = setBonusPct(a.tier, rarity, count);
    const band = count >= 8 ? "滿套" : count >= 4 ? "4 件那一檔" : "";
    result = "甲和乙都是" + TIER_NAMES[a.tier] + "，件數合併成 " + count + " 件。"
      + (pct ? "品質看最低的" + RARITY_NAME[rarity] + "，算 " + band + "，攻擊、生命 +" + pct + "%。" : "不到 4 件，套裝百分比是 0。");
  } else if (pa === pb) {
    const chosen = chooseSet([a, b]);
    result = "甲 " + TIER_NAMES[a.tier] + "・" + RARITY_NAME[a.rarity] + " " + a.count + " 件是 +" + pa + "%。"
      + "乙 " + TIER_NAMES[b.tier] + "・" + RARITY_NAME[b.rarity] + " " + b.count + " 件是 +" + pb + "%。"
      + (chosen ? "兩邊一樣，留下階級較低的" + TIER_NAMES[chosen.tier] + "，攻擊、生命 +" + chosen.pct + "%。" : "兩邊都不到 4 件，套裝百分比是 0。");
  } else {
    const chosen = chooseSet([a, b]);
    result = "甲 " + TIER_NAMES[a.tier] + "・" + RARITY_NAME[a.rarity] + " " + a.count + " 件是 +" + pa + "%。"
      + "乙 " + TIER_NAMES[b.tier] + "・" + RARITY_NAME[b.rarity] + " " + b.count + " 件是 +" + pb + "%。"
      + "套裝百分比取較高的" + TIER_NAMES[chosen.tier] + " +" + chosen.pct + "%。";
  }
  return "<h3 class=\"sec\">兩套同時穿</h3>"
    + "<p class=\"muted\">比的是套裝那一個百分比。裝備自己的攻擊、詞條、強化兩邊都照算。不同系列各算各的，只留下比較高的一邊。百分比相同時留下階級較低的系列，例如晨露精良 4 件和珊瑚普通 4 件都是 +1.3%，留下晨露。同一個系列的件數合併，4 件加 4 件就是滿套，品質看最低的那件。全身強化看八格的強化，跟選中哪一套無關。</p>"
    + (over ? "<p>" + esc(over) + "</p>" : "")
    + "<div class=\"lvbox\"><span>甲</span><label>系列 <select id=\"set2Tier\">" + ao.tiers + "</select></label>"
    + "<label>最低品質 <select id=\"set2Rarity\">" + ao.rares + "</select></label>"
    + "<label>件數 <input id=\"set2Count\" type=\"number\" min=\"0\" max=\"8\" value=\"" + a.count + "\"></label></div>"
    + "<div class=\"lvbox\"><span>乙</span><label>系列 <select id=\"set3Tier\">" + bo.tiers + "</select></label>"
    + "<label>最低品質 <select id=\"set3Rarity\">" + bo.rares + "</select></label>"
    + "<label>件數 <input id=\"set3Count\" type=\"number\" min=\"0\" max=\"8\" value=\"" + b.count + "\"></label></div>"
    + "<p>" + esc(result) + "</p>";
}
function viewSet() {
  const tier = Math.max(0, Math.min(19, S.setTier | 0));
  const rarity = Math.max(0, Math.min(5, S.setRarity | 0));
  const count = Math.max(0, Math.min(8, S.setCount | 0));
  const ref = Math.max(0, Math.min(15, S.setRef | 0));
  const fullPct = setFullPct(tier, rarity);
  const four = Math.round(fullPct * 5) / 10;
  const setPct = setBonusPct(tier, rarity, count);
  let gearPct = 0;
  for (const [lv, pct] of FULL_REFINE) if (ref >= lv) gearPct = pct;
  const next = FULL_REFINE.find(([lv]) => lv > ref);
  const tiers = TIER_NAMES.map((name, i) => "<option value=\"" + i + "\"" + (i === tier ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  const rares = RARITY_NAME.map((name, i) => "<option value=\"" + i + "\"" + (i === rarity ? " selected" : "") + ">" + esc(name) + "</option>").join("");
  const gearRows = FULL_REFINE.map(([lv, pct]) => "<tr" + (ref >= lv && (FULL_REFINE.find(([n]) => n > lv) || [99])[0] > ref ? " class=\"sel\"" : "") + "><td>八件都 ≥ +" + lv + "</td><td>攻擊、生命 +" + pct + "%</td></tr>").join("");
  return "<article class=\"panel\"><h2>套裝和全身強化</h2>"
    + "<div class=\"lvbox\"><label>系列 <select id=\"setTier\">" + tiers + "</select></label>"
    + "<label>這套最低品質 <select id=\"setRarity\">" + rares + "</select></label>"
    + "<label>件數 <input id=\"setCount\" type=\"number\" min=\"0\" max=\"8\" value=\"" + count + "\"></label>"
    + "<label>八件裡最低強化 <input id=\"setRef\" type=\"number\" min=\"0\" max=\"15\" value=\"" + ref + "\"></label></div>"
    + "<div class=\"kv\">"
    + "<div><b>套裝</b><br>" + (setPct ? "攻擊、生命 +" + setPct + "%" : "不到 4 件，沒有") + "</div>"
    + "<div><b>全身強化</b><br>" + (gearPct ? "攻擊、生命 +" + gearPct + "%" : "八件還沒同時到 +7") + "</div>"
    + "<div><b>加在一起</b><br>攻擊、生命 +" + (Math.round((setPct + gearPct) * 10) / 10) + "%</div>"
    + "</div>"
    + "<p class=\"muted\">只算武器、頭、身體、手、腳、披風、戒指、項鍊。副手不算。首領專屬算它掉落的那張圖。4 到 7 件都是 8 件效果的一半，5 件和 4 件一樣。8 件才是滿的。品質看這一套裡最低的那件。全身強化只算達到的最高一階，八件都 +15 時是攻擊、生命 +20%。" + (next ? " 下一階是八件都到 +" + next[0] + "，攻擊和生命 +" + next[1] + "%。" : "") + "</p>"
    + twoSetHTML()
    + "<p>這張圖 4 件是 +" + four + "%，8 件是 +" + fullPct + "%。品質從普通到神話的倍率是 1、1.25、1.5、1.85、2.2、2.5，乘在（2 ＋ 6 × 階級 ÷ 19）上。</p>"
    + "<div class=\"tree-wrap\"><table><thead><tr><th>條件</th><th>加成</th></tr></thead><tbody>" + gearRows + "</tbody></table></div></article>";
}
function render(opt) {
  const ae = document.activeElement;
  const id = ae && ae.id;
  const start = ae && ae.selectionStart;
  const end = ae && ae.selectionEnd;
  nav.innerHTML = navHTML();
  app.innerHTML = view();
  if (id) {
    const el = document.getElementById(id);
    if (el) {
      el.focus();
      if (typeof start === "number" && el.setSelectionRange) {
        try { el.setSelectionRange(start, end); } catch (e) { /* 數字欄沒有選取範圍 */ }
      }
    }
  }
  if (opt && opt.scroll) document.getElementById("detail")?.scrollIntoView({ block: "start" });
}
function onClick(e) {
  const t = e.target.closest("[data-tab],[data-line],[data-job],[data-openskill],[data-skilljob],[data-show],[data-up],[data-down],[data-max],[data-clear],[data-fill],[data-swap],[data-wid],[data-gearjob],[data-pt],[data-ptreset],[data-ptpour],[data-sv],#copy");
  if (!t) return;
  if (t.dataset.tab) {
    S.tab = t.dataset.tab;
    setHash(S.tab === "sim" ? simHash() : S.tab, false);
    render();
    return;
  }
  if (t.dataset.line !== undefined && t.hasAttribute("data-line")) {
    S.line = t.dataset.line;
    render();
    return;
  }
  if (t.hasAttribute("data-sv")) {
    S.svStyle = t.dataset.sv;
    render();
    return;
  }
  if (t.hasAttribute("data-ptreset")) {
    for (const k of STAT_KEYS) S.pts[k] = 5;
    render();
    return;
  }
  if (t.hasAttribute("data-ptpour")) {
    const job = JOB[S.stJob] || JOB.paladin;
    const fam = (job.weapons || [])[0];
    const key = job.magic ? "int" : ["弓", "火銃", "卡牌"].includes(fam) ? "dex" : "str";
    for (let guard = 0; guard < 400; guard++) {
      const v = S.pts[key];
      if (v >= 200) break;
      const left = pointBudget(Math.max(1, Math.min(150, S.stLv | 0))) - pointsSpent();
      if (left < pointCost(v)) break;
      S.pts[key] = v + 1;
    }
    render();
    return;
  }
  if (t.dataset.gearjob) {
    S.tab = "gear";
    S.wjob = t.dataset.gearjob;
    S.wid = "";
    setHash("gear", false);
    render();
    return;
  }
  if (t.dataset.wid) {
    S.wid = t.dataset.wid;
    S.tab = "gear";
    setHash("gear/" + S.wid, true);
    render({ scroll: true });
    return;
  }
  if (t.dataset.job) {
    S.job = t.dataset.job;
    S.line = JOB[S.job].line || S.line;
    S.tab = "jobs";
    setHash("job/" + S.job, false);
    render({ scroll: true });
    return;
  }
  if (t.dataset.openskill) {
    S.skill = t.dataset.openskill;
    S.skillJob = SKILL[S.skill].job;
    S.show = 10;
    S.over = 10;
    S.q = "";
    S.tab = "skills";
    setHash("skill/" + S.skill, false);
    render({ scroll: true });
    return;
  }
  if (t.dataset.skilljob) {
    S.skillJob = t.dataset.skilljob;
    S.skill = (BYJOB[S.skillJob] || [])[0].id;
    render();
    return;
  }
  if (t.dataset.show) {
    S.show = parseInt(t.dataset.show, 10);
    S.over = S.show;
    render();
    return;
  }
  if (t.dataset.up || t.dataset.down || t.dataset.max) {
    const id = t.dataset.up || t.dataset.down || t.dataset.max;
    const dir = t.dataset.up ? 1 : t.dataset.down ? -1 : 0;
    bump(t.dataset.side, id, dir);
    saveSim();
    render();
    return;
  }
  if (t.dataset.clear) { clearSide(t.dataset.clear); saveSim(); render(); return; }
  if (t.dataset.fill) { fillMain(t.dataset.fill); saveSim(); render(); return; }
  if (t.hasAttribute("data-swap")) {
    const job = S.a; S.a = S.b; S.b = job;
    const al = S.allocA; S.allocA = S.allocB; S.allocB = al;
    saveSim();
    render();
    return;
  }
  if (t.id === "copy") {
    const url = location.href;
    navigator.clipboard.writeText(url).then(() => {
      const m = document.getElementById("copyMsg");
      if (m) m.textContent = "已複製。把連結貼到公會頻道就能打開同一組配置。";
    }).catch(() => {
      const m = document.getElementById("copyMsg");
      if (m) m.textContent = url;
    });
  }
}
function onChange(e) {
  const t = e.target;
  if (t.id === "skillJob") {
    S.skillJob = t.value;
    S.skill = (BYJOB[S.skillJob] || [])[0].id;
    S.q = "";
    render();
    return;
  }
  if (t.id === "picka" || t.id === "pickb") {
    const which = t.id === "picka" ? "a" : "b";
    S[which] = t.value;
    saveSim();
    render();
    return;
  }
  if (t.id === "lv" || t.id === "lvRange") {
    const n = Math.max(1, Math.min(150, parseInt(t.value, 10) || 1));
    S.lv = n;
    saveSim();
    render();
    return;
  }
  if (t.id === "wjob" || t.id === "wslot") {
    if (t.id === "wjob") S.wjob = t.value;
    else S.wslot = t.value;
    S.wid = "";
    render();
    return;
  }
  if (t.id === "ref" || t.id === "refRange") {
    const n = Math.max(0, Math.min(window.WEAPONS ? WEAPONS.max : 15, parseInt(t.value, 10) || 0));
    S.ref = n;
    render();
    return;
  }
  if (t.id === "capAspd" || t.id === "capAspdRange") {
    S.capAspd = Math.max(0.2, Math.min(4, Number(t.value) || 0));
    render();
    return;
  }
  if (t.id === "capLv") { S.capLv = Math.max(1, Math.min(150, parseInt(t.value, 10) || 1)); render(); return; }
  if (t.id === "capHit") { S.capHit = Math.max(0, parseInt(t.value, 10) || 0); render(); return; }
  if (t.id === "capKind") { S.capKind = t.value; render(); return; }
  if (t.id === "capCrit") { S.capCrit = Math.max(0, Number(t.value) || 0); render(); return; }
  if (t.id === "capRank") { S.capRank = t.value; render(); return; }
  if (t.id === "capCritJob") { S.capCritJob = t.value === "crit"; render(); return; }
  if (t.id && t.id.indexOf("bal") === 0) { readBal(t); render(); return; }
  if (t.id && t.id.indexOf("pt-") === 0) { readPt(t, true); return; }
  if (t.id === "stLv") { S.stLv = Math.max(1, Math.min(150, parseInt(t.value, 10) || 1)); render(); return; }
  if (t.id === "stJob") { S.stJob = t.value; render(); return; }
  if (t.id === "rfFrom") { S.rfFrom = Math.max(0, Math.min(15, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "rfTo") { S.rfTo = Math.max(0, Math.min(15, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "rfTier") { S.rfTier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "rfKind") { S.rfKind = t.value; render(); return; }
  if (t.id === "rfBless") { S.rfBless = t.checked; render(); return; }
  if (t.id === "rfDust") { S.rfDust = t.checked; render(); return; }
  if (t.id === "rfCharm") { S.rfCharm = t.value; render(); return; }
  if (t.id === "afTier") { S.afTier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "afSlot") { S.afSlot = t.value; render(); return; }
  if (t.id === "flMap") { S.flMap = Math.max(1, Math.min(20, parseInt(t.value, 10) || 1)); render(); return; }
  if (t.id === "flRarity") { S.flRarity = Math.max(0, Math.min(5, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "afLocks") { S.afLocks = Math.max(0, Math.min(4, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "afDeep") { S.afDeep = t.checked; render(); return; }
  if (t.id === "afRarity") { S.afRarity = Math.max(0, Math.min(4, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "setTier") { S.setTier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "setRarity") { S.setRarity = Math.max(0, Math.min(5, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "setCount") { S.setCount = Math.max(0, Math.min(8, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "setRef") { S.setRef = Math.max(0, Math.min(15, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set2Tier") { S.set2Tier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set2Rarity") { S.set2Rarity = Math.max(0, Math.min(5, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set2Count") { S.set2Count = Math.max(0, Math.min(8, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set3Tier") { S.set3Tier = Math.max(0, Math.min(19, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set3Rarity") { S.set3Rarity = Math.max(0, Math.min(5, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "set3Count") { S.set3Count = Math.max(0, Math.min(8, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "exFrom") { S.exFrom = Math.max(1, Math.min(149, parseInt(t.value, 10) || 1)); render(); return; }
  if (t.id === "exTo") { S.exTo = Math.max(2, Math.min(150, parseInt(t.value, 10) || 2)); render(); return; }
  if (t.id === "exTier") { S.exTier = Math.max(0, Math.min(3, parseInt(t.value, 10) || 0)); render(); return; }
  if (t.id === "exPot") { S.exPot = parseInt(t.value, 10) || 0; render(); return; }
  if (t.id === "exGap") { S.exGap = Number(t.value) || 1; render(); return; }
  if (t.id === "exChase") { S.exChase = Math.max(0, Math.min(50, Number(t.value) || 0)); render(); return; }
  if (t.id === "exGear") { S.exGear = Math.max(0, Math.min(200, Number(t.value) || 0)); render(); return; }
  if (t.id === "exExtra") { S.exExtra = Math.max(0.1, Math.min(5, Number(t.value) || 1)); render(); return; }
  if (t.id === "exDay") { S.exDay = Math.max(1, Math.min(24, Number(t.value) || 8)); render(); return; }
  if (t.id === "exScroll") { S.exScroll = t.checked; render(); return; }
  if (t.id === "exPass") { S.exPass = t.checked; render(); return; }
  if (t.id === "exLamp") { S.exLamp = t.checked; render(); return; }
  if (t.id === "exPk") { S.exPk = t.checked; render(); return; }
  if (t.id === "over") {
    S.over = Math.max(1, Math.min(100, parseInt(t.value, 10) || 1));
    S.show = S.over;
    render();
  }
}
let composing = false;
app.addEventListener("compositionstart", () => { composing = true; });
app.addEventListener("compositionend", (e) => {
  composing = false;
  if (e.target.id === "q") { S.q = e.target.value; render(); }
});
function onInput(e) {
  if (e.target.classList && e.target.classList.contains("pt")) { readPt(e.target, false); return; }
  if (e.target.id === "q") {
    if (composing) return;
    S.q = e.target.value;
    render();
    return;
  }
  if (e.target.id === "capAspdRange") {
    const label = document.getElementById("capAspd");
    if (label) label.value = e.target.value;
    return;
  }
  if (e.target.id === "refRange") {
    const label = document.getElementById("ref");
    const live = document.getElementById("refLive");
    if (label) label.value = e.target.value;
    if (live) live.textContent = "+" + e.target.value;
    return;
  }
  if (e.target.id === "lvRange") {
    const label = document.getElementById("lv");
    if (label) label.value = e.target.value;
  }
}
document.getElementById("ver").textContent = "客戶端 " + DATA.version + " · " + DATA.captured + " · 57 職 · " + DATA.skills.length + " 招" + (window.WEAPONS ? " · " + WEAPONS.weapons.length + " 件首領裝備" + (WEAPONS.updated ? "（" + WEAPONS.updated + "）" : "") : "");
document.getElementById("foot").textContent = "數字來自 emberlight.isekaifish.com 的遊戲客戶端，不是官方工具。遊戲改版以後若跟遊戲裡的技能說明不同，以遊戲內為準。";
app.addEventListener("click", onClick);
app.addEventListener("change", onChange);
app.addEventListener("input", onInput);
app.addEventListener("focusin", (e) => {
  if (e.target.classList && e.target.classList.contains("pt")) e.target.select();
});
app.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("pt")) e.target.blur();
});
nav.addEventListener("click", onClick);
loadStore();
if (location.hash) readHash();
ensure(S.allocA, legalJob(S.a, S.lv).id);
ensure(S.allocB, legalJob(S.b, S.lv).id);
window.addEventListener("hashchange", () => { readHash(); render(); });
window.addEventListener("popstate", () => { readHash(); render(); });
render();