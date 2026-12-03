// Small UI helpers shared by all views.
import { monsterArt } from "./art.js";

export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const titleCase = (name) =>
  String(name).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const STAT_LABELS = {
  health: "Health", energy: "Energy", hunger: "Hunger",
  intelligence: "Intelligence", strength: "Strength", age: "Age",
};

export const ITEMS = {
  food: { label: "Food", note: "Feeding. Every 5 units lowers hunger by 1." },
  medicine: { label: "Medicine", note: "Treating low health. 5 units per treatment, +10 health." },
  energy_cells: { label: "Energy cells", note: "Treating low energy. 2 cells per treatment, +4 energy." },
  training_chips: { label: "Training chips", note: "Training. 1 chip per session, +5 strength and +5 intelligence." },
  mutation_serum: { label: "Mutation serum", note: "Kept in the vault. No action uses it yet." },
};

/* ---------------------------------------------------------------- stat bars */
export function statLevel(stat, value) {
  if (stat === "hunger") return value > 80 ? "bad" : value > 40 ? "warn" : "good";
  return value < 20 ? "bad" : value < 50 ? "warn" : "good";
}

export function statBar(stat, value) {
  return `<div class="stat" data-stat="${stat}">
    <span class="stat-name">${STAT_LABELS[stat]}</span>
    <div class="bar lvl-${statLevel(stat, value)}" style="--v:${value}" role="img" aria-label="${STAT_LABELS[stat]} ${value} out of 100"><i></i></div>
    <b class="stat-num">${value}</b></div>`;
}

/** Update bars and numbers inside `root` in place so they animate. */
export function setStats(root, monster) {
  for (const stat of ["health", "energy", "hunger"]) {
    const row = root.querySelector(`.stat[data-stat="${stat}"]`);
    if (!row) continue;
    const bar = row.querySelector(".bar");
    bar.style.setProperty("--v", monster[stat]);
    bar.className = `bar lvl-${statLevel(stat, monster[stat])}`;
    bar.setAttribute("aria-label", `${STAT_LABELS[stat]} ${monster[stat]} out of 100`);
    tween(row.querySelector(".stat-num"), monster[stat]);
  }
  for (const stat of ["intelligence", "strength", "age"]) {
    const el = root.querySelector(`[data-num="${stat}"]`);
    if (el) tween(el, monster[stat]);
  }
}

export function tween(el, to, ms = 700) {
  const from = Number(el.textContent) || 0;
  if (from === to) { el.textContent = to; return; }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ------------------------------------------------------------- monster bits */
export function pod(monster, { cls = "" } = {}) {
  return `<div class="pod ${cls}">${monsterArt(monster)}<div class="pod-glass"></div></div><div class="pod-base"></div>`;
}

export function picker(monsters, selectedId, { group = "pick", exclude = "" } = {}) {
  if (!monsters.length) return "";
  return `<div class="picker" role="radiogroup" aria-label="Choose a monster" data-group="${group}">
    ${monsters.map((m) => `
      <button type="button" role="radio" class="pick" data-id="${esc(m.id)}"
        aria-checked="${m.id === selectedId}" ${m.id === exclude ? "disabled" : ""}>
        ${monsterArt(m)}<span>${esc(titleCase(m.name))}</span>
      </button>`).join("")}
  </div>`;
}

export function abilityChips(monster) {
  if (!monster.abilities.length) return `<span class="muted">No abilities yet</span>`;
  return monster.abilities.map((a) => `<span class="chip">${esc(a)}</span>`).join("");
}

export function emptyState(message = "The center is empty.") {
  return `<div class="empty"><p>${esc(message)}</p>
    <a class="btn" href="#/register">Register a monster</a>
    <a class="btn ghost" href="#/saves">Load or start over</a></div>`;
}

/* ------------------------------------------------------------------ effects */
/** Drop little glyphs over an element (food, plus signs, sparks). */
export function burst(el, glyphs, { count = 6, kind = "float" } = {}) {
  if (!el) return;
  let layer = el.querySelector(":scope > .fx-layer");
  if (!layer) { layer = document.createElement("div"); layer.className = "fx-layer"; el.appendChild(layer); }
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.className = `fx ${kind === "drop" ? "drop" : ""}`;
    s.textContent = glyphs[i % glyphs.length];
    s.style.left = 20 + Math.random() * 60 + "%";
    s.style.top = kind === "drop" ? 5 + Math.random() * 30 + "%" : 45 + Math.random() * 25 + "%";
    s.style.animationDelay = i * 120 + "ms";
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1700 + i * 120);
  }
}

/** Add an animation class for a while. */
export async function play(el, cls, ms) {
  if (!el) return;
  el.classList.add(cls);
  await sleep(ms);
  el.classList.remove(cls);
}

/* ------------------------------------------------------------------- toasts */
export function toast(message, kind = "info") {
  const host = document.getElementById("toasts");
  const t = document.createElement("div");
  t.className = `toast ${kind}`;
  t.textContent = message;
  host.appendChild(t);
  setTimeout(() => t.classList.add("out"), 3600);
  setTimeout(() => t.remove(), 4000);
}

export function when(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
