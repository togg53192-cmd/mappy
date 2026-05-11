/* ============================================================
   audio.js — adaptive soundtrack
   Crossfades between classical/peaceful tracks and war themes
   based on simulation state (active wars, doomsday level).
   ============================================================ */

const Music = {
  peaceTracks: [],
  warTracks: [],
  current: null,
  enabled: false,
  unlocked: false,    // browser audio is unlocked after first user gesture
  pendingMode: null,
  switchCooldown: 0,
  fadeMs: 1800,
  targetVolume: 0.42,

  init(enabled) {
    this.enabled = !!enabled;
    this.peaceTracks = [
      document.getElementById("audioPeace1"),
      document.getElementById("audioPeace2"),
    ].filter(Boolean);
    this.warTracks = [
      document.getElementById("audioWar1"),
      document.getElementById("audioWar2"),
    ].filter(Boolean);
    [...this.peaceTracks, ...this.warTracks].forEach(a => { a.volume = 0; });
    if (!this.enabled) return;

    // unlock & start on first user gesture
    const unlock = () => {
      this.unlocked = true;
      this.applyMode("peace");
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    // hook up mute button
    const btn = document.getElementById("btnMusic");
    if (btn) {
      btn.addEventListener("click", () => {
        this.enabled = !this.enabled;
        btn.textContent = this.enabled ? "🔊" : "🔇";
        btn.classList.toggle("muted", !this.enabled);
        if (!this.enabled) this.fadeOutAll();
        else if (this.unlocked) this.applyMode(this.currentMode());
      });
    }

    // watch the sim for mode changes
    if (typeof Game !== "undefined") {
      Game.on("tick", () => {
        if (!this.enabled || !this.unlocked) return;
        if (this.switchCooldown > 0) { this.switchCooldown--; return; }
        const desired = this.currentMode();
        if (this.current && this.current.dataset.mode === desired) return;
        this.applyMode(desired);
        this.switchCooldown = 12; // don't whiplash modes every tick
      });
      Game.on("nukeLaunch", () => {
        if (this.enabled && this.unlocked) this.applyMode("war", true);
      });
    }
  },

  currentMode() {
    if (!Game?.state) return "peace";
    const s = Game.state;
    if (s.wars.length >= 1 || s.doomsday > 55 || s.nukesLaunched > 0) return "war";
    return "peace";
  },

  pickTrack(mode) {
    const pool = mode === "war" ? this.warTracks : this.peaceTracks;
    if (!pool.length) return null;
    const t = pool[Math.floor(Math.random() * pool.length)];
    t.dataset.mode = mode;
    return t;
  },

  applyMode(mode, force) {
    if (!this.unlocked) return;
    const t = this.pickTrack(mode);
    if (!t) return;
    if (this.current === t && !force) return;
    const prev = this.current;
    this.current = t;
    try {
      t.currentTime = t.currentTime || 0;
      const p = t.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
    this.fade(t, this.targetVolume);
    if (prev && prev !== t) this.fade(prev, 0, () => { try { prev.pause(); } catch(e){} });
  },

  fade(el, to, done) {
    const from = el.volume;
    const start = performance.now();
    const dur = this.fadeMs;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      el.volume = from + (to - from) * t;
      if (t < 1) requestAnimationFrame(step);
      else if (done) done();
    };
    requestAnimationFrame(step);
  },

  fadeOutAll() {
    [...this.peaceTracks, ...this.warTracks].forEach(a => {
      this.fade(a, 0, () => { try { a.pause(); } catch (e) {} });
    });
    this.current = null;
  },
};
