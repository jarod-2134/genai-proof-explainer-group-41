import { renderPlanToSvg } from "/svg_renderer.js";
import { initGenerator, LEAN_EXAMPLES } from "/generate.js";

const MODEL_ORDER = [
  { key: "gpt-6.1-terra|medium", modelId: "gpt-6.1-terra", effort: "medium", shortLabel: "Terra (medium)", label: "GPT-6.1 Terra (medium)", accent: false },
  { key: "gpt-6.2-astra|xhigh", modelId: "gpt-6.2-astra", effort: "xhigh", shortLabel: "Astra (xhigh)", label: "GPT-6.2 Astra (xhigh)", accent: true },
];

const SHORT_PROOF_TITLES = {
  tier1_compl_union: "De Morgan's Law (Set.compl_union)",
  tier2_ivt_preconnected: "Preconnected IVT (intermediate_value_univ₂)",
  tier3_tychonoff_ultrafilter: "Tychonoff's Theorem (isCompact_pi_infinite)",
};

const LEAN_KEYWORDS = /\b(theorem|lemma|def|by|intro|have|choose|exact|simp|only|refine|fun|using|let|in|where)\b/g;

const state = {
  bootstrap: null,
  activeView: "generate",
  selectedProofId: "tier1_compl_union",
  selectedModelKey: "gpt-6.2-astra|xhigh",
  blindedSlot: "paper-a", // "paper-a" | "paper-b"
  blindedMode: false,
  selectedDraft: "revised", // "initial" | "revised" | "repaired"
  stageFormat: "paper", // "paper" | "interactive"
  stepIndex: -1,
  probeSelections: {},
  hoveredProofRef: null,
  pinnedProofRef: null,
  liveResult: null,
  validatorDemoResult: null,
  // Cached view fingerprints to avoid redundant DOM rebuilds
  renderedCompareProofId: null,
  renderedQwen: false,
  paperFrames: new Map(),
  // Pre-indexed proof lookup maps for O(1) hover highlighting
  eventsByProof: new Map(),
  // Human study state (supports redesigned 6-PDF blinded protocol + interactive SVG arm)
  study: {
    started: false,
    finished: false,
    track: "student_pdf", // "student_pdf" | "teacher_pdf" | "interactive_svg"
    participantCode: "S01",
    groupOrArm: "Group 1",
    rotation: 0,
    background: { mathLevel: "undergrad" },
    trialIndex: 0,
    trialStartedAt: null,
    firstReview: null,
    trials: [],
    saveResult: null,
  },
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightLeanLine(rawLine) {
  const escaped = esc(rawLine);
  return escaped
    .replace(LEAN_KEYWORDS, '<span class="lean-kw">$1</span>')
    .replace(/(:=|→|∀|∃|∧|∨|ᶜ|∪|∩|⊆|⟨|⟩|⇒)/g, '<span class="lean-sym">$1</span>');
}

function provenanceTag(prov) {
  const map = {
    source_derived: ["tag", "source-derived"],
    illustrative_instance: ["tag tag-warn", "illustrative"],
    alternative_argument: ["tag", "alternative"],
    intuition_analogy: ["tag", "analogy"],
  };
  const [cls, text] = map[prov] || ["tag", prov || "unknown"];
  return `<span class="${cls}">${esc(text)}</span>`;
}

function formatChanges(val) {
  if (Array.isArray(val)) return val.map((item) => `• ${esc(item)}`).join("<br/>");
  return esc(val || "");
}

function getSelectedProof() {
  return state.bootstrap.proofs.find((p) => p.proofId === state.selectedProofId) || state.bootstrap.proofs[0];
}

function getActiveModelKey() {
  if (!state.blindedMode) return state.selectedModelKey;
  const slug = state.bootstrap.blindingMap?.[state.selectedProofId]?.[state.blindedSlot] || "gpt-6.2-astra-xhigh";
  return slug.includes("terra") ? "gpt-6.1-terra|medium" : "gpt-6.2-astra|xhigh";
}

function getRun(proofId, modelKey) {
  const [modelId, effort] = modelKey.split("|");
  return state.bootstrap.runs.find(
    (r) => r.proofId === proofId && r.modelId === modelId && r.reasoningEffort === effort && !r.parseError
  );
}

function getEffectiveDraft(run, selectedDraft) {
  if (!run) return { bundle: null, val: null, isRepaired: false };
  if (selectedDraft === "initial") return { bundle: run.initialDraft, val: run.validation.initial, isRepaired: false };
  if (selectedDraft === "repaired" && run.repairedDraft && run.validation.repaired) {
    return { bundle: run.repairedDraft, val: run.validation.repaired, isRepaired: true };
  }
  return { bundle: run.revisedDraft, val: run.validation.revised, isRepaired: false };
}

function getActiveRef() {
  return state.hoveredProofRef || state.pinnedProofRef;
}

function getCurrentPaperUrls(proof) {
  if (state.blindedMode) {
    const slot = state.blindedSlot;
    return {
      htmlUrl: `/api/blinded-paper/${encodeURIComponent(proof.proofId)}/${slot}.html`,
      pdfUrl: `/api/blinded-paper/${encodeURIComponent(proof.proofId)}/${slot}.pdf`,
      pageBadge: "2 pp",
    };
  }
  const slug = state.selectedModelKey.replace("|", "-");
  const paperMeta = (state.bootstrap.papers || []).find(
    (pm) => pm.proofId === proof.proofId && `${pm.modelId}-${pm.reasoningEffort}` === slug
  );
  return {
    htmlUrl: `/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.html`,
    pdfUrl: `/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.pdf`,
    pageBadge: paperMeta ? `${paperMeta.pageCount} pp` : "≤2 pp",
  };
}

/* ---------- Navigation & Proof Strip ---------- */

function initNav() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      const url = new URL(location.href);
      if (isRole(view) || view === "entry") url.searchParams.set("study", view);
      else url.searchParams.delete("study");
      history.replaceState(null, "", url);
      switchView(view);
    });
  });

  const pop = document.getElementById("shortcutPopover");
  document.getElementById("btnShortcuts").addEventListener("click", () => {
    pop.hidden = !pop.hidden;
  });
  document.getElementById("btnCloseShortcuts").addEventListener("click", () => {
    pop.hidden = true;
  });

  // Fast keyboard shortcuts (ignored while typing inside inputs/textareas)
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "?") {
      e.preventDefault();
      pop.hidden = !pop.hidden;
      return;
    }
    if (e.key === "Escape") {
      pop.hidden = true;
      return;
    }
    if (e.key === "1" || e.key === "2" || e.key === "3") {
      const idx = Number(e.key) - 1;
      const target = state.bootstrap?.proofs?.[idx];
      if (target) selectProof(target.proofId);
      return;
    }
    if (state.activeView !== "explorer") return;
    const k = e.key.toLowerCase();
    if (k === "m") {
      if (state.blindedMode) {
        state.blindedSlot = state.blindedSlot === "paper-a" ? "paper-b" : "paper-a";
      } else {
        state.selectedModelKey =
          state.selectedModelKey === MODEL_ORDER[0].key ? MODEL_ORDER[1].key : MODEL_ORDER[0].key;
      }
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    } else if (k === "v") {
      state.stageFormat = state.stageFormat === "paper" ? "interactive" : "paper";
      renderExplorer();
    } else if (k === "b") {
      state.blindedMode = !state.blindedMode;
      renderExplorer();
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && state.stageFormat === "interactive") {
      const proof = getSelectedProof();
      const run = getRun(proof.proofId, getActiveModelKey());
      const { bundle } = getEffectiveDraft(run, state.selectedDraft);
      const steps = bundle?.renderPlan?.steps || [];
      if (!steps.length) return;
      state.stepIndex =
        e.key === "ArrowRight"
          ? state.stepIndex >= steps.length - 1 ? -1 : state.stepIndex + 1
          : state.stepIndex <= -1 ? steps.length - 1 : state.stepIndex - 1;
      updateSvgInteractiveState();
    }
  });
}

function switchView(viewName) {
  const studyView = isRole(viewName) || viewName === "study";
  if (studyView && viewName !== currentStudy) {
    // Keep each form and its unsent answers when switching roles.
    const root = document.getElementById("studyRoot");
    studyTabs.set(currentStudy, {session: state.study, form: root.firstElementChild});
    const saved = studyTabs.get(viewName);
    currentStudy = viewName;
    state.study = saved?.session ?? structuredClone(emptyStudy);
    if (!saved) selectTrack(viewName === "teacher" ? "teacher_pdf" : "student_pdf");
    root.replaceChildren(...(saved?.form ? [saved.form] : []));
    root.classList.toggle("participant", isRole(viewName));
  }
  state.activeView = studyView ? "study" : viewName;
  document.querySelectorAll(".nav-btn").forEach((b) => {
    const on = b.dataset.view === viewName;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
  });
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("active", v.id === `view-${state.activeView}`);
  });
  // Hide proof strip on Qwen / Study views where it isn't needed for a calmer UI
  document.getElementById("proofBar").hidden = viewName !== "explorer" && viewName !== "compare";
  renderActiveView();
}

function selectProof(proofId) {
  if (state.selectedProofId === proofId) return;
  state.selectedProofId = proofId;
  state.stepIndex = -1;
  state.probeSelections = {};
  state.hoveredProofRef = null;
  state.pinnedProofRef = null;
  state.liveResult = null;
  state.validatorDemoResult = null;
  updateProofBarActive();
  renderActiveView();
}

function renderProofBar() {
  const bar = document.getElementById("proofBar");
  bar.innerHTML = state.bootstrap.proofs
    .map((p) => {
      const active = p.proofId === state.selectedProofId ? "active" : "";
      const shortTitle = SHORT_PROOF_TITLES[p.proofId]?.split(" (")[0] || p.title;
      return `
        <button class="proof-tab ${active}" data-proof-id="${esc(p.proofId)}">
          <span class="proof-tab-main">
            <span class="proof-tier-num">T${p.tier}</span>
            <span class="proof-tab-title">${esc(shortTitle)}</span>
          </span>
          <span class="proof-tab-meta">${p.leanLineCount} lines</span>
        </button>
      `;
    })
    .join("");

  bar.querySelectorAll(".proof-tab").forEach((btn) => {
    btn.addEventListener("click", () => selectProof(btn.dataset.proofId));
  });
}

function updateProofBarActive() {
  document.querySelectorAll("#proofBar .proof-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.proofId === state.selectedProofId);
  });
}

/* ---------- Explorer Left Rail (Minimal + Progressive Disclosure) ---------- */

function renderFormalRail() {
  const rail = document.getElementById("formalRail");
  const proof = getSelectedProof();
  const run = getRun(proof.proofId, getActiveModelKey());
  const { val } = getEffectiveDraft(run, state.selectedDraft);
  const activeRef = getActiveRef();

  const lineStart = proof.source.lineStart || 1;
  const leanLines = proof.leanCode.split("\n");
  const eventsByLine = new Map(proof.events.map((ev) => [ev.lineNumber, ev]));

  const codeHtml = leanLines
    .map((line, i) => {
      const absLine = lineStart + i;
      const ev = eventsByLine.get(absLine);
      const isHi =
        ev &&
        activeRef &&
        (activeRef === ev.id || (ev.referencedExprIds || []).includes(activeRef) || ev.scopeId === activeRef);
      return `
        <div class="lean-line ${isHi ? "highlighted" : ""}" data-ref="${ev ? esc(ev.id) : ""}">
          <span class="lean-ln">${absLine}</span>
          <span class="lean-src">${highlightLeanLine(line)}</span>
        </div>
      `;
    })
    .join("");

  const exprHtml = proof.expressions
    .map(
      (ex) => `<span class="ref-chip ${activeRef === ex.id ? "highlighted" : ""}" data-ref="${esc(ex.id)}" title="${esc(ex.leanType)}">${esc(ex.id)}</span>`
    )
    .join("");

  const eventsHtml = proof.events
    .map(
      (ev) => `
      <div class="event-row ${activeRef === ev.id ? "highlighted" : ""}" data-ref="${esc(ev.id)}">
        <strong>${esc(ev.id)}</strong> <span class="mono-meta">L${ev.lineNumber}</span>
        ${ev.opaqueCompression ? `<span class="tag tag-warn">opaque</span>` : ""}
        <div class="mono-meta" style="margin-top:0.15rem;">${esc(ev.tactic)}</div>
      </div>`
    )
    .join("");

  const scopesHtml = proof.scopes
    .map(
      (sc) => `
      <div style="font-size:12px;">
        <span class="ref-chip ${activeRef === sc.id ? "highlighted" : ""}" data-ref="${esc(sc.id)}">${esc(sc.id)}</span>
        <span class="subtle-text"> ${esc(sc.label)}</span>
        <div class="chip-wrap" style="margin-top:0.25rem;">
          ${sc.hypotheses
            .map((h) => `<span class="ref-chip ${activeRef === h.id ? "highlighted" : ""}" data-ref="${esc(h.id)}">${esc(h.name)} : ${esc(h.type)}</span>`)
            .join("")}
        </div>
      </div>`
    )
    .join("");

  const gateAccepted = Boolean(val && val.acceptedForRender);
  const exprPct = val ? Math.round(val.metrics.expressionCoverage * 100) : 0;
  const evPct = val ? Math.round(val.metrics.eventCoverage * 100) : 0;
  const errCnt = val ? val.metrics.errorCount : 0;

  const openGrounding = state.stageFormat === "interactive";
  const openGate = Boolean(state.validatorDemoResult || (val && !val.acceptedForRender));
  const openPlanner = Boolean(state.liveResult);

  rail.innerHTML = `
    <div class="rail-section">
      <div class="rail-head">
        <h2>Lean 4 Formal Source</h2>
        <a class="mono-meta" href="${esc(proof.source.url)}" target="_blank" rel="noreferrer">Mathlib4 ${esc(proof.source.commitSha.slice(0, 7))} ↗</a>
      </div>
      <div class="mono-meta">${esc(proof.source.filePath)} (L${proof.source.lineStart}–${proof.source.lineEnd})</div>
      <div class="lean-block">${codeHtml}</div>
      <p class="goal-note"><strong>Goal:</strong> ${esc(proof.learnerBrief.goal)}</p>
      <div class="mono-meta">Axioms: ${esc(proof.verification.axioms.join(", "))}</div>
    </div>

    <div class="gate-strip">
      <span class="gate-pill">
        <span class="dot ${gateAccepted ? "" : "err"}"></span>
        ${gateAccepted ? "Gate passed" : `Rejected (${errCnt} err)`}
      </span>
      <span class="gate-metrics">${exprPct}% expr / ${evPct}% ev</span>
    </div>

    <details class="disclosure" ${openGrounding ? "open" : ""}>
      <summary>Formal Grounding (${proof.expressions.length} expr · ${proof.events.length} events)</summary>
      <div class="disclosure-body">
        <div>
          <div class="ref-group-label">Expressions</div>
          <div class="chip-wrap">${exprHtml}</div>
        </div>
        <div>
          <div class="ref-group-label">Proof events</div>
          <div style="display:flex; flex-direction:column; gap:0.3rem;">${eventsHtml}</div>
        </div>
        <div>
          <div class="ref-group-label">Scopes &amp; hypotheses</div>
          <div style="display:flex; flex-direction:column; gap:0.45rem;">${scopesHtml}</div>
        </div>
      </div>
    </details>

    <details class="disclosure" ${openGate ? "open" : ""}>
      <summary>Deterministic Gate &amp; Fault Test</summary>
      <div class="disclosure-body">
        <div class="mono-meta">SHA-256: ${esc(proof.proofHash.slice(0, 22))}…</div>
        ${
          val && val.errors.length
            ? `<div class="alert-box"><strong>${val.errors.length} error(s):</strong><ul class="clean-list">${val.errors
                .map((e) => `<li><code>${esc(e.code)}</code>: ${esc(e.message)}</li>`)
                .join("")}</ul></div>`
            : `<div class="subtle-text">Hash, scope discipline, formal IDs, and v1 SVG toolset verified.</div>`
        }
        <div>
          <button class="btn" id="btnTestReject" type="button">Test live validator rejection</button>
        </div>
        ${
          state.validatorDemoResult
            ? `<div class="alert-box">
                <strong>Gate blocked malformed plan (${state.validatorDemoResult.metrics.errorCount} errors):</strong>
                <ul class="clean-list">${state.validatorDemoResult.errors
                  .map((e) => `<li><code>${esc(e.code)}</code>: ${esc(e.message)}</li>`)
                  .join("")}</ul>
              </div>`
            : ""
        }
      </div>
    </details>

    <details class="disclosure" ${openPlanner ? "open" : ""}>
      <summary>Live / Replay Planner</summary>
      <div class="disclosure-body">
        <div class="field" style="margin-bottom:0.35rem;">
          <label for="customBriefInput">Learner brief</label>
          <textarea id="customBriefInput" rows="2">${esc(proof.learnerBrief.goal)}</textarea>
        </div>
        <div>
          <button class="btn-primary" id="btnRunPlanner" type="button">Run planner (auto API / replay)</button>
        </div>
        ${
          state.liveResult
            ? `<div class="subtle-text" style="padding:0.55rem 0.7rem; background:var(--surface); border:1px solid var(--border); border-radius:4px;">
                <strong>Mode:</strong> <code>${esc(state.liveResult.modeUsed)}</code> —
                ${state.liveResult.validation?.acceptedForRender ? "Validated PASS" : "FAIL"}
                <div style="margin-top:0.2rem;">${esc(state.liveResult.notice || "Run completed.")}</div>
              </div>`
            : ""
        }
      </div>
    </details>
  `;

  rail.querySelectorAll("[data-ref]").forEach((node) => {
    const ref = node.dataset.ref;
    if (!ref) return;
    node.addEventListener("mouseenter", () => {
      state.hoveredProofRef = ref;
      refreshHighlightsOnly();
    });
    node.addEventListener("mouseleave", () => {
      state.hoveredProofRef = null;
      refreshHighlightsOnly();
    });
    node.addEventListener("click", () => {
      state.pinnedProofRef = state.pinnedProofRef === ref ? null : ref;
      refreshHighlightsOnly();
    });
  });

  document.getElementById("btnTestReject")?.addEventListener("click", () => runLiveFaultInjection(proof));
  document.getElementById("btnRunPlanner")?.addEventListener("click", () => runLivePlanner(proof));
}

async function runLiveFaultInjection(proof) {
  const badBundle = {
    proofId: proof.proofId,
    proposal: {
      schemaVersion: "1.0.0",
      proposalId: "demo-invalid-test",
      proofId: proof.proofId,
      proofHash: proof.proofHash,
      modelId: "fault-injection-test",
      reasoningEffort: "none",
      world: "Unfaithful hallucinated world",
      medium: "svg",
      narrativeSummary: "Injected test",
      coreInsight: "Injected test",
      correspondence: [
        {
          id: "c_bad",
          kind: "object",
          visualElement: "Ghost node",
          formalRefId: "expr_nonexistent_999",
          scopeId: "scope_root",
          explanation: "Bad ref",
          provenance: "source_derived",
        },
        ...(proof.scopes.length > 1 && proof.scopes[1].hypotheses.length > 0
          ? [
              {
                id: "c_scope_leak",
                kind: "assumption",
                visualElement: "Leaked hypothesis",
                formalRefId: proof.scopes[1].hypotheses[0].id,
                scopeId: proof.scopes[0].id,
                explanation: "Uses inner hypothesis in outer scope",
                provenance: "source_derived",
              },
            ]
          : []),
      ],
      claims: [{ id: "cl1", statement: "Unsupported", formalRefIds: [], scopeId: "scope_root", provenance: "source_derived", preservesQuantifiers: false }],
      limits: [],
      alternatives: [],
    },
    renderPlan: {
      schemaVersion: "1.0.0",
      toolsetVersion: "1.0.0",
      planId: "bad-plan",
      proposalId: "demo-invalid-test",
      proofId: proof.proofId,
      proofHash: proof.proofHash,
      canvas: { width: 800, height: 440 },
      operations: [{ id: "op1", tool: "arbitrary_3d_eval", proofRef: "expr_nonexistent_999" }],
      steps: [],
      probes: [],
    },
  };
  const res = await fetch("/api/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(badBundle),
  });
  state.validatorDemoResult = await res.json();
  renderFormalRail();
}

async function runLivePlanner(proof) {
  const [modelId, effort] = getActiveModelKey().split("|");
  const brief = document.getElementById("customBriefInput")?.value || proof.learnerBrief.goal;
  const btn = document.getElementById("btnRunPlanner");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Running…";
  }
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ proofId: proof.proofId, learnerBrief: brief, modelId, reasoningEffort: effort, mode: "auto" }),
  });
  state.liveResult = await res.json();
  renderFormalRail();
}

/* ---------- Explorer Right Stage (Instant Paper Pool + Fast Interactive SVG) ---------- */

function buildToolbarHtml(proof, run) {
  const paperInfo = getCurrentPaperUrls(proof);
  const modelSwitch = state.blindedMode
    ? `<div class="segmented" aria-label="Blinded manuscript slot">
        <button class="seg-btn ${state.blindedSlot === "paper-a" ? "active" : ""}" data-blind-slot="paper-a">Paper A</button>
        <button class="seg-btn ${state.blindedSlot === "paper-b" ? "active accent-mark" : ""}" data-blind-slot="paper-b">Paper B</button>
      </div>`
    : `<div class="segmented" aria-label="Experimental model">
        ${MODEL_ORDER.map(
          (m) => `<button class="seg-btn ${state.selectedModelKey === m.key ? `active ${m.accent ? "accent-mark" : ""}` : ""}" data-model-key="${esc(m.key)}">${esc(m.shortLabel)}</button>`
        ).join("")}
      </div>`;

  const hasRepair = Boolean(run && run.repairedDraft && run.validation.repaired);
  if (state.selectedDraft === "repaired" && !hasRepair) state.selectedDraft = "revised";
  const draftSwitch =
    state.stageFormat === "interactive"
      ? `<div class="segmented" aria-label="Draft version">
          <button class="seg-btn ${state.selectedDraft === "initial" ? "active" : ""}" data-draft="initial">v1</button>
          <button class="seg-btn ${state.selectedDraft === "revised" ? "active" : ""}" data-draft="revised">v2</button>
          ${hasRepair ? `<button class="seg-btn ${state.selectedDraft === "repaired" ? "active accent-mark" : ""}" data-draft="repaired">Repaired</button>` : ""}
        </div>`
      : "";

  return `
    <div class="stage-bar">
      <div class="stage-bar-group">
        ${modelSwitch}
        ${draftSwitch}
      </div>
      <div class="stage-bar-group">
        <div class="segmented" aria-label="Output format">
          <button class="seg-btn ${state.stageFormat === "paper" ? "active" : ""}" data-stage-fmt="paper">Paper (${esc(paperInfo.pageBadge)})</button>
          <button class="seg-btn ${state.stageFormat === "interactive" ? "active" : ""}" data-stage-fmt="interactive">Interactive SVG</button>
        </div>
        <button class="btn btn-blind ${state.blindedMode ? "active" : ""}" id="btnToggleBlind" type="button" aria-pressed="${state.blindedMode}" title="Show Paper A / Paper B labels (B)">
          Blind labels
        </button>
        <a class="btn" href="${paperInfo.pdfUrl}" target="_blank" rel="noreferrer">PDF ↗</a>
      </div>
    </div>
  `;
}

function wireToolbar(container) {
  container.querySelectorAll("[data-model-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedModelKey = btn.dataset.modelKey;
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    });
  });
  container.querySelectorAll("[data-blind-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.blindedSlot = btn.dataset.blindSlot;
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    });
  });
  container.querySelectorAll("[data-draft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedDraft = btn.dataset.draft;
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    });
  });
  container.querySelectorAll("[data-stage-fmt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.stageFormat = btn.dataset.stageFmt;
      renderExplorer();
    });
  });
  container.querySelector("#btnToggleBlind")?.addEventListener("click", () => {
    state.blindedMode = !state.blindedMode;
    renderExplorer();
  });
}

function mountPaperIntoPool(hostEl, htmlUrl) {
  for (const [url, frame] of state.paperFrames) frame.hidden = url !== htmlUrl;
  let activeFrame = state.paperFrames.get(htmlUrl);
  if (!activeFrame) {
    activeFrame = document.createElement("iframe");
    activeFrame.className = "paper-frame";
    activeFrame.title = "Formal ≤ 2-page LaTeX mathematical proof paper";
    activeFrame.src = htmlUrl;
    activeFrame.addEventListener("load", () => {
      const body = activeFrame.contentDocument?.body;
      if (!body) return;
      new ResizeObserver(() => {
        if (body.offsetHeight) activeFrame.style.height = body.offsetHeight + "px";
      }).observe(body);
    });
    state.paperFrames.set(htmlUrl, activeFrame);
    hostEl.appendChild(activeFrame);
  }
}

function renderVisualStage() {
  const stage = document.getElementById("visualStage");
  const proof = getSelectedProof();
  const run = getRun(proof.proofId, getActiveModelKey());

  const toolbar = document.getElementById("stageToolbarMount");
  toolbar.innerHTML = buildToolbarHtml(proof, run);
  wireToolbar(toolbar);
  stage.hidden = state.stageFormat === "paper";
  document.getElementById("paperCanvas").hidden = !stage.hidden;
  if (stage.hidden) {
    mountPaperIntoPool(document.getElementById("paperSheetHost"), getCurrentPaperUrls(proof).htmlUrl);
    return;
  }

  if (!run) {
    stage.innerHTML = `<div class="svg-workspace"><div class="empty-state">No validated run loaded for this selection.</div></div>`;
    return;
  }

  const { bundle, val, isRepaired } = getEffectiveDraft(run, state.selectedDraft);
  const prop = bundle.proposal;
  const plan = bundle.renderPlan;
  const toolReqs = bundle.toolRequests || [];
  const activeRef = getActiveRef();

  const corrRows = (prop.correspondence || [])
    .map(
      (c) => `
      <tr class="${activeRef === c.formalRefId ? "highlighted" : ""}" data-ref="${esc(c.formalRefId)}">
        <td><strong>${esc(c.visualElement)}</strong><div class="subtle-text">${esc(c.kind)}</div></td>
        <td><code>${esc(c.formalRefId)}</code><div class="mono-meta">${esc(c.scopeId)}</div></td>
        <td>${provenanceTag(c.provenance)}</td>
        <td>${esc(c.explanation)}</td>
      </tr>`
    )
    .join("");

  const claimsRows = (prop.claims || [])
    .map(
      (cl) => `
      <tr data-ref="${esc((cl.formalRefIds && cl.formalRefIds[0]) || "")}">
        <td>${esc(cl.statement)}</td>
        <td>${(cl.formalRefIds || []).map((id) => `<code>${esc(id)}</code>`).join(" ")}</td>
        <td>${provenanceTag(cl.provenance)}</td>
        <td>${cl.preservesQuantifiers ? `<span class="tag tag-ok">Preserved</span>` : `<span class="tag tag-warn">Weakened</span>`}</td>
      </tr>`
    )
    .join("");

  const selfAssess = prop.selfAssessment;
  const runMetaText = state.blindedMode
    ? `${state.blindedSlot === "paper-a" ? "Paper A" : "Paper B"} · ${plan.operations.length} SVG ops`
    : `${prop.medium.toUpperCase()} · ${plan.operations.length} ops · ${run.runId}`;

  stage.innerHTML = `
    <div class="svg-workspace">
      <div class="world-header">
        <div class="world-header-top">
          <h2 class="world-title">${esc(prop.world)}</h2>
          <span class="mono-meta">${esc(runMetaText)}</span>
        </div>
        <p class="world-summary">${esc(prop.narrativeSummary)}</p>
        <div class="subtle-text"><strong>Core insight:</strong> ${esc(prop.coreInsight)}</div>
      </div>

      ${
        val.acceptedForRender
          ? `<div class="canvas-frame" id="mainSvgContainer"></div>`
          : `<div class="alert-box"><strong>Rendering blocked by deterministic gate (${val.metrics.errorCount} error(s)).</strong> Inspect the Validation Gate accordion on the left or switch to <strong>Repaired</strong>.</div>`
      }

      <div class="step-bar">
        <div class="pill-row" id="stepPills"></div>
        <div class="pill-row">
          <button class="btn" id="btnPrevStep" type="button">← Prev</button>
          <button class="btn" id="btnNextStep" type="button">Next →</button>
        </div>
      </div>

      <div class="step-caption" id="stepCaptionBox"></div>
      <div id="probeMount"></div>

      ${
        selfAssess
          ? `<details class="disclosure">
              <summary>Self-critique &amp; revision notes (${isRepaired ? "v2 + 1-step repair" : state.selectedDraft === "revised" ? "v1 → v2" : "v1 draft"})</summary>
              <div class="disclosure-body subtle-text">
                ${isRepaired && run.schemaRepairReason ? `<div><strong>Bounded repair:</strong> ${esc(run.schemaRepairReason)}</div>` : ""}
                <div><strong>Critique:</strong> ${esc(selfAssess.critique)}</div>
                <div><strong>Changes:</strong><br/>${formatChanges(selfAssess.revisionChanges)}</div>
                <div><strong>Target misconception:</strong> ${esc(selfAssess.targetMisconception)}</div>
              </div>
            </details>`
          : ""
      }

      <details class="disclosure" open>
        <summary>Formal Correspondence (${(prop.correspondence || []).length} mappings)</summary>
        <div class="disclosure-body">
          <table class="data-table">
            <thead>
              <tr><th>Visual element</th><th>Lean reference</th><th>Provenance</th><th>Correspondence</th></tr>
            </thead>
            <tbody>${corrRows}</tbody>
          </table>
        </div>
      </details>

      <details class="disclosure">
        <summary>Grounded Claims (${val.metrics.claimCount}) · Limits · Capability Gaps (${toolReqs.length})</summary>
        <div class="disclosure-body">
          <table class="data-table">
            <thead><tr><th>Claim</th><th>Refs</th><th>Provenance</th><th>Quantifiers</th></tr></thead>
            <tbody>${claimsRows}</tbody>
          </table>
          <div class="split-two" style="margin-top:0.5rem;">
            <div>
              <div class="ref-group-label">Where the analogy stops</div>
              <ul class="clean-list">${(prop.limits || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
            </div>
            <div>
              <div class="ref-group-label">Alternative explanatory worlds</div>
              <ul class="clean-list">${(prop.alternatives || [])
                .map((a) => `<li><strong>${esc(a.world)}:</strong> ${esc(a.whenBetter)}</li>`)
                .join("")}</ul>
            </div>
          </div>
          ${
            toolReqs.length
              ? `<div>
                  <div class="ref-group-label">Logged capability gaps (ToolRequests)</div>
                  <ul class="clean-list">${toolReqs
                    .map((tr) => `<li><strong>${esc(tr.capabilityName)}</strong> (<code>${esc(tr.requestId)}</code>): ${esc(tr.whyNeeded)}</li>`)
                    .join("")}</ul>
                </div>`
              : ""
          }
        </div>
      </details>
    </div>
  `;

  updateSvgInteractiveState();

  stage.querySelector("#btnPrevStep")?.addEventListener("click", () => {
    const steps = plan.steps || [];
    state.stepIndex = state.stepIndex <= -1 ? steps.length - 1 : state.stepIndex - 1;
    updateSvgInteractiveState();
  });
  stage.querySelector("#btnNextStep")?.addEventListener("click", () => {
    const steps = plan.steps || [];
    state.stepIndex = state.stepIndex >= steps.length - 1 ? -1 : state.stepIndex + 1;
    updateSvgInteractiveState();
  });

  stage.querySelectorAll("tr[data-ref]").forEach((row) => {
    const ref = row.dataset.ref;
    if (!ref) return;
    row.addEventListener("mouseenter", () => {
      state.hoveredProofRef = ref;
      refreshHighlightsOnly();
    });
    row.addEventListener("mouseleave", () => {
      state.hoveredProofRef = null;
      refreshHighlightsOnly();
    });
    row.addEventListener("click", () => {
      state.pinnedProofRef = state.pinnedProofRef === ref ? null : ref;
      refreshHighlightsOnly();
    });
  });
}

function updateSvgInteractiveState() {
  const proof = getSelectedProof();
  const run = getRun(proof.proofId, getActiveModelKey());
  if (!run) return;
  const { bundle, val } = getEffectiveDraft(run, state.selectedDraft);
  const plan = bundle.renderPlan;
  const steps = plan.steps || [];
  const probes = plan.probes || [];

  const pillsEl = document.getElementById("stepPills");
  if (pillsEl) {
    pillsEl.innerHTML = `
      <button class="btn ${state.stepIndex === -1 ? "active" : ""}" data-step="-1" type="button">Overview</button>
      ${steps
        .map((st, idx) => `<button class="btn ${state.stepIndex === idx ? "active" : ""}" data-step="${idx}" type="button">${idx + 1}. ${esc(st.title)}</button>`)
        .join("")}
    `;
    pillsEl.querySelectorAll("[data-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stepIndex = Number(btn.dataset.step);
        updateSvgInteractiveState();
      });
    });
  }

  const captionEl = document.getElementById("stepCaptionBox");
  const curStep = state.stepIndex >= 0 && state.stepIndex < steps.length ? steps[state.stepIndex] : null;
  if (captionEl) {
    captionEl.innerHTML = curStep
      ? `<strong>Step ${state.stepIndex + 1}: ${esc(curStep.title)}</strong> <code>${esc(curStep.eventRef)}</code>
         <div style="margin-top:0.2rem;">${esc(curStep.caption)}</div>
         ${curStep.emphasisNote ? `<div class="subtle-text" style="margin-top:0.15rem;"><em>${esc(curStep.emphasisNote)}</em></div>` : ""}`
      : `Full scene overview (${plan.operations.length} declarative SVG ops). Select a proof step above or hover any element to inspect its Lean 4 correspondence.`;
  }

  const probeMount = document.getElementById("probeMount");
  if (probeMount) {
    if (!probes.length) {
      probeMount.innerHTML = "";
    } else {
      probeMount.innerHTML = `
        <div class="probe-panel">
          ${probes
            .map((pr) => {
              const selIdx = state.probeSelections[pr.probeId] ?? 0;
              const selOpt = pr.options[selIdx] || pr.options[0];
              return `
                <div>
                  <div class="probe-row-title">${esc(pr.label)}</div>
                  <div class="pill-row">
                    ${pr.options
                      .map((opt, oi) => `<button class="btn ${oi === selIdx ? "active" : ""}" data-probe-id="${esc(pr.probeId)}" data-opt-idx="${oi}" type="button">${esc(opt.label)}</button>`)
                      .join("")}
                  </div>
                  <div class="probe-feedback">${esc(selOpt.explanation || selOpt.feedback || selOpt.description || selOpt.caption || "")} <code>${esc(selOpt.proofRef)}</code></div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
      probeMount.querySelectorAll("[data-probe-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.probeSelections[btn.dataset.probeId] = Number(btn.dataset.optIdx);
          updateSvgInteractiveState();
        });
      });
    }
  }

  const svgContainer = document.getElementById("mainSvgContainer");
  if (svgContainer && val.acceptedForRender) {
    const activeProbeOpts = probes.map((pr) => pr.options[state.probeSelections[pr.probeId] ?? 0]);
    renderPlanToSvg(svgContainer, plan, {
      stepIndex: state.stepIndex,
      activeProbeOptions: activeProbeOpts,
      activeProofRef: getActiveRef(),
      uniqueSuffix: "main",
      onHoverRef: (ref) => {
        state.hoveredProofRef = ref;
        refreshHighlightsOnly();
      },
      onSelectRef: (ref) => {
        state.pinnedProofRef = state.pinnedProofRef === ref ? null : ref;
        refreshHighlightsOnly();
      },
    });
  }
}

function refreshHighlightsOnly() {
  const activeRef = getActiveRef();
  const evMap = state.eventsByProof.get(state.selectedProofId) || new Map();

  document.querySelectorAll(".lean-line").forEach((node) => {
    const ev = evMap.get(node.dataset.ref);
    const hit =
      ev &&
      activeRef &&
      (activeRef === ev.id || (ev.referencedExprIds || []).includes(activeRef) || ev.scopeId === activeRef);
    node.classList.toggle("highlighted", Boolean(hit));
  });

  document.querySelectorAll(".ref-chip[data-ref], .event-row[data-ref], tr[data-ref]").forEach((node) => {
    node.classList.toggle("highlighted", Boolean(activeRef && node.dataset.ref === activeRef));
  });

  document.querySelectorAll("#mainSvgContainer [data-proof-ref]").forEach((node) => {
    const pref = node.getAttribute("data-proof-ref");
    if (!activeRef) {
      node.classList.remove("svg-highlighted", "svg-dimmed");
    } else if (pref === activeRef) {
      node.classList.add("svg-highlighted");
      node.classList.remove("svg-dimmed");
    } else {
      node.classList.remove("svg-highlighted");
      node.classList.add("svg-dimmed");
    }
  });
}

function renderExplorer() {
  renderFormalRail();
  renderVisualStage();
}

function initExamples(loadExample) {
  for (const [index, example] of LEAN_EXAMPLES.entries()) {
    const list = document.getElementById(example.brief ? "figureExamples" : "coreExamples");
    const code = example.source.split("\n").map(highlightLeanLine).join("\n");
    list.insertAdjacentHTML("beforeend", `
      <article class="example">
        <div class="example-header">
          <h3 id="example-${index}">${esc(example.title)}</h3>
          <button type="button" class="btn" aria-describedby="example-${index}">Load in Generate</button>
        </div>
        <pre class="lean-block" tabindex="0" aria-labelledby="example-${index}">${code}</pre>
      </article>
    `);
    list.lastElementChild.querySelector("button").addEventListener("click", () => {
      switchView("generate");
      loadExample(example.source, example.brief ?? "");
    });
  }
}

/* ---------- View 2: Controlled Comparison (Astra vs. Terra) ---------- */

function renderCompareView() {
  const proof = getSelectedProof();
  if (state.renderedCompareProofId === proof.proofId) return;
  state.renderedCompareProofId = proof.proofId;

  const root = document.getElementById("compareRoot");
  const terra = getRun(proof.proofId, "gpt-6.1-terra|medium");
  const astra = getRun(proof.proofId, "gpt-6.2-astra|xhigh");
  const summary = state.bootstrap.summary;

  const renderCard = (run, title, svgId) => {
    if (!run) return `<div class="compare-col"><h2>${esc(title)}</h2><div class="empty-state">Artifact pending.</div></div>`;
    const useRep = Boolean(!run.validation.revised.acceptedForRender && run.repairedDraft && run.validation.repaired?.acceptedForRender);
    const rev = useRep ? run.repairedDraft : run.revisedDraft;
    const iv = run.validation.initial;
    const rv = run.validation.revised;
    const effVal = useRep ? run.validation.repaired : rv;
    const slug = `${run.modelId}-${run.reasoningEffort}`;

    return `
      <div class="compare-col">
        <div class="compare-head">
          <h2>${esc(title)}</h2>
          <span class="tag ${rv.acceptedForRender ? "tag-ok" : useRep ? "tag-warn" : "tag-err"}">
            v1: ${iv.metrics.errorCount} → v2: ${rv.metrics.errorCount}${useRep ? " → 1-repair: 0" : ""}
          </span>
        </div>
        <div>
          <div style="font-weight:600; font-size:14.5px;">${esc(rev.proposal.world)}</div>
          <div class="subtle-text" style="margin-top:0.2rem;">${esc(rev.proposal.coreInsight)}</div>
        </div>
        <div class="canvas-frame" id="${svgId}"></div>
        <div class="mono-meta">
          Expr ${Math.round(effVal.metrics.expressionCoverage * 100)}% · Events ${Math.round(effVal.metrics.eventCoverage * 100)}% · ${effVal.metrics.operationCount} ops · ${effVal.metrics.probeCount} probes · ${effVal.metrics.toolRequestCount} ToolReq
        </div>
        <div class="pill-row">
          <a class="btn" href="/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.pdf" target="_blank" rel="noreferrer">2-Page PDF ↗</a>
          <a class="btn" href="/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.html" target="_blank" rel="noreferrer">HTML Paper ↗</a>
        </div>
      </div>
    `;
  };

  const rowsHtml = (summary.rows || [])
    .filter((r) => !r.parseError)
    .map(
      (r) => `
      <tr>
        <td>T${r.tier}</td>
        <td><strong>${esc(r.modelLabel)}</strong></td>
        <td>${esc(SHORT_PROOF_TITLES[r.proofId] || r.proofTitle || r.proofId)}</td>
        <td class="mono-meta">${r.initialErrors} → ${r.revisedErrors}</td>
        <td>
          <div class="metric-bar-wrap">
            <div class="metric-bar-bg"><div class="metric-bar-fill ${r.modelId.includes("astra") ? "accent" : ""}" style="width:${Math.round(r.revisedExprCoverage * 100)}%"></div></div>
            <span class="mono-meta">${Math.round(r.revisedExprCoverage * 100)}%</span>
          </div>
        </td>
        <td class="mono-meta">${Math.round(r.revisedEventCoverage * 100)}%</td>
        <td class="mono-meta">${r.initialOperationCount} → ${r.revisedOperationCount}</td>
        <td class="mono-meta">${r.revisedToolRequestCount}</td>
      </tr>`
    )
    .join("");

  root.innerHTML = `
    <div class="compare-grid">
      ${renderCard(terra, "GPT-6.1 Terra (medium)", "compareSvgTerra")}
      ${renderCard(astra, "GPT-6.2 Astra (xhigh)", "compareSvgAstra")}
    </div>
    <div class="section-block" style="margin-top:0;">
      <div class="section-heading">
        <h2>Cross-Tier Measured Matrix (${summary.totalRuns} Isolated Runs)</h2>
        <span class="mono-meta">Deterministic output of backend.analyze_runs</span>
      </div>
      <div class="table-scroll"><table class="data-table">
        <thead>
          <tr><th>Tier</th><th>Model</th><th>Proof</th><th>Errors</th><th>Expr Cov.</th><th>Event Cov.</th><th>SVG Ops (v1→v2)</th><th>ToolReqs</th></tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table></div>
    </div>
  `;

  if (terra) {
    const tRep = !terra.validation.revised.acceptedForRender && terra.repairedDraft && terra.validation.repaired?.acceptedForRender;
    const tPlan = tRep ? terra.repairedDraft.renderPlan : terra.revisedDraft.renderPlan;
    if (terra.validation.revised.acceptedForRender || tRep) {
      renderPlanToSvg(document.getElementById("compareSvgTerra"), tPlan, { uniqueSuffix: "cmp-terra" });
    }
  }
  if (astra && astra.validation.revised.acceptedForRender) {
    renderPlanToSvg(document.getElementById("compareSvgAstra"), astra.revisedDraft.renderPlan, { uniqueSuffix: "cmp-astra" });
  }
}

/* ---------- View 3: Qwen3.5-0.8B Failure Case ---------- */

function renderQwenView() {
  if (state.renderedQwen) return;
  state.renderedQwen = true;
  const root = document.getElementById("qwenRoot");
  const q = state.bootstrap.qwenBaseline;

  root.innerHTML = `
    <div class="table-scroll"><table class="data-table" aria-label="${esc(q.modelName)} baseline observations">
      <thead><tr><th>Tier</th><th>Proof</th><th>Outcome</th><th>Qualitative Observation</th></tr></thead>
      <tbody>
        ${q.tierObservations
          .map(
            (o) => `
          <tr>
            <td><strong>Tier ${o.tier}</strong></td>
            <td><code>${esc(o.proofId)}</code></td>
            <td><span class="tag ${o.tier === 1 ? "tag-warn" : "tag-err"}">${esc(o.outcome.replace(/_/g, " "))}</span></td>
            <td>${esc(o.observation)}</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table></div>
  `;
}

/* ---------- View 4: Human Study (Blinded 6-PDF Crossover + Teacher Paired + SVG Arm) ---------- */

function getSvgStudyCondition(arm, trialIdx) {
  const table = {
    A: ["reviewed_text", "gpt-6.2-astra|xhigh", "gpt-6.1-terra|medium"],
    B: ["gpt-6.1-terra|medium", "reviewed_text", "gpt-6.2-astra|xhigh"],
    C: ["gpt-6.2-astra|xhigh", "gpt-6.1-terra|medium", "reviewed_text"],
  };
  return (table[arm] || table.A)[trialIdx % 3];
}

const studyRole = new URLSearchParams(location.search).get("study");
const isRole = view => view === "student" || view === "teacher";
const studyTabs = new Map();
const emptyStudy = structuredClone(state.study);
let currentStudy = "study";
const questions = {
  tier1_compl_union: [
    "An element belongs to A but not to B. Does it belong to the complement of their union?",
    "Yes, because it is absent from B.", "Yes, because it belongs to exactly one set.",
    "No, because it must be absent from both sets.", "It depends on whether A and B overlap."
  ],
  tier2_ivt_preconnected: [
    "Why must the two closed sets in the proof intersect?",
    "Continuous functions always intersect.", "They are nonempty and together cover a preconnected space.",
    "Both sets contain the same starting point.", "Every pair of closed sets intersects."
  ],
  tier3_tychonoff_ultrafilter: [
    "Why is convergence in each coordinate sufficient for convergence in the product topology?",
    "The product contains finitely many coordinates.", "Every coordinate has the same limit.",
    "Compactness guarantees a unique limit.", "Each basic neighbourhood restricts only finitely many coordinates at once."
  ]
};

function choices(name, label, values, labels = values, hint = "") {
  return `<fieldset class="rating"><legend>${label}</legend><div>
    ${values.map((v, i) => `<label><input required type="radio" name="${name}" value="${v}"><span>${labels[i]}</span></label>`).join("")}
    </div>${hint}</fieldset>`;
}

function renderEntry() {
  const {proofs, blindingMap} = state.bootstrap;
  const root = document.getElementById("entryRoot");
  const scale = [1,2,3,4,5];
  root.innerHTML = `
    <form class="study-shell evaluation" autocomplete="off">
      <h2>Enter responses</h2>
      <p class="subtle-text">One participant per entry. Select the paper they read for each proof. Ratings run from 1 (low) to 5 (high).</p>
      <div class="entry-profile">
        <div class="field"><label for="entryRole">Participant</label>
          <select id="entryRole" name="role"><option value="student_pdf">Student</option><option value="teacher_pdf">Teacher</option></select></div>
        <div class="field"><label for="entryCode">Participant code</label>
          <input type="text" name="code" id="entryCode" maxlength="24" pattern="[A-Za-z0-9_\\-]+" placeholder="Auto-generated if blank"></div>
        <div class="field"><label for="entryMath">Academic background</label>
          <select id="entryMath" name="mathLevel"><option value="">Not recorded</option><option value="undergrad">Undergraduate</option><option value="grad">Master's / PhD</option><option value="faculty">Teacher / Lecturer</option></select></div>
        <div class="field"><label for="entryFamiliarity">Experience with proofs</label>
          <select id="entryFamiliarity" name="familiarity"><option value="">Not recorded</option><option>New to proofs</option><option>Some experience</option><option>Very familiar</option></select></div>
      </div>
      ${proofs.map(({proofId, tier}) => {
        const [question, ...answers] = questions[proofId];
        const slots = ["paper-a", "paper-b"];
        const labels = slots.map((slot, i) => `${"AB"[i]} · ${blindingMap[proofId][slot].includes("terra") ? "Terra" : "Astra"}`);
        return `<section class="entry-proof">
          <div class="entry-row">
            <h3>${tier}. ${SHORT_PROOF_TITLES[proofId].split(" (")[0]}</h3>
            ${choices("slot"+tier, "Paper", slots, labels)}
            ${choices("enjoyment"+tier, "Enjoyment", scale)}
            ${choices("clarity"+tier, "Clarity", scale)}
            ${choices("answer"+tier, "Answer", [..."ABCD"])}
          </div>
          <div class="entry-notes">
            <details><summary>View question</summary><p>${question}</p>
              <ol type="A">${answers.map(a => `<li>${a}</li>`).join("")}</ol>
            </details>
            <div class="field teacher-rating" hidden><label for="faith${tier}">Faithfulness</label>
              <select name="faith${tier}" id="faith${tier}"><option value="">Not recorded</option>${scale.map(n => `<option>${n}</option>`).join("")}</select></div>
            <div class="field"><textarea rows="1" name="feedback${tier}" maxlength="3000" aria-label="Proof ${tier} feedback" placeholder="Written feedback (optional)"></textarea></div>
          </div>
        </section>`;
      }).join("")}
      <div class="entry-actions">
        <label><input type="checkbox" required name="consent"> The participant consented to use of these responses.</label>
        <button class="btn-primary">Save entry</button>
      </div>
      <div role="status"></div>
    </form>`;
  const form = root.querySelector("form");
  const status = form.querySelector('[role="status"]');
  const button = form.querySelector("button");
  const role = form.elements.role;
  form.oninput = () => { status.textContent = ""; };
  role.onchange = () => {
    form.querySelectorAll(".teacher-rating").forEach(field => field.hidden = role.value !== "teacher_pdf");
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const teacher = data.role === "teacher_pdf";
    const trials = proofs.map(({proofId, tier}) => {
      const review = {slot: data["slot"+tier], enjoyment: +data["enjoyment"+tier], clarity: +data["clarity"+tier],
        feedback: data["feedback"+tier].trim()};
      if (teacher && data["faith"+tier]) review.faithfulness = +data["faith"+tier];
      return {proofId, tier, reviews: [review], answer: data["answer"+tier]};
    });
    button.disabled = true;
    status.textContent = "Saving…";
    try {
      const saved = await postStudy({
        studyTrack: data.role, counterbalanceArm: "Manual", trials, consentGiven: data.consent === "on",
        participantCode: data.code || (teacher ? "T" : "S") + crypto.randomUUID().slice(0, 8),
        background: {mathLevel: data.mathLevel || null, familiarity: data.familiarity || null}
      });
      form.reset();
      role.value = data.role;
      state.bootstrap.studyCounts.total++;
      status.textContent = `Saved ${saved.participantCode} to ${saved.file.split("/").pop()}. Ready for the next entry.`;
    } catch {
      status.textContent = "Save not confirmed. Your answers are still here. Check the server before retrying.";
    } finally {
      button.disabled = false;
    }
  };
}

function selectTrack(track) {
  const st = state.study;
  st.track = track;
  const teacher = track === "teacher_pdf";
  st.groupOrArm = teacher ? "Odd (A->B)" : track === "student_pdf" ? "Group 1" : "A";
  st.participantCode = (teacher ? "T" : "S") + crypto.randomUUID().slice(0, 8);
  st.background = {mathLevel: teacher ? "faculty" : "undergrad"};
  const count = state.bootstrap.studyCounts[track] || 0;
  if (count % 2) st.groupOrArm = teacher ? "Even (B->A)" : "Group 2";
  st.rotation = count % 3;
}

function renderPaperTrial(root, st, proof) {
  const teacher = st.track === "teacher_pdf";
  const second = !!st.firstReview;
  const firstA = ["Group 1", "Odd (A->B)"].includes(st.groupOrArm);
  const slot = firstA !== second ? "paper-a" : "paper-b";
  const base = `/api/blinded-paper/${proof.proofId}/${slot}`;
  const [question, ...options] = questions[proof.proofId];
  const rating = (name, label, low, high) =>
    choices(name, label, [1,2,3,4,5], undefined, `<small>${low}<span>${high}</span></small>`);
  root.innerHTML = `
    <form class="study-shell evaluation">
      <div class="section-heading"><h2>Proof ${st.trialIndex + 1} of 3 · Paper ${slot === "paper-a" ? "A" : "B"}</h2>
        <a class="btn" href="${base}.pdf" target="_blank" rel="noreferrer">Open PDF ↗</a></div>
      <p class="subtle-text">${teacher ? (second ? "Second version. " : "First version. ") : ""}You can refer to the paper while answering.</p>
      <iframe class="study-paper-embed" src="${base}.html" title="Blinded manuscript"></iframe>
      <div class="split-two">
        ${rating("enjoyment","How enjoyable was this paper to read?", "Not at all", "Very enjoyable")}
        ${rating("clarity","How easy was the explanation to follow?", "Very difficult", "Very easy")}
      </div>
      ${teacher ? rating("faithfulness","How faithfully does the explanation follow the mathematical argument?", "Not at all", "Very faithfully") : ""}
      <div class="field"><label for="feedback">What made the explanation particularly easy or difficult to understand?</label>
        <textarea required id="feedback" name="feedback" maxlength="3000" placeholder="Please omit names and personal details."></textarea></div>
      ${!second ? `<fieldset class="answers"><legend>${question}</legend>
        ${options.map((option,i) => `<label><input type="radio" required name="answer" value="${"ABCD"[i]}">${option}</label>`).join("")}
      </fieldset>` : `<div class="field"><label for="preference">Which version would you prefer to teach from?</label>
        <select required name="preference" id="preference"><option value="">Choose one</option><option value="paper-a">Paper A</option><option value="paper-b">Paper B</option><option value="tie">No preference</option></select></div>
        <div class="field"><label for="rationale">Why? (optional)</label><input type="text" name="rationale" id="rationale" maxlength="1000"></div>`}
      <button class="btn-primary" id="btnNextTrial">${teacher && !second ? "Read second version →" : st.trialIndex === 2 ? "Submit evaluation" : "Next proof →"}</button>
    </form>`;
  window.scrollTo(0,0);
  root.querySelector("form").onsubmit = event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    if (!data.feedback.trim()) return alert("Please enter a comment.");
    const review = {slot, enjoyment: +data.enjoyment, clarity: +data.clarity, feedback: data.feedback.trim()};
    if (teacher) review.faithfulness = +data.faithfulness;
    if (teacher && !second) {
      st.firstReview = review;
      st.firstAnswer = data.answer;
      return renderStudyView();
    }
    submitOrAdvanceTrial({
      proofId: proof.proofId, tier: proof.tier, elapsedSeconds: Math.round((Date.now() - st.trialStartedAt) / 1000),
      reviews: teacher ? [st.firstReview, review] : [review], answer: teacher ? st.firstAnswer : data.answer,
      preferredSlot: data.preference, rationale: data.rationale
    });
  };
}

function renderStudyView() {
  const root = document.getElementById("studyRoot");
  const proto = state.bootstrap.studyProtocol;
  const st = state.study;

  if (!st.started) {
    const groupOptions =
      st.track === "student_pdf"
        ? `<option value="Group 1" ${st.groupOrArm === "Group 1" ? "selected" : ""}>Group 1 (3 blinded PDFs: T1-A, T2-A, T3-A)</option>
           <option value="Group 2" ${st.groupOrArm === "Group 2" ? "selected" : ""}>Group 2 (3 blinded PDFs: T1-B, T2-B, T3-B)</option>`
        : st.track === "teacher_pdf"
        ? `<option value="Odd (A->B)" ${st.groupOrArm === "Odd (A->B)" ? "selected" : ""}>Odd Reviewer (Paper A → Paper B per tier)</option>
           <option value="Even (B->A)" ${st.groupOrArm === "Even (B->A)" ? "selected" : ""}>Even Reviewer (Paper B → Paper A per tier)</option>`
        : `<option value="A" ${st.groupOrArm === "A" ? "selected" : ""}>Arm A (Text → Model 1 → Model 2)</option>
           <option value="B" ${st.groupOrArm === "B" ? "selected" : ""}>Arm B (Model 2 → Text → Model 1)</option>
           <option value="C" ${st.groupOrArm === "C" ? "selected" : ""}>Arm C (Model 1 → Model 2 → Text)</option>`;

    window.scrollTo(0,0);
    root.innerHTML = `
      <div class="study-shell">
        <div class="section-heading" style="margin-bottom:0.45rem;">
          <h2>${isRole(currentStudy) ? (currentStudy === "teacher" ? "Teacher evaluation" : "Student evaluation") : "Human evaluation"}</h2>
          <span class="tag">${state.bootstrap.studyCounts.total} saved session(s)</span>
        </div>
        <p class="subtle-text" style="margin-top:0;">
          ${st.track === "interactive_svg" ? "Compare visual and written explanations." : (st.track === "teacher_pdf" ? "Read both versions of each proof. Answer the question after the first version and rate each paper separately." : "Read one paper per proof. Rate each explanation and answer one question.")} Submit at the end to save your responses. Avoid refreshing during the session.
        </p>

        <div class="field track-picker">
          <label>Study track</label>
          <div class="segmented" style="width:100%; display:grid; grid-template-columns:repeat(3,1fr);">
            <button type="button" class="seg-btn ${st.track === "student_pdf" ? "active accent-mark" : ""}" data-track="student_pdf">Students · 3 of 6 Blinded PDFs</button>
            <button type="button" class="seg-btn ${st.track === "teacher_pdf" ? "active accent-mark" : ""}" data-track="teacher_pdf">Teachers · 3 Blinded A/B Pairs</button>
            <button type="button" class="seg-btn ${st.track === "interactive_svg" ? "active accent-mark" : ""}" data-track="interactive_svg">Interactive SVG vs. Text</button>
          </div>
        </div>

        <div class="split-two">
          <div class="field track-picker">
            <label for="studyCode">Pseudonymous Participant ID (no real names)</label>
            <input type="text" id="studyCode" value="${esc(st.participantCode)}" />
          </div>
          <div class="field track-picker">
            <label for="studyGroup">Counterbalanced Assignment</label>
            <select id="studyGroup">${groupOptions}</select>
          </div>
          ${st.track !== "interactive_svg" ? `<div class="field track-picker">
            <label for="studyRotation">Proof order</label>
            <select id="studyRotation">
              <option value="0">1 → 2 → 3</option>
              <option value="1">2 → 3 → 1</option>
              <option value="2">3 → 1 → 2</option>
            </select>
          </div>` : ""}
        </div>

        <div class="split-two">
          <div class="field">
            <label for="studyMath">Academic background</label>
            <select id="studyMath">
              <option value="undergrad" ${st.background.mathLevel === "undergrad" ? "selected" : ""}>Undergraduate student</option>
              <option value="grad" ${st.background.mathLevel === "grad" ? "selected" : ""}>Master's / PhD student</option>
              <option value="faculty" ${st.background.mathLevel === "faculty" ? "selected" : ""}>Teacher / Lecturer</option>
            </select>
          </div>
          <div class="field">
            <label for="studyFamiliarity">How familiar are you with mathematical proofs?</label>
            <select id="studyFamiliarity"><option value="">Choose one</option><option>New to proofs</option><option>Some experience</option><option>Very familiar</option></select>
          </div>
        </div>

        <div class="field">
          <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400; cursor:pointer;">
            <input type="checkbox" id="studyConsent" />
            <span>I consent to Group 41 storing my responses locally under my participant code for this study. I will omit identifying details.</span>
          </label>
        </div>

        <button class="btn-primary" id="btnStartStudy" type="button">Begin Blinded Session</button>
      </div>
    `;

    if (st.track !== "interactive_svg") document.getElementById("studyRotation").value = String(st.rotation);
    root.querySelectorAll("[data-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectTrack(btn.dataset.track);
        renderStudyView();
      });
    });

    document.getElementById("btnStartStudy").addEventListener("click", () => {
      if (!document.getElementById("studyConsent").checked) {
        alert("Please tick the informed consent checkbox before beginning.");
        return;
      }
      const familiarity = document.getElementById("studyFamiliarity").value;
      if (!familiarity) return alert("Please select your familiarity with proofs.");
      st.participantCode = document.getElementById("studyCode").value.trim() || st.participantCode;
      st.groupOrArm = document.getElementById("studyGroup").value;
      st.rotation = Number(document.getElementById("studyRotation")?.value || 0);
      st.background = {
        familiarity,
        mathLevel: document.getElementById("studyMath").value,
      };
      st.started = true;
      st.finished = false;
      st.trialIndex = 0;
      st.firstReview = null;
      st.trials = [];
      st.trialStartedAt = Date.now();
      renderStudyView();
    });
    return;
  }

  if (st.finished) {
    window.scrollTo(0,0);
    root.innerHTML = `
      <div class="study-shell">
        <h2>Session Complete</h2>
        <p class="subtle-text">Participant <code>${esc(st.participantCode)}</code> completed all 3 proofs under <code>${esc(st.track)}</code> (${esc(st.groupOrArm)}).</p>
        ${st.saveResult ? `<div class="callout" style="margin:1rem 0;">Responses saved to <code>${esc(st.saveResult.file)}</code>.</div>` : ""}
        <div class="pill-row">
          <button class="btn-primary" id="btnDownloadJson" type="button">Download my responses</button>
          <button class="btn" id="btnResetStudy" type="button">Start another session</button>
        </div>
      </div>
    `;
    document.getElementById("btnDownloadJson").addEventListener("click", () => {
      const payload = {
        participantCode: st.participantCode,
        studyTrack: st.track,
        counterbalanceArm: st.groupOrArm,
        background: st.background,
        trials: st.trials,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `study_${st.participantCode}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    document.getElementById("btnResetStudy").addEventListener("click", () => {
      st.started = false;
      st.finished = false;
      st.saveResult = null;
      selectTrack(st.track);
      renderStudyView();
    });
    return;
  }

  const proof = state.bootstrap.proofs[(st.trialIndex + st.rotation) % 3];
  const spec = proto.proofs[proof.proofId];

  if (st.track !== "interactive_svg") return renderPaperTrial(root, st, proof);

  // Track 3: Interactive SVG vs. Reviewed Text
  const condition = getSvgStudyCondition(st.groupOrArm, st.trialIndex);
  const isText = condition === "reviewed_text";
  const run = isText ? null : getRun(proof.proofId, condition);
  const effRun = run ? run.repairedDraft || run.revisedDraft : null;

  root.innerHTML = `
    <div class="study-shell">
      <div class="section-heading">
        <h2>Task ${st.trialIndex + 1} of 3 · ${esc(SHORT_PROOF_TITLES[proof.proofId] || proof.title)}</h2>
        <span class="tag">Blinded Condition #${st.trialIndex + 1}</span>
      </div>
      <div class="lean-block" style="margin-bottom:0.9rem;">
        ${proof.leanCode
          .split("\n")
          .map((l, i) => `<div class="lean-line"><span class="lean-ln">${(proof.source.lineStart || 1) + i}</span><span class="lean-src">${highlightLeanLine(l)}</span></div>`)
          .join("")}
      </div>
      ${
        isText
          ? `<div class="callout"><strong>Prerequisites:</strong> ${esc(spec.reviewedTextBaseline.prerequisites)}<p style="margin:0.4rem 0 0;">${esc(spec.reviewedTextBaseline.text)}</p></div>`
          : effRun
          ? `<div class="subtle-text" style="margin-bottom:0.5rem;"><strong>${esc(effRun.proposal.world)}:</strong> ${esc(effRun.proposal.narrativeSummary)}</div><div class="canvas-frame" id="studySvgContainer"></div>`
          : `<div class="empty-state">Artifact unavailable.</div>`
      }
      <h3 style="margin:1rem 0 0.6rem; font-size:15px;">Comprehension Assessment (0–6)</h3>
      ${spec.rubricQuestions
        .map(
          (q, idx) => `
        <div class="field">
          <label for="ans_${idx}">${idx + 1}. [${esc(q.dimension)}] ${esc(q.prompt)}</label>
          <textarea id="ans_${idx}" placeholder="Concise mathematical answer…"></textarea>
        </div>`
        )
        .join("")}
      <div class="split-two">
        <div class="field">
          <label for="rateConf">Confidence (1–5)</label>
          <div class="range-row"><input type="range" id="rateConf" min="1" max="5" value="3" /><strong id="valConf">3</strong></div>
        </div>
        <div class="field">
          <label for="rateClar">Perceived clarity (1–5)</label>
          <div class="range-row"><input type="range" id="rateClar" min="1" max="5" value="3" /><strong id="valClar">3</strong></div>
        </div>
      </div>
      <button class="btn-primary" id="btnNextTrial" type="button">${st.trialIndex === 2 ? "Submit Anonymized Session" : "Save & Next Proof →"}</button>
    </div>
  `;

  if (!isText && effRun) {
    renderPlanToSvg(document.getElementById("studySvgContainer"), effRun.renderPlan, { uniqueSuffix: `study-${st.trialIndex}` });
  }
  wireSliders();
  document.getElementById("btnNextTrial").addEventListener("click", () =>
    submitOrAdvanceTrial({
      proofId: proof.proofId,
      tier: proof.tier,
      assignedCondition: condition,
      elapsedSeconds: Math.round((Date.now() - st.trialStartedAt) / 1000),
      answers: spec.rubricQuestions.map((q, idx) => ({
        dimension: q.dimension,
        response: document.getElementById(`ans_${idx}`).value.trim(),
      })),
      confidence_1_to_5: Number(document.getElementById("rateConf").value),
      clarity_preference_1_to_5: Number(document.getElementById("rateClar").value),
    })
  );
}

function wireSliders() {
  const rc = document.getElementById("rateConf");
  const rl = document.getElementById("rateClar");
  rc?.addEventListener("input", () => (document.getElementById("valConf").textContent = rc.value));
  rl?.addEventListener("input", () => (document.getElementById("valClar").textContent = rl.value));
}

async function postStudy(payload) {
  const res = await fetch("/api/study/submit", {
    method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error("Save failed");
  return res.json();
}

async function submitOrAdvanceTrial(trialRecord) {
  const st = state.study;
  st.trials.push(trialRecord);
  if (st.trialIndex < 2) {
    st.trialIndex += 1;
    st.firstReview = null;
    st.trialStartedAt = Date.now();
    renderStudyView();
    return;
  }
  const button = document.getElementById("btnNextTrial");
  button.disabled = true;
  try {
    st.saveResult = await postStudy({
      consentGiven: true, studyTrack: st.track, participantCode: st.participantCode,
      counterbalanceArm: st.groupOrArm, background: st.background, trials: st.trials
    });
  } catch {
    st.trials.pop();
    button.disabled = false;
    alert("Could not save this session. Try submitting again.");
    return;
  }
  st.finished = true;
  state.bootstrap.studyCounts.total += 1;
  if (st.track !== "interactive_svg") state.bootstrap.studyCounts[st.track] += 1;
  if (state.study === st) renderStudyView();
  else for (const tab of studyTabs.values()) if (tab.session === st) tab.form = null;
}

function renderActiveView() {
  if (state.activeView === "explorer") renderExplorer();
  else if (state.activeView === "compare") renderCompareView();
  else if (state.activeView === "qwen") renderQwenView();
  else if (state.activeView === "entry" && !document.getElementById("entryRoot").firstElementChild) renderEntry();
  else if (state.activeView === "study" && !document.getElementById("studyRoot").firstElementChild) renderStudyView();
}

async function main() {
  initExamples(initGenerator());
  const res = await fetch("/api/bootstrap");
  if (!res.ok) throw new Error("The local server could not load the project data.");
  state.bootstrap = await res.json();
  initNav();
  selectTrack("student_pdf");
  if (isRole(studyRole) || studyRole === "entry") switchView(studyRole);

  // Pre-index events by proofId -> Map(eventId -> event) for O(1) hover highlighting
  for (const p of state.bootstrap.proofs) {
    state.eventsByProof.set(p.proofId, new Map(p.events.map((e) => [e.id, e])));
  }

  document.getElementById("footerCorpusMeta").textContent =
    `Mathlib4 ${state.bootstrap.manifest.mathlibCommit.slice(0, 7)} · ${state.bootstrap.proofs.length} proofs · ${state.bootstrap.summary.totalRuns} runs · deterministic SVG v${state.bootstrap.toolCatalog.toolsetVersion}`;

  renderProofBar();
  renderActiveView();
}

main().catch((err) => {
  document.querySelector(".workspace").innerHTML = `<div class="container"><div class="alert-box"><strong>Failed to load studio:</strong> ${esc(err.message || err)}</div></div>`;
});
