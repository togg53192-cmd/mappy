/* ============================================================
   main.js — bootstrap: splash → init game → init UI → run loop

   The click handler MUST be wired up synchronously so the user
   can press Begin Simulation even if the map's GeoJSON is still
   fetching (or failed to fetch — e.g. opened via file://).
   ============================================================ */

(function () {
  const splash = document.getElementById("splash");
  const btnStart = document.getElementById("btnStart");
  const fineEl = document.querySelector(".splash-fine");

  let uiReady = false;
  let uiError = null;
  let queuedStart = false;

  function doStart() {
    const options = {
      nukes: document.getElementById("optNukes").checked,
      blackSwans: document.getElementById("optBlackSwans").checked,
      chaos: document.getElementById("optChaos").checked,
    };
    const musicEnabled = document.getElementById("optMusic")?.checked ?? true;
    const llmEnabled = document.getElementById("optLLM")?.checked ?? false;
    try {
      Game.init(options);
    } catch (e) {
      console.error("Game.init failed", e);
      btnStart.textContent = "Init failed — see console";
      return;
    }
    splash.classList.add("hidden");
    try {
      UI.refreshHUD();
      UI.redrawTerritories();
      UI.redrawAttacks();
    } catch (e) { console.warn("UI redraw issue:", e); }
    Game.start();
    UI.toast("Simulation running — autonomy engaged");

    // music — start adaptive soundtrack
    if (typeof Music !== "undefined") Music.init(musicEnabled);

    // LLM — load asynchronously in the background; canned statements run
    // immediately, richer ones flow in once the model finishes loading.
    // The module is loaded as ES module so window.LLM may not exist yet
    // at click time — poll briefly.
    if (llmEnabled) {
      const tryInit = (attempts = 0) => {
        if (window.LLM) window.LLM.init();
        else if (attempts < 50) setTimeout(() => tryInit(attempts + 1), 200);
      };
      tryInit();
    }
  }

  // Wire click handler IMMEDIATELY so user can press the button.
  btnStart.addEventListener("click", () => {
    if (!uiReady) {
      queuedStart = true;
      btnStart.disabled = true;
      btnStart.textContent = "Loading world map…";
      if (fineEl) fineEl.textContent = "Fetching country borders — usually 1–3 seconds";
      return;
    }
    doStart();
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === " ") {
      if (!splash.classList.contains("hidden")) return;
      e.preventDefault();
      Game.togglePause();
      document.getElementById("btnPause").textContent = Game.state.paused ? "Resume" : "Pause";
    } else if (e.key === "1") document.querySelector('.speed-btn[data-speed="slow"]').click();
    else if (e.key === "2") document.querySelector('.speed-btn[data-speed="normal"]').click();
    else if (e.key === "3") document.querySelector('.speed-btn[data-speed="fast"]').click();
    else if (e.key === "4") document.querySelector('.speed-btn[data-speed="instant"]').click();
    else if (e.key === "s" || e.key === "S") document.getElementById("btnStep").click();
  });

  // Kick off UI bootstrap asynchronously
  (async () => {
    try {
      await UI.init();
    } catch (e) {
      console.error("UI.init failed:", e);
      uiError = e;
    }
    uiReady = true;
    if (queuedStart) {
      btnStart.disabled = false;
      btnStart.textContent = "Begin Simulation";
      if (fineEl) fineEl.textContent = "All factions are autonomous · No outcome is scripted";
      doStart();
    }
  })();
})();
