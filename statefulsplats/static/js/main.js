// StatefulSplats project page: lazy videos, the before/after video slider, tabs, BibTeX copy.
(() => {
  const VIDEOS = "static/videos/";
  const POSTERS = "static/posters/";

  // ---- lazy videos: load when near the viewport, unload when far (phones run out of decoders) ----
  function load(v) {
    if (!v.dataset.src || v.getAttribute("src") === v.dataset.src) return;
    v.src = v.dataset.src;
    if (v.autoplay) v.play().catch(() => unload(v));
  }
  function unload(v) {
    if (!v.getAttribute("src")) return;
    v.pause(); v.removeAttribute("src"); v.load();
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) (e.isIntersecting ? load : unload)(e.target);
  }, { rootMargin: "200px" });
  document.querySelectorAll("video.lazy").forEach((v) => io.observe(v));

  // ---- opening teaser: highlight the step on screen (start times in s, matched to scripts/make_teaser.sh) ----
  const TEASER_STEPS = [0, 3.0, 5.9, 9.7];
  const teaser = document.getElementById("teaser");
  const steps = document.querySelectorAll(".teaser-steps li");
  const pause = document.querySelector(".teaser-pause");
  function showStep() {
    const t = teaser.currentTime, n = TEASER_STEPS.length;
    steps.forEach((li, i) => {
      const a = TEASER_STEPS[i], b = i + 1 < n ? TEASER_STEPS[i + 1] : teaser.duration || a + 6;
      li.classList.toggle("on", t >= a && t < b);
      li.style.setProperty("--p", Math.max(0, Math.min(1, (t - a) / (b - a))).toFixed(3));
    });
    if (!teaser.paused) requestAnimationFrame(showStep);
  }
  teaser.addEventListener("play", () => { pause.classList.remove("paused"); pause.setAttribute("aria-label", "Pause video"); showStep(); });
  teaser.addEventListener("pause", () => { pause.classList.add("paused"); pause.setAttribute("aria-label", "Play video"); });
  pause.addEventListener("click", () => (teaser.paused ? teaser.play() : teaser.pause()));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) teaser.pause();
  teaser.play().catch(() => teaser.dispatchEvent(new Event("pause")));
  showStep();

  // ---- before / after video slider ----
  const ba = document.getElementById("ba");
  const before = ba.querySelector(".ba-before");
  const after = ba.querySelector(".ba-after");
  const handle = ba.querySelector(".ba-handle");
  let visible = false;

  function setScene(scene) {
    ba.dataset.scene = scene;
    before.poster = `${POSTERS}changes_${scene}_before.jpg`;
    after.poster = `${POSTERS}changes_${scene}_after.jpg`;
    if (visible) playPair(); else { unload(before); unload(after); }
  }
  function playPair() {
    const s = ba.dataset.scene;
    before.src = `${VIDEOS}changes_${s}_before.mp4`;
    after.src = `${VIDEOS}changes_${s}_after.mp4`;
    Promise.all([before.play(), after.play()]).catch(() => { unload(before); unload(after); });
  }
  // keep the two halves on the same frame
  before.addEventListener("timeupdate", () => {
    if (Math.abs(after.currentTime - before.currentTime) > 0.08) after.currentTime = before.currentTime;
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) playPair(); else { unload(before); unload(after); }
  }, { rootMargin: "200px" }).observe(ba);

  function setPos(pct) {
    pct = Math.max(0, Math.min(100, pct));
    ba.style.setProperty("--pos", pct + "%");
    handle.setAttribute("aria-valuenow", Math.round(pct));
  }
  let dragging = false;
  const fromEvent = (e) => {
    const r = ba.getBoundingClientRect();
    setPos(((e.clientX - r.left) / r.width) * 100);
  };
  ba.addEventListener("pointerdown", (e) => { dragging = true; ba.setPointerCapture(e.pointerId); fromEvent(e); });
  ba.addEventListener("pointermove", (e) => { if (dragging) fromEvent(e); });
  ba.addEventListener("pointerup", () => { dragging = false; });
  ba.addEventListener("pointercancel", () => { dragging = false; });
  handle.addEventListener("keydown", (e) => {
    const now = parseFloat(handle.getAttribute("aria-valuenow"));
    if (e.key === "ArrowLeft") { setPos(now - 5); e.preventDefault(); }
    if (e.key === "ArrowRight") { setPos(now + 5); e.preventDefault(); }
  });
  setScene(ba.dataset.scene);

  // ---- tabs ----
  document.querySelectorAll(".tabs").forEach((tabs) => {
    const target = document.getElementById(tabs.dataset.target);
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", x === b));
      if (b.dataset.scene) setScene(b.dataset.scene);
      if (b.dataset.img) target.src = `static/images/${b.dataset.img}.jpg`;
      if (b.dataset.video) {
        target.poster = `${POSTERS}${b.dataset.video}.jpg`;
        target.dataset.src = `${VIDEOS}${b.dataset.video}.mp4`;
        load(target);
      }
    });
  });

  // ---- light / dark toggle (remembered per browser when storage is available) ----
  const root = document.documentElement;
  try { const t = localStorage.getItem("theme"); if (t) root.dataset.theme = t; } catch {}
  document.querySelector(".theme").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  });

  // ---- BibTeX copy ----
  const copy = document.querySelector(".copy");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector(".bib code").innerText);
      copy.textContent = "Copied";
    } catch { copy.textContent = "Select and copy"; }
    setTimeout(() => (copy.textContent = "Copy"), 1600);
  });
})();
