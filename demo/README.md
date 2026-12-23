# Group 41 demo

[PowerPoint](slides/proof-explanation-studio-group_41.pptx) and [Slide PDF](slides/proof-explanation-studio-group_41.pdf)

Start the Studio with `python -m backend.server` and open [localhost:8000](http://127.0.0.1:8000).

For live generation, [enable a model provider](../README.md#run-locally). In **Generate**, paste Lean or select **Load example**, choose a model, and select **Generate explanation**.

1. Open Tychonoff's theorem in **Explorer**. Show the two-page paper and switch on **Blind labels**.
2. Open **Interactive SVG**. Hover a Lean line and step through the proof. Run the fault test under **Deterministic Gate & Fault Test**.
3. Open **Compare** to inspect both model outputs. In **Human Study**, show the student and teacher assignments.

## Handouts

- [Blinded PDFs](blinded_pdfs/) and [study packets](study_packets/) for supervised sessions. Give students one paper per theorem and rotate proof order across readers. Reverse A/B order across teacher reviewers.
- [Attributed PDFs](unblinded_pdfs/) for the demo. Keep the [model key](blinding_key.json) with the study team during sessions.
