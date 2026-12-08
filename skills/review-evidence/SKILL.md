---
name: review-evidence
description: "Review evidence: every must-fix finding includes a repro, observed vs expected, and the exact commit. Use when writing review findings or recording whether a review passes."
---

# review-evidence

1. **Classify each finding.** Give every finding exactly one level: must fix (blocks the review), consider (optional change), note (observation), or dismiss (raised and set aside). Done when every finding has one level.

2. **Attach evidence to each must-fix.** Evidence is the steps or command that reproduce it, the observed result, the expected result, and the exact commit the run was against. Done when every must-fix has all four parts.

3. **Complete or reclassify.** Record a finding as must-fix only with complete evidence. A judgment call without a run is consider or note. An incomplete must-fix goes back to the reviewer. Done when every must-fix in the review record has complete evidence.

4. **Write the review record.** A failing review names at least one must-fix and its evidence. A passing review has no must-fix. Done when the record lists every finding with its level, and every must-fix with its evidence.
