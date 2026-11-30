(() => {
const RM = matchMedia("(prefers-reduced-motion:reduce)").matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const page = document.body.dataset.page;
if (page !== "home") { try { sessionStorage.removeItem("nl"); } catch (e) {} }
const hasG = typeof gsap !== "undefined";
const anim = hasG && !RM;
if (hasG) gsap.registerPlugin(ScrollTrigger);

const img = (src, alt, eager) => src ? `<img src="${src}" alt="${alt}" ${eager ? "" : 'loading="lazy"'} decoding="async" onerror="this.parentElement.classList.add('ph');this.remove()">` : "";
const splitLines = el => {
  el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(t => `<span class="line"><span>${t}</span></span>`).join("");
  return $$(".line>span", el);
};

/* smooth scroll */
let lenis;
if (typeof Lenis !== "undefined" && !RM && page !== "work") {
  lenis = new Lenis({ lerp: 0.075, wheelMultiplier: .9 });
  if (hasG) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
}
const scrollTo = t => lenis ? lenis.scrollTo(t, { duration: 1.6 }) : (typeof t === "number" ? scrollTo(0, t) : $(t)?.scrollIntoView({ behavior: RM ? "auto" : "smooth" }));

/* page transitions */
const curtain = $(".curtain");
if (anim) { gsap.set(curtain, { y: "100%" }); if (sessionStorage.getItem("tr") && sessionStorage.getItem("trc")) { curtain.style.background = `#0a0a09 url(${sessionStorage.getItem("trc")}) center/cover`; gsap.set(curtain, { y: 0 }); } }
const VT = "onpageswap" in window;   /* cross-document view transitions (stacked cards, see CSS) */
function go(url, label, cover) {
  if (VT) { try { sessionStorage.setItem("nl", "1"); } catch (e) {} location.href = url; return; }
  if (!anim) { location.href = url; return; }
  $("span", curtain).textContent = label || "";
  if (cover) { curtain.style.background = `#0a0a09 url(${cover}) center/cover`; sessionStorage.setItem("trc", cover); }
  gsap.to(curtain, { y: 0, duration: 1.1, ease: "power3.inOut", onComplete: () => { sessionStorage.setItem("tr", "1"); location.href = url; } });
}
addEventListener("pageshow", e => { if (e.persisted && anim) gsap.set(curtain, { y: "100%" }); });
document.addEventListener("click", e => {
  const a = e.target.closest("a"); if (!a) return;
  const h = a.getAttribute("href") || "";
  if (h === "#top") { e.preventDefault(); lenis ? lenis.scrollTo(0) : scrollTo(0); return; }
  if (h.startsWith("#") && h.length > 1) { e.preventDefault(); lenis ? lenis.scrollTo(h) : scrollTo(h); closeMenu(); return; }
  if (/^(project|index)\.html/.test(h) && a.target !== "_blank") {
    e.preventDefault();
    const [path, hash] = h.split("#");
    if (path === "index.html" && page === "home" && hash) { lenis ? lenis.scrollTo("#" + hash) : scrollTo("#" + hash); closeMenu(); return; }
    go(h, a.dataset.name);
  }
});

/* menu */
const burger = $(".burger"), menu = $("#menu");
function closeMenu() { if (!burger) return; menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); burger.textContent = "MENU"; }
burger && burger.addEventListener("click", () => { const o = menu.classList.toggle("open"); burger.setAttribute("aria-expanded", o); burger.textContent = o ? "CLOSE" : "MENU"; });

/* cursor + magnetic */
const cur = $(".cur");
if (anim && matchMedia("(hover:hover)").matches) {
  const qx = gsap.quickTo(cur, "x", { duration: .35, ease: "power3" }), qy = gsap.quickTo(cur, "y", { duration: .35, ease: "power3" });
  addEventListener("mousemove", e => { qx(e.clientX); qy(e.clientY); });
  document.addEventListener("mouseover", e => cur.classList.toggle("big", !!e.target.closest(".sc-center a, .card, .next, .fx-img")));
  $$(".mag").forEach(b => {
    b.addEventListener("mousemove", e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .4 }); });
    b.addEventListener("mouseleave", () => gsap.to(b, { x: 0, y: 0, duration: .9, ease: "elastic.out(1,.4)" }));
  });
}

/* common reveals */
function reveals(root = document) {
  if (!anim) return;
  $$(".split", root).forEach(el => {
    const s = splitLines(el);
    gsap.from(s, { yPercent: 110, duration: 1.2, stagger: .1, ease: "power4.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });
  $$(".rv", root).forEach(el => gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }));
  $$(".mask", root).forEach(m => {
    gsap.fromTo(m, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 1.5, ease: "power4.inOut", scrollTrigger: { trigger: m, start: "top 85%" } });
  });
  $$(".about .pt img, .cs-cover img", root).forEach(im => {
    gsap.fromTo(im, { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: im.parentElement, scrub: true, start: "top bottom", end: "bottom top" } });
  });
}

/* nav clock — ticks every second */
(() => { const c = $("#clock"); if (!c) return; const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Belgrade" }); const tick = () => c.textContent = f.format(new Date()); tick(); setInterval(tick, 1000); })();

/* scramble text + full-bleed slider (shared by Home showcase and Work page) */
const CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function scramble(el, to, dur) {
  const from = el.textContent, L = Math.max(from.length, to.length), o = { p: 0 };
  if (!anim) { el.textContent = to; return; }
  el._t && el._t.kill();
  el._t = gsap.to(o, { p: 1, duration: dur * .75, ease: "power2.inOut", onUpdate() {
    let s = ""; for (let k = 0; k < L; k++) { const t = o.p * (L + 4) - k; s += t >= 4 ? (to[k] || "") : t > 0 ? (to[k] === " " ? " " : CH[(Math.random() * 26) | 0]) : (from[k] || ""); }
    el.textContent = s; }, onComplete: () => el.textContent = to });
}
/* title / description change: letters cross-fade into each other in place (ghost overlap), like Underpond */
const chars = s => s.split(" ").map(w => `<span class="w">${[...w].map(c => `<span class="c">${c}</span>`).join("")}</span>`).join(" ");
function morph(el, to, dur = 1) {
  let wrap = $(".mw", el);
  if (!wrap) { const cur = el.textContent; el.innerHTML = `<span class="mw"><span class="mi">${chars(cur)}</span></span>`; wrap = $(".mw", el); }
  if (!anim) { wrap.innerHTML = `<span class="mi">${chars(to)}</span>`; return; }
  $$(".mo", wrap).forEach(o => { gsap.killTweensOf($$(".c", o)); o.remove(); });
  const old = $(".mi", wrap);
  if (old) { gsap.killTweensOf($$(".c", old)); old.className = "mo"; }
  const nw = document.createElement("span"); nw.className = "mi"; nw.innerHTML = chars(to); wrap.appendChild(nw);
  const y = Math.max(6, parseFloat(getComputedStyle(el).fontSize) * .12);
  if (old) gsap.to($$(".c", old), { opacity: 0, y: -y, duration: dur * .5, ease: "power2.in", stagger: { each: .022, from: "random" }, onComplete: () => old.remove() });
  gsap.fromTo($$(".c", nw), { opacity: 0, y: y }, { opacity: 1, y: 0, duration: dur * .7, ease: "power3.out", stagger: { each: .03, from: "random" }, delay: dur * .12 });
}

/* soft translucent ring that turns slowly with a fading motion trail behind it (own shape, same idea as a logo-swoosh backdrop) */
function ringFx(cv) {
  const ctx = cv.getContext("2d"); let W = 0, H = 0, D = 1, t = 0, last = 0, run = true, mx = 0, my = 0, tx = 0, ty = 0;
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = cv.width = cv.offsetWidth * D; H = cv.height = cv.offsetHeight * D; };
  size(); addEventListener("resize", size);
  addEventListener("mousemove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; });
  const crescent = (R, alpha, blur) => {
    ctx.save();
    ctx.filter = blur > .4 ? `blur(${blur}px)` : "none";
    const g = ctx.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, `rgba(240,232,214,${alpha})`); g.addColorStop(.55, `rgba(214,200,172,${alpha * .75})`); g.addColorStop(1, `rgba(150,138,116,${alpha * .35})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832);
    ctx.arc(R * .15, -R * .12, R * .80, 0, 6.2832, true);   /* offset inner circle -> crescent ring */
    ctx.fill("evenodd");
    ctx.restore();
  };
  const frame = ts => {
    if (!run) return;
    const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; t += dt;
    mx += (tx - mx) * .04; my += (ty - my) * .04;
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * .36, cx = W * (.64 + mx * .05), cy = H * (.46 + my * .05);
    const angle = t * .42 + scrollY * .0016;
    const TRAIL = 9;
    for (let k = TRAIL; k >= 0; k--) {
      const a = angle - k * .13, sx = .30 + .70 * Math.abs(Math.cos(a)), flip = Math.cos(a) < 0 ? -1 : 1;
      const f = 1 - k / (TRAIL + 1);
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(-.55 + Math.sin(t * .3) * .06); ctx.scale(sx * flip, 1);
      crescent(R, (k === 0 ? .20 : .14) * f * f, k * 1.3);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  if (RM) { ctx.save(); ctx.translate(W * .64, H * .46); ctx.rotate(-.55); ctx.scale(.8, 1); crescent(Math.min(W, H) * .36, .28, 0); ctx.restore(); return; }
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !run) { run = true; last = performance.now(); requestAnimationFrame(frame); } run = v; }, { threshold: 0 }).observe(cv);
  requestAnimationFrame(frame);
}

/* quiet star rain behind the hero: thin streaks drifting down, a few twinkling points */
function starRain(cv) {
  const ctx = cv.getContext("2d"); let W = 0, H = 0, D = 1, parts = [], run = true, last = 0;
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = cv.width = cv.offsetWidth * D; H = cv.height = cv.offsetHeight * D; };
  const make = () => { const n = Math.round(Math.min(110, Math.max(46, cv.offsetWidth / 12))); parts = Array.from({ length: n }, () => spawn(true)); };
  const spawn = init => { const star = Math.random() < .28; return { x: Math.random() * W, y: init ? Math.random() * H : -20 * D, v: (star ? 6 : 16 + Math.random() * 38) * D, len: star ? 0 : (8 + Math.random() * 22) * D, r: star ? (.5 + Math.random() * 1.1) * D : 0, a: .12 + Math.random() * .42, tw: Math.random() * 6.28, star }; };
  size(); make();
  addEventListener("resize", () => { size(); make(); });
  const frame = t => {
    if (!run) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y += p.v * dt; p.tw += dt * 2;
      if (p.y > H + 30 * D) Object.assign(p, spawn(false), { x: Math.random() * W });
      if (p.star) { ctx.globalAlpha = p.a * (.55 + .45 * Math.sin(p.tw)); ctx.fillStyle = "#f4ecd8"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      else { const g = ctx.createLinearGradient(p.x, p.y - p.len, p.x, p.y); g.addColorStop(0, "rgba(244,236,216,0)"); g.addColorStop(1, `rgba(244,236,216,${p.a})`); ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = D; ctx.beginPath(); ctx.moveTo(p.x, p.y - p.len); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    }
    requestAnimationFrame(frame);
  };
  if (RM) { for (const p of parts) { ctx.globalAlpha = p.a * .6; ctx.fillStyle = "#f4ecd8"; ctx.fillRect(p.x, p.y, D, p.star ? D : p.len * .4); } return; }
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !run) { run = true; last = performance.now(); requestAnimationFrame(frame); } run = v; }, { threshold: 0 }).observe(cv);
  requestAnimationFrame(frame);
}

function slider(list, root, opts = {}) {
  /* Transform-based reveal (GPU): the slide window moves while its image counter-moves, so the picture stays still.
     Image and text start in the same frame and finish together. */
  const H = opts.dir === "h", swapMode = opts.text === "swap", prop = H ? "xPercent" : "yPercent";
  const bgs = $$(".si", root), kbs = $$(".kbw", root), tEl = $(".sc-title", root), dEl = $(".sc-desc", root), lk = $(".explore", root), nEl = $(".cnt-n", root);
  const DUR = 1.2;
  const swap = (el, to, d) => {
    const s = $(".sw", el);
    if (!anim) { s.textContent = to; return; }
    gsap.killTweensOf(s);
    gsap.to(s, { xPercent: -110 * d, duration: DUR * .38, ease: "power3.in", onComplete: () => { s.textContent = to; gsap.fromTo(s, { xPercent: 110 * d }, { xPercent: 0, duration: DUR * .62, ease: "power3.out" }); } });
  };
  let cur = 0, z = 2;
  const REST = 100;
  if (anim) { bgs.forEach((b, k) => { gsap.set(b, { [prop]: k ? REST : 0, zIndex: k ? 0 : 1, visibility: k ? "hidden" : "visible" }); gsap.set(kbs[k], { [prop]: k ? -REST : 0 }); }); }
  function kb() {}
  return {
    get cur() { return cur; },
    show(i) {
      if (i === cur || i < 0 || i >= list.length) return false;
      const dir = i > cur ? 1 : -1, p = list[i]; cur = i;
      const el = bgs[i], kw = kbs[i];
      lk.href = "project.html?p=" + p.slug; lk.dataset.name = p.name;
      if (nEl) nEl.textContent = String(i + 1).padStart(2, "0");
      if (!anim) { bgs.forEach((b, k) => b.style.zIndex = k === i ? 2 : 0); tEl.textContent = p.name; dEl.textContent = p.tag; return true; }
      const im0 = $("img", kw);
      const start = () => {
        if (cur !== i) return;
        gsap.killTweensOf([el, kw]);
        el.classList.add("mv"); gsap.set(el, { zIndex: z++, [prop]: REST * dir, visibility: "visible" }); gsap.set(kw, { [prop]: -REST * dir });
        gsap.to(el, { [prop]: 0, duration: DUR, ease: "power3.inOut", onComplete: () => {
          if (cur !== i) return;
          bgs.forEach((b, k) => { if (k !== i) { gsap.set(b, { [prop]: REST, zIndex: 0, visibility: "hidden" }); gsap.set(kbs[k], { [prop]: -REST }); b.classList.remove("mv"); } });
          gsap.set(el, { zIndex: 1 }); el.classList.remove("mv"); z = 2; } });
        gsap.to(kw, { [prop]: 0, duration: DUR, ease: "power3.inOut" });
        kb(i);
        scramble(tEl, p.name, DUR); scramble(dEl, p.tag, DUR);
        gsap.fromTo(lk, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, ease: "power3.out", delay: DUR * .55 });
      };
      if (im0 && !(im0.complete && im0.naturalWidth)) Promise.race([new Promise(r => { im0.addEventListener("load", r, { once: true }); }), new Promise(r => setTimeout(r, 450))]).then(start); else start();
      return true;
    }
  };
}

/* ================= HOME ================= */
if (page === "home") {
  const feat = PROJECTS.filter(p => p.feature);
  const more = PROJECTS.filter(p => !p.feature || true).filter(p => p.slug !== "takween-aldar" || true);

  /* pinned showcase — same full-bleed slider as the Work page */
  const scList = PROJECTS.filter(p => p.work), scEl = $(".sc");
  scEl.insertAdjacentHTML("beforeend", `
    <div class="sc-bg">${scList.map((p, n) => `<div class="si"><div class="kbw">${img(p.cover, p.name, true)}</div></div>`).join("")}</div>
    <div class="sc-shade"></div>
    <div class="sc-center">
      <h3 class="sc-title disp">${scList[0].name}</h3>
      <p class="sc-desc">${scList[0].tag}</p>
      <a class="explore" href="project.html?p=${scList[0].slug}" data-name="${scList[0].name}">Explore</a>
    </div>
    <a class="sc-all label" href="work.html">View all work ↗</a>`);
  $("#sc-t").textContent = String(scList.length).padStart(2, "0");

  /* featured case studies (first three of the work list) */
  $("#fx-list").innerHTML = scList.slice(0, 3).map((p, n) => `
    <article class="fx">
      <span class="fx-n disp">${n + 1}</span>
      <div class="fx-t">
        <h3 class="disp">${p.name}</h3>
        <p>${p.short}</p>
        <div class="fx-tags">${p.cat.split(" · ").map(t => `<span>${t}</span>`).join("")}<span>${p.year}</span></div>
      </div>
      <a class="fx-img" href="project.html?p=${p.slug}" data-name="${p.name}"><div class="in">${img(p.cover, p.name, n < 1)}</div></a>
    </article>`).join("");

  /* statement words */
  const st = $("#statement");
  st.innerHTML = st.textContent.split(" ").map(w => `<span class="w">${w}</span>`).join(" ");

  /* intro */
  const hLines = $$("#top .hz-design .line>span, #top .hz-spot .line>span");
  
  const loader = $(".loader") || { style: {}, remove() {}, isConnected: false }, count = $("#count");
  if (sessionStorage.getItem("nl")) loader.style.display = "none";
  const hero = $("#top"), lens = { x: 0, y: 0, r: 0 };
  const paint = () => { hero.style.setProperty("--lx", lens.x + "px"); hero.style.setProperty("--ly", lens.y + "px"); hero.style.setProperty("--lr", lens.r + "px"); };
  const heroSet = () => { gsap.set(hLines, { yPercent: 115 }); gsap.set("#top .r", { opacity: 0, y: 24 }); lens.x = innerWidth * .66; lens.y = innerHeight * .46; lens.r = 0; paint(); };
  const intro = () => {
    loader.remove();
    if (!anim) { return; }
    gsap.timeline({ defaults: { ease: "power4.out" } })
      .to(hLines, { yPercent: 0, duration: 1.5, stagger: .18 }, .1)
      .to("#top .r", { opacity: 1, y: 0, duration: 1, stagger: .1 }, .9)
      .from("nav", { y: -40, opacity: 0, duration: 1 }, .6);
    startLens();
  };
  /* text spotlight: only while a mouse is over the hero; the red shadow follows it and fades away when it leaves */
  function startLens() {
    if (!matchMedia("(hover:hover)").matches) return;
    const R = 230; let on = false;
    const place = e => { const rc = hero.getBoundingClientRect(); return { x: e.clientX - rc.left, y: e.clientY - rc.top }; };
    const show = e => { const p = place(e); on = true; lens.x = p.x; lens.y = p.y; gsap.to(lens, { r: R, duration: .7, ease: "power3.out", overwrite: "auto", onUpdate: paint }); };
    hero.addEventListener("mouseenter", show);
    hero.addEventListener("mousemove", e => { if (!on) { show(e); return; } const p = place(e); gsap.to(lens, { x: p.x, y: p.y, duration: .45, ease: "power3", overwrite: "auto", onUpdate: paint }); });
    hero.addEventListener("mouseleave", () => { on = false; gsap.to(lens, { r: 0, duration: .7, ease: "power3.out", overwrite: "auto", onUpdate: paint }); });
  }

  try { sessionStorage.removeItem("nl"); } catch (e) {}
  if (anim) { heroSet(); gsap.delayedCall(.1, intro); } else loader.remove();

  if (anim) {
    /* hero scroll-out: words part, lens shrinks */
    const st0 = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
    gsap.to(".hz-design .hz-words .line:first-child, .hz-spot .hz-words .line:first-child", { xPercent: -8, ease: "none", scrollTrigger: st0 });
    gsap.to(".hz-design .hz-words .line:last-child, .hz-spot .hz-words .line:last-child", { xPercent: 8, ease: "none", scrollTrigger: st0 });
    gsap.to(".hz-intro, .hz-scroll", { opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "70% top", scrub: true } });

    /* PINNED SHOWCASE — scroll stops on every project */
    const N = scList.length, bar = $(".sc-prog i"), sl = slider(scList, scEl, { dir: "v", text: "scramble" }), nEl = $("#sc-n");
    let idx = 0, lastChange = 0, snapping = false, snapT, busy = false;
    const go = i => { if (i === idx) return; idx = i; lastChange = performance.now(); sl.show(i); nEl.textContent = String(i + 1).padStart(2, "0"); };
    const scT = ScrollTrigger.create({ trigger: ".sc", start: "top top", end: () => "+=" + (N - 1) * 90 + "%", pin: true, anticipatePin: 1, scrub: true,
      onUpdate: self => {
        bar.style.width = (self.progress * 100) + "%";
        /* hysteresis: only switch once the scroll is clearly past the halfway point, and not more often than every 0.55s, so slides never flicker back and forth */
        const pos = self.progress * (N - 1);
        if (!busy && Math.abs(pos - idx) > .62 && performance.now() - lastChange > 550) go(Math.round(pos));
      } });

    const fine = matchMedia("(hover:hover)").matches || /[?&]fine/.test(location.search);
    const yk = k => scT.start + (scT.end - scT.start) * (k / (N - 1));
    if (lenis && fine) {
      /* while the showcase is pinned, Lenis is paused and we drive the scroll ourselves: one gesture = one project.
         At the first / last project the next gesture releases the page and scrolls on. */
      let armed = true, lastW = 0, capturing = false;
      const hold = () => { if (!capturing) { capturing = true; lenis.stop(); } };
      const release = () => { if (capturing) { capturing = false; lenis.start(); } };
      const prox = { v: 0 };
      const smoothTo = (y, dur, done) => {
        gsap.killTweensOf(prox); prox.v = scrollY;
        gsap.to(prox, { v: y, duration: dur, ease: "power4.out", onUpdate: () => window.scrollTo(0, prox.v), onComplete: () => { window.scrollTo(0, y); done && done(); } });
      };
      const leave = dir => { busy = true; smoothTo(dir > 0 ? scT.end + innerHeight * .8 : scT.start - innerHeight * .8, 1.1, () => { busy = false; release(); }); };
      const glide = k => {
        busy = true; go(k);
        smoothTo(yk(k), 1.15, () => { busy = false; });
        setTimeout(() => { busy = false; }, 1500);
      };
      ScrollTrigger.create({ trigger: ".sc", start: "top top", end: () => "+=" + (N - 1) * 90 + "%",
        onEnter: () => { if (capturing || busy) return; lenis.scrollTo(scT.start, { immediate: true, force: true }); go(0); hold(); },
        onEnterBack: () => { if (capturing || busy) return; lenis.scrollTo(scT.end, { immediate: true, force: true }); go(N - 1); hold(); },
        onLeave: () => { if (!busy) release(); }, onLeaveBack: () => { if (!busy) release(); } });
      addEventListener("wheel", e => {
        if (!capturing) return;
        e.preventDefault();
        const now = performance.now(), gap = now - lastW; lastW = now;
        if (gap > 140) armed = true;
        if (busy) { armed = false; return; }
        if (!armed || Math.abs(e.deltaY) < 12) return;
        armed = false;
        const dir = e.deltaY > 0 ? 1 : -1, next = idx + dir;
        if (next < 0 || next > N - 1) { leave(dir); return; }     /* edge: let the page continue */
        glide(next);
      }, { passive: false });
      addEventListener("keydown", e => {
        if (!capturing || busy) return;
        const dir = ["ArrowDown", "PageDown", " "].includes(e.key) ? 1 : ["ArrowUp", "PageUp"].includes(e.key) ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const next = idx + dir;
        if (next < 0 || next > N - 1) { leave(dir); return; }
        glide(next);
      });
      requestAnimationFrame(() => { if (scrollY >= scT.start && scrollY <= scT.end && scT.isActive) hold(); });
    } else if (lenis) {
      /* touch / no hover: scroll-driven with a settle-and-glide */
      const snapNow = () => {
        if (snapping || scT.progress <= .001 || scT.progress >= .999) return;
        const k = Math.round(scT.progress * (N - 1)); go(k);
        if (Math.abs(yk(k) - scrollY) > 2) { snapping = true; lenis.scrollTo(yk(k), { duration: .9, easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { snapping = false; } }); setTimeout(() => { snapping = false; }, 1100); }
      };
      lenis.on("scroll", () => { if (snapping) return; clearTimeout(snapT); snapT = setTimeout(snapNow, 180); });
    }

    /* statement scrub */
    gsap.to("#statement .w", { opacity: 1, stagger: .12, ease: "none", scrollTrigger: { trigger: "#statement", start: "top 75%", end: "bottom 45%", scrub: true } });

    /* PROCESS: horizontal on desktop only */
    const mm = gsap.matchMedia();
    mm.add("(min-width:901px)", () => {
      const pt = $(".pr-track");
      gsap.to(pt, { x: () => -(pt.scrollWidth - innerWidth), ease: "none", scrollTrigger: { trigger: "#process", start: "top top", end: () => "+=" + (pt.scrollWidth - innerWidth), pin: true, scrub: .8, invalidateOnRefresh: true } });
    });
    $$(".exp-row").forEach(r => gsap.from($("h3", r), { x: -80, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: r, start: "top 85%" } }));
  }
  /* featured: images wipe in and drift */
  if (anim) $$(".fx").forEach(f => {
    gsap.from($(".fx-n", f), { yPercent: 40, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: f, start: "top 80%" } });
    gsap.from($(".fx-t", f), { y: 60, opacity: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: f, start: "top 78%" } });
    gsap.fromTo($(".fx-img", f), { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.5, ease: "power4.inOut", scrollTrigger: { trigger: f, start: "top 75%" } });
    gsap.fromTo($(".fx-img img", f), { scale: 1.3 }, { scale: 1, duration: 1.8, ease: "power3.out", scrollTrigger: { trigger: f, start: "top 75%" } });
    gsap.fromTo($(".fx-img .in", f), { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: f, scrub: true, start: "top bottom", end: "bottom top" } });
  });
  /* floating pill nav appears after the hero */
  const pill = $("#pill");
  if (pill) ScrollTrigger.create({ trigger: ".hero", start: "bottom 70%", onEnter: () => pill.classList.add("on"), onLeaveBack: () => pill.classList.remove("on") });
  if (pill) ScrollTrigger.create({ trigger: "#contact", start: "top 55%", onEnter: () => pill.classList.remove("on"), onLeaveBack: () => pill.classList.add("on") });
  /* copy to clipboard */
  $$(".copy").forEach(b => b.addEventListener("click", () => {
    const v = b.dataset.copy;
    try { navigator.clipboard.writeText(v); } catch (e) {}
    const t = b.textContent; b.textContent = "Copied"; setTimeout(() => b.textContent = t, 1400);
  }));
  /* big footer phrase */
  if (anim) gsap.from($$(".ct-big span"), { yPercent: 60, opacity: 0, duration: 1.4, stagger: .15, ease: "power3.out", scrollTrigger: { trigger: ".ct-big", start: "top 90%" } });
  reveals();   /* created after every pin, so their start positions include the pin spacing */
  ScrollTrigger.sort();
  addEventListener("load", () => ScrollTrigger.refresh());

}

/* ================= WORK ================= */
if (page === "work") {
  const list = PROJECTS.filter(p => p.work), N = list.length;
  $("#wk").innerHTML = `
    <div class="sc-bg">${list.map((p, n) => `<div class="si"><div class="kbw">${img(p.cover, p.name, true)}</div></div>`).join("")}</div>
    <div class="sc-shade"></div>
    <div class="sc-center">
      <h1 class="sc-title disp">${list[0].name}</h1>
      <p class="sc-desc">${list[0].tag}</p>
      <a class="explore" href="project.html?p=${list[0].slug}" data-name="${list[0].name}">Explore</a>
    </div>
    <div class="wk-count"><span class="cnt-n">01</span><i><b></b></i><span>${String(N).padStart(2, "0")}</span></div>
    <div class="wk-arrows"><button id="wk-prev" aria-label="Previous project">←</button><button id="wk-next" aria-label="Next project">→</button></div>`;
  const sl = slider(list, $("#wk"), { dir: "h", text: "swap" }), bar = $(".wk-count b");
  const fill = () => bar.style.width = ((sl.cur + 1) / N * 100) + "%"; fill();
  let lock = false;
  const step = d => { if (lock) return; const i = Math.min(N - 1, Math.max(0, sl.cur + d)); if (i === sl.cur) return; sl.show(i); fill(); lock = true; setTimeout(() => lock = false, 1100); };
  $("#wk-prev").onclick = () => step(-1); $("#wk-next").onclick = () => step(1);
  /* one gesture = one project: trackpad inertia keeps firing wheel events, so a new step is only accepted after a short silence */
  let lastW = 0, armed = true;
  addEventListener("wheel", e => {
    const now = performance.now(), gap = now - lastW; lastW = now;
    if (gap > 140) armed = true;
    if (lock) { armed = false; return; }          /* events during a transition belong to the old gesture */
    if (!armed || Math.abs(e.deltaY) < 12) return;
    armed = false; step(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
  addEventListener("keydown", e => { if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) step(1); if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) step(-1); if (e.key === "Enter") go($(".explore").getAttribute("href"), $(".explore").dataset.name); });
  let ty = 0; addEventListener("touchstart", e => ty = e.touches[0].clientY, { passive: true });
  addEventListener("touchend", e => { const d = ty - e.changedTouches[0].clientY; if (Math.abs(d) > 40) step(d > 0 ? 1 : -1); }, { passive: true });
  if (anim) {
    gsap.from(".sc-bg", { scale: 1.15, duration: 2, ease: "expo.out" });
    gsap.from(".sc-center > *", { y: 40, opacity: 0, duration: 1.2, stagger: .12, ease: "power3.out", delay: .2 });
    gsap.from("nav", { y: -30, opacity: 0, duration: 1, delay: .3 });
    gsap.from(".wk-count, .wk-arrows", { opacity: 0, y: 20, duration: 1, delay: .6 });
    if (sessionStorage.getItem("tr")) { sessionStorage.removeItem("tr"); gsap.fromTo(curtain, { y: 0 }, { y: "-100%", duration: 1.2, ease: "power3.inOut", delay: .2, onComplete: () => { gsap.set(curtain, { y: "100%" }); curtain.style.background = ""; sessionStorage.removeItem("trc"); } }); }
  }
}

/* ================= CASE STUDY ================= */
if (page === "project") {
  const slug = new URLSearchParams(location.search).get("p");
  const idx = Math.max(0, PROJECTS.findIndex(p => p.slug === slug));
  const p = PROJECTS[idx], nx = PROJECTS[(idx + 1) % PROJECTS.length];
  document.title = `${p.name}, Case Study, Dušan`;
  const g = n => p.imgs[n % Math.max(1, p.imgs.length)];
  const tx = t => `<p class="txt">${t}</p>`;
  const cover = p.imgs[0] || p.shotD;
  $("#cs").innerHTML = `
  <header class="cs-hero">
    <span class="label">01 Project introduction</span>
    <h1 class="disp split">${p.name.replace(/ (.+)/, "<br>$1")}</h1>
    <p class="lead rv">${p.short}</p>
    <div class="facts-row rv"><div><span class="label">Category</span><b>${p.cat}</b></div><div><span class="label">My role</span><b>${p.role}</b></div><div><span class="label">Type</span><b>${p.org}</b></div><div><span class="label">Year</span><b>${p.year}</b></div></div>
  </header>
  <div class="cs-cover mask">${img(cover, p.name, true)}</div>
  <section class="cs-sec"><h2>02 Overview</h2>${tx(p.overview)}</section>
  <section class="cs-sec"><h2>03 The challenge</h2>${tx(p.challenge)}</section>
  <section class="cs-sec"><h2>04 Design approach</h2>${tx(p.approach)}</section>
  ${p.imgs.length > 2 ? `<div class="cs-gal">
    <div class="g1 mask">${img(g(1), p.name)}</div><div class="g2 mask">${img(g(2), p.name)}</div>
    <div class="g3 mask">${img(g(3), p.name)}</div><div class="g4 mask">${img(g(4), p.name)}</div>
    <div class="g5 mask">${img(g(5), p.name)}</div></div>` : ""}
  ${p.shotD ? `<section class="cs-sec"><h2>05 Visual showcase, 07 Responsive</h2><p class="txt rv" style="font-size:clamp(22px,2.4vw,34px)">Desktop and mobile captures of the live website.</p></section>
  <div class="cs-dev"><div class="d mask">${img(p.shotD, p.name + " desktop")}</div>${p.shotM ? `<div class="m">${img(p.shotM, p.name + " mobile")}</div>` : ""}</div>` : ""}
  <section class="cs-sec"><h2>06 Interface details, 08 Final result</h2><div class="rv">${p.live ? `<a class="vl" href="${p.live}" target="_blank" rel="noopener">${p.live.includes("framer") ? "Read the full case study ↗" : "Visit live site ↗"}</a>` : `<p class="txt">${p.short}</p>`}</div></section>
  <a class="next" href="project.html?p=${nx.slug}" data-name="${nx.name}">
    <div class="nx-bg">${img(nx.cover || nx.imgs[0], nx.name)}</div>
    <div class="nx-in"><span class="label" style="color:#d8d3c9">Next project</span><h2 class="disp">${nx.name}</h2>
    <div class="clock"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="46"/><circle class="fg" cx="50" cy="50" r="46"/></svg><span>${String(idx + 2 > PROJECTS.length ? 1 : idx + 2).padStart(2, "0")}</span></div>
    <span class="label" style="color:#d8d3c9">Keep scrolling</span></div>
  </a>`;
  reveals();
  if (anim) {
    /* next project: the clock fills as you scroll, then it opens the next case */
    const fg = $(".clock .fg"); let going = false;
    ScrollTrigger.create({ trigger: ".next", start: "top top", end: "+=90%", pin: true, scrub: true,
      onUpdate: s => { fg.style.strokeDashoffset = 289 * (1 - s.progress); if (s.progress > .995 && !going) { going = true; go("project.html?p=" + nx.slug, "", nx.cover || nx.imgs[0]); } } });
    gsap.fromTo(".nx-bg img", { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".next", start: "top bottom", end: "+=190%", scrub: true } });
    gsap.from("nav", { y: -40, opacity: 0, duration: 1, delay: .3 });
    if (sessionStorage.getItem("tr")) {
      sessionStorage.removeItem("tr");
      gsap.fromTo(curtain, { y: 0 }, { y: "-100%", duration: 1.2, ease: "power3.inOut", delay: .25, onComplete: () => { gsap.set(curtain, { y: "100%" }); curtain.style.background = ""; sessionStorage.removeItem("trc"); } });
    }
  }
}
})();
