"""Extensible general v1 SVG/UI tool registry for deterministic rendering."""
from __future__ import annotations

from typing import Any
from .schemas import TOOLSET_VERSION

CANVAS_WIDTH = 800
CANVAS_HEIGHT = 440

TOOL_REGISTRY: dict[str, dict[str, Any]] = {
    "frame": {
        "description": "Outer ambient universe, topological space, or structured container.",
        "required": ["x", "y", "w", "h", "label"],
        "optional": ["fill", "stroke", "dashed", "subtitle"],
        "numericBounds": {"x": (0, 800), "y": (0, 440), "w": (10, 800), "h": (10, 440)},
    },
    "region": {
        "description": "Subset, closed/open cover, neighborhood, box, or fiber slice.",
        "required": ["shape", "x", "y", "w", "h"],
        "optional": ["label", "fill", "stroke", "opacity", "dashed"],
        "allowedShapes": ["ellipse", "rect", "rounded_rect"],
        "numericBounds": {"x": (0, 800), "y": (0, 440), "w": (6, 800), "h": (6, 440)},
    },
    "point": {
        "description": "Individual element x, witness point a/b/c, or chosen limit coordinate.",
        "required": ["x", "y", "label"],
        "optional": ["r", "fill", "stroke"],
        "numericBounds": {"x": (0, 800), "y": (0, 440), "r": (2, 30)},
    },
    "curve": {
        "description": "Continuous path, function graph, trajectory, or boundary polyline.",
        "required": ["points"],
        "optional": ["smooth", "stroke", "strokeWidth", "dashed", "label"],
    },
    "arrow": {
        "description": "Function application, projection eval_i, filter convergence, or logical step.",
        "required": ["x1", "y1", "x2", "y2"],
        "optional": ["label", "stroke", "dashed", "curved", "strokeWidth"],
        "numericBounds": {"x1": (0, 800), "y1": (0, 440), "x2": (0, 800), "y2": (0, 440)},
    },
    "text": {
        "description": "Mathematical annotation, formula label, or explanatory callout.",
        "required": ["x", "y", "content"],
        "optional": ["size", "weight", "color", "align"],
        "numericBounds": {"x": (0, 800), "y": (0, 440), "size": (9, 32)},
    },
    "badge": {
        "description": "Provenance or logical-role tag placed directly on the canvas.",
        "required": ["x", "y", "label", "tone"],
        "optional": [],
        "numericBounds": {"x": (0, 800), "y": (0, 440)},
    },
    "group": {
        "description": "Semantic grouping of existing visual operation IDs.",
        "required": ["title", "memberIds"],
        "optional": [],
    },
}


def get_tool_catalog_payload() -> dict[str, Any]:
    return {
        "toolsetVersion": TOOLSET_VERSION,
        "canvas": {"width": CANVAS_WIDTH, "height": CANVAS_HEIGHT},
        "tools": TOOL_REGISTRY,
        "interactiveControls": {
            "steps": "Ordered proof-step walkthrough linking eventRef to highlightIds & visibleIds.",
            "probes": "Declarative toggle/choice controls letting learners inspect cases/assumptions without altering the theorem.",
        },
        "extensionPolicy": "If an explanatory idea requires capabilities outside this v1 toolset (e.g., 3D manifold embedding, freehand deformation, live root finding, physical tangible blocks), preserve the proposal and emit a structured ToolRequest rather than dropping the idea.",
    }
