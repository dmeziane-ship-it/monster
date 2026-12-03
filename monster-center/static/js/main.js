// Router, rail menu and the top bar.
import { api } from "./api.js";
import { setState, onState, store } from "./store.js";
import { esc, toast } from "./ui.js";
import {
  viewExamine, viewExit, viewFeed, viewInventory, viewMonsters,
  viewRegister, viewSaves, viewSearch, viewTrain,
} from "./views.js";
import { viewBattle } from "./battle.js";
import { playEvent } from "./events.js";

const ROUTES = {
  register:  { n: 1,  menu: "Register a monster", title: "Register a monster", about: "Give a new arrival a name, a home dimension and a starting condition.", view: viewRegister },
  monsters:  { n: 2,  menu: "View all monsters", title: "All monsters", about: "Everyone currently living in the center.", view: viewMonsters },
  feed:      { n: 3,  menu: "Feed a monster", title: "Feed a monster", about: "Spend food to bring hunger down and energy up.", view: viewFeed },
  train:     { n: 4,  menu: "Train a monster", title: "Train a monster", about: "One training chip buys +5 strength and +5 intelligence.", view: viewTrain },
  examine:   { n: 5,  menu: "Examine monster", title: "Examine a monster", about: "Check the full condition, change its skin, and heal it when it needs it.", view: viewExamine },
  battle:    { n: 6,  menu: "Monster battle", title: "Monster battle", about: "Pick two monsters and see who comes out on top.", view: viewBattle },
  inventory: { n: 7,  menu: "View inventory", title: "Inventory", about: "What the center has in stock.", view: viewInventory },
  search:    { n: 8,  menu: "Search monsters", title: "Search monsters", about: "Find monsters by what you know about them.", view: viewSearch },
  saves:     { n: 9,  menu: "Save / load center", title: "Save and load", about: "Keep the center as it is, or go back to a saved one.", view: viewSaves },
  exit:      { n: 10, menu: "Exit", title: "Exit", about: "Close the center for now.", view: viewExit },
};

const main = document.getElementById("view");
const nav = document.getElementById("nav");
let token = 0;

nav.innerHTML = Object.entries(ROUTES).map(([key, r]) =>
  `<a href="#/${key}" data-route="${key}"><span class="n">${r.n}</span>${r.menu}</a>`).join("");

function parse() {
  const [, key, param] = location.hash.split("/");
  return { key: ROUTES[key] ? key : "monsters", param: param ? decodeURIComponent(param) : null };
}

async function render() {
  if (!store.ready) return;
  const mine = ++token;
  const { key, param } = parse();
  const r = ROUTES[key];
  nav.querySelectorAll("a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.route === key));
  document.getElementById("title").textContent = r.title;
  document.getElementById("about").textContent = r.about;
  document.title = `${r.title} · Monster Center`;
  const ctx = { param, rerender: render };
  try {
    main.innerHTML = "";
    await r.view(main, ctx);
    if (mine === token) main.focus({ preventScroll: true });
  } catch (e) {
    if (mine === token) main.innerHTML = `<div class="empty"><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
  }
}

function renderTopbar() {
  document.getElementById("day").textContent = store.day;
  document.getElementById("stockline").innerHTML =
    `<span title="Food">🍖 <b>${store.inventory.food ?? 0}</b></span>
     <span title="Medicine">✚ <b>${store.inventory.medicine ?? 0}</b></span>
     <span title="Energy cells">⚡ <b>${store.inventory.energy_cells ?? 0}</b></span>
     <span title="Training chips">🎓 <b>${store.inventory.training_chips ?? 0}</b></span>`;
}
onState(renderTopbar);

document.getElementById("newday").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const { result, state } = await api.newDay();
    setState(state);
    await playEvent(result);
    await render();
  } catch (err) { toast(err.message, "error"); }
  finally { btn.disabled = false; }
});

// Number keys jump to the matching menu item (like the terminal menu).
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  if (document.querySelector("dialog[open]")) return;
  const n = e.key === "0" ? 10 : Number(e.key);
  const key = Object.keys(ROUTES).find((k) => ROUTES[k].n === n);
  if (key) location.hash = `#/${key}`;
});

window.addEventListener("hashchange", render);

(async function start() {
  try {
    setState(await api.state());
    if (!location.hash) location.hash = "#/monsters";
    await render();
  } catch (e) {
    main.innerHTML = `<div class="empty"><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
  }
})();
