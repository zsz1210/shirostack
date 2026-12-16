# Incident rules

Read this before step 2, and again in step 3 to form classes.

## What counts as an incident

- An incident is one failure that caused rework, a send-back, a cancellation, or a defect that slipped past a gate. It always has a source: a record file and line, a commit, or a PR section.
- Several must-fix findings in the same delivery that are the same kind of mistake count as one incident. One send-back that lists three such findings is one incident, not three.
- The same event written in two records (a task record and its verify record, say) counts once; cite both sources.
- Consider and note findings, and comments that caused no rework, are not incidents.

## Dedupe

Dedupe by task, attempt, candidate commit and root cause; entries that match on all four are one incident. Never dedupe by similar wording: the same symptom from different root causes stays two incidents.

## Record gaps (mark each one separately)

- reason not recorded: the record says the work failed but not why. Write root cause "reason not recorded"; never guess one.
- repro missing: a must-fix or failure lacks one of the four evidence parts of [review-evidence](../../review-evidence/SKILL.md).
- not reproducible: someone tried to reproduce it and could not.
- field missing (older format): the record was written before the field existed.
- A missing reason is not evidence of a missing reproduction, nor the reverse. An incident with a gap still counts as an incident.
- When gaps leave a large share of incidents (about a third or more) without a usable root cause or reproduction, add one finding with owner "record-keeping": which gap, which incidents, and a proposed fix such as a required-field check. It is a finding, not a mistake class.

## Cancelled tasks

- Cancelled by product decision (dropped, change of direction, no longer needed): not an incident. List it under "Cancelled by product decision".
- Cancelled because the work kept failing or could not be done: an incident.
- Cancel reason not recorded: an incident with reason not recorded; say that it may be a product decision.

## Different attempts

Two incidents come from different attempts when they are in different tasks, or in the same task at different candidate commits after a send-back and rework. Findings from one review of one candidate are the same attempt. A class needs incidents from at least two different attempts. Incidents whose root cause is "reason not recorded" never form a class on that basis alone.

## Severe one-off

A single incident is severe when it caused or nearly caused data loss, a security exposure, or a production incident (users affected, a rollback, an outage). List it under Severe one-offs with why it is severe and a suggested early action. When another attempt shares its root cause, it joins that class instead.
