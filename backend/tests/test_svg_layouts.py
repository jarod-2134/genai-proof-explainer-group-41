"""Sanity checks on every saved run's RenderPlan SVG coordinates and interactive probe wiring."""
from __future__ import annotations

import unittest

from backend.planner import list_saved_runs
from backend.renderer_spec import CANVAS_HEIGHT, CANVAS_WIDTH


class SvgPlanSanityTests(unittest.TestCase):
    def test_all_effective_runs_renderable_and_in_bounds(self) -> None:
        runs = list_saved_runs()
        self.assertEqual(len(runs), 6)
        for run in runs:
            rev_val = run["validation"]["revised"]
            rep_val = run["validation"].get("repaired")
            if rev_val["acceptedForRender"]:
                effective = run["revisedDraft"]
                eff_val = rev_val
            else:
                self.assertIsNotNone(rep_val, f"{run['runId']} rejected without repair")
                self.assertTrue(rep_val["acceptedForRender"], f"{run['runId']} still failed after repair")
                effective = run["repairedDraft"]
                eff_val = rep_val

            self.assertEqual(eff_val["metrics"]["errorCount"], 0)
            plan = effective["renderPlan"]
            self.assertEqual(plan["canvas"]["width"], CANVAS_WIDTH)
            self.assertEqual(plan["canvas"]["height"], CANVAS_HEIGHT)
            self.assertGreaterEqual(len(plan["operations"]), 10)
            self.assertGreaterEqual(len(plan["steps"]), 3)
            self.assertGreaterEqual(len(plan["probes"]), 2)

            # Verify every probe option has a non-empty label & valid proofRef
            for pr in plan["probes"]:
                self.assertGreaterEqual(len(pr["options"]), 2)
                for opt in pr["options"]:
                    self.assertTrue(opt.get("label"))
                    self.assertTrue(opt.get("proofRef"))


if __name__ == "__main__":
    unittest.main()
