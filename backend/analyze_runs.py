"""CLI analyzer that validates every run in runs/ and writes runs/summary.json."""
from __future__ import annotations

import json
from .planner import build_experiment_summary, list_saved_runs
from .schemas import RUNS_DIR


def main() -> None:
    runs = list_saved_runs()
    summary = build_experiment_summary(runs)
    out_path = RUNS_DIR / "summary.json"
    out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Analyzed {summary['totalRuns']} run(s) -> {out_path}")
    for row in summary["rows"]:
        if "parseError" in row:
            print(f"  [PARSE ERROR] {row['runId']}: {row['parseError']}")
            continue
        print(
            f"  Tier {row['tier']} | {row['modelLabel']:24s} | "
            f"init_err={row['initialErrors']} -> rev_err={row['revisedErrors']} | "
            f"warn={row['revisedWarnings']} | expr={row['revisedExprCoverage']:.0%} | "
            f"ev={row['revisedEventCoverage']:.0%} | ops={row['revisedOperationCount']} | "
            f"probes={row['revisedProbeCount']} | toolReq={row['revisedToolRequestCount']} | "
            f"world={row['revisedWorld']}"
        )


if __name__ == "__main__":
    main()
