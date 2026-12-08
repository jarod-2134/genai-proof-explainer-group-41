# Student Study Packet — Group 1 (Blinded Crossover)

- **Course:** 4036GENAIY Generative AI Research Project (Leiden University · Group 41)
- **Format:** 3 blinded 2-page mathematical papers (~20 minutes total, 1 per difficulty tier).
- **Instructions:** Read each 2-page PDF in order, then answer the 3 brief comprehension questions from your own understanding without peeking ahead. Do not write your real name on this sheet; use your assigned pseudonymous ID (e.g., `S01`).

- **Pseudonymous Participant ID:** `________`  |  **Consent given:** `[ ] Yes`
- **Math background:** `[ ] Undergrad  [ ] Master's/PhD  [ ] Other`  |  **Prior Lean 4 experience:** `[ ] None  [ ] Basic  [ ] Regular`

---

### Task 1 — Tier 1: De Morgan's Law (Set.compl_union)
- **Assigned PDF:** `../blinded_pdfs/T1_DeMorgan_Paper_A.pdf`
- **Reading time target:** ~4–5 minutes
- **Comprehension questions (blind-scored 0–2 each; total 0–6):**
  1. **[assumptions]** Why does (s ∪ t)ᶜ require fixing an ambient type α, and does the proof assume s and t overlap or are nonempty?
  2. **[keyInference]** What logical equivalence sits inside Mathlib's one-word proof `compl_sup` when specialized to sets?
  3. **[transfer]** Suppose someone claims (s ∩ t)ᶜ = sᶜ ∩ tᶜ. Give a counterexample element x and explain which logical step fails.
- **Separate perception ratings (not combined with comprehension score):**
  - Self-reported confidence (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`
  - Perceived clarity / readability (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`

### Task 2 — Tier 2: Preconnected IVT (intermediate_value_univ₂)
- **Assigned PDF:** `../blinded_pdfs/T2_Preconnected_IVT_Paper_A.pdf`
- **Reading time target:** ~4–5 minutes
- **Comprehension questions (blind-scored 0–2 each; total 0–6):**
  1. **[assumptions]** Which two order/topological properties of the codomain α are essential in lines 76–78, and what role does each play?
  2. **[keyInference]** Why does Mathlib's proof NOT need suprema or bisection, and what forces U ∩ V to be nonempty?
  3. **[transfer]** What breaks in this exact proof if X = [0,1] ∪ [2,3] (disconnected) OR if α is only a partial order (not linear)?
- **Separate perception ratings (not combined with comprehension score):**
  - Self-reported confidence (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`
  - Perceived clarity / readability (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`

### Task 3 — Tier 3: Tychonoff's Theorem (isCompact_pi_infinite)
- **Assigned PDF:** `../blinded_pdfs/T3_Tychonoff_Paper_A.pdf`
- **Reading time target:** ~4–5 minutes
- **Comprehension questions (blind-scored 0–2 each; total 0–6):**
  1. **[assumptions]** Why does this proof require f to be an Ultrafilter rather than an arbitrary Filter, and where does the Axiom of Choice enter?
  2. **[keyInference]** What are the three conceptual bridges compressed into line 1165 (`simp only [isCompact_iff_ultrafilter_le_nhds, nhds_pi, le_pi, le_principal_iff]`)?
  3. **[transfer]** If we replace the product topology with the box topology (where infinitely many coordinates can be constrained simultaneously), which lemma on line 1165 fails and why?
- **Separate perception ratings (not combined with comprehension score):**
  - Self-reported confidence (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`
  - Perceived clarity / readability (1–5): `[ ] 1  [ ] 2  [ ] 3  [ ] 4  [ ] 5`
