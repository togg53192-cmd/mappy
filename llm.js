/* ============================================================
   llm.js — open-source on-device LLM for leader statements.

   Uses HuggingFace Transformers.js (WASM/WebGPU) with the small
   SmolLM2-360M-Instruct model — ~200 MB, runs on any modern
   hardware. WebGPU is used when available, with a CPU/WASM
   fallback so this works on machines without a discrete GPU.

   We do NOT call the LLM for every decision (would be too slow).
   Instead, when a leader announces something significant (war,
   alliance, nuclear threat, etc.) we asynchronously generate a
   richer public statement and add it to the announcement feed.
   ============================================================ */

import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2/+esm";

// allow fetching model weights from HuggingFace
env.allowRemoteModels = true;
env.allowLocalModels = false;

const LLM = {
  ready: false,
  loading: false,
  generator: null,
  queue: [],         // pending generation jobs
  inFlight: false,
  modelId: "HuggingFaceTB/SmolLM2-360M-Instruct",
  status(text, dotClass) {
    const wrap = document.getElementById("llmStatus");
    const t = document.getElementById("llmStatusText");
    if (!wrap || !t) return;
    wrap.classList.remove("hidden");
    if (dotClass) {
      const d = wrap.querySelector(".llm-dot");
      if (d) d.className = "llm-dot " + dotClass;
    }
    t.textContent = text;
  },
  hideStatus() {
    const wrap = document.getElementById("llmStatus");
    if (wrap) wrap.classList.add("hidden");
  },

  async init() {
    if (this.loading || this.ready) return;
    this.loading = true;
    this.status("Loading on-device AI brain…", "loading");
    try {
      // Try WebGPU first (much faster) — fall back to CPU.
      let device = "wasm";
      if (navigator.gpu) {
        try { await navigator.gpu.requestAdapter(); device = "webgpu"; } catch (e) {}
      }
      this.generator = await pipeline("text-generation", this.modelId, {
        dtype: device === "webgpu" ? "q4f16" : "q8",
        device,
        progress_callback: (p) => {
          if (p?.status === "progress" && p.file && p.progress != null) {
            const pct = Math.round(p.progress);
            this.status(`Downloading ${p.file.split("/").pop()} — ${pct}%`, "loading");
          } else if (p?.status === "ready") {
            this.status("AI brain online", "ready");
          }
        },
      });
      this.ready = true;
      this.status("AI brain online", "ready");
      setTimeout(() => this.hideStatus(), 3000);
      this.drainQueue();
    } catch (e) {
      console.error("LLM init failed:", e);
      this.status("AI brain unavailable — using canned text", "error");
      setTimeout(() => this.hideStatus(), 4500);
      this.ready = false;
    }
    this.loading = false;
  },

  // Public entrypoint — `kind` is "war" | "ally" | "threat" | "nuke" | "peace"
  request({ country, leader, voice, doctrine, kind, targetName, action, context }) {
    if (!this.ready && !this.loading) return null; // disabled
    this.queue.push({ country, leader, voice, doctrine, kind, targetName, action, context });
    if (this.ready) this.drainQueue();
  },

  async drainQueue() {
    if (this.inFlight) return;
    if (!this.ready || !this.generator) return;
    const job = this.queue.shift();
    if (!job) return;
    this.inFlight = true;
    try {
      const text = await this.generate(job);
      if (text && typeof UI !== "undefined" && Game?.state) {
        UI.appendAnnouncement({
          day: Game.state.day,
          iso: job.iso || "",
          name: job.country,
          flag: job.flag || "📣",
          leader: job.leader,
          line: text,
        });
      }
    } catch (e) {
      console.warn("LLM generation failed:", e);
    } finally {
      this.inFlight = false;
      if (this.queue.length) setTimeout(() => this.drainQueue(), 0);
    }
  },

  buildPrompt(job) {
    const k = job.kind;
    const tone = {
      war: "a defiant but measured wartime declaration",
      ally: "a warm statement on a new strategic partnership",
      threat: "a stern warning short of war",
      nuke: "a grave statement about nuclear escalation",
      peace: "a sober statement on the path to peace",
    }[k] || "a public statement";
    const sys = `You are the press secretary of the leader of ${job.country}. Their leader: ${job.leader}. The country's strategic doctrine: ${job.doctrine}. Voice style: ${job.voice}. You write SHORT, vivid public statements in the style of a real head of state — never more than ONE sentence, never any preamble like "Statement:" or quotation marks. No emojis. Stay in character.`;
    const user = `Write ${tone} reacting to: ${job.context}. One sentence only, in character.`;
    return { sys, user };
  },

  async generate(job) {
    const { sys, user } = this.buildPrompt(job);
    const messages = [
      { role: "system", content: sys },
      { role: "user", content: user },
    ];
    const out = await this.generator(messages, {
      max_new_tokens: 64,
      do_sample: true,
      temperature: 0.85,
      top_p: 0.9,
      return_full_text: false,
    });
    let txt = "";
    if (Array.isArray(out) && out[0]?.generated_text) {
      const g = out[0].generated_text;
      if (Array.isArray(g)) {
        // chat-format: last assistant message
        const last = g[g.length - 1];
        txt = last?.content || "";
      } else if (typeof g === "string") {
        txt = g;
      }
    }
    // clean: take first sentence, strip surrounding quotes / "Statement:" prefixes
    txt = txt.trim()
      .replace(/^["'""]+|["'""]+$/g, "")
      .replace(/^(statement|reply|message|announcement|press release)\s*:\s*/i, "");
    const period = txt.search(/[.!?](\s|$)/);
    if (period > 0) txt = txt.slice(0, period + 1);
    return txt;
  },
};

// expose globally so engine.js (non-module) can call into it
window.LLM = LLM;
