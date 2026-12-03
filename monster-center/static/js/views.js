// The ten menu views. Each one receives the <main> element and a ctx with
// { param, rerender, go } and renders itself.
import { api } from "./api.js";
import { monsterArt, SKINS } from "./art.js";
import { monsterById, setState, store } from "./store.js";
import {
  ITEMS, abilityChips, burst, emptyState, esc, pod, picker, play, setStats,
  statBar, titleCase, toast, when,
} from "./ui.js";

/** Selection shared by feed / train / examine, and the card to flash after registering. */
export const sel = { id: null, flash: null };

/* ------------------------------------------------------------ shared pieces */
function stage(m) {
  return `<section class="stage" aria-label="${esc(titleCase(m.name))}">
    <div class="pod-wrap">${pod(m)}</div>
    <div class="stage-info">
      <h2 class="mname">${esc(titleCase(m.name))}</h2>
      <p class="msub">${esc(m.species)} <span class="plate">Dim ${esc(m.dimension)}</span></p>
      <div class="stats">${statBar("health", m.health)}${statBar("energy", m.energy)}${statBar("hunger", m.hunger)}</div>
      <dl class="nums">
        <div><dt>Intelligence</dt><dd data-num="intelligence">${m.intelligence}</dd></div>
        <div><dt>Strength</dt><dd data-num="strength">${m.strength}</dd></div>
        <div><dt>Age</dt><dd data-num="age">${m.age}</dd></div>
        <div><dt>Mood</dt><dd>${esc(m.mood)}</dd></div>
      </dl>
    </div></section>`;
}

/** Picker + stage + side panel. `panel(m)` returns HTML, `wire(root, m, ctx)` attaches behaviour. */
function care(root, ctx, { panel, wire }) {
  const monsters = store.monsters;
  if (!monsters.length) { root.innerHTML = emptyState(); return; }
  const m = monsterById(ctx.param || sel.id) || monsters[0];
  sel.id = m.id;
  root.innerHTML = `${picker(monsters, m.id)}
    <div class="care">${stage(m)}<aside class="panel">${panel(m)}</aside></div>`;
  root.querySelector(".picker").addEventListener("click", (e) => {
    const b = e.target.closest(".pick");
    if (!b || b.disabled) return;
    sel.id = b.dataset.id;
    ctx.param = null;
    ctx.rerender();
  });
  wire(root, m, ctx);
}

const showResult = (out, html, kind = "ok") => { out.className = `result ${kind}`; out.innerHTML = html; };
const delta = (label, a, b) => `${label} ${a} → ${b}`;

async function run(button, out, action) {
  button.disabled = true;
  try { await action(); }
  catch (e) { showResult(out, esc(e.message), "error"); }
  finally { button.disabled = false; }
}

/* -------------------------------------------------------------- 1. Register */
export async function viewRegister(root) {
  const { id: suggested } = await api.nextId();
  root.innerHTML = `
  <div class="register">
    <form id="reg" class="form" novalidate>
      <div class="field-row">
        <label>Name<input name="name" required maxlength="24" placeholder="e.g. gizmo" autocomplete="off"></label>
        <label>Species<input name="species" required maxlength="40" placeholder="e.g. Quantum Hamster" autocomplete="off"></label>
      </div>
      <div class="field-row three">
        <label>Dimension<input name="dimension" required maxlength="12" placeholder="e.g. 7B" autocomplete="off"></label>
        <label>Age<input name="age" type="number" min="0" max="9999" value="10" required></label>
        <label><span>ID <small>(optional)</small></span><input name="id" maxlength="12" placeholder="${esc(suggested)}" autocomplete="off"></label>
      </div>
      <div class="field-row">
        <label>Mood<input name="mood" required maxlength="24" value="Curious" autocomplete="off"></label>
        <label><span>Abilities <small>(separated by commas)</small></span><input name="abilities" placeholder="Teleportation, Time Travel" autocomplete="off"></label>
      </div>
      <fieldset class="sliders"><legend>Condition</legend>
        ${[["health", 100], ["energy", 100], ["hunger", 0]].map(([k, v]) => `
          <label class="slider">${k[0].toUpperCase() + k.slice(1)}
            <input type="range" name="${k}" min="0" max="100" value="${v}"><output>${v}</output></label>`).join("")}
      </fieldset>
      <div class="field-row">
        <label>Intelligence<input name="intelligence" type="number" min="0" max="999" value="50" required></label>
        <label>Strength<input name="strength" type="number" min="0" max="999" value="10" required></label>
      </div>
      <fieldset class="skins"><legend>Skin</legend>
        ${SKINS.map((s, i) => `<label class="skin-opt"><input type="radio" name="skin" value="${s}" ${i ? "" : "checked"}><span>${s[0].toUpperCase() + s.slice(1)}</span></label>`).join("")}
      </fieldset>
      <p id="formError" class="result error" role="alert" hidden></p>
      <button class="btn primary" type="submit">Register monster</button>
    </form>
    <aside class="preview"><div class="pod-wrap" id="previewPod"></div>
      <p class="muted center">The creature takes its look from the species you type.</p></aside>
  </div>`;

  const form = root.querySelector("#reg");
  const previewPod = root.querySelector("#previewPod");
  const preview = () => {
    const f = new FormData(form);
    const m = { id: "preview", name: f.get("name") || "new monster", species: f.get("species") || "Mystery", skin: f.get("skin") };
    previewPod.innerHTML = pod(m);
  };
  preview();
  form.addEventListener("input", (e) => {
    if (e.target.type === "range") e.target.nextElementSibling.textContent = e.target.value;
    if (["name", "species", "skin"].includes(e.target.name)) preview();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = root.querySelector("#formError");
    err.hidden = true;
    const f = Object.fromEntries(new FormData(form));
    for (const k of ["age", "health", "energy", "hunger", "intelligence", "strength"]) {
      f[k] = f[k] === "" ? null : Number(f[k]);
    }
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    try {
      const r = await api.register(f);
      setState(r.state);
      sel.id = sel.flash = r.result.id;
      toast(`${titleCase(r.result.name)} is registered.`, "ok");
      location.hash = "#/monsters";
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    } finally { button.disabled = false; }
  });
}

/* ------------------------------------------------------------ 2. View all */
export function viewMonsters(root) {
  if (!store.monsters.length) { root.innerHTML = emptyState(); return; }
  root.innerHTML = `<div class="grid">${store.monsters.map((m) => `
    <a class="mcard ${m.id === sel.flash ? "flash" : ""}" href="#/examine/${esc(m.id)}">
      <div class="pod-wrap">${pod(m)}</div>
      <h2 class="mname">${esc(titleCase(m.name))}</h2>
      <p class="msub">${esc(m.species)} <span class="plate">Dim ${esc(m.dimension)}</span></p>
      <div class="stats mini">${statBar("health", m.health)}${statBar("energy", m.energy)}${statBar("hunger", m.hunger)}</div>
      <p class="mood">${esc(m.mood)}</p>
    </a>`).join("")}</div>`;
  sel.flash = null;
}

/* ---------------------------------------------------------------- 3. Feed */
export function viewFeed(root, ctx) {
  care(root, ctx, {
    panel: (m) => `
      <h3>Feed ${esc(titleCase(m.name))}</h3>
      <p>Food in stock: <b id="stock">${store.inventory.food}</b></p>
      <div class="chips" role="group" aria-label="Quick amounts">
        ${[5, 10, 25, 50].map((n) => `<button type="button" class="chip btn-chip" data-n="${n}">${n}</button>`).join("")}
      </div>
      <label>Amount of food<input id="amount" type="number" min="1" value="10"></label>
      <p class="hint">Every 5 units lowers hunger by 1. Above 80 hunger, a monster may turn the food down, and nothing is used.</p>
      <button id="go" class="btn primary">Feed</button>
      <div id="out" class="result" aria-live="polite"></div>`,
    wire(root, m) {
      const amount = root.querySelector("#amount"), out = root.querySelector("#out");
      root.querySelector(".chips").addEventListener("click", (e) => {
        const b = e.target.closest("[data-n]"); if (b) amount.value = b.dataset.n;
      });
      const art = () => root.querySelector(".stage .art");
      root.querySelector("#go").addEventListener("click", (e) => run(e.currentTarget, out, async () => {
        const r = await api.feed(m.id, Number(amount.value));
        setState(r.state);
        const res = r.result;
        root.querySelector("#stock").textContent = store.inventory.food;
        if (res.accepted) {
          burst(root.querySelector(".pod-wrap"), ["🍖", "🍎", "🥕", "🍗"], { kind: "drop", count: 6 });
          play(art(), "is-eating", 2700);
          const b = res.before;
          setStats(root.querySelector(".stage"), res.monster);
          showResult(out, `${res.food_used} units eaten. ${delta("Hunger", b.hunger, res.monster.hunger)}, ${delta("energy", b.energy, res.monster.energy)}.`);
        } else {
          play(art(), "is-refusing", 900);
          showResult(out, `${esc(titleCase(m.name))} turned the food down. Hunger is above 80. Try again; nothing was used.`, "warn");
        }
      }));
    },
  });
}

/* --------------------------------------------------------------- 4. Train */
export function viewTrain(root, ctx) {
  care(root, ctx, {
    panel: (m) => `
      <h3>Train ${esc(titleCase(m.name))}</h3>
      <p>Training chips in stock: <b id="stock">${store.inventory.training_chips}</b></p>
      <p class="hint">One chip per session. Each session adds 5 strength and 5 intelligence.</p>
      <button id="go" class="btn primary">Train</button>
      <div id="out" class="result" aria-live="polite"></div>`,
    wire(root, m) {
      const out = root.querySelector("#out");
      root.querySelector("#go").addEventListener("click", (e) => run(e.currentTarget, out, async () => {
        const r = await api.train(m.id);
        setState(r.state);
        const res = r.result;
        root.querySelector("#stock").textContent = store.inventory.training_chips;
        burst(root.querySelector(".pod-wrap"), ["💪", "+5", "✦", "🧠"], { count: 6 });
        play(root.querySelector(".stage .art"), "is-training", 2100);
        setStats(root.querySelector(".stage"), res.monster);
        showResult(out, `Trained. ${delta("Strength", res.before.strength, res.monster.strength)} (+5), ${delta("intelligence", res.before.intelligence, res.monster.intelligence)} (+5).`);
      }));
    },
  });
}

/* ------------------------------------------------------------- 5. Examine */
export function viewExamine(root, ctx) {
  care(root, ctx, {
    panel: (m) => `
      <h3>Abilities</h3>
      <div class="chips">${abilityChips(m)}</div>
      <h3>Skin</h3>
      <div class="skinrow" role="radiogroup" aria-label="Skin">
        ${SKINS.map((s) => `<button type="button" role="radio" class="skinpick" data-skin="${s}" aria-checked="${m.skin === s}">
          ${monsterArt(m, { skin: s })}<span>${s[0].toUpperCase() + s.slice(1)}</span></button>`).join("")}
      </div>
      <h3>Treatment</h3>
      <p class="hint">Below 20 health: 5 medicine for +10 health (${store.inventory.medicine} in stock).
        Below 20 energy: 2 energy cells for +4 energy (${store.inventory.energy_cells} in stock).</p>
      <button id="go" class="btn primary">Heal ${esc(titleCase(m.name))}</button>
      <div id="out" class="result" aria-live="polite"></div>`,
    wire(root, m, ctx) {
      const out = root.querySelector("#out");
      root.querySelector(".skinrow").addEventListener("click", async (e) => {
        const b = e.target.closest(".skinpick");
        if (!b || b.getAttribute("aria-checked") === "true") return;
        try {
          const r = await api.skin(m.id, b.dataset.skin);
          setState(r.state);
          ctx.rerender();
        } catch (ex) { showResult(out, esc(ex.message), "error"); }
      });
      root.querySelector("#go").addEventListener("click", (e) => run(e.currentTarget, out, async () => {
        const r = await api.heal(m.id);
        setState(r.state);
        const res = r.result;
        if (res.action === "health" || res.action === "energy") {
          burst(root.querySelector(".pod-wrap"), ["✚", "✦", "✚"], { count: 6 });
          play(root.querySelector(".stage .art"), "is-healing", 1500);
          setStats(root.querySelector(".stage"), res.monster);
          showResult(out, esc(res.message));
        } else {
          showResult(out, esc(res.message), "info");
        }
      }));
    },
  });
}

/* ----------------------------------------------------------- 7. Inventory */
export function viewInventory(root) {
  root.innerHTML = `<div class="vials">${Object.entries(ITEMS).map(([key, it]) => {
    const n = store.inventory[key] ?? 0;
    const pct = Math.max(0, Math.min(100, n));
    return `<article class="vial ${n < 10 ? "low" : ""}">
      <div class="tube" role="img" aria-label="${it.label}: ${n} units"><i style="--fill:${pct}%"></i></div>
      <div><h2>${it.label}</h2><p class="count"><b>${n}</b> units${n < 10 ? ` <span class="plate warn">running low</span>` : ""}</p>
      <p class="hint">${it.note}</p></div></article>`;
  }).join("")}</div>`;
}

/* -------------------------------------------------------------- 8. Search */
export function viewSearch(root) {
  root.innerHTML = `
    <form class="searchbar" role="search" onsubmit="return false">
      <label class="grow">Search by name, species, dimension, mood or ability
        <input id="q" type="search" placeholder="e.g. slime, 7B, curious, teleportation" autocomplete="off"></label>
      <label>Minimum intelligence<input id="minint" type="number" min="0" placeholder="any"></label>
    </form>
    <p id="count" class="muted" aria-live="polite"></p>
    <div id="results" class="results"></div>`;
  const q = root.querySelector("#q"), min = root.querySelector("#minint");
  const box = root.querySelector("#results"), count = root.querySelector("#count");
  let timer, seq = 0;
  const run = async () => {
    const mine = ++seq;
    try {
      const { monsters } = await api.search(q.value, min.value);
      if (mine !== seq) return;
      count.textContent = `${monsters.length} of ${store.monsters.length} monsters match.`;
      box.innerHTML = monsters.length ? monsters.map((m) => `
        <a class="row" href="#/examine/${esc(m.id)}">
          ${monsterArt(m)}
          <div><b>${esc(titleCase(m.name))}</b> <span class="muted">${esc(m.id)}</span>
            <p>${esc(m.species)}, dimension ${esc(m.dimension)}, ${esc(m.mood.toLowerCase())}</p>
            <p class="muted">${esc(m.abilities.join(", ") || "No abilities")}</p></div>
          <dl class="mini-nums"><div><dt>Intelligence</dt><dd>${m.intelligence}</dd></div><div><dt>Strength</dt><dd>${m.strength}</dd></div></dl>
        </a>`).join("") : `<div class="empty"><p>No monster matches. Try fewer words or a lower intelligence.</p></div>`;
    } catch (e) { box.innerHTML = `<p class="result error">${esc(e.message)}</p>`; }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(run, 150); };
  q.addEventListener("input", later); min.addEventListener("input", later);
  run();
}

/* ---------------------------------------------------------- 9. Save / load */
export async function viewSaves(root, ctx) {
  const { save, autosave } = await api.saves();
  const line = (s) => `${s.monsters} ${s.monsters === 1 ? "monster" : "monsters"} found. ${s.food} food units found. Day ${s.day}.`;
  root.innerHTML = `
  <div class="savegrid">
    <article class="panel">
      <h3>Saved center</h3>
      ${save.exists ? `<p class="bigline">${line(save)}</p><p class="muted">Saved ${esc(when(save.saved_at))}</p>` : `<p class="muted">Nothing saved yet.</p>`}
      <div class="btnrow">
        <button id="save" class="btn primary">Save center</button>
        <button id="load" class="btn" ${save.exists ? "" : "disabled"}>Load saved center</button>
      </div>
    </article>
    <article class="panel">
      <h3>Autosave</h3>
      ${autosave.exists ? `<p class="bigline">${line(autosave)}</p><p class="muted">Updated ${esc(when(autosave.saved_at))}</p>` : `<p class="muted">Nothing yet.</p>`}
      <p class="hint">Every change is autosaved, and the center reopens where you left it.</p>
    </article>
    <article class="panel danger">
      <h3>Start over</h3>
      <p class="hint">Brings back the five original monsters, a full inventory and day 1. Your saved center stays on disk until you save again.</p>
      <button id="reset" class="btn warn">Start a new game</button>
    </article>
  </div><div id="out" class="result" aria-live="polite"></div>`;
  const out = root.querySelector("#out");
  const act = (id, fn, msg) => root.querySelector("#" + id).addEventListener("click", (e) => run(e.currentTarget, out, async () => {
    if (id === "reset" && !(await confirmDialog("Start a new game? The current center will be replaced."))) return;
    const r = await fn();
    setState(r.state);
    toast(msg, "ok");
    ctx.rerender();
  }));
  act("save", api.save, "Your center is saved.");
  act("load", api.load, "Saved center loaded.");
  act("reset", api.reset, "A new game has begun.");
}

export function confirmDialog(message) {
  const dlg = document.getElementById("confirm");
  dlg.querySelector("p").textContent = message;
  return new Promise((resolve) => {
    dlg.returnValue = "";
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "yes"), { once: true });
    dlg.showModal();
  });
}

/* ---------------------------------------------------------------- 10. Exit */
export function viewExit(root, ctx) {
  const some = store.monsters.slice(0, 5);
  root.innerHTML = `<div class="goodbye">
    <div class="wavers">${some.map((m) => monsterArt(m, { cls: "is-winner" })).join("")}</div>
    <h2>Leaving already?</h2>
    <p>Your center is autosaved. Everyone will be here when you get back.</p>
    <div class="btnrow center">
      <button id="bye" class="btn primary">Save and close the center</button>
      <a class="btn ghost" href="#/monsters">Stay</a>
    </div></div>`;
  root.querySelector("#bye").addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try { await api.save(); } catch { /* autosave still holds the state */ }
    document.body.classList.add("closed");
    root.innerHTML = `<div class="goodbye closed-msg"><h2>The center is closed.</h2>
      <p>Everything is saved. You can close this tab.</p>
      <button class="btn" id="reopen">Reopen the center</button></div>`;
    root.querySelector("#reopen").addEventListener("click", () => { document.body.classList.remove("closed"); location.hash = "#/monsters"; });
  });
}
