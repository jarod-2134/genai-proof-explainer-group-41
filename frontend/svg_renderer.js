/**
 * Deterministic RenderPlan -> SVG renderer (v1.0.0).
 * Purely declarative: translates validated JSON primitives into SVG DOM elements.
 * Never evaluates generated code.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

const BADGE_STYLE = {
  axiom: { fill: "#FFFFFF", stroke: "#8C161B", text: "#8C161B" },
  assumption: { fill: "#F2F1EE", stroke: "#242226", text: "#141215" },
  derived: { fill: "#FFFFFF", stroke: "#5A565B", text: "#141215" },
  contradiction: { fill: "#8C161B", stroke: "#5B0D11", text: "#FFFFFF" },
  instance: { fill: "#FFFFFF", stroke: "#8C161B", text: "#8C161B" },
  warning: { fill: "#FFFFFF", stroke: "#9E181E", text: "#8C161B" },
};

// Cohesive Alabaster / Obsidian / Lacquer-Crimson palette mapper:
// Normalizes legacy pastel blue/pink/lavender/sage/peach fills from saved runs
// without ever altering the immutable runs/*.json files.
const LEGACY_FOCAL_FILLS = new Set(["#eeebf4", "#e9e6ef", "#f3eef8", "#fbeaea", "#f8e8ec", "#f2edf7"]);

function normalizeHex(raw) {
  return String(raw || "").trim().toLowerCase();
}

function isFocalFill(raw) {
  return LEGACY_FOCAL_FILLS.has(normalizeHex(raw));
}

function mapSurfaceFill(raw, fallback = "#FFFFFF") {
  const c = normalizeHex(raw);
  if (!c) return fallback;
  if (c === "none" || c === "transparent") return c;
  // Legacy pastel blues -> crisp pure architectural white
  if (["#dde8ef", "#eef2f4", "#dcebf2", "#e8eff4", "#dbe8f0", "#e6eef5", "#f0f4f8"].includes(c)) return "#FFFFFF";
  // Legacy pastel sage/greens -> quiet warm alabaster stone
  if (["#e3ecdf", "#e8f0e6", "#edf4ea", "#e6efe2", "#f7f8f5", "#f6f7f4"].includes(c)) return "#F3F2EE";
  // Legacy pastel pinks/lavenders/plums -> crisp pure white (paired with crimson frame & left bar)
  if (LEGACY_FOCAL_FILLS.has(c)) return "#FFFFFF";
  // Legacy pastel peach/ochre/tan -> clean architectural warm stone
  if (["#f6ebe3", "#ece5dc", "#f7efe6", "#f5ece2", "#f2f1ed"].includes(c)) return "#EFECE8";
  // Pure/near-white stays crisp white
  if (["#ffffff", "#fff", "#fcfcfa", "#fafaf8", "#f9faf8"].includes(c)) return "#FFFFFF";
  // Dark fills -> obsidian or lacquer crimson
  if (["#265d70", "#3d6273", "#1f2d36", "#25343d"].includes(c)) return "#141215";
  if (["#5b527a", "#a45b2a", "#b85a3a", "#9f2d2d", "#854318"].includes(c)) return "#8C161B";
  return raw;
}

function mapStrokeColor(raw, isAccent = false) {
  const c = normalizeHex(raw);
  if (!c) return isAccent ? "#8C161B" : "#1E1C20";
  // Legacy accent tones (ochre, terracotta, plum, danger) -> deep lacquer crimson
  if (["#b85a3a", "#a45b2a", "#9f2d2d", "#854318", "#5b527a", "#853d22", "#7f2020"].includes(c)) return "#8C161B";
  // Legacy teal/slate structural borders -> crisp dark obsidian/charcoal
  if (["#265d70", "#3d6273", "#1f4b5b", "#25343d", "#1f2d36", "#2c6745", "#205035"].includes(c)) {
    return isAccent ? "#8C161B" : "#1E1C20";
  }
  if (["#9fb2be", "#cfd9df", "#6b8191", "#a8bac6", "#52636d"].includes(c)) return "#6E6A70";
  return raw;
}

function mapTextColor(raw) {
  const c = normalizeHex(raw);
  if (!c) return "#141215";
  if (["#b85a3a", "#a45b2a", "#9f2d2d", "#854318", "#5b527a", "#7f2020"].includes(c)) return "#8C161B";
  if (["#265d70", "#3d6273", "#1f4b5b", "#2c6745", "#205035"].includes(c)) return "#141215";
  if (["#52636d", "#545b5e", "#6b8191"].includes(c)) return "#5C585D";
  if (["#25343d", "#1f2d36"].includes(c)) return "#141215";
  return raw;
}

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
    fill: mapTextColor(attrs.color || "#141215"),
    "text-anchor": attrs.align || "start",
    "font-family": "Bahnschrift, Segoe UI, Libron, sans-serif",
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

  // Crisp alabaster architectural stage
  const bg = el("rect", { x: 0, y: 0, width, height, fill: "#FAFAF8" });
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
      const focal = isFocalFill(op.fill);
      const frameStroke = focal ? "#8C161B" : mapStrokeColor(op.stroke || "#6E6A70", false);
      g.appendChild(el("rect", {
        x: op.x,
        y: op.y,
        width: op.w,
        height: op.h,
        rx: 2,
        fill: mapSurfaceFill(op.fill, "#F4F3F0"),
        stroke: frameStroke,
        "stroke-width": matchesActiveRef || matchesHighlight ? 2.4 : focal ? 1.85 : 1.35,
        "stroke-dasharray": op.dashed ? "6 4" : undefined,
      }));
      if (focal) {
        g.appendChild(el("rect", {
          x: op.x,
          y: op.y,
          width: 4.5,
          height: op.h,
          fill: "#8C161B",
        }));
      }
      if (op.label) {
        addMultilineText(g, op.x + (focal ? 15 : 12), op.y + 21, op.label, {
          size: 13,
          weight: "700",
          color: focal ? "#8C161B" : mapStrokeColor(op.stroke, false),
        });
      }
      if (op.subtitle) {
        addMultilineText(g, op.x + (focal ? 15 : 12), op.y + 37, op.subtitle, {
          size: 11,
          color: "#5C585D",
        });
      }
    } else if (op.tool === "region") {
      const opacity = op.opacity !== undefined ? Math.max(op.opacity, 0.90) : 0.96;
      const focal = isFocalFill(op.fill);
      const strokeW = matchesActiveRef || matchesHighlight ? 2.8 : focal ? 1.95 : 1.5;
      const fillMapped = mapSurfaceFill(op.fill, "#FFFFFF");
      const strokeMapped = focal ? "#8C161B" : mapStrokeColor(op.stroke, false);
      if (op.shape === "ellipse") {
        g.appendChild(el("ellipse", {
          cx: op.x + op.w / 2,
          cy: op.y + op.h / 2,
          rx: op.w / 2,
          ry: op.h / 2,
          fill: fillMapped,
          "fill-opacity": opacity,
          stroke: strokeMapped,
          "stroke-width": strokeW,
          "stroke-dasharray": op.dashed ? "6 4" : undefined,
        }));
      } else {
        g.appendChild(el("rect", {
          x: op.x,
          y: op.y,
          width: op.w,
          height: op.h,
          rx: 2,
          fill: fillMapped,
          "fill-opacity": opacity,
          stroke: strokeMapped,
          "stroke-width": strokeW,
          "stroke-dasharray": op.dashed ? "6 4" : undefined,
        }));
        if (focal) {
          g.appendChild(el("rect", {
            x: op.x,
            y: op.y,
            width: 4.5,
            height: op.h,
            fill: "#8C161B",
          }));
        }
      }
      if (op.label) {
        addMultilineText(g, op.x + op.w / 2, op.y + 20, op.label, {
          size: 13,
          weight: "700",
          color: "#141215",
          align: "middle",
        });
      }
    } else if (op.tool === "curve") {
      const d = op.smooth ? buildSmoothPath(op.points) : buildPolylinePath(op.points);
      const curveStroke = mapStrokeColor(op.stroke, true);
      g.appendChild(el("path", {
        d,
        fill: "none",
        stroke: curveStroke,
        "stroke-width": (op.strokeWidth || 2.4) + (matchesActiveRef || matchesHighlight ? 1.2 : 0),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-dasharray": op.dashed ? "7 4" : undefined,
      }));
      if (op.label && op.points.length >= 2) {
        const mid = op.points[Math.floor(op.points.length / 2)];
        addMultilineText(g, mid[0] + 6, mid[1] - 10, op.label, {
          size: 12,
          weight: "700",
          color: curveStroke,
        });
      }
    } else if (op.tool === "arrow") {
      const stroke = mapStrokeColor(op.stroke, true);
      const sw = (op.strokeWidth || 2.0) + (matchesActiveRef || matchesHighlight ? 0.9 : 0);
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
        fill: mapSurfaceFill(op.fill, "#8C161B"),
        stroke: "#FFFFFF",
        "stroke-width": 2,
      }));
      if (op.label) {
        addMultilineText(g, op.x + r + 6, op.y + 4, op.label, {
          size: 12.5,
          weight: "700",
          color: "#141215",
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
        rx: 2,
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
        color: mapTextColor(op.color || "#141215"),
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
