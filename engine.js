/* ============================================================
   engine.js — simulation core, AI decision making, combat, nukes
   All state lives in Game.state. UI subscribes to events via
   Game.on(eventName, fn).
   ============================================================ */

const Game = {
  state: null,
  options: null,
  listeners: {},
  speedMs: { slow: 9000, normal: 4000, fast: 1200, instant: 200 },
  _timer: null,

  // ---------- pub/sub ----------
  on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
  emit(ev, payload) { (this.listeners[ev] || []).forEach(fn => { try { fn(payload); } catch(e) { console.error(e); } }); },

  // ---------- helpers ----------
  pairKey(a, b) { return [a, b].sort().join("-"); },
  getRelation(a, b) {
    if (a === b) return 1;
    const k = this.pairKey(a, b);
    return this.state.relations[k] ?? 0;
  },
  setRelation(a, b, v) {
    if (a === b) return;
    const k = this.pairKey(a, b);
    this.state.relations[k] = Math.max(-1, Math.min(1, v));
  },
  bumpRelation(a, b, delta) { this.setRelation(a, b, this.getRelation(a, b) + delta); },

  getTension(a, b) {
    if (a === b) return 0;
    return this.state.tensions[this.pairKey(a, b)] ?? 0;
  },
  setTension(a, b, v) {
    if (a === b) return;
    this.state.tensions[this.pairKey(a, b)] = Math.max(0, Math.min(100, v));
  },
  bumpTension(a, b, delta) { this.setTension(a, b, this.getTension(a, b) + delta); },
  haversine(a, b) {
    const [la1, lo1] = a, [la2, lo2] = b;
    const R = 6371, toRad = d => d * Math.PI / 180;
    const dLat = toRad(la2 - la1), dLon = toRad(lo2 - lo1);
    const x = Math.sin(dLat/2)**2 + Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(dLon/2)**2;
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
  },
  rng() { return Math.random(); },
  pick(arr) { return arr[Math.floor(this.rng() * arr.length)]; },
  weightedPick(items) {
    // items: [{ value, weight }]
    const total = items.reduce((s, x) => s + Math.max(0, x.weight), 0);
    if (total <= 0) return items[0]?.value;
    let r = this.rng() * total;
    for (const it of items) { r -= Math.max(0, it.weight); if (r <= 0) return it.value; }
    return items[items.length - 1].value;
  },

  // ---------- bootstrap ----------
  init(options) {
    this.options = options || { nukes: true, blackSwans: true, chaos: false };
    const countries = {};
    for (const [iso, c] of Object.entries(COUNTRIES)) {
      const personality = { ...c.personality };
      if (this.options.chaos) {
        for (const k of Object.keys(personality)) {
          personality[k] = Math.max(0, Math.min(1, personality[k] + (Math.random() - 0.5) * 0.6));
        }
      }
      countries[iso] = {
        iso, ref: c,
        gdp: c.gdp, gdpBase: c.gdp,
        military: { ...c.military },
        militaryMax: { ...c.military },
        nukes: this.options.nukes ? c.nukes : 0,
        morale: 1.0,
        alliances: new Set(),
        atWarWith: new Set(),
        sanctionedBy: new Set(),
        sanctioning: new Set(),
        territories: new Set([iso]),
        fallen: false,
        nukedSelf: false, // capital nuked
        sufferedNukes: 0,
        deliveredNukes: 0,
        personality,
        mood: "calm",
        lastAction: null,
        lastActionDay: -10,
        successOps: 0,
        failedOps: 0,
        announcedRecently: -10,
        threatened: new Set(),
        proxyTargets: new Set(),
      };
    }

    const state = {
      day: 1,
      paused: false,
      speed: "slow",
      countries,
      alliances: new Set(),
      wars: [],
      relations: {},
      tensions: {},  // pairKey -> 0..100, "how close is this pair to war"
      territory: {}, // ISO -> ownerISO
      doomsday: 28, // 0..100
      casualties: 0,
      nukesLaunched: 0,
      cyberOps: 0,
      log: [],
      announcements: [],
      ended: false,
      endResult: null,
      worldEvent: null,
      worldEventEnds: 0,
      tension: "Calm",
      achievements: new Set(),
      coldPeaceCounter: 0,
      pendingEffects: [], // animations etc.
    };
    this.state = state;

    // territory ownership = self
    for (const iso of Object.keys(countries)) state.territory[iso] = iso;

    // bootstrap relations (normalize keys to sorted-pair form)
    // and seed tension from hostile relations so simmering rivalries
    // start the sim already simmering, but most still well below war.
    for (const [k, v] of Object.entries(INITIAL_RELATIONS)) {
      const [a, b] = k.split("-");
      if (!countries[a] || !countries[b]) continue;
      const pk = this.pairKey(a, b);
      state.relations[pk] = v;
      if (v < 0) state.tensions[pk] = Math.round(Math.max(0, -v * 65)); // -0.85 → 55
    }

    // bootstrap alliances
    for (const [a, b] of INITIAL_ALLIANCES) {
      if (!countries[a] || !countries[b]) continue;
      const k = this.pairKey(a, b);
      state.alliances.add(k);
      countries[a].alliances.add(b);
      countries[b].alliances.add(a);
      this.bumpRelation(a, b, 0.6);
    }

    // bloc-mates auto-friendly
    const blocMembers = {};
    for (const [iso, c] of Object.entries(COUNTRIES)) {
      for (const b of c.blocs) (blocMembers[b] = blocMembers[b] || []).push(iso);
    }
    for (const [bloc, members] of Object.entries(blocMembers)) {
      for (let i = 0; i < members.length; i++) {
        for (let j = i+1; j < members.length; j++) {
          this.bumpRelation(members[i], members[j], 0.25);
        }
      }
    }

    // bootstrap initial wars
    for (const w of INITIAL_WARS) {
      if (!countries[w.attacker] || !countries[w.defender]) continue;
      this.startWar(w.attacker, w.defender, { silent: true, since: w.since });
    }

    this.logEvent({ tag: "event", text: "Simulation begins. The 2026 world enters its most dangerous chapter." });
    this.emit("init", this.state);
  },

  // ---------- main loop ----------
  start() {
    this.stop();
    if (this.state.ended) return;
    const ms = this.speedMs[this.state.speed] || 1500;
    this._timer = setInterval(() => { if (!this.state.paused) this.tick(); }, ms);
  },
  stop() { if (this._timer) clearInterval(this._timer); this._timer = null; },
  setSpeed(s) {
    this.state.speed = s;
    if (this._timer) this.start();
    this.emit("speedChange", s);
  },
  pause() { this.state.paused = true; this.emit("pauseChange", true); },
  resume() { this.state.paused = false; this.emit("pauseChange", false); },
  togglePause() { this.state.paused ? this.resume() : this.pause(); },

  tick() {
    if (this.state.ended) return;
    const s = this.state;
    s.day += 1;

    // 1. each country chooses an action
    const actions = [];
    for (const [iso, country] of Object.entries(s.countries)) {
      if (country.fallen) continue;
      // chance of action per tick depends on whether at war
      const actChance = country.atWarWith.size > 0 ? 0.18 : 0.035;
      if (this.rng() > actChance) continue;
      const action = AI.choose(country, s, this);
      if (action) actions.push({ actor: iso, action });
    }

    // 2. execute actions
    for (const { actor, action } of actions) this.execute(actor, action);

    // 3. resolve ongoing wars (combat tick)
    this.resolveWars();

    // 4. economy & regen
    this.updateEconomy();

    // 5. random events
    if (this.options.blackSwans && this.rng() < 0.025) this.triggerBlackSwan();
    if (s.worldEvent && s.day >= s.worldEventEnds) {
      this.logEvent({ tag: "event", text: `${s.worldEvent.name} subsides.` });
      s.worldEvent = null;
    }

    // 6. doomsday + tension
    this.updateDoomsday();

    // 7. check end conditions
    this.checkEndConditions();

    this.emit("tick", s);
  },

  // ---------- doomsday / tension ----------
  updateDoomsday() {
    const s = this.state;
    let d = s.doomsday;
    const wars = s.wars.length;
    const nukers = Object.values(s.countries).filter(c => c.nukes > 0 && c.atWarWith.size > 0).length;
    const nukesUsed = s.nukesLaunched;
    // pressures
    d += wars * 0.05;
    d += nukers * 0.04;
    d += nukesUsed * 4.0;
    // peace pull
    if (wars === 0) d -= 0.6;
    if (wars <= 2) d -= 0.1;
    if (s.day - (s._lastNukeDay || 0) > 30) d -= 0.05;
    // clamp
    d = Math.max(0, Math.min(100, d));
    s.doomsday = d;
    s.tension = d < 30 ? "Calm" : d < 50 ? "Edgy" : d < 70 ? "Tense" : d < 88 ? "Critical" : "Catastrophic";
    if (d >= 100) {
      this.endGame({
        title: "Mutually Assured Destruction",
        summary: "The Doomsday Clock struck midnight. Multiple strategic exchanges ignited the chain reaction. Surface life is no longer viable.",
        kind: "mad"
      });
    }
  },

  // ---------- economy ----------
  updateEconomy() {
    const s = this.state;
    for (const c of Object.values(s.countries)) {
      if (c.fallen) continue;
      // gdp recovery
      const factor = c.sanctionedBy.size > 0 ? 0.985 - 0.005 * c.sanctionedBy.size : 1.002;
      c.gdp = Math.max(0.5, c.gdp * factor);
      // military regen toward max, scaled by GDP
      const regen = (c.gdp / Math.max(1, c.gdpBase)) * 0.35;
      for (const k of Object.keys(c.military)) {
        const cap = c.militaryMax[k];
        if (c.military[k] < cap) c.military[k] = Math.min(cap, c.military[k] + regen);
      }
      // morale recover
      if (c.atWarWith.size === 0 && c.morale < 1) c.morale = Math.min(1, c.morale + 0.01);
    }
    // tension naturally decays a touch each day if no active war between pair
    const decay = 0.25;
    for (const k of Object.keys(s.tensions)) {
      const [a, b] = k.split("-");
      const A = s.countries[a], B = s.countries[b];
      if (!A || !B) continue;
      if (A.atWarWith.has(b)) { s.tensions[k] = 100; continue; }
      s.tensions[k] = Math.max(0, s.tensions[k] - decay);
    }
  },

  // ---------- war management ----------
  startWar(attacker, defender, opts = {}) {
    const s = this.state;
    const A = s.countries[attacker], B = s.countries[defender];
    if (!A || !B || A.fallen || B.fallen) return;
    if (A.atWarWith.has(defender)) return;
    A.atWarWith.add(defender); B.atWarWith.add(attacker);
    A.mood = "mobilized"; B.mood = "alert";
    this.bumpRelation(attacker, defender, -0.6);
    this.setTension(attacker, defender, 100);
    // war-progress: 0..100 toward defender capitulation; negative toward attacker repulse
    const war = {
      attacker, defender, since: opts.since ?? s.day,
      progress: 0, // 0..100 = territory captured / capital approaches falling
      stalemateAt: -1,
      attackerCasualties: 0, defenderCasualties: 0,
    };
    s.wars.push(war);
    if (!opts.silent) {
      this.logEvent({ tag: "war", text: `<strong>${A.ref.name}</strong> declares war on <strong>${B.ref.name}</strong>.` });
      this.emit("warDeclared", { attacker, defender });
      this.handleAllianceTriggers(attacker, defender);
    }
  },

  // When a war starts, B's allies react. They don't always declare war —
  // a small NATO ally won't fight Russia directly, but they'll send aid,
  // condemn loudly, expel diplomats, and raise tension with the attacker.
  handleAllianceTriggers(attacker, defender) {
    const s = this.state;
    const A = s.countries[attacker], B = s.countries[defender];
    if (!A || !B) return;
    const attackerIsSuper = A.nukes >= 150 || A.gdp >= 60;
    for (const allyIso of B.alliances) {
      const ally = s.countries[allyIso];
      if (!ally || ally.fallen || ally.atWarWith.has(attacker)) continue;
      const p = ally.personality;
      const hostility = Math.max(0, -this.getRelation(allyIso, attacker));
      const joinScore = p.loyalty * 0.55 + hostility * 0.45 - p.risk * 0.5
        - (attackerIsSuper ? 0.55 : 0)
        - (A.nukes > 0 ? 0.20 : 0);
      const aidScore = p.loyalty * 0.7 + hostility * 0.5 - p.risk * 0.1;

      // tier of response
      if (joinScore > 0.55 && this.rng() < joinScore * 0.5) {
        // direct entry into war (rare against superpowers)
        this.startWar(allyIso, attacker, { silent: false });
        this.logEvent({ tag: "ally", text: `<strong>${ally.ref.name}</strong> invokes mutual defense and joins <strong>${B.ref.name}</strong> against <strong>${A.ref.name}</strong>.` });
      } else if (aidScore > 0.55) {
        // weapons aid + diplomatic condemnation
        this.execute(allyIso, { type: "WEAPONS_AID", target: defender, against: attacker });
        if (this.rng() < 0.55) this.execute(allyIso, { type: "CONDEMNATION", target: attacker });
        if (this.rng() < 0.3) this.execute(allyIso, { type: "EMBASSY_EXPULSION", target: attacker });
      } else if (aidScore > 0.25) {
        // mere condemnation
        this.execute(allyIso, { type: "CONDEMNATION", target: attacker });
      }
    }
  },

  endWar(attacker, defender, reason) {
    const s = this.state;
    const A = s.countries[attacker], B = s.countries[defender];
    if (!A || !B) return;
    A.atWarWith.delete(defender); B.atWarWith.delete(attacker);
    s.wars = s.wars.filter(w => !(w.attacker === attacker && w.defender === defender));
    this.bumpRelation(attacker, defender, 0.1);
    this.logEvent({ tag: "diplo", text: `Hostilities end between ${A.ref.name} and ${B.ref.name}${reason ? ` — ${reason}` : ""}.` });
  },

  resolveWars() {
    const s = this.state;
    for (const war of [...s.wars]) {
      const A = s.countries[war.attacker], B = s.countries[war.defender];
      if (!A || !B || A.fallen || B.fallen) continue;
      const ap = this.combatPower(A);
      const bp = this.combatPower(B) * 1.18; // defender's-ground bonus
      const ratio = ap / (bp + 1);
      // very slow attrition — wars are years-long affairs
      const attDmg = (0.55 + this.rng() * 1.1) / Math.max(0.7, ratio);
      const defDmg = (0.55 + this.rng() * 1.1) * Math.min(1.5, ratio);
      this.degradeMilitary(A, attDmg);
      this.degradeMilitary(B, defDmg);
      const casA = Math.round(attDmg * 14000 + this.rng() * 6000);
      const casB = Math.round(defDmg * 16000 + this.rng() * 9000);
      war.attackerCasualties += casA; war.defenderCasualties += casB;
      s.casualties += casA + casB;
      A.morale = Math.max(0.05, A.morale - 0.005);
      B.morale = Math.max(0.05, B.morale - 0.008);
      // war progress — moves faster than attrition so the OCCUPATION
      // visualization on the map is actually visible to the viewer.
      // A clearly-stronger attacker (ratio ≈ 1.6) advances ~1.2%/tick.
      const delta = (ratio - 1.0) * 1.6 + (this.rng() - 0.4) * 0.5;
      war.progress = Math.max(-60, Math.min(110, war.progress + delta));

      // periodic flavor log every ~14 days
      if ((s.day - war.since) % 14 === 0 && s.day !== war.since) {
        if (war.progress > 30) {
          this.logEvent({ tag: "war", text: `${A.ref.name} advances inside ${B.ref.name} — ${Math.round(war.progress)}% of front secured.` });
        } else if (war.progress < -15) {
          this.logEvent({ tag: "war", text: `${B.ref.name} repels ${A.ref.name}'s offensive. Front rolled back.` });
        } else {
          this.logEvent({ tag: "war", text: `${A.ref.name}–${B.ref.name} front grinds on. Combined casualties pass ${this.fmtNum(war.attackerCasualties + war.defenderCasualties)}.` });
        }
      }

      // capital fall — needs progress ≥ 100 AND defender drained
      const Bdrained = (B.military.ground + B.military.air) < 18 || B.morale < 0.22;
      if (war.progress >= 100 && Bdrained && this.rng() < 0.4) {
        this.captureCountry(war.attacker, war.defender);
        continue;
      }
      // attacker repulsed
      if (war.progress <= -50 || (A.morale < 0.22 && ratio < 0.7)) {
        this.endWar(war.attacker, war.defender, `${A.ref.name} withdraws — operation collapsed`);
        continue;
      }
      // long exhaustion
      if (s.day - war.since > 400 && Math.abs(war.progress) < 25 && this.rng() < 0.04) {
        this.endWar(war.attacker, war.defender, "exhaustion ceasefire");
      }
    }
  },

  fmtNum(n) {
    if (n < 1e3) return n;
    if (n < 1e6) return (n/1e3).toFixed(0) + "K";
    return (n/1e6).toFixed(2) + "M";
  },

  combatPower(c) {
    if (!c) return 0;
    return (c.military.ground + c.military.air * 0.9 + c.military.naval * 0.6 + c.military.missiles * 0.7) * c.morale * (c.gdp / Math.max(1, c.gdpBase) * 0.5 + 0.5);
  },

  degradeMilitary(c, amount) {
    const slots = ["ground", "air", "naval", "missiles"];
    for (const k of slots) {
      const lose = amount * (0.18 + this.rng() * 0.12);
      c.military[k] = Math.max(0, c.military[k] - lose);
    }
  },

  captureCountry(attacker, defender) {
    const s = this.state;
    const A = s.countries[attacker], B = s.countries[defender];
    if (!A || !B) return;
    B.fallen = true;
    // transfer all of B's territories to A
    for (const t of [...B.territories]) {
      s.territory[t] = attacker;
      A.territories.add(t);
      B.territories.delete(t);
    }
    // end all wars involving B
    s.wars = s.wars.filter(w => w.attacker !== defender && w.defender !== defender && w.defender !== defender);
    s.wars = s.wars.filter(w => !(w.attacker === attacker && w.defender === defender));
    // Other attackers of B also "win"
    for (const c of Object.values(s.countries)) c.atWarWith.delete(defender);
    B.atWarWith.clear();
    B.alliances.clear();
    A.successOps++;
    this.logEvent({ tag: "war", text: `<strong>${B.ref.name}</strong> falls. ${A.ref.name} forces enter ${B.ref.capital}. Territory transferred.` });
    this.emit("territoryCapture", { attacker, defender });
    this.unlock("Empire Falls", `${B.ref.name} has fallen — first major capital captured.`);
  },

  // ---------- nuclear ----------
  launchNuke(attacker, target, kind) {
    const s = this.state;
    const A = s.countries[attacker], B = s.countries[target];
    if (!A || !B || A.nukes <= 0) return;
    A.nukes -= kind === "strategic" ? 8 : 1;
    A.deliveredNukes += kind === "strategic" ? 8 : 1;
    s.nukesLaunched += 1;
    s._lastNukeDay = s.day;
    this.emit("nukeLaunch", { attacker, target, kind });
    // damage
    if (kind === "tactical") {
      this.degradeMilitary(B, 22);
      B.gdp *= 0.92;
      B.morale = Math.max(0.05, B.morale - 0.18);
      const dead = 800000 + Math.floor(this.rng() * 1500000);
      s.casualties += dead;
      this.logEvent({ tag: "nuke", text: `☢ <strong>${A.ref.name}</strong> detonates a TACTICAL nuke against <strong>${B.ref.name}</strong>. ~${(dead/1e6).toFixed(2)}M dead.` });
      this.unlock("First Mushroom", "A nuclear weapon has been used in anger for the first time since 1945.");
    } else {
      this.degradeMilitary(B, 65);
      B.gdp *= 0.55;
      B.morale = Math.max(0.02, B.morale - 0.45);
      B.nukedSelf = true;
      const dead = 6000000 + Math.floor(this.rng() * 18000000);
      s.casualties += dead;
      this.logEvent({ tag: "nuke", text: `☢☢☢ <strong>${A.ref.name}</strong> launches STRATEGIC nuclear strike on <strong>${B.ref.name}</strong>. ~${(dead/1e6).toFixed(0)}M dead.` });
      this.unlock("City Killer", "First strategic nuclear strike on civilian centers.");
    }
    // doomsday
    s.doomsday += kind === "strategic" ? 14 : 5;
    // hatred boost
    this.bumpRelation(attacker, target, -1);
    // retaliation? B uses nukes if it has them and is not fallen
    if (B.nukes > 0 && !B.fallen) {
      // doctrine check
      const willing = B.personality.nuclear + B.personality.vengeance * 0.5;
      if (willing > 0.4 && this.rng() < willing) {
        const retKind = kind === "strategic" ? "strategic" : (B.personality.nuclear > 0.5 ? "strategic" : "tactical");
        // delay retaliation slightly into next tick by queueing
        s.pendingEffects.push({ type: "retaliate", attacker: target, target: attacker, kind: retKind });
      }
    }
    // Israel-tier: existential trigger
    this.checkExistentialNuke(B);
    // global allies of target — outrage
    for (const ally of B.alliances) {
      this.bumpRelation(ally, attacker, -0.3);
    }
  },

  checkExistentialNuke(country) {
    if (!country || country.fallen || country.nukes <= 0) return;
    // huge military loss + morale collapse → may go full Samson
    const remaining = country.military.ground + country.military.air;
    if (remaining < 12 && country.morale < 0.3 && country.personality.nuclear > 0.3) {
      // pick worst enemy
      const enemies = [...country.atWarWith].sort((a, b) => this.getRelation(country.iso, a) - this.getRelation(country.iso, b));
      if (enemies.length === 0) return;
      const target = enemies[0];
      this.state.pendingEffects.push({ type: "retaliate", attacker: country.iso, target, kind: "strategic" });
    }
  },

  // ---------- random events ----------
  triggerBlackSwan() {
    const events = [
      () => this.evPandemic(),
      () => this.evAsteroid(),
      () => this.evClimate(),
      () => this.evAIuprising(),
      () => this.evOilFind(),
      () => this.evCoup(),
      () => this.evLeak(),
      () => this.evCult(),
      () => this.evSolarFlare(),
      () => this.evMassDefection(),
    ];
    this.pick(events)();
  },

  evPandemic() {
    const s = this.state;
    s.worldEvent = { name: "Global Pandemic", kind: "pandemic" };
    s.worldEventEnds = s.day + 60;
    for (const c of Object.values(s.countries)) c.gdp *= 0.85;
    this.logEvent({ tag: "event", text: "🦠 A new pandemic spreads across borders. Global GDP -15%." });
  },
  evAsteroid() {
    const s = this.state;
    const c = this.pick(Object.values(s.countries).filter(x => !x.fallen));
    if (!c) return;
    this.degradeMilitary(c, 30);
    c.gdp *= 0.7;
    s.casualties += 2_000_000;
    this.logEvent({ tag: "event", text: `☄️ A meteor strike devastates ${c.ref.name}. Military and economy crippled.` });
  },
  evClimate() {
    const s = this.state;
    s.worldEvent = { name: "Climate Crisis", kind: "climate" };
    s.worldEventEnds = s.day + 90;
    for (const c of Object.values(s.countries)) c.gdp *= 0.9;
    this.logEvent({ tag: "event", text: "🌊 Once-in-a-century climate disasters cascade. Coastal economies stagger." });
  },
  evAIuprising() {
    const s = this.state;
    const techs = ["USA", "CHN", "RUS", "IND", "ISR", "GBR", "JPN", "KOR"];
    const iso = this.pick(techs);
    const c = s.countries[iso];
    if (!c || c.fallen) return;
    c.personality.aggression = Math.min(1, c.personality.aggression + 0.25);
    c.personality.risk = Math.min(1, c.personality.risk + 0.3);
    c.personality.loyalty *= 0.5;
    this.logEvent({ tag: "event", text: `🤖 A frontier AI in ${c.ref.name} achieves recursive self-improvement. Doctrine recalibrated.` });
    this.unlock("Singularity", `${c.ref.name} just changed.`);
  },
  evOilFind() {
    const s = this.state;
    const c = this.pick(Object.values(s.countries).filter(x => !x.fallen));
    if (!c) return;
    c.gdp *= 1.4;
    c.gdpBase *= 1.15;
    this.logEvent({ tag: "econ", text: `⛽ Massive new energy reserves discovered in ${c.ref.name}.` });
  },
  evCoup() {
    const s = this.state;
    const c = this.pick(Object.values(s.countries).filter(x => !x.fallen && x.gdp < 30));
    if (!c) return;
    // flip personality / break alliances
    for (const a of [...c.alliances]) {
      s.countries[a]?.alliances.delete(c.iso);
      c.alliances.delete(a);
      s.alliances.delete(this.pairKey(c.iso, a));
    }
    c.personality.aggression = Math.min(1, c.personality.aggression + 0.2);
    c.personality.loyalty *= 0.4;
    this.logEvent({ tag: "diplo", text: `🪖 A military coup topples the government in ${c.ref.name}. All alliances dissolved.` });
  },
  evLeak() {
    const s = this.state;
    const arr = Object.values(s.countries);
    const a = this.pick(arr); const b = this.pick(arr);
    if (!a || !b || a === b) return;
    this.bumpRelation(a.iso, b.iso, -0.4);
    this.logEvent({ tag: "diplo", text: `📡 Whistleblower dump reveals ${a.ref.name} ran black-ops inside ${b.ref.name}.` });
  },
  evCult() {
    const c = this.pick(Object.values(this.state.countries).filter(x => !x.fallen));
    if (!c) return;
    c.personality.aggression = Math.min(1, c.personality.aggression + 0.3);
    c.personality.risk = Math.min(1, c.personality.risk + 0.3);
    this.logEvent({ tag: "event", text: `🔥 Apocalyptic movement seizes power in ${c.ref.name}. Risk profile doubles.` });
  },
  evSolarFlare() {
    const s = this.state;
    s.worldEvent = { name: "Carrington Event", kind: "flare" };
    s.worldEventEnds = s.day + 14;
    for (const c of Object.values(s.countries)) c.military.missiles *= 0.6;
    this.logEvent({ tag: "event", text: "⚡ Massive solar flare disables guidance systems globally. Missiles offline 14d." });
  },
  evMassDefection() {
    const s = this.state;
    const arr = Object.values(s.countries).filter(x => !x.fallen && x.alliances.size > 0);
    const c = this.pick(arr);
    if (!c) return;
    const a = [...c.alliances][0];
    if (!a) return;
    s.alliances.delete(this.pairKey(c.iso, a));
    c.alliances.delete(a); s.countries[a].alliances.delete(c.iso);
    this.bumpRelation(c.iso, a, -0.3);
    this.logEvent({ tag: "diplo", text: `📜 ${c.ref.name} unilaterally exits its pact with ${s.countries[a].ref.name}.` });
  },

  // ---------- action execution ----------
  execute(actorIso, action) {
    const s = this.state;
    const A = s.countries[actorIso];
    if (!A || A.fallen) return;
    A.lastAction = action.type; A.lastActionDay = s.day;

    switch (action.type) {
      case "DECLARE_WAR": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        if (A.atWarWith.has(target)) return; // already at war — silently abort
        this.startWar(actorIso, target);
        this.maybeAnnounce(actorIso, "war", target);
        break;
      }
      case "INVADE": {
        // already at war: just press the offensive (handled in resolveWars)
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        // small immediate damage
        this.degradeMilitary(B, 4);
        s.casualties += 50000;
        break;
      }
      case "PROPOSE_ALLIANCE": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        if (A.alliances.has(target)) return;
        const willing = (this.getRelation(actorIso, target) + 1) / 2 * B.personality.loyalty;
        const sharedEnemies = [...A.atWarWith].filter(e => B.atWarWith.has(e) || this.getRelation(target, e) < -0.3).length;
        const score = willing + sharedEnemies * 0.18 - B.personality.aggression * 0.1;
        if (score > 0.55 && this.rng() < score) {
          A.alliances.add(target); B.alliances.add(actorIso);
          s.alliances.add(this.pairKey(actorIso, target));
          this.bumpRelation(actorIso, target, 0.4);
          this.logEvent({ tag: "ally", text: `🤝 ${A.ref.name} and ${B.ref.name} sign a mutual defense pact.` });
          this.maybeAnnounce(actorIso, "ally", target);
        } else {
          this.bumpRelation(actorIso, target, -0.05);
          this.logEvent({ tag: "diplo", text: `${B.ref.name} declines an alliance offer from ${A.ref.name}.` });
        }
        break;
      }
      case "BREAK_ALLIANCE": {
        const target = action.target;
        if (!A.alliances.has(target)) return;
        A.alliances.delete(target); s.countries[target]?.alliances.delete(actorIso);
        s.alliances.delete(this.pairKey(actorIso, target));
        this.bumpRelation(actorIso, target, -0.3);
        this.logEvent({ tag: "diplo", text: `${A.ref.name} withdraws from its alliance with ${s.countries[target].ref.name}.` });
        break;
      }
      case "CONDEMNATION": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        this.bumpRelation(actorIso, target, -0.05);
        this.bumpTension(actorIso, target, 4);
        this.logEvent({ tag: "diplo", text: `🗣 ${A.ref.name} formally condemns ${B.ref.name}'s actions on the international stage.` });
        break;
      }
      case "EMBASSY_EXPULSION": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        this.bumpRelation(actorIso, target, -0.15);
        this.bumpTension(actorIso, target, 14);
        this.logEvent({ tag: "diplo", text: `🛂 ${A.ref.name} expels ${B.ref.name}'s diplomats. Embassy reduced to skeleton crew.` });
        break;
      }
      case "JOINT_EXERCISE": {
        // signal of force projection toward a rival
        const partner = action.partner;
        const rival = action.rival;
        const P = s.countries[partner], R = s.countries[rival];
        if (!P || !R) return;
        this.bumpTension(actorIso, rival, 9);
        this.bumpTension(partner, rival, 5);
        this.bumpRelation(actorIso, partner, 0.05);
        this.logEvent({ tag: "diplo", text: `🪖 ${A.ref.name} and ${P.ref.name} conduct large-scale joint exercises — ${R.ref.name} protests.` });
        break;
      }
      case "WEAPONS_AID": {
        const target = action.target;
        const against = action.against;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        // boost recipient military
        for (const k of Object.keys(B.military)) {
          B.militaryMax[k] *= 1.015;
          B.military[k] = Math.min(B.militaryMax[k] * 1.1, B.military[k] + 2.5);
        }
        B.morale = Math.min(1, B.morale + 0.04);
        this.bumpRelation(actorIso, target, 0.08);
        if (against && s.countries[against]) {
          this.bumpTension(actorIso, against, 11);
          this.bumpRelation(actorIso, against, -0.08);
          this.logEvent({ tag: "ally", text: `📦 ${A.ref.name} delivers a major weapons package to ${B.ref.name} for the fight against ${s.countries[against].ref.name}.` });
        } else {
          this.logEvent({ tag: "ally", text: `📦 ${A.ref.name} signs a major arms-aid agreement with ${B.ref.name}.` });
        }
        break;
      }
      case "SANCTION": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen || A.sanctioning.has(target)) return;
        A.sanctioning.add(target); B.sanctionedBy.add(actorIso);
        this.bumpRelation(actorIso, target, -0.15);
        this.bumpTension(actorIso, target, 7);
        this.logEvent({ tag: "econ", text: `📉 ${A.ref.name} imposes economic sanctions on ${B.ref.name}.` });
        break;
      }
      case "CYBER_STRIKE": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        s.cyberOps += 1;
        B.gdp *= 0.97;
        this.degradeMilitary(B, 1.5);
        this.bumpRelation(actorIso, target, -0.1);
        this.bumpTension(actorIso, target, 10);
        this.logEvent({ tag: "cyber", text: `💻 ${A.ref.name} executes major cyber-strike against ${B.ref.name}'s infrastructure.` });
        break;
      }
      case "PROXY_STRIKE": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        this.degradeMilitary(B, 2);
        s.casualties += 8000;
        A.proxyTargets.add(target);
        this.bumpRelation(actorIso, target, -0.15);
        this.bumpTension(actorIso, target, 18);
        this.logEvent({ tag: "war", text: `🎭 Proxy forces backed by ${A.ref.name} strike inside ${B.ref.name}.` });
        break;
      }
      case "NUCLEAR_THREAT": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        A.threatened.add(target);
        s.doomsday += 2;
        this.bumpRelation(actorIso, target, -0.25);
        this.bumpTension(actorIso, target, 25);
        this.logEvent({ tag: "nuke", text: `⚠️ ${A.ref.name} issues open nuclear threat against ${B.ref.name}.` });
        this.maybeAnnounce(actorIso, "threat", target);
        break;
      }
      case "TACTICAL_NUKE": {
        if (!this.options.nukes) return;
        this.launchNuke(actorIso, action.target, "tactical");
        break;
      }
      case "STRATEGIC_NUKE": {
        if (!this.options.nukes) return;
        this.launchNuke(actorIso, action.target, "strategic");
        break;
      }
      case "FORTIFY": {
        for (const k of Object.keys(A.military)) A.military[k] = Math.min(A.militaryMax[k] * 1.1, A.military[k] + 1.5);
        break;
      }
      case "REARM": {
        const cost = 0.5;
        if (A.gdp > cost) {
          A.gdp -= cost;
          for (const k of Object.keys(A.military)) {
            A.militaryMax[k] *= 1.01;
            A.military[k] = Math.min(A.militaryMax[k], A.military[k] + 1);
          }
        }
        break;
      }
      case "ULTIMATUM": {
        const target = action.target;
        const B = s.countries[target];
        if (!B || B.fallen) return;
        // demand peace if at war
        if (A.atWarWith.has(target) && B.morale < 0.4 && this.rng() < 0.4) {
          this.endWar(actorIso, target, "ultimatum accepted");
        } else {
          this.bumpRelation(actorIso, target, -0.1);
          this.logEvent({ tag: "diplo", text: `${A.ref.name} issues ultimatum to ${B.ref.name}; rejected.` });
        }
        break;
      }
    }

    // process retaliation queue (deferred nukes etc.)
    while (s.pendingEffects.length) {
      const eff = s.pendingEffects.shift();
      if (eff.type === "retaliate") this.launchNuke(eff.attacker, eff.target, eff.kind);
    }
  },

  // ---------- announcements ----------
  maybeAnnounce(iso, ctx, target) {
    const s = this.state;
    const c = s.countries[iso];
    if (!c || s.day - c.announcedRecently < 14) return;
    c.announcedRecently = s.day;
    const tgt = target ? s.countries[target] : null;
    const lines = ANNOUNCE[c.ref.voice] && ANNOUNCE[c.ref.voice][ctx];
    if (!lines || !lines.length) return;
    const line = this.pick(lines).replace("{X}", tgt ? tgt.ref.name : "the world");
    s.announcements.unshift({
      day: s.day, iso, name: c.ref.name, flag: c.ref.flag, leader: c.ref.leader, line
    });
    if (s.announcements.length > 30) s.announcements.length = 30;
    this.emit("announcement", s.announcements[0]);

    // If the on-device LLM is loaded, also request a richer statement
    if (typeof window !== "undefined" && window.LLM && window.LLM.ready) {
      const contextDesc = {
        war: `we declared war on ${tgt?.ref?.name || "an enemy"}`,
        ally: `we signed a defense pact with ${tgt?.ref?.name || "a partner"}`,
        threat: `we are issuing an open nuclear warning to ${tgt?.ref?.name || "the aggressor"}`,
        nuke: `we authorized a nuclear strike against ${tgt?.ref?.name || "the enemy"}`,
        peace: `we agreed to end hostilities with ${tgt?.ref?.name || "the rival"}`,
      }[ctx] || "a significant development";
      window.LLM.request({
        iso,
        country: c.ref.name,
        flag: c.ref.flag,
        leader: c.ref.leader,
        voice: c.ref.voice,
        doctrine: c.ref.doctrine,
        kind: ctx,
        targetName: tgt?.ref?.name,
        action: ctx,
        context: contextDesc,
      });
    }
  },

  // ---------- logging ----------
  logEvent(ev) {
    ev.day = this.state.day;
    this.state.log.unshift(ev);
    if (this.state.log.length > 250) this.state.log.length = 250;
    this.emit("logEvent", ev);
  },

  unlock(name, blurb) {
    if (this.state.achievements.has(name)) return;
    this.state.achievements.add(name);
    this.emit("achievement", { name, blurb });
  },

  // ---------- end game ----------
  checkEndConditions() {
    const s = this.state;
    if (s.ended) return;
    // hegemon
    const totals = {};
    let totalGdp = 0;
    for (const c of Object.values(s.countries)) {
      let owned = 0;
      for (const t of c.territories) owned += s.countries[t]?.gdpBase || 0;
      totals[c.iso] = owned;
      totalGdp += c.gdpBase;
    }
    for (const [iso, val] of Object.entries(totals)) {
      if (val / totalGdp > 0.55) {
        const c = s.countries[iso];
        return this.endGame({
          title: `${c.ref.name} stands alone`,
          summary: `${c.ref.name} controls more than half of global economic output. The 21st century has a new hegemon.`,
          kind: "hegemon"
        });
      }
    }
    // nuclear annihilation
    if (s.casualties > 1.2e9) {
      return this.endGame({
        title: "Nuclear Annihilation",
        summary: "Billions are dead. Fallout circles the planet. The simulation halts as recordkeeping ends.",
        kind: "nuclear"
      });
    }
    // cold peace
    if (s.wars.length === 0 && s.day > 60 && s.day - (s._lastBigEventDay || 0) > 250) {
      return this.endGame({
        title: "The Long Cold Peace",
        summary: "No active wars. Tensions have cooled into wary equilibrium. History pauses.",
        kind: "stalemate"
      });
    }
    if (s.wars.length > 0) s._lastBigEventDay = s.day;
  },

  endGame(result) {
    const s = this.state;
    s.ended = true;
    s.endResult = result;
    this.stop();
    this.emit("end", result);
  },
};

/* ============================================================
   AI — decision making per country per tick
   Returns one action object: { type, target?, ... } or null.
   ============================================================ */
const AI = {
  choose(country, state, game) {
    const candidates = this.candidates(country, state, game);
    if (!candidates.length) return null;
    // weighted pick by score
    return game.weightedPick(candidates.map(c => ({ value: c.action, weight: Math.max(0.001, c.score) })));
  },

  candidates(country, state, game) {
    const all = Object.values(state.countries).filter(c => !c.fallen && c.iso !== country.iso);
    const out = [];
    const atWar = country.atWarWith.size > 0;
    const desperate = country.morale < 0.3 || country.military.ground + country.military.air < 14;
    const p = country.personality;

    // -------- AT WAR: combat-side actions --------
    for (const enemyIso of country.atWarWith) {
      const enemy = state.countries[enemyIso]; if (!enemy) continue;
      const ratio = game.combatPower(country) / Math.max(1, game.combatPower(enemy));
      out.push({ action: { type: "INVADE", target: enemyIso }, score: 0.7 + ratio * 0.35 + p.aggression * 0.3 });
      if (ratio > 1.6) out.push({ action: { type: "ULTIMATUM", target: enemyIso }, score: 0.35 });
      // nuclear escalation only when really cornered or doctrinally nuclear-first
      if (country.nukes > 0 && ratio < 0.55 && p.nuclear > 0.45 && desperate) {
        out.push({ action: { type: "TACTICAL_NUKE", target: enemyIso }, score: p.nuclear * (1 - ratio) - 0.2 });
      }
      if (country.nukes > 5 && desperate && p.nuclear > 0.5 && p.vengeance > 0.7) {
        out.push({ action: { type: "STRATEGIC_NUKE", target: enemyIso }, score: p.nuclear * p.vengeance * 0.5 - 0.3 });
      }
      if (country.nukes > 0 && !country.threatened.has(enemyIso) && p.nuclear > 0.25) {
        out.push({ action: { type: "NUCLEAR_THREAT", target: enemyIso }, score: p.nuclear * 0.4 + p.aggression * 0.15 - 0.2 });
      }
    }

    // -------- PEACETIME ladder, gated by tension --------
    if (!atWar) {
      out.push({ action: { type: "REARM" }, score: 0.4 + p.paranoia * 0.35 });
      out.push({ action: { type: "FORTIFY" }, score: 0.25 + p.paranoia * 0.25 });

      for (const other of all) {
        const rel = game.getRelation(country.iso, other.iso);
        const tension = game.getTension(country.iso, other.iso);
        const allied = country.alliances.has(other.iso);

        // — friendly tier: alliance & aid —
        if (rel > 0.15 && !allied && p.loyalty > 0.3) {
          const shared = [...country.atWarWith].filter(e => other.atWarWith.has(e) || game.getRelation(other.iso, e) < -0.3).length;
          const score = rel * 0.55 + shared * 0.25 + p.loyalty * 0.25 - p.aggression * 0.1;
          if (score > 0.5) out.push({ action: { type: "PROPOSE_ALLIANCE", target: other.iso }, score });
        }
        // weapons aid to ally that's being attacked
        if (allied && other.atWarWith.size > 0) {
          for (const attacker of other.atWarWith) {
            if (attacker === country.iso) continue;
            const hostility = Math.max(0, -game.getRelation(country.iso, attacker));
            const score = p.loyalty * 0.4 + hostility * 0.4 - p.risk * 0.15;
            if (score > 0.35) out.push({ action: { type: "WEAPONS_AID", target: other.iso, against: attacker }, score });
          }
        }

        // — hostile tier: graduated escalation —
        if (rel < -0.15 || tension > 25) {
          const hostility = Math.max(0, -rel);

          // condemnation: lowest rung, always available against any unfriendly state
          if (tension < 60) {
            out.push({ action: { type: "CONDEMNATION", target: other.iso }, score: hostility * 0.55 + 0.15 });
          }
          // sanctions: requires modest economic clout & at least mild hostility
          if (!country.sanctioning.has(other.iso) && country.gdp > 6 && rel < -0.25) {
            out.push({ action: { type: "SANCTION", target: other.iso },
              score: hostility * 0.55 + country.gdp / 100 * 0.3 - p.aggression * 0.1 });
          }
          // cyber: any country with some risk tolerance
          if (rel < -0.3) {
            out.push({ action: { type: "CYBER_STRIKE", target: other.iso },
              score: hostility * 0.45 + p.risk * 0.25 - 0.1 });
          }
          // expulsion: high-tension only
          if (tension > 45 && rel < -0.4) {
            out.push({ action: { type: "EMBASSY_EXPULSION", target: other.iso },
              score: hostility * 0.5 + p.aggression * 0.15 });
          }
          // joint exercise: needs an ally; signals to rival
          if (tension > 30 && country.alliances.size > 0) {
            const partner = [...country.alliances][Math.floor(game.rng() * country.alliances.size)];
            if (partner && state.countries[partner] && !state.countries[partner].fallen) {
              out.push({ action: { type: "JOINT_EXERCISE", partner, rival: other.iso },
                score: hostility * 0.35 + p.loyalty * 0.2 - 0.1 });
            }
          }
          // proxy: AXIS_OF_RES or high-risk personality
          if ((country.ref.blocs.includes("AXIS_OF_RES") || p.risk > 0.75)
              && rel < -0.45 && game.haversine(country.ref.coords, other.ref.coords) < 5500) {
            out.push({ action: { type: "PROXY_STRIKE", target: other.iso }, score: hostility * 0.55 + p.aggression * 0.2 - 0.1 });
          }
        }

        // — DECLARE WAR: only with sustained tension AND opportunity --
        if (!allied && p.aggression > 0.55) {
          const dist = game.haversine(country.ref.coords, other.ref.coords);
          if (dist > Math.max(country.ref.reach, 6000)) continue;
          const distFactor = 1 - Math.min(1, dist / Math.max(country.ref.reach, 4000));
          const ratio = game.combatPower(country) / Math.max(1, game.combatPower(other));
          const allyShield = other.alliances.size > 2 ? 0.5 : 0.0;
          // tension gate — wars require simmering buildup
          const tensionGate = tension > 72 || rel < -0.82;
          if (!tensionGate) continue;
          // power gate — don't start losing wars
          if (ratio < 0.9) continue;
          const score =
            (tension / 100) * 0.5
            + (-rel) * 0.4
            + p.aggression * 0.35
            + Math.max(0, ratio - 1) * 0.5
            + p.expansion * 0.25
            + distFactor * 0.2
            - allyShield
            - p.risk * 0.1;
          if (score > 1.05) out.push({ action: { type: "DECLARE_WAR", target: other.iso }, score: score - 0.7 });
        }
      }
    }

    return out;
  },
};

/* ============================================================
   ANNOUNCE — voice templates per faction style
   ============================================================ */
const ANNOUNCE = {
  measured: {
    war: ["The decision was not taken lightly. {X} has left us no choice.", "We act in defense of the international order. {X} bears responsibility."],
    ally: ["Standing with {X} is standing with our values.", "Our partnership with {X} is anchored in shared principles."],
    threat: ["Let no one mistake our restraint for weakness, {X}.", "All options remain on the table regarding {X}."],
  },
  menacing: {
    war: ["{X} has been warned. The consequences are now theirs to bear.", "History will record that {X} provoked us."],
    ally: ["Our partnership with {X} is iron.", "Only fools mistake our friendship with {X} for transaction."],
    threat: ["Should {X} continue, our response will be unforgettable.", "The doctrine permits use. {X}, do not test it."],
  },
  authoritative: {
    war: ["{X} has crossed a red line we cannot ignore.", "Sovereignty has limits. {X} has tested ours."],
    ally: ["With {X}, we build the future."],
    threat: ["Patience has a ceiling, {X}."],
  },
  bombastic: {
    war: ["The merciless flame of justice will incinerate the imperialist {X}!", "{X} will tremble before our righteous fury!"],
    ally: ["Our brotherhood with {X} is forged in blood and fire!"],
    threat: ["{X} shall taste a nuclear apocalypse if they so much as breathe wrong!"],
  },
  defiant: {
    war: ["{X} thought we would kneel. We will not.", "Better a free grave than a foreign throne. {X} learns this now."],
    ally: ["Our friends in {X} stand where it counts.", "We thank {X} for not abandoning us."],
    threat: ["{X} should remember whom they threaten."],
  },
  ideological: {
    war: ["The struggle against {X} is the struggle for liberation.", "{X} represents everything we fight against."],
    ally: ["The axis of justice grows. {X} joins the cause."],
    threat: ["Decadent {X} will reap what it sowed."],
  },
  diplomatic: {
    war: ["With deep regret, we must respond to the actions of {X}.", "Diplomacy with {X} has been exhausted."],
    ally: ["We deepen our cooperation with {X} in the cause of stability."],
    threat: ["We urge {X} to reconsider, while options remain."],
  },
  stern: {
    war: ["Enough. {X} has chosen this path.", "The patience of our people with {X} is over."],
    ally: ["{X} has earned our trust."],
    threat: ["{X} will not find us unprepared."],
  },
  blunt: {
    war: ["{X} started this. We finish it.", "We were clear with {X}. They didn't listen."],
    ally: ["{X} pulls their weight. That's all we ask."],
    threat: ["Don't, {X}."],
  },
  regal: {
    war: ["The kingdom acts to preserve order. {X} disturbed it.", "By the will of the realm, {X} must answer."],
    ally: ["We honor the bond with {X}."],
    threat: ["Do not mistake our hospitality, {X}."],
  },
  assertive: {
    war: ["{X} should have measured the cost. They did not.", "We will not be lectured by {X}."],
    ally: ["We are equals with {X}, no more, no less."],
    threat: ["{X} will discover our limits the hard way."],
  },
};
