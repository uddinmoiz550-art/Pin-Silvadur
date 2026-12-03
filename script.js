/* ===== EDIT THESE TO ADJUST POSITIONS (the picture uses a 1600 x 1199 grid) ===== */
const CONFIG = {
  routeA: "M328 635 L825 855",                                                        // entrance -> walkway beside Bed 2
  routeE: "M825 855 C845 800 880 745 885 690 C890 640 890 590 868 552 S822 516 800 510", // walkway -> Bed 2
  dest2: { x: 798, y: 510 },    // tip of the Bed 2 pin
  focus2: { x: 780, y: 650 },
  zoom: 1.8, zoomPhone: 1.35
};
/* Tip: add ?debug=1 to the page link, then click the picture to see x,y coordinates. */

const $ = id => document.getElementById(id);
const stage = $("stage"), inner = $("inner"), status = $("status");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let token = 0, view = 0;                        // view: 0 full, 1 Bed 2
const wait = ms => new Promise(r => setTimeout(r, reduce ? 10 : ms));
const say = t => status.textContent = t;
const Z = () => stage.clientWidth < 600 ? CONFIG.zoomPhone : CONFIG.zoom;
const LABEL = ["⤡ Zoom to Bed 2", "⤢ Full view"];

function mk(id, d) {
  const route = $("route" + id), base = $("base" + id), flow = $("flow" + id);
  [route, base, flow].forEach(p => p.setAttribute("d", d));
  const len = route.getTotalLength(), start = $("start" + id), first = route.getPointAtLength(0);
  if (start) start.setAttribute("transform", `translate(${first.x},${first.y})`);
  return { route, base, flow, len, walker: $("walkerA"), start };
}
const A = mk("A", CONFIG.routeA), E = mk("E", CONFIG.routeE);
$("dest2").setAttribute("transform", `translate(${CONFIG.dest2.x},${CONFIG.dest2.y})`);

function fit() {                                // keep dots, labels and pins readable on small screens
  const k = stage.clientWidth / 1600;
  inner.style.setProperty("--f", Math.min(1.6, Math.max(1, 0.58 / k)).toFixed(3));
}
function setView(n, animate = true) {           // 0 full, 1 Bed 2, 2 Bed 2
  view = n; $("zoomBtn").textContent = LABEL[n];
  const w = stage.clientWidth, h = stage.clientHeight, k = w / 1600, s = Z();
  const f = CONFIG.focus2;
  inner.style.transition = animate ? "" : "none";
  inner.style.transform = n === 0 ? "translate(0,0) scale(1)"
    : `translate(${Math.min(0, Math.max(w - w * s, w / 2 - f.x * k * s))}px,${Math.min(0, Math.max(h - h * s, h / 2 - f.y * k * s))}px) scale(${s})`;
}
function prep(r) {
  r.route.style.transition = "none";
  r.route.style.strokeDasharray = r.len; r.route.style.strokeDashoffset = r.len;
  r.base.style.opacity = 0; r.flow.classList.remove("run");
  r.walker.style.opacity = 0; if (r.start) r.start.style.opacity = 0;
}
function reset() {
  [A, E].forEach(prep);
  document.querySelectorAll(".dim,.glow").forEach(e => e.style.opacity = 0);
  document.querySelectorAll(".dest").forEach(d => { d.style.opacity = 0; d.classList.remove("show"); });
  setView(0, false);
}
function walk(r, ms, alive) {
  if (r.start) r.start.style.opacity = 1;
  r.base.style.opacity = .85; r.walker.style.opacity = 1;
  const t0 = performance.now(), dur = reduce ? 1 : ms;
  return new Promise(res => (function step(now) {
    if (!alive()) return res();
    const p = Math.min((now - t0) / dur, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const pt = r.route.getPointAtLength(r.len * e);
    r.route.style.strokeDashoffset = r.len * (1 - e);
    r.walker.setAttribute("transform", `translate(${pt.x},${pt.y})`);
    p < 1 ? requestAnimationFrame(step) : res();
  })(t0));
}
const flowOn = r => { r.flow.classList.add("run"); r.walker.style.opacity = 0; };
const show = (dest, glow) => { $(glow).style.opacity = 1; $(dest).style.opacity = 1; $(dest).classList.add("show"); };

async function play() {
  const me = ++token, alive = () => me === token;
  reset(); await wait(80);

  say("Start at the entrance");
  $("dimA").style.opacity = .38;
  await wait(700); if (!alive()) return;
  await walk(A, 2000, alive); if (!alive()) return; flowOn(A);
  await walk(E, 1800, alive); if (!alive()) return; flowOn(E);

  say("Bed 2 — SILVADUR");
  show("dest2", "glow2"); await wait(600); if (!alive()) return;
  setView(1);
}

$("replay").onclick = play;
$("zoomBtn").onclick = () => setView(view ? 0 : 1);
const refit = () => { fit(); setView(view, false); };
addEventListener("resize", refit);
addEventListener("orientationchange", () => setTimeout(refit, 300));
fit();

if (new URLSearchParams(location.search).has("debug")) {
  stage.addEventListener("click", e => {
    const r = inner.getBoundingClientRect();
    say(`x: ${Math.round((e.clientX - r.left) / (r.width / 1600))}  y: ${Math.round((e.clientY - r.top) / (r.height / 1199))}`);
  });
}

// Load the booth picture: smaller file on phones; look in assets/ first, then the main folder
function loadMap(img) {
  const n = img.dataset.map, w = Math.min(screen.width, innerWidth) <= 700 ? 800 : 1400;
  const list = [`assets/${n}-${w}.webp`, `assets/${n}.jpg`, `${n}-${w}.webp`, `${n}.jpg`, `assets/${n}.png`, `${n}.png`];
  return new Promise(resolve => {
    (function next(i) {
      if (i >= list.length) return resolve(false);
      const t = new Image();
      t.onload = () => { img.src = list[i]; resolve(true); };
      t.onerror = () => next(i + 1);
      t.src = list[i];
    })(0);
  });
}
const timeout = new Promise(r => setTimeout(() => r("timeout"), 15000));
Promise.race([Promise.all([...document.querySelectorAll(".scene img")].map(loadMap)), timeout]).then(res => {
  if (Array.isArray(res) && res.includes(false)) {
    $("loading").innerHTML = "<span>The map picture could not be loaded.<br>Please check that the <b>assets</b> folder was uploaded.</span>";
    $("loading").style.textAlign = "center"; $("loading").style.padding = "20px";
    return;
  }
  $("loading").classList.add("hide");
  play();
});
