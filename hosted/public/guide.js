/* The welcome in Design your yard: a lesson on a practice island, a menu of places, then
   the visitor plants for real and watches it grow. */
(() => {
  const lab = document.getElementById("page-lab"), $ = id => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, FT = 3.281;
  const PICKS = ["bismarck", "dragon", "medfan"];
  const VERB = matchMedia("(pointer:coarse)").matches ? "Tap" : "Click";
  const PLACES = [["Home garden", "home.webp"], ["Pool or courtyard", "pool.webp"], ["Office building", "office.webp"], ["Street or commercial site", "street.webp"], ["Nursery stock", "nursery.webp"]];
  let kit = null, box, mark, step = "", kind = 0, done = false, hooked = false, spot = [-5.4, 6.4], turn = 0, had = 0, chosen = -1, where = "", waiting = null;

  const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const wide = () => innerWidth > 760;
  const name = () => { const n = kit.a.PLANTS[kind].name; return /^(Bis|Med|Mex|Ital|Can)/.test(n) ? n : n.toLowerCase(); };
  const feet = year => Math.round(kit.a.aged({ s: kind, size: 2 }, year) * FT);
  const tell = (h, p) => { $("lgH").textContent = h; $("lgP").textContent = p; };

  const build = () => {
    box = el("div", { className: "l-guide", id: "lGuide" });
    box.innerHTML = `<h2 id="lgH" tabindex="-1"></h2><p id="lgP" role="status" aria-live="polite"></p><div class="lg-cards" id="lgCards" role="group" aria-label="Choose a palm"></div><div class="lg-grow" id="lgGrow" hidden><b id="lgYear"></b><i><u id="lgBar"></u></i></div><div class="lg-next" id="lgNext" hidden></div><button type="button" class="lg-skip" id="lgSkip">Skip to all the tools</button>`;
    mark = el("button", { type: "button", className: "l-spot", id: "lgSpot", hidden: true });
    mark.innerHTML = `<i></i><i></i><span>${VERB} here to plant it</span>`;
    lab.append(mark, box);
    mark.onclick = () => {
      if (step !== "place") return;
      kit.a.change(() => kit.a.plants().push({ id: kit.a.nid(), s: kind, size: 2, x: spot[0], z: spot[1] }));
    };
    $("lgSkip").onclick = () => leave(kit.a.plants().length ? "" : `Pick a plant, then ${VERB.toLowerCase()} where it goes.`);
    $("lFile")?.addEventListener("change", () => lab.classList.contains("guide") && leave(""));
  };

  const cards = () => $("lgCards").replaceChildren(...(PICKS.includes(kit.a.PLANTS[kind].id) ? PICKS : [kit.a.PLANTS[kind].id, ...PICKS.slice(0, 2)]).map(id => {
    const s = kit.a.PLANTS.findIndex(p => p.id === id), p = kit.a.PLANTS[s];
    const b = el("button", { type: "button" }, kit.thumb(s), el("span", { textContent: p.name }), el("small", { textContent: `to ${Math.round(p.H * FT)} ft` }));
    b.setAttribute("aria-pressed", step === "place" && s === kind);
    b.onclick = () => { kind = s; placeIt(); };
    return b;
  }));

  const pick = () => {
    step = "pick";
    tell("Your turn. Pick a palm.", `${VERB} one of these palms, then put it anywhere you like.`);
    cards(); box.classList.add("hl");
  };

  const placeIt = () => {
    step = "place"; box.classList.remove("hl");
    kit.brush({ t: "plant", s: kind });
    spot = open();
    tell(`Now ${VERB.toLowerCase()} the gold ring.`, `That plants your ${name()}. You can also choose any other open spot.`);
    $("lgCards").hidden = false; cards();
    mark.setAttribute("aria-label", `Plant the ${name()} here`);
    mark.hidden = false;
  };

  /* the clearest open ground near the front, away from what is already planted */
  const open = () => {
    let best = null;
    for (let z = 3; z <= 9.5; z += .5) for (let x = -8; x <= 8; x += .5) {
      const s = kit.a.spot(x, z);
      if (s.no || [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, b]) => kit.a.spot(x + a, z + b).no)) continue;
      const near = Math.min(9, ...kit.a.plants().map(p => Math.hypot(p.x - x, p.z - z)));
      const cost = (s.pot ? 5 : 0) + Math.abs(x + 5.4) * .5 + Math.abs(z - 6.4) * .7 + Math.max(0, 3.5 - near) * 5;
      if (!best || cost < best[2]) best = [x, z, cost];
    }
    return best || [-5.4, 6.4];
  };

  const planted = () => {
    step = "grow";
    const pl = kit.a.plants().slice(-1)[0];
    kind = pl.s;
    mark.hidden = true;
    kit.brush(null);
    kit.say("", .1);
    kit.a.engine().cheer([pl]);
    $("lgCards").hidden = true;
    $("lgGrow").hidden = false;
    $("lgSkip").hidden = true;
    tell("It’s in the ground.", "Watch it grow.");
    const show = y => { kit.year(y); $("lgYear").textContent = `Year ${Math.round(y)}, ${Math.round(kit.a.aged(pl, y) * FT)} ft`; $("lgBar").style.width = y * 5 + "%"; };
    show(0);
    if (calm) { show(20); return setTimeout(grown, 500); }
    let t0 = 0;
    const run = t => {
      if (step !== "grow") return;
      if (lab.hidden) { show(20); return grown(); }
      t0 = t0 || t;
      const k = Math.max(0, Math.min(1, (t - t0 - 1000) / 5200)), y = 20 * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      show(y);
      k < 1 ? requestAnimationFrame(run) : setTimeout(grown, 500);
    };
    requestAnimationFrame(run);
  };

  const go = (label, fn, cls) => { const b = el("button", { type: "button", textContent: label, className: cls || "" }); b.onclick = fn; return b; };
  const grown = () => {
    if (step !== "grow") return;
    step = "grown";
    tell("What would you like to do next?", "");
    $("lgGrow").hidden = true;
    const photo = el("label", { htmlFor: "lFile", className: "lg-b", textContent: "Try it on a photo of my home" });
    $("lgNext").replaceChildren(
      go("Add plants myself", () => leave(wide() ? "Pick your next plant on the right, then click where it goes." : "Pick your next plant below, then tap where it goes."), "hot"),
      go("Show me a pre-made yard", () => { leave(""); kit.start("looks"); }),
      photo);
    $("lgNext").hidden = false;
  };

  const leave = msg => {
    done = true; step = "";
    mark.hidden = true;
    lab.classList.remove("guide");
    kit.brush(null);
    kit.year(0);
    kit.pad();
    kit.a.engine()?.lens({ yaw: .38, pitch: .2, zoom: .86 });
    kit.info(true);
    if (msg) kit.say(msg, 9);
  };

  const tick = dt => {
    if (!step || lab.hidden) return;
    const e = kit.a.engine();
    if (!calm && step !== "place") { turn += dt; e.view.yaw = .3 + Math.sin(turn * .16) * .1; }
    if (step !== "place") return;
    if (kit.a.plants().length > had) return planted();
    const [x, y] = e.scr(spot[0], 0, spot[1]);
    mark.style.transform = `translate(${x}px,${y}px)`;
  };

  /* ---- the lesson ---- */
  let tl = null, isle = null, tries = 0;
  const HAND = `<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M10.5 2.2c1.5 0 2.6 1.2 2.6 2.6v8.3a2.5 2.5 0 0 1 4.2 1.4 2.5 2.5 0 0 1 4.3 1.5 2.4 2.4 0 0 1 4 1.9v6.2c0 4.7-3.8 8.5-8.5 8.5h-2c-2.6 0-5-1.2-6.6-3.3l-5.1-6.8a2.3 2.3 0 0 1 3.6-2.9l1 1.2V4.8c0-1.4 1.2-2.6 2.5-2.6z"/><path d="M13.1 13.4v5M17.3 14.8v4.2M21.6 16.4v3.2" fill="none"/></svg>`;
  document.head.append(el("style", { textContent: `.te-slide{position:absolute;left:50%;bottom:clamp(60px,12vh,120px);transform:translateX(-50%);z-index:4;display:none;align-items:center;gap:14px;width:min(520px,calc(100% - 32px));padding:14px 20px;border-radius:8px;background:#fffefa;color:#1a2135;font:500 18px/1.2 var(--f-text);box-shadow:0 10px 30px #0008}.teachr[data-at=slide] .te-slide,.teachr[data-at=play] .te-slide{display:flex}.teachr[data-at=slide] .te-slide{box-shadow:0 0 0 4px #ffd989,0 0 30px #ffce6b,0 10px 30px #0008}.te-slide input{flex:1;min-width:0;height:40px;accent-color:#22396a;cursor:pointer}.te-ptr{position:absolute;left:0;top:50%;width:0;height:0;pointer-events:none;opacity:0;transition:opacity .3s}.teachr[data-at=slide] .te-ptr{opacity:1}.te-ptr svg{position:absolute;left:-14px;top:-2px;width:52px;height:60px;fill:#fff;stroke:#0b1434;stroke-width:2;stroke-linejoin:round;filter:drop-shadow(0 6px 8px #0008)}.teachr[data-at=click] .te-spot{opacity:0}.teachr[data-at=slide] .te-dim{opacity:1;background:#04070fcc}.teachr[data-at=look] .te-dim,.teachr[data-at=play] .te-dim{background:linear-gradient(#04122cd9,#04122c8c 30%,#04122c00 52%)}.teachr[data-at=play] .te-dim{opacity:0}.te-txt h2{animation:teIn .8s cubic-bezier(.2,.8,.2,1) both}.te-txt p{animation:teIn .8s .15s cubic-bezier(.2,.8,.2,1) both}.te-txt button{animation:teIn .8s .3s cubic-bezier(.2,.8,.2,1) both}.teachr[data-at=intro] .te-txt h2{animation:teBig 1.1s cubic-bezier(.2,.9,.25,1.25) both}@keyframes teIn{from{opacity:0;transform:translateY(18px)}}@keyframes teBig{from{opacity:0;transform:scale(.7) translateY(20px)}}.te-hand svg,.te-swipe svg,.te-ptr svg{left:-18px!important;top:-4px!important;stroke-width:1.6!important;transform-origin:18px 4px;transition:transform .15s}.te-swipe i{display:none}.teachr.swiping .te-swipe svg,.te-ptr.grab svg{transform:scale(.88)}.te-menu>div button{position:relative}.te-menu>div button.was{border:3px solid var(--gold);box-shadow:0 0 0 5px #ffd98955,0 0 28px #ffce6b}.te-menu>div button.was em{position:absolute;left:10px;top:10px;padding:5px 10px;border-radius:4px;background:var(--gold);color:var(--cloth-deep);font:600 15px/1.2 var(--f-text);font-style:normal}.l-guide.hl .lg-cards{border-radius:8px;animation:lgHl 1.6s ease-in-out infinite}.l-guide.hl .lg-cards button:first-child{position:relative}.l-guide.hl .lg-cards button:first-child:after{content:"";position:absolute;right:14px;bottom:6px;width:34px;height:38px;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 30 34%27%3E%3Cpath d=%27M10.5 2.2c1.5 0 2.6 1.2 2.6 2.6v8.3a2.5 2.5 0 0 1 4.2 1.4 2.5 2.5 0 0 1 4.3 1.5 2.4 2.4 0 0 1 4 1.9v6.2c0 4.7-3.8 8.5-8.5 8.5h-2c-2.6 0-5-1.2-6.6-3.3l-5.1-6.8a2.3 2.3 0 0 1 3.6-2.9l1 1.2V4.8c0-1.4 1.2-2.6 2.5-2.6z%27 fill=%27%23fff%27 stroke=%27%230b1434%27 stroke-width=%271.6%27/%3E%3C/svg%3E") center/contain no-repeat;filter:drop-shadow(0 3px 4px #0007);animation:press 1.6s ease-in-out infinite;pointer-events:none}@keyframes lgHl{0%,to{box-shadow:0 0 0 3px #ffd98999}50%{box-shadow:0 0 0 6px #ffd989,0 0 26px #ffce6b}}@media(prefers-reduced-motion:reduce){.l-guide.hl .lg-cards{animation:none;box-shadow:0 0 0 4px #ffd989}}.te-swipe{position:absolute;left:50%;top:58%;width:0;height:0;pointer-events:none;opacity:0;transition:opacity .4s;z-index:3}.teachr.swiping .te-swipe{opacity:1}.te-swipe svg{position:absolute;left:-14px;top:-4px;width:62px;height:70px;fill:#fff;stroke:#0b1434;stroke-width:2;stroke-linejoin:round;filter:drop-shadow(0 6px 8px #0008)}.te-swipe i{position:absolute;left:-60px;top:-3px;width:120px;height:6px;border-radius:3px;background:linear-gradient(90deg,#ffd98900,#ffd989cc,#ffd98900)}.te-menu>div{grid-template-columns:repeat(12,minmax(0,1fr))}.te-menu>div button{grid-column:span 4}.te-menu>div button:nth-child(-n+2){grid-column:span 6}.te-menu>div button:nth-child(-n+2) img{aspect-ratio:2.3}@media(max-width:760px){.te-menu>div{grid-template-columns:repeat(2,minmax(0,1fr))}.te-menu>div button,.te-menu>div button:nth-child(-n+2){grid-column:auto}.te-menu>div button:nth-child(-n+2) img{aspect-ratio:1.6}}@media(prefers-reduced-motion:reduce){.te-txt h2,.te-txt p,.te-txt button{animation:none}}.teachr.ready[data-at=look] canvas,.teachr.ready[data-at=play] canvas{cursor:grab}.te-slide input{height:44px}@media(max-width:560px){.te-slide{gap:8px;font-size:16px;padding:10px 14px}.te-txt button{width:100%;max-width:340px;padding:0 20px}.te-swipe svg{width:52px;height:58px}}@media(max-height:560px){.teachr:not([data-at=intro]):not([data-at=place]) .te-txt{top:50px}.teachr .te-txt h2{font-size:24px!important}.te-txt p{font-size:17px;margin-top:6px}.te-txt button{min-height:46px;margin-top:12px;font-size:19px}.te-slide{bottom:10px;padding:6px 14px}.te-swipe{top:66%}}` }));
  const own = () => { const S = kit?.a.S() || window.mckee.yard.S(); return !!S.photo || Object.entries(S.designs).some(([n, o]) => o.some(p => !p.old) && S.demo?.[n] !== JSON.stringify(o.map(t => [t.s, t.size, t.x, t.z]))); };
  const words = (h, p, b, fn) => { const t = tl.querySelector(".te-txt"); t.replaceChildren(el("h2", { textContent: h, tabIndex: -1 }), ...p ? [el("p", { textContent: p })] : [], ...b ? [go(b, fn)] : []); (t.querySelector("button") || t.firstChild).focus({ preventScroll: true }); };
  const at = s => { tl.dataset.at = s; };
  const shut = () => { if (!tl) return; const n = tl; tl = null; removeEventListener("keydown", keys, true); document.documentElement.classList.remove("teach"); n.classList.remove("in"); const i = isle; isle = null; setTimeout(() => { i?.end(); n.remove(); }, 480); kit?.a.engine()?.run(!lab.hidden); };
  const keys = e => { if (!tl) return; if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return tl.dataset.at === "place" ? toTools() : menu(); }
    if (e.key === "Tab") { const f = [...tl.querySelectorAll("button,input")].filter(b => b.offsetParent && getComputedStyle(b).visibility !== "hidden" && !b.disabled), i = f.indexOf(document.activeElement); if (!f.length) return; e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } };
  const whenReady = fn => kit && !lab.hidden && kit.a.engine() ? fn() : waiting = fn;
  const toTools = () => { shut(); done = true; whenReady(() => { kit.a.engine().run(true); if (step) return leave(""); if (!own()) kit.place("Home garden"); if (chosen >= 0) { kit.brush({ t: "plant", s: chosen }); kit.say(`${VERB} the ground to plant.`, 8); } }); };

  function lesson(plant) {
    if (tl) return;
    try { sessionStorage.setItem("mckee-taught", "1"); } catch (e) {}
    if (step) { step = ""; mark.hidden = true; lab.classList.remove("guide"); }
    const A = window.mckee.yard.PLANTS; chosen = plant ? A.findIndex(p => p.id === plant) : -1;
    const label = (n => /^(Bis|Med)/.test(n) ? n : n.toLowerCase())(A[Math.max(0, chosen)].name).replace(/ fan$/, " fan palm");
    tl = el("div", { className: "teachr" }); at("intro");
    tl.setAttribute("role", "dialog"); tl.setAttribute("aria-modal", "true"); tl.setAttribute("aria-label", "How to plant a palm");
    tl.innerHTML = `<canvas aria-hidden="true"></canvas><div class="te-dim"></div><div class="te-spot"></div><button type="button" class="te-hand" aria-label="Plant it here" disabled><i></i><i></i>${HAND}</button><div class="te-swipe"><i></i>${HAND}</div><div class="te-txt" aria-live="polite"></div><div class="te-slide"><span>Potted</span><input type="range" min="35" max="100" value="100" aria-label="Palm size"><span>Full size</span><div class="te-ptr">${HAND}</div></div><div class="te-menu"><h2 tabindex="-1">Where do you want to plant?</h2><div>${PLACES.map(([n, f]) => `<button type="button" data-n="${n}"><img src="img/place-${f}" alt="" width="560" height="350"><span>${n}</span></button>`).join("")}</div><button type="button" class="te-own">Go straight to all the tools</button></div><button type="button" class="te-skip">Skip</button>`;
    document.body.append(tl); document.documentElement.classList.add("teach"); addEventListener("keydown", keys, true);
    const me = tl, cv = tl.querySelector("canvas"), hand = tl.querySelector(".te-hand");
    requestAnimationFrame(() => me.classList.add("in"));
    tl.querySelector(".te-skip").onclick = () => menu();
    tl.querySelector(".te-own").onclick = toTools;
    for (const b of tl.querySelectorAll(".te-menu [data-n]")) b.onclick = () => begin(b.dataset.n);
    words("Plant a palm yourself!", `All it takes is one ${VERB.toLowerCase()}.`, "Show me", () => show());
    const show = () => {
      if (!isle) { const b = me.querySelector(".te-txt button"); b.disabled = true; b.textContent = "Getting the island ready"; me.want = true; return; }
      at("click");
      words(`${VERB} anywhere on the sand.`, `You can plant your ${label} anywhere on the island.`);
      hand.disabled = false; hand.focus({ preventScroll: true });
      isle.wander(true);
      isle.arm(() => { isle.wander(false); at("grow"); hand.disabled = true; words("There it goes.", ""); }, () => { if (tl !== me) return; lookStep(); });
    };
    const lookStep = () => {
      at("look");
      words("Watch: drag like this to look around.", "Dragging the screen left and right turns the island.");
      const sw = me.querySelector(".te-swipe"), v = isle.view, y0 = v.yaw;
      let t0 = 0, stop = false;
      const end = () => { if (stop) return; stop = true; me.classList.remove("swiping"); if (tl !== me) return; words("Your turn. Look around in 3D.", `Drag to see your ${label} from any angle.`, "Next", slideStep); };
      isle.look(() => end());
      me.classList.add("swiping");
      const run = t => {
        if (stop || tl !== me) return;
        t0 = t0 || t; const s = (t - t0) / 1000;
        if (s > 2.9) { v.yaw = y0; return end(); }
        const k = s < .35 ? 0 : Math.sin(Math.min(1, (s - .35) / 2.3) * Math.PI * 4);
        sw.style.transform = `translateX(${k * Math.min(190, innerWidth * .3)}px)`;
        v.yaw = y0 - k * 1.1;
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    };
    const ease = k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2;
    const slideStep = () => {
      if (tl !== me || !isle) return;
      at("slide");
      words("Use the slider to see it grow.", "Slide right and it grows. Slide left and it gets small again.");
      const r = me.querySelector(".te-slide input"), ptr = me.querySelector(".te-ptr");
      let stop = false, t0 = 0;
      const set = v => { r.value = v; isle.grow(v / 100); ptr.style.transform = `translate(${r.offsetLeft + 11 + (v - 35) / 65 * (r.offsetWidth - 22)}px,0)`; };
      const end = () => { if (stop) return; stop = true; if (tl !== me) return; at("play"); words("Your turn. Try the slider.", "Slide between potted size and full size.", "Now try it yourself", () => menu()); };
      r.oninput = e => { isle.grow(r.value / 100); if (e.isTrusted) end(); };
      set(100);
      const run = t => {
        if (stop || tl !== me) return;
        t0 = t0 || t; const s = (t - t0) / 1000;
        if (s > 3.4) { set(100); ptr.classList.remove("grab"); return end(); }
        const c = s < .5 ? -1 : s < 1.6 ? (s - .5) / 1.1 : s < 2.1 ? -1 : s < 3.2 ? (s - 2.1) / 1.1 : -1;
        ptr.classList.toggle("grab", c >= 0);
        set(c < 0 ? 100 : 100 - 65 * Math.sin(c * Math.PI) ** 2);
        requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    };
    hand.onclick = () => isle?.put();
    cv.onclick = e => { if (me.dataset.at === "intro" || isle?.dragged()) return; const m = isle?.tap(e.clientX, e.clientY); if (m) me.querySelector(".te-txt p").textContent = m; };
    const t0 = performance.now(), wait = () => {
      if (tl !== me) return;
      if (!window.THREE) return performance.now() - t0 > 15000 ? menu() : setTimeout(wait, 80);
      try { isle = window.mckee.island(cv, window.mckee.yard.PLANTS[Math.max(0, chosen)].id); } catch (e) { console.error(e); return menu(); }
      me.classList.add("ready");
      const follow = () => { if (tl !== me || !isle) return; const [x, y] = isle.scr(); hand.style.transform = `translate(${x}px,${y}px)`; me.style.setProperty("--x", x + "px"); me.style.setProperty("--y", y + "px"); requestAnimationFrame(follow); };
      follow(); if (me.want) show();
    };
    wait();
  }

  const menu = () => { if (!tl) return; let was = ""; try { was = JSON.parse(sessionStorage.getItem("mckee-plan")).a[0] || ""; } catch (e) {} for (const b of tl.querySelectorAll(".te-menu [data-n]")) { const on = b.dataset.n === was; b.classList.toggle("was", on); if (on && !b.querySelector("em")) b.prepend(el("em", { textContent: "You picked this" })); } at("place"); tl.querySelector(".te-skip").hidden = true; tl.querySelector(".te-hand").disabled = true; tl.querySelector(".te-menu h2").focus({ preventScroll: true }); };
  const begin = place => {
    if (!window.THREE) return toTools();
    const b = tl.querySelector(`[data-n="${place}"] span`); b.textContent = "Opening";
    whenReady(() => {
      done = true;
      if (!box) build();
      if (!hooked) { hooked = true; kit.a.engine().hooks.push(tick); }
      $("lgCards").hidden = false; $("lgGrow").hidden = $("lgNext").hidden = true; $("lgSkip").hidden = false;
      lab.classList.add("guide");
      kit.a.engine().run(true);
      kit.place(place);
      had = kit.a.plants().length;
      kit.say("", .1);
      kit.pad();
      Object.assign(kit.a.engine().view, { yaw: .3, pitch: .16, zoom: .8 });
      if (chosen >= 0) { kind = chosen; placeIt(); } else pick();
      shut();
    });
  };
  /* first visit to the designer, by any road, starts with the lesson */
  const look = () => { if (lab.hidden) return shut(); if (!tl && !done && !step && !window.mckee.played && !own()) { let s = 0; try { s = sessionStorage.getItem("mckee-taught"); } catch (e) {} if (s) return toTools(); const w = window.mckee.want; window.mckee.want = null; lesson(w); } };
  new MutationObserver(look).observe(lab, { attributes: true, attributeFilter: ["hidden"] }); look();

  window.mckee.guide = {
    /* room for the words: on the left of a laptop, at the foot of a phone */
    pad: () => !lab.classList.contains("guide") ? null : wide() ? { w: 430, x: -205, y: -.02 } : { w: 0, x: 0, y: .19 },
    /* called each time the page is ready */
    enter(k) {
      kit = k;
      if (window.mckee.played) { window.mckee.played = false; done = true; }
      if (waiting) { const w = waiting; waiting = null; w(); }
      else if (step) { kit.pad(); if (tl) kit.a.engine().run(false); }
      if (tl) kit.a.engine().run(false);
    },
    lesson,
    stop() { if (step) leave(""); done = true; }
  };
})();
