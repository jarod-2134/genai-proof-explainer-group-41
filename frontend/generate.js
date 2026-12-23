import { renderPlanToSvg } from "/svg_renderer.js";

export const LEAN_EXAMPLES = [
  {
    title: "Swap a conjunction",
    source: `theorem and_swap (p q : Prop) : p ∧ q → q ∧ p := by
  intro h
  exact ⟨h.right, h.left⟩`,
  },
  {
    title: "Prove self-implication",
    source: `theorem self_implication (p : Prop) : p → p := by
  intro hp
  exact hp`,
  },
  {
    title: "Plot a quadratic",
    brief: "Show how plotting f(x)=x^2 and the level y=1 clarifies these endpoint inequalities.",
    source: `import Mathlib

theorem quadratic_brackets_one :
    (0 : ℝ)^2 < 1 ∧ 1 < (2 : ℝ)^2 := by
  constructor <;> norm_num`,
  },
  {
    title: "Draw a sphere’s equator",
    brief: "Use a great-circle diagram to explain how the unit circle sits in the plane z=0 on the unit sphere.",
    source: `import Mathlib

theorem equator_on_sphere (x y : ℝ) (h : x^2 + y^2 = 1) :
    x^2 + y^2 + (0 : ℝ)^2 = 1 := by
  simpa using h`,
  },
];

let mathAssets;
function showMath(element, text) {
  element.textContent = text;
  if (!text.includes("$")) return;
  if (!mathAssets) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/vendor/katex/katex.min.css";
    document.head.append(stylesheet);
    mathAssets = import("/vendor/katex/katex.min.js")
      .then(() => import("/vendor/katex/auto-render.min.js"))
      .catch(() => null);
  }
  mathAssets.then(() => {
    if (element.textContent !== text) return;
    globalThis.renderMathInElement?.(element, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
      throwOnError: false,
      trust: false,
    });
  });
}

async function jsonRequest(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "The local Studio could not complete the request.");
  return payload;
}

export function initGenerator() {
  const byId = (id) => document.getElementById(id);
  const form = byId("generationForm");
  const { source, model, effort, audience } = Object.fromEntries(
    ["source", "model", "effort", "audience"].map((name) => [name, form.elements.namedItem(name)])
  );
  const status = byId("generationStatus");
  const button = byId("generateButton");
  const paper = byId("generationPaper");
  const stepsPanel = byId("generationSteps");
  const paperTab = byId("generationPaperTab");
  const stepsTab = byId("generationStepsTab");
  const previous = byId("generationPrevious");
  const next = byId("generationNext");
  let settings;
  let result;
  let stepIndex = 0;

  function showStep(index) {
    stepIndex = index;
    const step = result.steps[index];
    byId("generationStepLabel").textContent = step.label;
    showMath(byId("generationStepText"), step.explanation);
    byId("generationStepSource").textContent = `${step.line}  ${step.sourceLine}`;
    previous.disabled = index === 0;
    next.disabled = index === result.steps.length - 1;
    const gap = 18;
    const width = Math.min(160, (770 - (result.steps.length - 1) * gap) / result.steps.length);
    const left = (800 - (result.steps.length * (width + gap) - gap)) / 2;
    const operations = result.steps.flatMap((item, i) => {
      const x = left + i * (width + gap);
      const proofRef = `step-${i}`;
      const items = [
        { id: `card-${i}`, tool: "region", proofRef, x, y: 22, w: width, h: 68, shape: "rounded_rect",
          fill: index === i ? "#f8eaea" : "#f6f6f3", stroke: index === i ? "#8c161b" : "#cccac4" },
        { id: `number-${i}`, tool: "text", proofRef, x: x + width / 2, y: 51,
          size: 19, align: "middle", content: `Step ${i + 1}` },
        { id: `line-${i}`, tool: "text", proofRef, x: x + width / 2, y: 73,
          size: 16, align: "middle", content: `Lean line ${item.line}` },
      ];
      if (i < result.steps.length - 1) {
        items.push({ id: `arrow-${i}`, tool: "arrow", proofRef, x1: x + width, x2: x + width + gap, y1: 56, y2: 56 });
      }
      return items;
    });
    renderPlanToSvg(byId("generationDiagram"), { canvas: { width: 800, height: 110 }, operations }, {
      uniqueSuffix: "generated",
      onSelectRef: (ref) => showStep(Number(ref.slice(5))),
    });
  }

  function showPaper(visible) {
    paper.hidden = !visible;
    stepsPanel.hidden = visible;
    paperTab.classList.toggle("active", visible);
    stepsTab.classList.toggle("active", !visible);
    paperTab.setAttribute("aria-pressed", String(visible));
    stepsTab.setAttribute("aria-pressed", String(!visible));
  }

  function showResult(payload) {
    result = payload;
    byId("generationEmpty").hidden = true;
    byId("generationOutput").hidden = false;
    byId("generationTitle").textContent = result.title;
    const modelName = settings.modelLabels[result.model] || result.model;
    byId("generationMeta").textContent = `${modelName} · ${result.effort} · Lean source unchecked`;
    const scope = byId("generationScope");
    scope.closest(".generation-scope").hidden = !result.scopeNote;
    showMath(scope, result.scopeNote);
    paper.src = result.paperUrl;
    const pdf = byId("generationPdf");
    pdf.hidden = !result.pdfUrl;
    if (result.pdfUrl) pdf.href = result.pdfUrl;
    const pdfStatus = byId("generationPdfStatus");
    pdfStatus.hidden = !result.pdfError;
    pdfStatus.textContent = result.pdfError || "";
    showStep(0);
    showPaper(true);
    history.replaceState(null, "", `?run=${result.id}`);
  }

  function loadExample(code, brief) {
    source.value = code;
    if (brief !== undefined) audience.value = brief;
    source.focus();
  }
  byId("generationExample").addEventListener("click", () => loadExample(LEAN_EXAMPLES[0].source));
  paperTab.addEventListener("click", () => showPaper(true));
  stepsTab.addEventListener("click", () => showPaper(false));
  previous.addEventListener("click", () => showStep(stepIndex - 1));
  next.addEventListener("click", () => showStep(stepIndex + 1));
  function selectEffortPreset() {
    effort.value = settings.defaultEfforts[model.value] || "low";
  }
  model.addEventListener("change", selectEffortPreset);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Generating…";
    status.textContent = `${model.selectedOptions[0].textContent} is writing the paper and walkthrough.`;
    try {
      showResult(await jsonRequest("/api/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: source.value, model: model.value, effort: effort.value, audience: audience.value }),
      }));
      status.textContent = "Explanation ready.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.textContent = "Generate explanation";
      button.disabled = false;
    }
  });

  async function loadSettings() {
    settings = await jsonRequest("/api/live");
    model.replaceChildren(...settings.models.map((id) => new Option(settings.modelLabels[id], id)));
    effort.replaceChildren(...settings.efforts.map((value) => new Option(value, value)));
    selectEffortPreset();
    const configured = settings.provider && settings.models.length;
    status.textContent = configured
      ? `The selected model receives your code and brief. Up to ${settings.maxLines} lines and ${settings.maxChars.toLocaleString()} characters.`
      : "Set OPENAI_API_KEY or enable signed-in Codex with STUDIO_USE_CODEX=1, then restart the server.";

    const runId = new URLSearchParams(location.search).get("run");
    if (runId && /^[a-f0-9]{32}$/.test(runId)) {
      try {
        const saved = await jsonRequest(`/api/live/${runId}`);
        source.value = saved.source;
        audience.value = saved.audience;
        if (settings.models.includes(saved.model)) {
          model.value = saved.model;
          effort.value = saved.effort;
        }
        showResult(saved);
      } catch (error) {
        status.textContent = error.message;
      }
    }
    button.disabled = !configured;
  }

  loadSettings().catch((error) => { status.textContent = error.message; });
  return loadExample;
}
