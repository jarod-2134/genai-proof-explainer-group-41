/**
 * Deterministic RenderPlan -> SVG renderer (v1.0.0).
 * Purely declarative: translates validated JSON primitives into SVG DOM elements.
 * Never evaluates generated code.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const BADGE_STYLE = {
  axiom: { fill: "#F6EBE3", stroke: "#A45B2A", text: "#854318" },
  assumption: { fill: "#DDE8EF", stroke: "#265D70", text: "#1F4B5B" },
  derived: { fill: "#E3ECDF", stroke: "#2C6745", text: "#205035" },
  contradiction: { fill: "#FBEAEA", stroke: "#9F2D2D", text: "#7F2020" },
  instance: { fill: "#EEEBF4", stroke: "#5B527A", text: "#433B5E" },
  warning: { fill: "#F6EBE3", stroke: "#B85A3A", text: "#853D22" },
};

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function buildSmoothPath(points) {
  if (!points || points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0][0]} ${points[0][1]} L ${points[1][0]} ${points[1][1]}`;
  }
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i][0] + points[i + 1][0]) / 2;
    const midY = (points[i][1] + points[i + 1][1]) / 2;
    d += ` Q ${points[i][0]} ${points[i][1]}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function buildPolylinePath(points) {
  return points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
}

function addMultilineText(group, x, y, content, attrs = {}) {
  const lines = String(content || "").split("\n");
  const size = Number(attrs.size || 13);
  const lineH = size * 1.24;
  const textEl = el("text", {
    x,
    y,
    "font-size": size,
    "font-weight": attrs.weight || "400",
    fill: attrs.color || "#25343D",
    "text-anchor": attrs.align || "start",
    "font-family": "Libron, Segoe UI, sans-serif",
  });
  lines.forEach((line, idx) => {
    const tspan = el("tspan", {
      x,
      dy: idx === 0 ? 0 : lineH,
    });
    tspan.textContent = line;
    textEl.appendChild(tspan);
  });
  group.appendChild(textEl);
  return textEl;
}

export function renderPlanToSvg(container, renderPlan, options = {}) {
  const {
    stepIndex = -1,
    activeProbeOptions = [],
    activeProofRef = null,
    onHoverRef = null,
    onSelectRef = null,
    uniqueSuffix = "main",
  } = options;

  container.innerHTML = "";
  if (!renderPlan || !Array.isArray(renderPlan.operations)) {
    container.innerHTML = `<div class="empty-state">No accepted RenderPlan available for display.</div>`;
    return;
  }

  const width = (renderPlan.canvas && renderPlan.canvas.width) || 800;
  const height = (renderPlan.canvas && renderPlan.canvas.height) || 440;

  const svg = el("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": renderPlan.planId || "Mathematical proof visualization",
  });

  // Arrowhead markers
  const defs = el("defs");
  const markerId = `arrow-${uniqueSuffix}`;
  const marker = el("marker", {
    id: markerId,
    viewBox: "0 0 10 10",
    refX: 8.5,
    refY: 5,
    markerWidth: 6.5,
    markerHeight: 6.5,
    orient: "auto-start-reverse",
  });
  marker.appendChild(el("path", { d: "M 0 1.5 L 10 5 L 0 8.5 z", fill: "context-stroke" }));
  defs.appendChild(marker);
  svg.appendChild(defs);

  // Subtle vellum grid
  const bg = el("rect", { x: 0, y: 0, width, height, fill: "#FCFCFA" });
  svg.appendChild(bg);

  // Determine visibility and highlights from step + probes
  const steps = Array.isArray(renderPlan.steps) ? renderPlan.steps : [];
  const visSets = steps.map((s) => new Set(Array.isArray(s.visibleIds) ? s.visibleIds : [])).filter((s) => s.size > 0);
  const allStepVis = new Set();
  visSets.forEach((vs) => vs.forEach((id) => allStepVis.add(id)));
  const isMultipage = visSets.length >= 2 && [...allStepVis].some((id) => !visSets[visSets.length - 1].has(id));

  let activeStep = stepIndex >= 0 && stepIndex < steps.length ? steps[stepIndex] : null;
  if (!activeStep && isMultipage && steps.length > 0) {
    // Prevent overlapping stacked pages when in overview mode for multipage registers
    activeStep = steps[steps.length - 1];
  }

  let visibleSet = null;
  if (activeStep && Array.isArray(activeStep.visibleIds) && activeStep.visibleIds.length > 0) {
    visibleSet = new Set(activeStep.visibleIds);
  }
  const highlightIds = new Set(activeStep && Array.isArray(activeStep.highlightIds) ? activeStep.highlightIds : []);

  for (const opt of activeProbeOptions) {
    if (!opt) continue;
    if (Array.isArray(opt.visibleIds) && opt.visibleIds.length > 0) {
      visibleSet = new Set(opt.visibleIds);
    }
    (opt.showIds || []).forEach((id) => {
      if (visibleSet) visibleSet.add(id);
    });
    (opt.hideIds || []).forEach((id) => {
      if (!visibleSet) {
        visibleSet = new Set(renderPlan.operations.map((o) => o.id));
      }
      visibleSet.delete(id);
    });
    (opt.highlightIds || []).forEach((id) => highlightIds.add(id));
  }

  // Build group lookup for semantic highlighting
  const groupMembers = new Map();
  for (const op of renderPlan.operations) {
    if (op.tool === "group" && Array.isArray(op.memberIds)) {
      groupMembers.set(op.id, op.memberIds);
    }
  }
  // Expand highlighted group IDs to members
  for (const gid of [...highlightIds]) {
    const members = groupMembers.get(gid);
    if (members) members.forEach((m) => highlightIds.add(m));
  }

  // Render operations in stable z-order: frame -> region -> curve -> arrow -> point -> badge -> text
  const layerOrder = { frame: 1, region: 2, curve: 3, arrow: 4, point: 5, badge: 6, text: 7, group: 99 };
  const sortedOps = [...renderPlan.operations].sort(
    (a, b) => (layerOrder[a.tool] || 50) - (layerOrder[b.tool] || 50)
  );

  for (const op of sortedOps) {
    if (op.tool === "group") continue;
    if (visibleSet && !visibleSet.has(op.id)) continue;

    const g = el("g", {
      "data-op-id": op.id,
      "data-proof-ref": op.proofRef || "",
      class: "svg-interactive",
    });

    const matchesActiveRef = Boolean(activeProofRef && op.proofRef === activeProofRef);
    const matchesHighlight = highlightIds.size > 0 && highlightIds.has(op.id);
    if (matchesActiveRef || matchesHighlight) {
      g.classList.add("svg-highlighted");
    } else if (activeProofRef && op.proofRef && op.proofRef !== activeProofRef) {
      g.classList.add("svg-dimmed");
    }

    if (op.tool === "frame") {
      g.appendChild(el("rect", {
        x: op.x,
        y: op.y,
        width: op.w,
        height: op.h,
        rx: 6,
        fill: op.fill || "#F7F8F5",
        stroke: op.stroke || "#9FB2BE",
        "stroke-width": matchesActiveRef || matchesHighlight ? 2.4 : 1.4,
        "stroke-dasharray": op.dashed ? "6 4" : undefined,
      }));
      if (op.label) {
        addMultilineText(g, op.x + 12, op.y + 21, op.label, {
          size: 13,
          weight: "700",
          color: op.stroke || "#25343D",
        });
      }
      if (op.subtitle) {
        addMultilineText(g, op.x + 12, op.y + 37, op.subtitle, {
          size: 11,
          color: "#52636D",
        });
      }
    } else if (op.tool === "region") {
      const opacity = op.opacity !== undefined ? op.opacity : 0.72;
      const strokeW = matchesActiveRef || matchesHighlight ? 2.8 : 1.6;
      if (op.shape === "ellipse") {
        g.appendChild(el("ellipse", {
          cx: op.x + op.w / 2,
          cy: op.y + op.h / 2,
          rx: op.w / 2,
          ry: op.h / 2,
          fill: op.fill || "#DDE8EF",
          "fill-opacity": opacity,
          stroke: op.stroke || "#3D6273",
          "stroke-width": strokeW,
          "stroke-dasharray": op.dashed ? "6 4" : undefined,
        }));
      } else {
        g.appendChild(el("rect", {
          x: op.x,
          y: op.y,
          width: op.w,
          height: op.h,
          rx: op.shape === "rounded_rect" ? 10 : 2,
          fill: op.fill || "#E3ECDF",
          "fill-opacity": opacity,
          stroke: op.stroke || "#3D6273",
          "stroke-width": strokeW,
          "stroke-dasharray": op.dashed ? "6 4" : undefined,
        }));
      }
      if (op.label) {
        addMultilineText(g, op.x + op.w / 2, op.y + 20, op.label, {
          size: 13,
          weight: "700",
          color: "#25343D",
          align: "middle",
        });
      }
    } else if (op.tool === "curve") {
      const d = op.smooth ? buildSmoothPath(op.points) : buildPolylinePath(op.points);
      g.appendChild(el("path", {
        d,
        fill: "none",
        stroke: op.stroke || "#265D70",
        "stroke-width": (op.strokeWidth || 2.5) + (matchesActiveRef || matchesHighlight ? 1.2 : 0),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-dasharray": op.dashed ? "7 4" : undefined,
      }));
      if (op.label && op.points.length >= 2) {
        const mid = op.points[Math.floor(op.points.length / 2)];
        addMultilineText(g, mid[0] + 6, mid[1] - 10, op.label, {
          size: 12,
          weight: "700",
          color: op.stroke || "#265D70",
        });
      }
    } else if (op.tool === "arrow") {
      const stroke = op.stroke || "#3D6273";
      const sw = (op.strokeWidth || 1.9) + (matchesActiveRef || matchesHighlight ? 0.9 : 0);
      if (op.curved) {
        const mx = (op.x1 + op.x2) / 2;
        const my = (op.y1 + op.y2) / 2 - 26;
        g.appendChild(el("path", {
          d: `M ${op.x1} ${op.y1} Q ${mx} ${my}, ${op.x2} ${op.y2}`,
          fill: "none",
          stroke,
          "stroke-width": sw,
          "stroke-dasharray": op.dashed ? "5 4" : undefined,
          "marker-end": `url(#${markerId})`,
        }));
        if (op.label) {
          addMultilineText(g, mx, my - 4, op.label, { size: 12, weight: "700", color: stroke, align: "middle" });
        }
      } else {
        g.appendChild(el("line", {
          x1: op.x1,
          y1: op.y1,
          x2: op.x2,
          y2: op.y2,
          stroke,
          "stroke-width": sw,
          "stroke-dasharray": op.dashed ? "5 4" : undefined,
          "marker-end": `url(#${markerId})`,
        }));
        if (op.label) {
          const mx = (op.x1 + op.x2) / 2;
          const my = (op.y1 + op.y2) / 2 - 8;
          addMultilineText(g, mx, my, op.label, { size: 12, weight: "700", color: stroke, align: "middle" });
        }
      }
    } else if (op.tool === "point") {
      const r = Number(op.r || 6) + (matchesActiveRef || matchesHighlight ? 2 : 0);
      g.appendChild(el("circle", {
        cx: op.x,
        cy: op.y,
        r,
        fill: op.fill || "#B85A3A",
        stroke: op.stroke || "#FFFFFF",
        "stroke-width": 2,
      }));
      if (op.label) {
        addMultilineText(g, op.x + r + 6, op.y + 4, op.label, {
          size: 12.5,
          weight: "700",
          color: "#1F2D36",
        });
      }
    } else if (op.tool === "badge") {
      const st = BADGE_STYLE[op.tone] || BADGE_STYLE.assumption;
      const text = String(op.label || "");
      const bw = Math.max(76, text.length * 6.9 + 18);
      const bh = 24;
      g.appendChild(el("rect", {
        x: op.x,
        y: op.y,
        width: bw,
        height: bh,
        rx: 4,
        fill: st.fill,
        stroke: st.stroke,
        "stroke-width": matchesActiveRef || matchesHighlight ? 2.2 : 1.2,
      }));
      addMultilineText(g, op.x + bw / 2, op.y + 16, text, {
        size: 11.5,
        weight: "700",
        color: st.text,
        align: "middle",
      });
    } else if (op.tool === "text") {
      addMultilineText(g, op.x, op.y, op.content, {
        size: op.size || 13,
        weight: op.weight || "400",
        color: op.color || "#25343D",
        align: op.align || "start",
      });
    }

    // Native SVG tooltip + interactive cross-highlighting
    const title = el("title");
    title.textContent = `${op.id} (${op.tool}) → Lean ref: ${op.proofRef || "none"}`;
    g.appendChild(title);

    if (op.proofRef && onHoverRef) {
      g.addEventListener("mouseenter", () => onHoverRef(op.proofRef));
      g.addEventListener("mouseleave", () => onHoverRef(null));
    }
    if (op.proofRef && onSelectRef) {
      g.addEventListener("click", () => onSelectRef(op.proofRef));
    }

    svg.appendChild(g);
  }

  container.appendChild(svg);
}
