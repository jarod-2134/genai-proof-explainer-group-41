import { renderPlanToSvg } from "/svg_renderer.js";

const state = {
  bootstrap: null,
  activeView: "explorer",
  selectedProofId: "tier1_compl_union",
  selectedModelKey: "gpt-6.2-astra|xhigh",
  selectedDraft: "revised", // "initial" | "revised"
  stageFormat: "paper", // "paper" | "interactive"
  stepIndex: -1, // -1 means full scene overview
  probeSelections: {}, // probeId -> optionIndex
  hoveredProofRef: null,
  pinnedProofRef: null,
  liveResult: null,
  validatorDemoResult: null,
  // Study session state
  study: {
    started: false,
    finished: false,
    participantCode: "",
    arm: "A",
    background: { leanExperience: "none", mathLevel: "undergrad" },
    trialIndex: 0,
    trialStartedAt: null,
    trials: [],
    saveResult: null,
  },
};

const MODEL_ORDER = [
  { key: "gpt-6.1-terra|medium", modelId: "gpt-6.1-terra", effort: "medium", label: "GPT-6.1 Terra (medium)", cls: "" },
  { key: "gpt-6.2-astra|xhigh", modelId: "gpt-6.2-astra", effort: "xhigh", label: "GPT-6.2 Astra (xhigh)", cls: "plum" },
];

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function provenanceBadge(prov) {
  const map = {
    source_derived: ["badge-source", "source-derived"],
    illustrative_instance: ["badge-instance", "illustrative instance"],
    alternative_argument: ["badge-alt", "alternative argument"],
    intuition_analogy: ["badge-intuition", "intuition analogy"],
  };
  const [cls, text] = map[prov] || ["badge-intuition", prov || "unknown"];
  return `<span class="badge ${cls}">${esc(text)}</span>`;
}

function formatChanges(val) {
  if (Array.isArray(val)) {
    return val.map((item) => `• ${esc(item)}`).join("<br/>");
  }
  return esc(val || "");
}

function getEffectiveDraft(run, selectedDraft) {
  if (!run) return { bundle: null, val: null, isRepaired: false };
  if (selectedDraft === "initial") {
    return { bundle: run.initialDraft, val: run.validation.initial, isRepaired: false };
  }
  if (selectedDraft === "repaired" && run.repairedDraft && run.validation.repaired) {
    return { bundle: run.repairedDraft, val: run.validation.repaired, isRepaired: true };
  }
  return { bundle: run.revisedDraft, val: run.validation.revised, isRepaired: false };
}

function getSelectedProof() {
  return state.bootstrap.proofs.find((p) => p.proofId === state.selectedProofId) || state.bootstrap.proofs[0];
}

function getRun(proofId, modelKey) {
  const [modelId, effort] = modelKey.split("|");
  return state.bootstrap.runs.find(
    (r) => r.proofId === proofId && r.modelId === modelId && r.reasoningEffort === effort && !r.parseError
  );
}

function getActiveRef() {
  return state.hoveredProofRef || state.pinnedProofRef;
}

function initNav() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeView = btn.dataset.view;
      document.querySelectorAll(".nav-btn").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-selected", String(on));
      });
      document.querySelectorAll(".view").forEach((v) => {
        v.classList.toggle("active", v.id === `view-${state.activeView}`);
      });
      renderActiveView();
    });
  });
}

function renderProofBar() {
  const bar = document.getElementById("proofBar");
  bar.innerHTML = state.bootstrap.proofs
    .map((p) => {
      const active = p.proofId === state.selectedProofId ? "active" : "";
      const runsForProof = state.bootstrap.runs.filter((r) => r.proofId === p.proofId && !r.parseError);
      return `
        <button class="proof-tab ${active}" data-proof-id="${esc(p.proofId)}">
          <div class="proof-tab-head">
            <span class="proof-tier">Tier ${p.tier} · ${p.tier === 1 ? "Trivial" : p.tier === 2 ? "College-Hard" : "Professor-Hard"}</span>
            <span class="proof-lines">${p.leanLineCount} lines · ${runsForProof.length}/2 runs</span>
          </div>
          <div class="proof-title">${esc(p.title)}</div>
        </button>
      `;
    })
    .join("");

  bar.querySelectorAll(".proof-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedProofId = btn.dataset.proofId;
      state.stepIndex = -1;
      state.probeSelections = {};
      state.hoveredProofRef = null;
      state.pinnedProofRef = null;
      state.liveResult = null;
      state.validatorDemoResult = null;
      renderProofBar();
      renderActiveView();
    });
  });
}

function renderFormalRail() {
  const rail = document.getElementById("formalRail");
  const proof = getSelectedProof();
  const run = getRun(proof.proofId, state.selectedModelKey);
  const { val } = getEffectiveDraft(run, state.selectedDraft);
  const activeRef = getActiveRef();

  // Map line numbers to events for bidirectional highlighting
  const lineStart = proof.source.lineStart || 1;
  const leanLines = proof.leanCode.split("\n");
  const eventsByLine = new Map();
  proof.events.forEach((ev) => {
    eventsByLine.set(ev.lineNumber, ev);
  });

  const codeHtml = leanLines
    .map((line, i) => {
      const absLine = lineStart + i;
      const ev = eventsByLine.get(absLine);
      const isHighlighted =
        ev &&
        activeRef &&
        (activeRef === ev.id ||
          (ev.referencedExprIds || []).includes(activeRef) ||
          ev.scopeId === activeRef);
      return `
        <div class="lean-line ${isHighlighted ? "highlighted" : ""}" data-ref="${ev ? esc(ev.id) : ""}">
          <span class="lean-ln">${absLine}</span>
          <span class="lean-src">${esc(line)}</span>
        </div>
      `;
    })
    .join("");

  const exprHtml = proof.expressions
    .map(
      (ex) => `
      <span class="ref-chip ${activeRef === ex.id ? "highlighted" : ""}" data-ref="${esc(ex.id)}" title="${esc(ex.leanType)}">
        ${esc(ex.id)} · ${esc(ex.display)}
      </span>`
    )
    .join("");

  const eventsHtml = proof.events
    .map(
      (ev) => `
      <div class="ref-chip ${activeRef === ev.id ? "highlighted" : ""}" data-ref="${esc(ev.id)}" style="display:block; margin-bottom:0.35rem; font-family:inherit;">
        <strong style="font-family:var(--font-mono)">${esc(ev.id)}</strong>
        (L${ev.lineNumber}, scope <code>${esc(ev.scopeId)}</code>)
        ${ev.opaqueCompression ? `<span class="badge badge-warn">opaque compression</span>` : ""}
        <div class="meta-note" style="margin-top:0.15rem;"><code>${esc(ev.tactic)}</code></div>
      </div>`
    )
    .join("");

  const scopesHtml = proof.scopes
    .map(
      (sc) => `
      <div style="margin-bottom:0.45rem; font-size:0.85rem;">
        <span class="ref-chip ${activeRef === sc.id ? "highlighted" : ""}" data-ref="${esc(sc.id)}">${esc(sc.id)}</span>
        <span class="meta-note"> ${esc(sc.label)}</span>
        <div class="pill-list">
          ${sc.hypotheses
            .map(
              (h) => `<span class="ref-chip ${activeRef === h.id ? "highlighted" : ""}" data-ref="${esc(h.id)}">${esc(h.name)} : ${esc(h.type)}</span>`
            )
            .join("")}
        </div>
      </div>`
    )
    .join("");

  let validationHtml = `<p class="meta-note">Waiting for model run artifact…</p>`;
  if (val) {
    const statusBadge = val.acceptedForRender
      ? `<span class="badge badge-ok">Accepted (pending expert review)</span>`
      : `<span class="badge badge-err">Rejected (${val.metrics.errorCount} errors)</span>`;
    validationHtml = `
      <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap; margin-bottom:0.5rem;">
        ${statusBadge}
        <span class="meta-note">Expr coverage: <strong>${Math.round(val.metrics.expressionCoverage * 100)}%</strong> · Event coverage: <strong>${Math.round(val.metrics.eventCoverage * 100)}%</strong> · Warnings: <strong>${val.metrics.warningCount}</strong></span>
      </div>
      ${
        val.errors.length
          ? `<ul class="bullet-list">${val.errors.map((e) => `<li style="color:var(--danger)"><strong>${esc(e.code)}:</strong> ${esc(e.message)}</li>`).join("")}</ul>`
          : ""
      }
      ${
        val.warnings.length
          ? `<ul class="bullet-list">${val.warnings.map((w) => `<li style="color:var(--ochre)"><strong>${esc(w.code)}:</strong> ${esc(w.message)}</li>`).join("")}</ul>`
          : `<div class="meta-note">All structural, proof-hash, scope-discipline, and toolset v1 checks passed.</div>`
      }
      <div style="margin-top:0.65rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
        <button class="btn-small" id="btnTestReject">Test live validator rejection (scope + bad ID)</button>
      </div>
      ${
        state.validatorDemoResult
          ? `<div style="margin-top:0.6rem; padding:0.55rem 0.7rem; background:var(--crimson-soft); border:1px solid var(--crimson); border-radius:2px; font-size:0.83rem;">
              <strong>Live gate rejection confirmed (${state.validatorDemoResult.metrics.errorCount} errors):</strong>
              <ul class="bullet-list">${state.validatorDemoResult.errors.map((e) => `<li><code>${esc(e.code)}</code>: ${esc(e.message)}</li>`).join("")}</ul>
            </div>`
          : ""
      }
    `;
  }

  rail.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2>Lean 4 Formal Source</h2>
        <a href="${esc(proof.source.url)}" target="_blank" rel="noreferrer" class="meta-note">Mathlib4 @ ${esc(proof.source.commitSha.slice(0, 7))}</a>
      </div>
      <div class="meta-note" style="margin-bottom:0.5rem;">
        <code>${esc(proof.source.filePath)}</code> (L${proof.source.lineStart}–${proof.source.lineEnd}) · Axioms: <code>${esc(proof.verification.axioms.join(", "))}</code>
      </div>
      <div class="lean-code">${codeHtml}</div>
      <div class="meta-note" style="margin-top:0.55rem;">
        <strong>Learner brief:</strong> ${esc(proof.learnerBrief.goal)}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>ProofRecord Grounding</h3>
        <span class="meta-note">Hover or click IDs to cross-highlight SVG</span>
      </div>
      <div class="meta-note"><strong>Expressions</strong></div>
      <div class="pill-list" style="margin-bottom:0.75rem;">${exprHtml}</div>
      <div class="meta-note"><strong>Proof Events</strong></div>
      <div style="margin-top:0.35rem; margin-bottom:0.75rem;">${eventsHtml}</div>
      <div class="meta-note"><strong>Scopes & Hypotheses</strong></div>
      <div style="margin-top:0.35rem;">${scopesHtml}</div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>Deterministic Validation Gate</h3>
        <span class="meta-note">Hash: <code>${esc(proof.proofHash.slice(0, 18))}…</code></span>
      </div>
      ${validationHtml}
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>Live / Replay Planner</h3>
        <span class="meta-note">Bounded 1-repair loop</span>
      </div>
      <div class="field-group">
        <label for="customBriefInput">Custom learner brief</label>
        <textarea id="customBriefInput" rows="2">${esc(proof.learnerBrief.goal)}</textarea>
      </div>
      <button class="btn-primary" id="btnRunPlanner">Run planner (auto API / disclosed replay)</button>
      ${
        state.liveResult
          ? `<div style="margin-top:0.65rem; padding:0.6rem 0.75rem; background:var(--surface-tint); border:1px solid var(--border); border-radius:4px; font-size:0.84rem;">
              <strong>Mode:</strong> <code>${esc(state.liveResult.modeUsed)}</code> ·
              <strong>Validated:</strong> ${state.liveResult.validation && state.liveResult.validation.acceptedForRender ? "PASS" : "FAIL"}
              <div class="meta-note" style="margin-top:0.25rem;">${esc(state.liveResult.notice || "Live API run completed.")}</div>
            </div>`
          : ""
      }
    </div>
  `;

  // Wire bidirectional hover & click on Lean lines and chips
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

  const btnReject = document.getElementById("btnTestReject");
  if (btnReject) {
    btnReject.addEventListener("click", async () => {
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
    });
  }

  const btnPlanner = document.getElementById("btnRunPlanner");
  if (btnPlanner) {
    btnPlanner.addEventListener("click", async () => {
      const [modelId, effort] = state.selectedModelKey.split("|");
      const brief = document.getElementById("customBriefInput").value;
      btnPlanner.disabled = true;
      btnPlanner.textContent = "Running…";
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proofId: proof.proofId, learnerBrief: brief, modelId, reasoningEffort: effort, mode: "auto" }),
      });
      state.liveResult = await res.json();
      renderFormalRail();
    });
  }
}

function renderVisualStage() {
  const stage = document.getElementById("visualStage");
  const proof = getSelectedProof();
  const run = getRun(proof.proofId, state.selectedModelKey);

  const modelButtons = MODEL_ORDER.map((m) => {
    const active = state.selectedModelKey === m.key ? `active ${m.cls}` : "";
    return `<button class="seg-btn ${active}" data-model-key="${esc(m.key)}">${esc(m.label)}</button>`;
  }).join("");

  const slug = state.selectedModelKey.replace("|", "-");
  const pdfUrl = `/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.pdf`;
  const htmlPaperUrl = `/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(slug)}.html`;
  const paperMeta = (state.bootstrap.papers || []).find(
    (pm) => pm.proofId === proof.proofId && `${pm.modelId}-${pm.reasoningEffort}` === slug
  );
  const pageBadge = paperMeta ? `${paperMeta.pageCount} pp` : "≤2 pp";

  const formatButtons = `
    <div style="display:flex; gap:0.45rem; align-items:center; flex-wrap:wrap;">
      <div class="segmented">
        <button class="seg-btn ${state.stageFormat === "paper" ? "active" : ""}" data-stage-fmt="paper">Formal Paper (${esc(pageBadge)})</button>
        <button class="seg-btn ${state.stageFormat === "interactive" ? "active" : ""}" data-stage-fmt="interactive">Interactive Visuals</button>
      </div>
      <a class="btn-small" href="${pdfUrl}" target="_blank" rel="noreferrer" style="text-decoration:none; font-weight:700; color:var(--teal);">Download PDF (${esc(pageBadge)})</a>
    </div>
  `;

  const hasRepair = Boolean(run && run.repairedDraft && run.validation.repaired);
  if (state.selectedDraft === "repaired" && !hasRepair) {
    state.selectedDraft = "revised";
  }
  const draftButtons = `
    <button class="seg-btn ${state.selectedDraft === "initial" ? "active" : ""}" data-draft="initial">Initial (v1)</button>
    <button class="seg-btn ${state.selectedDraft === "revised" ? "active" : ""}" data-draft="revised">Revised (v2)</button>
    ${hasRepair ? `<button class="seg-btn ${state.selectedDraft === "repaired" ? "active" : ""}" data-draft="repaired">1-Step Repaired</button>` : ""}
  `;

  if (!run) {
    stage.innerHTML = `
      <div class="panel">
        <div class="stage-toolbar">
          <div class="segmented">${modelButtons}</div>
          <div class="segmented">${draftButtons}</div>
        </div>
        <div class="empty-state">No run artifact loaded yet for <strong>${esc(proof.proofId)}</strong> under <code>${esc(state.selectedModelKey)}</code>.</div>
      </div>
    `;
    wireStageSwitches(stage);
    return;
  }

  const { bundle, val, isRepaired } = getEffectiveDraft(run, state.selectedDraft);
  const prop = bundle.proposal;
  const plan = bundle.renderPlan;
  const toolReqs = bundle.toolRequests || [];
  const steps = plan.steps || [];
  const probes = plan.probes || [];
  const activeRef = getActiveRef();

  const stepPillsHtml = `
    <button class="btn-small ${state.stepIndex === -1 ? "active" : ""}" data-step="-1">Full scene</button>
    ${steps
      .map(
        (st, idx) =>
          `<button class="btn-small ${state.stepIndex === idx ? "active" : ""}" data-step="${idx}">${idx + 1}. ${esc(st.title)}</button>`
      )
      .join("")}
  `;

  const currentStep = state.stepIndex >= 0 && state.stepIndex < steps.length ? steps[state.stepIndex] : null;
  const stepCaptionHtml = currentStep
    ? `<strong>Step ${state.stepIndex + 1}: ${esc(currentStep.title)}</strong> <span class="ref-chip" style="margin-left:0.35rem;">${esc(currentStep.eventRef)}</span>
       <div style="margin-top:0.25rem;">${esc(currentStep.caption)}</div>
       ${currentStep.emphasisNote ? `<div class="meta-note" style="margin-top:0.2rem;"><em>${esc(currentStep.emphasisNote)}</em></div>` : ""}`
    : `<strong>Full visual plate (${plan.operations.length} v1 operations).</strong> Click any step above to step through the Lean 4 proof events, or hover any shape to inspect its formal Lean correspondence.`;

  const probesHtml = probes.length
    ? `<div class="probe-box">
        <div class="meta-note" style="margin-bottom:0.45rem; font-weight:700; color:var(--plum);">Interactive assumption & case probes</div>
        ${probes
          .map((pr) => {
            const selIdx = state.probeSelections[pr.probeId] ?? 0;
            const selOpt = pr.options[selIdx] || pr.options[0];
            return `
              <div class="probe-row">
                <div class="probe-label">${esc(pr.label)}</div>
                <div class="step-pills">
                  ${pr.options
                    .map(
                      (opt, oi) =>
                        `<button class="btn-small ${oi === selIdx ? "active" : ""}" data-probe-id="${esc(pr.probeId)}" data-opt-idx="${oi}">${esc(opt.label)}</button>`
                    )
                    .join("")}
                </div>
                <div class="probe-explanation">
                  ${esc(selOpt.explanation || selOpt.feedback || selOpt.description || selOpt.caption || "")} <span class="ref-chip">${esc(selOpt.proofRef)}</span>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>`
    : "";

  const selfAssessHtml = prop.selfAssessment
    ? `<div style="margin-top:0.65rem; padding:0.65rem 0.85rem; background:var(--surface-tint); border:1px solid var(--border); border-left:3px solid var(--crimson); border-radius:2px; font-size:0.87rem;">
        <strong>Propose → Assess → Revise (${isRepaired ? "v2 + bounded 1-step schema repair" : state.selectedDraft === "revised" ? "v2 critique & changes" : "v1 initial assessment"}):</strong>
        ${isRepaired && run.schemaRepairReason ? `<div style="margin-top:0.2rem; color:var(--ochre);"><strong>Bounded repair applied:</strong> ${esc(run.schemaRepairReason)}</div>` : ""}
        <div style="margin-top:0.2rem;"><strong>Critique:</strong> ${esc(prop.selfAssessment.critique)}</div>
        <div style="margin-top:0.2rem;"><strong>Changes:</strong><div style="margin-top:0.15rem;">${formatChanges(prop.selfAssessment.revisionChanges)}</div></div>
        <div style="margin-top:0.2rem;"><strong>Target misconception:</strong> ${esc(prop.selfAssessment.targetMisconception)}</div>
      </div>`
    : "";

  const corrRows = (prop.correspondence || [])
    .map(
      (c) => `
      <tr class="${activeRef === c.formalRefId ? "highlighted" : ""}" data-ref="${esc(c.formalRefId)}">
        <td><strong>${esc(c.visualElement)}</strong><div class="meta-note">${esc(c.kind)}</div></td>
        <td><code>${esc(c.formalRefId)}</code><div class="meta-note">scope: <code>${esc(c.scopeId)}</code></div></td>
        <td>${provenanceBadge(c.provenance)}</td>
        <td>${esc(c.explanation)}</td>
      </tr>`
    )
    .join("");

  const claimsRows = (prop.claims || [])
    .map(
      (cl) => `
      <tr data-ref="${esc((cl.formalRefIds && cl.formalRefIds[0]) || "")}">
        <td>${esc(cl.statement)}</td>
        <td>${(cl.formalRefIds || []).map((id) => `<code>${esc(id)}</code>`).join(", ")}</td>
        <td>${provenanceBadge(cl.provenance)}</td>
        <td>${cl.preservesQuantifiers ? `<span class="badge badge-ok">Yes</span>` : `<span class="badge badge-warn">Weakened</span>`}</td>
      </tr>`
    )
    .join("");

  const toolReqHtml = toolReqs.length
    ? toolReqs
        .map(
          (tr) => `
        <div style="padding:0.6rem 0.75rem; border:1px solid var(--border); border-left:3px solid var(--crimson); background:var(--surface-ochre); border-radius:2px; margin-bottom:0.5rem; font-size:0.87rem;">
          <strong>${esc(tr.capabilityName)}</strong> <code style="margin-left:0.3rem;">${esc(tr.requestId)}</code>
          <div style="margin-top:0.2rem;"><strong>Intended:</strong> ${esc(tr.intendedOperation)}</div>
          <div style="margin-top:0.15rem;"><strong>Why needed:</strong> ${esc(tr.whyNeeded)}</div>
          <div class="meta-note" style="margin-top:0.15rem;"><strong>Math checks needed:</strong> ${esc(tr.requiredMathChecks)} · <strong>v1 fallback:</strong> ${esc(tr.fallbackUsed)}</div>
        </div>`
        )
        .join("")
    : `<p class="meta-note">No missing capabilities requested in this draft.</p>`;

  if (state.stageFormat === "paper") {
    stage.innerHTML = `
      <div class="panel">
        <div class="stage-toolbar">
          <div class="segmented">${modelButtons}</div>
          ${formatButtons}
        </div>
        <div class="meta-note" style="margin-bottom:0.65rem;">
          Formal academic mathematical proof generated directly from Lean 4 (<code>${esc(proof.source.declarationName)}</code>) and typeset in LaTeX Computer Modern style (strictly ≤ 2 pages A4).
          <a href="${pdfUrl}" target="_blank" rel="noreferrer" style="margin-left:0.5rem; color:var(--teal); font-weight:700;">Open standalone PDF ↗</a>
        </div>
        <iframe src="${htmlPaperUrl}" title="Formal 2-page mathematical proof paper" style="width:100%; height:980px; border:1px solid var(--border-strong); border-radius:4px; background:#ffffff;"></iframe>
      </div>
    `;
    wireStageSwitches(stage);
    return;
  }

  stage.innerHTML = `
    <div class="panel">
      <div class="stage-toolbar">
        <div class="segmented">${modelButtons}</div>
        <div class="segmented">${draftButtons}</div>
      </div>
      <div class="stage-toolbar" style="margin-top:-0.25rem;">
        <span class="meta-note">Switch between the live SVG studio and the compiled ≤ 2-page academic paper (PDF):</span>
        ${formatButtons}
      </div>

      <div class="world-banner">
        <div style="display:flex; justify-content:space-between; align-items:baseline; gap:0.5rem; flex-wrap:wrap;">
          <h2 class="world-title">${esc(prop.world)}</h2>
          <span class="meta-note">Medium: <strong>${esc(prop.medium)}</strong> · Run: <code>${esc(run.runId)}</code></span>
        </div>
        <div style="font-size:0.93rem; margin-bottom:0.35rem;">${esc(prop.narrativeSummary)}</div>
        <div class="meta-note"><strong>Core insight:</strong> ${esc(prop.coreInsight)}</div>
        ${selfAssessHtml}
      </div>

      ${
        val.acceptedForRender
          ? `<div class="canvas-frame" id="mainSvgContainer"></div>`
          : `<div class="empty-state" style="border-color:var(--danger); color:var(--danger);">
              <strong>Rendering blocked by deterministic validator (${val.metrics.errorCount} structural/scope error(s)).</strong>
              <p class="meta-note">Unverified or malformed plans cannot render silently. Inspect the Validation Gate panel on the left.</p>
            </div>`
      }

      <div class="step-controls">
        <div class="step-pills">${stepPillsHtml}</div>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn-small" id="btnPrevStep">← Prev</button>
          <button class="btn-small" id="btnNextStep">Next →</button>
        </div>
      </div>
      <div class="step-caption">${stepCaptionHtml}</div>
      ${probesHtml}
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>Inspectable Mathematical Correspondence</h3>
        <span class="meta-note">Hover any row to illuminate the matching SVG shape & Lean line</span>
      </div>
      <table class="data-table">
        <thead>
          <tr><th>Visual element</th><th>Lean reference</th><th>Provenance</th><th>Mathematical correspondence</th></tr>
        </thead>
        <tbody>${corrRows}</tbody>
      </table>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>Grounded Claims & Quantifier Fidelity</h3>
        <span class="meta-note">${val.metrics.claimCount} claims · ${Math.round(val.metrics.quantifierPreservationRate * 100)}% preserve quantifiers</span>
      </div>
      <table class="data-table">
        <thead>
          <tr><th>Claim</th><th>Refs</th><th>Provenance</th><th>Quantifiers</th></tr>
        </thead>
        <tbody>${claimsRows}</tbody>
      </table>
    </div>

    <div class="split-two">
      <div class="panel">
        <div class="panel-header"><h3>Where the Analogy Stops (Limits)</h3></div>
        <ul class="bullet-list">${(prop.limits || []).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </div>
      <div class="panel">
        <div class="panel-header"><h3>Alternative Explanatory Worlds</h3></div>
        <ul class="bullet-list">
          ${(prop.alternatives || [])
            .map((a) => `<li><strong>${esc(a.world)}:</strong> ${esc(a.whenBetter)} <span class="meta-note">(Trade-off: ${esc(a.tradeoff)})</span></li>`)
            .join("")}
        </ul>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h3>Preserved Capability Gaps (ToolRequests)</h3>
        <span class="meta-note">Unsupported ideas are retained rather than forced into bad templates</span>
      </div>
      ${toolReqHtml}
    </div>
  `;

  wireStageSwitches(stage);

  // Render SVG canvas if accepted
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

  // Wire step buttons
  stage.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.stepIndex = Number(btn.dataset.step);
      renderVisualStage();
      renderFormalRail();
    });
  });

  const prevBtn = document.getElementById("btnPrevStep");
  const nextBtn = document.getElementById("btnNextStep");
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      state.stepIndex = state.stepIndex <= -1 ? steps.length - 1 : state.stepIndex - 1;
      renderVisualStage();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      state.stepIndex = state.stepIndex >= steps.length - 1 ? -1 : state.stepIndex + 1;
      renderVisualStage();
    });
  }

  // Wire probes
  stage.querySelectorAll("[data-probe-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.probeSelections[btn.dataset.probeId] = Number(btn.dataset.optIdx);
      renderVisualStage();
    });
  });

  // Wire table row cross-highlighting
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

function wireStageSwitches(stage) {
  stage.querySelectorAll("[data-model-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedModelKey = btn.dataset.modelKey;
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    });
  });
  stage.querySelectorAll("[data-draft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedDraft = btn.dataset.draft;
      state.stepIndex = -1;
      state.probeSelections = {};
      renderExplorer();
    });
  });
  stage.querySelectorAll("[data-stage-fmt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.stageFormat = btn.dataset.stageFmt;
      renderVisualStage();
    });
  });
}

function refreshHighlightsOnly() {
  const activeRef = getActiveRef();
  const proof = getSelectedProof();
  const eventsByLine = new Map();
  proof.events.forEach((ev) => eventsByLine.set(ev.lineNumber, ev));

  document.querySelectorAll(".lean-line").forEach((node) => {
    const ref = node.dataset.ref;
    const ev = proof.events.find((e) => e.id === ref);
    const hit =
      ev &&
      activeRef &&
      (activeRef === ev.id || (ev.referencedExprIds || []).includes(activeRef) || ev.scopeId === activeRef);
    node.classList.toggle("highlighted", Boolean(hit));
  });

  document.querySelectorAll(".ref-chip[data-ref], tr[data-ref]").forEach((node) => {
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

function renderCompareView() {
  const root = document.getElementById("compareRoot");
  const proof = getSelectedProof();
  const terra = getRun(proof.proofId, "gpt-6.1-terra|medium");
  const astra = getRun(proof.proofId, "gpt-6.2-astra|xhigh");
  const summary = state.bootstrap.summary;

  const renderCard = (run, title, badgeCls, svgId) => {
    if (!run) {
      return `<div class="panel"><h3>${esc(title)}</h3><div class="empty-state">Run artifact pending.</div></div>`;
    }
    const useRepaired = Boolean(!run.validation.revised.acceptedForRender && run.repairedDraft && run.validation.repaired && run.validation.repaired.acceptedForRender);
    const rev = useRepaired ? run.repairedDraft : run.revisedDraft;
    const iv = run.validation.initial;
    const rv = run.validation.revised;
    const effVal = useRepaired ? run.validation.repaired : rv;
    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${esc(title)}</h2>
          <span class="badge ${rv.acceptedForRender ? "badge-ok" : useRepaired ? "badge-warn" : "badge-err"}">
            v1: ${iv.metrics.errorCount} err → v2: ${rv.metrics.errorCount} err${useRepaired ? " → 1-repair: 0 err" : ""}
          </span>
        </div>
        <div class="world-banner" style="margin-bottom:0.65rem;">
          <div class="world-title" style="font-size:1.03rem;">${esc(rev.proposal.world)}</div>
          <div class="meta-note">${esc(rev.proposal.coreInsight)}</div>
        </div>
        <div class="canvas-frame" id="${svgId}"></div>
        <div style="margin-top:0.75rem; font-size:0.86rem;">
          <div><strong>Coverage:</strong> Expr ${Math.round(effVal.metrics.expressionCoverage * 100)}% · Events ${Math.round(effVal.metrics.eventCoverage * 100)}% · Correspondence ${effVal.metrics.correspondenceCount} · Claims ${effVal.metrics.claimCount}</div>
          <div style="margin-top:0.25rem;"><strong>Interactive richness:</strong> ${effVal.metrics.operationCount} SVG ops · ${effVal.metrics.stepCount} steps · ${effVal.metrics.probeCount} probes · ${effVal.metrics.toolRequestCount} ToolRequest(s)</div>
          <div style="margin-top:0.25rem;"><strong>v1 → v2 revision change:</strong><div style="margin-top:0.15rem;">${formatChanges(rev.proposal.selfAssessment && rev.proposal.selfAssessment.revisionChanges)}</div></div>
          <div style="margin-top:0.65rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
            <a class="btn-small" href="/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(`${run.modelId}-${run.reasoningEffort}`)}.pdf" target="_blank" rel="noreferrer" style="text-decoration:none; font-weight:700; color:var(--teal);">Open ≤ 2-Page Paper (PDF)</a>
            <a class="btn-small" href="/api/paper/${encodeURIComponent(proof.proofId)}/${encodeURIComponent(`${run.modelId}-${run.reasoningEffort}`)}.html" target="_blank" rel="noreferrer" style="text-decoration:none;">Read HTML Paper</a>
          </div>
        </div>
      </div>
    `;
  };

  const rowsHtml = (summary.rows || [])
    .filter((r) => !r.parseError)
    .map(
      (r) => `
      <tr>
        <td>Tier ${r.tier}</td>
        <td><strong>${esc(r.modelLabel)}</strong></td>
        <td>${esc(r.revisedWorld)}</td>
        <td>${r.initialErrors} → <strong>${r.revisedErrors}</strong> (${r.revisedWarnings} warn)</td>
        <td>
          <div class="metric-bar-wrap">
            <div class="metric-bar-bg"><div class="metric-bar-fill ${r.modelId.includes("astra") ? "plum" : ""}" style="width:${Math.round(r.revisedExprCoverage * 100)}%"></div></div>
            <span>${Math.round(r.revisedExprCoverage * 100)}%</span>
          </div>
        </td>
        <td>${Math.round(r.revisedEventCoverage * 100)}%</td>
        <td>${r.revisedCorrespondenceCount} / ${r.revisedClaimCount}</td>
        <td>${r.revisedOperationCount} ops · ${r.revisedProbeCount} probes</td>
        <td>${r.revisedToolRequestCount}</td>
      </tr>`
    )
    .join("");

  root.innerHTML = `
    <div class="compare-grid">
      ${renderCard(terra, "GPT-6.1 Terra · medium reasoning", "", "compareSvgTerra")}
      ${renderCard(astra, "GPT-6.2 Astra · xhigh reasoning", "plum", "compareSvgAstra")}
    </div>
    <div class="panel">
      <div class="panel-header">
        <h2>Cross-Tier Quantitative Study Matrix (${summary.totalRuns} Real Runs)</h2>
        <span class="meta-note">Computed deterministically from immutable runs/ artifacts</span>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Tier</th><th>Model</th><th>Chosen Explanatory World (v2)</th><th>Errors (v1→v2)</th>
            <th>Expr Cov.</th><th>Event Cov.</th><th>Map / Claims</th><th>Visual Plan</th><th>ToolReqs</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  if (terra) {
    const tUseRep = !terra.validation.revised.acceptedForRender && terra.repairedDraft && terra.validation.repaired && terra.validation.repaired.acceptedForRender;
    const tPlan = tUseRep ? terra.repairedDraft.renderPlan : terra.revisedDraft.renderPlan;
    if (terra.validation.revised.acceptedForRender || tUseRep) {
      renderPlanToSvg(document.getElementById("compareSvgTerra"), tPlan, { uniqueSuffix: "cmp-terra" });
    }
  }
  if (astra && astra.validation.revised.acceptedForRender) {
    renderPlanToSvg(document.getElementById("compareSvgAstra"), astra.revisedDraft.renderPlan, { uniqueSuffix: "cmp-astra" });
  }
}

function renderQwenView() {
  const root = document.getElementById("qwenRoot");
  const q = state.bootstrap.qwenBaseline;
  root.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2>Disqualified Baseline Case: ${esc(q.modelName)} (${esc(q.parameterCount)})</h2>
        <span class="badge badge-warn">Exploratory Failure — Excluded from Fair Study</span>
      </div>
      <div class="qwen-callout">
        <strong>Why Qwen3.5-0.8B was tested first:</strong> ${esc(q.courseContext)}
        <div style="margin-top:0.45rem;"><strong>What happened:</strong> ${esc(q.failureSummary)}</div>
        <div style="margin-top:0.45rem;"><strong>Why keeping it would be unfair to our research question:</strong> ${esc(q.whyDisqualifiedForStudy)}</div>
      </div>

      <h3 style="margin-bottom:0.5rem;">Observed Breakdown Across the 3-Tier Lean 4 Ladder</h3>
      <table class="data-table" style="margin-bottom:1rem;">
        <thead>
          <tr><th>Tier</th><th>Proof</th><th>Status</th><th>Qualitative Observation</th></tr>
        </thead>
        <tbody>
          ${q.tierObservations
            .map(
              (o) => `
            <tr>
              <td><strong>Tier ${o.tier}</strong></td>
              <td><code>${esc(o.proofId)}</code></td>
              <td><span class="badge ${o.tier === 1 ? "badge-warn" : "badge-err"}">${esc(o.outcome.replace(/_/g, " "))}</span></td>
              <td>${esc(o.observation)}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>

      <div class="split-two">
        <div style="padding:0.8rem 1rem; background:var(--surface-tint); border:1px solid var(--border); border-radius:4px;">
          <h3 style="margin-top:0;">Replacement Controlled Design</h3>
          <p style="font-size:0.9rem;">${esc(q.replacementDesign.rationale)}</p>
          <ul class="bullet-list">
            ${q.replacementDesign.models
              .map((m) => `<li><strong>${esc(m.modelId)} (${esc(m.reasoningEffort)}):</strong> ${esc(m.role)}</li>`)
              .join("")}
          </ul>
        </div>
        <div style="padding:0.8rem 1rem; background:var(--surface-tint); border:1px solid var(--border); border-left:3px solid var(--crimson); border-radius:2px;">
          <h3 style="margin-top:0;">Scientific Honesty & Disclosure</h3>
          <p style="font-size:0.9rem;">${esc(q.disclosureNote)}</p>
          <p class="meta-note">In the final report and presentation, Qwen3.5-0.8B serves as a transparent methodological boundary result showing the minimum reasoning floor needed for formal-to-visual proof grounding.</p>
        </div>
      </div>
    </div>
  `;
}

function getStudyCondition(arm, trialIdx) {
  // Counterbalanced assignment across the 3 tiers:
  // Arm A: [text, ai_astra, ai_terra]
  // Arm B: [ai_terra, text, ai_astra]
  // Arm C: [ai_astra, ai_terra, text]
  const table = {
    A: ["reviewed_text", "gpt-6.2-astra|xhigh", "gpt-6.1-terra|medium"],
    B: ["gpt-6.1-terra|medium", "reviewed_text", "gpt-6.2-astra|xhigh"],
    C: ["gpt-6.2-astra|xhigh", "gpt-6.1-terra|medium", "reviewed_text"],
  };
  return (table[arm] || table.A)[trialIdx % 3];
}

function renderStudyView() {
  const root = document.getElementById("studyRoot");
  const proto = state.bootstrap.studyProtocol;
  const st = state.study;

  if (!st.started) {
    root.innerHTML = `
      <div class="panel study-card">
        <div class="panel-header">
          <h2>${esc(proto.studyProtocol.title)}</h2>
          <span class="badge badge-source">${state.bootstrap.studyResponseCount} saved session(s)</span>
        </div>
        <p style="font-size:0.93rem;">${esc(proto.studyProtocol.design)}</p>
        <p class="meta-note"><strong>Fatigue mitigation:</strong> ${esc(proto.studyProtocol.fatigueMitigation)}</p>
        <p class="meta-note"><strong>Consent & Privacy:</strong> ${esc(proto.studyProtocol.consentAndEthics)}</p>

        <hr style="border:none; border-top:1px solid var(--border); margin:1rem 0;" />

        <div class="split-two">
          <div class="field-group">
            <label for="studyCode">Pseudonymous Participant ID (no real names)</label>
            <input type="text" id="studyCode" placeholder="e.g. P01" value="${esc(st.participantCode || "P01")}" />
          </div>
          <div class="field-group">
            <label for="studyArm">Counterbalance Arm (blinded condition order)</label>
            <select id="studyArm">
              <option value="A" ${st.arm === "A" ? "selected" : ""}>Arm A (Text → Astra → Terra)</option>
              <option value="B" ${st.arm === "B" ? "selected" : ""}>Arm B (Terra → Text → Astra)</option>
              <option value="C" ${st.arm === "C" ? "selected" : ""}>Arm C (Astra → Terra → Text)</option>
            </select>
          </div>
        </div>

        <div class="split-two">
          <div class="field-group">
            <label for="studyMath">Mathematics Background</label>
            <select id="studyMath">
              <option value="undergrad">Undergraduate student</option>
              <option value="grad">Master's / PhD student</option>
              <option value="faculty">Professor / Researcher</option>
            </select>
          </div>
          <div class="field-group">
            <label for="studyLean">Prior Lean 4 / Proof Assistant Experience</label>
            <select id="studyLean">
              <option value="none">None</option>
              <option value="basic">Basic familiarity</option>
              <option value="experienced">Regular user</option>
            </select>
          </div>
        </div>

        <div class="field-group">
          <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400;">
            <input type="checkbox" id="studyConsent" />
            <span>I consent to participate in this anonymized Proof Explanation Studio pilot study.</span>
          </label>
        </div>

        <button class="btn-primary" id="btnStartStudy">Begin 3-Proof Blinded Session</button>
      </div>
    `;

    document.getElementById("btnStartStudy").addEventListener("click", () => {
      const consent = document.getElementById("studyConsent").checked;
      if (!consent) {
        alert("Please tick the informed consent checkbox before beginning.");
        return;
      }
      st.participantCode = document.getElementById("studyCode").value.trim() || "P01";
      st.arm = document.getElementById("studyArm").value;
      st.background = {
        mathLevel: document.getElementById("studyMath").value,
        leanExperience: document.getElementById("studyLean").value,
      };
      st.started = true;
      st.finished = false;
      st.trialIndex = 0;
      st.trials = [];
      st.trialStartedAt = Date.now();
      renderStudyView();
    });
    return;
  }

  if (st.finished) {
    root.innerHTML = `
      <div class="panel study-card">
        <h2>Session Complete — Thank You!</h2>
        <p>Participant <code>${esc(st.participantCode)}</code> completed all 3 compact proofs (Arm ${esc(st.arm)}).</p>
        ${
          st.saveResult
            ? `<div style="padding:0.75rem 0.9rem; background:var(--surface-tint); border:1px solid var(--border); border-left:3px solid var(--crimson); border-radius:2px; margin-bottom:1rem;">
                Saved anonymized response log to <code>${esc(st.saveResult.file)}</code>.
              </div>`
            : ""
        }
        <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
          <button class="btn-primary" id="btnDownloadJson">Download anonymized JSON</button>
          <button class="btn-small" id="btnResetStudy">Start another participant session</button>
        </div>
      </div>
    `;
    document.getElementById("btnDownloadJson").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify({ participantCode: st.participantCode, arm: st.arm, background: st.background, trials: st.trials }, null, 2)], { type: "application/json" });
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
      renderStudyView();
    });
    return;
  }

  // Active trial view (blinded!)
  const proof = state.bootstrap.proofs[st.trialIndex];
  const condition = getStudyCondition(st.arm, st.trialIndex);
  const spec = proto.proofs[proof.proofId];
  const isText = condition === "reviewed_text";
  const run = isText ? null : getRun(proof.proofId, condition);

  const explanationHtml = isText
    ? `<div style="padding:0.9rem 1.05rem; background:var(--surface-tint); border:1px solid var(--border); border-radius:4px;">
        <div class="meta-note" style="margin-bottom:0.35rem;"><strong>Prerequisites:</strong> ${esc(spec.reviewedTextBaseline.prerequisites)}</div>
        <p style="margin:0.4rem 0 0; font-size:0.95rem;">${esc(spec.reviewedTextBaseline.text)}</p>
      </div>`
    : run
    ? `<div class="world-banner" style="margin-bottom:0.6rem;">
        <div class="world-title" style="font-size:1.05rem;">${esc(run.revisedDraft.proposal.world)}</div>
        <div style="font-size:0.92rem;">${esc(run.revisedDraft.proposal.narrativeSummary)}</div>
        <div class="meta-note" style="margin-top:0.25rem;"><strong>Limits:</strong> ${(run.revisedDraft.proposal.limits || []).map(esc).join(" · ")}</div>
      </div>
      <div class="canvas-frame" id="studySvgContainer"></div>`
    : `<div class="empty-state">AI explanation artifact missing; fallback to text baseline.</div>`;

  root.innerHTML = `
    <div class="panel study-card">
      <div class="panel-header">
        <h2>Task ${st.trialIndex + 1} of 3 · ${esc(proof.title)}</h2>
        <span class="badge badge-instance">Blinded Condition #${st.trialIndex + 1}</span>
      </div>
      <div class="meta-note" style="margin-bottom:0.5rem;">Lean 4 source (${proof.leanLineCount} lines — compact to prevent fatigue):</div>
      <pre class="lean-code" style="padding:0.65rem 0.9rem; margin:0 0 0.9rem;">${esc(proof.leanCode)}</pre>

      <h3 style="margin-bottom:0.45rem;">Provided Explanation</h3>
      ${explanationHtml}

      <hr style="border:none; border-top:1px solid var(--border); margin:1.1rem 0;" />
      <h3 style="margin-bottom:0.55rem;">Understanding Assessment (Blind-Scored 0–2 Each · Total 0–6)</h3>
      ${spec.rubricQuestions
        .map(
          (q, idx) => `
        <div class="field-group">
          <label for="ans_${idx}">${idx + 1}. [${esc(q.dimension)}] ${esc(q.prompt)}</label>
          <textarea id="ans_${idx}" placeholder="Write your concise mathematical answer…"></textarea>
        </div>`
        )
        .join("")}

      <div class="split-two" style="margin-top:0.6rem;">
        <div class="field-group">
          <label for="rateConf">Self-reported Confidence (1–5, separate from understanding)</label>
          <div class="range-row"><input type="range" id="rateConf" min="1" max="5" value="3" /><span id="valConf">3</span></div>
        </div>
        <div class="field-group">
          <label for="rateClar">Perceived Clarity / Preference (1–5, separate from understanding)</label>
          <div class="range-row"><input type="range" id="rateClar" min="1" max="5" value="3" /><span id="valClar">3</span></div>
        </div>
      </div>

      <button class="btn-primary" id="btnNextTrial">${st.trialIndex === 2 ? "Submit Anonymized Session" : "Save & Next Proof →"}</button>
    </div>
  `;

  if (!isText && run) {
    const useRep = !run.validation.revised.acceptedForRender && run.repairedDraft && run.validation.repaired && run.validation.repaired.acceptedForRender;
    if (run.validation.revised.acceptedForRender || useRep) {
      const studyPlan = useRep ? run.repairedDraft.renderPlan : run.revisedDraft.renderPlan;
      renderPlanToSvg(document.getElementById("studySvgContainer"), studyPlan, { uniqueSuffix: `study-${st.trialIndex}` });
    }
  }

  const rConf = document.getElementById("rateConf");
  const rClar = document.getElementById("rateClar");
  rConf.addEventListener("input", () => (document.getElementById("valConf").textContent = rConf.value));
  rClar.addEventListener("input", () => (document.getElementById("valClar").textContent = rClar.value));

  document.getElementById("btnNextTrial").addEventListener("click", async () => {
    const elapsedSec = Math.round((Date.now() - st.trialStartedAt) / 1000);
    const answers = spec.rubricQuestions.map((q, idx) => ({
      dimension: q.dimension,
      response: document.getElementById(`ans_${idx}`).value.trim(),
    }));
    st.trials.push({
      proofId: proof.proofId,
      tier: proof.tier,
      assignedCondition: condition,
      elapsedSeconds: elapsedSec,
      answers,
      confidence_1_to_5: Number(rConf.value),
      clarity_preference_1_to_5: Number(rClar.value),
    });

    if (st.trialIndex < 2) {
      st.trialIndex += 1;
      st.trialStartedAt = Date.now();
      renderStudyView();
    } else {
      const res = await fetch("/api/study/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentGiven: true,
          participantCode: st.participantCode,
          counterbalanceArm: st.arm,
          background: st.background,
          trials: st.trials,
        }),
      });
      st.saveResult = await res.json();
      st.finished = true;
      state.bootstrap.studyResponseCount += 1;
      renderStudyView();
    }
  });
}

function renderActiveView() {
  if (state.activeView === "explorer") renderExplorer();
  else if (state.activeView === "compare") renderCompareView();
  else if (state.activeView === "qwen") renderQwenView();
  else if (state.activeView === "study") renderStudyView();
}

async function main() {
  initNav();
  const res = await fetch("/api/bootstrap");
  state.bootstrap = await res.json();
  document.getElementById("footerCorpusMeta").textContent =
    `Mathlib4 @ ${state.bootstrap.manifest.mathlibCommit.slice(0, 7)} · ${state.bootstrap.proofs.length} proofs · ${state.bootstrap.summary.totalRuns} validated model runs · deterministic SVG v${state.bootstrap.toolCatalog.toolsetVersion}`;
  renderProofBar();
  renderActiveView();
}

main().catch((err) => {
  document.querySelector(".workspace").innerHTML = `<div class="panel"><h2>Failed to load studio</h2><pre>${esc(err.stack || err)}</pre></div>`;
});
