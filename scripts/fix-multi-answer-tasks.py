"""Re-wire every 'choose TWO/THREE letters' task that was built as separate
questions. The engine wants ONE question carrying multi:true; lib/coverage.ts
then gives it the following question numbers automatically, because a slot
claims every question number up to the next slot.

Built as a pair, the UI shows two single-choice rows and lib/marking.ts reads
only the lead box, so the second mark is lost however the student answers, and
the review prints the same combined answer on both lines.

Run with --apply to write. Without it, it only reports.
"""
import json, io, os, glob, sys, copy

APPLY = "--apply" in sys.argv
ROOT = os.path.expanduser("~/mnt/pioneer-website-real")
changed = []

for kp in sorted(glob.glob(f"{ROOT}/content/keys/*.json")):
    pid = os.path.basename(kp)[:-5]
    key = json.load(io.open(kp, encoding="utf-8"))
    tp = f"{ROOT}/content/tests/{pid}.json"
    test = json.load(io.open(tp, encoding="utf-8"))

    # every multi task in this paper: lead -> the question numbers it should carry
    tasks = {}
    for n, v in key.items():
        if isinstance(v, dict) and "any" in v:
            tasks.setdefault(int(v.get("lead", n)), []).append(int(n))
    if not tasks:
        continue

    edits = []
    for sec in test["sections"]:
        for g in sec["groups"]:
            qs = g.get("questions")
            if not qs:
                continue
            for lead, nums in tasks.items():
                nums = sorted(nums)
                if qs[0]["n"] != lead or len(nums) < 2:
                    continue
                if qs[0].get("multi"):
                    continue                      # already correct
                followers = [q for q in qs if q["n"] in nums[1:]]
                if len(followers) != len(nums) - 1:
                    continue                      # not the shape we expect
                # the options, with their wording, so the student can read them
                bank = g.get("bank")
                if bank:
                    opts = [{"l": l, "t": t} for l, t in bank]
                elif qs[0].get("opts"):
                    o = qs[0]["opts"]
                    opts = o if isinstance(o[0], dict) else \
                        [{"l": chr(65 + i), "t": t} for i, t in enumerate(o)]
                elif g.get("opts"):
                    opts = copy.deepcopy(g["opts"])
                else:
                    edits.append((lead, nums, "NO OPTIONS FOUND"))
                    continue

                keep = {"n": lead, "multi": True, "opts": opts}
                if qs[0].get("stem", "").strip().lower() not in (
                        "", "first choice", "second choice", "third choice"):
                    keep["stem"] = qs[0]["stem"]
                g["questions"] = [keep] + [q for q in qs if q["n"] not in nums]
                for k in ("bank", "bankTitle", "compact", "opts"):
                    g.pop(k, None)
                edits.append((lead, nums, f"{len(opts)} options"))

    if edits:
        changed.append((pid, edits))
        if APPLY:
            io.open(tp, "w", encoding="utf-8").write(
                json.dumps(test, separators=(",", ":"), ensure_ascii=False))

print(f"{'APPLIED to' if APPLY else 'WOULD FIX'} {len(changed)} papers\n")
for pid, edits in changed:
    for lead, nums, note in edits:
        rng = f"Q{nums[0]}–{nums[-1]}"
        print(f"  {pid:8s} {rng:9s} -> one question at {lead} with multi:true   ({note})")
