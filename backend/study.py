"""Consent-gated paper evaluations stored separately by participant role."""
import json
import threading

from .paper_builder import BLINDING_MAP

FILES = {"student_pdf": "students.json", "teacher_pdf": "teachers.json"}
ANSWERS = {"tier1_compl_union": "C", "tier2_ivt_preconnected": "B", "tier3_tychonoff_ultrafilter": "D"}
_lock = threading.Lock()


def initialize(directory):
    directory.mkdir(parents=True, exist_ok=True)
    for name in FILES.values():
        path = directory / name
        if not path.exists():
            path.write_text("[]\n", encoding="utf-8")


def counts(directory):
    result = dict.fromkeys(FILES, 0)
    result["total"] = 0
    for path in directory.glob("*.json"):
        if path.name in FILES.values():
            track = next(key for key, name in FILES.items() if name == path.name)
            rows = json.loads(path.read_text(encoding="utf-8"))
            # Only assigned sessions advance the next participant's rotation.
            result[track] = sum(row.get("counterbalanceArm") != "Manual" for row in rows)
            result["total"] += len(rows)
        else:
            result["total"] += 1
    return result


def save(directory, record):
    track = record["studyTrack"]
    teacher = track == "teacher_pdf"
    arms = ("Odd (A->B)", "Even (B->A)") if teacher else ("Group 1", "Group 2")
    trials = record["trials"]
    manual = record["counterbalanceArm"] == "Manual"
    if track not in FILES or (not manual and record["counterbalanceArm"] not in arms) or len(trials) != 3:
        raise ValueError("Invalid study assignment or incomplete session.")
    slots = ["paper-a", "paper-b"]
    if record["counterbalanceArm"] == arms[1]:
        slots.reverse()
    if not teacher:
        slots.pop()
    if {t["proofId"] for t in trials} != set(ANSWERS):
        raise ValueError("Expected one trial per theorem.")
    for trial in trials:
        pid = trial["proofId"]
        selected = [r["slot"] for r in trial["reviews"]]
        valid = len(selected) == 1 and selected[0] in BLINDING_MAP[pid] if manual else selected == slots
        if trial["answer"] not in list("ABCD") or not valid:
            raise ValueError("Missing answer or incorrect paper order.")
        trial["correct"] = trial["answer"] == ANSWERS[pid]
        trial["questionSlot"] = selected[0]
        for review in trial["reviews"]:
            review["model"] = BLINDING_MAP[pid][review["slot"]]
            ratings = ["enjoyment", "clarity"]
            if teacher and (not manual or "faithfulness" in review):
                ratings.append("faithfulness")
            for key in ratings:
                if type(review[key]) is not int or not 1 <= review[key] <= 5:
                    raise ValueError("Ratings must be between 1 and 5.")
            if not isinstance(review["feedback"], str) or (not manual and not review["feedback"].strip()):
                raise ValueError("Please enter a comment.")
    path = directory / FILES[track]
    with _lock:
        rows = json.loads(path.read_text(encoding="utf-8"))
        rows.append(record)
        temp = path.with_suffix(".tmp")
        temp.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temp.replace(path)
    return path
