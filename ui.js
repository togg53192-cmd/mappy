/* ============================================================
   ui.js — Leaflet map, panels, animations, HUD
   ============================================================ */

const UI = {
  map: null,
  geoLayer: null,
  countryLayers: {},     // ISO -> Leaflet layer
  capitalLayers: {},     // ISO -> Leaflet marker
  attackLayer: null,        // animated attacker → defender arrows
  conflictLayer: null,
  nukeLayer: null,
  falloutLayer: null,
  viewMode: "flag",         // "flag" | "bloc" | "economy"
  layers: { attacks: true, fallout: false },
  selectedISO: null,
  geojson: null,         // raw GeoJSON
  isoToFeatures: {},
  countryColorOverride: {},
  newsRotation: [],
  newsTimer: null,

  // ---------- init ----------
  async init() {
    // SVG renderer (NOT canvas) — far more reliable for per-tick setStyle()
    // updates, which is the core of this whole simulation visually.
    this.map = L.map("map", {
      worldCopyJump: false,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: false,
      renderer: L.svg(),
      minZoom: 2, maxZoom: 7,
      maxBounds: [[-85, -200], [85, 200]],
    }).setView([22, 14], 3);
    L.control.zoom({ position: "bottomright" }).addTo(this.map);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png", {
      attribution: "© OpenStreetMap · © CARTO · Natural Earth",
      subdomains: "abcd",
      noWrap: true,
    }).addTo(this.map);

    // Loading badge so the user can see what's happening.
    this.setMapStatus("Loading country borders…");

    // Try several light-weight GeoJSON sources. Natural Earth 1:110m is
    // ~700 KB so it loads quickly even on slow connections. We fall back
    // to a couple of mirrors before giving up.
    const urls = [
      "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson",
      "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson",
      "https://cdn.jsdelivr.net/gh/datasets/geo-countries@master/data/countries.geojson",
    ];
    let gj = null;
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (data && Array.isArray(data.features) && data.features.length) {
          gj = data;
          console.log("Loaded country borders from", url, "—", data.features.length, "features");
          break;
        }
      } catch (e) {
        console.warn("GeoJSON source failed:", url, e.message || e);
      }
    }
    if (!gj) {
      this.setMapStatus("⚠ Couldn't load world borders. Check console.");
      console.error("All GeoJSON sources failed. Map will run without country polygons.");
      gj = { type: "FeatureCollection", features: [] };
    } else {
      this.setMapStatus(null);
    }
    this.geojson = gj;

    // map ISO_A3 to features
    for (const f of gj.features) {
      const iso = this.getIso(f);
      if (iso) (this.isoToFeatures[iso] = this.isoToFeatures[iso] || []).push(f);
    }

    this.geoLayer = L.geoJSON(gj, {
      style: (f) => this.styleFor(this.getIso(f)),
      onEachFeature: (f, layer) => {
        const iso = this.getIso(f);
        if (!iso) return;
        if (!this.countryLayers[iso]) this.countryLayers[iso] = [];
        this.countryLayers[iso].push(layer);
        const c = COUNTRIES[iso];
        if (c) {
          layer.bindTooltip(`${c.flag} ${c.name}`, { sticky: true, direction: "center" });
        } else {
          const name = (f.properties.ADMIN || f.properties.name || iso);
          layer.bindTooltip(name, { sticky: true, direction: "center" });
        }
        layer.on("click", () => this.selectCountry(iso));
        layer.on("mouseover", () => layer.setStyle({ weight: 2.0, color: "#000" }));
        // Re-apply current styleFor (NOT resetStyle, which reverts to the
        // stale style computed before Game.init populated state).
        layer.on("mouseout", () => layer.setStyle(this.styleFor(iso)));
      },
    }).addTo(this.map);

    // capital markers for major countries
    this.capitalsLayer = L.layerGroup().addTo(this.map);
    for (const [iso, c] of Object.entries(COUNTRIES)) {
      if (c.gdp < 4) continue;
      const icon = L.divIcon({
        className: "capital-dot",
        iconSize: [8, 8],
      });
      const m = L.marker(c.coords, { icon, zIndexOffset: 500 })
        .bindTooltip(`${c.flag} ${c.capital}`, { direction: "top", offset: [0, -6] })
        .on("click", () => this.selectCountry(iso));
      m.addTo(this.capitalsLayer);
      this.capitalLayers[iso] = m;
    }

    this.attackLayer = L.layerGroup().addTo(this.map);
    this.conflictLayer = L.layerGroup().addTo(this.map);
    this.nukeLayer = L.layerGroup().addTo(this.map);
    this.falloutLayer = L.layerGroup().addTo(this.map);

    this.bindControls();
    this.subscribe();

    // initial render
    this.redrawTerritories();
    this.redrawAttacks();
  },

  getIso(f) {
    const p = f.properties || {};
    const candidates = [p.ISO_A3, p.ADM0_A3, p.ISO_A3_EH, p.iso_a3, p.adm0_a3, p.SOV_A3];
    for (const c of candidates) {
      if (c && c !== "-99" && c !== "") return c;
    }
    return null;
  },

  setMapStatus(text) {
    let el = document.getElementById("mapStatus");
    if (!el) {
      el = document.createElement("div");
      el.id = "mapStatus";
      el.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:400;background:rgba(0,0,0,0.78);color:white;padding:10px 18px;border-radius:9999px;font-size:13px;pointer-events:none;";
      document.getElementById("map").appendChild(el);
    }
    if (text === null) { el.remove(); return; }
    el.textContent = text;
  },

  // ---------- styling ----------
  // base color resolution by current view mode. Accepts either a live
  // country object OR a raw ISO string (for unmodeled countries we still
  // want to render in their flag color).
  baseColorFor(countryOrIso) {
    const iso = typeof countryOrIso === "string" ? countryOrIso : countryOrIso?.iso;
    const country = typeof countryOrIso === "string" ? null : countryOrIso;
    if (this.viewMode === "economy" && country) {
      const v = Math.min(1, (country.gdp || 0) / 80);
      return `hsl(${200 - v * 60}, 65%, ${72 - v * 32}%)`;
    }
    if (this.viewMode === "bloc") {
      const blocs = country?.ref?.blocs || [];
      const primary = this.blocPriority.find(b => blocs.includes(b));
      if (primary && BLOCS[primary]) return BLOCS[primary].color;
      // unmodeled / non-aligned — soft gray
      return "#cdd2d8";
    }
    // default — flag color (every country gets one)
    return FLAG_COLORS[iso] || country?.ref?.color || "#cdd2d8";
  },

  // RGB color lerp ("#rrggbb" interpolation). Returns c2 if either input
  // isn't a hex color (e.g. economy view uses HSL — we just snap to the
  // attacker color in that case).
  lerpColor(c1, c2, t) {
    if (typeof c1 !== "string" || typeof c2 !== "string") return c2;
    if (c1[0] !== "#" || c2[0] !== "#") return c2;
    const parse = (h) => {
      h = h.replace("#", "");
      if (h.length === 3) h = h.split("").map(x => x + x).join("");
      const n = parseInt(h, 16);
      return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
    };
    const [r1, g1, b1] = parse(c1);
    const [r2, g2, b2] = parse(c2);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return "#" + [r, g, b].map(x => x.toString(16).padStart(2, "0")).join("");
  },

  styleFor(iso) {
    const s = Game.state;
    const ownerIso = s?.territory?.[iso] || iso;
    const owner = s?.countries?.[ownerIso];
    let color, fillOpacity = 0.78, weight = 0.5;

    if (owner) {
      color = this.baseColorFor(owner);
    } else {
      // unmodeled country — still color it by its national flag
      color = this.baseColorFor(ownerIso);
      fillOpacity = 0.65;
    }

    // If this territory's *owner* is currently being invaded, blend its
    // color toward the deepest-progress attacker — visualizes occupation
    // creeping across the map in real time.
    if (owner && !owner.fallen && owner.atWarWith && owner.atWarWith.size > 0) {
      let topProgress = -Infinity, topAttacker = null;
      for (const w of s.wars) {
        if (w.defender === ownerIso && w.progress > topProgress) {
          topProgress = w.progress; topAttacker = w.attacker;
        }
      }
      if (topAttacker && topProgress > 0) {
        const attacker = s.countries[topAttacker];
        if (attacker) {
          const targetColor = this.baseColorFor(attacker);
          // Use a curve so even small progress is visibly red — e.g.
          // 20% progress = ~36% attacker-color, 50% = ~70%, 100% = ~96%.
          const linear = Math.min(1, topProgress / 100);
          const t = Math.min(0.96, Math.pow(linear, 0.65) * 0.96);
          color = this.lerpColor(color, targetColor, t);
          weight = 1.6;
          fillOpacity = 0.85;
        }
      } else {
        weight = 1.2; // contested but no territory taken yet
      }
    }

    const homeCountry = s?.countries?.[iso];
    if (this.layers.fallout && homeCountry?.nukedSelf) {
      color = this.lerpColor(color, "#3a1010", 0.55);
      fillOpacity = 0.85;
    }
    return {
      color: "#222",
      weight,
      fillColor: color,
      fillOpacity,
    };
  },

  redrawTerritories() {
    if (!this.geoLayer) return;
    this.geoLayer.eachLayer(layer => {
      const f = layer.feature;
      const iso = this.getIso(f);
      if (!iso) return;
      layer.setStyle(this.styleFor(iso));
    });
  },

  // priority for choosing which bloc's color to use when two countries
  // share multiple blocs (e.g. NATO + EU)
  blocPriority: ["NATO", "EU", "CSTO", "AXIS_OF_RES", "GULF", "BRICS", "FIVE_EYES", "QUAD", "AUKUS", "US_ALLIES", "CHN_AXIS", "ARAB_LEAGUE", "CSTO_LEAN", "NATO_LEAN"],

  pickSharedBloc(A, B) {
    for (const bloc of this.blocPriority) {
      if (A.blocs.includes(bloc) && B.blocs.includes(bloc)) return bloc;
    }
    return null;
  },

  // bearing from a to b in degrees (used to rotate arrowheads)
  bearing(a, b) {
    const toRad = d => d * Math.PI / 180;
    const lat1 = toRad(a[0]), lat2 = toRad(b[0]);
    const dLon = toRad(b[1] - a[1]);
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return Math.atan2(y, x) * 180 / Math.PI;
  },

  // Draw an attack arrow attacker → defender (animated dashed line + arrowhead).
  redrawAttacks() {
    if (!this.attackLayer) return;
    this.attackLayer.clearLayers();
    if (!this.layers.attacks) return;
    for (const w of Game.state.wars) {
      const A = COUNTRIES[w.attacker], B = COUNTRIES[w.defender];
      if (!A || !B) continue;
      const attCountry = Game.state.countries[w.attacker];
      const aColor = this.baseColorFor(attCountry) || FLAG_COLORS[w.attacker] || A.color || "#c44747";
      // animated arc shaft
      const arc = this.arcPoints(A.coords, B.coords, 18);
      L.polyline(arc, {
        color: aColor, weight: 3, opacity: 0.92,
        dashArray: "8 6", className: "attack-shaft",
      }).addTo(this.attackLayer);
      // arrowhead at defender capital
      const ang = this.bearing(arc[arc.length-2], B.coords);
      const head = L.divIcon({
        className: "attack-arrowhead",
        html: `<div class="ah-tri" style="border-bottom-color:${aColor}; transform: rotate(${ang + 90}deg);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker(B.coords, { icon: head, interactive: false, zIndexOffset: 700 }).addTo(this.attackLayer);
      // progress label near midpoint
      const mid = arc[Math.floor(arc.length / 2)];
      const pct = Math.max(0, Math.round(w.progress));
      const label = L.divIcon({
        className: "attack-progress",
        html: `<span style="background:${aColor};">${A.flag}→${B.flag} ${pct}%</span>`,
        iconSize: [70, 18], iconAnchor: [35, 9],
      });
      L.marker(mid, { icon: label, interactive: false }).addTo(this.attackLayer);
    }
  },

  // ---------- selection panel ----------
  selectCountry(iso) {
    this.selectedISO = iso;
    const c = Game.state.countries[iso];
    const body = document.getElementById("countryBody");
    if (!c) {
      body.classList.add("empty");
      const featName = this.isoToFeatures[iso]?.[0]?.properties?.ADMIN || iso;
      body.innerHTML = `<p class="muted">${featName} is unmodelled territory in this scenario.</p>`;
      return;
    }
    body.classList.remove("empty");
    const ref = c.ref;
    const power = Math.round(Game.combatPower(c));
    const totalMaxMil = Object.values(ref.military).reduce((a,b)=>a+b, 0);
    const curMil = Object.values(c.military).reduce((a,b)=>a+b, 0);
    const allies = [...c.alliances].map(a => Game.state.countries[a]?.ref.flag + " " + Game.state.countries[a]?.ref.name);
    const wars = [...c.atWarWith].map(a => Game.state.countries[a]?.ref.flag + " " + Game.state.countries[a]?.ref.name);

    // top tension hotspots — show 5 highest non-trivial tensions
    const tensions = Object.entries(Game.state.tensions || {})
      .filter(([k]) => k.split("-").includes(iso))
      .map(([k, v]) => {
        const [a, b] = k.split("-");
        const other = a === iso ? b : a;
        const o = Game.state.countries[other];
        return o ? { other, name: o.ref.name, flag: o.ref.flag, t: v } : null;
      })
      .filter(x => x && x.t > 8)
      .sort((a, b) => b.t - a.t)
      .slice(0, 6);

    body.innerHTML = `
      <div style="display:flex; align-items:flex-start; gap:14px;">
        <div class="country-flag">${ref.flag}</div>
        <div>
          <div class="country-name">${ref.name}${c.fallen ? ' <span style="color:#9b3a18; font-size:12px;">— OCCUPIED</span>' : ''}</div>
          <div class="country-leader">${ref.leader} · ${ref.capital}</div>
        </div>
      </div>
      <div class="country-stats">
        <div class="stat-cell"><div class="lab">Combat power</div><div class="val">${power}</div>
          <div class="stat-bar"><i style="width:${Math.min(100, power/4)}%;"></i></div></div>
        <div class="stat-cell"><div class="lab">GDP index</div><div class="val">${c.gdp.toFixed(1)}</div>
          <div class="stat-bar"><i style="width:${Math.min(100, c.gdp)}%;"></i></div></div>
        <div class="stat-cell"><div class="lab">Military readiness</div><div class="val">${Math.round(curMil/Math.max(1,totalMaxMil)*100)}%</div>
          <div class="stat-bar"><i style="width:${Math.min(100, curMil/Math.max(1,totalMaxMil)*100)}%;"></i></div></div>
        <div class="stat-cell"><div class="lab">Morale</div><div class="val">${Math.round(c.morale*100)}%</div>
          <div class="stat-bar"><i style="width:${Math.min(100, c.morale*100)}%;"></i></div></div>
        <div class="stat-cell"><div class="lab">Nuclear arsenal</div><div class="val">${c.nukes}</div></div>
        <div class="stat-cell"><div class="lab">Territories</div><div class="val">${c.territories.size}</div></div>
      </div>
      <div class="country-section">
        <h4>Doctrine</h4>
        <p style="font-size:13px; color:var(--color-ink-80);">${ref.doctrine}</p>
      </div>
      <div class="country-section">
        <h4>Personality</h4>
        <div class="tag-row">
          <span class="tag">Aggression ${(c.personality.aggression*100|0)}</span>
          <span class="tag">Risk ${(c.personality.risk*100|0)}</span>
          <span class="tag">Loyalty ${(c.personality.loyalty*100|0)}</span>
          <span class="tag">Vengeance ${(c.personality.vengeance*100|0)}</span>
          <span class="tag">Nuclear ${(c.personality.nuclear*100|0)}</span>
        </div>
      </div>
      <div class="country-section">
        <h4>Blocs</h4>
        <div class="tag-row">${ref.blocs.map(b => `<span class="tag bloc">${BLOCS[b]?.name || b}</span>`).join("") || '<span class="muted">Non-aligned</span>'}</div>
      </div>
      <div class="country-section">
        <h4>Allies</h4>
        <div class="tag-row">${allies.length ? allies.map(a => `<span class="tag ally">${a}</span>`).join("") : '<span class="muted">None</span>'}</div>
      </div>
      <div class="country-section">
        <h4>At war with</h4>
        <div class="tag-row">${wars.length ? wars.map(w => `<span class="tag warlike">${w}</span>`).join("") : '<span class="muted">At peace</span>'}</div>
      </div>
      <div class="country-section">
        <h4>Tension hotspots</h4>
        ${tensions.length ? tensions.map(t => {
          const cls = t.t > 70 ? "warlike" : t.t > 40 ? "" : "ally";
          const pct = Math.round(t.t);
          return `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:5px;">
            <span style="font-size:12px;">${t.flag} ${t.name}</span>
            <div style="flex:1; height:5px; background:var(--color-divider); border-radius:3px; overflow:hidden; max-width:110px;">
              <div style="width:${pct}%; height:100%; background:${t.t > 70 ? '#d65c33' : t.t > 40 ? '#ffb020' : '#7a7a7a'};"></div>
            </div>
            <span style="font-size:11px; color:var(--color-ink-48); min-width:24px; text-align:right;">${pct}</span>
          </div>`;
        }).join("") : '<span class="muted">No significant rivalries</span>'}
      </div>
    `;
  },

  // ---------- HUD ----------
  refreshHUD() {
    const s = Game.state;
    document.getElementById("dayCounter").textContent = "Day " + s.day;
    document.getElementById("statWars").textContent = s.wars.length;
    document.getElementById("statCasualties").textContent = this.fmtCas(s.casualties);
    document.getElementById("statNukes").textContent = s.nukesLaunched;
    document.getElementById("statAlliances").textContent = s.alliances.size;
    document.getElementById("statTension").textContent = s.tension;

    // doomsday clock — clock-face from 23:30:00 (calm) → 23:59:59 (midnight)
    const totalSec = Math.max(0, Math.min(1799, (100 - s.doomsday) * 18));
    const clock = 24 * 3600 - totalSec - 1; // seconds from 00:00, just before midnight at d=100
    const hh = Math.floor(clock / 3600);
    const mm = Math.floor((clock % 3600) / 60);
    const ss = Math.floor(clock % 60);
    document.getElementById("doomsdayTime").textContent =
      `${hh}:${mm.toString().padStart(2,"0")}:${ss.toString().padStart(2,"0")}`;
    const dot = document.getElementById("doomsdayDot");
    dot.classList.remove("crit", "calm");
    if (s.doomsday < 30) dot.classList.add("calm");
    else if (s.doomsday > 75) dot.classList.add("crit");
  },

  fmtCas(n) {
    if (n < 1e3) return n;
    if (n < 1e6) return (n/1e3).toFixed(1) + "K";
    if (n < 1e9) return (n/1e6).toFixed(2) + "M";
    return (n/1e9).toFixed(2) + "B";
  },

  // ---------- event log ----------
  appendEvent(ev) {
    const list = document.getElementById("eventList");
    const node = document.createElement("div");
    node.className = "event-item";
    node.innerHTML = `
      <span class="event-day">D${ev.day}</span>
      <span class="event-text">${ev.text}</span>
      <span class="event-tag ${ev.tag}">${ev.tag}</span>
    `;
    list.insertBefore(node, list.firstChild);
    while (list.children.length > 60) list.removeChild(list.lastChild);
    // also push to ticker
    this.pushTicker(ev);
  },

  appendAnnouncement(a) {
    const list = document.getElementById("announceList");
    const node = document.createElement("div");
    node.className = "announce-item";
    node.innerHTML = `
      <div class="announce-from"><span class="flag">${a.flag}</span>${a.name} · <span class="muted" style="font-weight:400; color:var(--color-ink-48);">${a.leader}</span></div>
      <div class="announce-quote">"${a.line}"</div>
      <div class="announce-time">Day ${a.day}</div>
    `;
    list.insertBefore(node, list.firstChild);
    while (list.children.length > 16) list.removeChild(list.lastChild);
  },

  pushTicker(ev) {
    const tag = ev.tag === "nuke" ? "⚡" : ev.tag === "war" ? "🔻" : ev.tag === "ally" ? "🤝" : ev.tag === "econ" ? "📉" : ev.tag === "cyber" ? "💻" : "•";
    const text = ev.text.replace(/<[^>]+>/g, "");
    this.newsRotation.push(`${tag}  D${ev.day}  ${text}`);
    if (this.newsRotation.length > 15) this.newsRotation.shift();
    this.refreshTicker();
  },

  refreshTicker() {
    const track = document.getElementById("tickerTrack");
    const text = this.newsRotation.length === 0
      ? "Awaiting first dispatches…"
      : this.newsRotation.slice().reverse().join("    ◆    ") + "    ◆    " + this.newsRotation.slice().reverse().join("    ◆    ");
    track.textContent = text;
  },

  // ---------- animations ----------
  animateMissile(fromIso, toIso, kind) {
    if (!this.nukeLayer) return;
    const a = COUNTRIES[fromIso], b = COUNTRIES[toIso];
    if (!a || !b) return;
    const start = a.coords, end = b.coords;
    // compute arc points (curved polyline)
    const arc = this.arcPoints(start, end, 24);
    const color = kind === "strategic" ? "#ff3b30" : "#ffb020";
    const line = L.polyline(arc, {
      color, weight: kind === "strategic" ? 3 : 2.2, opacity: 0.85, className: "missile-path",
      dashArray: "1 1200",
    });
    line.addTo(this.nukeLayer);
    setTimeout(() => this.nukeLayer.removeLayer(line), 1700);
    // explosion at end
    setTimeout(() => this.nukeBoom(end, kind), 1500);
  },

  arcPoints(a, b, n) {
    const out = [];
    const lift = Math.min(60, this.haversineDeg(a, b) * 0.35);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const lat = a[0] * (1 - t) + b[0] * t;
      const lng = a[1] * (1 - t) + b[1] * t;
      const k = 4 * t * (1 - t); // parabola
      out.push([lat + lift * k, lng]);
    }
    return out;
  },
  haversineDeg(a, b) {
    const dx = a[0] - b[0], dy = a[1] - b[1];
    return Math.sqrt(dx*dx + dy*dy);
  },

  nukeBoom(coords, kind) {
    const radiusKm = kind === "strategic" ? 600 : 180;
    const ring = L.circle(coords, {
      radius: radiusKm * 1000,
      color: "#ff3b30", weight: 2,
      fillColor: "#ff3b30", fillOpacity: 0.5,
      className: "nuke-ring",
    }).addTo(this.nukeLayer);
    // expand outer ring
    setTimeout(() => this.nukeLayer.removeLayer(ring), 2400);

    // fallout zone (persistent)
    if (kind === "strategic" && this.layers.fallout) {
      L.circle(coords, {
        radius: radiusKm * 2200,
        color: "#7a2828", weight: 0,
        fillColor: "#9c1d16", fillOpacity: 0.18,
      }).addTo(this.falloutLayer);
    }
    // shake
    document.getElementById("mapContainer").classList.add("fx-shake");
    setTimeout(() => document.getElementById("mapContainer").classList.remove("fx-shake"), 600);
  },

  toast(text, big) {
    const layer = document.getElementById("fxLayer");
    const node = document.createElement("div");
    node.className = "fx-toast" + (big ? " big" : "");
    node.textContent = text;
    layer.appendChild(node);
    setTimeout(() => layer.removeChild(node), 3500);
  },

  // ---------- end screen ----------
  showEnd(result) {
    const modal = document.getElementById("endModal");
    document.getElementById("endTag").textContent = result.kind === "mad" ? "Doomsday" : result.kind === "hegemon" ? "World Order" : result.kind === "nuclear" ? "Nuclear Annihilation" : "Stalemate";
    document.getElementById("endTitle").textContent = result.title;
    document.getElementById("endSummary").textContent = result.summary;
    const s = Game.state;
    const top = Object.values(s.countries)
      .map(c => ({ name: c.ref.name, flag: c.ref.flag, owned: [...c.territories].length, fallen: c.fallen }))
      .sort((a, b) => b.owned - a.owned).slice(0, 5);
    document.getElementById("endStats").innerHTML = `
      <div class="end-stat"><div class="num">${s.day}</div><div class="lab">Days simulated</div></div>
      <div class="end-stat"><div class="num">${this.fmtCas(s.casualties)}</div><div class="lab">Total casualties</div></div>
      <div class="end-stat"><div class="num">${s.nukesLaunched}</div><div class="lab">Nuclear strikes</div></div>
      <div class="end-stat"><div class="num">${s.wars.length}</div><div class="lab">Active wars</div></div>
      <div class="end-stat"><div class="num">${s.alliances.size}</div><div class="lab">Standing alliances</div></div>
      <div class="end-stat"><div class="num">${s.achievements.size}</div><div class="lab">Milestones unlocked</div></div>
      <div class="end-stat" style="grid-column: span 3;">
        <div class="lab" style="margin-bottom:8px;">Top Powers (territories)</div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${top.map(t => `<span class="tag">${t.flag} ${t.name} — ${t.owned}</span>`).join("")}
        </div>
      </div>
    `;
    modal.classList.remove("hidden");
  },

  // ---------- controls ----------
  bindControls() {
    document.querySelectorAll(".speed-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".speed-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const speed = btn.dataset.speed;
        Game.setSpeed(speed);
        document.getElementById("speedLabel").textContent = speed[0].toUpperCase() + speed.slice(1);
      });
    });
    // view mode buttons
    document.querySelectorAll(".view-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".view-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.viewMode = btn.dataset.view;
        this.redrawTerritories();
      });
    });
    // attack-line toggle + fallout toggle
    document.querySelectorAll(".layer-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const layer = btn.dataset.layer;
        this.layers[layer] = !this.layers[layer];
        btn.classList.toggle("active", this.layers[layer]);
        this.redrawTerritories();
        this.redrawAttacks();
        if (!this.layers.fallout && this.falloutLayer) this.falloutLayer.clearLayers();
      });
    });
    document.getElementById("btnPause").addEventListener("click", () => {
      Game.togglePause();
      document.getElementById("btnPause").textContent = Game.state.paused ? "Resume" : "Pause";
    });
    document.getElementById("btnStep").addEventListener("click", () => {
      if (!Game.state.paused) Game.pause();
      Game.tick();
      document.getElementById("btnPause").textContent = "Resume";
    });
    document.getElementById("btnReset").addEventListener("click", () => {
      location.reload();
    });
    document.getElementById("btnAbout").addEventListener("click", () => {
      this.toast("Geopolitical AI Sandbox · pure heuristic AI · no scripted outcomes");
    });
    document.getElementById("btnRestart").addEventListener("click", () => {
      location.reload();
    });
  },

  // ---------- subscribe to game events ----------
  subscribe() {
    Game.on("tick", () => {
      this.refreshHUD();
      this.redrawTerritories();
      this.redrawAttacks();
      if (this.selectedISO) this.selectCountry(this.selectedISO);
    });
    Game.on("logEvent", (ev) => this.appendEvent(ev));
    Game.on("announcement", (a) => this.appendAnnouncement(a));
    Game.on("nukeLaunch", ({ attacker, target, kind }) => {
      this.animateMissile(attacker, target, kind);
      // mark capital
      const m = this.capitalLayers[target];
      if (m && m._icon) m._icon.classList.add("nuked");
      if (kind === "strategic") this.toast(`☢ STRATEGIC STRIKE — ${COUNTRIES[attacker].name} → ${COUNTRIES[target].name}`, true);
    });
    Game.on("warDeclared", ({ attacker, defender }) => {
      this.toast(`⚔︎ ${COUNTRIES[attacker].name} declares war on ${COUNTRIES[defender].name}`);
    });
    Game.on("territoryCapture", ({ attacker, defender }) => {
      this.toast(`▲ ${COUNTRIES[defender].name} falls — annexed by ${COUNTRIES[attacker].name}`, true);
    });
    Game.on("achievement", ({ name, blurb }) => {
      this.toast(`★ ${name} — ${blurb}`);
    });
    Game.on("end", (r) => this.showEnd(r));
  },
};
