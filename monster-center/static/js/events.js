// "New day": the strange event that hits one monster, played as a short scene.
import { monsterArt } from "./art.js";
import { burst, esc, play, sleep, titleCase } from "./ui.js";

const HEADLINES = {
  escape: "A monster escaped",
  duplication: "A monster duplicated itself",
  energy_loss: "The energy drained away",
  evolution: "A monster evolved",
  invisibility: "A monster turned invisible",
  time_loop: "Time looped",
};

const LABELS = { energy: "Energy", strength: "Strength", intelligence: "Intelligence" };

export async function playEvent(res) {
  const dlg = document.getElementById("event");
  const name = titleCase(res.monster.name);
  const subject = res.monster_after || res.monster;
  const changes = Object.entries(res.changes || {})
    .map(([k, [a, b]]) => `<li>${LABELS[k]} <b>${a}</b> → <b>${b}</b></li>`).join("");
  const extra = res.event === "invisibility" ? `<li>New ability: <b>Invisibility</b></li>` : "";
  const copy = res.new_monster;

  dlg.innerHTML = `
    <div class="event-card ev-${res.event}">
      <p class="ev-day">Day ${res.day}</p>
      <h2>${HEADLINES[res.event]}</h2>
      <div class="ev-stage ${copy ? "two" : ""}">
        <div class="ev-slot" id="evA">${monsterArt(subject)}</div>
        ${copy ? `<div class="ev-slot" id="evB" style="visibility:hidden">${monsterArt(copy)}</div>` : ""}
      </div>
      <p class="ev-msg" id="evMsg" aria-live="polite"></p>
      <ul class="ev-changes" id="evList"></ul>
      <form method="dialog"><button class="btn primary" id="evClose" disabled>Continue</button></form>
    </div>`;
  const closed = new Promise((resolve) => dlg.addEventListener("close", resolve, { once: true }));
  dlg.showModal();

  const slotA = dlg.querySelector("#evA"), artA = slotA.querySelector(".art");
  slotA.style.position = "relative";
  await sleep(450);

  switch (res.event) {
    case "escape":
      await play(artA, "is-escaping", 1300);
      artA.style.visibility = "hidden";
      break;
    case "duplication": {
      const slotB = dlg.querySelector("#evB");
      slotB.style.visibility = "visible";
      slotB.querySelector(".art").classList.add("is-split");
      burst(slotB, ["✦", "🧬", "✦"], { count: 5 });
      await sleep(900);
      break;
    }
    case "energy_loss":
      artA.classList.add("is-drained");
      burst(slotA, ["⚡", "·", "⚡"], { count: 4 });
      await sleep(1200);
      break;
    case "evolution":
      artA.classList.add("is-evolving");
      burst(slotA, ["✦", "⬆", "✦"], { count: 7 });
      await sleep(1500);
      break;
    case "invisibility":
      artA.classList.add("is-invisible");
      await sleep(1100);
      artA.classList.remove("is-invisible");
      await sleep(500);
      break;
    case "time_loop":
      burst(slotA, ["⏳", "🕰", "⌛"], { count: 5 });
      await play(artA, "is-glitching", 1500);
      break;
  }

  dlg.querySelector("#evMsg").textContent = res.message.charAt(0).toUpperCase() + res.message.slice(1);
  dlg.querySelector("#evList").innerHTML = changes + extra;
  const close = dlg.querySelector("#evClose");
  close.disabled = false;
  close.focus();
  await closed;
  dlg.innerHTML = "";
}
