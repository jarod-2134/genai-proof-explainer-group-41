"""Render bounded, monochrome figure specifications for academic papers."""
from __future__ import annotations

from math import radians, sin


def _figure_schema(kind: str, fields: dict) -> dict:
    properties = {
        "kind": {"type": "string", "enum": [kind]},
        "line": {"type": "integer"},
        "caption": {"type": "string"},
        **fields,
    }
    return {
        "type": "object",
        "additionalProperties": False,
        "required": list(properties),
        "properties": properties,
    }


NUMBER_ARRAY = {"type": "array", "items": {"type": "number"}}
FIGURE_SCHEMA = {"anyOf": [
    {"type": "null"},
    _figure_schema("plot", {
        "domain": NUMBER_ARRAY,
        "coefficients": NUMBER_ARRAY,
        "target": {"type": ["number", "null"]},
    }),
    _figure_schema("sphere", {"tilt": {"type": "number"}}),
]}


def _number(value: object, lower: float, upper: float) -> float:
    if type(value) not in (int, float) or not lower <= value <= upper:
        raise ValueError("Figure number is out of bounds.")
    return float(value)


def _numbers(values: object, minimum: int, maximum: int) -> list[float]:
    if not isinstance(values, list) or not minimum <= len(values) <= maximum:
        raise ValueError("Figure has the wrong number of values.")
    return [_number(value, -100, 100) for value in values]


def _plot(figure: dict) -> str:
    x_min, x_max = _numbers(figure.get("domain"), 2, 2)
    if x_max - x_min < 0.001:
        raise ValueError("Plot domain must increase.")
    coefficients = _numbers(figure.get("coefficients"), 1, 5)
    target = figure.get("target")
    if target is not None:
        target = _number(target, -1e10, 1e10)

    xs = [x_min + (x_max - x_min) * i / 100 for i in range(101)]
    ys = [sum(c * x**i for i, c in enumerate(coefficients)) for x in xs]
    y_min, y_max = min(ys), max(ys)
    if target is not None:
        y_min, y_max = min(y_min, target), max(y_max, target)
    pad = max((y_max - y_min) * 0.10, 0.001)
    y_min, y_max = y_min - pad, y_max + pad

    left, right, top, bottom = 65, 305, 15, 137
    scale_x = (right - left) / (x_max - x_min)
    scale_y = (bottom - top) / (y_max - y_min)
    points = " ".join(
        f"{left + (x - x_min) * scale_x:.2f},{bottom - (y - y_min) * scale_y:.2f}"
        for x, y in zip(xs, ys)
    )
    guides = ""
    if x_min < 0 < x_max:
        x_zero = left - x_min * scale_x
        guides += f'<path d="M{x_zero:.2f} {top}V{bottom}" stroke="#777" stroke-width=".6"/>'
    if y_min < 0 < y_max and target != 0:
        y_zero = bottom + y_min * scale_y
        guides += f'<path d="M{left} {y_zero:.2f}H{right}" stroke="#777" stroke-width=".6"/>'
    if target is not None:
        y_target = bottom - (target - y_min) * scale_y
        guides += (f'<path d="M{left} {y_target:.2f}H{right}" stroke="#444" stroke-dasharray="4 3"/>'
                   f'<text x="{right + 5}" y="{y_target + 3:.2f}">{target:.4g}</text>')

    return (
        f'<path d="M{left} {top}V{bottom}H{right}" stroke="#111"/>'
        f'{guides}<polyline points="{points}" stroke="#111" stroke-width="1.6"/>'
        f'<text x="{left - 5}" y="{top + 3}" text-anchor="end">{y_max:.4g}</text>'
        f'<text x="{left - 5}" y="{bottom + 3}" text-anchor="end">{y_min:.4g}</text>'
        f'<text x="{left}" y="{bottom + 14}" text-anchor="middle">{x_min:.4g}</text>'
        f'<text x="{right}" y="{bottom + 14}" text-anchor="middle">{x_max:.4g}</text>'
        '<text x="185" y="168" text-anchor="middle">x</text>'
        '<text x="34" y="80" text-anchor="middle" transform="rotate(-90 34 80)">f(x)</text>'
    )


def _sphere(figure: dict) -> str:
    tilt = _number(figure.get("tilt"), 10, 80)
    height = 66 * sin(radians(tilt))
    return (
        '<circle cx="185" cy="85" r="66" stroke="#111"/>'
        f'<path d="M119 85 A66 {height:.2f} 0 0 1 251 85" '
        'stroke="#555" stroke-width="1.4" stroke-dasharray="4 3"/>'
        f'<path d="M119 85 A66 {height:.2f} 0 0 0 251 85" stroke="#111" stroke-width="1.6"/>'
    )


def render_paper_figure(figure: dict) -> str:
    """Render a supported figure using numeric values only."""
    kind = figure.get("kind")
    if kind == "plot":
        title, geometry = "Polynomial function plot", _plot(figure)
    elif kind == "sphere":
        title, geometry = "Sphere with a great circle", _sphere(figure)
    else:
        raise ValueError("Unsupported paper figure.")
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 370 176" role="img" '
        'fill="none" font-size="10">'
        f'<title>{title}</title><g class="figure-geometry">{geometry}</g></svg>'
    )
