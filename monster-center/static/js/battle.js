// 6. Monster battle: the server decides the winner with the original rule,
// the page plays it out as a duel.
import { api } from "./api.js";
import { monsterArt } from "./art.js";
import { monsterById, setState, store } from "./store.js";
import { burst, emptyState, esc, picker, sleep, titleCase } from "./ui.js";

const pick = { a: null, b: null };

const fighter = (m, side) => `
  <div class="fighter ${side}" id="f${side}">
    <div class="flip">${monsterArt(m)}</div>
    <h3 class="mname">${esc(titleCase(m.name))}</h3>
    <p class="msub">${esc(m.species)}</p>
    <dl class="mini-nums">
      <div><dt>Health</dt><dd>${m.health}</dd></div>
      <div><dt>Strength</dt><dd>${m.strength}</dd></div>
      <div><dt>Intelligence</dt><dd>${m.intelligence}</dd></div>
    </dl>
  </div>`;

export function viewBattle(root, ctx) {
  const ms = store.monsters;
  if (ms.length < 2) { root.innerHTML = emptyState("A battle needs two monsters."); return; }
  if (!monsterById(pick.a)) pick.a = ms[0].id;
  if (!monsterById(pick.b) || pick.b === pick.a) pick.b = ms.find((m) => m.id !== pick.a).id;
  const A = monsterById(pick.a), B = monsterById(pick.b);

  root.innerHTML = `
    <div class="duel-pick">
      <div><h3>First fighter</h3>${picker(ms, A.id, { group: "a", exclude: B.id })}</div>
      <div><h3>Second fighter</h3>${picker(ms, B.id, { group: "b", exclude: A.id })}</div>
    </div>
    <section class="arena" aria-label="Arena">
      ${fighter(A, "a")}
      <div class="vs" aria-hidden="true">VS</div>
      ${fighter(B, "b")}
    </section>
    <div class="meters" id="meters" hidden></div>
    <div id="verdict" class="verdict" aria-live="polite" hidden></div>
    <div class="btnrow center"><button id="go" class="btn primary">Start battle</button></div>`;

  root.querySelectorAll(".duel-pick .picker").forEach((el) => el.addEventListener("click", (e) => {
    const b = e.target.closest(".pick");
    if (!b || b.disabled) return;
    pick[el.dataset.group] = b.dataset.id;
    ctx.rerender();
  }));

  const go = root.querySelector("#go");
  go.addEventListener("click", async () => {
    go.disabled = true;
    try { await fight(root, A, B); go.textContent = "Battle again"; }
    catch (e) {
      const v = root.querySelector("#verdict");
      v.hidden = false; v.className = "verdict error"; v.textContent = e.message;
    } finally { go.disabled = false; }
  });
}

async function strike(attacker, defender, defenderBox) {
  attacker.classList.add("lunge-right");
  await sleep(260);
  defender.classList.add("is-hurt");
  burst(defenderBox, ["💥"], { count: 1 });
  await sleep(360);
  attacker.classList.remove("lunge-right");
  defender.classList.remove("is-hurt");
  await sleep(140);
}

async function fight(root, A, B) {
  const boxA = root.querySelector("#fa"), boxB = root.querySelector("#fb");
  const artA = boxA.querySelector(".art"), artB = boxB.querySelector(".art");
  const meters = root.querySelector("#meters"), verdict = root.querySelector("#verdict");
  [artA, artB].forEach((a) => a.classList.remove("is-winner", "is-loser"));
  boxA.classList.remove("won"); boxB.classList.remove("won");
  meters.hidden = verdict.hidden = true;

  const { result: res, state } = await api.battle(A.id, B.id);
  setState(state);

  await sleep(250);
  await strike(artA, artB, boxB);
  await strike(artB, artA, boxA);
  await strike(artA, artB, boxB);
  await strike(artB, artA, boxA);

  const top = Math.max(res.power_a, res.power_b, 1);
  meters.hidden = false;
  meters.innerHTML = `
    <p class="muted">Average of health, strength and intelligence</p>
    ${[[A, res.power_a], [B, res.power_b]].map(([m, p]) => `
      <div class="meter"><span>${esc(titleCase(m.name))}</span>
      <div class="bar lvl-good" style="--v:0" data-to="${(p / top) * 100}"><i></i></div><b>${p}</b></div>`).join("")}`;
  await sleep(60);
  meters.querySelectorAll(".bar").forEach((b) => b.style.setProperty("--v", b.dataset.to));
  await sleep(900);

  const aWon = res.winner === A.id;
  const [winArt, loseArt, winBox, w] = aWon ? [artA, artB, boxA, A] : [artB, artA, boxB, B];
  winArt.classList.add("is-winner");
  loseArt.classList.add("is-loser");
  winBox.classList.add("won");
  const why = res.method === "power"
    ? `Across health, strength and intelligence they differ by ${res.gap} points on average. That is more than 15, so the higher average wins.`
    : `Across health, strength and intelligence they differ by only ${res.gap} points on average (15 or less), so a coin flip decided.`;
  verdict.className = "verdict";
  verdict.hidden = false;
  verdict.innerHTML = `<h2>${esc(titleCase(w.name))} wins</h2><p>${why}</p>`;
}
