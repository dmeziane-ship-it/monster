// Monster art: original animated SVG creatures.
// Five hand-drawn species + a generator for anything you register.
// Colours come from CSS variables so every monster can wear four skins.

export const SKINS = ["default", "neon", "shadow", "golden"];

const SKIN_PALETTES = {
  neon:   { c1: "#12e5c6", c2: "#c9fff5", c3: "#ff3dcb", c4: "#06223d", eye: "#ff3dcb", glow: "#12e5c6" },
  shadow: { c1: "#40376a", c2: "#6a5f9c", c3: "#a98bff", c4: "#0c0818", eye: "#ffe45c", glow: "#7a5cff" },
  golden: { c1: "#f4c23d", c2: "#fff3b8", c3: "#c98512", c4: "#4f3204", eye: "#4f3204", glow: "#ffd34d" },
};

const SPECIES = {
  hamster: { match: /hamster|rodent|mouse|rat/i,
    palette: { c1: "#ffb36b", c2: "#fff0da", c3: "#7b5cff", c4: "#3a2352", eye: "#3a2352", glow: "#7b5cff" } },
  alien:   { match: /alien|martian|visitor/i,
    palette: { c1: "#7fe3ab", c2: "#cdf7df", c3: "#ff5ea8", c4: "#143a2d", eye: "#0b1020", glow: "#ff5ea8" } },
  frog:    { match: /amphib|frog|toad|newt/i,
    palette: { c1: "#6fd16a", c2: "#f4ffc9", c3: "#ffb703", c4: "#1b4332", eye: "#ffb703", glow: "#ffb703" } },
  slime:   { match: /slime|jelly|ooze|blob/i,
    palette: { c1: "#ff7ccf", c2: "#ffd3ef", c3: "#6feaff", c4: "#6f1a55", eye: "#3d0a2e", glow: "#ff7ccf" } },
  bird:    { match: /bird|rooster|chicken|hen|owl|raven/i,
    palette: { c1: "#2f3478", c2: "#5a66cf", c3: "#ff4d6d", c4: "#0b0d2c", eye: "#ffe066", glow: "#8f9bff" } },
};

const escAttr = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function speciesKey(species = "") {
  for (const [key, def] of Object.entries(SPECIES)) if (def.match.test(species)) return key;
  return "generic";
}

function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h;
}

// A duplicated monster (name_copy, name_copy2...) must look exactly like the original.
const lookKey = (m) => String(m.name).replace(/_copy\d*$/, "");

function genericPalette(monster) {
  const h = hash(monster.species + "|" + lookKey(monster));
  const s = monster.species.toLowerCase();
  let hue = h % 360;
  if (/fire|flame|lava|magma/.test(s)) hue = 14;
  else if (/ice|frost|snow/.test(s)) hue = 195;
  else if (/plant|flora|tree|moss/.test(s)) hue = 115;
  else if (/robot|machine|android|cyber/.test(s))
    return { c1: "#a9b4c6", c2: "#e3e9f2", c3: "#ff9f1c", c4: "#1f2937", eye: "#ff9f1c", glow: "#ff9f1c" };
  return {
    c1: `hsl(${hue} 72% 62%)`, c2: `hsl(${hue} 85% 90%)`,
    c3: `hsl(${(hue + 160) % 360} 88% 58%)`, c4: `hsl(${hue} 50% 18%)`,
    eye: `hsl(${hue} 50% 14%)`, glow: `hsl(${hue} 90% 60%)`,
  };
}

export function paletteFor(monster, skin) {
  const key = speciesKey(monster.species);
  const base = key === "generic" ? genericPalette(monster) : SPECIES[key].palette;
  return SKIN_PALETTES[skin] || base;
}

// ---------------------------------------------------------------- helpers
const S = `stroke="var(--c4)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (cx, cy, r, iris = "var(--eye)") => `
  <g class="eye"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" ${S}/>
  <circle cx="${cx}" cy="${cy + r * 0.1}" r="${r * 0.58}" fill="${iris}"/>
  <circle cx="${cx - r * 0.25}" cy="${cy - r * 0.25}" r="${r * 0.22}" fill="#fff"/></g>`;
const star = (x, y, s, cls = "sparkle", delay = 0) => `
  <path class="${cls}" style="animation-delay:${delay}s" d="M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z" fill="var(--c3)"/>`;
const shine = (cx, cy, rx, ry, rot = -25) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity=".35"/>`;

// ------------------------------------------------------- Quantum Hamster
function hamster() {
  return `
  <ellipse class="ring" cx="100" cy="118" rx="92" ry="26" fill="none" stroke="var(--c3)" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>
  <ellipse class="ring ring2" cx="100" cy="118" rx="26" ry="92" fill="none" stroke="var(--c3)" stroke-width="2.5" stroke-dasharray="2 10" stroke-linecap="round" opacity=".7"/>
  <g class="m-body">
    <g class="ear"><circle cx="56" cy="64" r="21" fill="var(--c1)" ${S}/><circle cx="56" cy="65" r="11" fill="#ff9db8"/></g>
    <g class="ear ear-r"><circle cx="144" cy="64" r="21" fill="var(--c1)" ${S}/><circle cx="144" cy="65" r="11" fill="#ff9db8"/></g>
    <ellipse cx="68" cy="172" rx="17" ry="9" fill="var(--c1)" ${S}/>
    <ellipse cx="132" cy="172" rx="17" ry="9" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="116" rx="64" ry="58" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="142" rx="38" ry="28" fill="var(--c2)"/>
    ${shine(70, 84, 14, 7)}
    <circle cx="60" cy="122" r="13" fill="#ff9db8" opacity=".55"/><circle cx="140" cy="122" r="13" fill="#ff9db8" opacity=".55"/>
    <g class="eyes">${eye(78, 106, 10)}${eye(122, 106, 10)}</g>
    <ellipse cx="100" cy="120" rx="6" ry="4.5" fill="#ff6f91" ${S}/>
    <g class="mouth-closed"><path d="M90 130 Q95 137 100 130 Q105 137 110 130" fill="none" ${S}/>
      <rect x="95" y="133" width="4.6" height="7" rx="1.5" fill="#fff" stroke="var(--c4)" stroke-width="2"/><rect x="100.6" y="133" width="4.6" height="7" rx="1.5" fill="#fff" stroke="var(--c4)" stroke-width="2"/></g>
    <g class="mouth-open"><ellipse cx="100" cy="134" rx="11" ry="9" fill="#7a2441" ${S}/><rect x="94.5" y="125" width="5" height="7" rx="1.5" fill="#fff" stroke="var(--c4)" stroke-width="2"/><rect x="100.5" y="125" width="5" height="7" rx="1.5" fill="#fff" stroke="var(--c4)" stroke-width="2"/></g>
    <g stroke="var(--c4)" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M52 126 L26 120"/><path d="M52 132 L28 138"/><path d="M148 126 L174 120"/><path d="M148 132 L172 138"/></g>
    <g class="arm"><ellipse cx="50" cy="152" rx="10" ry="14" transform="rotate(20 50 152)" fill="var(--c1)" ${S}/></g>
    <g class="arm arm-r"><ellipse cx="150" cy="152" rx="10" ry="14" transform="rotate(-20 150 152)" fill="var(--c1)" ${S}/></g>
  </g>
  ${star(28, 66, 7, "sparkle", 0)}${star(176, 84, 6, "sparkle", .7)}${star(36, 156, 5, "sparkle", 1.3)}${star(168, 36, 5, "sparkle", 1.9)}`;
}

// ------------------------------------------------------------------ Alien
function alien() {
  return `
  <g class="m-body">
    <g class="antenna"><path d="M84 34 Q70 14 62 8" fill="none" ${S}/><circle class="bulb" cx="62" cy="8" r="7" fill="var(--c3)" ${S}/></g>
    <g class="antenna antenna-r"><path d="M116 34 Q130 14 138 8" fill="none" ${S}/><circle class="bulb" cx="138" cy="8" r="7" fill="var(--c3)" ${S}/></g>
    <path d="M70 120 Q100 104 130 120 L124 170 Q100 180 76 170 Z" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="146" rx="16" ry="18" fill="var(--c2)" opacity=".8"/>
    <path class="drip" d="M82 172 Q82 190 87 190 Q92 190 92 172 Z" fill="var(--c1)" ${S}/>
    <path class="drip d2" d="M104 175 Q104 195 109 195 Q114 195 114 175 Z" fill="var(--c1)" ${S}/>
    <path class="drip d3" d="M118 168 Q118 184 122 184 Q126 184 126 168 Z" fill="var(--c1)" ${S}/>
    <g class="arm"><path d="M72 126 Q50 140 52 162" fill="none" stroke="var(--c4)" stroke-width="12" stroke-linecap="round"/><path d="M72 126 Q50 140 52 162" fill="none" stroke="var(--c1)" stroke-width="6" stroke-linecap="round"/>
      <circle cx="46" cy="166" r="5" fill="var(--c1)" ${S}/><circle cx="54" cy="168" r="5" fill="var(--c1)" ${S}/><circle cx="60" cy="163" r="5" fill="var(--c1)" ${S}/></g>
    <g class="arm arm-r"><path d="M128 126 Q150 140 148 162" fill="none" stroke="var(--c4)" stroke-width="12" stroke-linecap="round"/><path d="M128 126 Q150 140 148 162" fill="none" stroke="var(--c1)" stroke-width="6" stroke-linecap="round"/>
      <circle cx="154" cy="166" r="5" fill="var(--c1)" ${S}/><circle cx="146" cy="168" r="5" fill="var(--c1)" ${S}/><circle cx="140" cy="163" r="5" fill="var(--c1)" ${S}/></g>
    <path d="M100 24 Q152 26 150 82 Q148 124 100 128 Q52 124 50 82 Q48 26 100 24 Z" fill="var(--c1)" ${S}/>
    ${shine(76, 50, 14, 7, -35)}
    <g class="eyes"><path d="M56 78 Q72 60 94 88 Q70 104 56 78 Z" fill="var(--eye)" ${S}/><path d="M144 78 Q128 60 106 88 Q130 104 144 78 Z" fill="var(--eye)" ${S}/>
      <ellipse cx="74" cy="78" rx="5" ry="3" fill="#fff" transform="rotate(-30 74 78)"/><ellipse cx="126" cy="78" rx="5" ry="3" fill="#fff" transform="rotate(30 126 78)"/></g>
    <g class="mouth-closed"><path d="M90 108 Q100 114 110 108" fill="none" ${S}/></g>
    <g class="mouth-open"><ellipse cx="100" cy="110" rx="9" ry="8" fill="#3a0f24" ${S}/></g>
    <path class="drip d2" d="M62 108 Q62 120 66 120 Q70 120 70 108 Z" fill="var(--c1)" ${S}/>
  </g>
  ${star(30, 60, 6, "sparkle", .3)}${star(172, 100, 7, "sparkle", 1)}`;
}

// ----------------------------------------------- Temporal Amphibian (frog)
function clockEye(cx, cy) {
  const ticks = [0, 90, 180, 270].map(a => `<line x1="${cx}" y1="${cy - 13}" x2="${cx}" y2="${cy - 10}" transform="rotate(${a} ${cx} ${cy})" stroke="var(--c4)" stroke-width="2"/>`).join("");
  return `<g class="eye"><circle cx="${cx}" cy="${cy}" r="21" fill="var(--c1)" ${S}/>
    <circle cx="${cx}" cy="${cy}" r="15.5" fill="#fffbe6" ${S}/>${ticks}
    <line class="hand-min" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 11}" stroke="var(--eye)" stroke-width="3" stroke-linecap="round"/>
    <line class="hand-hr" x1="${cx}" y1="${cy}" x2="${cx + 6}" y2="${cy}" stroke="var(--c4)" stroke-width="3" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="2.5" fill="var(--c4)"/></g>`;
}
function frog() {
  return `
  <circle class="ring" cx="100" cy="112" r="92" fill="none" stroke="var(--c3)" stroke-width="2.5" stroke-dasharray="1 12" stroke-linecap="round" opacity=".8"/>
  <g class="m-body">
    <ellipse cx="46" cy="154" rx="30" ry="22" transform="rotate(-18 46 154)" fill="var(--c1)" ${S}/>
    <ellipse cx="154" cy="154" rx="30" ry="22" transform="rotate(18 154 154)" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="136" rx="64" ry="46" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="150" rx="42" ry="30" fill="var(--c2)"/>
    <ellipse cx="68" cy="176" rx="16" ry="8" fill="var(--c1)" ${S}/><ellipse cx="132" cy="176" rx="16" ry="8" fill="var(--c1)" ${S}/>
    <ellipse cx="100" cy="98" rx="58" ry="38" fill="var(--c1)" ${S}/>
    ${shine(72, 86, 14, 6, -20)}
    <g class="eyes">${clockEye(66, 68)}${clockEye(134, 68)}</g>
    <g class="gear"><circle cx="100" cy="64" r="8" fill="var(--c3)" ${S}/><circle cx="100" cy="64" r="12" fill="none" stroke="var(--c3)" stroke-width="5" stroke-dasharray="4 4.7"/></g>
    <circle cx="90" cy="96" r="2.4" fill="var(--c4)"/><circle cx="110" cy="96" r="2.4" fill="var(--c4)"/>
    <g class="mouth-closed"><path d="M52 108 Q100 134 148 108" fill="none" ${S}/></g>
    <g class="mouth-open"><path d="M52 108 Q100 150 148 108 Q100 112 52 108 Z" fill="#7a2441" ${S}/><path class="tongue" d="M90 122 Q100 148 110 122 Z" fill="#ff7a8a" ${S}/></g>
    <circle cx="70" cy="128" r="9" fill="#ff9db8" opacity=".45"/><circle cx="130" cy="128" r="9" fill="#ff9db8" opacity=".45"/>
  </g>
  ${star(24, 100, 6, "sparkle", .2)}${star(178, 60, 6, "sparkle", 1.1)}`;
}

// --------------------------------------------------------- Adaptive Slime
function slime() {
  return `
  <ellipse cx="100" cy="176" rx="76" ry="10" fill="var(--c1)" opacity=".35"/>
  <g class="m-body wobble">
    <path d="M26 164 Q16 108 58 76 Q100 36 142 76 Q184 108 174 164 Q100 192 26 164 Z" fill="var(--c1)" ${S}/>
    <path d="M44 150 Q40 120 62 100" fill="none" stroke="var(--c2)" stroke-width="7" stroke-linecap="round" opacity=".6"/>
    ${shine(76, 84, 16, 8, -35)}
    <circle class="bubble" cx="140" cy="130" r="7" fill="var(--c2)" opacity=".7"/>
    <circle class="bubble b2" cx="152" cy="108" r="4" fill="var(--c2)" opacity=".7"/>
    <circle class="bubble b3" cx="52" cy="140" r="5" fill="var(--c2)" opacity=".7"/>
    <g class="eyes"><ellipse cx="78" cy="120" rx="11" ry="13" fill="#fff" ${S}/><ellipse cx="122" cy="120" rx="11" ry="13" fill="#fff" ${S}/>
      <circle cx="80" cy="123" r="6.5" fill="var(--eye)"/><circle cx="120" cy="123" r="6.5" fill="var(--eye)"/>
      <circle cx="82" cy="119" r="2.4" fill="#fff"/><circle cx="122" cy="119" r="2.4" fill="#fff"/></g>
    <circle cx="58" cy="140" r="8" fill="#fff" opacity=".35"/><circle cx="142" cy="140" r="8" fill="#fff" opacity=".35"/>
    <g class="mouth-closed"><path d="M90 144 Q100 154 110 144" fill="none" ${S}/></g>
    <g class="mouth-open"><ellipse cx="100" cy="148" rx="11" ry="10" fill="#5a1445" ${S}/></g>
  </g>
  ${star(28, 70, 7, "sparkle", 0)}${star(176, 74, 6, "sparkle", .8)}${star(160, 40, 5, "sparkle", 1.5)}`;
}

// ------------------------------------------------------------ Cosmic Bird
function bird() {
  const dots = [[78, 110, 2.6], [124, 104, 2], [96, 134, 3], [128, 140, 2.4], [70, 144, 2], [108, 118, 1.6], [90, 156, 1.8]]
    .map(([x, y, r], i) => `<circle class="twinkle" style="animation-delay:${i * .35}s" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join("");
  return `
  <g class="m-body">
    <g class="tail"><path d="M70 120 Q18 96 30 40 Q52 70 80 100 Z" fill="var(--c3)" ${S}/><path d="M72 128 Q14 124 14 76 Q44 92 80 112 Z" fill="var(--c2)" ${S}/>
      <path d="M130 120 Q182 96 170 40 Q148 70 120 100 Z" fill="var(--c3)" ${S}/><path d="M128 128 Q186 124 186 76 Q156 92 120 112 Z" fill="var(--c2)" ${S}/></g>
    <path d="M86 168 L84 186 M84 186 L74 190 M84 186 L84 192 M84 186 L94 190" fill="none" stroke="#ffb703" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M114 168 L116 186 M116 186 L106 190 M116 186 L116 192 M116 186 L126 190" fill="none" stroke="#ffb703" stroke-width="4.5" stroke-linecap="round"/>
    <ellipse cx="100" cy="124" rx="54" ry="52" fill="var(--c1)" ${S}/>
    ${dots}
    <g class="wing"><ellipse cx="52" cy="136" rx="14" ry="26" transform="rotate(14 52 136)" fill="var(--c2)" ${S}/></g>
    <g class="wing wing-r"><ellipse cx="148" cy="136" rx="14" ry="26" transform="rotate(-14 148 136)" fill="var(--c2)" ${S}/></g>
    <g class="comb"><circle cx="84" cy="34" r="10" fill="var(--c3)" ${S}/><circle cx="100" cy="26" r="12" fill="var(--c3)" ${S}/><circle cx="116" cy="34" r="10" fill="var(--c3)" ${S}/></g>
    <circle cx="100" cy="68" r="34" fill="var(--c1)" ${S}/>
    ${shine(86, 52, 10, 5, -30)}
    <ellipse cx="100" cy="100" rx="6" ry="11" fill="var(--c3)" ${S}/>
    <g class="eyes"><circle cx="86" cy="64" r="7.5" fill="var(--eye)" ${S}/><circle cx="114" cy="64" r="7.5" fill="var(--eye)" ${S}/>
      <rect x="85" y="58" width="2.6" height="12" rx="1.3" fill="var(--c4)"/><rect x="113" y="58" width="2.6" height="12" rx="1.3" fill="var(--c4)"/></g>
    <path d="M74 50 L96 60 M126 50 L104 60" stroke="var(--c4)" stroke-width="5" stroke-linecap="round"/>
    <g class="mouth-closed"><path d="M88 74 L112 74 L100 92 Z" fill="#ffb703" ${S}/></g>
    <g class="mouth-open"><path d="M88 94 L112 94 L100 104 Z" fill="#ffb703" ${S}/><path d="M88 70 L112 70 L100 80 Z" fill="#ffb703" ${S}/><ellipse cx="100" cy="84" rx="10" ry="6" fill="#3a0f24"/></g>
    <g class="scream" fill="none" stroke="var(--c3)" stroke-width="3" stroke-linecap="round"><path d="M70 80 Q58 84 56 96"/><path d="M130 80 Q142 84 144 96"/><path d="M60 72 Q44 80 42 100"/><path d="M140 72 Q156 80 158 100"/></g>
  </g>
  ${star(24, 150, 5, "sparkle", .4)}${star(178, 150, 6, "sparkle", 1.2)}`;
}

// -------------------------------------------- generated creature (new monsters)
function generic(monster) {
  const h = hash(monster.species + "|" + lookKey(monster));
  const s = monster.species.toLowerCase();
  const robot = /robot|machine|android|cyber/.test(s);
  const rx = 60 + (h >> 3) % 14, ry = 56 + (h >> 6) % 18;
  const eyes = 1 + (h >> 9) % 3, horns = (h >> 11) % 3;
  const mouthType = (h >> 14) % 3, spots = (h >> 16) % 2, tail = (h >> 17) % 2, ears = (h >> 18) % 2;
  const cy = 172 - ry - 6;
  const top = cy - ry;
  const body = robot
    ? `<rect x="${100 - rx}" y="${top}" width="${rx * 2}" height="${ry * 2}" rx="18" fill="var(--c1)" ${S}/>`
    : `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="var(--c1)" ${S}/>`;
  const hornSvg = [0, 1, 2].slice(0, horns).map(i => {
    const x = horns === 1 ? 100 : 100 + (i ? 1 : -1) * rx * 0.5;
    return `<path d="M${x - 11} ${top + 8} L${x} ${top - 22} L${x + 11} ${top + 8} Z" fill="var(--c3)" ${S}/>`;
  }).join("");
  const earSvg = ears && !horns ? [-1, 1].map(d => `<g class="ear ${d > 0 ? "ear-r" : ""}"><circle cx="${100 + d * rx * 0.72}" cy="${top + 12}" r="15" fill="var(--c1)" ${S}/><circle cx="${100 + d * rx * 0.72}" cy="${top + 13}" r="7" fill="var(--c3)" opacity=".8"/></g>`).join("") : "";
  const antenna = robot ? `<g class="antenna"><path d="M100 ${top} L100 ${top - 22}" ${S} fill="none"/><circle class="bulb" cx="100" cy="${top - 26}" r="7" fill="var(--c3)" ${S}/></g>` : "";
  const tailSvg = tail ? `<path class="tail" d="M${100 + rx - 6} ${cy + 14} Q${100 + rx + 34} ${cy + 6} ${100 + rx + 26} ${cy - 24}" fill="none" stroke="var(--c4)" stroke-width="11" stroke-linecap="round"/><path class="tail" d="M${100 + rx - 6} ${cy + 14} Q${100 + rx + 34} ${cy + 6} ${100 + rx + 26} ${cy - 24}" fill="none" stroke="var(--c1)" stroke-width="5" stroke-linecap="round"/>` : "";
  const eyeY = cy - ry * 0.18;
  const eyeSvg = eyes === 1 ? eye(100, eyeY, 16)
    : eyes === 2 ? eye(78, eyeY, 11) + eye(122, eyeY, 11)
    : eye(72, eyeY + 6, 9) + eye(128, eyeY + 6, 9) + eye(100, eyeY - 14, 9);
  const my = cy + ry * 0.38;
  const closed = mouthType === 0 ? `<path d="M86 ${my} Q100 ${my + 12} 114 ${my}" fill="none" ${S}/>`
    : mouthType === 1 ? `<path d="M84 ${my} L116 ${my}" fill="none" ${S}/><path d="M92 ${my} l4 8 l4 -8 M104 ${my} l4 8 l4 -8" fill="#fff" stroke="var(--c4)" stroke-width="2.5" stroke-linejoin="round"/>`
    : `<ellipse cx="100" cy="${my + 3}" rx="6" ry="5" fill="var(--c4)"/>`;
  const spotSvg = spots ? [[70, cy + 6, 7], [128, cy + 18, 9], [112, cy - ry * .55, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--c3)" opacity=".45"/>`).join("") : "";
  return `
  <g class="m-body">
    ${tailSvg}${earSvg}${hornSvg}${antenna}
    <ellipse cx="${100 - rx * 0.5}" cy="176" rx="17" ry="9" fill="var(--c1)" ${S}/><ellipse cx="${100 + rx * 0.5}" cy="176" rx="17" ry="9" fill="var(--c1)" ${S}/>
    ${body}
    <ellipse cx="100" cy="${cy + ry * 0.55}" rx="${rx * 0.55}" ry="${ry * 0.4}" fill="var(--c2)" opacity=".85"/>
    ${spotSvg}${shine(100 - rx * 0.45, top + 22, 13, 6)}
    <g class="eyes">${eyeSvg}</g>
    <g class="mouth-closed">${closed}</g>
    <g class="mouth-open"><ellipse cx="100" cy="${my + 4}" rx="12" ry="10" fill="#4a0f2c" ${S}/></g>
    <g class="arm"><ellipse cx="${100 - rx - 2}" cy="${cy + 14}" rx="10" ry="15" transform="rotate(18 ${100 - rx - 2} ${cy + 14})" fill="var(--c1)" ${S}/></g>
    <g class="arm arm-r"><ellipse cx="${100 + rx + 2}" cy="${cy + 14}" rx="10" ry="15" transform="rotate(-18 ${100 + rx + 2} ${cy + 14})" fill="var(--c1)" ${S}/></g>
  </g>
  ${star(26, 60, 6, "sparkle", .3)}${star(176, 70, 5, "sparkle", 1.1)}`;
}

const DRAW = { hamster, alien, frog, slime, bird };

/** SVG markup for one monster, in the given skin (defaults to monster.skin). */
export function monsterSVG(monster, skin = monster.skin || "default") {
  const key = speciesKey(monster.species);
  const p = paletteFor(monster, skin);
  const style = `--c1:${p.c1};--c2:${p.c2};--c3:${p.c3};--c4:${p.c4};--eye:${p.eye};--glow:${p.glow}`;
  const inner = key === "generic" ? generic(monster) : DRAW[key]();
  const delay = -((hash(monster.id || monster.name) % 30) / 10);
  return `<svg class="mon mon-${key}" viewBox="0 0 200 200" style="${style};--phase:${delay}s" role="img" aria-label="${escAttr(monster.species)} named ${escAttr(monster.name)}">
    <ellipse class="ground" cx="100" cy="186" rx="58" ry="7" fill="var(--c4)" opacity=".22"/>${inner}</svg>`;
}

/** The wrapper that animation classes (is-eating, is-hurt, ...) are set on. */
export function monsterArt(monster, { skin = monster.skin || "default", cls = "" } = {}) {
  return `<div class="art skin-${escAttr(skin)} ${escAttr(cls)}" data-monster="${escAttr(monster.id)}">${monsterSVG(monster, skin)}</div>`;
}
